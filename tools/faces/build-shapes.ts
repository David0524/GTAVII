/**
 * The face's movements for every ICT head: ICT-FaceKit Light's expression shapes (MIT, USC ICT) as one small shared file.
 *   npx tsx tools/faces/build-shapes.ts --src /home/user/ict-vgl/ict-facekit/FaceXModel
 * Writes public/characters/rb/face_shapes.bin: per shape, the vertices it moves (delta-coded ids) and how far (int16, scaled),
 * plus the table that finds a baked head's vertices again (their atlas UV -> ICT vertex: bakes keep no source ids).
 * ICT is linear (identity + expression), so the same offsets fit every synthesised identity. Loaded for close-ups only.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { writeContainer } from '../../src/characters/format';
const args = process.argv.slice(2), src = args[args.indexOf('--src') + 1], S = 0.01, EPS = 0.00012; // moves under 0.12 mm are dropped
const verts = (f: string) => { const o: number[] = []; for (const l of fs.readFileSync(path.join(src, f), 'utf8').split('\n')) if (l.startsWith('v ')) { const p = l.split(/\s+/); o.push(+p[1] * S, +p[2] * S, +p[3] * S); } return Float64Array.from(o); };
const N = verts('generic_neutral_mesh.obj'), nv = N.length / 3;
const skip = /neutral|identity|PupilDilate|eyeLookIn|eyeLookOut/;
const names = fs.readdirSync(src).filter((f) => f.endsWith('.obj') && !skip.test(f)).map((f) => f.slice(0, -4)).sort();
const used = (k: number) => !(k >= 21451 + 1570 * 2); // skin, sockets, gums, teeth, eyeballs; lashes are added below
const LASH = [24591, nv]; // (irises, films and lashes: only the lashes are drawn; offsets there cost little)
const ids: number[] = [], d: number[] = [], start: number[] = [0], scale: number[] = [];
for (const n of names) {
  const P = verts(`${n}.obj`), hit: number[] = []; let mx = 0;
  for (let k = 0; k < nv; k++) { if (!used(k) && k < LASH[0]) continue; const x = P[k * 3] - N[k * 3], y = P[k * 3 + 1] - N[k * 3 + 1], z = P[k * 3 + 2] - N[k * 3 + 2]; if (Math.hypot(x, y, z) > EPS) { hit.push(k); mx = Math.max(mx, Math.abs(x), Math.abs(y), Math.abs(z)); } }
  const s = mx / 32767 || 1; scale.push(s); let last = 0;
  for (const k of hit) { ids.push(k - last); last = k; for (let a = 0; a < 3; a++) d.push(Math.round((P[k * 3 + a] - N[k * 3 + a]) / s)); }
  start.push(ids.length); console.log(n.padEnd(18), String(hit.length).padStart(6), 'vertices', (mx * 1000).toFixed(1), 'mm');
}
// the UV table: bake-ict.ts's own packing, repeated for every (vertex, uv) pair of the drawn parts
const uvs: [number, number][] = [], pairs = new Map<string, [number, number]>();
for (const l of fs.readFileSync(path.join(src, 'generic_neutral_mesh.obj'), 'utf8').split('\n')) {
  if (l.startsWith('vt ')) { const p = l.split(/\s+/); uvs.push([+p[1], +p[2]]); }
  else if (l.startsWith('f ')) { const c = l.trim().split(/\s+/).slice(1).map((t) => t.split('/').map((x) => +x - 1)); const cu = c.reduce((s, e) => s + uvs[e[1]][0], 0) / c.length; for (const e of c) pairs.set(`${e[0]}/${e[1]}/${Math.floor(cu * 2)}`, [e[0], e[1]]); }
}
const P = { face: [0, 11248], mouth: [11248, 13294], socket: [13294, 14062], gums: [14062, 17039], teeth: [17039, 21451], eye: [21451, 24591] } as Record<string, number[]>;
const CELL: Record<string, [number, number, number]> = { face: [0, 0.5, 0.5], scalp: [0.5, 0.5, 0.5], mouth: [0.5, 0.5, 0.5], socket: [0.5, 0.5, 0.5], eye: [0, 0.25, 0.25], teeth: [0.25, 0.25, 0.25], gums: [0.5, 0.25, 0.25], lash: [0.75, 0.25, 0.25] };
const TILE: Record<string, number> = { face: 0, scalp: 1, mouth: 1, socket: 1, eye: 0, teeth: 3, gums: 2, lash: 6 };
const row: [number, number, number][] = [], seen = new Set<string>();
for (const [key, [k, t]] of pairs) {
  const half = +key.split('/')[2], cu = half / 2;
  let reg = k >= 24591 ? 'lash' : Object.keys(P).find((p) => k >= P[p][0] && k < P[p][1])!; if (reg === 'face' && cu >= 1) reg = 'scalp';
  let fu = uvs[t][0] - (reg === 'lash' ? half / 2 : TILE[reg]), fv = uvs[t][1]; if (reg === 'lash') { if (half < 12) continue; fu *= 2; }
  fu = Math.min(1, Math.max(0, fu)); fv = Math.min(1, Math.max(0, fv)); const [u0, v0, sz] = CELL[reg];
  const u = Math.round((u0 + (0.006 + 0.988 * fu) * sz) * 65535), v = Math.round((v0 + (0.006 + 0.988 * fv) * sz) * 65535), q = `${u},${v},${k}`; if (!seen.has(q)) { seen.add(q); row.push([k, u, v]); }
}
row.sort((a, b) => a[0] - b[0]);
const out = writeContainer({ names, start, scale, licence: 'MIT (ICT-FaceKit, Copyright (c) 2020 USC Institute for Creative Technologies)' },
  { ids: Uint16Array.from(ids), d: Int16Array.from(d), tk: Uint16Array.from(row, (r) => r[0]), tu: Uint16Array.from(row, (r) => r[1]), tv: Uint16Array.from(row, (r) => r[2]), base: Float32Array.from(N) }, { d: { kind: 'delta3', seg: d.length }, tk: { kind: 'delta', seg: row.length, stride: 1 } });
const f = path.resolve(import.meta.dirname, '../../public/characters/rb/face_shapes.bin'); fs.writeFileSync(f, out);
console.log(`${names.length} shapes, ${ids.length} moved vertices, table ${row.length}; ${(out.length / 1048576).toFixed(2)} MiB, gzip ${(zlib.gzipSync(out).length / 1048576).toFixed(2)} MiB`);
