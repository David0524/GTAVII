/**
 * The five-and-ten at the northeast corner of Fifth Avenue and E 39th St (F. W. Woolworth in life, gone about 1980; the game had an invented tenement here).
 * After one sharp photograph of August 1979 that shows both fronts whole (New York Public Library through OldNYC, 708650f-a; study only): Art Deco, pale
 * glazed blocks with dark edges, a cut-off corner, narrow window strips from the second floor to the top, a toothed parapet, a tall dark band for the
 * name, a low street floor under a thin metal edge. Sizes measured on it over the lot's own width (21.9 m on Fifth), height 29 m as research 1 has it.
 * Guessed: the name and its letters (the band is bare in 1979, after the store closed), the show windows' stock, E 39th's street floor, the back, colors.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { JOSEFIN } from './lettersJosefin';
import { farOnly } from '../farKit';
import { begin, face, lights, onGlass, paint, pane, pool, run, shop, sign } from './fifth277';
import { lend } from './fifth292';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const NW: P2 = [-7.1, -1342.5], CW: P2 = [-6.9, -1320.6], CS: P2 = [-3.4, -1317], SE: P2 = [26.7, -1317.1], TOP = 29, LEDGE = 27.4, BAND: P2 = [4.5, 8.7];
const GLAZE: V3 = [0.6, 0.57, 0.48], EDGE: V3 = [0.09, 0.08, 0.065], DARK: V3 = [0.022, 0.056, 0.04], METAL: V3 = [0.03, 0.031, 0.03], CREAM: V3 = [0.7, 0.66, 0.53], ALU: V3 = [0.4, 0.4, 0.38], BACK: V3 = [0.75, 0.78, 0.8];
/** the strips' windows, foot and head; between them panels of the same dark metal */
const WINS: P2[] = [[10.0, 12.35], [14.3, 16.45], [18.2, 20.5], [22.2, 24.45]], W = 1.15, LOW = 9.65, HIGH = 24.6;
const h1 = (v: number) => { const q = Math.sin(v * 127.1) * 43758.5453; return q - Math.floor(q); }, mul = (c: V3, g: number): V3 => [c[0] * g, c[1] * g, c[2] * g], SH = (c: V3, g = 1): V3 => [(c[0] * g) / 0.19, (c[1] * g) / 0.15, (c[2] * g) / 0.11];
let K: Kit, L: Lod;
/** a glossy glazed or painted surface: the kit's sash paint near by, plain paint far off */
const G = (): MatKey => (L === 2 ? 'paint' : 'sash'), glaze = (c: V3, g = 1) => paint(L === 2 ? c : SH(c), g);

