/**
 * The white corner store at the northwest corner of Fifth Avenue and W 37th St (about 406-408 Fifth): three tall floors faced with pale stone slabs, hardly a
 * window: one dark ribbon of glass round the corner between a white band and a black ledge, small square lamps under the roof's edge, a gray long side.
 * After a photograph in the New York Public Library (1558197, about 1940, just built, its shop still boarded up). Height and depth scaled on the man in the
 * photograph and on the loft behind it, which still stands. Assumed: that it stood unchanged in 1974, its width (the ground left beside the furniture
 * store), the shop front, the trade, all colors. Two more small stores stood between this and the next; what became of them is not known.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { P, begin, face, onGlass, paint, pool, run, shop, sign } from './fifth277';
import { lend, reveal, wide } from './fifth292';
import { masonry, soot } from './masonry';
import { towels } from './stock';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -37.2, XW = -81.3, Z0 = -1160.68, Z1 = -1174.98, TOP = 15.2, ST: MatKey = 'limestone_smooth', RET = 6.4;
const WHITE: V3 = [1.3, 1.3, 1.27], GRAY: V3 = [0.8, 0.78, 0.74], BLACK: V3 = [0.03, 0.03, 0.032], ALU: V3 = [0.34, 0.35, 0.34];
let K: Kit, T: FacadeTools, L: Lod;
const box = (m: MatKey, c: V3, g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip = ['back'], top = 1.1, foot = 0.65) => { paint(c, g); K.box(m, s0, s1, y0, y1, d0, d1, skip, top * g, foot * g); };
const wall = (c: V3, s0: number, s1: number, y0: number, y1: number, hs: Hole[], g = 0.97) => { paint(c, g); if (L === 2 || !hs.length) K.wall(ST, s0, s1, y0, y1); else T.wallWithHoles(K, ST, s0, s1, y0, y1, hs); };
const hole = (s0: number, s1: number, y0: number, y1: number): Hole => ({ s0, s1, y0, y1, arch: false });
const glaze = (c: V3, h: Hole, at: number[], D = -0.16) => { wide(h.s0, h.s1, h.y0, h.y1, at, BLACK, L === 2 ? 0.012 : D, 0.6); if (L < 2) { paint(c, 0.5); reveal(ST, h.s0, h.s1, h.y0, h.y1, D - 0.01); } };
/** black bands round the ribbon of glass, the ledge under it, lamps and coping at the roof's edge; `s0`..`s1`: the white part, `r0`..`r1`: the glass */
function trim(s0: number, s1: number, r0: number, r1: number, len: number, e0: number, e1: number) {
  for (const [y, h] of [[5.5, 0.14], [8.1, 0.12]]) box(P(), BLACK, 1.6, r0, r1, y, y + h, 0, 0.09); box(P(), BLACK, 1.4, s0, s1 + e1, 3.95, 4.42, 0, 0.16, ['back'], 1.5, 0.7); if (L < 2) for (const y of [4.06, 4.3]) box('roofkit', BLACK, 2.4, s0, s1 + e1, y, y + 0.05, 0.16, 0.18);
  box(ST, WHITE, 1, -e0, len + e1, TOP - 0.14, TOP + 0.04, -0.3, 0.1, [], 1.1, 0.8); if (L < 2) { const n = Math.round(len / 1.15); noRelief(K, () => { for (let i = 0; i < n; i++) { const c = ((i + 0.5) * len) / n; box(ST, WHITE, 1.05, c - 0.09, c + 0.09, TOP - 0.72, TOP - 0.56, 0, 0.12, ['back'], 1.1, 0.5); run(c, 0.12, TOP - 0.72, 0.5 + (i % 3) * 0.5, 0.005, 0.22); } }); box(ST, WHITE, 0.72, 0, len, TOP - 0.46, TOP - 0.42, 0, 0.012); }
}
function avenue(len: number) {
  const R = hole(0, len * 0.79, 5.64, 8.1); wall(WHITE, 0, len, 4.4, TOP, [R]); glaze(WHITE, R, [0.2, 0.4, 0.6, 0.8]); trim(0, len, 0, R.s1 + 0.06, len, 0, 0); wall(WHITE, 0, len, 3.3, 3.97, []);
  shop(0.35, len - 0.35, 3.0, len - 3.4, 6, BLACK, ALU, towels); pool(0.35, len - 0.35); box(P(), [0.3, 0.3, 0.29], 1, 0.35, len - 0.35, 2.98, 3.34, L === 2 ? 0 : -0.1, 0.06); paint(WHITE, 0.9); for (const [p, q] of [[0, 0.35], [len - 0.35, len]]) K.wall(ST, p, q, -0.8, 3.32);
  if (L < 2) { onGlass('CURTAINS / ALL LENGTHS', 1.6, 2.2, 2.2); sign('NO PEEKING', len * 0.5, 10.4, 0.02, 1.3, [0.05, 0.05, 0.055], FEDERO, 0.09, 0.28, 'roofkit', [0.42, 0.4, 0.34], len - 3); soot(0.3, len - 0.3, 3.9, 8, 3, 0.5, 0.006); for (const [c, w, h] of [[2.2, 0.9, 2.6], [6.1, 0.5, 1.9], [9.3, 1.1, 2.9], [12.4, 0.7, 2.2]]) run(c, w, TOP - 0.5, h, 0.006, 0.2); run(R.s1 - 0.5, 0.8, 5.5, 0.9, 0.01, 0.3); }
}
/** the long side: the white return at the corner, then gray stone with louvers and a row of low windows */
function side(len: number) {
  const s = len - RET, n = 5, w = 3.6, hi = Array.from({ length: n }, (_, i) => hole(5 + i * 5.2, 5 + i * 5.2 + w, 10.6, 11.9)), R = hole(s + 0.3, len, 5.64, 8.1), low = [0, 1, 2].map((i) => hole(s - 13.4 + i * 4.3, s - 13.4 + i * 4.3 + 3.2, 1.2, 2.9));
  { wall(WHITE, s, len, 4.4, TOP, [R]); glaze(WHITE, R, [0.33, 0.67]); paint(WHITE, 0.9); K.wall(ST, s, len, 3.3, 3.97); K.wall(ST, s, s + 0.4, -0.8, 3.32); K.wall(ST, len - 0.35, len, -0.8, 3.32); shop(s + 0.4, len - 0.35, 3.0, null, 6, BLACK, ALU, towels); pool(s + 0.4, len - 0.35); box(P(), [0.3, 0.3, 0.29], 1, s + 0.4, len - 0.35, 2.98, 3.34, L === 2 ? 0 : -0.1, 0.06); }
  wall(GRAY, 0, s, 9.4, TOP, hi); wall(GRAY, 0, s, -0.8, 4.2, low); wall(GRAY, 0, s, 4.2, 9.4, []); for (const h of [...hi, ...low]) { glaze(GRAY, h, [0.5]); if (L < 2) { box(ST, GRAY, 1.1, h.s0 - 0.08, h.s1 + 0.08, h.y0 - 0.14, h.y0, 0, 0.1); run((h.s0 + h.s1) / 2, h.s1 - h.s0, h.y0 - 0.14, 1.5, 0.006, 0.3); } }
  paint(BLACK, 1.5); K.wall(P(), 1.2, s - 0.4, 5.6, 8.1, 0.012); if (L < 2) { noRelief(K, () => { for (let y = 5.68; y < 8.05; y += L ? 0.3 : 0.2) box('roofkit', [0.09, 0.09, 0.085], 1.2, 1.2, s - 0.4, y, y + 0.1, 0.012, 0.08, ['back', 'left', 'right'], 1.4, 0.5); }); run(8, 1.4, 5.55, 1.6, 0.01, 0.34); run(21, 1, 5.55, 2.1, 0.01, 0.34); soot(0.4, s - 0.4, TOP - 0.5, 16, 7, 2.6, 0.006); }
  trim(0, len, s + 0.3, len, len, 0, 0.1); box('roofkit', [0.12, 0.13, 0.12], 1, 2.0, 3.2, 0, 2.3, 0, 0.05); box('roofkit', [0.12, 0.13, 0.12], 1.1, 3.9, 5.0, 0, 2.3, 0, 0.05); // (two doors for goods and for the help)
}
const C: P2 = [X, Z0], N: P2 = [X, Z1], W: P2 = [XW, Z0], B: P2 = [XW, Z1];
/** `id`: the engine's house for it (none yet: the ground is open on every map so far) */
export const fifth406 = (gameId: number): BuildingSpec => ({
  id: 'fifth406', name: 'White corner store, Fifth Avenue and W 37th St', address: '406 Fifth Avenue', gameId, bbox: [XW, X, Z1, Z0], collapse: 'faces', floors: [{ kind: 'single', h: TOP }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.2, ownSigns: true,
  seat: [C, N, B, W], faces: [{ a: C, b: N, kind: 'street' }, { a: W, b: C, kind: 'street' }], ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; T = t; L = part ? 2 : lod; begin(k, t, L, oy, 406); lend(k, t, L); masonry(k, t, L);
    if (part) for (const [a, b, c] of [[C, N, [0.7, 0.65, 0.54]], [W, C, [0.5, 0.45, 0.37]]] as [P2, P2, V3][]) { const l = face(a, b), F = farOnly(k, c); k.col = [0.05, 0.05, 0.05]; F.windows(0, l, 0, 3.3, 1, 5, true); k.col = c; k.wall('paint', 0, l, 3.3, TOP); k.col = [0.03, 0.03, 0.03]; k.wall('paint', a === C ? 0 : 1, a === C ? l * 0.79 : l, 5.6, 8.1, 0.02); }
    else { avenue(face(C, N)); side(face(W, C)); }
    for (const [a, b] of [[N, B], [B, W]] as [P2, P2][]) { const l = face(a, b); if (part) { k.col = [0.3, 0.2, 0.14]; k.wall('paint', 0, l, 0, TOP); } else { paint([0.75, 0.8, 0.8], 0.85); k.wall('brick', 0, l, -0.8, TOP); } }
    k.resetState(0.8); const y = oy + TOP - 0.25; k.worldPoly(part ? 'paint' : 'roof', [[XW, y, Z1], [XW, y, Z0], [X, y, Z0], [X, y, Z1]], [0, 1, 0]); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const { fr, L: l } = t.frameFor(C, N, oy); k.f = fr; k.box('shadow', 0.02, l, -0.8, TOP - 0.05, XW - X + 0.1, -0.2, ['bottom']); k.box('shadow', 0, l, 8.3, TOP, -0.4, 0, []); k.box('shadow', 0, l, 3.3, 5.5, -0.4, 0, []); },
});
