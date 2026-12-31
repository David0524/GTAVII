/**
 * Three houses after building research's block pages (all grade B): 501 Fifth Avenue at E 42nd St (block 1276, lot 69), the Hotel Warrington at 161 Madison Avenue
 * (block 862) and 232 Madison Avenue at E 37th St (block 867, lot 15). Outlines and heights: the map's survey pieces. Colors come from later pictures and are taken
 * down for 1974. Assumed: the shops and what they sell, how many windows the plain floors have.
 */
import { paint } from '../fifth/fifth277';
import { described, type House } from './described';
import { FAR, K, L, M, doors, facet, flat, windows } from './parts';

type V3 = [number, number, number];
const STONE: V3 = [0.43, 0.4, 0.34], GRANITE: V3 = [0.03, 0.03, 0.033], WHITE: V3 = [0.5, 0.47, 0.4], RED: V3 = [0.27, 0.115, 0.075], IRON: V3 = [0.03, 0.03, 0.032], CREAM: V3 = [0.4, 0.345, 0.25], BROWN: V3 = [0.17, 0.115, 0.08];
const block = (c: V3, a: number, b: number, y0: number, y1: number, d0: number, d1: number, g = 1) => { paint(c, g); K.box(M(), a, b, y0, y1, d0, d1, ['back'], 1.06 * g, 0.62 * g); };

