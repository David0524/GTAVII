/**
 * 323-325 Fifth Avenue, east side between E 32nd and E 33rd (gone since 2005): a wide loft front of pale stone, five floors. After the city's tax photograph
 * of the 1980s (block 862, lot 4), which shows it nearly square on with 321 and 329 beside it: a narrow bay of four lights between two wide ones of five,
 * flat piers, sunk spandrels, a row of blocks under the cornice, two pale awnings. Height 16.5 m by building research, within about 1.5 m. Guessed: the
 * shops of 1974 and their signs, blinds, rooms, the sides.
 */
import type { FacadeTools, Hole } from '../facade';
import type { Kit } from '../kit';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { P, SM, awning, board, onGlass, paint, pool, shop, sign, stone } from './fifth277';
import { reveal, wide } from './fifth292';
import { box, soot, wall } from './masonry';
import { shoes, towels } from './stock';
import { noRelief } from './windows';
type V3 = [number, number, number];
const STONE: V3 = [0.86, 0.82, 0.72], METAL: V3 = [0.16, 0.17, 0.16], DARK: V3 = [0.045, 0.045, 0.045], ALU: V3 = [0.34, 0.35, 0.34];
const F: [number, number][] = [[4.75, 6.75], [7.65, 9.6], [10.5, 12.45], [13.3, 15.05]], TOP = 16.5;
export function no323(K: Kit, _t: FacadeTools, L: 0 | 1 | 2, len: number) {
  const m = len / 2, bays: [number, number, number][] = [[1.1, m - 2.45, 5], [m - 1.5, m + 1.5, 4], [m + 2.45, len - 1.1, 5]], D = L === 2 ? 0.012 : -0.34; let lo = 4.3;
  F.forEach(([u, v], i) => { const hi = i < 3 ? (v + F[i + 1][0]) / 2 : TOP; wall(STONE, len, lo, hi, bays.map(([a, b]): Hole => ({ s0: a, s1: b, y0: u, y1: v, arch: false })), 0.95); lo = hi;
    for (const [a, b, n] of bays) { wide(a, b, u, v, Array.from({ length: n - 1 }, (_, k) => (k + 1) / n), METAL, D, i === 2 ? 0.55 : 0.3); if (L === 2) continue; stone(STONE, 0.55); reveal(SM(), a, b, u, v, D - 0.02); paint(METAL, 1.4); K.box('sash', a, b, v - 0.5, v - 0.44, D, D + 0.08, ['back', 'left', 'right']); box(STONE, 1.04, a - 0.02, b + 0.02, u - 0.13, u, -0.1, 0.1, ['back'], 1.1, 0.6);
      if (i) { const y0 = F[i - 1][1] + 0.12, y1 = u - 0.2; for (const [p, q, r, s] of [[a, b, y0, y0 + 0.08], [a, b, y1 - 0.08, y1], [a, a + 0.08, y0 + 0.08, y1 - 0.08], [b - 0.08, b, y0 + 0.08, y1 - 0.08]]) box(STONE, 1.03, p, q, r, s, 0, 0.05, ['back'], 1.06, 0.7); } } });
  if (L < 2) { // bases and small caps of the piers, blocks under the cornice, soot
    for (const [p, q] of [[0.1, 1.0], [m - 2.35, m - 1.6], [m + 1.6, m + 2.35], [len - 1.0, len - 0.1]]) { box(STONE, 1.02, p, q, 4.4, 4.95, 0, 0.09, ['back'], 1.05, 0.75); box(STONE, 1.03, p, q, 15.0, 15.2, 0, 0.08, ['back'], 1.05, 0.65); }
    noRelief(K, () => { const n = Math.round(len / (L ? 0.85 : 0.56)); for (let i = 0; i < n; i++) { const x = ((i + 0.5) * len) / n; box(STONE, 0.95, x - 0.13, x + 0.13, 15.42, 15.78, 0, 0.42, ['back', 'top'], 1, 0.55); } }); box(STONE, 1, 0, len, 15.24, 15.4, 0, 0.12); soot(0.2, len - 0.2, 15.2, 14, 323, 1.6, 0.01); for (const y of [12.4, 9.55, 6.7]) soot(1.2, len - 1.2, y + 0.9, 8, y, 0.6, 0.012); }
  box(STONE, 1.03, -0.02, len + 0.02, 15.78, 16.1, 0, 0.62, ['back'], 1.12, 0.45); box(STONE, 1, 0, len, TOP - 0.12, TOP + 0.03, -0.25, 0.1, [], 1.1, 0.7);
  // the street: gray stone, a metal ledge, three shops
  box(STONE, 0.7, 0, len, 4.05, 4.32, 0, 0.34, ['back'], 1.1, 0.5); const B: [number, number, number, typeof towels | undefined, V3, string, string, typeof JOSEFIN][] = [[0.6, 8.9, 7.6, towels, [0.05, 0.09, 0.14], 'MOTH DIVIDENDS', "WOOL IN AUGUST / YOU'LL SEE", JOSEFIN], [9.5, 17.2, 10.9, shoes, [0.3, 0.05, 0.035], 'HALF SIZE OFF', 'THEY STRETCH / SO DO WE', FEDERO], [17.8, len - 0.6, 24.0, undefined, DARK, 'NO BIG IDEAS', 'BUTTONS · PINS / SMALL THINGS', JOSEFIN]]; let x = 0;
  for (const [i, [a, b, d, stand, col, name, line, font]] of B.entries()) { stone(STONE, 0.62); K.wall(SM(), x, a, -0.8, 4.1); shop(a, b, 3.05, d, i === 2 ? 14 : 5, DARK, ALU, stand); pool(a, b); paint(col, 1); K.box(P(), a, b, 3.05, 4.05, L === 2 ? 0 : -0.1, 0.1, ['back'], 1, 0.8); if (L < 2) { board(a, b, 3.05, 4.05, 0.1, [0.2, 0.19, 0.17]); sign(name, (a + b) / 2, 3.32, 0.103, 0.5, [0.62, 0.57, 0.45], font, 0.03, 0.2, 'roofkit', [0.02, 0.02, 0.02], b - a - 1); onGlass(line, i === 1 ? 13.4 : i ? 19.5 : a + 1.2, 2.4, 2.4); if (i < 2) awning(a + 0.1, b - 0.1, 3.06, 1.15, [0.5, 0.47, 0.4], [0.5, 0.47, 0.4]); } x = b; }
  stone(STONE, 0.62); K.wall(SM(), x, len, -0.8, 4.1);
}