/** glazed blocks from a to b, y0 to y1: each a slightly domed face over a dark joint, no two fired quite alike, rain and soot on them */
function blocks(a: number, b: number, y0: number, y1: number, d = 0, seed = 0) {
  if (b - a < 0.02 || y1 - y0 < 0.02) return; if (L === 2) { glaze(GLAZE, 0.88); K.wall('paint', a, b, y0, y1, d); return; }
  glaze(EDGE, 1); K.wall('sash', a, b, y0, y1, d); const nx = Math.max(1, Math.round((b - a) / 1.15)), ny = Math.max(1, Math.round((y1 - y0) / 0.61)), e = 0.011;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const p = a + ((b - a) * i) / nx + e, q = a + ((b - a) * (i + 1)) / nx - e, u = y0 + ((y1 - y0) * j) / ny + e, v = y0 + ((y1 - y0) * (j + 1)) / ny - e, r = h1(seed + p * 3.3 + v * 7.7), t = 0.88 + r * 0.2, c: V3 = SH([GLAZE[0] * t, GLAZE[1] * t * (0.98 + h1(r * 31) * 0.03), GLAZE[2] * t * (0.94 + h1(r * 57) * 0.1)]);
    const dirt = 1 - 0.3 * Math.exp(-Math.max(0, LEDGE - v) / 1.1) * h1(p * 1.7 + seed) - 0.12 * Math.exp(-Math.max(0, u - BAND[1]) / 0.8), z = d + 0.008, lo = mul(c, dirt * 0.9), hi = mul(c, dirt * 1.03); K.lit('sash', [[p, u, z], [q, u, z], [q, v, z], [p, v, z]], [[-0.05, -0.04, 1], [0.05, -0.04, 1], [0.05, 0.04, 1], [-0.05, 0.04, 1]], [lo, lo, hi, hi]); }
}
/** one face: strips at the middles `cs` */
function wall(len: number, cs: number[], seed: number) {
  const D = L === 2 ? 0.012 : -0.38, ends = [0, ...cs.flatMap((c) => [c - W / 2, c + W / 2]), len], mids = [0, ...cs.slice(1).map((c, i) => (c + cs[i]) / 2), len];
  // the blocks: under and over the strips, and between them in two halves with a dark flute down the middle
  for (let i = 0; i < ends.length; i += 2) { const p = ends[i], q = ends[i + 1], inner = i > 0 && i < ends.length - 2, m = (p + q) / 2; if (!inner) blocks(p, q, BAND[1], HIGH, 0, seed + i); else { blocks(p, m - 0.27, BAND[1], HIGH, 0, seed + i); blocks(m + 0.27, q, BAND[1], HIGH, 0, seed + i + 0.5); if (L === 2) { glaze(GLAZE, 0.6); K.wall('paint', m - 0.27, m + 0.27, BAND[1], HIGH); } else { const f = -0.09; blocks(m - 0.27, m + 0.27, BAND[1], HIGH, f, seed + i + 0.7); for (const [x, s] of [[m - 0.27, 1], [m + 0.27, -1]] as P2[]) { glaze(GLAZE, 0.5); const A: V3[] = [[x, BAND[1], 0], [x, BAND[1], f], [x, HIGH, f], [x, HIGH, 0]]; K.poly('sash', s > 0 ? A : A.reverse(), [s, 0, 0]); } glaze(GLAZE, 0.42); K.poly('sash', [[m - 0.27, HIGH, 0], [m - 0.27, HIGH, f], [m + 0.27, HIGH, f], [m + 0.27, HIGH, 0]], [0, -1, 0]); } } }
  cs.forEach((c) => blocks(c - W / 2, c + W / 2, BAND[1], LOW, 0, seed + c)); blocks(0, len, HIGH, LEDGE, 0, seed + 3);
  cs.forEach((c, i) => {
    const a = c - W / 2, b = c + W / 2, on = h1(seed + i * 5.1) < 0.4; if (L < 2) { for (const [x, s] of [[a, 1], [b, -1]] as P2[]) { glaze(GLAZE, 0.55); const A: V3[] = [[x, LOW, 0], [x, LOW, D], [x, HIGH, D], [x, HIGH, 0]]; K.poly('sash', s > 0 ? A : A.reverse(), [s, 0, 0]); } glaze(GLAZE, 0.4); K.poly('sash', [[a, HIGH, 0], [a, HIGH, D], [b, HIGH, D], [b, HIGH, 0]], [0, -1, 0]); glaze(GLAZE, 0.9); K.poly('sash', [[a, LOW, D], [a, LOW, 0], [b, LOW, 0], [b, LOW, D]], [0, 1, 0]); }
    let y = LOW; for (const [k, [u, v]] of [...WINS, [HIGH, HIGH] as P2].entries()) { const g = 0.9 + h1(seed + c * 3 + k) * 0.7; glaze(METAL, g); K.wall(G(), a, b, y, u, L === 2 ? 0 : D + 0.05); if (L < 2 && u - y > 0.6) for (const x of [c - 0.34, c, c + 0.34]) { glaze(METAL, g * 1.7); K.box('sash', x - 0.05, x + 0.05, y + 0.06, u - 0.06, D + 0.05, D + 0.12, ['back'], g * 2.2, g); } y = v; if (k === WINS.length) break;
      const drop = [0, 0.25, 0, 0.6, 0.45][Math.floor(h1(seed + c * 7 + k * 3) * 5)]; if (L === 2) pane(a, b, u, v, 0, 0.2); else { lights([a, b], u, v, D, [drop], on && k % 2 === 0, 'loft', 2.6); glaze(METAL, 1.5); for (const [p, q, y0, y1] of [[a, a + 0.06, u, v], [b - 0.06, b, u, v], [a, b, u, u + 0.07], [a, b, v - 0.07, v], [a, b, (u + v) / 2 - 0.025, (u + v) / 2 + 0.025]]) K.box('sash', p, q, y0, y1, D, D + 0.07, ['back']); } }
    if (L === 2) return;
    // under each strip a round flower in a square, over it a small stepped hood
    const R = 0.3, m = LOW - 0.46, ring = (r: number, d: number): V3[] => Array.from({ length: 13 }, (_, k) => { const t = Math.PI - (k / 12) * 6.2832; return [c + Math.cos(t) * r, m + Math.sin(t) * r, d]; }); glaze(GLAZE, 0.75); K.box('sash', c - 0.44, c + 0.44, m - 0.42, m + 0.42, 0, 0.045, ['back']); glaze(GLAZE, 1.05); K.strip('sash', ring(R * 0.7, 0.085), ring(R, 0.085)); glaze(GLAZE, 0.6); K.strip('sash', ring(R, 0.085), ring(R, 0.04), true); for (let k = 0; k < 12; k += 1) { const A = ring(R * 0.62, 0.05); glaze(GLAZE, k % 2 ? 1.15 : 0.8); K.poly('sash', [[c, m, 0.1], A[k + 1], A[k]], [0, 0, 1]); }
    for (const [w, y0, y1, d] of [[0.62, HIGH + 0.02, HIGH + 0.3, 0.09], [0.5, HIGH + 0.3, HIGH + 0.52, 0.07], [0.36, HIGH + 0.52, HIGH + 0.72, 0.05]]) { glaze(GLAZE, 0.95); K.box('sash', c - w, c + w, y0, y1, 0, d, ['back'], 1.05, 0.55); } for (let k = -2; k <= 2; k++) { glaze(EDGE, 1.2); K.box('sash', c + k * 0.17 - 0.02, c + k * 0.17 + 0.02, HIGH + 0.05, HIGH + 0.68 - Math.abs(k) * 0.14, 0.05, 0.1, ['back', 'top', 'bottom']); }
    run(c, 0.9, LOW - 0.9, 0.5 + h1(c) * 0.6, 0.012, 0.35); });
  // dark slits between the bays up to the ledge, the ledge itself, the teeth of the parapet: high over the strips, low between
  if (L < 2) mids.slice(1, -1).forEach((x) => { for (const e of [-0.2, 0.2]) { glaze(EDGE, 0.8); K.wall('sash', x + e - 0.045, x + e + 0.045, HIGH + 0.4, LEDGE - 0.15, 0.011); } });
  glaze(EDGE, 1.1); K.box(G(), 0, len, LEDGE, LEDGE + 0.09, 0, 0.07, ['back']); const back = ['bottom', 'back']; for (let i = 0; i + 1 < mids.length; i++) { const c = cs[i], hi = Math.min(1.12, (mids[i + 1] - mids[i]) / 2 - 0.15); blocks(Math.max(0, c - hi), Math.min(len, c + hi), LEDGE + 0.09, TOP, 0.02, seed + 20 + i); for (const [p, q] of [[mids[i], c - hi], [c + hi, mids[i + 1]]]) blocks(p, q, LEDGE + 0.09, TOP - 0.62, -0.02, seed + 30 + i); for (const [x, e] of [[c - hi, -1], [c + hi, 1]] as P2[]) { glaze(GLAZE, 0.6); const A: V3[] = [[x, LEDGE + 0.09, 0.03], [x, LEDGE + 0.09, -0.03], [x, TOP - 0.6, -0.03], [x, TOP - 0.6, 0.03]]; K.poly(G(), e > 0 ? A : A.reverse(), [e, 0, 0]); } glaze(GLAZE, 0.95); K.box(G(), c - hi, c + hi, TOP - 0.62, TOP + 0.05, -0.4, 0.02, L === 2 ? ['bottom'] : ['bottom', 'front']); K.box(G(), mids[i], mids[i + 1], TOP - 0.64, TOP - 0.6, -0.4, 0, ['bottom']); if (L < 2) for (const e of [-hi + 0.1, 0, hi - 0.1]) { glaze(GLAZE, 1); K.box('sash', c + e - 0.09, c + e + 0.09, LEDGE + 0.12, TOP + 0.16, 0.02, 0.1, back.slice(0, 1), 1.1, 0.8); } }
  for (let i = 0; L < 2 && i < Math.round(len / 1.6); i++) run(0.4 + h1(seed + i * 3.7) * (len - 0.8), 0.15 + h1(i * 1.9) * 0.45, i % 3 ? LEDGE : TOP - 0.7, 0.7 + h1(i * 5.1) * 2.2, i % 3 ? 0.012 : 0.03, 0.3);
}
/** the dark band with the name, and the street under its thin metal edge */
function street(len: number, name: number | null, bays: [number, number, number | null][]) {
  glaze(DARK, 1); K.wall(G(), 0, len, BAND[0] - 0.02, BAND[1]); if (L < 2) { const n = Math.max(1, Math.round(len / 1.9)); for (let i = 0; i < n; i++) for (const [y0, y1] of [[4.75, 6.55], [6.58, 8.4]]) { const p = (i * len) / n + 0.008, q = ((i + 1) * len) / n - 0.008, e = h1(i * 7.1 + y0 + len), t = 0.78 + e * 0.62, m = (p + q) / 2, v = (y0 + y1) / 2, o = 0.012, b = 0.02 + h1(e * 31) * 0.018, C = (g: number, fade: number): V3 => { const c = SH(DARK, t * g); return [c[0] + fade * 0.05, c[1] + fade * 0.05, c[2] + fade * 0.05]; }, tilt = 0.09 + h1(e * 77) * 0.07; /* (sheet steel is never flat: each plate swells toward its middle, some have faded) */
      const f = h1(e * 13) < 0.3 ? 1 : 0.2; for (const [x0, x1, u, w] of [[p, m, y0, v], [m, q, y0, v], [m, q, v, y1], [p, m, v, y1]] as [number, number, number, number][]) { const P4: V3[] = [[x0, u, 0], [x1, u, 0], [x1, w, 0], [x0, w, 0]].map(([x, y]): V3 => [x, y, o + (x === m && y === v ? b : 0)]); K.lit('sash', P4, P4.map(([x, y]): V3 => [x === m ? 0 : x < m ? -tilt : tilt, y === v ? 0 : y < v ? -tilt : tilt, 1]), P4.map(([, y]) => C(y === y0 ? 0.8 : y === y1 ? 1.12 : 1, f * (y === y1 ? 1 : 0.5)))); }
      if (L === 0) { paint([0.16, 0.07, 0.03], 1); for (const x of [p + 0.06, q - 0.06]) for (const y of [y0 + 0.07, y1 - 0.07]) { K.wall('roofkit', x - 0.013, x + 0.013, y - 0.013, y + 0.013, o + 0.004); if (h1(x * 3 + y) < 0.5) run(x, 0.05, y - 0.02, 0.2 + h1(x + y * 7) * 0.5, o + 0.005, 0.35); } }
      glaze(DARK, 1.5); if (i) K.box('sash', p - 0.028, p + 0.012, y0, y1, 0.01, 0.034, ['back', 'top', 'bottom'], 1.9, 1); }
    glaze(DARK, 1.5); K.box('sash', 0, len, 6.54, 6.59, 0.01, 0.036, ['back', 'left', 'right'], 2, 0.9); }
  for (const [y0, y1, d] of [[8.42, 8.72, 0.12], [8.7, 8.8, 0.18], [4.45, 4.72, 0.1]]) { glaze(DARK, 1.3); K.box(G(), 0, len, y0, y1, 0, d, ['back'], 1.8, 0.7); } paint(ALU, 0.9); K.box(L === 2 ? 'paint' : 'bronze', 0, len, 4.2, 4.3, 0, 0.62, ['back'], 1, 0.6); glaze(DARK, 0.8); K.wall(G(), 0, len, 3.3, 4.47); if (L < 2) { paint([0.2, 0.19, 0.17], 0.6); K.poly('roofkit', [[0, 4.2, 0], [len, 4.2, 0], [len, 4.2, 0.62], [0, 4.2, 0.62]].reverse() as V3[], [0, -1, 0]); }
  let x = 0; glaze(DARK, 1.15); for (const [p, q] of bays) { if (p > x) K.wall(G(), x, p, -0.8, 3.32); x = q; } if (len > x) K.wall(G(), x, len, -0.8, 3.32); bays.forEach(([p, q, door]) => { shop(p, q, 3.3, door, 14, mul(DARK, 1.6), ALU); pool(p, q); });
  if (name !== null) sign("WOOLGATHER'S", name, 5.85, 0.03, 1.3, CREAM, JOSEFIN, 0.09, 0.2, 'roofkit', [0.02, 0.018, 0.016], len - 3);
  if (L < 2) for (let i = 0; i < Math.round(len / 2.5); i++) run(0.4 + h1(i * 2.7 + len) * (len - 0.8), 0.2 + h1(i * 4.1) * 0.6, 8.42, 0.8 + h1(i * 6.3) * 2, 0.016, 0.45);
}
/** a sheep asleep on the band over the corner, in cream enamel: rounds of wool, a dark face laid on its feet */
function sheep(c: number, y: number) {
  const Z = 1.75, FACE: V3 = [0.06, 0.045, 0.04], dome = (x0: number, v0: number, r0: number, h: number, col: V3, sx = 1) => { const x = c + (x0 - c) * Z, v = y + (v0 - y) * Z, r = r0 * Z; const n = 12, R = (q: number, d: number): V3[] => Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI - (k / n) * 6.2832; return [x + Math.cos(t) * q * sx, v + Math.sin(t) * q, d]; }), a = R(r, 0.02), b = R(r * 0.72, 0.02 + h * 0.75), m: V3 = [x, v, 0.02 + h]; for (let k = 0; k < n; k++) { const t = Math.PI - ((k + 0.5) / n) * 6.2832, N: V3 = [Math.cos(t) * 0.75, Math.sin(t) * 0.75, 0.66]; paint(col, 0.75 + 0.25 * Math.max(0, Math.sin(t))); K.poly('roofkit', [a[k], b[k], b[k + 1], a[k + 1]].reverse() as V3[], N); paint(col, 1); K.poly('roofkit', [m, b[k + 1], b[k]], [Math.cos(t) * 0.25, Math.sin(t) * 0.25, 0.94]); } };
  for (const [x, v, r] of [[-0.62, 0.42, 0.42], [-0.2, 0.62, 0.46], [0.3, 0.6, 0.44], [0.66, 0.4, 0.38], [0.05, 0.34, 0.5], [-0.4, 0.28, 0.36], [0.42, 0.26, 0.36]] as V3[]) dome(c + x, y + v + 0.35, r, 0.16, CREAM); dome(c - 1.1, y + 0.5, 0.3, 0.26, FACE, 1.35); dome(c - 0.74, y + 0.62, 0.13, 0.3, FACE, 1.9); dome(c - 1.02, y + 0.84, 0.2, 0.3, CREAM); for (const x of [-0.55, -0.1, 0.42]) dome(c + x, y + 0.27, 0.12, 0.2, FACE, 2.6); // (its shut eye is a line of cream)
  paint(CREAM, 1); K.box('roofkit', c - 1.24 * Z, c - 1.06 * Z, y + 0.55 * Z, y + 0.575 * Z, 0.24, 0.285, ['back']); K.box('roofkit', c - 1.42 * Z, c - 1.34 * Z, y + 0.42 * Z, y + 0.445 * Z, 0.1, 0.24, ['back']);
}
const FACES: { a: P2; b: P2; cs: (len: number) => number[]; seed: number }[] = [
  { a: NW, b: CW, cs: () => [3.4, 7.1, 10.8, 14.5, 18.2], seed: 1 }, { a: CW, b: CS, cs: (l) => [l / 2], seed: 41 }, { a: CS, b: SE, cs: (l) => Array.from({ length: 9 }, (_, i) => 1.9 + (i * (l - 3.8)) / 8), seed: 71 }];
