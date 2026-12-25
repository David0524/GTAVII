/**
 * Four fronts on Fifth between W 31st and E 34th, after the city's color tax photographs of the 1980s and the outlines in the city data (engine 9.4.6):
 *  314 (block 833, lot 45): white stone round a three-sided dark metal bay three floors high, four small windows, a deep cornice; 20.7 m.
 *  321 (block 862, lot 3): two pale piers with a dark round bay between them, a wide arch below, a round-headed iron gable before a steep roof; 13.7 m to the ledge.
 *  329 (block 862, lot 73): a narrow pale loft, one wide window a floor, five small ones on top; 18.3 m.
 *  335-339, northeast corner of E 33rd (block 863, lot 1; also a photograph of 1930): tall arches, two on Fifth and three on E 33rd, a heavy cornice; 21.9 m.
 * Floor levels measured on the photographs, fitted to the recorded heights. 321 looks about 3 m higher in its photograph than its record says; the record
 * is kept. Guessed: every shop and sign of 1974, 321's floor levels, backs and roofs, the far bays of E 33rd.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { farOnly } from '../farKit';
import { P, SM, awning, begin, board, face, joints, paint, pane, pool, run, shop, stone } from './fifth277';
import { lend, reveal, wide } from './fifth292';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', PALE: V3 = [1.3, 1.29, 1.27], CREAM: V3 = [1.05, 0.98, 0.86], TAN: V3 = [0.86, 0.76, 0.6], BASE: V3 = [0.62, 0.65, 0.6], IRON: V3 = [0.03, 0.032, 0.03], DARK: V3 = [0.05, 0.045, 0.04], ALU: V3 = [0.34, 0.35, 0.34], BACK: V3 = [0.75, 0.78, 0.8], SLATE: V3 = [0.85, 0.88, 0.95];
const h1 = (v: number) => { const q = Math.sin(v * 127.1) * 43758.5453; return q - Math.floor(q); }, gloss = (c: V3, g = 1): V3 => [(c[0] * g) / 0.19, (c[1] * g) / 0.15, (c[2] * g) / 0.11];
let K: Kit, T: FacadeTools, L: Lod;
const box = (c: V3, g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['back'], top = 1.1, foot = 0.7) => { stone(c, g); K.box(SM(), s0, s1, y0, y1, d0, d1, skip, top * g, foot * g); };
const iron = (g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['back']) => { paint(L === 2 ? IRON : gloss(IRON), g); K.box(L === 2 ? 'paint' : 'sash', s0, s1, y0, y1, d0, d1, skip, g * 1.5, g * 0.5); };
/** a stone wall with openings, joints between its blocks */
function wall(c: V3, len: number, y0: number, y1: number, hs: Hole[], g = 0.95) { stone(c, g); if (L === 2) { K.wall(LIME, 0, len, y0, y1); return; } const rows = [...new Set(hs.map((h) => h.y0))].sort((p, q) => p - q).map((y) => hs.filter((h) => h.y0 === y)); /* (the wall takes its openings row by row) */ let lo = y0; rows.forEach((r, i) => { const hi = i + 1 < rows.length ? (r[0].y1 + rows[i + 1][0].y0) / 2 : y1; T.wallWithHoles(K, SM(), 0, len, lo, hi, r); lo = hi; }); if (!rows.length) K.wall(SM(), 0, len, y0, y1); joints(0, len, y0, y1, c, 0, (x, y) => hs.every((h) => { const r = (h.s1 - h.s0) / 2; return h.arch && y > h.y1 ? Math.hypot(x - (h.s0 + h.s1) / 2, y - h.y1) > r + 0.03 : x < h.s0 - 0.01 || x > h.s1 + 0.01 || y < h.y0 - 0.01 || y > h.y1 + 0.01; })); }
/** draw on the flat between two points of a plan (s along the front, d out of it): there s runs from the first to the second */
function on(p: P2, q: P2, f: (len: number) => void) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = K.f; K.f = { ...k, ox: k.ox + k.tx * p[0] + k.nx * p[1], oz: k.oz + k.tz * p[0] + k.nz * p[1], tx: k.tx * ex[0] + k.nx * ex[1], tz: k.tz * ex[0] + k.nz * ex[1], nx: -k.tx * ex[1] + k.nx * ex[0], nz: -k.tz * ex[1] + k.nz * ex[0] }; f(l); K.f = k; }
/** A metal bay in plan `Q`, floors [sill, head] with bands between them up to `top`; panes lean on posts at every corner */
function bay(Q: P2[], floors: [number, number][], top: number, seed: number) {
  for (let i = 0; i + 1 < Q.length; i++) on(Q[i], Q[i + 1], (l) => floors.forEach(([u, v], f) => {
    const y1 = f + 1 < floors.length ? floors[f + 1][0] : top, r = h1(seed + i * 7 + f * 3); pane(0, l, u, v, 0, 0.2, false, r < 0.35 ? 0 : r < 0.6 ? 0.92 : 0.2 + r * 0.4);
    const g = 0.85 + h1(seed + i * 3.3 + f * 9.1) * 0.6; paint(L === 2 ? IRON : gloss(IRON), g); K.wall(L === 2 ? 'paint' : 'sash', 0, l, v, y1, 0.03); if (L === 2) return;
    iron(g * 1.1, -0.05, l + 0.05, v - 0.04, v + 0.14, 0, 0.17, ['back', 'left', 'right']); if (y1 - v > 0.7) { iron(g, -0.03, l + 0.03, (v + y1) / 2 - 0.04, (v + y1) / 2 + 0.03, 0, 0.08, ['back', 'left', 'right']); iron(g * 1.05, -0.04, l + 0.04, y1 - 0.2, y1 - 0.08, 0, 0.14, ['back', 'left', 'right']); }
    iron(g, 0, l, u + 0.05, u + 0.13, 0, 0.06, ['back', 'left', 'right']); iron(1.2, -0.06, l + 0.06, u - 0.08, u + 0.06, 0, 0.21, ['back', 'left', 'right']); }));
  if (L < 2) for (const [i, q] of Q.entries()) iron(1 + h1(seed + i) * 0.4, q[0] - 0.065, q[0] + 0.065, floors[0][0], top, q[1] - 0.06, q[1] + 0.07, ['back', 'top', 'bottom']);
}
/** soot under a ledge, in runs */
const soot = (a: number, b: number, y: number, n: number, seed: number, h = 1.4, d = 0.006) => { if (L < 2) for (let i = 0; i < n; i++) { const w = 0.15 + h1(seed + i * 3.7) * 0.5; run(a + w + h1(seed + i * 1.9) * (b - a - 2 * w), w, y, h * (0.4 + h1(seed + i * 5.1)), d, 0.38); } };
const back = (a: P2, b: P2, top: number, y0 = -0.8) => { const l = face(a, b); paint(BACK, 0.85); K.wall('brick', 0, l, y0, top); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); K.box('roofkit', 0, l, top - 0.02, top + 0.12, -0.3, 0.04, []); } };

