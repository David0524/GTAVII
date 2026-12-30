/**
 * 255-257 Fifth Avenue, east side between E 28th and E 29th (still stands): a loft front of white glazed terra cotta. Drawn from the frontal photograph of
 * the 1940s in the New York Public Library (docs/refs/exteriors.md): two wide bays of four floors between three slim piers, a rope molding round each bay,
 * bands of small shields under the windows, a leafy cornice, below it a dark two-story shop front. Heights fitted to the recorded 21.3 m. The 1980s
 * photograph (building research, block 857) shows the frame unchanged. Guessed: the shops of 1974 and their signs, blinds, rooms, the sides.
 */
import type { FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { JOSEFIN } from './lettersJosefin';
import { LIMELIGHT } from './lettersLimelight';
import { FEDERO } from './lettersFedero';
import { P, SM, board, joints, onGlass, paint, pool, run, shop, sign, stone } from './fifth277';
import { wide } from './fifth292';
import { box, h1, soot } from './masonry';
import { silver } from './stock';
import { noRelief } from './windows';
type V3 = [number, number, number];
const TILE: V3 = [1.12, 1.1, 1.03], DARK: V3 = [0.035, 0.034, 0.032], WOOD: V3 = [0.06, 0.055, 0.05], ALU: V3 = [0.34, 0.35, 0.34];
const F: [number, number][] = [[7.15, 9.1], [10.35, 12.5], [13.75, 15.9], [17.1, 19.2]], TOP = 21.3;
export function no255(K: Kit, _t: FacadeTools, L: 0 | 1 | 2, len: number) {
  const m = len / 2, bays: [number, number][] = [[1.0, m - 0.5], [m + 0.5, len - 1.0]], D = L === 2 ? 0.012 : -0.32;
  // the frame: three piers, the bands between the floors, everything over the top windows
  stone(TILE, 0.95); for (const [p, q] of [[0, 1.0], [m - 0.5, m + 0.5], [len - 1.0, len]]) { K.wall(SM(), p, q, 6.95, 19.2); if (L < 2) joints(p, q, 6.95, 19.2, TILE, 0); } K.wall(SM(), 0, len, 19.2, TOP); K.wall(SM(), 0, len, 6.0, 6.95);
  for (const [a, b] of bays) {
    let y = 6.95; F.forEach(([u, v], f) => { stone(TILE, 0.85); K.wall(SM(), a, b, y, u, L === 2 ? 0 : -0.1); if (f && L < 2) { // two rows of shields in square frames
        noRelief(K, () => { const n = 10, w = (b - a - 0.1) / n, y0 = y + 0.1, h = (u - y - 0.24) / 2; for (let i = 0; i < n; i++) for (const j of [0, 1]) { const x = a + 0.05 + i * w, v0 = y0 + j * h; if (L === 0) for (const [p, q, r, s] of [[x, x + w, v0, v0 + 0.05], [x, x + w, v0 + h - 0.05, v0 + h], [x, x + 0.05, v0 + 0.05, v0 + h - 0.05], [x + w - 0.05, x + w, v0 + 0.05, v0 + h - 0.05]]) box(TILE, 1.02, p, q, r, s, -0.1, -0.03, ['back'], 1.05, 0.75); else box(TILE, 1.02, x, x + w, v0 + h - 0.05, v0 + h, -0.1, -0.03, ['back'], 1.05, 0.75); const c = x + w / 2, q = v0 + h * 0.52, r = h * 0.3; stone(TILE, 1.1); const S: V3[] = [[c - r, q + r, -0.07], [c - r, q - r * 0.2, -0.07], [c, q - r * 1.1, -0.07], [c + r, q - r * 0.2, -0.07], [c + r, q + r, -0.07]], O: V3 = [c, q + r * 0.1, 0.01]; for (let k = 0; k < 5; k++) { const A = S[k], B = S[(k + 1) % 5], N: V3 = [((A[0] + B[0]) / 2 - c) / r, ((A[1] + B[1]) / 2 - q) / r, 1.1]; K.poly(SM(), [A, B, O], N, N[1] > 0 ? 1.12 : 0.72); } } });
        run((a + b) / 2, (b - a) * 0.4, u - 0.1, u - y, -0.02, 0.25); }
      box(TILE, 1.02, a, b, u - 0.13, u, D, 0.02, ['back'], 1.08, 0.7); wide(a + 0.02, b - 0.02, u, v, [0.225, 0.765], WOOD, D, 0.35); if (L < 2) { stone(TILE, 0.4); K.poly(SM(), [[a, v, -0.09], [a, v, D - 0.02], [b, v, D - 0.02], [b, v, -0.09]], [0, -1, 0]); } y = v; });
    if (L === 2) continue; stone(TILE, 0.6); for (const [x, s] of [[a, 1], [b, -1]]) { const A: V3[] = [[x, 6.95, 0], [x, 6.95, D - 0.02], [x, 19.2, D - 0.02], [x, 19.2, 0]]; K.poly(SM(), s > 0 ? A : A.reverse(), [s, 0, 0]); } stone(TILE, 0.4); K.poly(SM(), [[a, 19.2, 0], [a, 19.2, D - 0.02], [b, 19.2, D - 0.02], [b, 19.2, 0]], [0, -1, 0]);
    // the rope: short turns up both sides and across the head
    noRelief(K, () => { const st = L ? 0.42 : 0.21; stone(TILE, 1.02); for (const x of [a - 0.13, b + 0.13]) { box(TILE, 0.8, x - 0.09, x + 0.09, 6.95, 19.35, 0, 0.02, ['back']); stone(TILE, 1.05); for (let v = 7.0; v < 19.3; v += st) K.poly(SM(), [[x - 0.075, v, 0.03], [x + 0.075, v + st * 0.45, 0.03], [x + 0.075, v + st * 1.1, 0.075], [x - 0.075, v + st * 0.65, 0.075]], [0, -0.35, 0.94], [0.7, 0.75, 1.12, 1.05]); } for (let x = a - 0.1; x < b; x += st) K.poly(SM(), [[x, 19.27, 0.03], [x + st * 0.6, 19.27, 0.03], [x + st * 1.05, 19.42, 0.075], [x + st * 0.45, 19.42, 0.075]], [0, -0.35, 0.94], [0.7, 0.75, 1.12, 1.05]); });
  }
  if (L < 2) {
    // the cornice of leaves over a sunk frieze, a plain parapet on it
    for (let i = 0; i < 6; i++) { const w = (len - 1.4) / 6, x = 0.7 + i * w; box(TILE, 0.42, x + 0.12, x + w - 0.12, 19.72, 20.0, 0, 0.015, ['back']); } box(TILE, 1, 0, len, 19.52, 19.62, 0, 0.08); box(TILE, 0.75, 0, len, 20.1, 20.42, 0, 0.26, ['back'], 1, 0.6); noRelief(K, () => { const n = Math.round(len / (L ? 0.5 : 0.27)), w = len / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w, g = 0.85 + h1(i) * 0.2; stone(TILE, g); K.poly(SM(), [[x - w * 0.42, 20.12, 0.27], [x + w * 0.42, 20.12, 0.27], [x + w * 0.3, 20.46, 0.44], [x - w * 0.3, 20.46, 0.44]], [0, -0.4, 0.92], [0.55, 0.55, 1.1, 1.1]); } }); box(TILE, 1.04, -0.02, len + 0.02, 20.44, 20.62, 0, 0.5, ['back'], 1.12, 0.5); box(TILE, 1, 0, len, TOP - 0.12, TOP + 0.02, -0.25, 0.08, [], 1.1, 0.7);
    // the lower ledge with its frieze over the shop front
    box(TILE, 0.95, 0, len, 6.72, 6.98, 0, 0.34, ['back'], 1.1, 0.5); noRelief(K, () => { const n = Math.round(len / (L ? 0.9 : 0.55)); for (let i = 0; i < n; i++) { const x = 0.5 + ((i + 0.5) * (len - 1)) / n; stone(TILE, 0.7); K.poly(SM(), [[x - 0.2, 6.22, 0.02], [x + 0.2, 6.22, 0.02], [x, 6.62, 0.1]], [0, -0.1, 1], [0.7, 0.7, 1.15]); } }); box(TILE, 1, 0, len, 6.06, 6.14, 0, 0.1);
    for (const x of [0.02, len - 0.38]) { box(TILE, 1.02, x, x + 0.36, 5.3, 6.7, 0, 0.24, ['back'], 1, 0.7); } soot(0.2, len - 0.2, 20.1, 12, 71, 1.4, 0.03); soot(0.1, 0.9, 19.1, 3, 73, 3, 0.02); soot(len - 0.9, len - 0.1, 19.1, 3, 77, 3, 0.02); soot(0.4, len - 0.4, 6.72, 12, 79, 0.9, 0.03); }
  // the dark lower front: a shop's second floor behind small panes, the shops of the street
  stone(TILE, 0.8); for (const [p, q] of [[0, 0.5], [len - 0.5, len]]) K.wall(SM(), p, q, -0.8, 6.0); paint(DARK, 1); K.wall(P(), 0.5, len - 0.5, 5.75, 6.02, L === 2 ? 0 : -0.06); K.wall(P(), 0.5, len - 0.5, 3.2, 3.65, L === 2 ? 0 : -0.06);
  wide(0.5, len - 0.5, 3.65, 5.75, [0.08, 0.17, 0.29, 0.38, 0.5, 0.62, 0.71, 0.83, 0.92], DARK, L === 2 ? 0.012 : -0.14, 0.7); if (L < 2) { for (const [x, s] of [[0.5, 1], [len - 0.5, -1]]) { stone(TILE, 0.5); const A: V3[] = [[x, -0.8, 0], [x, -0.8, -0.2], [x, 6.02, -0.2], [x, 6.02, 0]]; K.poly(SM(), s > 0 ? A : A.reverse(), [s, 0, 0]); } stone(TILE, 0.35); K.poly(SM(), [[0.5, 6.01, 0], [0.5, 6.01, -0.2], [len - 0.5, 6.01, -0.2], [len - 0.5, 6.01, 0]], [0, -1, 0]); paint(DARK, 1.6); K.box('roofkit', 0.5, len - 0.5, 5.2, 5.28, -0.14, -0.04, ['back']); K.box('roofkit', 0.35, len - 0.35, 3.42, 3.62, -0.1, 0.42, ['back'], 1.6, 0.7); }
  shop(0.5, m - 0.55, 3.25, 1.35, 5, DARK, WOOD, silver); shop(m + 0.55, len - 0.5, 3.25, len - 1.4, 14, DARK, ALU); paint(DARK, 1.1); K.wall(P(), m - 0.55, m + 0.55, -0.8, 3.3, L === 2 ? 0 : -0.06); pool(0.5, len - 0.5);
  if (L < 2) { onGlass('ENGRAVED: YOU NEARLY HAD IT', 3, 2.3, 3); onGlass('GIFTS · NOVELTIES · RECEIPTS', m + 1.6, 2.3, 3); const G: V3 = [0.62, 0.46, 0.16]; sign('TALLY & TALLY', m, 4.55, -0.03, 0.4, G, FEDERO, 0.002, 0.2, 'roofkit', DARK, 5.6); sign('BOOKKEEPERS', m, 4.18, -0.03, 0.2, G, JOSEFIN, 0.002, 0.3, 'roofkit', DARK, 3); } // (gold letters over the bars of the second floor's panes, as the shop there had in the 1940s)
  if (L < 2) for (const [a, b, text, col, font] of [[2.0, m - 0.7, 'SECOND PLACE', [0.045, 0.05, 0.075], JOSEFIN], [m + 0.8, len - 2.1, "SHOULDN'T HAVE", [0.3, 0.05, 0.035], LIMELIGHT]] as [number, number, string, V3, typeof JOSEFIN][]) { paint(col, 1); K.box('roofkit', a, b, 2.72, 3.36, -0.06, 0.12, ['back'], 1.1, 0.8); board(a, b, 2.72, 3.36, 0.12, [0.2, 0.19, 0.17]); sign(text, (a + b) / 2, 2.87, 0.122, 0.36, [0.62, 0.57, 0.45], font, 0.025, 0.14, 'roofkit', [0.015, 0.015, 0.02], b - a - 0.4); }
}
