/**
 * Grand Central Terminal (building 3960), 1913, grimy in 1974. The 42nd Street front: three great arched windows between pairs of fluted columns, the
 * clock with Mercury over the middle one. Heights from the laser survey (docs/exteriors/GRAND_CENTRAL_SHAPE.md), given here over the sidewalk at
 * the 42nd St doors. Everything inside the footprint box is ours, roof included; the raised roadway round it is not drawn yet.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { clock } from '../mass';
import { letters } from '../props';
import { begin, paint, rnd, storey, band, type Group } from '../herald/mercys';
import { ashlar, body, type Clear } from './carve';
import { roof, walls } from './shadows';
import { glow, say, shopSign, INK, RED_LETTER, type Lod, type P2, type V3 } from './theater';

const M: MatKey = 'limestone_smooth', FOOT = -1.6;
/** the 42nd St front from its middle: arches, narrow window bays, pairs of columns, half the width that breaks forward */
const CLOCK = 33.8, ARCHES = [-24, 0, 24], SLIM = [-36.9, -12, 12, 36.9], PAIRS = [-31.9, -16.35, -7.65, 7.65, 16.35, 31.9], WIDE = 34.4;
/** street storey (under the roadway's deck one day), window storey, entablature, attic (set back), ridge */
const Y = { deck: 6.7, sill: 8.2, arch: 24.6, ent: 26.2, cornice: 32, attic: 39.8, ridge: 44 };
const X0 = 244.3, X1 = 330.1, W0 = 241.2, W1 = 332.5, ZS = -1581.6, ZJ = -1601.75, ZN = -1668.7;
const RING: [P2, P2][] = [[[X0, ZS], [X1, ZS]], [[X1, ZS], [X1, ZJ]], [[X1, ZJ], [W1, ZJ]], [[W1, ZJ], [W1, ZN]], [[W1, ZN], [W0, ZN]], [[W0, ZN], [W0, ZJ]], [[W0, ZJ], [X0, ZJ]], [[X0, ZJ], [X0, ZS]]];
/** the shops under the front, west and east of the doors: plain trades, painted glass signs of one kind (the railroad's rules) */
const TRADES: [string, string][] = [['NEWS', 'PAPERS  MAGAZINES'], ['FLOWERS', 'FRESH DAILY'], ['SHOE REPAIR', 'WHILE U WAIT'], ['CIGARS', 'PIPES  LIGHTERS'], ['BARBER', '6 CHAIRS'], ['LUGGAGE', 'REPAIRS'], ['BAKERY', 'COFFEE  ROLLS'], ['DRUGS', 'PRESCRIPTIONS'], ['TIES', 'SHIRTS  HATS'], ['BOOKS', 'MAPS  GUIDES'], ['TICKETS', 'THEATER  SPORTS'], ['CAMERAS', 'FILM']];
const BRONZE: V3 = [0.075, 0.06, 0.04], CARVED: V3 = [0.36, 0.34, 0.3];
export const runs = (k: Kit, a: number, b: number, y1: number, drop: number, power: number, d: number) => { k.rgb = [power * (0.7 + rnd() * 0.5), b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), (y1 - y) / drop]; k.wall('streak', a, b, y1 - drop, y1, d); k.rgb = null; k.uvMap = null; };
/** a fluted column standing before the wall: base, shaft, a leafy capital */
export function column(k: Kit, s: number, d: number, y0: number, y1: number, r: number, lod: Lod) {
  paint(null, 0.95); if (lod === 2) { k.box(M, s - r, s + r, y0, y1, 0, d + r, ['back', 'top', 'bottom'], 0.95, 0.8); return; }
  const n = lod ? 14 : 24, H = y1 - y0; k.box(M, s - r * 1.45, s + r * 1.45, y0, y0 + 0.5, d - r * 1.45, d + r * 1.45, ['bottom', 'back'], 0.9, 0.7);
  k.lathe(M, [s, y0 + 0.5, d], [0, 1, 0], [[r * 1.35, 0], [r * 1.35, 0.25], [r * 1.08, 0.5], [r, 0.7], [r * 0.99, H * 0.35], [r * 0.86, H - 3.1], [r * 0.95, H - 3.0], [r * 0.88, H - 2.9], [r * 1.0, H - 2.1], [r * 1.4, H - 1.15]], n, [false, false]);
  k.box(M, s - r * 1.5, s + r * 1.5, y1 - 0.65, y1, d - r * 1.5, d + r * 1.5, ['top'], 0.95, 0.6);
  for (let i = 0; i < n; i++) { const a = ((i + (lod ? 0.5 : 0)) / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); if (q < -0.25) continue; paint(null, 0.5); const w = r * (lod ? 0.075 : 0.055), h0 = y0 + 1.5, h1 = y1 - 3.3, R0 = r * 1.004, R1 = r * 0.884; // the flutes: dark lines up the shaft
    k.poly(M, [[s + c * R0 + q * w, h0, d + q * R0 - c * w], [s + c * R0 - q * w, h0, d + q * R0 + c * w], [s + c * R1 - q * w * 0.85, h1, d + q * R1 + c * w * 0.85], [s + c * R1 + q * w * 0.85, h1, d + q * R1 - c * w * 0.85]].reverse() as V3[], [c, 0, q]); }
  for (let e = 0; e < 2; e++) for (let i = 0; i < 8; i++) { const a = ((i + e * 0.5) / 8) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); if (q < -0.45) continue; const y = y1 - 2.85 + e * 0.8, R0 = r * (0.92 + e * 0.1), R1 = r * (1.22 + e * 0.2), w = r * 0.26; paint(null, 1); // two rings of leaves, curling out
    k.poly(M, [[s + c * R0 - q * w, y, d + q * R0 + c * w], [s + c * R0 + q * w, y, d + q * R0 - c * w], [s + c * R1 + q * w * 0.6, y + 0.72, d + q * R1 - c * w * 0.6], [s + c * R1 - q * w * 0.6, y + 0.72, d + q * R1 + c * w * 0.6]] as V3[], [c * 0.9, -0.43, q * 0.9]); }
}
/** the iron and wired-glass canopy over the doors: a shallow box hung on rods, its glass lit from inside at night; low enough to pass under the roadway's deck */
function canopy(k: Kit, c: number, lod: Lod, t: FacadeTools) {
  const w = 12.7, out = 3.3, y0 = 3.75, y1 = 4.25; paint(BRONZE, 1); k.box('roofkit', c - w, c + w, y0, y1, 0, out, ['back', 'bottom'], 1, 0.8);
  if (lod === 2) { k.poly('roofkit', [[c - w, y0, 0], [c + w, y0, 0], [c + w, y0, out], [c - w, y0, out]], [0, -1, 0]); return; }
  const n = 11, q = (2 * w) / n, bar = 0.09; // the underside: iron ribs, a pane of dusty glass between each two
  for (let j = 0; j < n; j++) { const a = c - w + j * q, b = a + q; paint(rnd() < 0.12 ? [0.16, 0.12, 0.07] : [0.8, 0.62, 0.38], 0.8 + rnd() * 0.3); k.poly('globe', [[a + bar, y0, 0.12], [b - bar, y0, 0.12], [b - bar, y0, out - 0.14], [a + bar, y0, out - 0.14]], [0, -1, 0]); }
  paint(BRONZE, 0.7); for (let j = 0; j <= n; j++) { const a = c - w + j * q; k.poly('roofkit', [[Math.max(c - w, a - bar), y0, 0.12], [Math.min(c + w, a + bar), y0, 0.12], [Math.min(c + w, a + bar), y0, out - 0.14], [Math.max(c - w, a - bar), y0, out - 0.14]], [0, -1, 0]); }
  for (const [z0, z1] of [[0, 0.12], [out - 0.14, out]]) k.poly('roofkit', [[c - w, y0, z0], [c + w, y0, z0], [c + w, y0, z1], [c - w, y0, z1]], [0, -1, 0]);
  paint(BRONZE, 1); for (let j = 1; j < n; j += 2) { const a = c - w + (j + 0.5) * q; k.bar('roofkit', [a, y1, out - 0.3], [a, 6.3, 0.02], 0.06); }
  paint([0.5, 0.42, 0.26], 1); const f = k.f; k.f = { ...f, ox: f.ox + f.nx * (out + 0.01), oz: f.oz + f.nz * (out + 0.01) }; for (const e of [-7.4, 0, 7.4]) letters(k, 'roofkit', e ? 'TO ALL TRAINS' : 'GRAND CENTRAL', c + e, y0 + 0.13, 0, 0.26, 0.01, 2, 0.24); k.f = f;
  glow(k, [c, y0, out / 2], [w, 0, 0], [0, 0, out / 2], [0, -1, 0], [1, 0.8, 0.5], 1.2);
  k.rgb = [1.3, w, 0.05]; k.uvMap = (s, _y, d) => [Math.abs(s - c), 0.4 + (d * 3) / 13]; t.pavePool(k, c - w - 3.1, c + w + 3.1, 0.02, 13); /* the canopy's lamps, warm, out to the curb */ k.rgb = null; k.uvMap = null; paint(null, 1);
}
/** narrative's paper on the front (content/times_square.json, grandCentral): the railroad's board, the chalk answer on it, petition bills, a card in a door */
function papers(k: Kit, piers: number[], leaf: number, lod: Lod) {
  const R: MatKey = 'roofkit', b0 = 0.6, b1 = 8.3, y0 = 6.95, y1 = 9.25, m = (b0 + b1) / 2, D = 0.42; paint([0.62, 0.6, 0.55], 1); k.box(R, b0, b1, y0, y1, 0, D, ['back'], 1, 0.9);
  const line = (t: string, s: number, y: number, h: number, d: number, col: V3, pen = 0.16, q = 1) => { paint(col, 1); say(k, R, t, s, y, d, h, h * pen, q * 0.74); };
  if (lod < 2) { line('AIR RIGHTS AVAILABLE', m, y1 - 0.9, 0.62, D + 0.012, [0.04, 0.1, 0.3], 0.2); line('55 STORIES OF OPPORTUNITY', m, y1 - 1.36, 0.27, D + 0.012, INK); line('PENN CONTINENTAL · AIR NOT INCLUDED', m, y1 - 1.7, 0.17, D + 0.012, RED_LETTER); line('IT HAS A ROOF ALREADY', m - 0.3, y0 + 0.13, 0.3, D + 0.014, [0.2, 0.2, 0.21], 0.09); }
  if (lod === 2) { paint([0.25, 0.28, 0.38], 1); k.wall(R, m - 3.1, m + 3.1, y1 - 0.9, y1 - 0.3, D + 0.012); return; }
  for (const j of [2, 3, 4, 5, 6, 7]) { const s = piers[j] + (rnd() - 0.5) * 0.04, y = 1.5 + rnd() * 0.12, d = 0.126; paint([0.6, 0.55, 0.4], 0.85 + rnd() * 0.15); k.wall(R, s - 0.15, s + 0.15, y, y + 0.44, d); if (lod) { paint(INK, 1); k.wall(R, s - 0.11, s + 0.11, y + 0.24, y + 0.38, d + 0.003); continue; }
    line('SAVE THE', s, y + 0.34, 0.052, d + 0.003, RED_LETTER, 0.18); line('STATION', s, y + 0.265, 0.056, d + 0.003, RED_LETTER, 0.18); line('WE ALREADY', s, y + 0.19, 0.03, d + 0.003, INK); line('LOST ONE', s, y + 0.145, 0.03, d + 0.003, INK); line('SIGN INSIDE,', s, y + 0.085, 0.02, d + 0.003, INK); line('UNDER THE CLOCK', s, y + 0.05, 0.02, d + 0.003, INK, 0.16, 0.95); }
  if (!lod) { const s = leaf - 0.42, y = 1.45, d = -0.335; paint([0.68, 0.62, 0.46], 1); k.wall(R, s - 0.2, s + 0.2, y, y + 0.24, d); line('MEET ME', s, y + 0.17, 0.036, d + 0.003, INK); line('UNDER THE CLOCK', s, y + 0.115, 0.032, d + 0.003, INK); line('BE SPECIFIC.', s, y + 0.065, 0.02, d + 0.003, INK); line('THERE ARE MANY', s, y + 0.03, 0.02, d + 0.003, INK); }
  paint(null, 1);
}
/** the clock group, 15 m wide and 17 m tall: Mercury with his staff and cloak, an eagle at his back, Hercules and Minerva seated against the clock */
function sculpture(k: Kit, c: number, y0: number, lod: Lod) {
  const f = k.f, D = 0.4, R: MatKey = 'roofkit', PALE: V3 = [0.46, 0.44, 0.395], n = lod === 2 ? 5 : lod ? 8 : 14, sub = lod === 2 ? 1 : lod ? 2 : 4; k.f = { ...f, ox: f.ox + f.nx * D, oz: f.oz + f.nz * D }; paint(CARVED, 1);
  k.box(R, c - 9, c + 9, y0, y0 + 0.35, -3, 1.0, ['bottom'], 1, 0.6); k.box(R, c - 8.3, c + 8.3, y0 + 0.35, y0 + 2.4, -2.6, 0.7, ['bottom'], 1, 0.75); k.box(R, c - 8.8, c + 8.8, y0 + 2.3, y0 + 2.62, -2.7, 0.95, [], 1, 0.5);
  if (lod < 2) { paint([0.1, 0.092, 0.08], 1); letters(k, R, 'GRAND CENTRAL', c, y0 + 1.42, 0.71, 0.72, 0.01, 2, 0.3); letters(k, R, 'TERMINAL', c, y0 + 0.5, 0.71, 0.72, 0.01, 2, 0.3); paint(CARVED, 1); }
  for (const sd of [-1, 1]) { const N = lod === 2 ? 2 : 6, P = (u: number, up: number, d: number): V3 => { const x = 2.9 + (9.1 - 2.9) * u; return [c + sd * x, y0 + 2.6 + 2.7 * (1 - (x / 9.1) ** 2) + up, d]; }; for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, q = (a: V3[], n: V3) => k.poly(R, sd > 0 ? a : [...a].reverse(), n); paint(CARVED, 0.95); q([P(u, -0.6, -0.5), P(v, -0.6, -0.5), P(v, 0, -0.5), P(u, 0, -0.5)], [0, 0, 1]); paint(CARVED, 0.8); q([P(u, 0, -0.5), P(v, 0, -0.5), P(v, 0, -1.6), P(u, 0, -1.6)], [0, 1, 0]); paint(CARVED, 0.6); const hi = (w: number): V3 => { const h = P(w, -0.6, -0.9); return [h[0], Math.max(y0 + 2.6, h[1]), h[2]]; }; q([[P(u, 0, 0)[0], y0 + 2.6, -0.9], [P(v, 0, 0)[0], y0 + 2.6, -0.9], hi(v), hi(u)], [0, 0, 1]); } } // the broken pediment they lean on k.box(R, c - 2.75, c + 2.75, y0 + 2.4, y0 + 8.0, -2.4, 0.1, ['bottom'], 1, 0.6); k.box(R, c - 3.1, c + 3.1, y0 + 7.8, y0 + 8.4, -2.6, 0.35, [], 1, 0.5);
  if (lod < 2) { k.f = { ...f, ox: f.ox + f.nx * 0.1, oz: f.oz + f.nz * 0.1 }; clock(k, c, y0 + 5.2, 2.0, lod); k.f = { ...f, ox: f.ox + f.nx * D, oz: f.oz + f.nz * D }; k.rgb = null; k.uvMap = null; }
  const B = (X: (v: number) => number, y: number, p: number[][], g = 1) => { paint(PALE, g); body(k, R, p.map((v) => [X(v[0]), y + v[1], v[2], v[3], v[4] ?? v[3]]), n, sub); };
  { const X = (v: number) => c + v, y = y0 + 8.4, m = (p: number[][], g = 1) => B(X, y, p, g); // Mercury: weight on his left leg, right arm flung out, the cloak off one shoulder
    m([[0.55, 0.1, 0.15, 0.34, 0.5], [0.5, 1.0, -0.1, 0.27], [0.5, 1.75, -0.12, 0.38], [0.42, 2.3, -0.05, 0.36], [0.3, 3.5, -0.1, 0.55], [0.2, 4.1, -0.15, 0.62]]); m([[-1.15, 0.15, 0.1, 0.28, 0.5], [-1.0, 1.0, -0.15, 0.25], [-0.9, 1.8, 0, 0.36], [-0.75, 2.4, 0.22, 0.36], [-0.45, 3.5, 0.1, 0.54], [-0.25, 4.1, -0.1, 0.6]], 0.95);
    m([[-0.02, 3.9, -0.15, 0.8, 0.62], [0.05, 4.9, -0.1, 0.68, 0.52], [0, 5.8, 0, 0.98, 0.66], [0, 6.5, -0.05, 1.05, 0.58], [0.02, 6.85, -0.1, 0.6, 0.42]]); m([[0.02, 6.8, -0.1, 0.3], [0.04, 7.2, -0.05, 0.28]]); m([[0.05, 7.35, 0, 0.36, 0.42], [0.05, 7.75, 0, 0.45, 0.5], [0.05, 8.1, -0.05, 0.4, 0.44]]);
    m([[0.05, 8.12, 0, 0.72, 0.75], [0.05, 8.2, 0, 0.7, 0.72]], 0.85); m([[0.05, 8.2, 0, 0.42], [0.05, 8.5, 0, 0.32]]); for (const q of [-1, 1]) m([[q * 0.42, 8.2, -0.05, 0.12, 0.25], [q * 0.8, 8.65, -0.12, 0.09, 0.3], [q * 1.0, 9.05, -0.18, 0.05, 0.16]]); // the winged hat
    m([[-0.85, 6.45, -0.05, 0.42], [-1.7, 6.5, 0.1, 0.33], [-2.3, 6.75, 0.25, 0.27], [-3.2, 7.35, 0.4, 0.2], [-3.6, 7.65, 0.45, 0.2, 0.14], [-3.95, 7.85, 0.5, 0.08]]); m([[0.9, 6.4, -0.05, 0.42], [1.45, 5.6, 0.05, 0.33], [1.7, 5.0, 0.2, 0.28], [1.55, 4.1, 0.55, 0.2], [1.5, 3.8, 0.6, 0.2]]);
    m([[1.35, 1.6, 0.6, 0.07], [1.5, 3.8, 0.65, 0.07], [1.72, 6.6, 0.6, 0.07]]); if (lod < 2) { for (const q of [-1, 1]) { m([[1.5, 3.9, 0.65, 0.06], [1.55 + q * 0.3, 4.6, 0.65, 0.06], [1.62 - q * 0.26, 5.4, 0.65, 0.06], [1.68 + q * 0.18, 6.1, 0.65, 0.05]]); m([[1.72, 6.6, 0.6, 0.08, 0.05], [1.72 + q * 0.45, 6.95, 0.6, 0.12, 0.05], [1.72 + q * 0.75, 7.0, 0.6, 0.06, 0.04]]); } }
    m([[-0.6, 6.5, -0.55, 0.6, 0.3], [0.4, 5.2, -0.8, 1.2, 0.3], [0.9, 3.2, -0.95, 1.25, 0.3], [1.0, 1.4, -1.0, 1.1, 0.35], [1.1, 0.2, -0.9, 1.3, 0.4]], 0.72); if (lod < 2) for (const q of [0.1, 0.65, 1.2, 1.75]) m([[q * 0.7, 5.4, -0.55, 0.13], [q + 0.05, 3.2, -0.62, 0.15], [q + 0.2, 0.4, -0.55, 0.17]], 0.85); // the cloak and its folds
    for (const q of [-1, 1]) for (let e = 0; e < (lod === 2 ? 1 : 4); e++) m([[q * 0.9, 1.0 + e * 0.4, -0.9, 0.3, 0.4], [q * (2.6 + e * 0.15), 1.5 + e * 0.6, -0.95, 0.2, 0.55], [q * (4.6 - e * 0.25), 1.0 + e * 0.85, -1.0, 0.08, 0.35]], 0.82); m([[-1.7, 0.4, -0.4, 0.5], [-1.75, 1.3, -0.2, 0.45], [-1.9, 1.75, 0.1, 0.27], [-2.05, 1.65, 0.45, 0.08]], 0.85); } // the eagle, wings half raised
  for (const sd of [-1, 1]) { const X = (v: number) => c + sd * v, y = y0 + 2.4, m = (p: number[][], g = 1) => B(X, y, p, g), man = sd < 0;
    m([[4.9, 0.9, -0.5, 1.15, 1.0], [4.75, 2.0, -0.45, 0.95, 0.75], [4.35, 3.2, -0.35, man ? 1.25 : 1.05, 0.8], [4.0, 4.0, -0.4, man ? 1.15 : 0.95, 0.6], [3.85, 4.4, -0.4, 0.55, 0.42]]); m([[3.85, 4.3, -0.4, 0.32], [3.8, 4.8, -0.3, 0.3]]); m([[3.8, 4.9, -0.25, 0.38, 0.44], [3.8, 5.35, -0.22, 0.48, 0.52], [3.82, 5.75, -0.28, 0.42, 0.46]]); // torso, neck, head
    if (man) m([[3.72, 4.75, 0.1, 0.24, 0.2], [3.7, 4.45, 0.2, 0.22, 0.18]], 0.8); else { m([[3.85, 5.8, -0.3, 0.52, 0.56], [3.95, 6.1, -0.35, 0.4, 0.5]], 0.9); m([[3.5, 6.0, -0.2, 0.08, 0.2], [3.95, 6.6, -0.35, 0.08, 0.32], [4.5, 6.2, -0.55, 0.08, 0.25]], 0.85); } // a beard; a crested helmet
    m([[5.1, 0.95, 0.1, 0.72], [6.2, 1.9, 0.45, 0.6], [6.95, 2.55, 0.6, 0.45]]); m([[7.0, 2.5, 0.6, 0.42], [7.3, 1.5, 0.5, 0.42], [7.4, 0.55, 0.55, 0.25], [7.45, 0.2, 0.7, 0.26, 0.22], [7.75, 0.12, 1.05, 0.2, 0.12]]); m([[5.2, 0.8, -0.7, 0.7], [6.6, 1.15, -0.55, 0.55], [7.6, 1.2, -0.4, 0.42]], 0.9); m([[7.6, 1.2, -0.4, 0.4], [8.3, 0.7, -0.3, 0.34], [8.9, 0.3, -0.2, 0.22], [9.0, 0.15, 0.1, 0.18, 0.12]], 0.9); // legs to the outside, near knee raised
    m([[5.15, 3.8, -0.4, man ? 0.46 : 0.38], [5.75, 3.0, -0.1, 0.34], [6.0, 2.6, 0.15, 0.28], [6.6, 2.75, 0.55, 0.2], [6.95, 2.8, 0.7, 0.17]]); m(man ? [[3.0, 3.8, -0.4, 0.45], [2.5, 4.6, -0.3, 0.34], [2.2, 5.3, -0.1, 0.27], [1.6, 5.75, 0.1, 0.2]] : [[3.1, 3.8, -0.4, 0.38], [2.55, 3.7, 0.1, 0.3], [2.6, 4.3, 0.35, 0.23], [3.3, 4.85, 0.25, 0.19]]); // one hand on the knee; his other on the clock, hers under her chin
    m([[4.7, 0.5, 0.2, 0.9, 0.5], [6.0, 1.0, 0.3, 0.95, 0.55], [7.0, 0.9, 0.35, 0.85, 0.5], [7.9, 0.2, 0.3, 0.6, 0.4]], 0.7); if (lod < 2) for (let e = 0; e < 5; e++) m([[5.3 + e * 0.42, 1.5 + e * 0.16, 0.62, 0.12], [5.5 + e * 0.45, 0.85, 0.85, 0.15], [5.4 + e * 0.5, 0.05, 0.9, 0.17]], e % 2 ? 0.95 : 0.78); // cloth over the lap, its folds
    if (man) m([[8.0, 0.2, 0.9, 0.12], [7.5, 1.6, 0.95, 0.17], [7.0, 2.9, 0.95, 0.24], [6.8, 3.4, 0.95, 0.2]], 0.8); else m([[5.8, 2.0, 0.75, 0.5, 0.12], [6.4, 2.3, 0.95, 0.55, 0.12]], 1.05); } // a club; an open book
  k.f = f; paint(null, 1);
}
function build(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  RING.forEach(([a, b], i) => {
    begin(k, lod, t, 1913 + i * 7); const { fr, L: len } = t.frameFor(a, b, oy); k.f = fr; const south = i === 0, small = len < 4, back = i === 4, c = len / 2;
    if (south) {
      // street level: rusticated piers, shops, and the row of doors in the middle (interiors' street door is the middle one)
      const half = 13; paint(null, 0.75); for (const [p, q] of [[0, c - half], [c + half, len]] as P2[]) { const e = [p + 0.6, ...Array.from({ length: 5 }, (_, j) => p + 0.6 + ((j + 1) * (q - p - 1.2)) / 6), q - 0.6]; k.resetState(); t.shopFloor(k, len, e, 5.2, M, e.slice(1).map((v, j) => ({ unit: null, door: { s: (e[j] + v) / 2, w: 0.95, h: 2.25 }, kindId: p ? [4, 23, 17, 12, 13, 21][j] : [12, 9, 16, 12, 2, 5][j] })), false, 0.21 + p * 0.01, 1, null); k.resetState(); for (let j = 0; j < 6; j++) shopSign(k, e[j] + 0.32, e[j + 1] - 0.32, 5.2, TRADES[(p ? 6 : 0) + j], 'opal', j % 3 === 1 ? RED_LETTER : INK, [0.05, 0.06, 0.045], lod); paint(null, 0.8); k.wall(M, p, e[0] - 0.27, FOOT, 5.2); k.wall(M, e[e.length - 1] + 0.27, q, FOOT, 5.2); }
      // nine bays: interiors' three pairs of bronze doors (3.0 m wide, 4.2 m apart) stand in the middle ones, open here to their leaves
      const D = lod === 2 ? 0 : -0.35, bays = [-11.33, -9.22, -7.11, -4.2, 0, 4.2, 7.11, 9.22, 11.33].map((q) => ({ m: c + q, h: Math.abs(q) < 5 ? 1.5 : 0.87, open: Math.abs(q) < 5 && lod < 2 })), n = bays.length, d0 = bays[0].m - bays[0].h - 0.2, d1 = bays[n - 1].m + bays[n - 1].h + 0.2;
      const piers: P2[] = [[d0, bays[0].m - bays[0].h], ...bays.slice(1).map((b, j): P2 => [bays[j].m + bays[j].h, b.m - b.h]), [bays[n - 1].m + bays[n - 1].h, d1]]; paint(null, 0.8); for (const [p, q] of piers) k.box(M, p, q, FOOT, 5.2, D, 0.12, ['back', 'bottom'], 0.95, 0.7);
      for (const [p, q] of [[c - half, d0 + 0.05], [d1 - 0.05, c + half]] as P2[]) k.wall(M, p, q, FOOT, 5.2); 
      for (const { m, h, open } of bays) { const p = m - h - 0.02, q = m + h + 0.02, dw = h * 2; if (open) { paint(null, 0.7); k.wall(M, p, q, 3.6, 5.2, D + 0.01); k.poly(M, [[p, 3.6, D + 0.01], [p, 3.6, -0.75], [q, 3.6, -0.75], [q, 3.6, D + 0.01]], [0, -1, 0]); k.wall(M, p, q, FOOT, 0.02, D + 0.01); continue; } k.rgb = t.glassRGB(true, rnd(), dw / 2, 99, 3.2); k.uvMap = (s, y) => [s - m, y]; k.wall('glass', p, q, 0, 3.6, D); k.rgb = null; k.uvMap = null; paint(null, 0.7); k.wall(M, p, q, 3.55, 5.2, D + 0.01); k.wall(M, p, q, FOOT, 0.06, D + 0.01);
        if (lod < 2) { paint(BRONZE, 1); for (const [x0, x1, y0, y1] of [[p, p + 0.12, 0, 3.55], [q - 0.12, q, 0, 3.55], [m - 0.06, m + 0.06, 0, 2.4], [p, q, 2.35, 2.55], [p, q, 0, 0.35], [p, q, 3.4, 3.58]]) k.box('roofkit', x0, x1, y0, y1, D, D + 0.08, ['back']); } }
      if (lod < 2) { paint(null, 0.4); k.poly(M, [[d0, 5.2, 0], [d0, 5.2, D], [d1, 5.2, D], [d1, 5.2, 0]], [0, -1, 0]); }
      canopy(k, c, lod, t); papers(k, piers.map(([p, q]) => (p + q) / 2), bays[1].m, lod);
      paint(null, 0.85); band(M, len, 5.2, Y.deck, 0.35);
      // the window storey: three arches, the end pavilions
      // (after photographs, docs/refs/exteriors.md: three great arches 24 m apart; between them a pair of columns, a narrow bay with a tall window under
      // a wreathed round one, and another pair; the name stands on the tablet under the clock)
      const A = ARCHES.map((q): Group => ({ c: c + q, w: 10.4, n: 5, y0: Y.sill, y1: Y.arch, arch: true })), slim = SLIM.map((q): Group => ({ c: c + q, w: 3.0, n: 3, y0: Y.sill + 0.5, y1: 16.6 }));
      paint(null, 0.92); storey(M, len, Y.deck, Y.ent, [...A, ...slim].sort((a, b) => a.c - b.c), 1.3, { lit: 0.5, blinds: 0, mull: 'sash', sill: M });
      { const cl: Clear[] = [...A.map((g) => ({ s0: g.c - 6.1, s1: g.c + 6.1, y0: Y.sill, y1: Y.arch + 0.9, arch: true })), ...slim.map((g) => ({ s0: g.c - 1.9, s1: g.c + 1.9, y0: g.y0 - 0.4, y1: 22.6 }))]; ashlar(k, M, 0.05, len - 0.05, Y.deck + 0.1, Y.ent, cl, 0, lod, 1.08, 2.3);
        if (lod < 2) for (let q = 0.6; q < len - 2; q += 1.3 + rnd() * 2.2) { const w = 0.8 + rnd() * 1.8; if (![...A, ...slim].some((g) => Math.abs(q + w / 2 - g.c) < g.w / 2 + 1.2)) runs(k, q, Math.min(len - 0.1, q + w), Y.ent, 3 + rnd() * 8, 0.95, 0.012); } }
      for (const g of slim) { const N = lod === 2 ? 8 : lod ? 12 : 22, y = 20.2, ring = (r: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - (2 * j) / N); return [g.c + r * 0.82 * Math.cos(h), y + r * Math.sin(h), d] as V3; }); paint([0.05, 0.05, 0.055], 1); k.poly('roofkit', ring(1.45, 0.03).slice(0, -1).reverse(), [0, 0, 1]); if (lod === 2) continue;
        paint(null, 1); k.strip(M, ring(1.4, 0.3), ring(1.85, 0.3)); k.strip(M, ring(1.85, 0), ring(1.85, 0.3), true); k.strip(M, ring(1.4, 0.03), ring(1.4, 0.3)); paint(BRONZE, 1); for (const q of [-0.4, 0.4]) { k.box('roofkit', g.c + q - 0.05, g.c + q + 0.05, y - 1.25, y + 1.25, 0.03, 0.1, ['back']); k.box('roofkit', g.c - 1.05, g.c + 1.05, y + q * 1.2 - 0.05, y + q * 1.2 + 0.05, 0.03, 0.1, ['back']); }
        for (let j = 0; j < (lod ? 10 : 16); j++) { const h = (j / (lod ? 10 : 16)) * 2 * Math.PI + 0.2, x = Math.cos(h), z = Math.sin(h); paint(null, 0.8 + rnd() * 0.25); body(k, M, [[g.c + x * 1.72, y + z * 2.1, 0.2, 0.22, 0.2], [g.c + x * 1.72 - z * 0.45, y + z * 2.1 + x * 0.5, 0.32, 0.3, 0.24], [g.c + x * 1.72 - z * 0.85, y + z * 2.1 + x * 0.95, 0.2, 0.14, 0.14]], 5, 1); } // the wreath
        paint(null, 0.95); k.box(M, g.c - 1.95, g.c + 1.95, 16.8, 17.3, 0, 0.45, ['back'], 1, 0.5); for (const e of [-1, 1]) k.box(M, g.c + e * 1.75 - 0.2, g.c + e * 1.75 + 0.2, Y.sill, 16.8, 0, 0.18, ['back']); runs(k, g.c - 1.7, g.c + 1.7, Y.sill + 0.45, 1.3, 0.95, 0.02); }
      // sixty years of soot on the great panes: dark by day, a dull glow of the station's lamps by night
      for (const g of A) { const r = 5.2, ys = Y.arch - r, N = lod === 2 ? 6 : lod ? 14 : 28, z = lod === 2 ? 0.02 : -1.28, lo: V3 = [0.2, 0.145, 0.08], hi: V3 = [0.09, 0.075, 0.055]; paint(lo, 1); k.wall('globe', g.c - r, g.c + r, Y.sill, ys, z, [1, 1, 0.6, 0.6]); paint(hi, 1); k.poly('globe', Array.from({ length: N + 1 }, (_, j) => { const h = (Math.PI * j) / N; return [g.c + r * Math.cos(h), ys + r * Math.sin(h), z] as V3; }), [0, 0, 1]); }
      if (lod < 2) for (const g of A) { paint(BRONZE, 1); for (let y = Y.sill + 2.2; y < Y.arch - 5.4; y += 2.2) k.box('roofkit', g.c - 5.2, g.c + 5.2, y, y + 0.2, -1.29, -0.92, ['back', 'left', 'right']); for (const q of [-3.12, -1.04, 1.04, 3.12]) k.box('roofkit', g.c + q - 0.11, g.c + q + 0.11, Y.sill, Y.arch - 5.2 + Math.sqrt(5.2 ** 2 - q * q), -1.29, -0.8, ['back', 'top', 'bottom']); // the iron grid, a carved ring and keystone round the arch
        const r = 5.2, ys = Y.arch - r, N = lod ? 14 : 28, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [g.c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; }); paint(null, 1); k.strip(M, ring(r, 0.18), ring(r + 0.7, 0.18)); k.strip(M, ring(r + 0.7, 0), ring(r + 0.7, 0.18), true); k.strip(M, ring(r, 0), ring(r, 0.18)); k.box(M, g.c - 0.75, g.c + 0.75, Y.arch - 0.3, Y.ent, 0, 0.6, ['back', 'top'], 1, 0.7); }
      for (const q of PAIRS) { paint(null, 0.9); k.box(M, c + q - 2.35, c + q + 2.35, Y.deck, Y.sill, 0, 2.3, ['back', 'bottom'], 1, 0.8); for (const e of [-1.15, 1.15]) column(k, c + q + e, 1.15, Y.sill, Y.ent, 0.86, lod); if (lod < 2) runs(k, c + q - 0.3, c + q + 0.3, Y.ent, 12, 0.7, 0.01); }
      // the entablature breaks forward over the columns
      paint(null, 0.95); k.box(M, c - WIDE, c + WIDE, Y.ent, Y.ent + 1.4, 0, 2.3, ['back'], 0.95, 0.45); k.wall(M, 0, c - WIDE, Y.ent, 29.6); k.wall(M, c + WIDE, len, Y.ent, 29.6); k.box(M, c - WIDE, c + WIDE, Y.ent + 1.4, 29.6, 0, 2.05, ['back', 'bottom'], 0.95, 0.9);
      paint(null, 1); band(M, len, 29.6, Y.cornice, 2.9, { dent: 0.7 });
      paint(null, 0.85); k.box(M, c - 9.2, c + 9.2, Y.cornice, CLOCK, -2.6, 0.6, ['bottom', 'top']); sculpture(k, c, CLOCK, lod); // (its top at 50.7, as surveyed)
    } else {
      // the other sides: plain ashlar, tall windows in a giant order of flat piers
      const n = small ? 0 : Math.round(len / 6.1), cs = Array.from({ length: n }, (_, j) => ((j + 0.5) * len) / n), g = (w: number, m: number, y0: number, y1: number): Group[] => cs.map((q) => ({ c: q, w, n: m, y0, y1 })), lit = back ? 0.1 : 0.25;
      paint(null, 0.78); storey(M, len, FOOT, Y.deck, g(3.4, 2, 1.0, 4.9), 0.35, { lit, sill: M }); paint(null, 0.88); k.box(M, 0, len, Y.deck - 0.4, Y.deck, 0, 0.3, ['back'], 1, 0.4);
      paint(null, 0.95); storey(M, len, Y.deck, 18.4, g(3.0, 3, 8.6, 17.2), 0.5, { lit, sill: M }); paint(null, 0.95); storey(M, len, 18.4, Y.ent, g(3.0, 3, 19.8, 24.4), 0.4, { lit, sill: M });
      if (lod < 2 && !back) for (let j = 0; j <= n && n; j++) { const q = Math.min(len - 0.6, Math.max(0.6, (j * len) / n)); paint(null, 0.86 + rnd() * 0.14); k.box(M, q - 0.6, q + 0.6, Y.deck, Y.ent, 0, 0.35, ['back', 'bottom'], 0.95, 0.85); runs(k, q - 0.45, q + 0.45, Y.ent, 9, 0.6, 0.356); }
      paint(null, 0.95); k.wall(M, 0, len, Y.ent, 29.6); band(M, len, 29.6, Y.cornice, small ? 1 : 1.9, { dent: small ? undefined : 0.7 });
    }
    k.resetState();
  });
  // attic, then the hipped roof of dirty copper-green sheet over the wings; the flat middle is out of sight from any street
  begin(k, lod, t, 77); const I = 2.6, box = (d: number): P2[] => [[X0 + d, ZS - d], [X1 - d, ZS - d], [X1 - d, ZJ - d], [W1 - d, ZJ - d], [W1 - d, ZN + d], [W0 + d, ZN + d], [W0 + d, ZJ - d], [X0 + d, ZJ - d]], A = box(I), B = box(I + 11);
  const at = (p: P2, y: number): V3 => [p[0], oy + y, p[1]], up: V3 = [0, 1, 0]; k.grime = 0.6;
  k.worldPoly('roof', [at([W0, ZN], Y.cornice), at([W0, ZS], Y.cornice), at([W1, ZS], Y.cornice), at([W1, ZN], Y.cornice)], up); // the ledge behind the cornice (its corners by the step hang over the shoulders by 3 m)
  A.forEach((a, i) => { const b = A[(i + 1) % 8], { fr, L: len } = t.frameFor(a, b, oy); k.f = fr; paint(null, 0.9); k.wall(M, 0, len, Y.cornice, Y.attic); if (lod < 2 && !i) { const mid = len / 2; k.box(M, -0.05, len + 0.05, Y.attic - 0.5, Y.attic, 0, 0.4, ['back'], 1, 0.4); k.box(M, 0, len, Y.cornice, Y.cornice + 1.1, 0, 0.35, ['back', 'bottom'], 1, 0.7); for (const sd of [-1, 1]) { for (const [p, q] of [[17.6, 27.6], [28.8, 38.8]]) { const x0 = Math.min(mid + sd * p, mid + sd * q), x1 = Math.max(mid + sd * p, mid + sd * q); paint(null, 0.72); k.wall(M, x0, x1, 34.4, 38.4, 0.012); paint(null, 1); for (const [a0, a1, b0, b1] of [[x0, x1, 34.2, 34.4], [x0, x1, 38.4, 38.6], [x0 - 0.2, x0, 34.2, 38.6], [x1, x1 + 0.2, 34.2, 38.6]]) k.box(M, a0, a1, b0, b1, 0, 0.12, ['back']); }
        const x = mid + sd * 13.4; paint(null, 1); for (const [u, v, a, b, e] of [[0, 36.4, 1.3, 1.9, 0.5], [-1.5, 37.3, 0.7, 0.9, 0.4], [1.5, 37.3, 0.7, 0.9, 0.4], [-1.7, 35.4, 0.6, 1.0, 0.35], [1.7, 35.4, 0.6, 1.0, 0.35], [0, 38.3, 0.9, 0.5, 0.45]]) body(k, M, [[x + u, v - b * 0.6, 0.1, a * 0.7, e], [x + u, v, 0.15, a, e * 1.2], [x + u, v + b * 0.6, 0.1, a * 0.6, e]], lod ? 6 : 10, lod ? 1 : 3); } paint(null, 1); }
    else if (lod < 2 && len > 5) { k.box(M, -0.05, len + 0.05, Y.attic - 0.5, Y.attic, 0, 0.4, ['back'], 1, 0.4); const n = Math.round(len / 4.4); for (let j = 0; j < n; j++) { const q = ((j + 0.5) * len) / n; paint(BRONZE, 0.7); k.wall('roofkit', q - 0.9, q + 0.9, Y.cornice + 3.6, Y.cornice + 5.9, 0.01); } paint(null, 1); }
    const p = B[i], q = B[(i + 1) % 8], y0 = Y.attic, u: V3 = [b[0] - a[0], 0, b[1] - a[1]], v: V3 = [p[0] - a[0], Y.ridge - y0, p[1] - a[1]]; let N: V3 = [u[2] * v[1] - 0 * v[2], u[0] * v[2] - u[2] * v[0], 0 * v[0] - u[0] * v[1]]; let l = Math.hypot(...N); if (l < 1e-6) return; if (N[1] < 0) N = [-N[0], -N[1], -N[2]]; l = Math.hypot(...N); N = [N[0] / l, N[1] / l, N[2] / l];
    const quad: V3[] = [at(a, y0), at(b, y0), at(q, Y.ridge), at(p, Y.ridge)], e1 = [quad[1][0] - quad[0][0], 0, quad[1][2] - quad[0][2]], e2 = [quad[2][0] - quad[0][0], quad[2][1] - quad[0][1], quad[2][2] - quad[0][2]], cy = e1[2] * e2[0] - e1[0] * e2[2]; k.rgb = [0.13, 0.17, 0.145]; k.worldPoly('roofkit', cy > 0 ? quad : quad.reverse(), N); k.rgb = null; });
  k.rgb = [0.09, 0.09, 0.085]; const flat = [B[0], B[1], [B[1][0], B[4][1]] as P2, [B[0][0], B[4][1]] as P2]; k.worldPoly('roofkit', flat.map((p) => at(p, Y.ridge)), up); k.rgb = null; k.resetState();
}
/** what casts its shadow: walls, the columns with what they carry, the attic and roof, the clock group */
const shadow: NonNullable<BuildingSpec['proxy']> = (k, oy, t) => {
  walls(k, oy, t, RING.map(([a, b]) => ({ a, b })), FOOT, Y.cornice, 1.9); const S = 'shadow' as const, { fr, L } = t.frameFor(RING[0][0], RING[0][1], oy), c = L / 2; k.f = fr; k.box(S, c - WIDE, c + WIDE, Y.ent, 29.6, -0.5, 2.1, ['back']); k.box(S, 0, L, 31, Y.cornice, 0, 2.9, ['back']);
  for (const q of PAIRS) { k.box(S, c + q - 2.35, c + q + 2.35, Y.deck, Y.sill, 0, 2.3, ['back']); for (const e of [-1.15, 1.15]) k.box(S, c + q + e - 0.75, c + q + e + 0.75, Y.sill, Y.ent, 0.4, 1.9, ['top', 'bottom']); }
  k.box(S, c - 12.7, c + 12.7, 3.75, 4.25, 0, 3.3, ['back']); k.box(S, c - 7.4, c + 7.4, Y.cornice, CLOCK + 5.5, -1.4, 0.4, ['bottom']); k.box(S, c - 2.7, c + 2.7, Y.cornice, CLOCK + 8.4, -2, 0.5, ['bottom']); k.box(S, c - 1, c + 1, CLOCK + 8.4, CLOCK + 16.8, -0.7, 0.3, ['bottom']);
  const I = 2.6, A: P2[] = [[X0 + I, ZS - I], [X1 - I, ZS - I], [X1 - I, ZN + I], [X0 + I, ZN + I]]; A.forEach((a, i) => { const b = A[(i + 1) % 4], q = t.frameFor(a, b, oy); k.f = q.fr; k.wall(S, 0, q.L, Y.cornice - 0.5, Y.attic, 0); }); roof(k, oy, A, Y.attic); roof(k, oy, [[W0, ZS], [W1, ZS], [W1, ZN], [W0, ZN]], Y.cornice - 0.4);
};
export const TERMINAL: BuildingSpec = { id: 'grand_central', name: 'Grand Central Terminal', address: '89 East 42nd Street', gameId: 3960, bbox: [W0 - 0.2, W1 + 0.2, ZN - 0.2, ZS + 0.2], floors: [{ kind: 'single', h: Y.cornice }], cornice: { h: 0, proj: 0 }, roofH: Y.attic, reveal: 0.4, tint: { limestone_smooth: [0.74, 0.72, 0.66] }, seat: [[287.2, ZS]], ownSigns: true, faces: RING.map(([a, b]) => ({ a, b, kind: 'street' as const })), build, proxy: shadow };
export const TERMINAL_GROUPS: Record<string, string[]> = { grand_central: ['grand_central'] };