function no314(len: number) {
  const s0 = 1.15, s1 = 6.85, h: Hole = { s0, s1, y0: 6.5, y1: 15.85, arch: false }, D = L === 2 ? 0.01 : -0.62, small = [1.2, 2.72, 4.24, 5.76].map((x): Hole => ({ s0: x, s1: x + 1.05, y0: 17.1, y1: 18.35, arch: false }));
  wall(PALE, len, 5.0, 20.0, [h, ...small]); if (L < 2) { stone(PALE, 0.55); reveal(SM(), s0, s1, 6.5, 15.85, D - 0.05); }
  bay(L === 2 ? [[s0, D], [s1, D]] : [[s0, D], [2.45, -0.07], [5.55, -0.07], [s1, D]], [[6.55, 8.5], [10.3, 12.15], [13.6, 15.15]], 15.85, 314);
  for (const q of small) { pane(q.s0, q.s1, q.y0, q.y1, L === 2 ? 0.012 : -0.2, 0.2, true, 0.3); if (L < 2) { stone(PALE, 0.6); reveal(SM(), q.s0, q.s1, q.y0, q.y1, -0.22); } }
  if (L < 2) {
    // the frame: two steps, its head cut off at the corners, a carved boss over the middle
    for (const [e, w, d] of [[0.55, 0.22, 0.12], [0.24, 0.16, 0.07]]) { for (const x of [s0 - e, s1 + e - w]) box(PALE, 1, x, x + w, 6.3, 15.85 + e, 0, d, ['back', 'bottom'], 1, 0.95); box(PALE, 1, s0 - e, s1 + e, 15.85 + e - w, 15.85 + e, 0, d, ['back', 'left', 'right']); }
    stone(PALE, 0.95); K.poly(SM(), [[s0, 15.0, 0.02], [s0 + 1.25, 15.86, 0.02], [s0, 15.86, 0.02]], [0, 0, 1]); K.poly(SM(), [[s1 - 1.25, 15.86, 0.02], [s1, 15.0, 0.02], [s1, 15.86, 0.02]], [0, 0, 1]);
    for (const [x, w, y, q, d] of [[4, 0.6, 15.75, 0.95, 0.2], [4, 0.34, 16.0, 0.6, 0.34], [3.3, 0.5, 16.0, 0.3, 0.17], [4.7, 0.5, 16.0, 0.3, 0.17]]) box(PALE, 1.02, x - w, x + w, y, y + q, 0, d, ['back'], 1.15, 0.6);
    box(PALE, 1, 0, len, 16.72, 16.98, 0, 0.3); for (const x of [0.95, ...[2.485, 4.005, 5.525], 7.05]) box(PALE, 1, x - 0.16, x + 0.16, 17.0, 18.45, 0, 0.13, ['back']); box(PALE, 1, 0, len, 18.5, 18.85, 0, 0.16);
    paint([0.1, 0.1, 0.09], 1); for (let i = 0; i < 9; i++) { const x = 0.35 + (i * (len - 0.7)) / 8; box(PALE, 0.9, x - 0.1, x + 0.1, 19.0, 19.55, 0, 0.62, ['back', 'top'], 1, 0.6); } box(PALE, 0.92, -0.02, len + 0.02, 19.5, 19.8, 0, 0.85, ['back'], 1.1, 0.32); box(PALE, 1, -0.02, len + 0.02, 19.78, 20.0, 0, 1.0, ['back'], 1.15, 0.5); box(PALE, 0.95, 0, len, 19.98, 20.7, -0.3, 0.1, ['bottom']);
    box(PALE, 0.95, 0, len, 5.45, 5.95, 0, 0.3, ['back'], 1.1, 0.4); box(PALE, 1, 0, len, 5.93, 6.1, 0, 0.42, ['back'], 1.15, 0.6); soot(0.2, len - 0.2, 16.7, 7, 3, 1.6); soot(0.1, 1.0, 14, 3, 8, 3); soot(7, len - 0.1, 13, 3, 11, 3); }
  else { stone(PALE, 0.95); K.box(LIME, 0, len, 19.2, 20.7, 0, 0.7, ['back']); }
  paint([0.12, 0.05, 0.13], 1); K.wall(P(), 0, len, 3.2, 5.02); for (const [p, q] of [[0, 0.3], [len - 0.3, len]]) { paint(DARK, 1); K.wall(P(), p, q, -0.8, 3.22); } shop(0.3, len - 0.3, 3.2, len * 0.62, 3, DARK, ALU); pool(0.3, len - 0.3);
  if (L < 2) { paint([0.62, 0.58, 0.5], 1); letters(K, 'roofkit', 'WIGS', len / 2, 3.72, 0.03, 0.85, 0.05, 2, 0.6); board(0.1, len - 0.1, 3.25, 4.98, 0.002, [0.3, 0.28, 0.26]); }
}
function no321(len: number) {
  const s0 = 1.5, s1 = 6.4, Y = 5.45, TOP = 13.7, c = len / 2, h: Hole = { s0, s1, y0: Y, y1: 13.2, arch: false }, r = 2.45, sp = 2.45, a: Hole = { s0: c - r, s1: c + r, y0: 0.4, y1: sp, arch: true }, D = L === 2 ? 0.01 : -0.6;
  wall(CREAM, len, 0.4, 5.2, [a]); wall(CREAM, len, 5.2, TOP, [h]); stone(CREAM, 0.5); K.wall(SM(), 0, c - r, -0.8, 0.4); K.wall(SM(), c + r, len, -0.8, 0.4);
  if (L < 2) { stone(CREAM, 0.5); reveal(SM(), s0, s1, Y, 13.2, D - 0.05); }
  const n = 5, Q: P2[] = L === 2 ? [[s0, D], [s1, D]] : Array.from({ length: n + 1 }, (_, i): P2 => { const t = (i / n - 0.5) * 2; return [(s0 + s1) / 2 + t * (s1 - s0) / 2, -0.06 - 0.54 * t * t]; }); bay(Q, [[5.5, 7.3], [8.3, 10.05], [11.0, 12.6]], 13.2, 321);
  // the arch: glass in the half round, a dark shop under its bar
  const N = L ? 10 : 18, arc = (q: number, d: number): V3[] => Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * (1 - i / N); return [c + Math.cos(t) * q, sp + Math.sin(t) * q, d]; }), A = arc(r, L === 2 ? 0.012 : -0.3);
  K.rgb = T.shopRGB(true, 0.42, r, 5, r); K.uvMap = (s, y) => [s - c, y - sp]; K.strip('shopglass', A.map((p): V3 => [p[0], sp, p[2]]), A); K.rgb = null; K.uvMap = null;
  if (L < 2) { stone(CREAM, 0.6); K.strip(SM(), arc(r, 0), arc(r, -0.32), true); for (const [x, w] of [[c - r, 1], [c + r, -1]]) { stone(CREAM, 0.55); const B: V3[] = [[x, -0.8, 0], [x, -0.8, -0.32], [x, sp, -0.32], [x, sp, 0]]; K.poly(SM(), w > 0 ? B : B.reverse(), [w, 0, 0]); } paint([0.16, 0.035, 0.03], 1); K.strip('roofkit', arc(r - 0.14, -0.18), arc(r, -0.18)); K.strip('roofkit', arc(r - 0.14, -0.3), arc(r - 0.14, -0.18), true); for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) K.box('roofkit', c + x - 0.03, c + x + 0.03, sp, sp + Math.sqrt(r * r - x * x) - 0.08, -0.3, -0.22, ['back', 'top', 'bottom']); stone(CREAM, 1.05); K.strip(SM(), arc(r + 0.02, 0.05), arc(r + 0.26, 0.05)); K.strip(SM(), arc(r + 0.26, 0.05), arc(r + 0.26, 0), true); }
  { const f = K.f; if (L < 2) K.f = { ...f, ox: f.ox - f.nx * 0.2, oz: f.oz - f.nz * 0.2 }; shop(c - r, c + r, sp - 0.12, c + 1.1, 5, DARK, [0.16, 0.15, 0.13]); K.f = f; } pool(c - r, c + r); paint([0.05, 0.05, 0.048], 1.2); K.box(P(), c - r, c + r, sp - 0.14, sp + 0.12, L === 2 ? 0 : -0.32, L === 2 ? 0.03 : -0.02, ['back', 'left', 'right']);
  if (L < 2) { paint([0.6, 0.5, 0.26], 1); letters(K, 'roofkit', 'FURS', c, sp + 0.55, -0.27, 0.62, 0.03, 2, 0.4); }
  if (L < 2) {
    for (const [p, q] of [[0.1, s0 - 0.12], [s1 + 0.12, len - 0.1]]) box(CREAM, 1, p, q, 5.75, 12.9, 0, 0.1, ['back'], 1, 0.95); box(CREAM, 1, 0, len, 5.05, 5.32, 0, 0.24); iron(1.2, s0 - 0.15, s1 + 0.15, 5.3, 5.52, -0.1, 0.22); for (const [p, q] of [[0, s0], [s1, len]]) box(CREAM, 1.02, p, q, 12.9, 13.3, 0, 0.2); soot(0.1, 1.4, 12.9, 4, 5, 2.4, 0.105); soot(6.5, len - 0.1, 12.9, 4, 9, 2.4, 0.105);
    // a dark iron cove and ledge, the gable with its round head, a stone ball at each side
    for (let i = 0; i < 4; i++) iron(1 + i * 0.1, s0 - 0.1 - i * 0.12, s1 + 0.1 + i * 0.12, 12.85 + i * 0.16, 13.02 + i * 0.16, -0.1, 0.12 + i * 0.13); iron(1.3, 0, len, 13.42, TOP, -0.1, 0.62);
    const g = TOP + 1.35, R = 1.35, G = arc(R, 0.12).map(([x, y]): V3 => [x, y - sp + g, 0.12]); paint(gloss(IRON), 1.4); K.wall('sash', c - 1.95, c + 1.95, TOP, g, 0.12); K.strip('sash', G.map((p): V3 => [p[0], g, 0.12]), G); paint(gloss(IRON), 1.1); K.strip('sash', G, G.map((p): V3 => [p[0], p[1], -0.25]), true); for (const [x, q] of [[c - 1.95, -1], [c + 1.95, 1]]) { const B: V3[] = [[x, TOP, 0.12], [x, TOP, -0.25], [x, g, -0.25], [x, g, 0.12]]; K.poly('sash', q > 0 ? B : B.reverse(), [q, 0, 0]); K.poly('sash', q > 0 ? [[c + R, g, 0.12], [x, g, 0.12], [x, g, -0.25], [c + R, g, -0.25]] : [[x, g, 0.12], [c - R, g, 0.12], [c - R, g, -0.25], [x, g, -0.25]], [0, 1, 0]); }
    const back2: V3[] = [[c + 1.95, TOP, -0.25], [c - 1.95, TOP, -0.25], [c - 1.95, g, -0.25], [c + 1.95, g, -0.25]]; K.poly('sash', back2, [0, 0, -1]); K.strip('sash', G.map((p): V3 => [p[0], p[1], -0.25]), G.map((p): V3 => [p[0], g, -0.25])); iron(1.6, c - 1.2, c + 1.2, TOP + 0.75, TOP + 0.88, 0.12, 0.2); iron(1.5, c - 1.0, c + 1.0, TOP + 0.15, TOP + 0.3, 0.12, 0.2);
    for (const x of [0.42, 2.0, len - 2.0, len - 0.42]) { box(CREAM, 1, x - 0.2, x + 0.2, TOP - 0.02, TOP + 0.45, 0.1, 0.5, ['bottom']); box(CREAM, 1.05, x - 0.27, x + 0.27, TOP + 0.43, TOP + 0.56, 0.03, 0.57, []); box(CREAM, 1.1, x - 0.16, x + 0.16, TOP + 0.56, TOP + 0.88, 0.14, 0.46, ['bottom']); } }
  else { paint(IRON, 1.4); K.wall('paint', s0, s1, 13.2, TOP, 0.02); K.wall('paint', c - 1.8, c + 1.8, TOP, TOP + 2.4, 0.05); }
  // the steep roof behind
  K.col = SLATE; K.grime = 0.8; K.poly('slate', [[0, TOP - 0.02, -0.05], [len, TOP - 0.02, -0.05], [len, TOP + 2.6, -1.5], [0, TOP + 2.6, -1.5]], [0, 0.48, 0.88]); K.col = null;
}
function no329(len: number) {
  const s0 = 0.95, s1 = len - 0.95, rows: [number, number][] = [[5.4, 7.6], [8.5, 10.3], [11.0, 12.6], [13.35, 14.85]], D = L === 2 ? 0.012 : -0.3, small = [0, 1, 2, 3, 4].map((i): Hole => ({ s0: 1.0 + i * 1.22, s1: 1.0 + i * 1.22 + 0.86, y0: 15.75, y1: 17.0, arch: false })), c = len / 2;
  wall(CREAM, len, 4.95, 18.3, [...rows.map(([y0, y1]): Hole => ({ s0, s1, y0, y1, arch: false })), ...small]);
  rows.forEach(([u, v], i) => { const m = v - 0.52; if (L < 2) { stone(CREAM, 0.58); reveal(SM(), s0, s1, u, v, D - 0.02); } wide(s0, s1, u, m, [0.18, 0.5, 0.82], [0.13, 0.12, 0.1], D, 0.25); wide(s0, s1, m, v, [0.18, 0.5, 0.82], [0.13, 0.12, 0.1], D, 0.1); if (L < 2) { box(CREAM, 1.02, s0 - 0.12, s1 + 0.12, u - 0.2, u, -0.3, 0.16); if (i) box(CREAM, 0.9, s0 + 0.1, s1 - 0.1, rows[i - 1][1] + 0.16, u - 0.3, 0, 0.05, ['back'], 1, 0.9); soot(s0, s1, u - 0.2, 4, 20 + i * 5, 0.5, 0.055); } });
  for (const q of small) { pane(q.s0, q.s1, q.y0, q.y1, L === 2 ? 0.012 : -0.22, 0.2, true); if (L < 2) { stone(CREAM, 0.6); reveal(SM(), q.s0, q.s1, q.y0, q.y1, -0.24); } }
  if (L < 2) { for (const [p, q] of [[0.08, 0.32], [0.5, 0.76], [len - 0.76, len - 0.5], [len - 0.32, len - 0.08]]) box(CREAM, 1.02, p, q, 5.3, 15.0, 0, 0.1, ['back'], 1, 0.95); box(CREAM, 1.03, 0, len, 15.02, 15.32, 0, 0.36, ['back'], 1.1, 0.4); box(CREAM, 1, 0, len, 15.3, 15.45, 0, 0.44); box(CREAM, 1, 0, len, 17.25, 17.45, 0, 0.22); box(CREAM, 1.02, -0.02, len + 0.02, 18.05, 18.34, -0.3, 0.2, []); box(CREAM, 1.02, 2.2, len - 2.2, 18.3, 18.75, -0.3, 0.1, ['bottom']); soot(0.1, len - 0.1, 15.0, 6, 41, 1.2, 0.105); soot(0.2, len - 0.2, 18.0, 5, 47, 0.7);
    paint(DARK, 1.2); K.box('roofkit', 0, len, 4.88, 5.12, 0, 0.34, ['back'], 1.4, 0.5); }
  // the shop under a flat arch
  const half = len / 2 - 0.62, rise = 0.75, y = 3.55, n = L === 2 ? 4 : L ? 8 : 14, up = (x: number) => y + rise * Math.sqrt(Math.max(0, 1 - ((x - c) / half) ** 2)), xs = Array.from({ length: n + 1 }, (_, i) => c - half + (2 * half * i) / n); stone(CREAM, 0.93); K.wall(SM(), 0, c - half, -0.8, 4.96); K.wall(SM(), c + half, len, -0.8, 4.96); K.strip(SM(), xs.map((x): V3 => [x, up(x), 0]), xs.map((x): V3 => [x, 4.96, 0])); joints(0, c - half, 0, 4.9, CREAM); joints(c + half, len, 0, 4.9, CREAM);
  const G = L === 2 ? 0.012 : -0.25; K.rgb = T.glassRGB(true, 0.31, half, 99, 0); K.uvMap = (s, v) => [s - c, v - y]; K.strip('glass', xs.map((x): V3 => [x, y - 0.02, G]), xs.map((x): V3 => [x, up(x), G])); K.rgb = null; K.uvMap = null;
  if (L < 2) { stone(CREAM, 0.6); K.strip(SM(), xs.map((x): V3 => [x, up(x), 0]), xs.map((x): V3 => [x, up(x), -0.27]), true); for (const [x, q] of [[c - half, 1], [c + half, -1]]) { stone(CREAM, 0.55); const B: V3[] = [[x, -0.8, 0], [x, -0.8, -0.27], [x, y, -0.27], [x, y, 0]]; K.poly(SM(), q > 0 ? B : B.reverse(), [q, 0, 0]); } for (const x of [-1.6, 0, 1.6]) { paint(DARK, 1.5); K.box('roofkit', c + x - 0.04, c + x + 0.04, y, up(c + x), -0.25, -0.16, ['back', 'top', 'bottom']); } }
  paint([0.3, 0.09, 0.03], 1); K.box(P(), c - half, c + half, 2.95, y, L === 2 ? 0 : -0.27, L === 2 ? 0.02 : -0.06, ['back', 'left', 'right']); { const f = K.f; if (L < 2) K.f = { ...f, ox: f.ox - f.nx * 0.15, oz: f.oz - f.nz * 0.15 }; shop(c - half, c + half, 2.95, c - 1.2, 23, DARK, ALU); K.f = f; } pool(c - half, c + half); if (L < 2) { paint([0.62, 0.55, 0.4], 1); letters(K, 'roofkit', 'PERFUMES', c, 3.05, -0.055, 0.36, 0.03, 2, 0.24); }
}
function no339() {
  const X = -5.6, S = -833.4, N = -850.9, E = 23.45, r = 3.0, sp = 11.6, Y0 = 4.95;
  for (const [a, b, mids, five] of [[[X, N], [X, S], [4.75, 12.6], true], [[X, S], [E, S + 0.2], [5.3, 14.6, 23.9], false]] as [P2, P2, number[], boolean][]) {
    const len = face(a, b), arches = mids.map((c): Hole => ({ s0: c - r, s1: c + r, y0: Y0, y1: sp, arch: true })), D = L === 2 ? 0.012 : -0.55, pairs = mids.flatMap((c) => [c - 0.62, c + 0.62]), small = pairs.map((x): Hole => ({ s0: x - 0.46, s1: x + 0.46, y0: 16.0, y1: 17.8, arch: false }));
    wall(TAN, len, 4.7, 15.25, arches, 0.92); wall(TAN, len, 15.25, 20.4, small, 0.92); const n = L === 2 ? 6 : L ? 12 : 20;
    for (const c of mids) {
      const arc = (q: number, d: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [c + Math.cos(t) * q, sp + Math.sin(t) * q, d]; }), at = [0.25, 0.5, 0.75], bar: V3 = [0.06, 0.055, 0.045]; wide(c - r, c + r, Y0, 6.8, at, bar, D, 0.3); wide(c - r, c + r, 8.6, 11.3, at, bar, D, 0.25); paint(IRON, 1.6); K.wall(P(), c - r, c + r, 6.8, 8.6, L === 2 ? 0.012 : D + 0.06); K.wall(P(), c - r, c + r, 11.3, sp + 0.02, L === 2 ? 0.012 : D + 0.06);
      const A = arc(r, L === 2 ? 0.012 : D); K.rgb = T.glassRGB(false, 0.31, r, 99, 0); K.uvMap = (s, y) => [s - c, y - sp]; K.strip('glass', A.map((p): V3 => [p[0], sp, p[2]]), A); K.rgb = null; K.uvMap = null; if (L === 2) continue;
      stone(TAN, 0.55); K.strip(SM(), arc(r, 0), arc(r, D - 0.02), true); reveal(SM(), c - r, c + r, Y0, sp, D - 0.02); iron(1.5, c - r, c + r, 6.72, 6.9, D, D + 0.2, ['back', 'left', 'right']); iron(1.5, c - r, c + r, 8.45, 8.62, D, D + 0.2, ['back', 'left', 'right']); iron(1.7, c - r, c + r, 11.25, 11.75, D, D + 0.24, ['back', 'left', 'right']); for (const x of [-2.2, -0.75, 0.75, 2.2]) iron(1.4, c + x - 0.55, c + x + 0.55, 7.1, 8.25, D + 0.06, D + 0.1);
      for (const x of [-1.5, 0, 1.5]) iron(1.5, c + x - 0.05, c + x + 0.05, sp + 0.1, sp + Math.sqrt(r * r - x * x) - 0.02, D, D + 0.12, ['back', 'top', 'bottom']); paint(gloss(IRON), 1.4); K.strip('sash', arc(r - 0.12, D + 0.12), arc(r, D + 0.12));
      // three rings of molding round the head, an impost under them
      for (const [p, q, d] of [[r + 0.02, r + 0.24, 0.05], [r + 0.24, r + 0.5, 0.11], [r + 0.5, r + 0.7, 0.18]]) { stone(TAN, 1.05); K.strip(SM(), arc(p, d), arc(q, d)); stone(TAN, 0.9); K.strip(SM(), arc(q, d), arc(q, 0), true); stone(TAN, 0.6); K.strip(SM(), arc(p, Math.max(0, d - 0.08)), arc(p, d), true); }
    }
    for (const q of small) { pane(q.s0, q.s1, q.y0, q.y1, L === 2 ? 0.012 : -0.24, 0.2, true); if (L < 2) { stone(TAN, 0.6); reveal(SM(), q.s0, q.s1, q.y0, q.y1, -0.26); paint([0.08, 0.07, 0.06], 1); K.box('sash', q.s0, q.s1, 16.87, 16.93, -0.24, -0.19, ['back']); } }
    const solid = [0, ...mids.flatMap((c) => [c - r - 0.72, c + r + 0.72]), len];
    if (L < 2) {
      for (let i = 0; i < solid.length; i += 2) { const p = solid[i], q = solid[i + 1]; if (q - p < 0.3) continue; box(TAN, 1.05, p, q, sp - 0.35, sp, 0, 0.24, ['back'], 1.1, 0.5); box(TAN, 1.02, p, q, 4.95, 5.35, 0, 0.12, ['back']); // medallions in the corners between the arches
        const m = i === 0 ? Math.min(1.1, (p + q) / 2) : i === solid.length - 2 ? Math.max(len - 1.1, (p + q) / 2) : (p + q) / 2, R = 0.5, ring = (z: number, d: number): V3[] => Array.from({ length: 13 }, (_, k) => { const t = Math.PI - (k / 12) * 6.2832; return [m + Math.cos(t) * z, 14.35 + Math.sin(t) * z, d]; }); stone(TAN, 1.1); K.strip(SM(), ring(R * 0.62, 0.1), ring(R, 0.1)); stone(TAN, 0.75); K.strip(SM(), ring(R, 0.1), ring(R, 0), true); stone(TAN, 1.15); for (let k = 0; k < 12; k++) { const A = ring(R * 0.42, 0.02); K.poly(SM(), [[m, 14.35, 0.16], A[k + 1], A[k]], [0, 0, 1], 1.05); } }
      // carved panels between the pairs of small windows
      const stops = [0.35, ...mids.flatMap((c) => [c - 1.35, c + 1.35]), len - 0.35]; noRelief(K, () => { for (let i = 0; i < stops.length; i += 2) { const p = stops[i], q = stops[i + 1]; if (q - p < 0.6) continue; box(TAN, 0.85, p, q, 16.05, 17.75, 0, 0.03, ['back'], 1, 0.9); for (const [u, v, y0, y1] of [[p, q, 17.63, 17.77], [p, q, 16.03, 16.17], [p, p + 0.12, 16.17, 17.63], [q - 0.12, q, 16.17, 17.63]]) box(TAN, 1.05, u, v, y0, y1, 0, 0.1, ['back']); const k = Math.max(1, Math.round((q - p) / 0.62)); for (let j = 0; j < k; j++) { const x = p + ((j + 0.5) * (q - p)) / k; stone(TAN, 1.1); K.poly(SM(), [[x, 16.4, 0.04], [x + 0.2, 16.9, 0.13], [x, 17.4, 0.04], [x - 0.2, 16.9, 0.13]], [0, 0, 1], j % 2 ? 1.15 : 0.95); } } });
      box(TAN, 1.05, 0, len, 15.35, 15.65, 0, 0.26, ['back'], 1.1, 0.5); box(TAN, 1.05, 0, len, 18.15, 18.4, 0, 0.18); const teeth = Math.round(len / (L ? 0.9 : 0.6)); for (let i = 0; i < teeth; i++) { const x = ((i + 0.5) * len) / teeth; box(TAN, 0.9, x - 0.13, x + 0.13, 19.0, 19.6, 0, 0.5, ['back', 'top'], 1, 0.6); }
      soot(0.2, len - 0.2, 18.1, Math.round(len / 2.2), five ? 60 : 80, 1.8); soot(0.2, len - 0.2, 15.3, Math.round(len / 2.4), five ? 63 : 84, 2.2); }
    // the cornice, nearly black with soot; it runs on round the corner
    const o = 1.35; paint([0.085, 0.075, 0.06], 1); K.box(P(), five ? 0 : -o, len + (five ? o : 0), 20.35, 21.1, 0, o - 0.25, ['back'], 1.1, 0.35); K.box(P(), five ? 0 : -o, len + (five ? o : 0), 21.08, 21.5, 0, o, ['back'], 1.2, 0.6); K.box(P(), 0, len, 21.48, 21.9, -0.3, 0.3, ['bottom'], 1.3, 1);
    // the street: gray stone piers, shops between them under signs
    box(BASE, 0.95, five ? 0 : -0.2, len + (five ? 0.2 : 0), 4.45, 4.75, 0, 0.32, ['back'], 1.15, 0.5); stone(BASE, 0.9); K.wall(SM(), 0, len, 4.2, 4.5); const w = (len - 1.9 * 2) / (mids.length + (five ? 0 : 1)), k = Math.round((len - 3.8) / w), names = five ? ['GIFTS & SOUVENIRS', 'LUGGAGE'] : ['LUGGAGE', 'NECKTIES', 'CHINA', 'STATIONERY'], col: V3[] = [[0.38, 0.05, 0.035], [0.05, 0.09, 0.17], [0.08, 0.13, 0.08], [0.5, 0.46, 0.36]], kinds = five ? [14, 14] : [14, 5, 14, 14];
    for (const [p, q] of [[0, 1.9], [len - 1.9, len]]) { stone(BASE, 0.85); K.wall(SM(), p, q, -0.8, 4.22); joints(p, q, 0, 4.2, BASE); if (L < 2) box(BASE, 0.6, p + 0.02, q - 0.02, -0.8, 0.7, 0, 0.06, ['back'], 1, 0.8); }
    for (let i = 0; i < k; i++) { const p = 1.9 + i * w, q = p + w, u = p + (i ? 0.28 : 0), v = q - (i < k - 1 ? 0.28 : 0); if (i) { stone(BASE, 0.85); K.wall(SM(), p - 0.28, p + 0.28, -0.8, 4.22); } shop(u, v, 3.1, i % 2 ? u + 1.3 : v - 1.3, kinds[i], DARK, i % 2 ? ALU : [0.2, 0.17, 0.1]); pool(u, v); const C = col[(i + (five ? 0 : 1)) % 4], light = C[0] > 0.45; paint(C, 1); K.box(P(), u, v, 3.1, 4.22, L === 2 ? 0 : -0.1, 0.09, ['back'], 1, 0.8); if (L < 2) { paint(light ? [0.1, 0.05, 0.04] : [0.62, 0.57, 0.45], 1); letters(K, 'roofkit', names[i], (u + v) / 2, 3.42, 0.095, 0.48, 0.045, 2, 0.24); board(u, v, 3.1, 4.22, 0.09, mul3(C, 0.6)); if (i % 3 === 0) awning(u + 0.1, v - 0.1, 3.12, 0.9, C, C); } }
  }
}
const mul3 = (c: V3, g: number): V3 => [c[0] * g, c[1] * g, c[2] * g];

