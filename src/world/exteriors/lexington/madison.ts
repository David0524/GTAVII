/**
 * Madison Avenue from E 40th to E 44th Street and the Yale Club, each after its row in building research's EAST_MIDTOWN page (tax photographs of the 1980s,
 * read from the street up; those photographs turn everything pink, so walls are gray, tan or brown here). Outlines and heights: the map's survey pieces, cut
 * to boxes. Grade C, 292-298 and 50 Vanderbilt partly B: window counts are good to one or two; shops and their goods are guesses.
 */
import { face, paint } from '../fifth/fifth277';
import { described, type House } from './described';
import { FAR, K, L, M, facet, flat, windows } from './parts';

type V3 = [number, number, number];
const PALE: V3 = [0.4, 0.375, 0.325], CREAM: V3 = [0.45, 0.42, 0.355];
const COPPER: V3 = [0.155, 0.235, 0.185], YELLOW: V3 = [0.46, 0.385, 0.24], PINK: V3 = [0.42, 0.305, 0.215];
/** 299 Madison: the green copper bay that fills its Madison Avenue end from the second to the tenth floor, and the stripe of pale diamonds on the corner pier */
function bay299(l: number, _lo: number, _hi: number, side: number) {
  if (side === 2) { if (FAR || L === 2) return; for (const s of [0.55, 7.8, 15, 22.2, l - 0.6]) diamonds(s, 14, 48.5); return; } if (side !== 3 || l < 7) return;
  const x = 144.4, z = -1481.8, y0 = 5.4, n = 9, fh = 3.75, y1 = y0 + n * fh, out = 1.05, P: [number, number][] = [[x, z + 0.3], [x - out, z + 1.35], [x - out, z + 4.55], [x, z + 5.6]];
  for (let i = 0; i < 3; i++) { const w = face(P[i], P[i + 1]), m = i === 1 ? 2 : 1; flat(COPPER, 0, w, y0, y1); windows(0, w, y0 + 0.55, y1 + 0.55, n, m, 0.78, 0.6, 0.02, COPPER); if (FAR) continue;
    for (let r = 0; r <= n; r++) { const y = y0 + r * fh; paint(COPPER, r % n ? 1.25 : 1.4); K.wall(M(), 0, w, y - 0.12, y + 0.12, 0.05); if (L < 2 && r < n) for (let j = 0; j < m * 4; j++) { const s = ((j + 0.5) * w) / (m * 4), q = w / (m * 10); paint(COPPER, 0.62); facet(M(), [[s - q, y + 0.24, 0.03], [s + q, y + 0.24, 0.03], [s + q, y + 0.95, 0.03], [s, y + 1.3, 0.03], [s - q, y + 0.95, 0.03]]); } }
    if (L < 2) for (let j = 0; j <= m; j++) { const s = Math.min(w - 0.09, Math.max(0.09, (j * w) / m)); paint(COPPER, 1.15); K.wall(M(), s - 0.09, s + 0.09, y0, y1, 0.05); } }
  face([x, z], [x, z + l]); paint(COPPER, 1.2); K.poly(M(), [[0.3, y1, 0], [1.35, y1, out], [4.55, y1, out], [5.6, y1, 0]], [0, 1, 0]); paint(COPPER, 0.4); K.poly(M(), [[5.6, y0, 0], [4.55, y0, out], [1.35, y0, out], [0.3, y0, 0]], [0, -1, 0]); if (!FAR && L < 2) diamonds(6.75, 5.6, 50);
}
function diamonds(s: number, y0: number, y1: number) { paint(YELLOW, 0.85); const h = 1.5; for (let y = y0; y + h <= y1; y += h) facet(M(), [[s - 0.27, y + h / 2, 0.03], [s, y + 0.06, 0.03], [s + 0.27, y + h / 2, 0.03], [s, y + h - 0.06, 0.03]]); }
/** 307 Fifth: bricks in slanted stripes between the window rows, and the jagged edge along the top */
function stripes307(l: number, lo: number, hi: number, side: number, y0: number, G: number) {
  if (side !== 3 || lo > 0) return; const top = hi - 8.6; if (!FAR && L < 2) for (let y = y0 + G; y + 0.5 < top; y += G) { paint([0.36, 0.3, 0.23], 1.15); for (let s = 0.3; s < l - 0.8; s += 0.52) facet(M(), [[s, y - 0.42, 0.02], [s + 0.2, y - 0.42, 0.02], [s + 0.62, y + 0.66, 0.02], [s + 0.42, y + 0.66, 0.02]]); }
  const n = 7, w = l / n; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, h = i % 2 ? 1.1 : 1.9; paint(PINK, 1.08); facet(M(), [[c - w * 0.46, hi + 0.8, 0.02], [c + w * 0.46, hi + 0.8, 0.02], [c, hi + 0.8 + h, 0.02]]); K.poly(M(), [[c + w * 0.46, hi + 0.8, -0.1], [c - w * 0.46, hi + 0.8, -0.1], [c, hi + 0.8 + h, -0.1]], [0, 0, -1]); }
  if (!FAR && L < 2) for (const y of [8.72, 12.52]) for (let s = 0.4; s < l - 0.7; s += 0.6) { paint(PINK, 0.66); facet(M(), [[s, y, 0.24], [s + 0.3, y + 0.42, 0.24], [s + 0.6, y, 0.24], [s + 0.6, y + 0.14, 0.24], [s + 0.3, y + 0.56, 0.24], [s, y + 0.14, 0.24]]); }
}
const HOUSES: House[] = [
  { id: 'madison285', shops: [[9], [9, 'TEN TO FIVE', 'WATCHES / STILL TEN TO FIVE']], name: '285-293 Madison Avenue', address: '285 Madison Avenue', gameId: 1805, seat: [[143.6, -1441.3], [143.6, -1395.9]], street: { w: 143.6, s: -1395.9 }, ring: [143.55, -1395.75, 197, -1395.65, 197, -1416.5, 174.4, -1416.5, 174.4, -1418, 170.5, -1418, 170.5, -1418.6, 169.1, -1418.6, 169.1, -1441.4, 143.4, -1441.4],
    boxes: [[143.6, 169, -1441.3, -1395.9, 102.6], [169, 184, -1417.9, -1395.9, 86], [184, 196.9, -1416.4, -1395.9, 66]], wall: [0.125, 0.105, 0.09], stone: PALE, base: [['shop', 5.6], ['ledge', 0.35, 0.3], ['row', 11.1, 3], ['ledge', 0.5, 0.45]], body: { kind: 'close', bay: 2.15 }, bay: 5.05 },
  { id: 'madison292', shops: [[5, 'SHIRTS']], name: '292-298 Madison Avenue', address: '292 Madison Avenue', gameId: 3047, seat: [[120.3, -1426.6], [120.3, -1454.6]], street: { e: 120.3, n: -1454.5 }, ring: [91, -1426.4, 120.6, -1426.6, 120.5, -1434.7, 120.2, -1454.8, 91, -1454.5],
    boxes: [[91.3, 120.3, -1454.5, -1426.6, 66], [93.2, 118.2, -1452.5, -1428, 80], [95.5, 116, -1450, -1429.5, 92], [98.5, 113, -1447.5, -1432, 103]], wall: [0.2, 0.135, 0.09], stone: PALE, pier: CREAM, base: [['shop', 5.2], ['arch', 11.4, 3], ['ledge', 0.6, 0.6], ['row', 3.9], ['ledge', 0.35, 0.3]], body: { kind: 'pair', bay: 3.5, piers: true }, head: [['ledge', 0.8, 0.8], ['rounds', 5], ['row', 7.4, 2], ['ledge', 0.5, 0.4]], bay: 4.7 },
  { id: 'madison340', shops: [[6, 'HOLD MY CALLS', 'LUNCHEONETTE']], name: '340 Madison Avenue', address: '340 Madison Avenue', gameId: 5001, covers: [4999, 5000, 5002, 5003], seat: [[119.8, -1644], [119.8, -1704.7]], street: { e: 119.8, n: -1704.7, s: -1644 }, ring: [65.65, -1643.8, 120, -1643.95, 119.95, -1704.95, 75.7, -1704.85, 75.7, -1677.4, 68.1, -1677.4, 68.1, -1668.1, 65.6, -1668.1],
    boxes: [[65.8, 119.8, -1668, -1644, 62], [75.8, 119.8, -1704.7, -1668, 62], [65.8, 117, -1668, -1645.2, 72], [75.8, 117, -1701.8, -1668, 72], [65.8, 115, -1667, -1646.3, 78], [80.6, 115, -1698.2, -1667, 78]], wall: [0.39, 0.355, 0.3], stone: CREAM, base: [['shop', 5.4], ['wide', 8.2, 2], ['ledge', 0.5, 0.5], ['row', 3.8], ['ledge', 0.45, 0.45]], body: { kind: 'pair', bay: 4.05, floor: 3.45 }, bay: 6.1 },
  { id: 'madison284', name: '284 Madison Avenue', address: '284 Madison Avenue', gameId: 2550, seat: [[120.75, -1395.2], [120.75, -1410.5]], street: { e: 120.75, s: -1395.15 }, ring: [92.3, -1394.9, 121, -1395.1, 120.85, -1410.65, 92.3, -1410.45],
    boxes: [[92.5, 120.75, -1410.4, -1395.15, 89.6]], wall: [0.105, 0.085, 0.072], stone: PALE, base: [['arch', 5.6], ['ledge', 0.35, 0.3], ['slim', 10.5, 3], ['row', 3.6], ['ledge', 0.45, 0.45]], body: { kind: 'close', bay: 1.9 }, head: [['ledge', 0.4, 0.3], ['rounds', 5.4], ['ledge', 0.7, 0.9]], bay: 3.8 },
  { id: 'madison299', name: '299 Madison Avenue', address: '299 Madison Avenue', gameId: 1205, seat: [[144.4, -1481.8], [144.4, -1474.2]], street: { w: 144.4, s: -1474.2 }, ring: [144.25, -1474.05, 173.65, -1474.05, 173.65, -1481.85, 144.25, -1481.85],
    boxes: [[144.4, 173.6, -1481.8, -1474.2, 56.7]], wall: [0.105, 0.074, 0.054], stone: YELLOW, base: [['shop', 4.9], ['row', 7.2, 2], ['plain', 0.9], ['ledge', 0.4, 0.3]], baseOn: { w: [['shop', 4.9], ['ledge', 0.3, 0.2], ['plain', 0.5], ['plain', 34, 1], ['ledge', 0.4, 0.3]] }, body: { kind: 'single', bay: 2.7 }, head: [['ledge', 0.5, 0.45], ['row', 3.7], ['rounds', 4.6], ['ledge', 0.6, 0.6]], bay: 4.2, over: bay299 },
  { id: 'yaleclub', name: '50 Vanderbilt Avenue', address: '50 Vanderbilt Avenue', gameId: 3421, seat: [[209.55, -1723.05], [209.55, -1756.9]], street: { e: 209.55, s: -1723.05 }, ring: [181.2, -1722.95, 209.65, -1722.9, 209.75, -1757.05, 203.9, -1757.1, 203.9, -1755.1, 181.3, -1755.1],
    boxes: [[181.35, 209.55, -1755, -1723.05, 95.2], [204, 209.55, -1756.95, -1755, 95.2]], wall: [0.34, 0.265, 0.18], stone: PALE, base: [['arch', 7.2], ['ledge', 0.45, 0.4], ['slim', 11, 2], ['ledge', 0.7, 0.7]], body: { kind: 'single', bay: 3.7 }, head: [['ledge', 0.5, 0.45], ['row', 14, 4], ['ledge', 1.1, 1.9]], bay: 5.6 },
  /* 307 Fifth Avenue (building research's block 861, lot 3): Art Deco, a pinkish-tan terra cotta base of four floors, gray-brown brick in slanted stripes, terra cotta with a jagged edge at the top */
  { id: 'fifth307', name: '307 Fifth Avenue', address: '307 Fifth Avenue', gameId: 618, seat: [[-4.6, -701.5], [-4.6, -692.3]], street: { w: -4.6 }, ring: [-4.75, -692.15, 40.8, -692.15, 40.8, -696.4, 43.6, -696.4, 43.6, -701.6, -4.75, -701.6],
    boxes: [[-4.6, 40.7, -701.5, -692.3, 61.6], [40.7, 43.5, -701.5, -696.5, 61.6]], wall: [0.225, 0.185, 0.145], stone: PINK, base: [['shop', 5], ['wide', 11.4, 3], ['ledge', 0.4, 0.3]], body: { kind: 'close', bay: 1.75 }, head: [['ledge', 0.35, 0.25], ['row', 7, 2]], bay: 4.6, over: stripes307 },
];
export const MADISON = Object.fromEntries(HOUSES.map((h) => [h.id, described(h)]));
/** the map pieces these take from the grammars' lists (avenues.ts) */
export const BY_HAND = new Set(HOUSES.flatMap((h) => [h.gameId, ...(h.covers ?? [])]));
