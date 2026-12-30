/** What the stone and iron fronts on Fifth share: walls of jointed blocks with rows of openings, ledges, iron parts, parts drawn on a slant, soot, party walls. */
import type { FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { SM, face, joints, paint, run, stone } from './fifth277';
type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', IRON: V3 = [0.03, 0.032, 0.03], BACK: V3 = [0.75, 0.78, 0.8];
let K: Kit, T: FacadeTools, L: Lod;
/** the kit and tools for the parts below: call it after `begin` */
export const masonry = (k: Kit, t: FacadeTools, l: Lod) => { K = k; T = t; L = l; };
export const h1 = (v: number) => { const q = Math.sin(v * 127.1) * 43758.5453; return q - Math.floor(q); }, gloss = (c: V3, g = 1): V3 => [(c[0] * g) / 0.19, (c[1] * g) / 0.15, (c[2] * g) / 0.11];
export const box = (c: V3, g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['back'], top = 1.1, foot = 0.7) => { stone(c, g); K.box(SM(), s0, s1, y0, y1, d0, d1, skip, top * g, foot * g); };
export const iron = (g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['back']) => { paint(L === 2 ? IRON : gloss(IRON), g); K.box(L === 2 ? 'paint' : 'sash', s0, s1, y0, y1, d0, d1, skip, g * 1.5, g * 0.5); };
let quiet = false;
/** walls nobody comes near (an alley, a far end): on High without their joints */
export const away = (f: () => void) => { quiet = true; f(); quiet = false; };
/** a stone wall with openings, joints between its blocks */
export function wall(c: V3, len: number, y0: number, y1: number, hs: Hole[], g = 0.95) { stone(c, g); if (L === 2) { K.wall(LIME, 0, len, y0, y1); return; } const rows = [...new Set(hs.map((h) => h.y0))].sort((p, q) => p - q).map((y) => hs.filter((h) => h.y0 === y)); /* (the wall takes its openings row by row) */ let lo = y0; rows.forEach((r, i) => { const hi = i + 1 < rows.length ? (r[0].y1 + rows[i + 1][0].y0) / 2 : y1; T.wallWithHoles(K, SM(), 0, len, lo, hi, r); lo = hi; }); if (!rows.length) K.wall(SM(), 0, len, y0, y1); if (!(quiet && L)) joints(0, len, y0, y1, c, 0, (x, y) => hs.every((h) => { const r = (h.s1 - h.s0) / 2; return h.arch && y > h.y1 ? Math.hypot(x - (h.s0 + h.s1) / 2, y - h.y1) > r + 0.03 : x < h.s0 - 0.01 || x > h.s1 + 0.01 || y < h.y0 - 0.01 || y > h.y1 + 0.01; })); }
/** draw on the flat between two points of a plan (s along the front, d out of it): there s runs from the first to the second */
export function on(p: P2, q: P2, f: (len: number) => void) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = K.f; K.f = { ...k, ox: k.ox + k.tx * p[0] + k.nx * p[1], oz: k.oz + k.tz * p[0] + k.nz * p[1], tx: k.tx * ex[0] + k.nx * ex[1], tz: k.tz * ex[0] + k.nz * ex[1], nx: -k.tx * ex[1] + k.nx * ex[0], nz: -k.tz * ex[1] + k.nz * ex[0] }; f(l); K.f = k; }
/** soot under a ledge, in runs */
export const soot = (a: number, b: number, y: number, n: number, seed: number, h = 1.4, d = 0.006) => { if (L < 2) for (let i = 0; i < n; i++) { const w = 0.15 + h1(seed + i * 3.7) * 0.5; run(a + w + h1(seed + i * 1.9) * (b - a - 2 * w), w, y, h * (0.4 + h1(seed + i * 5.1)), d, 0.38); } };
export const back = (a: P2, b: P2, top: number, y0 = -0.8) => { const l = face(a, b); paint(BACK, 0.85); K.wall('brick', 0, l, y0, top); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); K.box('roofkit', 0, l, top - 0.02, top + 0.12, -0.3, 0.04, []); } };