interface House { id: string; name: string; gameId: number; x: number; xb: number; z: P2; h: number; ring: number[]; street: [P2, P2][]; plain: [P2, P2][]; far: V3; rows: number; bays: number; low: number; draw: (len: number) => void }
const one = (id: string, no: string, gameId: number, x: number, xb: number, z: P2, h: number, ring: number[], far: V3, rows: number, bays: number, low: number, draw: (len: number) => void): House => { const a: P2 = [x, z[0]], b: P2 = [x, z[1]], A: P2 = [xb, z[0]], B: P2 = [xb, z[1]]; return { id, name: `${no} Fifth Avenue`, gameId, x, xb, z, h, ring, far, rows, bays, low, draw, street: [[a, b]], plain: [[b, B], [B, A], [A, a]] }; };
const HOUSES: House[] = [
  one('fifth314', '314', 900038, -35.5, -65.9, [-720.5, -728.5], 20.7, [-35.5, -728.5, -35.5, -720.5, -56.3, -720.6, -65.9, -720.7, -65.9, -728.7, -49.7, -728.6], [0.6, 0.57, 0.5], 4, 3, 5.4, no314),
  one('fifth321', '321', 2835, -6.3, 35.7, [-773.9, -766], 13.7, [-6.3, -773.9, 19.5, -773.8, 35.8, -773.5, 35.7, -765.6, -6.3, -766], [0.42, 0.38, 0.32], 3, 3, 5.2, no321),
  one('fifth329', '329', 900068, -6.45, 20.2, [-807.2, -799.3], 18.3, [20.3, -799.3, -6.4, -799.3, -6.5, -807.2, -4.8, -807.2, -4.8, -806.3, 15.4, -806.4, 15.3, -807.2, 20.2, -807.2], [0.5, 0.45, 0.36], 5, 3, 5, no329),
  { id: 'fifth339', name: '335 to 339 Fifth Avenue', gameId: 4130, x: -5.6, xb: 23.45, z: [-850.9, -833.4], h: 21.9, ring: [23.5, -850.7, 23.4, -837.3, 23.4, -833.2, -5.7, -833.4, -5.6, -845.7, -5.6, -850.9], street: [[[-5.6, -850.9], [-5.6, -833.4]], [[-5.6, -833.4], [23.45, -833.2]]], plain: [[[23.45, -833.2], [23.45, -850.9]], [[23.45, -850.9], [-5.6, -850.9]]], far: [0.36, 0.3, 0.21], rows: 4, bays: 6, low: 4.7, draw: no339 }];
