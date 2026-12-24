/** Two-step textures: the first file is the full file's own small mips (tools/load/first.ts), the full one follows in order (src/render/fineTextures.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { read, write } from 'ktx-parse';
import { firstLevels } from '../tools/load/first';
import { queueFine, startFineTextures, fineSettled, resetFine, fineStats } from '../src/render/fineTextures';

const ROOT = path.resolve(import.meta.dirname, '..'), dir = path.join(ROOT, 'public/basis');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let M: any;
const module = async () => M ??= await (async () => { const box = { exports: {} as unknown }; new Function('module', 'exports', 'require', '__dirname', '__filename', fs.readFileSync(path.join(dir, 'basis_transcoder.js'), 'utf8'))(box, box.exports, createRequire(import.meta.url), dir, path.join(dir, 'basis_transcoder.js')); const m = await (box.exports as (o: object) => Promise<unknown>)({ wasmBinary: fs.readFileSync(path.join(dir, 'basis_transcoder.wasm')) }) as { initializeBasis(): void }; m.initializeBasis(); return m; })(); // the game's own transcoder
/** level → transcoded bytes, BC7 (6) as a desktop card gets it */
const transcode = async (buf: Uint8Array, level: number) => {
  const m = await module(), k = new m.KTX2File(buf);
  try { assert.ok(k.isValid()); assert.ok(k.startTranscoding()); const out = new Uint8Array(k.getImageTranscodedSizeInBytes(level, 0, 0, 6)); assert.ok(k.transcodeImage(out, level, 0, 0, 6, 0, -1, -1), `transcode level ${level}`); return { out, levels: k.getLevels(), width: k.getWidth() }; } finally { k.close(); k.delete(); }
};

for (const [name, file, px] of [
  ['UASTC normal map', 'textures/materials/sidewalk/normal.1024.ktx2', 256], ['ETC1S colour', 'textures/materials/sidewalk/albedo.2048.ktx2', 256],
  ['ETC1S with alpha', 'characters/rbh/bob01_c.2048.ktx2', 512], ['lettering', 'textures/exteriors/signs/signs2.1024.ktx2', 512],
] as [string, string, number][]) test(`first file, ${name}: every level is the full file's, bit for bit`, async () => {
  const full = new Uint8Array(fs.readFileSync(path.join(ROOT, 'public', file))), cut = firstLevels(read(full), px)!;
  assert.ok(cut); const first = write(cut, { keepWriter: true });
  assert.ok(first.length < full.length / 2, `${first.length} of ${full.length}`);
  const f0 = await transcode(first, 0), n0 = await transcode(full, 0), drop = n0.levels - f0.levels;
  assert.ok(drop > 0); assert.equal(f0.width, n0.width >> drop); assert.ok(f0.width <= px);
  for (let l = 0; l < f0.levels; l++) assert.deepEqual((await transcode(first, l)).out, (await transcode(full, l + drop)).out, `level ${l}`);
});

test('a texture no larger than the first size is not split', () => {
  assert.equal(firstLevels(read(fs.readFileSync(path.join(ROOT, 'public/textures/materials/sidewalk/normal.512.ktx2'))), 512), null);
});

test('full files: none before the start, two at a time in order, one upload a frame, a failure keeps the rest going', async () => {
  let frames = 0, inFrame = 0, most = 0, loading = 0, mostLoading = 0; const order: string[] = [], up: string[] = [];
  resetFine((cb) => { frames++; setTimeout(() => { inFrame = 0; cb(); }, 1); });
  const job = (url: string, o: number, fail = false) => queueFine({ url, order: o, load: async () => {
    order.push(url); mostLoading = Math.max(mostLoading, ++loading); await new Promise((r) => setTimeout(r, 2)); loading--;
    if (fail) throw new Error('HTTP 404');
    return () => { up.push(url); most = Math.max(most, ++inFrame); };
  } });
  job('car', 2); job('wall', 0); job('tree', 1, true); job('ground', -1);
  await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(order, []);
  const warn = console.warn; console.warn = () => undefined;
  startFineTextures(); await fineSettled(); console.warn = warn;
  assert.deepEqual(order, ['ground', 'wall', 'tree', 'car']); assert.deepEqual(up.sort(), ['car', 'ground', 'wall']);
  assert.equal(most, 1); assert.ok(frames >= 3); assert.equal(mostLoading, 2);
  assert.deepEqual(fineStats, { queued: 4, done: 3, failed: 1 });
});
