/** What the towers east and north of Fifth share: flat walls in vertex color, windows flush with them, closed outlines, and one switch between the version for any
 *  distance (walls and windows drawn in one by 'farwall') and the near one. `start` first; then everything here draws into that building. */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { begin, face, goods, onGlass, paint, pane, pool, sign } from '../fifth/fifth277';
import { JOSEFIN } from '../fifth/lettersJosefin';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
export let K: Kit, L: Lod = 1, FAR = false;
/** the lowest step draws windows over 24 m as the far version does, a wall and all its windows in one: a tower's upper floors were most of its triangles there */
let HIGH: ((f: (w: ReturnType<typeof farOnly>) => void) => void) | null = null; const OVER = 24;
let W: ReturnType<typeof farOnly> | null = null, OY = 0, WALL: V3 = [0.5, 0.5, 0.5];
/** `wall`: the building's own color; `keep`: materials that stay themselves at any distance (a steel crown) */
export function start(k: Kit, oy: number, lod: Lod, t: FacadeTools, far: boolean, seed: number, wall: V3, keep: MatKey[] = []) {
  K = k; FAR = far; L = far ? 2 : lod; OY = oy; WALL = wall; begin(k, t, L, oy, seed); W = null; HIGH = null;
  if (!far) { if (L === 2) { const own = k.poly, w = farOnly(k, wall), flatOnes = k.poly; k.poly = own; HIGH = (f) => { k.poly = flatOnes; f(w); k.poly = own; }; } return; }
  const own = k.poly.bind(k); W = farOnly(k, wall); const flatOnes = k.poly.bind(k); k.poly = (m, pts, nl, g, c) => (keep.includes(m) ? own(m, pts, nl, g, c) : flatOnes(m, pts, nl, g, c));
}
/** a side whose street lies `dy` higher or lower than the main front's, where the building is seated: drawn on its own level */
export function lift(dy: number, t: FacadeTools, f: () => void) { begin(K, t, L, OY + dy, 7); OY += dy; f(); OY -= dy; begin(K, t, L, OY, 11); }
/** what the flat walls are drawn in: vertex color alone */
export const M = (): MatKey => (FAR || L === 2 ? 'paint' : 'roofkit');

/** `n` windows side by side on each of `rows` floors, flush with the wall; `w`: the share of a bay that is glass; `h`: of a floor */
export function windows(a: number, b: number, y0: number, y1: number, rows: number, n: number, w = 0.52, h = 0.55, d = 0.02, /** the wall's color in the far version, which draws wall and windows in one */ far: V3 = WALL) {
  if (W) { paint(far, 1); W.windows(a, b, y0, y1, rows, n, false, d); return; } const bw = (b - a) / n, fh = (y1 - y0) / rows;
  if (HIGH && y1 > OVER) { const low = Math.max(0, Math.min(rows, Math.ceil((OVER - y0) / fh))); if (rows > low) HIGH((q) => { paint(far, 1); q.windows(a, b, y0 + low * fh, y1, rows - low, n, false, d); }); rows = low; }
  for (let r = 0; r < rows; r++) { const u = y0 + fh * (r + 0.28), v = u + fh * h; for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * bw; pane(c - (bw * w) / 2, c + (bw * w) / 2, u, v, d, 0.17, L < 2); } }
}
/** a plain wall of the color `c`, the whole length */
export const flat = (c: V3, a: number, b: number, y0: number, y1: number, d = 0, g = 1) => { const skin = FAR || L === 2 ? undefined : SKIN.get(c); paint(skin ? skin[1] : c, g); K.wall(skin ? skin[0] : M(), a, b, y0, y1, d); };
/** a wall color that near by is a real surface with its own texture, tinted so that its average stays that color */
const SKIN = new Map<V3, [MatKey, V3]>(), DRAWN: Partial<Record<MatKey, V3>> = { brick: [0.37, 0.2146, 0.1344], limestone_smooth: [0.541, 0.503, 0.422] };
export const surface = (c: V3, m: 'brick' | 'limestone_smooth') => { const d = DRAWN[m]!; SKIN.set(c, [m, [c[0] / d[0], c[1] / d[1], c[2] / d[2]]]); };
/** level bands, `n` of them, over a..b */
export const bands = (c: V3, a: number, b: number, y0: number, y1: number, n: number, share: number, d = 0.03) => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) flat(c, a, b, y0 + h * (i + 0.5 - share / 2), y0 + h * (i + 0.5 + share / 2), d); };

/** the walls round a closed outline (given clockwise as seen from above, north up: then every wall looks out), each handed to `f` with its number */
export function around(P: P2[], f: (len: number, i: number) => void) { for (let i = 0; i < P.length; i++) f(face(P[(i + 1) % P.length], P[i]), i); }
export const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export function top(P: P2[], y: number, c: V3 = [0.2, 0.19, 0.18]) { K.resetState(); for (let i = 1; i + 1 < P.length; i++) { const t: V3[] = [P[0], P[i + 1], P[i]].map(([x, z]) => [x, OY + y, z]); if (FAR) K.farRoof(t, c); else { K.rgb = c; K.worldPoly(M(), t, [0, 1, 0]); } } K.resetState(); }

/** A stepped mass from boxes [x0, x1, z0, z1, top]: the highest box counts on every spot, and only walls that show are drawn, each straight run once.
 *  `wall(len, lo, hi, side, at)`: frame set, left to right from outside; side 0 north, 1 east, 2 south, 3 west; `at` the line's x or z, `mid` the run's middle on it */