/** 501: black granite of the 1960s round the shops, Corinthian half-columns between the arches, small gables over the windows above them */
function over501(l: number, lo: number, _hi: number, side: number) {
  if (lo > 0 || (side !== 0 && side !== 3)) return; const n = Math.max(1, Math.round(l / 6.4)), w = l / n; if (FAR) { flat(GRANITE, 0, l, 3.9, 4.8, 0.03); return; }
  for (let i = 0; i <= n; i++) flat(GRANITE, Math.max(0, i * w - 0.45), Math.min(l, i * w + 0.45), -0.6, 4.8, 0.016); flat(GRANITE, 0, l, 4.38, 4.8, 0.025); if (L === 2) return;
  for (let i = 0; i <= n; i++) for (const e of i === 0 ? [1] : i === n ? [-1] : [-1, 1]) { const s = i * w + e * 0.36, r = 0.27; paint(STONE, 1.04); K.cyl(M(), s, 0.2, 5.4, 13.6, r, r * 0.86, 8, [false, false]); block(STONE, s - 0.36, s + 0.36, 4.85, 5.4, 0.2, 0.5, 1.02); block(STONE, s - 0.31, s + 0.31, 13.6, 14.05, 0.2, 0.5, 0.86); block(STONE, s - 0.38, s + 0.38, 14.05, 14.7, 0.2, 0.58, 1.05); }
  for (let i = 0; i < Math.round(l / 0.5); i++) { const s = ((i + 0.5) * l) / Math.round(l / 0.5); block(STONE, s - 0.08, s + 0.08, 15.45, 16.1, 0.5, 0.66, 0.95); } block(STONE, 0, l, 16.1, 16.3, 0.42, 0.74, 1.05); // (the stone rail on the ledge)
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, q = w * 0.3; paint(STONE, 1.1); facet(M(), [[c - q, 19, 0.16], [c + q, 19, 0.16], [c, 19.85, 0.16]]); paint(STONE, 0.6); K.box(M(), c - q - 0.1, c + q + 0.1, 18.86, 19, 0, 0.22, ['back'], 1, 0.6); }
}
/** 161: white stones up both edges and over every window, bay windows and a long iron balcony at the fourth floor, small ones higher up */
function over161(l: number, lo: number, hi: number, side: number) {
  if (side !== 3 || lo > 0) return; const F = 3.55, y3 = 8.6, w = l / 4; if (FAR) { flat(WHITE, 0, 0.7, y3, hi - 1, 0.03); flat(WHITE, l - 0.7, l, y3, hi - 1, 0.03); return; }
  for (let y = y3, i = 0; y < hi - 2; y += 0.62, i++) for (const e of [0, 1]) { const q = i % 2 ? 0.95 : 0.55; flat(WHITE, e ? l - q : 0, e ? l : q, y, y + 0.62, 0.028, i % 2 ? 1 : 0.94); }
  for (let i = 0; i < 4; i++) { const c = (i + 0.5) * w; // the third floor's metal bays: a flat face and two cheeks that slope back
    block(IRON, c - 0.95, c + 0.95, y3 + 0.1, y3 + 3, 0, 0.62, 1.7); windows(c - 0.9, c + 0.9, y3 - 0.45, y3 + 2.9, 1, 2, 0.8, 0.72, 0.635); }
  if (L < 2) for (let i = 0; i <= 4; i++) { const c = Math.min(l - 0.25, Math.max(0.25, i * w)); block(WHITE, c - 0.24, c + 0.24, y3 + 1.5, y3 + 3.1, 0, 0.55, 0.9); block(WHITE, c - 0.24, c + 0.24, y3 + 2.4, y3 + 3.1, 0.55, 0.95, 0.95); }
  block(WHITE, 0, l, y3 + 3.1, y3 + 3.4, 0, 1.15, 1.05); rail(0.05, l - 0.05, y3 + 3.4, 1.1);
  for (let r = 1; y3 + (r + 1) * F < hi - 3; r++) { const y = y3 + r * F; for (let i = 0; i < 4; i++) { const c = (i + 0.5) * w; paint(WHITE, 1); facet(M(), [[c - 0.72, y + 3, 0.035], [c + 0.72, y + 3, 0.035], [c + 0.92, y + 3.5, 0.035], [c - 0.92, y + 3.5, 0.035]]); if (L < 2 && i < 3 && r > 1) { const s = (i + 1) * w, h = r % 2 ? 0.95 : 0.55; paint(WHITE, 0.92); facet(M(), Array.from({ length: 10 }, (_, j): V3 => { const t = (j / 10) * 6.2832; return [s + Math.cos(t) * 0.24, y + 1.9 + Math.sin(t) * h, 0.03]; })); } } if (r === 4) balcony(w, 3 * w, y + 0.6); if (r === 6) for (let i = 0; i < 4; i++) balcony(i * w + 0.45, (i + 1) * w - 0.45, y + 0.6); }
}
function rail(a: number, b: number, y: number, d: number) { paint(IRON, 1); K.box(M(), a, b, y + 0.92, y + 0.98, d - 0.05, d, ['back']); K.box(M(), a, b, y + 0.1, y + 0.14, d - 0.05, d, ['back']); const n = L === 2 ? 0 : Math.round((b - a) / 0.2); for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; K.wall(M(), s - 0.013, s + 0.013, y, y + 0.95, d - 0.02); } for (const s of [a, b]) K.box(M(), s - 0.03, s + 0.03, y, y + 1, 0, d, ['back']); }
function balcony(a: number, b: number, y: number) { block(IRON, a, b, y - 0.1, y, 0, 0.75, 2); rail(a, b, y, 0.75); }
/** 232: darker brick between the windows, so the piers run up as pale stripes and end in stepped points; buttresses that break through the ledge over the shops */
function over232(l: number, lo: number, hi: number, side: number, y0: number, G: number) {
  if (lo > 0 || side === 0 || l < 5) return; const n = Math.max(1, Math.round(l / 2.54)), w = l / n, top = y0 + 8 * G; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, q = w * 0.3; for (let r = 0; r < 8; r++) { if (FAR && r % 2) continue; flat(BROWN, c - q, c + q, y0 + r * G - (r ? 0.62 : 0), y0 + r * G + 0.82, 0.018); } }
  if (FAR) return; for (let i = 0; i <= n; i++) { const s = Math.min(l - 0.2, Math.max(0.2, i * w)), big = i % 2 === 0; block(CREAM, s - 0.2, s + 0.2, y0, top + (big ? 1.6 : 0.5), 0, 0.2, 1.05); if (L < 2) { paint(STONE, 1.12); const t = top + (big ? 1.6 : 0.5); facet(M(), [[s - 0.2, t, 0.2], [s + 0.2, t, 0.2], [s, t + 0.9, 0.05]]); K.poly(M(), [[s + 0.2, t, 0.2], [s + 0.2, t, 0], [s, t + 0.9, 0.05]], [0.95, 0.2, 0.2]); K.poly(M(), [[s - 0.2, t, 0], [s - 0.2, t, 0.2], [s, t + 0.9, 0.05]], [-0.95, 0.2, 0.2]); } }
  const m = Math.max(1, Math.round(l / 4.9)); if (L < 2) for (let i = 0; i <= m; i++) { const s = Math.min(l - 0.34, Math.max(0.34, (i * l) / m)); block(STONE, s - 0.34, s + 0.34, 4, y0 + 1.6, 0, 0.62, 1.02); block(BROWN, s - 0.2, s + 0.2, 3.4, 4, 0, 0.5, 0.9); paint(STONE, 1.1); facet(M(), [[s - 0.34, y0 + 1.6, 0.62], [s + 0.34, y0 + 1.6, 0.62], [s, y0 + 2.5, 0.22]]); for (const e of [-1, 1]) facet(M(), [[s + e * 0.34, y0 + 1.6, 0.62], [s + e * 0.34, y0 + 1.6, 0], [s, y0 + 2.5, 0.22]]); }
  if (side === 1) { const c = l * 0.75; doors(c - 1.3, c + 1.3, 3, 3.3, 0.05); if (L < 2) for (const e of [-0.62, 0.62]) { paint(STONE, 1.1); K.box(M(), c + e - 0.32, c + e + 0.32, 3.62, 4.3, 0.02, 0.16, ['back']); facet(M(), [[c + e - 0.32, 3.62, 0.16], [c + e, 3.2, 0.16], [c + e + 0.32, 3.62, 0.16]]); } }
  if (L < 2 && hi > top) for (let r = 8; y0 + (r + 1) * G < hi - 1; r++) for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; flat(STONE, c - w * 0.3, c + w * 0.3, y0 + (r + 1) * G - 0.62, y0 + (r + 1) * G - 0.42, 0.03); }
}
const HOUSES: House[] = [
  { id: 'fifth501', name: '501 Fifth Avenue', address: '501 Fifth Avenue', gameId: 3193, seat: [[-8.05, -1533.7], [-8.05, -1511.7]], street: { w: -8.05, n: -1533.7 }, ring: [-8.2, -1533.85, 21.4, -1533.82, 21.42, -1511.55, -8.15, -1511.55],
    boxes: [[-8.05, 21.27, -1533.7, -1511.7, 85.3]], wall: [0.38, 0.335, 0.265], stone: STONE, base: [['shop', 4.8], ['arch', 10.2, 2], ['ledge', 0.9, 0.85], ['wide', 4.6], ['ledge', 0.4, 0.35]], body: { kind: 'pair', bay: 3.5, floor: 3.75 }, head: [['ledge', 0.5, 0.5], ['slim', 11.4, 3], ['ledge', 1.1, 1.7]], bay: 6.4, over: over501 },
  { id: 'madison161', name: 'Hotel Warrington', address: '161 Madison Avenue', gameId: 1826, seat: [[147.35, -798.8], [147.35, -783.95]], street: { w: 147.35 }, ring: [147.2, -798.9, 172.85, -798.98, 172.9, -795.58, 174.58, -795.58, 174.7, -787.72, 173.08, -787.72, 173.08, -783.83, 147.2, -783.83],
    boxes: [[147.35, 172.8, -798.8, -783.95, 44.2], [172.8, 174.5, -795.5, -787.8, 44.2]], wall: RED, stone: WHITE, base: [['shop', 4.7], ['row', 3.9], ['ledge', 0.3, 0.2]], body: { kind: 'single', bay: 3.7, floor: 3.55 }, bay: 4.9, over: over161 },
  { id: 'madison232', name: '232 Madison Avenue', address: '232 Madison Avenue', gameId: 2591, seat: [[75.35, -1159.6], [121.05, -1159.6]], street: { s: -1159.6, e: 121.05 }, ring: [75.15, -1189.68, 90.8, -1189.66, 90.86, -1167.5, 121.2, -1167.55, 121.2, -1159.45, 75.22, -1159.45],
    boxes: [[75.35, 121.05, -1167.4, -1159.6, 56.5], [75.3, 90.7, -1189.5, -1167.4, 56.5]], wall: CREAM, stone: STONE, base: [['arch', 7.4, 2], ['ledge', 0.5, 0.5]], body: { kind: 'single', bay: 2.54 }, bay: 4.9, over: over232 },
];
export const CORNERS = Object.fromEntries(HOUSES.map((h) => [h.id, described(h)]));
export const CORNER_PIECES = HOUSES.map((h) => h.gameId);
