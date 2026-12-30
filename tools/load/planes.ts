/**
 * Build plugin: the character data in the build's output, rearranged so that the host's brotli finds more to take out
 * (characters/format.ts toPlanes). Every number comes back exactly. public/ is not touched, and a blob is only rearranged
 * where that saves at least 3 %. Off: PLANES=0.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Plugin } from 'vite';
import { toPlanes, type BlobDesc, type Planes } from '../../src/characters/format.ts';

const SIZE = { f32: 4, i16: 2, u16: 2, i8: 1, u8: 1, u32: 4, i32: 4 } as const, MAGIC = 0x58343754;
const wire = (b: Uint8Array) => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length; // about what the host does

/** the container with its blobs in planes where that pays; null when nothing changed or it is no container */
export function repackPlanes(input: Uint8Array): Uint8Array | null {
  const file = new Uint8Array(input); // a copy: a Buffer's slice() is a view, and the caller's bytes must stay as they are
  const v = new DataView(file.buffer, file.byteOffset, file.byteLength); if (file.length < 12 || v.getUint32(0, true) !== MAGIC) return null;
  const jl = v.getUint32(8, true), head = JSON.parse(new TextDecoder().decode(file.subarray(12, 12 + jl))) as { meta: unknown; blobs: BlobDesc[] }, base = 12 + jl, body = file.slice(base); let changed = false;
  for (const d of head.blobs) {
    if (d.filter?.kind === 'meshopt-idx' || d.planes) continue;
    const s = SIZE[d.type], b = body.subarray(d.offset, d.offset + d.length * s); if (b.length < 1024) continue;
    let best = wire(b) * 0.97, how: Planes | null = null, out: Uint8Array | null = null;
    for (const n of [1, 2, 3, 4]) for (const delta of [false, true]) { if (n * s === 1 && !delta) continue; const p = { rec: n * s, ...(delta ? { delta } : {}) }, o = toPlanes(b, p), w = wire(o); if (w < best) { best = w; how = p; out = o; } }
    if (how && out) { body.set(out, d.offset); d.planes = how; changed = true; }
  }
  if (!changed) return null;
  let json = JSON.stringify(head); while (new TextEncoder().encode(json).length % 4) json += ' ';
  const jb = new TextEncoder().encode(json), res = new Uint8Array(12 + jb.length + body.length), dv = new DataView(res.buffer);
  dv.setUint32(0, MAGIC, true); dv.setUint32(4, v.getUint32(4, true), true); dv.setUint32(8, jb.length, true); res.set(jb, 12); res.set(body, 12 + jb.length); return res;
}

export function planes(): Plugin {
  let out = 'dist';
  return { name: 'character-byte-planes', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir); }, closeBundle() {
    if (process.env.PLANES === '0') return; const t = Date.now(); let n = 0, a = 0, b = 0;
    const walk = (d: string) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.bin')) { const f = fs.readFileSync(p), r = repackPlanes(f); if (r) { fs.writeFileSync(p, r); n++; a += wire(f); b += wire(r); } } } };
    walk(path.join(out, 'characters')); console.log(`[planes] ${n} character files, ${(a / 1e6).toFixed(1)} -> ${(b / 1e6).toFixed(1)} MB compressed, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  } };
}