export const FIFTH314: BuildingSpec[] = HOUSES.map((q): BuildingSpec => ({
  id: q.id, name: q.name, address: q.name, gameId: q.gameId, bbox: [Math.min(q.x, q.xb), Math.max(q.x, q.xb), Math.min(...q.z), Math.max(...q.z)], collapse: 'faces', floors: [{ kind: 'single', h: q.h }], cornice: { h: 0, proj: 0 }, roofH: q.h, reveal: 0.2, ownSigns: true, cut: { ring: q.ring, h: q.h }, seat: [[q.x, q.z[0]], [q.x, q.z[1]], [q.xb, q.z[1]], [q.xb, q.z[0]]], faces: q.street.map(([a, b]) => ({ a, b, kind: 'street' as const })), ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    L = part ? 2 : lod; K = k; T = t; begin(k, t, L, oy, q.gameId % 997); lend(k, t, L);
    if (part) { const W = farOnly(k, q.far), w0 = Math.abs(q.z[1] - q.z[0]); for (const [a, b] of q.street) { const l = face(a, b), n = Math.max(1, Math.round((l / w0) * q.bays)); k.col = mul3(q.far, 0.45); W.windows(0, l, 0, q.low, 1, n, true); k.col = q.far; W.windows(0, l, q.low, q.h, q.rows, n, false); } k.col = [0.24, 0.17, 0.12]; for (const [a, b] of q.plain) { const l = face(a, b); k.wall('paint', 0, l, 0, q.h); } k.col = null; return; }
    q.draw(face(q.street[0][0], q.street[0][1])); for (const [a, b] of q.plain) back(a, b, q.h);
    const up = q.id === 'fifth321' ? 2.6 : 0, y = oy + q.h + (up || -0.3), s = Math.sign(q.xb - q.x), x0 = q.x + s * (up ? 1.55 : 0), [xa, xe] = [Math.min(x0, q.xb), Math.max(x0, q.xb)], [za, ze] = [Math.min(...q.z), Math.max(...q.z)]; k.resetState(0.8); k.worldPoly('roof', [[xa, y, za], [xa, y, ze], [xe, y, ze], [xe, y, za]], [0, 1, 0]);
    if (up) for (const [a, b] of q.plain) { const l = face(a, b), side = Math.abs(a[0] - b[0]) > 9; paint(BACK, 0.85); if (!side) k.wall('brick', 0, l, q.h - 0.1, q.h + up); else { const front = a[0] === q.x; k.poly('brick', front ? [[0, q.h, 0], [l, q.h, 0], [l, q.h + up, 0], [1.5, q.h + up, 0]] : [[0, q.h, 0], [l, q.h, 0], [l - 1.5, q.h + up, 0], [0, q.h + up, 0]], [0, 0, 1]); } } k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); q.street.forEach(([a, b], i) => { const { fr, L: l } = t.frameFor(a, b, oy); k.f = fr; k.box('shadow', 0, l, -0.8, q.h, i ? -9 : -Math.abs(q.xb - q.x) + 0.5, -0.65, ['bottom']); k.box('shadow', 0, l, q.h - 1.4, q.h - 0.6, -0.7, q.id === 'fifth339' ? 1.3 : q.id === 'fifth314' ? 0.95 : 0.35, []); if (q.id !== 'fifth339') for (const [p, e] of [[0, 1.0], [l - 1.0, l]]) k.box('shadow', p, e, 5.3, q.h - 1.4, -0.7, 0, []); }); },
}));
