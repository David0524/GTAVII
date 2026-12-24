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
import { say, shopSign, INK, RED_LETTER, type Lod, type P2, type V3 } from './theater';

const M: MatKey = 'limestone_smooth', FOOT = -1.6;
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
  const n = lod ? 12 : 24, H = y1 - y0; k.box(M, s - r * 1.45, s + r * 1.45, y0, y0 + 0.5, d - r * 1.45, d + r * 1.45, ['bottom', 'back'], 0.9, 0.7);
  k.lathe(M, [s, y0 + 0.5, d], [0, 1, 0], [[r * 1.35, 0], [r * 1.35, 0.25], [r * 1.08, 0.5], [r, 0.7], [r * 0.99, H * 0.35], [r * 0.86, H - 3.1], [r * 0.95, H - 3.0], [r * 0.88, H - 2.9], [r * 1.0, H - 2.1], [r * 1.4, H - 1.15]], n, [false, false]);
  k.box(M, s - r * 1.5, s + r * 1.5, y1 - 0.65, y1, d - r * 1.5, d + r * 1.5, ['top'], 0.95, 0.6);
  if (!lod) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); if (q < -0.3) continue; paint(null, 0.45); k.bar(M, [s + c * r * 1.0, y0 + 1.5, d + q * r * 1.0], [s + c * r * 0.885, y1 - 3.3, d + q * r * 0.885], 0.07); } // the flutes' shadows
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
  k.rgb = [1, w, 0.8]; k.uvMap = (s, _y, d) => [s - c, d]; t.pavePool(k, c - w - 1.5, c + w + 1.5, 0.02, 5.5); k.rgb = null; k.uvMap = null; paint(null, 1);
}
/** narrative's paper on the front (content/times_square.json, grandCentral): the railroad's board, the chalk answer on it, petition bills, a card in a door */
function papers(k: Kit, piers: number[], leaf: number, lod: Lod) {
  const R: MatKey = 'roofkit', b0 = 1.6, b1 = 12.0, y0 = 6.95, y1 = 9.25, m = (b0 + b1) / 2, D = 0.42; paint([0.62, 0.6, 0.55], 1); k.box(R, b0, b1, y0, y1, 0, D, ['back'], 1, 0.9);
  const line = (t: string, s: number, y: number, h: number, d: number, col: V3, pen = 0.16, q = 1) => { paint(col, 1); say(k, R, t, s, y, d, h, h * pen, q); };
  if (lod < 2) { line('AIR RIGHTS AVAILABLE', m, y1 - 0.9, 0.62, D + 0.012, [0.04, 0.1, 0.3], 0.2); line('55 STORIES OF OPPORTUNITY', m, y1 - 1.36, 0.27, D + 0.012, INK); line('PENN CONTINENTAL · AIR NOT INCLUDED', m, y1 - 1.7, 0.17, D + 0.012, RED_LETTER); line('IT HAS A ROOF ALREADY', m - 0.4, y0 + 0.13, 0.3, D + 0.014, [0.2, 0.2, 0.21], 0.09); }
  if (lod === 2) { paint([0.25, 0.28, 0.38], 1); k.wall(R, m - 4.2, m + 4.2, y1 - 0.9, y1 - 0.3, D + 0.012); return; }
  for (const j of [2, 3, 4, 5, 6, 7]) { const s = piers[j] + (rnd() - 0.5) * 0.04, y = 1.5 + rnd() * 0.12, d = 0.126; paint([0.6, 0.55, 0.4], 0.85 + rnd() * 0.15); k.wall(R, s - 0.15, s + 0.15, y, y + 0.44, d); if (lod) { paint(INK, 1); k.wall(R, s - 0.11, s + 0.11, y + 0.24, y + 0.38, d + 0.003); continue; }
    line('SAVE THE', s, y + 0.34, 0.052, d + 0.003, RED_LETTER, 0.18); line('STATION', s, y + 0.265, 0.056, d + 0.003, RED_LETTER, 0.18); line('WE ALREADY', s, y + 0.19, 0.03, d + 0.003, INK); line('LOST ONE', s, y + 0.145, 0.03, d + 0.003, INK); line('SIGN INSIDE,', s, y + 0.085, 0.02, d + 0.003, INK); line('UNDER THE CLOCK', s, y + 0.05, 0.02, d + 0.003, INK, 0.16, 0.95); }
  if (!lod) { const s = leaf - 0.42, y = 1.45, d = -0.335; paint([0.68, 0.62, 0.46], 1); k.wall(R, s - 0.2, s + 0.2, y, y + 0.24, d); line('MEET ME', s, y + 0.17, 0.036, d + 0.003, INK); line('UNDER THE CLOCK', s, y + 0.115, 0.032, d + 0.003, INK); line('BE SPECIFIC.', s, y + 0.065, 0.02, d + 0.003, INK); line('THERE ARE MANY', s, y + 0.03, 0.02, d + 0.003, INK); }
  paint(null, 1);
}
/** the clock group: Mercury standing, Hercules and Minerva seated either side, eagles' wings behind, on a stepped base */
function sculpture(k: Kit, c: number, y0: number, lod: Lod) {
  const f = k.f, D = 0.4; k.f = { ...f, ox: f.ox + f.nx * D, oz: f.oz + f.nz * D }; paint(CARVED, 1); const R: MatKey = 'roofkit', n = lod ? 7 : 12;
  k.box(R, c - 9, c + 9, y0, y0 + 1.6, -3, 0.9, ['bottom'], 1, 0.8); k.box(R, c - 7.4, c + 7.4, y0 + 1.6, y0 + 2.8, -2.6, 0.5, ['bottom'], 1, 0.8); k.box(R, c - 3.1, c + 3.1, y0 + 2.8, y0 + 8.4, -2.4, 0.1, ['bottom'], 1, 0.75);
  if (lod === 2) { k.box(R, c - 1.1, c + 1.1, y0 + 8.4, y0 + 18, -1.8, 0, ['bottom']); k.box(R, c - 7, c - 3, y0 + 2.8, y0 + 8, -2, 0.3, ['bottom']); k.box(R, c + 3, c + 7, y0 + 2.8, y0 + 8, -2, 0.3, ['bottom']); k.f = f; return; }
  k.f = { ...f, ox: f.ox + f.nx * 0.1, oz: f.oz + f.nz * 0.1 }; clock(k, c, y0 + 5.5, 2.0); k.f = { ...f, ox: f.ox + f.nx * D, oz: f.oz + f.nz * D }; paint(CARVED, 1); k.rgb = null; k.uvMap = null;
  /** a limb or a body: an egg between two points */
  const limb = (a: V3, b: V3, r0: number, r1: number, g = 1) => { const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u); paint(CARVED, g); k.lathe(R, a, [u[0] / l, u[1] / l, u[2] / l], [[0, -r0 * 0.6], [r0 * 0.8, -r0 * 0.2], [r0, l * 0.2], [(r0 + r1) / 2, l * 0.6], [r1, l * 0.95], [0, l + r1 * 0.6]], n, [false, false]); };
  const y = y0 + 8.4; // Mercury: weight on one leg, a cloak behind, the arm with the staff out
  limb([c - 0.45, y, -0.8], [c - 0.35, y + 4.2, -0.8], 0.42, 0.55); limb([c + 0.75, y + 0.1, -0.5], [c + 0.3, y + 4.2, -0.75], 0.4, 0.55); limb([c, y + 3.9, -0.8], [c + 0.05, y + 7.2, -0.7], 0.85, 1.05); limb([c + 0.05, y + 7.3, -0.7], [c + 0.1, y + 8.6, -0.6], 0.34, 0.5, 1.05);
  limb([c + 0.95, y + 6.9, -0.7], [c + 2.5, y + 5.6, -0.3], 0.38, 0.28); limb([c - 0.95, y + 6.9, -0.7], [c - 2.3, y + 8.2, -0.2], 0.38, 0.26); paint(CARVED, 0.8); k.box(R, c - 1.2, c + 0.9, y + 0.6, y + 6.9, -1.7, -1.3, ['bottom']); k.bar(R, [c - 2.4, y + 5.2, -0.1], [c - 2.3, y + 9.4, -0.1], 0.14);
  for (const sd of [-1, 1]) { const X = (v: number) => c + sd * v; // a seated figure leaning on the clock, legs to the outside, drapery over them
    limb([X(4.3), y0 + 3.6, -0.7], [X(3.9), y0 + 6.7, -0.8], 1.05, 0.95); limb([X(3.9), y0 + 6.9, -0.8], [X(3.85), y0 + 8.1, -0.7], 0.34, 0.48, 1.05); limb([X(4.6), y0 + 3.9, -0.3], [X(6.8), y0 + 4.5, 0.1], 0.7, 0.5); limb([X(6.8), y0 + 4.5, 0.1], [X(7.0), y0 + 2.9, 0.2], 0.5, 0.36); limb([X(3.4), y0 + 6.3, -0.5], [X(2.4), y0 + 7.9, -0.1], 0.38, 0.28); limb([X(4.7), y0 + 6.2, -0.6], [X(5.8), y0 + 4.9, -0.1], 0.36, 0.28);
    paint(CARVED, 0.75); k.box(R, Math.min(X(4.6), X(7.2)), Math.max(X(4.6), X(7.2)), y0 + 2.8, y0 + 3.6, -1.8, 0.2, ['bottom']); }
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
      const A = [-17.4, 0, 17.4].map((q): Group => ({ c: c + q, w: 10.4, n: 5, y0: Y.sill, y1: Y.arch, arch: true })), ends = [4.4, 9.2, len - 9.2, len - 4.4].flatMap((q): Group[] => [{ c: q, w: 2.0, n: 1, y0: 9.4, y1: 14.6 }]), hi = ends.map((g): Group => ({ ...g, y0: 17.6, y1: 21.6 }));
      paint(null, 0.95); for (const [p, q, gs] of [[0, c - 24, ends.slice(0, 2)], [c + 24, len, ends.slice(2)]] as [number, number, Group[]][]) storey(M, q, Y.deck, 16.2, gs, 0.45, { lit: 0.4, sill: M }, 0, p); paint(null, 0.95); for (const [p, q, gs] of [[0, c - 24, hi.slice(0, 2)], [c + 24, len, hi.slice(2)]] as [number, number, Group[]][]) storey(M, q, 16.2, Y.ent, gs, 0.4, { lit: 0.2, sill: M }, 0, p);
      paint(null, 0.92); storey(M, c + 24, Y.deck, Y.ent, A, 1.3, { lit: 0.85, blinds: 0, mull: 'sash' }, 0, c - 24);
      // sixty years of soot on the great panes: dark by day, a dull glow of the station's lamps by night
      for (const g of A) { const r = 5.2, ys = Y.arch - r, N = lod === 2 ? 6 : lod ? 14 : 28, z = lod === 2 ? 0.02 : -1.28, lo: V3 = [0.2, 0.145, 0.08], hi: V3 = [0.09, 0.075, 0.055]; paint(lo, 1); k.wall('globe', g.c - r, g.c + r, Y.sill, ys, z, [1, 1, 0.6, 0.6]); paint(hi, 1); k.poly('globe', Array.from({ length: N + 1 }, (_, j) => { const h = (Math.PI * j) / N; return [g.c + r * Math.cos(h), ys + r * Math.sin(h), z] as V3; }), [0, 0, 1]); }
      if (lod < 2) for (const g of A) { paint(BRONZE, 1); for (let y = Y.sill + 2.2; y < Y.arch - 5.4; y += 2.2) k.box('roofkit', g.c - 5.2, g.c + 5.2, y, y + 0.16, -1.29, -1.1, ['back', 'left', 'right']); // the iron grid, a carved ring and keystone round the arch
        const r = 5.2, ys = Y.arch - r, N = lod ? 14 : 28, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [g.c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; }); paint(null, 1); k.strip(M, ring(r, 0.18), ring(r + 0.7, 0.18)); k.strip(M, ring(r + 0.7, 0), ring(r + 0.7, 0.18), true); k.strip(M, ring(r, 0), ring(r, 0.18)); k.box(M, g.c - 0.75, g.c + 0.75, Y.arch - 0.3, Y.ent, 0, 0.6, ['back', 'top'], 1, 0.7); }
      for (const q of [-26.1, -8.7, 8.7, 26.1]) { paint(null, 0.9); k.box(M, c + q - 2.9, c + q + 2.9, Y.deck, Y.sill, 0, 2.4, ['back', 'bottom'], 1, 0.8); for (const e of [-1.5, 1.5]) column(k, c + q + e, 1.25, Y.sill, Y.ent, 0.92, lod); if (lod < 2) runs(k, c + q - 0.55, c + q + 0.55, Y.ent, 12, 0.7, 0.01); }
      // the entablature breaks forward over the columns; the name is cut in the frieze
      paint(null, 0.95); k.box(M, c - 29, c + 29, Y.ent, Y.ent + 1.4, 0, 2.4, ['back'], 0.95, 0.45); k.wall(M, 0, c - 29, Y.ent, 29.6); k.wall(M, c + 29, len, Y.ent, 29.6); k.box(M, c - 29, c + 29, Y.ent + 1.4, 29.6, 0, 2.15, ['back', 'bottom'], 0.95, 0.9);
      paint([0.1, 0.092, 0.08], 1); const f = k.f; k.f = { ...f, ox: f.ox + f.nx * 2.16, oz: f.oz + f.nz * 2.16 }; if (lod < 2) letters(k, 'roofkit', 'GRAND CENTRAL TERMINAL', c, 28.05, 0, 1.0, 0.01, 2, 0.22); k.f = f;
      paint(null, 1); band(M, len, 29.6, Y.cornice, 2.9, { dent: 0.7 });
      sculpture(k, c, Y.cornice, lod);
    } else {
      // the other sides: plain ashlar, tall windows in a giant order of flat piers
      const n = small ? 0 : Math.round(len / 6.1), cs = Array.from({ length: n }, (_, j) => ((j + 0.5) * len) / n), g = (w: number, m: number, y0: number, y1: number): Group[] => cs.map((q) => ({ c: q, w, n: m, y0, y1 })), lit = back ? 0.1 : 0.25;
      paint(null, 0.78); storey(M, len, FOOT, Y.deck, g(3.4, 2, 1.0, 4.9), 0.35, { lit, sill: M }); paint(null, 0.88); k.box(M, 0, len, Y.deck - 0.4, Y.deck, 0, 0.3, ['back'], 1, 0.4);
      paint(null, 0.95); storey(M, len, Y.deck, 18.4, g(3.0, 3, 8.6, 17.2), 0.5, { lit, sill: M }); paint(null, 0.95); storey(M, len, 18.4, Y.ent, g(3.0, 3, 19.8, 24.4), 0.4, { lit, sill: M });
      if (lod < 2 && !back) for (let j = 0; j <= n && n; j++) { const q = Math.min(len - 0.6, Math.max(0.6, (j * len) / n)); paint(null, 0.95); k.box(M, q - 0.6, q + 0.6, Y.deck, Y.ent, 0, 0.35, ['back', 'bottom'], 0.95, 0.85); runs(k, q - 0.45, q + 0.45, Y.ent, 9, 0.6, 0.356); }
      paint(null, 0.95); k.wall(M, 0, len, Y.ent, 29.6); band(M, len, 29.6, Y.cornice, small ? 1 : 1.9, { dent: small ? undefined : 0.7 });
    }
    k.resetState();
  });
  // attic, then the hipped roof of dirty copper-green sheet over the wings; the flat middle is out of sight from any street
  begin(k, lod, t, 77); const I = 2.6, box = (d: number): P2[] => [[X0 + d, ZS - d], [X1 - d, ZS - d], [X1 - d, ZJ - d], [W1 - d, ZJ - d], [W1 - d, ZN + d], [W0 + d, ZN + d], [W0 + d, ZJ - d], [X0 + d, ZJ - d]], A = box(I), B = box(I + 11);
  const at = (p: P2, y: number): V3 => [p[0], oy + y, p[1]], up: V3 = [0, 1, 0]; k.grime = 0.6;
  k.worldPoly('roof', [at([W0, ZN], Y.cornice), at([W0, ZS], Y.cornice), at([W1, ZS], Y.cornice), at([W1, ZN], Y.cornice)], up); // the ledge behind the cornice (its corners by the step hang over the shoulders by 3 m)
  A.forEach((a, i) => { const b = A[(i + 1) % 8], { fr, L: len } = t.frameFor(a, b, oy); k.f = fr; paint(null, 0.9); k.wall(M, 0, len, Y.cornice, Y.attic); if (lod < 2 && len > 5) { k.box(M, -0.05, len + 0.05, Y.attic - 0.5, Y.attic, 0, 0.4, ['back'], 1, 0.4); const n = Math.round(len / 4.4); for (let j = 0; j < n; j++) { const q = ((j + 0.5) * len) / n; paint(BRONZE, 0.7); k.wall('roofkit', q - 0.9, q + 0.9, Y.cornice + 3.6, Y.cornice + 5.9, 0.01); } paint(null, 1); }
    const p = B[i], q = B[(i + 1) % 8], y0 = Y.attic, u: V3 = [b[0] - a[0], 0, b[1] - a[1]], v: V3 = [p[0] - a[0], Y.ridge - y0, p[1] - a[1]]; let N: V3 = [u[2] * v[1] - 0 * v[2], u[0] * v[2] - u[2] * v[0], 0 * v[0] - u[0] * v[1]]; let l = Math.hypot(...N); if (l < 1e-6) return; if (N[1] < 0) N = [-N[0], -N[1], -N[2]]; l = Math.hypot(...N); N = [N[0] / l, N[1] / l, N[2] / l];
    const quad: V3[] = [at(a, y0), at(b, y0), at(q, Y.ridge), at(p, Y.ridge)], e1 = [quad[1][0] - quad[0][0], 0, quad[1][2] - quad[0][2]], e2 = [quad[2][0] - quad[0][0], quad[2][1] - quad[0][1], quad[2][2] - quad[0][2]], cy = e1[2] * e2[0] - e1[0] * e2[2]; k.rgb = [0.13, 0.17, 0.145]; k.worldPoly('roofkit', cy > 0 ? quad : quad.reverse(), N); k.rgb = null; });
  k.rgb = [0.09, 0.09, 0.085]; const flat = [B[0], B[1], [B[1][0], B[4][1]] as P2, [B[0][0], B[4][1]] as P2]; k.worldPoly('roofkit', flat.map((p) => at(p, Y.ridge)), up); k.rgb = null; k.resetState();
}
export const TERMINAL: BuildingSpec = { id: 'grand_central', name: 'Grand Central Terminal', address: '89 East 42nd Street', gameId: 3960, bbox: [W0 - 0.2, W1 + 0.2, ZN - 0.2, ZS + 0.2], floors: [{ kind: 'single', h: Y.cornice }], cornice: { h: 0, proj: 0 }, roofH: Y.attic, reveal: 0.4, tint: { limestone_smooth: [0.74, 0.72, 0.66] }, seat: [[287.2, ZS]], ownSigns: true, faces: RING.map(([a, b]) => ({ a, b, kind: 'street' as const })), build };
export const TERMINAL_GROUPS: Record<string, string[]> = { grand_central: ['grand_central'] };
