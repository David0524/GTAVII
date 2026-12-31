/**
 * 375, 377 and 379 Fifth Avenue, east side between E 35th and E 36th St. 379: five floors in cream stone, two wide bays of metal windows with plain pale panels
 * between the floors. 377: six floors in cream stone, a wide bay between two narrow ones, many-paned steel windows, a small pediment over the top middle
 * window, a knob on each end of the parapet. 375: six floors, one wide bay of dark metal between two pale piers, a row of small windows under a dark cornice.
 * After the city's 1980s tax photographs (block 865, lots 2 to 4); outlines and heights from the city data. The open steel gable over 379's shop is seen in
 * the 1980s only and is left out. Assumed: the shops and their trades (names: narrative's), floor heights (scaled), the backs.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { LIMELIGHT } from './lettersLimelight';
import { P, awning, begin, board, face, onGlass, paint, pool, run, shop, sign } from './fifth277';
import { lend, reveal, wide } from './fifth292';
import { h1, masonry, soot } from './masonry';
import { bags, towels } from './stock';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -6.06, Z = [-1032.45, -1024.47, -1017.3, -1009.7], H = [18, 23.4, 23.7], XE = [39.15, 20.62, 20.62], ST: MatKey = 'limestone_smooth';
const CREAM: V3 = [1.02, 0.97, 0.85], TAN: V3 = [1.0, 0.94, 0.8], PIER: V3 = [0.98, 0.95, 0.86], DARK: V3 = [0.035, 0.034, 0.032], STEEL: V3 = [0.075, 0.08, 0.075], ALU: V3 = [0.34, 0.35, 0.34];
let K: Kit, T: FacadeTools, L: Lod;
const box = (m: MatKey, c: V3, g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip = ['back'], top = 1.1, foot = 0.65) => { paint(c, g); K.box(m, s0, s1, y0, y1, d0, d1, skip, top * g, foot * g); };
const wall = (c: V3, len: number, y0: number, y1: number, hs: Hole[]) => { paint(c, 0.96); if (L === 2 || !hs.length) K.wall(ST, 0, len, y0, y1); else T.wallWithHoles(K, ST, 0, len, y0, y1, hs); };
const hole = (c: number, w: number, y0: number, y1: number): Hole => ({ s0: c - w / 2, s1: c + w / 2, y0, y1, arch: false });
/** a steel window of small panes in its opening */
function steel(c: V3, h: Hole, n: number, rows: number, sill = true) {
  const D = L === 2 ? 0.012 : -0.24; wide(h.s0, h.s1, h.y0, h.y1, n > 2 ? [1 / 3, 2 / 3] : [], STEEL, D, 0.35); if (L === 2) return; paint(c, 0.5); reveal(ST, h.s0, h.s1, h.y0, h.y1, D - 0.02); paint(STEEL, 1.3);
  noRelief(K, () => { for (let i = 1; i < rows; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / rows; K.box('sash', h.s0, h.s1, y - 0.018, y + 0.018, D, D + 0.05, ['back', 'left', 'right']); } if (!L) for (let i = 1; i < n * 2; i++) { const x = h.s0 + ((h.s1 - h.s0) * i) / (n * 2); K.box('sash', x - 0.014, x + 0.014, h.y0, h.y1, D, D + 0.045, ['back', 'top', 'bottom']); } });
  if (sill) { box(ST, c, 1, h.s0 - 0.08, h.s1 + 0.08, h.y0 - 0.15, h.y0, 0, 0.11); run((h.s0 + h.s1) / 2 + (h1(h.s0 + h.y0) - 0.5) * 0.5, 0.25 + h1(h.y0 * 3 + h.s0) * 0.6, h.y0 - 0.15, 0.5 + h1(h.s0 * 5 + h.y0) * 0.6, 0.006, 0.34); }
}
const rowsOf = (F: P2[], y0: number, y1: number, f: (lo: number, hi: number, v: P2, i: number) => void) => { let lo = y0; F.forEach((v, i) => { const hi = i + 1 < F.length ? (v[1] + F[i + 1][0]) / 2 : y1; f(lo, hi, v, i); lo = hi; }); };
/** the street: piers, a shop, a sign band up to `top` */
function street(len: number, c: V3, top: number, col: V3, door: number, kind: number, text: string, line: string, font: typeof JOSEFIN, ink: V3, stock?: typeof bags, cloth?: V3) {
  paint(c, 0.8); for (const [p, q] of [[0, 0.35], [len - 0.35, len]]) K.wall(ST, p, q, -0.8, top + 0.02); shop(0.35, len - 0.35, 3.1, door, kind, DARK, ALU, stock); pool(0.35, len - 0.35); paint(col, 1); K.box(P(), 0.2, len - 0.2, 3.1, top, L === 2 ? 0 : -0.1, 0.12, ['back'], 1.05, 0.8);
  if (L < 2) { board(0.2, len - 0.2, 3.1, top, 0.12, [0.2, 0.19, 0.17]); onGlass(line, door > len / 2 ? 1.4 : len - 1.6, 2.1, 2); sign(text, len / 2, 3.1 + (top - 3.1) * 0.32, 0.123, Math.min(0.62, (top - 3.1) * 0.42), ink, font, 0.03, 0.16, 'roofkit', [col[0] * 0.4, col[1] * 0.4, col[2] * 0.4], len - 1.3); if (cloth) awning(0.3, len - 0.3, 3.12, 1.0, cloth, [0.45, 0.42, 0.36]); }
}
function no379(len: number) {
  const F: P2[] = [[7.8, 9.9], [11.2, 13.3], [14.6, 16.6]], cs = [len * 0.29, len * 0.71]; wall(CREAM, len, 4.6, 7.0, []); rowsOf(F, 7.0, H[0], (lo, hi, [u, v], i) => { const hs = cs.map((c) => hole(c, 2.9, u, v)); wall(CREAM, len, lo, hi, hs); for (const h of hs) { steel(CREAM, h, 3, 3, !i); if (i) box(ST, [1.25, 1.24, 1.16], 1, h.s0, h.s1, F[i - 1][1] + 0.08, u - 0.02, 0, 0.05, ['back'], 1.03, 0.9); } });
  box(ST, CREAM, 1, 0, len, 7.0, 7.2, 0, 0.14); box(ST, CREAM, 1, 0, len, H[0] - 0.14, H[0] + 0.04, -0.25, 0.1, [], 1.1, 0.75); if (L < 2) soot(0.2, len - 0.2, H[0] - 0.14, 7, 3, 1.1, 0.006); street(len, CREAM, 4.6, [0.09, 0.12, 0.1], 1.5, 9, 'SHORT MEASURE', 'BY THE YARD / OR NEARLY', FEDERO, [0.6, 0.56, 0.45], towels);
}
function no377(len: number) {
  const F: P2[] = [[5.7, 8.1], [9.3, 11.6], [12.8, 15.0], [16.2, 18.3], [19.5, 21.5]], cs: P2[] = [[0.98, 0.95], [len / 2, 2.9], [len - 0.98, 0.95]]; rowsOf(F, 4.4, H[1] - 0.5, (lo, hi, [u, v], i) => { const hs = cs.map(([c, w]) => hole(c, i === 4 && w > 2 ? 1.9 : w, u, v)); wall(TAN, len, lo, hi, hs); for (const h of hs) steel(TAN, h, h.s1 - h.s0 > 1.5 ? 4 : 2, 4); });
  paint(TAN, 0.96); K.wall(ST, 0, len, H[1] - 0.52, H[1]); box(ST, TAN, 1, 0, len, H[1] - 0.14, H[1] + 0.04, -0.25, 0.1, [], 1.1, 0.75); if (L === 2) return;
  const c = len / 2, y = 21.75; box(ST, TAN, 1.03, c - 1.35, c + 1.35, y, y + 0.16, 0, 0.26, ['back'], 1.1, 0.5); paint(TAN, 1); K.poly(ST, [[c - 1.3, y + 0.16, 0.12], [c + 1.3, y + 0.16, 0.12], [c, y + 0.78, 0.12]], [0, 0, 1]); for (const e of [-1, 1]) { const A: V3[] = [[c + e * 1.4, y + 0.16, 0.26], [c + e * 1.4, y + 0.16, 0], [c, y + 0.86, 0], [c, y + 0.86, 0.26]], B: V3[] = [[c + e * 1.4, y + 0.16, 0.26], [c, y + 0.86, 0.26], [c, y + 0.74, 0.26], [c + e * 1.18, y + 0.16, 0.26]]; paint(TAN, 1.12); K.poly(ST, e > 0 ? A : A.reverse(), [e * 0.45, 0.89, 0]); paint(TAN, 1.05); K.poly(ST, e > 0 ? B : B.reverse(), [0, 0, 1]); box(ST, TAN, 1, c + e * 1.12 - 0.11, c + e * 1.12 + 0.11, y - 0.45, y, 0, 0.2, ['back'], 1.05, 0.5); }
  for (const x of [0.32, len - 0.32]) { box(ST, TAN, 1.03, x - 0.24, x + 0.24, H[1], H[1] + 0.35, -0.42, 0.06, ['bottom']); paint(TAN, 1); K.cyl(ST, x, -0.18, H[1] + 0.35, H[1] + 0.6, 0.1, 0.22, 7, [false, false]); K.cyl(ST, x, -0.18, H[1] + 0.6, H[1] + 1.0, 0.22, 0.03, 7, [false, true]); }
  for (const x of [1.58, len - 1.58]) box(ST, TAN, 1.02, x - 0.1, x + 0.1, 5.2, 21.6, 0, 0.07, ['back', 'top']); soot(0.2, len - 0.2, H[1] - 0.15, 7, 13, 1.5, 0.006); soot(0.2, len - 0.2, 9.0, 5, 17, 0.8, 0.006);
}
function no375(len: number) {
  const a = 0.62, b = len - 0.62, D = L === 2 ? 0.012 : -0.32, F: P2[] = [[5.6, 7.9], [9.0, 11.2], [12.3, 14.4], [15.5, 17.6], [18.3, 20.2]]; paint(PIER, 0.96); for (const [p, q] of [[0, a], [b, len]]) K.wall(ST, p, q, 4.4, 22.6); let y = 4.4;
  F.forEach(([u, v], i) => { paint(DARK, 1.2); K.wall(P(), a, b, y, u, L === 2 ? 0.01 : D + 0.06); wide(a, b, u, v, [0.24, 0.5, 0.76], DARK, D, i === 1 ? 0.8 : 0.3); if (L < 2 && i) { for (const q of [y + 0.1, u - 0.18]) box('roofkit', DARK, 2, a, b, q, q + 0.08, D + 0.06, D + 0.15, ['back', 'left', 'right']); noRelief(K, () => { for (let k = 0; k < 4; k++) { const x = a + ((k + 0.5) * (b - a)) / 4; box('roofkit', DARK, 2.3, x - 0.55, x + 0.55, y + 0.3, u - 0.3, D + 0.06, D + 0.09); } }); } y = v; }); paint(DARK, 1.2); K.wall(P(), a, b, y, 20.75, L === 2 ? 0.01 : D + 0.06);
  if (L < 2) { paint(PIER, 0.5); K.poly(ST, [[a, 4.4, 0], [a, 4.4, D], [a, 20.75, D], [a, 20.75, 0]], [1, 0, 0]); K.poly(ST, [[b, 4.4, D], [b, 4.4, 0], [b, 20.75, 0], [b, 20.75, D]], [-1, 0, 0]); K.poly(ST, [[a, 20.75, 0], [a, 20.75, D], [b, 20.75, D], [b, 20.75, 0]], [0, -1, 0]); for (const x of [0.12, a - 0.17, b + 0.12, len - 0.17]) box(ST, PIER, 1.03, x, x + 0.06, 4.8, 20.6, 0, 0.05); }
  const w = (b - a) / 5, hs = Array.from({ length: 5 }, (_, i) => hole(a + (i + 0.5) * w, w - 0.34, 21.0, 22.3)); { const f = K.f; K.f = { ...f, ox: f.ox + f.tx * a, oz: f.oz + f.tz * a }; wall(PIER, b - a, 20.75, 22.6, hs.map((h) => ({ ...h, s0: h.s0 - a, s1: h.s1 - a }))); K.f = f; } for (const h of hs) steel(PIER, h, 2, 2, false);
  box(P(), DARK, 1.6, -0.02, len + 0.02, 22.6, H[2] + 0.04, -0.3, 0.5, ['bottom'], 1.3, 0.6); if (L < 2) { paint(DARK, 0.8); K.poly('roofkit', [[0, 22.6, 0], [len, 22.6, 0], [len, 22.6, 0.5], [0, 22.6, 0.5]], [0, -1, 0]); const n = L ? 9 : 16; noRelief(K, () => { for (let i = 0; i < n; i++) { const c = ((i + 0.5) * len) / n; box('roofkit', DARK, 1.8, c - 0.09, c + 0.09, 22.28, 22.6, 0, 0.36, ['back', 'top'], 1.1, 0.6); } }); soot(0.1, a, 22.2, 2, 23, 3, 0.055); soot(b, len - 0.1, 22.2, 2, 29, 3, 0.055); }
}
const at = (i: number): P2 => [X, Z[i]], C: V3[] = [[0.55, 0.49, 0.36], [0.54, 0.47, 0.34], [0.1, 0.095, 0.085]];
export const FIFTH375: BuildingSpec = {
  id: 'fifth375', name: '375 to 379 Fifth Avenue', address: '375 to 379 Fifth Avenue', gameId: 1556, covers: [1925, 662], bbox: [X, XE[0], Z[0], Z[3]], collapse: 'faces', floors: [{ kind: 'single', h: H[0] }], cornice: { h: 0, proj: 0 }, roofH: H[0], reveal: 0.2, ownSigns: true,
  cut: { ring: [X - 0.4, Z[3] + 0.05, 20.72, Z[3] + 0.05, 20.72, -1024.3, 39.3, -1024.3, 39.3, Z[0] - 0.03, X - 0.4, Z[0] - 0.03], h: 36 }, seat: [at(0), at(3), [XE[2], Z[3]], [XE[0], Z[0]]], faces: H.map((_, i) => ({ a: at(i), b: at(i + 1), kind: 'street' as const })), ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; T = t; L = part ? 2 : lod; begin(k, t, L, oy, 375); lend(k, t, L); masonry(k, t, L);
    if (part) H.forEach((h, i) => { const l = face(at(i), at(i + 1)), F = farOnly(k, C[i]); k.col = [0.06, 0.06, 0.055]; F.windows(0, l, 0, 4.5, 1, 2, true); k.col = C[i]; F.windows(0, l, 4.5, h, i ? 5 : 3, i ? 3 : 2, false); });
    else { no379(face(at(0), at(1))); { const l = face(at(1), at(2)); no377(l); street(l, TAN, 4.42, [0.12, 0.035, 0.03], l - 1.5, 6, 'NOTHING IN IT', 'HANDBAGS / LOOK INSIDE', JOSEFIN, [0.62, 0.57, 0.45], bags); } { const l = face(at(2), at(3)); no375(l); street(l, PIER, 4.42, [0.5, 0.36, 0.07], 1.5, 5, 'OFF HIS BACK', 'SHIRTS / HE HAS OTHERS', LIMELIGHT, [0.04, 0.035, 0.03], towels, [0.05, 0.08, 0.12]); } }
    H.forEach((h, i) => { const p = at(i), q = at(i + 1), x = XE[i]; for (const [a, b] of [[q, [x, q[1]]], [[x, q[1]], [x, p[1]]], [[x, p[1]], p]] as [P2, P2][]) { const l = face(a, b); if (part) { k.col = [0.26, 0.19, 0.14]; k.wall('paint', 0, l, 0, h); } else { paint([0.75, 0.8, 0.82], 0.85); k.wall('brick', 0, l, -0.8, h); } } k.resetState(0.8); const y = oy + h - 0.2; k.worldPoly(part ? 'paint' : 'roof', [[X, y, p[1]], [X, y, q[1]], [x, y, q[1]], [x, y, p[1]]], [0, 1, 0]); }); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); H.forEach((h, i) => { const { fr, L: l } = t.frameFor(at(i), at(i + 1), oy); k.f = fr; k.box('shadow', 0.02, l - 0.02, -0.8, h - 0.05, X - XE[i] + 0.1, -0.4, ['bottom']); k.box('shadow', 0, l, i > 1 ? 22.6 : h - 0.3, h, -0.5, i > 1 ? 0.5 : 0, []); }); },
};
