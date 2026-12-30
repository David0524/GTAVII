/**
 * What the crowd drops and the feet push to the wall and the curb, with a body of its own: a tabloid trodden and folded back, wads, a cup on its side, a can, a
 * flattened pack, butts. About a meter long, 40 cm deep, ankle high. The flat pieces round it are decals (dressing.ts); what the wind moves is weather's.
 * Prints come from the newsstand's atlas. Same frame as workKit: x along the wall or curb, the thick side at z 0. Placed by tools/streets/shopWork.ts.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** one triangle or quad with the normal its corners give, turned up if it lies */
function face(k: Kit, m: 'papers' | 'roofkit', p: V3[], uv?: [number, number][]) {
  const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) return;
  let i = 0; if (uv) k.uvMap = () => uv[i++ % uv.length]; k.poly(m, p, [n[0] / l, n[1] / l, n[2] / l], 1); k.uvMap = null;
}
/** a sheet w x d at (x, z), turned by t, printed with `px` (1024ths of the atlas): creased along a few lines, a corner folded over, its edges lifted */
function sheet(k: Kit, x: number, z: number, t: number, w: number, d: number, px: number[], tone: number, rough: number, seed: number, nx: number, nz: number) {
  const c = Math.cos(t), s = Math.sin(t), crease = Array.from({ length: 4 }, (_, i) => { const a = rnd(seed, i) * 3.14; return [Math.cos(a), Math.sin(a), (rnd(seed, i + 5) - 0.5) * 0.7, 0.35 + rnd(seed, i + 9) * 0.65]; });
  const H = (u: number, v: number) => { let h = 0; for (const [a, b, o, f] of crease) h += Math.max(0, 1 - Math.abs((u - 0.5) * a + (v - 0.5) * b - o) * 5.5) * f; const e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2; return 0.004 + rough * (h * 0.6 + Math.max(0, e - 0.7) * (1 + Math.sin(u * 9 + v * 7 + seed)) * 1.1 + rnd(seed, Math.round(u * 40) + Math.round(v * 40) * 57) * 0.25); };
  const P = (i: number, j: number): V3 => { const u = i / nx, v = j / nz, h = H(u, v), q = 1 - rough * 2, a = (u - 0.5) * w * q + (rnd(seed, i * 7 + j * 31 + 90) - 0.5) * rough * 0.5, b = (v - 0.5) * d * q + (rnd(seed, i * 11 + j * 17 + 190) - 0.5) * rough * 0.5; return [x + a * c - b * s, h, z + a * s + b * c]; }, U = (i: number, j: number): [number, number] => [(px[0] + ((px[2] - px[0]) * i) / nx) / 1024, 1 - (px[1] + ((px[3] - px[1]) * j) / nz) / 1024];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = tone * (0.82 + rnd(seed, i * 3 + j * 13 + 300) * 0.3); k.rgb = [v, v * 0.96, v * 0.88]; if ((i + j) % 2) { face(k, 'papers', [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], [U(i, j + 1), U(i + 1, j + 1), U(i + 1, j)]); face(k, 'papers', [P(i, j + 1), P(i + 1, j), P(i, j)], [U(i, j + 1), U(i + 1, j), U(i, j)]); } else { face(k, 'papers', [P(i, j + 1), P(i + 1, j + 1), P(i, j)], [U(i, j + 1), U(i + 1, j + 1), U(i, j)]); face(k, 'papers', [P(i + 1, j + 1), P(i + 1, j), P(i, j)], [U(i + 1, j + 1), U(i + 1, j), U(i, j)]); } }
  k.rgb = null;
}
/** a wad of newsprint or of brown bag paper */
function wad(k: Kit, x: number, z: number, r: number, print: number, tone: number, seed: number, seg: number) {
  const rows = seg > 6 ? 4 : 3, at = (i: number, j: number): V3 => { const a = ((i % seg) / seg) * 6.283 + j * 0.4, b = (j / rows) * 3.1416, q = j === 0 || j === rows ? 0 : i % seg, l = r * (0.72 + rnd(seed, q * 7 + j * 29) * 0.5); return [x + Math.cos(a) * Math.sin(b) * l, Math.max(0.002, r * 0.72 - Math.cos(b) * l * 0.85), z + Math.sin(a) * Math.sin(b) * l]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const v = tone * (0.6 + rnd(seed, i * 5 + j * 41 + 7) * 0.5), T = (p: V3[]) => { const u0 = (print * 256 + 20 + rnd(seed, i * 3 + j) * 180) / 1024, v0 = 1 - (120 + rnd(seed, i + j * 9) * 100) / 1024; if (print < 0) { k.col = [v * 0.62, v * 0.45, v * 0.28]; k.grime = 1; face(k, 'roofkit', p); } else { k.rgb = [v, v * 0.96, v * 0.88]; face(k, 'papers', p, [[u0, v0], [u0 + 0.05, v0], [u0 + 0.02, v0 + 0.05]]); k.rgb = null; } }; const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1); if (j > 0) T([A, C, B]); if (j < rows - 1) T([A, D, C]); }
}
/** a paper cup or a can on its side, trodden a little */
function tube(k: Kit, x: number, z: number, t: number, len: number, r0: number, r1: number, seg: number, bands: [number, V3][], open: boolean) {
  const ax: V3 = [Math.cos(t), 0, Math.sin(t)], flat = 0.8; let from = 0; const ring = (f: number) => r0 + (r1 - r0) * f, at = (f: number, i: number): V3 => { const a = (i / seg) * 6.283, r = ring(f), y = Math.sin(a) * r * flat, w = Math.cos(a) * r; return [x + ax[0] * len * f - ax[2] * w, Math.max(r0, r1) * flat + y, z + ax[2] * len * f + ax[0] * w]; };
  k.grime = 1; for (const [to, col] of bands) { k.col = col; for (let i = 0; i < seg; i++) face(k, 'roofkit', [at(from, i), at(from, i + 1), at(to, i + 1), at(to, i)]); from = to; }
  if (open) { k.col = [0.16, 0.12, 0.08]; for (let i = 0; i < seg; i++) face(k, 'roofkit', [at(1, i + 1), at(1, i), at(0.05, i), at(0.05, i + 1)]); } else { k.col = [0.4, 0.4, 0.4]; for (const [f, d] of [[0, 1], [1, -1]] as const) for (let i = 1; i < seg - 1; i++) { const p = [at(f, 0), at(f, i), at(f, i + 1)]; face(k, 'roofkit', d < 0 ? p : p.reverse()); } }
}

