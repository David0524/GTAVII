/**
 * Mean linear albedo of every KTX2 set the exteriors materials use, for the light bake's bounce colour (tools/gi/bake.mts).
 * Transcodes each 512 file to RGBA32 with three's own Basis transcoder and averages it in linear light.
 *   npx tsx tools/gi/albedo.mts        writes tools/gi/albedo.json
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { EXT_MATS } from '../../src/world/exteriors/materials';

const ROOT = path.resolve(import.meta.dirname, '../..'), LIB = path.join(ROOT, 'node_modules/three/examples/jsm/libs/basis');
const src = fs.readFileSync(path.join(LIB, 'basis_transcoder.js'), 'utf8');
const mod = { exports: {} as unknown };
vm.runInThisContext(`(function (module, exports, require, __dirname, __filename) { ${src}\nmodule.exports = BASIS; })`)(mod, mod.exports, createRequire(import.meta.url), LIB, path.join(LIB, 'basis_transcoder.js'));
/* eslint-disable @typescript-eslint/no-explicit-any */
const B: any = await (mod.exports as any)({ wasmBinary: fs.readFileSync(path.join(LIB, 'basis_transcoder.wasm')) });
B.initializeBasis();
const RGBA32 = 13, toLin = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const out: Record<string, [number, number, number]> = {};
for (const set of new Set(Object.values(EXT_MATS).map((d) => d.set).filter((s): s is string => !!s))) {
  const file = path.join(ROOT, 'public', set, 'albedo.512.ktx2');
  const k = new B.KTX2File(new Uint8Array(fs.readFileSync(file)));
  if (!k.isValid() || !k.startTranscoding()) throw new Error(`cannot transcode ${file}`);
  const buf = new Uint8Array(k.getImageTranscodedSizeInBytes(0, 0, 0, RGBA32));
  if (!k.transcodeImage(buf, 0, 0, 0, RGBA32, 0, -1, -1)) throw new Error(`transcode failed ${file}`);
  const s = [0, 0, 0]; for (let i = 0; i < buf.length; i += 4) for (let c = 0; c < 3; c++) s[c] += toLin[buf[i + c]];
  out[set] = s.map((v) => +(v / (buf.length / 4)).toFixed(4)) as [number, number, number];
  k.close(); k.delete();
}
fs.writeFileSync(path.join(import.meta.dirname, 'albedo.json'), JSON.stringify(out, null, 1) + '\n');
console.log(out);