export function terraces(B: [number, number, number, number, number][], foot: number, wall: (len: number, lo: number, hi: number, side: 0 | 1 | 2 | 3, at: number, mid: number) => void, roof: V3 = [0.2, 0.19, 0.18]) {
  const uniq = (v: number[]) => [...new Set(v)].sort((a, b) => a - b), xs = uniq(B.flatMap((b) => [b[0], b[1]])), zs = uniq(B.flatMap((b) => [b[2], b[3]])), nx = xs.length - 1, nz = zs.length - 1;
  const H = Array.from({ length: nz }, (_, j) => Array.from({ length: nx }, (_, i) => { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; return Math.max(foot, ...B.filter((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]).map((b) => b[4])); })), at = (i: number, j: number) => H[j]?.[i] ?? foot;
  const line = (n: number, m: number, here: (u: number) => number, there: (u: number) => number, emit: (u0: number, u1: number, lo: number, hi: number) => void) => { void m; for (let u = 0; u < n; ) { const hi = here(u), lo = there(u); let v = u + 1; while (v < n && here(v) === hi && there(v) === lo) v++; if (hi > lo) emit(u, v, lo, hi); u = v; } };
  for (let j = 0; j <= nz; j++) { line(nx, j, (i) => at(i, j), (i) => at(i, j - 1), (a, b, lo, hi) => wall(face([xs[b], zs[j]], [xs[a], zs[j]]), lo, hi, 0, zs[j], (xs[a] + xs[b]) / 2)); line(nx, j, (i) => at(i, j - 1), (i) => at(i, j), (a, b, lo, hi) => wall(face([xs[a], zs[j]], [xs[b], zs[j]]), lo, hi, 2, zs[j], (xs[a] + xs[b]) / 2)); }
  for (let i = 0; i <= nx; i++) { line(nz, i, (j) => at(i - 1, j), (j) => at(i, j), (a, b, lo, hi) => wall(face([xs[i], zs[b]], [xs[i], zs[a]]), lo, hi, 1, xs[i], (zs[a] + zs[b]) / 2)); line(nz, i, (j) => at(i, j), (j) => at(i - 1, j), (a, b, lo, hi) => wall(face([xs[i], zs[a]], [xs[i], zs[b]]), lo, hi, 3, xs[i], (zs[a] + zs[b]) / 2)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; ) { const h = at(i, j); let v = i + 1; while (v < nx && at(v, j) === h) v++; if (h > foot) top(rect(xs[i], xs[v], zs[j], zs[j + 1]), h, roof); i = v; }
}

export const BRONZE: V3 = [0.15, 0.108, 0.066];
/** a flat piece of any outline that looks toward the street, whichever way round its points are given */
export const facet = (m: MatKey, p: V3[]) => { let n: V3 = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; } const l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1; K.poly(m, n[2] < 0 ? p.slice().reverse() : p, [n[0] / l, n[1] / l, n[2] / l]); };
/** a row of `n` glazed doors in bronze with panes over them */
export const doors = (a: number, b: number, n: number, y1: number, d: number) => { paint(BRONZE, 1); K.wall(M(), a, b, -0.4, y1, d); const w = (b - a) / n; for (let i = 0; i < n; i++) { pane(a + i * w + 0.12, a + (i + 1) * w - 0.12, 0.3, Math.min(2.35, y1 - 0.2), d + 0.02, 1); if (y1 > 2.9) pane(a + i * w + 0.12, a + (i + 1) * w - 0.12, 2.5, y1 - 0.12, d + 0.02, 1); } };
/** a shop between bronze frames under a dark board */
export function shopWindow(a: number, b: number, top: number, kind: number, name?: string, small?: string, high?: number) {
  const end = high ?? top; paint(BRONZE, 1); K.wall(M(), a, b, 0.25, end, 0.012); if (high === undefined && top > 4.75) high = top; /* (over the board: glass again, not bare metal) */
  if (L === 2) { goods(a + 0.12, b - 0.12, 0.45, 3.2, 0.02, kind, kind * 0.13); paint([0.03, 0.03, 0.032], 1); K.wall(M(), a + 0.05, b - 0.05, 3.25, high ? 4 : end, 0.02); if (high) pane(a + 0.12, b - 0.12, 4.1, high - 0.12, 0.02, 0.6); return; } const c = (a + b) / 2, w = b - a; goods(a + 0.12, c + w * 0.18, 0.45, 3.2, 0.02, kind, 0.07 + kind * 0.11); goods(c + w * 0.18 + 0.08, b - 0.12, 0.3, 3.2, 0.02, kind, 0.31 + kind * 0.09); for (const s of [a + 0.06, c + w * 0.18 + 0.04, b - 0.06]) { paint(BRONZE, 1.4); K.box(M(), s - 0.05, s + 0.05, 0.25, end, 0.01, 0.11, ['back', 'bottom']); }
  paint([0.025, 0.025, 0.028], 1); K.box(M(), a + 0.05, b - 0.05, 3.25, high ? 4.0 : Math.max(4, end - 0.06), 0.01, 0.1, ['back']); if (name) sign(name, c, 3.46, 0.102, 0.36, [0.68, 0.6, 0.42], JOSEFIN, 0.03, 0.14, 'roofkit', [0.02, 0.02, 0.02], w - 0.6); if (small) onGlass(small, c - w * 0.16, 2.2, w * 0.4, 0.024);
  if (high) { for (const [s0, s1] of [[a + 0.12, a + w * 0.2], [a + w * 0.2 + 0.08, b - w * 0.2 - 0.08], [b - w * 0.2, b - 0.12]]) pane(s0, s1, 4.12, high - 0.12, 0.022, 0.7, false, 0); for (const s of [a + w * 0.2 + 0.04, b - w * 0.2 - 0.04]) { paint(BRONZE, 1.4); K.box(M(), s - 0.05, s + 0.05, 4, high, 0.01, 0.09, ['back', 'bottom']); } } pool(a, b);
}