export function litter(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const r = (i: number) => rnd(seed * 3.7 + 2, i), page = (seed * 3) % 4, fold: [number, number] = r(0) < 0.5 ? [0, 0.5] : [0.4, 1];
  if (lod === 2) { k.col = [0.24, 0.22, 0.18]; k.grime = 1; const w = 0.22, z = 0.16; k.poly('roofkit', [[-w, 0.03, z + w * 0.7], [w, 0.012, z + w * 0.7], [w, 0.04, z - w * 0.5], [-w, 0.012, z - w * 0.5]], [0, 1, 0], 1); k.lathe('roofkit', [0.34, 0, 0.1], [0, 1, 0], [[0.05, 0.01], [0.055, 0.05], [0, 0.085]], 5, [false, false]); k.col = null; return; }
  const n = lod === 0 ? 1 : 0;
  // a tabloid read, dropped and walked on: folded once, the half below looking out
  const px = [page * 256 + 4, 4 + 248 * fold[0], page * 256 + 252, 4 + 248 * fold[1]];
  if (r(1) < 0.8) { sheet(k, -0.2 + r(2) * 0.16, 0.2, (r(3) - 0.5) * 1.6, 0.3, 0.2, [px[0], 180, px[2], 250], 0.42, 0.02, seed + 20, 4 + n * 2, 3 + n); k.f = { ...k.f, oy: k.f.oy + 0.012 }; sheet(k, -0.16 + r(2) * 0.16, 0.19, (r(3) - 0.5) * 1.6 + 0.12, 0.28, 0.185, px, 0.56, 0.026, seed + 1, 5 + n * 3, 4 + n * 2); k.f = { ...k.f, oy: k.f.oy - 0.012 }; }
  // a handbill or two, gone gray
  for (let i = 0; i < 2; i++) if (r(10 + i) < 0.6) { const c = Math.floor(r(12 + i) * 5); sheet(k, 0.1 + r(14 + i) * 0.4, 0.08 + r(16 + i) * 0.3, r(18 + i) * 6.28, 0.13, 0.19, [c * 144 + 2, 274, c * 144 + 142, 494], 0.44 + r(20 + i) * 0.16, 0.018, seed * 5 + i, 3 + n * 2, 3 + n * 2); }
  for (let i = 0; i < 2 + (seed % 2); i++) wad(k, -0.42 + r(24 + i) * 0.9, 0.05 + r(28 + i) * 0.12, 0.026 + r(32 + i) * 0.028, r(36 + i) < 0.7 ? (page + i) % 4 : -1, 0.62, seed * 11 + i, lod === 0 ? 9 : 6);
  if (r(40) < 0.7) { const v = 0.42 + r(41) * 0.1; tube(k, 0.18 + r(42) * 0.2, 0.09 + r(43) * 0.1, r(44) * 6.28, 0.095, 0.027, 0.038, lod === 0 ? 12 : 7, [[0.22, [v, v, v * 0.94]], [0.5, [0.05, 0.1, 0.24]], [0.97, [v, v, v * 0.94]], [1, [v * 0.8, v * 0.8, v * 0.75]]], true); }
  if (r(46) < 0.45) tube(k, -0.45 + r(47) * 0.15, 0.1 + r(48) * 0.15, r(49) * 6.28, 0.122, 0.032, 0.032, lod === 0 ? 12 : 7, [[0.05, [0.4, 0.4, 0.4]], [0.3, [0.3, 0.03, 0.03]], [0.62, [0.46, 0.45, 0.42]], [0.95, [0.3, 0.03, 0.03]], [1, [0.4, 0.4, 0.4]]], false);
  if (lod === 0) for (let i = 0; i < 16; i++) { const x = (r(60 + i) - 0.5) * 1.05, z = 0.01 + r(80 + i) ** 2 * 0.36, a = r(100 + i) * 3.14, l = 0.011 + r(120 + i) * 0.009, c = Math.cos(a) * l, s = Math.sin(a) * l; k.col = r(140 + i) < 0.6 ? [0.38, 0.35, 0.29] : [0.3, 0.17, 0.08]; k.grime = 1; k.bar('roofkit', [x - c, 0.005, z - s], [x + c, 0.005, z + s], 0.008); }
  k.col = null; k.grime = 1;
}
export const LITTER: Record<string, { half: number; deep: number; r: number }> = { litter: { half: 0.55, deep: 0.45, r: 0 } };
export const LITTER_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { litter };
