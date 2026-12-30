/** Small tools for the area's hand-built masonry (stfrancis.ts, station.ts): a wall with deep openings, sashes and glass in one call, crenels, arched corbels, a pointed roof. */
import type { FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
export type V3 = [number, number, number]; export type P2 = [number, number]; export type Lod = 0 | 1 | 2;
export interface Skin { m: MatKey; c: V3 }
const rnd = (a: number, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + 7.7) * 43758.5453; return v - Math.floor(v); };
export const rect = (s0: number, s1: number, y0: number, y1: number): Hole => ({ s0, s1, y0, y1, arch: false });
/** `top` is the crown of the arch */
export const arch = (s0: number, s1: number, y0: number, top: number): Hole => ({ s0, s1, y0, y1: top - (s1 - s0) / 2, arch: true });
/** the kit's wall takes one row of openings: storeys over one another are cut into bands, each with its own row */
export function rows(holes: Hole[], y0: number, y1: number): [Hole[], number, number][] {
  const top = (h: Hole) => (h.arch ? h.y1 + (h.s1 - h.s0) / 2 : h.y1), sets: { H: Hole[]; lo: number; hi: number }[] = [];
  for (const h of [...holes].sort((a, b) => a.y0 - b.y0)) { const q = sets[sets.length - 1]; if (q && h.y0 < q.hi - 0.01) { q.H.push(h); q.hi = Math.max(q.hi, top(h)); } else sets.push({ H: [h], lo: h.y0, hi: top(h) }); }
  return sets.length ? sets.map((q, i) => [q.H, i ? (sets[i - 1].hi + q.lo) / 2 : y0, i < sets.length - 1 ? (q.hi + sets[i + 1].lo) / 2 : y1]) : [[[], y0, y1]];
}
/** the wall between s0 and s1 in the current frame, its openings `deep` behind it. `rail`: a sash's meeting rail; `dark`: no glass, the dark of a hall */
export function pierced(k: Kit, t: FacadeTools, lod: Lod, w: Skin, s0: number, s1: number, y0: number, y1: number, holes: Hole[], o: { d?: number; deep?: number; rail?: boolean; dark?: boolean; trim?: Skin; frame?: V3; bars?: number; /** share of lit rooms */ lit?: number } = {}) {
  const d = o.d ?? 0, deep = o.deep ?? 0.24; k.resetState(); k.col = w.c; k.grime = 0.95; rows(holes, y0, y1).forEach(([H, a, b]) => t.wallWithHoles(k, w.m, s0, s1, a, b, H, d));
  for (const h of holes) { const r = (h.s1 - h.s0) / 2, c = h.s0 + r, N = lod === 2 ? 4 : 8, top = h.arch ? h.y1 + r : h.y1, b = d - deep, ring = (q: number): V3[] => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [c + r * Math.cos(a), h.y1 + r * Math.sin(a), q]; });
    k.col = w.c; k.poly(w.m, [[h.s0, h.y0, d], [h.s0, h.y0, b], [h.s0, h.y1, b], [h.s0, h.y1, d]], [1, 0, 0], 0.6); k.poly(w.m, [[h.s1, h.y0, b], [h.s1, h.y0, d], [h.s1, h.y1, d], [h.s1, h.y1, b]], [-1, 0, 0], 0.6);
    if (h.arch) { k.grime = 0.5; k.strip(w.m, ring(d), ring(b), true); } else k.poly(w.m, [[h.s0, h.y1, d], [h.s0, h.y1, b], [h.s1, h.y1, b], [h.s1, h.y1, d]], [0, -1, 0], 0.4);
    const sill = o.trim ?? w; k.col = sill.c; k.grime = 0.9; if (lod < 2 && h.y0 > y0 + 0.05) k.box(sill.m, h.s0 - 0.1, h.s1 + 0.1, h.y0 - 0.14, h.y0, b, d + 0.09, ['back'], 1, 0.6); else k.poly(sill.m, [[h.s0, h.y0, b], [h.s0, h.y0, d], [h.s1, h.y0, d], [h.s1, h.y0, b]], [0, 1, 0]);
    if (o.trim && lod < 2) { k.col = o.trim.c; if (h.arch) { const outer = ring(d + 0.05).map(([x, y, q]): V3 => [c + (x - c) * (1 + 0.2 / r), h.y1 + (y - h.y1) * (1 + 0.2 / r), q]); k.strip(o.trim.m, ring(d + 0.05), outer); } else k.box(o.trim.m, h.s0 - 0.14, h.s1 + 0.14, h.y1, h.y1 + 0.24, d, d + 0.05, ['back']); }
    k.col = null; const gm: MatKey = o.dark ? 'roofkit' : 'glass'; if (o.dark) k.col = [0.02, 0.019, 0.018]; else { k.rgb = t.glassRGB(rnd(c, h.y0) < (o.lit ?? 0.2), rnd(c * 1.7, h.y0 + 3), r, rnd(c, h.y1) < 0.5 ? (top - h.y0) * (0.35 + 0.5 * rnd(h.y0, c)) : 99, 0); k.uvMap = (s, y) => [s - c, y - h.y0]; }
    k.wall(gm, h.s0 - 0.01, h.s1 + 0.01, h.y0, h.y1, b + 0.01); if (h.arch) k.strip(gm, ring(0).map(([x]): V3 => [x, h.y1, b + 0.01]), ring(b + 0.01)); k.rgb = null; k.uvMap = null;
    if (o.dark || lod === 2) continue; k.col = o.frame ?? [0.1, 0.085, 0.065]; k.grime = 0.9; const f = (a: number, e: number, p: number, q: number) => k.box('paint', a, e, p, q, b + 0.01, b + 0.06, ['back']);
    f(h.s0, h.s0 + 0.07, h.y0, h.y1); f(h.s1 - 0.07, h.s1, h.y0, h.y1); f(h.s0, h.s1, h.y0, h.y0 + 0.08); if (!h.arch) f(h.s0, h.s1, h.y1 - 0.08, h.y1); if (o.rail !== false) f(h.s0, h.s1, h.y0 + (top - h.y0) * 0.5 - 0.035, h.y0 + (top - h.y0) * 0.5 + 0.035); for (let i = 1; i < (o.bars ?? 1); i++) f(h.s0 + (2 * r * i) / o.bars! - 0.04, h.s0 + (2 * r * i) / o.bars! + 0.04, h.y0, h.y1); }
  k.resetState();
}
export const block = (k: Kit, w: Skin, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['bottom'], g = 0.95) => { k.col = w.c; k.grime = g; k.box(w.m, s0, s1, y0, y1, d0, d1, skip, 1, 0.75); k.col = null; };
/** crenels along the front: merlons on a parapet already drawn */
export function crenels(k: Kit, w: Skin, s0: number, s1: number, y: number, d0: number, d1: number, wide = 0.95, gap = 0.7, h = 0.75) { const n = Math.max(1, Math.round((s1 - s0 + gap) / (wide + gap))), p = (s1 - s0 + gap) / n; for (let i = 0; i < n; i++) block(k, w, s0 + i * p, s0 + i * p + p - gap, y, y + h, d0, d1); }
/** a row of corbels under a projecting course */
export function corbels(k: Kit, w: Skin, s0: number, s1: number, y: number, h: number, proj: number, step: number, d = 0) { const n = Math.max(1, Math.round((s1 - s0) / step)), p = (s1 - s0) / n; for (let i = 0; i < n; i++) block(k, w, s0 + (i + 0.28) * p, s0 + (i + 0.72) * p, y, y + h, d, d + proj, ['back'], 0.75); }
/** a pointed roof over a polygon of points [s, d], eaves at y0 */
export function pointed(k: Kit, w: Skin, ring: P2[], y0: number, y1: number, at: P2) { k.col = w.c; k.grime = 0.95; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], u: V3 = [b[0] - a[0], 0, b[1] - a[1]], v: V3 = [at[0] - a[0], y1 - y0, at[1] - a[1]], n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), up = n[1] >= 0 ? 1 : -1, P: V3[] = [[a[0], y0, a[1]], [b[0], y0, b[1]], [at[0], y1, at[1]]]; k.poly(w.m, up > 0 ? P : [P[1], P[0], P[2]], [(n[0] / l) * up, (n[1] / l) * up, (n[2] / l) * up]); }); k.col = null; }
/** an upright prism over a polygon of points [s, d], each side a wall of its own in the outward frame: `side` draws it (length) */
export function prism(k: Kit, ring: P2[], side: (L: number, i: number) => void) { const f = k.f; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ts = (b[0] - a[0]) / L, td = (b[1] - a[1]) / L; k.f = { ox: f.ox + f.tx * a[0] + f.nx * a[1], oy: f.oy, oz: f.oz + f.tz * a[0] + f.nz * a[1], tx: f.tx * ts + f.nx * td, tz: f.tz * ts + f.nz * td, nx: 0, nz: 0 }; k.f.nx = -k.f.tz; k.f.nz = k.f.tx; side(L, i); }); k.f = f; }
export const turn = (cs: number, cd: number, r: number, n: number, off = 0): P2[] => Array.from({ length: n }, (_, i) => { const a = off - (i / n) * Math.PI * 2; return [cs + Math.cos(a) * r, cd + Math.sin(a) * r]; });
/** rock-faced ashlar over a wall already drawn: courses of blocks of uneven length, most of them standing out a little, each its own gray */
export function rockFace(k: Kit, w: Skin, s0: number, s1: number, y0: number, y1: number, holes: Hole[], seed: number, d = 0) {
  const n = Math.round((y1 - y0) / 0.46), c = (y1 - y0) / n; for (let j = 0; j < n; j++) { let s = s0 - rnd(seed, j) * 0.5; const y = y0 + j * c; for (let i = 0; s < s1; i++) { const l = 0.45 + 0.75 * rnd(seed + i * 3.3, j), a = Math.max(s0, s) + 0.015, b = Math.min(s1, s + l) - 0.015; s += l; const q = rnd(seed + i, j + 9);
    if (b - a < 0.12 || q < 0.3 || holes.some((h) => b > h.s0 - 0.16 && a < h.s1 + 0.16 && y + c > h.y0 - 0.16 && y < (h.arch ? h.y1 + (h.s1 - h.s0) / 2 : h.y1) + 0.26)) continue; const g = 0.74 + 0.42 * rnd(i, seed + j); k.col = w.c.map((v) => v * g) as V3; k.grime = 0.95; k.box(w.m, a, b, y + 0.015, y + c - 0.015, d, d + 0.03 + 0.09 * (q - 0.3), ['back'], 1, 0.9); } } k.col = null;
}
