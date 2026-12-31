/** What the towers east and north of Fifth share: flat walls in vertex color, windows flush with them, closed outlines, and one switch between the version for any
 *  distance (walls and windows drawn in one by 'farwall') and the near one. `start` first; then everything here draws into that building. */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { begin, face, paint, pane } from '../fifth/fifth277';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
export let K: Kit, L: Lod = 1, FAR = false;
let W: ReturnType<typeof farOnly> | null = null, OY = 0, WALL: V3 = [0.5, 0.5, 0.5];
/** `wall`: the building's own color; `keep`: materials that stay themselves at any distance (a steel crown) */
export function start(k: Kit, oy: number, lod: Lod, t: FacadeTools, far: boolean, seed: number, wall: V3, keep: MatKey[] = []) {
  K = k; FAR = far; L = far ? 2 : lod; OY = oy; WALL = wall; begin(k, t, L, oy, seed); W = null; if (!far) return;
  const own = k.poly.bind(k); W = farOnly(k, wall); const flatOnes = k.poly.bind(k); k.poly = (m, pts, nl, g, c) => (keep.includes(m) ? own(m, pts, nl, g, c) : flatOnes(m, pts, nl, g, c));
}
/** what the flat walls are drawn in: vertex color alone */
export const M = (): MatKey => (FAR || L === 2 ? 'paint' : 'roofkit');

/** `n` windows side by side on each of `rows` floors, flush with the wall; `w`: the share of a bay that is glass; `h`: of a floor */
export function windows(a: number, b: number, y0: number, y1: number, rows: number, n: number, w = 0.52, h = 0.55, d = 0.02, /** the wall's color in the far version, which draws wall and windows in one */ far: V3 = WALL) {
  if (W) { paint(far, 1); W.windows(a, b, y0, y1, rows, n, false, d); return; } const bw = (b - a) / n, fh = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) { const u = y0 + fh * (r + 0.28), v = u + fh * h; for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * bw; pane(c - (bw * w) / 2, c + (bw * w) / 2, u, v, d, 0.17, L < 2); } }
}
/** a plain wall of the color `c`, the whole length */
export const flat = (c: V3, a: number, b: number, y0: number, y1: number, d = 0, g = 1) => { paint(c, g); K.wall(M(), a, b, y0, y1, d); };
/** level bands, `n` of them, over a..b */
export const bands = (c: V3, a: number, b: number, y0: number, y1: number, n: number, share: number, d = 0.03) => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) flat(c, a, b, y0 + h * (i + 0.5 - share / 2), y0 + h * (i + 0.5 + share / 2), d); };

/** the walls round a closed outline (given clockwise as seen from above, north up: then every wall looks out), each handed to `f` with its number */
export function around(P: P2[], f: (len: number, i: number) => void) { for (let i = 0; i < P.length; i++) f(face(P[(i + 1) % P.length], P[i]), i); }
export const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export function top(P: P2[], y: number, c: V3 = [0.2, 0.19, 0.18]) { K.resetState(); for (let i = 1; i + 1 < P.length; i++) { const t: V3[] = [P[0], P[i + 1], P[i]].map(([x, z]) => [x, OY + y, z]); if (FAR) K.farRoof(t, c); else { K.rgb = c; K.worldPoly(M(), t, [0, 1, 0]); } } K.resetState(); }