const RING = [23.1, -1342.6, 23.1, -1337.3, 26.5, -1337.3, 26.7, -1317.1, -6.9, -1317, -7.1, -1342.5], PLAIN: [P2, P2][] = [[SE, [26.5, -1337.3]], [[26.5, -1337.3], [23.1, -1337.3]], [[23.1, -1337.3], [23.1, -1342.6]], [[23.1, -1342.6], NW]];
export const FIFTH445: BuildingSpec = {
  id: 'fifth445', name: 'Five-and-ten, Fifth Avenue and E 39th St', address: '445 Fifth Avenue', gameId: 2433, bbox: [-7.1, 26.7, -1342.6, -1317], collapse: 'faces', floors: [{ kind: 'single', h: TOP - 0.62 }] /* (between its teeth the parapet ends lower) */, cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.2, ownSigns: true,
  cut: { ring: RING, h: TOP }, seat: [NW, CW, CS, SE, [23.1, -1342.6]], faces: FACES.map(({ a, b }) => ({ a, b, kind: 'street' as const })), ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; L = part ? 2 : lod; begin(k, t, L, oy, 445); lend(k, t, L);
    if (part) { const c: V3 = [0.5, 0.47, 0.39], F = farOnly(k, c); for (const f of FACES) { const l = face(f.a, f.b), cs = f.cs(l); k.col = DARK; F.windows(0, l, 0, 4.5, 1, Math.max(1, cs.length), true); k.wall('paint', 0, l, 4.5, BAND[1]); k.col = c; F.windows(0, l, BAND[1], TOP, 4, cs.length, false); } k.col = [0.3, 0.24, 0.18]; for (const [a, b] of PLAIN) { const l = face(a, b); k.wall('paint', 0, l, 0, TOP); } k.col = null; return; }
    FACES.forEach((f, i) => { const len = face(f.a, f.b); noRelief(k, () => wall(len, f.cs(len), f.seed)); street(len, i === 1 ? null : len / 2, i === 1 ? [[0.9, len - 0.9, null]] : i ? [[1.2, 6.8, null], [7.8, 13.4, 12], [14.4, 20, null], [21, 26.6, null]] : [[1.0, 6.2, null], [7.0, 11.1, 9.9], [11.1, 15.2, 12.3], [16.0, 21.0, null]]); });
    if (L < 2) { const l = face(CW, CS); sheep(l / 2 + 0.2, 5.45); face(NW, CW); for (const [c, w] of [[2.3, 2.2], [17.25, 2.1]] as P2[]) onGlass('5 · 10 · AND UP. MOSTLY UP', c, 2.85, w, -0.085, 0.2, CREAM); }
    // three reeds down each edge of the cut corner, on every side of it
    if (L < 2) for (const [f, x] of [[0, 1], [1, 0], [1, 1], [2, 0]]) { const len = face(FACES[f].a, FACES[f].b); for (let i = 0; i < 3; i++) { const s = x ? len - 0.12 - i * 0.17 : 0.12 + i * 0.17; glaze(GLAZE, 1.02); k.box('sash', s - 0.055, s + 0.055, 10.4, 25.2 - i * 0.35, 0, 0.09, ['back'], 1.05, 0.8); } }
    for (const [a, b] of PLAIN) { const l = face(a, b); paint(BACK, 0.85); k.wall('brick', 0, l, -0.8, TOP - 0.6); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); k.box('roofkit', 0, l, TOP - 0.62, TOP - 0.48, -0.3, 0.04, []); } }
    k.resetState(0.8); const y = oy + TOP - 0.62, R: V3[] = [NW, CW, CS, SE, [26.5, -1337.3], [23.1, -1337.3], [23.1, -1342.6]].map(([x, z]) => [x, y, z]); k.worldPoly('roof', [R[0], R[1], R[2], R[3], R[4], R[5]], [0, 1, 0]); k.worldPoly('roof', [R[0], R[5], R[6]], [0, 1, 0]);
    // the stair house, a tank on legs behind it (guessed)
    const x0 = 12, x1 = 18.5, z0 = -1336, z1 = -1329; for (const [a, b] of [[[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]]] as [P2, P2][]) { const l = face(a, b); paint(BACK, 0.85); k.wall('brick', 0, l, TOP - 0.7, TOP + 2.9); } k.resetState(0.8); k.worldPoly('roof', [[x0, oy + TOP + 2.9, z0], [x0, oy + TOP + 2.9, z1], [x1, oy + TOP + 2.9, z1], [x1, oy + TOP + 2.9, z0]], [0, 1, 0]); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); FACES.forEach(({ a, b }, i) => { const { fr, L: l } = t.frameFor(a, b, oy); k.f = fr; k.box('shadow', 0, l, -0.8, TOP - 0.3, i === 1 ? -3 : -15, -0.42, ['bottom']); k.box('shadow', 0, l, 4.2, 4.3, -0.5, 0.62, []); }); },
};
