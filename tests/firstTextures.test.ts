/** Two-step textures: the first file is the full file's own small mips (tools/load/first.ts), the full one follows in order (src/render/fineTextures.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { read, write } from 'ktx-parse';
import { firstLevels } from '../tools/load/first';
import * as THREE from 'three/webgpu';
import { assembleArray, emptyArray, putLayer } from '../src/render/MaterialLibrary';
import { queueFine, startFineTextures, fineSettled, resetFine, fineStats, onNearFine, setFineBusy } from '../src/render/fineTextures';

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
  ['Low cut of a colour map', 'textures/materials/sidewalk/albedo.512.ktx2', 256], ['UASTC normal map', 'textures/materials/sidewalk/normal.1024.ktx2', 256], ['ETC1S colour', 'textures/materials/sidewalk/albedo.2048.ktx2', 256],
  ['ETC1S with alpha', 'characters/rbh/bob01_c.2048.ktx2', 512], ['lettering', 'textures/exteriors/signs/signs2.1024.ktx2', 512],
] as [string, string, number][]) test(`first file, ${name}: every level is the full file's, bit for bit`, async () => {
  const full = new Uint8Array(fs.readFileSync(path.join(ROOT, 'public', file))), cut = firstLevels(read(full), px)!;
  assert.ok(cut); const first = write(cut, { keepWriter: true });
  assert.ok(first.length < full.length * 0.6, `${first.length} of ${full.length}`);
  const f0 = await transcode(first, 0), n0 = await transcode(full, 0), drop = n0.levels - f0.levels;
  assert.ok(drop > 0); assert.equal(f0.width, n0.width >> drop); assert.ok(f0.width <= px);
  for (let l = 0; l < f0.levels; l++) assert.deepEqual((await transcode(first, l)).out, (await transcode(full, l + drop)).out, `level ${l}`);
});

test('a texture no larger than the first size is not split', () => {
  assert.equal(firstLevels(read(fs.readFileSync(path.join(ROOT, 'public/textures/materials/sidewalk/normal.512.ktx2'))), 512), null);
});

/** a queue run by hand-made frames; steps: how many upload steps each job has */
const rig = (retry = 1) => {
  const r = { frames: 0, order: [] as string[], up: [] as string[], most: 0, mostLoading: 0 }; let inFrame = 0, loading = 0;
  resetFine((cb) => { r.frames++; setTimeout(() => { inFrame = 0; cb(); }, 1); }, retry);
  const job = (url: string, order: number | undefined, o: { fails?: number; steps?: number } = {}) => { let fails = o.fails ?? 0; queueFine({ url, order, load: async () => {
    r.order.push(url); r.mostLoading = Math.max(r.mostLoading, ++loading); await new Promise((f) => setTimeout(f, 2)); loading--;
    if (fails-- > 0) throw new Error('connection lost');
    return Array.from({ length: o.steps ?? 1 }, () => () => { r.up.push(url); r.most = Math.max(r.most, ++inFrame); });
  } }); };
  return { r, job };
};
test('full files: none before the start, far ones two at a time, one upload step a frame', async () => {
  const { r, job } = rig(); job('car', 22); job('wall', 20, { steps: 3 }); job('tree', 21); job('ground', 16);
  await new Promise((f) => setTimeout(f, 5)); assert.deepEqual(r.order, []);
  startFineTextures(); await fineSettled();
  assert.deepEqual(r.order, ['ground', 'wall', 'tree', 'car']); assert.equal(r.up.length, 6); assert.equal(r.most, 1); assert.ok(r.frames >= 6); assert.equal(r.mostLoading, 2);
  assert.equal(r.up.lastIndexOf('wall') - r.up.indexOf('wall'), 2, 'a job\'s steps stay together');
});
test('full files: a dropped connection is retried until it works, quietly, without holding the others up', async () => {
  const { r, job } = rig(5), warn = console.warn; let said = 0; console.warn = () => { said++; };
  job('ground', 0, { fails: 3 }); job('wall', 1); startFineTextures(); await fineSettled(); console.warn = warn;
  assert.deepEqual(r.up, ['wall', 'ground']); assert.equal(fineStats.retried, 3); assert.equal(fineStats.done, 2); assert.equal(fineStats.broken, 0); assert.equal(said, 0);
});
test('full files: an upload that throws ends only its own job', async () => {
  const { r, job } = rig(), warn = console.warn; console.warn = () => undefined;
  queueFine({ url: 'bad', order: 0, load: async () => [() => { throw new Error('x'); }] }); job('good', 1); startFineTextures(); await fineSettled(); console.warn = warn;
  assert.deepEqual(r.up, ['good']); assert.equal(fineStats.broken, 1);
});
test('layer by layer gives the same array as all at once, and marks only the layer it put', () => {
  const layer = (v: number) => new THREE.CompressedTexture([{ data: new Uint8Array(64).fill(v), width: 8, height: 8 }, { data: new Uint8Array(16).fill(v + 1), width: 4, height: 4 }] as never, 8, 8, THREE.RGBA_BPTC_Format as never);
  const once = assembleArray([layer(1), layer(5), layer(9)]) as THREE.CompressedArrayTexture, src = [layer(1), layer(5), layer(9)], step = emptyArray(src);
  src.forEach((t, k) => { putLayer(step, t, k); assert.deepEqual([...step.layerUpdates], [k]); step.clearLayerUpdates(); assert.equal(t.mipmaps.length, 0); });
  assert.deepEqual(step.mipmaps, once.mipmaps); assert.equal(step.image.depth, 3); assert.equal(step.format, once.format);
  assert.throws(() => emptyArray([layer(1), new THREE.CompressedTexture([{ data: new Uint8Array(16), width: 4, height: 4 }] as never, 4, 4, THREE.RGBA_BPTC_Format as never)]), /differ/);
});
test('full files come nearest first, and the near ones say when they are all in', async () => {
  const { r, job } = rig(); let near = 0; onNearFine(() => { near = r.up.length; });
  for (const u of ['vegetation/tex/bark_elm_normal', 'textures/exteriors/slate_roof/normal', 'textures/exteriors/brick_painted/orm', 'materials/brick_tenement+brownstone', 'materials/asphalt_road+sidewalk']) job(u, undefined);
  assert.equal(fineStats.nearLeft, 2); startFineTextures(); await fineSettled();
  assert.deepEqual(r.order, ['materials/asphalt_road+sidewalk', 'textures/exteriors/brick_painted/orm', 'materials/brick_tenement+brownstone', 'vegetation/tex/bark_elm_normal', 'textures/exteriors/slate_roof/normal']);
  assert.ok(near >= 2); assert.equal(fineStats.nearLeft, 0);
});
test('near files come six at a time', async () => {
  const { r, job } = rig(); for (let k = 0; k < 9; k++) job(`near${k}`, 5); job('far', 40); startFineTextures(); await fineSettled();
  assert.equal(r.mostLoading, 6); assert.equal(r.order.at(-1), 'far'); assert.equal(r.up.length, 10);
});
test('no upload in a frame that builds shaders, unless that never ends', async () => {
  const { r, job } = rig(); let builds = 5; setFineBusy(() => { const b = builds > 0; if (b) builds--; else assert.equal(builds, 0); return b; });
  job('near', 5, { steps: 3 }); startFineTextures(); await fineSettled(); assert.equal(r.up.length, 3); assert.equal(r.most, 1); assert.equal(fineStats.heldFrames, 5); assert.ok(r.frames >= 8);
  setFineBusy(() => true); job('stuck', 5); await fineSettled(); assert.equal(r.up.length, 4); assert.equal(fineStats.heldFrames, 5 + 599);
});
test('the ground goes alone and first; if it fails the others do not wait for it', async () => {
  for (const fails of [0, 1]) {
    const { r, job } = rig(30); let withGround = 0, ground = false;
    queueFine({ url: 'materials/asphalt_road+sidewalk', load: async () => { r.order.push('ground'); ground = true; await new Promise((f) => setTimeout(f, 10)); ground = false; if (r.order.filter((x) => x === 'ground').length <= fails) throw new Error('lost'); return [() => { r.up.push('ground'); }]; } });
    for (let k = 0; k < 4; k++) queueFine({ url: `wall${k}`, order: 5, load: async () => { r.order.push(`wall${k}`); if (ground) withGround++; return [() => { r.up.push(`wall${k}`); }]; } });
    void job; startFineTextures(); await fineSettled();
    assert.equal(r.order[0], 'ground'); assert.equal(withGround, 0); assert.equal(r.up.length, 5); assert.equal(r.up[0], fails ? 'wall0' : 'ground');
  }
});
