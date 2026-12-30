/**
 * W 34th St from Eighth to Ninth, W 33rd and W 31st behind it: after the city's tax photographs of blocks 758, 757 and 754 (1983 to 1988, docs/refs/exteriors.md)
 * and building research 2's records. As in real34.ts: shape, storeys, bays and wall from the picture; GUESS marks what no picture settles.
 */
import type { MatKey } from '../kit';
import { letters, lettersWidth } from '../props';
import { archRing, canopy, paint, storey, type Group } from './mercys';
import { at, bracketed, coping, lights, onPaint, onStone, streaks, type C, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const LS: MatKey = 'limestone_smooth', RU: MatKey = 'limestone', BR: MatKey = 'brick', BP: MatKey = 'brick_paint';
const STONE = onStone(0.42, 0.395, 0.335), PALE = onStone(0.47, 0.445, 0.385);
/** the wall's foot, down past a sloping walk */
export const foot = ({ k, L }: C, c: V3, h = 0.6) => { paint(c, 0.75); k.wall('stone', 0, L, -1.6, 0.02, 0); k.box('stone', 0, L, -1.6, h, 0, 0.12, ['back', 'bottom'], 1, 0.6); };
/** corner blocks, long and short by turns */
const quoins = ({ k, L }: C, y0: number, y1: number, c: V3) => { paint(c, 1); for (let y = y0, q = 0; y < y1 - 0.5; y += 0.62, q++) for (const e of [0, 1]) { const w = q % 2 ? 0.55 : 0.95; k.wall(LS, e ? L - w : 0, e ? L : w, y, y + 0.56, 0.035); } };
const ledge = ({ k, L, lod }: C, y: number, h: number, p: number, c: V3, m: MatKey = LS) => { if (lod === 2) return; paint(c, 1); k.box(m, 0, L, y, y + h, 0, p, ['back'], 1, 0.4); };
const small = (cs: number[], w: number, y0: number, y1: number, arch = false): Group[] => cs.map((c) => ({ c, w, n: 1, y0, y1, arch }));

/** letters one under another on both sides of a box standing out from the wall at `s`, from `a` up to `z` */
export function upright({ k }: C, s: number, a: number, z: number, text: string, box: V3, panel: V3, ink: V3, h: number, /** the letters burn after dark */ lit = false) {
  paint(box, 1); k.box('roofkit', s - 0.16, s + 0.16, a, z, 0.3, 1.9, [], 1, 0.75); const st = (z - a - 0.3) / text.length;
  for (const sd of [1, -1]) { const p = k.w(s + sd * 0.165, 0, sd > 0 ? 1.9 : 0.3), keep = k.f; k.f = { ox: p[0], oy: keep.oy, oz: p[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; [...text].forEach((ch, i) => { const y = z - 0.15 - (i + 1) * st; paint(panel, 1); k.wall('roofkit', 0.12, 1.48, y + 0.06, y + st - 0.06, 0.006); paint(ink, 1); letters(k, lit ? 'globe' : 'roofkit', ch, 0.8, y + (st - h) / 2, 0.012, h, 0.03, 2); }); k.f = keep; }
}
/** Manhattan Center, 311 W 34th (block 758 lot 28; 1906): two storeys of banded pale stone with arched doors behind a long flat canopy; brown brick, nearly blank, five
 *  columns of small windows in the middle, at the sixth floor paired arches with columns over stone balconies; an attic storey. The W 35th St side: GUESS */
export const center311: Real = { noShop: true, out: 0.7, far: (i) => ({ c: [0.27, 0.21, 0.15], rows: 6, cols: i ? 9 : 14, y0: 11, y1: 33 }), draw: (c) => {
  const { k, L, H, lod, i } = c, B = [0.66, 0.86, 1.02] as V3, m = L / 2, cs = [-2, -1, 0, 1, 2].map((q) => m + q * 3.5), y1 = 10.0, y6 = 26.0; foot(c, STONE, 0.28);
  paint(STONE, 0.96); storey(RU, L, 0.02, 5.6, [...cs.map((s): Group => ({ c: s, w: 2.0, n: 2, y0: 0.3, y1: 4.0, arch: true })), ...[3.4, L - 3.4].map((s): Group => ({ c: s, w: 1.9, n: 2, y0: 0.9, y1: 4.0, arch: true }))].sort((a, b) => a.c - b.c), 0.4, { lit: 0.6, whole: true }); storey(RU, L, 5.6, y1, small([3.4, ...cs, L - 3.4], 1.0, 6.7, 8.2), 0.25, { lit: 0.3 });
  ledge(c, y1 - 0.5, 0.5, 0.45, PALE); ledge(c, 5.45, 0.25, 0.14, PALE);
  paint(B, 0.95); storey(BR, L, y1, 13.6, small(cs, 1.0, 10.9, 12.9, true), 0.22, { lit: 0.3 }); for (let f = 0; f < 4; f++) { const a = 13.6 + f * 3.1; paint(B, 0.95); storey(BR, L, a, a + 3.1, small(cs, 0.95, a + 0.8, a + 2.2), 0.2, { lit: 0.3, blinds: 0.5, sill: 'stone' }); }
  paint(B, 0.95); storey(BR, L, y6, 32.4, cs.flatMap((s) => small([s - 0.55, s + 0.55], 0.85, y6 + 1.3, y6 + 4.3, true)), 0.25, { lit: 0.3 }); storey(BR, L, 32.4, H, small([5, ...cs, L - 5], 0.8, H - 6.2, H - 5.0), 0.2, { lit: 0.2 });
  if (lod < 2) for (const s of cs) { paint(PALE, 1); archRing({ c: s, w: 1.0, n: 1, y0: 10.9, y1: 12.95, arch: true }, LS, 0.22, 0.08); k.box(LS, s - 1.3, s + 1.3, y6 + 0.75, y6 + 1.05, 0, 0.6, ['back'], 1, 0.35); k.box(LS, s - 1.25, s + 1.25, y6 + 1.05, y6 + 1.75, 0.45, 0.56, [], 1, 0.6); for (const q of [-1.07, 0, 1.07]) k.lathe(LS, [s + q, y6 + 1.05, 0.14], [0, 1, 0], [[0.13, 0], [0.09, 0.14], [0.085, 2.5], [0.14, 2.75]], lod ? 6 : 10, [false, false]); for (const q of [-0.55, 0.55]) archRing({ c: s + q, w: 0.95, n: 1, y0: y6, y1: y6 + 4.35, arch: true }, LS, 0.16, 0.12); }
  ledge(c, H - 8.2, 0.55, 0.4, PALE); if (lod < 2) { paint(PALE, 1); for (let s = 0.4; s < L; s += 0.9) k.box(LS, s - 0.16, s + 0.16, H - 8.6, H - 8.2, 0, 0.24, ['back', 'top'], 0.9, 0.5); for (const s of [2.4, L - 2.4]) k.lathe(LS, [s, H - 4.6, 0], [0, 0, 1], [[0.8, 0], [0.8, 0.08], [0.55, 0.12], [0, 0.05]], 16, [false, false]); }
  streaks(c, H - 1.6, 6, 0.012); bracketed(c, 1.4, 0.7, [0.36, 0.34, 0.29], 1.2);
  if (i === 1) { canopy(m, 21, 4.15, 3.6, 'MANHATTAN CENTER'); }
} };

/** 333 W 34th (lot 16, 1954): white bands and strips of windows from end to end, over a dark ground floor */
export const bands333: Real = { far: (i) => ({ c: [0.45, 0.44, 0.41], rows: 10, cols: i ? 24 : 14 }), draw: (c) => {
  const { k, L, H, lod, rnd } = c, W = onPaint(0.56, 0.55, 0.51), n = 10, y0 = 1.2, h = (H - 1.0 - y0) / n; paint([0.055, 0.052, 0.05], 1); k.box('roofkit', 0, L, 0, y0, 0, 0.12, ['back'], 1, 0.6);
  for (let f = 0; f < n; f++) { const y = y0 + f * h; paint(W, 0.97); k.box(BP, 0, L, y, y + 1.75, 0, 0.1, ['back'], 1, 0.55); const m = Math.max(1, Math.round(L / 7.6)), w = L / m; for (let q = 0; q < m; q++) lights({ ...c, rnd }, q * w, (q + 1) * w, y + 1.75, y + h, 5, 0, [0.16, 0.16, 0.155], 0.3); if (lod < 2) { k.rgb = [0.3 + rnd() * 0.3, L, rnd()]; k.uvMap = (s, v) => [s / L, (y + 1.75 - v) / 1.7]; k.wall('streak', 0, L, y + 0.05, y + 1.75, 0.106); k.rgb = null; k.uvMap = null; } }
  paint(W, 1); k.box(BP, 0, L, H - 1.0, H, 0, 0.1, ['back'], 1, 0.6); coping(c, W);
} };

/** 347-349 W 34th, a synagogue (lot 14): smooth pale stone like an Italian church: two arched doors, one very tall arched window, small windows beside it, a row of little
 *  arches under a low gable */
export const temple347: Real = { noShop: true, far: () => ({ c: [0.45, 0.43, 0.375] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.48, 0.46, 0.405), F = onStone(0.52, 0.5, 0.44), m = L / 2, y1 = 7.8, y2 = H - 4.4, side = [1.7, L - 1.7]; foot(c, W, 0.28); paint(W, 0.97);
  storey(LS, L, 0.02, y1, [{ c: 1.6, w: 1.1, n: 1, y0: 2.2, y1: 3.6 }, { c: m - 1.15, w: 1.6, n: 2, y0: 0.3, y1: 5.2, arch: true }, { c: m + 1.15, w: 1.6, n: 2, y0: 0.3, y1: 5.2, arch: true }, { c: L - 1.6, w: 0.9, n: 1, y0: 0.3, y1: 3.0 }], 0.45, { lit: 0.3 });
  const h = (y2 - y1) / 3; paint(W, 0.97); { const X0 = m - 2.3, X1 = m + 2.3; for (const [a, b] of [[0, X0], [X1, L]]) for (let f = 0; f < 3; f++) { paint(W, 0.97); storey(LS, b, y1 + f * h, y1 + (f + 1) * h, small([a ? side[1] : side[0]], 0.8, y1 + f * h + 0.9, y1 + f * h + 2.0), 0.25, { lit: 0.2 }, 0, a); } paint(W, 0.97); storey(LS, X1, y1, y2, [{ c: m, w: 3.2, n: 3, y0: y1 + 0.7, y1: y2 - 0.35, arch: true }], 0.55, { lit: 0.5, whole: true, blinds: 0 }, 0, X0); }
  paint(W, 0.97); storey(LS, L, y2, H, small(at(L, 7, 1.0), 0.7, y2 + 0.8, y2 + 2.3, true), 0.3, { lit: 0.1 });
  if (lod < 2) { paint(F, 1); for (const q of [-1.15, 1.15]) archRing({ c: m + q, w: 1.6, n: 1, y0: 0.3, y1: 5.2, arch: true }, LS, 0.25, 0.08); archRing({ c: m, w: 3.2, n: 1, y0: y1, y1: y2 - 0.35, arch: true }, LS, 0.35, 0.1); k.box(LS, 0, L, y1 - 0.2, y1 + 0.15, 0, 0.25, ['back'], 1, 0.4); k.box(LS, 0, L, y2 - 0.05, y2 + 0.15, 0, 0.14, ['back'], 1, 0.5); }
  { const G: V3[] = [[0, H, 0], [L, H, 0], [m, H + 1.7, 0]]; paint(W, 1); k.poly(LS, G, [0, 0, 1]); k.poly(LS, G.map(([s, y]) => [s, y, -0.4] as V3).reverse(), [0, 0, -1]); paint(F, 1); for (const [a, b, r] of [[G[0], G[2], 0], [G[2], G[1], 0]] as [V3, V3, number][]) { k.poly(LS, [[a[0], a[1], -0.45], [a[0], a[1], 0.2], [b[0], b[1], 0.2], [b[0], b[1], -0.45]], [0, 1, 0]); k.poly(LS, [[a[0], a[1] - 0.25, 0.2], [b[0], b[1] - 0.25, 0.2], [b[0], b[1], 0.2], [a[0], a[1], 0.2]], [0, 0, 1]); void r; } }
  streaks(c, H - 0.2, 3, 0.012);
} };

/** Glad Tidings Tabernacle, 325-329 W 33rd (block 757 lot 17): red brick with stone trim: two square towers with tall narrow arched windows and a round one above, between them a
 *  gabled front with one great arched window over three arched doors. Heights by eye from the picture: GUESS */
export const church325: Real = { noShop: true, h: 15.5, cut: { h: 31, ring: [-1016.83, -835.85, -1009.66, -835.93, -1009.61, -832.69, -1001.24, -832.78, -1001.28, -835.91, -994.4, -835.99, -994.69, -856.12, -1016.96, -856.07] },
  lots: [{ a: [-994.4, -835.99], b: [-994.69, -856.09], from: 0 }, { a: [-994.69, -856.09], b: [-1016.94, -856.04], from: 0 }, { a: [-1016.94, -856.04], b: [-1016.83, -835.85], from: 0 }], roofs: [{ r: [[-1016.83, -835.85], [-994.4, -835.99], [-994.69, -856.09], [-1016.94, -856.04]], h: 15.5 }],
  far: () => ({ c: [0.26, 0.11, 0.075] }), draw: (c) => {
    const { k, L, H, lod, i } = c, B = [0.76, 0.57, 0.62] as V3, S = onStone(0.4, 0.365, 0.3), m = L / 2; foot(c, S, 0.28);
    if (i !== 1) { const T = 21.5; paint(B, 0.95); storey(BR, L, 0.02, 5.4, [{ c: m, w: 1.7, n: 2, y0: 0.3, y1: 4.3, arch: true }], 0.35, { lit: 0.2 }); storey(BR, L, 5.4, 15.2, [{ c: m, w: 1.5, n: 1, y0: 6.6, y1: 14.0, arch: true }], 0.4, { lit: 0.1, blinds: 0 }); k.wall(BR, 0, L, 15.2, T);
      paint(B, 0.9); k.box(BR, 0, L, 15.3, T, -6.6, -0.002, ['front', 'bottom'], 1, 0.9); k.lathe('glass', [m, 17.6, 0.03], [0, 0, 1], [[0.85, 0], [0, 0.001]], 20, [false, false]); paint([0.05, 0.05, 0.055], 1); k.lathe('sash', [m, 17.6, 0.02], [0, 0, 1], [[0.85, 0], [0.85, 0.02], [0, 0.02]], 20, [false, false]);
      if (lod < 2) { paint(S, 1); archRing({ c: m, w: 1.5, n: 1, y0: 6.6, y1: 14.0, arch: true }, LS, 0.26, 0.08); archRing({ c: m, w: 1.7, n: 1, y0: 0.3, y1: 4.3, arch: true }, LS, 0.26, 0.08); k.lathe(LS, [m, 17.6, 0], [0, 0, 1], [[1.2, 0], [1.2, 0.09], [0.88, 0.09], [0.86, 0.02]], 22, [false, false]); for (const q of [-0.9, 0.9]) k.box(LS, m + q - 0.13, m + q + 0.13, 6.6, 13.25, 0, 0.08, ['back', 'top'], 1, 0.7); for (const y of [5.3, 15.1, T - 1.2]) k.box(LS, 0, L, y, y + 0.28, 0, 0.18, ['back'], 1, 0.4); for (let s = 0.4; s < L; s += 0.8) k.box(BR, s - 0.2, s + 0.2, T - 0.9, T - 0.3, 0, 0.2, ['back', 'top'], 0.9, 0.5); }
      paint(S, 1); k.box(LS, -0.15, L + 0.15, T - 0.3, T + 0.1, -6.75, 0.3, [], 1, 0.5); return; }
    paint(B, 0.95); storey(BR, L, 0.02, 5.6, [-2.4, 0, 2.4].map((q): Group => ({ c: m + q, w: 1.7, n: 2, y0: 0.3, y1: 4.6, arch: true })), 0.45, { lit: 0.35 }); storey(BR, L, 5.6, H, [{ c: m, w: 5.2, n: 5, y0: 6.8, y1: 14.4, arch: true }], 0.5, { lit: 1, whole: true, blinds: 0 });
    // the nave's roof behind the gable, from the towers' line back
    { const R = -20, P: V3 = [m, H + 3.1, 0]; paint([0.1, 0.095, 0.095], 0.9); k.poly('roof', [[0, H - 0.1, -0.45], [P[0], P[1], -0.45], [P[0], P[1], R], [0, H - 0.1, R]], [-0.6, 0.8, 0]); k.poly('roof', [[P[0], P[1], -0.45], [L, H - 0.1, -0.45], [L, H - 0.1, R], [P[0], P[1], R]], [0.6, 0.8, 0]); paint(B, 0.8); k.poly(BR, [[L, H - 0.6, R], [0, H - 0.6, R], [m, H + 3.1, R]], [0, 0, -1]); }
    paint(B, 0.85); k.box(BR, 0, L, -1.6, H, -3.3, -0.002, ['front', 'back', 'top', 'bottom'], 1, 0.9); // the two short walls back to the towers
    // the doors: paired oak leaves with iron straps, three steps up from the walk
    for (const q of [-2.4, 0, 2.4]) { const s0 = m + q; if (lod === 2) { paint([0.1, 0.05, 0.03], 1); k.wall('sash', s0 - 0.85, s0 + 0.85, 0.3, 3.35, 0.012); continue; } for (const e of [-1, 1]) { const a = Math.min(s0, s0 + e * 0.84), z = Math.max(s0, s0 + e * 0.84); paint([0.115, 0.055, 0.03], 0.9); k.box('sash', a + 0.02, z - 0.02, 0.3, 3.35, -0.4, -0.24, ['back', 'bottom'], 1, 0.7); paint([0.16, 0.08, 0.045], 0.9); for (const [y0, y1] of [[0.5, 1.5], [1.7, 3.15]]) k.wall('sash', a + 0.16, z - 0.16, y0, y1, -0.234); paint([0.04, 0.04, 0.042], 1); for (const y of [0.95, 2.6]) k.wall('iron', a + 0.04, z - 0.1, y, y + 0.07, -0.23); k.box('iron', s0 + e * 0.1 - 0.02, s0 + e * 0.1 + 0.02, 1.25, 1.55, -0.24, -0.17, ['back']); } }
    if (lod < 2) { paint(S, 0.75); for (const [d, y] of [[0.95, 0.1], [0.65, 0.2], [0.35, 0.3]]) k.box('stone', m - 3.7, m + 3.7, -1.6, y, 0, d, ['back', 'bottom'], 1, 0.8); }
    { const G: V3[] = [[0, H, 0], [L, H, 0], [m, H + 3.3, 0]]; paint(B, 1); k.poly(BR, G, [0, 0, 1]); k.poly(BR, G.map(([s, y]) => [s, y, -0.5] as V3).reverse(), [0, 0, -1]); paint(S, 1); for (const [a, b] of [[G[0], G[2]], [G[2], G[1]]]) { k.poly(LS, [[a[0], a[1], -0.55], [a[0], a[1], 0.22], [b[0], b[1], 0.22], [b[0], b[1], -0.55]], [0, 1, 0]); k.poly(LS, [[a[0], a[1] - 0.35, 0.22], [b[0], b[1] - 0.35, 0.22], [b[0], b[1], 0.22], [a[0], a[1], 0.22]], [0, 0, 1]); } }
    if (lod < 2) { paint(S, 1); archRing({ c: m, w: 5.2, n: 1, y0: 6.8, y1: 14.4, arch: true }, LS, 0.4, 0.12); for (const q of [-2.4, 0, 2.4]) archRing({ c: m + q, w: 1.7, n: 1, y0: 0.3, y1: 4.6, arch: true }, LS, 0.24, 0.1); k.box(LS, 0, L, 5.5, 5.8, 0, 0.22, ['back'], 1, 0.4); paint([0.62, 0.6, 0.52], 1); const t = 'GLAD TIDINGS TABERNACLE', h = (0.4 * (L - 1.4)) / lettersWidth(t, 0.4, 0.14); letters(k, 'roofkit', t, m, 5.98, 0.02, Math.min(0.42, h), 0.02, 2, 0.14); }
  } };

/** William Sloane House, the Y.M.C.A.'s hotel, 354-368 W 34th (block 757 lot 54, 1930): dark red brick with pale corner blocks and bands; a stone ground floor with windows and no shops (building research 2), over it a row
 *  of tall round-arched windows and a balustrade. Its steps back near the top are not in our outline yet */
export const sloane356: Real = { noShop: true, out: 0.35, far: () => ({ c: [0.15, 0.085, 0.065], rows: 13, cols: 5, y0: 11 }), draw: (c) => {
  const { k, L, H, lod, i } = c, B = [0.45, 0.46, 0.5] as V3, n = Math.max(1, Math.round((L - 1.2) / 3.0)), cs = at(L, n, L > 5 ? 1.1 : 0.4), y1 = 4.8, y2 = 10.7, m = Math.round((H - 1.6 - y2) / 3.35), h = (H - 1.6 - y2) / m; foot(c, [0.1, 0.1, 0.105], 0.7);
  { const G: V3 = [STONE[0] * 0.72, STONE[1] * 0.72, STONE[2] * 0.74], door = i === 1 ? Math.floor(cs.length / 2) : -1; paint(G, 0.92); storey(RU, L, 0.02, y1, cs.map((s, q): Group => ({ c: s, w: q === door ? 2.0 : 1.5, n: 2, y0: q === door ? 0.3 : 1.15, y1: 3.75 })), 0.4, { lit: 0.6, mull: 'paint' }); if (lod < 2 && door >= 0) canopy(cs[door], 4.4, 3.85, 2.2, 'SLOANE HOUSE'); }
  paint(B, 0.95); storey(BR, L, y1, y2, small(cs, 1.5, y1 + 0.9, y1 + 4.9, true), 0.35, { lit: 0.5 });
  for (let f = 0; f < m; f++) { paint(B, 0.95); storey(BR, L, y2 + f * h, y2 + (f + 1) * h, small(cs, 1.05, y2 + f * h + 0.85, y2 + f * h + 2.6), 0.2, { lit: 0.35, blinds: 0.6, sill: f < 5 && lod === 0 ? 'stone' : null }); }
  if (lod < 2) { if (L > 6) quoins(c, y1 + 0.4, H - 1.8, STONE); for (const s of cs) { paint(PALE, 1); archRing({ c: s, w: 1.5, n: 1, y0: y1, y1: y1 + 4.9, arch: true }, LS, 0.24, 0.08); } for (let s = 0.3; s < L - 0.2; s += 0.34) k.box(LS, s - 0.06, s + 0.06, y2 + 0.12, y2 + 0.72, 0.18, 0.3, ['top', 'bottom', 'back'], 1, 0.7); k.box(LS, 0, L, y2 + 0.72, y2 + 0.86, 0.12, 0.36, [], 1, 0.6); }
  ledge(c, y1 - 0.2, 0.35, 0.25, PALE); ledge(c, y2 - 0.25, 0.37, 0.4, PALE); for (const q of [0.45, 0.68, 0.86]) ledge(c, y2 + Math.round(q * m) * h - 0.15, 0.32, 0.16, PALE);
  paint(PALE, 1); k.box(LS, 0, L, H - 1.6, H, 0, 0.12, ['back'], 1, 0.6); ledge(c, H - 0.5, 0.5, 0.35, PALE); streaks(c, H - 1.6, 6, 0.04); coping(c, STONE);
  if (i === 2) upright(c, L - 0.5, 12.8, 24, 'YMCA', [0.3, 0.03, 0.025], [0.03, 0.03, 0.032], [0.7, 0.68, 0.6], 1.6);
} };

/** a brick street floor with loading docks: steel shutters over a concrete dock a meter high, two of them up on a dark hall, rubber bumpers, a lamp over each; small windows above.
 *  That W 33rd had docks in a brick base is documented (city report of 2004, building research 2); how many and how wide: GUESS */
function docks(c: C, y0: number, y1: number, B: V3) {
  const { k, L, lod } = c, n = Math.max(1, Math.round(L / 6.6)), b = L / n, T = y0 + 4.15, P = y0 + 1.05, w = 3.9, D = -0.55; paint([B[0] * 0.92, B[1] * 0.92, B[2] * 0.92], 0.85);
  for (let q = 0; q < n; q++) { const s = (q + 0.5) * b, a = s - w / 2, z = s + w / 2, open = q % 5 === 2; paint([B[0] * 0.92, B[1] * 0.92, B[2] * 0.92], 0.85); k.wall(BR, q * b, a, y0 - 1.6, T, 0, [0.5, 0.5, 0.95, 0.95]); k.wall(BR, z, (q + 1) * b, y0 - 1.6, T, 0, [0.5, 0.5, 0.95, 0.95]);
    paint([0.3, 0.29, 0.27], 0.7); k.wall('stone', a, z, y0 - 1.6, P, 0.02); k.poly('stone', [[a, P, D], [a, P, 0.02], [z, P, 0.02], [z, P, D]], [0, 1, 0]);
    if (open) { paint([0.022, 0.022, 0.024], 1); k.wall('paint', a, z, P, T, D); paint([0.2, 0.2, 0.2], 1); k.box('roofkit', a, z, T - 0.45, T, D, D + 0.3, ['back'], 1, 0.5); if (lod < 2) { paint([0.3, 0.2, 0.1], 1); for (const [e, h, v] of [[-1.2, 0.9, 0.7], [-0.45, 0.6, 0.6], [0.5, 1.2, 0.8]]) k.box('roofkit', s + e, s + e + v, P, P + h, D, D + 0.42, ['back', 'bottom']); } } else { paint([0.75, 0.76, 0.78], 0.75); if (lod === 2) paint([0.2, 0.2, 0.195], 0.8); k.wall(lod === 2 ? 'roofkit' : 'gate', a, z, P, T, D + 0.02); }
    if (lod < 2) { paint([B[0] * 0.8, B[1] * 0.8, B[2] * 0.8], 0.6); k.poly(BR, [[a, P, 0], [a, P, D], [a, T, D], [a, T, 0]], [1, 0, 0]); k.poly(BR, [[z, P, D], [z, P, 0], [z, T, 0], [z, T, D]], [-1, 0, 0]); k.poly(BR, [[a, T, 0], [a, T, D], [z, T, D], [z, T, 0]], [0, -1, 0], 0.4); paint([0.03, 0.03, 0.03], 1); for (const e of [-1.3, 0, 1.3]) k.box('roofkit', s + e - 0.13, s + e + 0.13, P - 0.42, P - 0.06, 0.02, 0.14, ['back']); paint([0.25, 0.24, 0.2], 1); k.box('paint', a - 0.1, z + 0.1, T, T + 0.28, 0, 0.05, ['back'], 1, 0.6); paint([1, 0.82, 0.55], 1); k.box('globe', s - 0.14, s + 0.14, T + 0.45, T + 0.6, 0.1, 0.42, ['top']); paint([0.06, 0.06, 0.06], 1); k.box('roofkit', s - 0.2, s + 0.2, T + 0.6, T + 0.68, 0, 0.48, ['back']); } }
  paint(B, 0.93); storey(BR, L, T, 0.6, [], 0.2); for (const f of [0, 1]) { paint(B, 0.94); const a = 0.6 + f * 3.8; storey(BR, L, a, f ? y1 : a + 3.8, at(L, n * 2, 0.8).map((s): Group => ({ c: s, w: 1.3, n: 1, y0: a + 0.9, y1: a + 2.7 })), 0.25, { lit: 0.3, blinds: 0.4, sill: 'stone' }); }
}
/** 330 W 34th, the J.C. Penney building (block 757 lot 66 and its street, 1926): over the shops the rest of a pale cut-stone base with two large arches; dark brown brick with corner
 *  blocks, a deep stone cornice at the twelfth floor with small arched windows between its brackets, a pale attic behind a balustrade */
export const penney330: Real = { out: 0.6, shopH: 4.6, shut: [1], calm: { 0: [17.5, 22.2], 2: [3.6, 8.2] }, far: () => ({ c: [0.17, 0.12, 0.09], rows: 17, cols: 12, y0: 8, y1: 72 }), draw: (c) => {
  const { k, L, H, lod, i, t } = c, B = [0.46, 0.56, 0.68] as V3, n = Math.max(3, Math.round(L / 2.75)), cs = at(L, n, 0.9), y1 = 8.2, y3 = H - 7.4, m = Math.round((y3 - y1) / 3.75), h = (y3 - y1) / m, mid = Math.round(m * 0.62), big = L > 24 && i !== 1 ? [i ? 5.9 : L - 6.45] : []; // one great entrance near each end of the front, clear of the shops' own doors
  if (i === 1) docks(c, -4.9, y1, B); else {
  paint(STONE, 0.96); const free = cs.filter((s) => big.every((b) => Math.abs(b - s) > 3.2)); { const cuts = big.length ? [0, big[0] - 2.6, big[0] + 2.6, L] : [0, L]; for (let q = 0; q + 1 < cuts.length; q++) { const a = cuts[q], b = cuts[q + 1]; paint(STONE, 0.96); if (big.length && q % 2) { storey(LS, b, 0, y1, [{ c: (a + b) / 2, w: 3.6, n: 3, y0: 0.05, y1: 6.8, arch: true }], 0.45, { lit: 0.5, whole: true }, 0, a); continue; } for (const f of [0, 1]) { paint(STONE, 0.96); storey(RU, b, f * 4.1, f ? y1 : 4.1, small(free.filter((s) => s > a + 0.7 && s < b - 0.7), 1.3, f * 4.1 + (f ? 0.8 : 1.15), f * 4.1 + 3.4), 0.3, { lit: 0.35 }, 0, a); } } } }
  for (const b of big) { // the entrance's foot, over the shop bay it takes the place of: jambs, bronze doors under a transom, a lantern each side
    const g = -4.9; paint(STONE, 0.9); for (const e of [-1, 1]) k.box(LS, b + e * 2.2 - 0.4, b + e * 2.2 + 0.4, g - 1.6, 0.05, 0, 0.24, ['back', 'bottom'], 1, 0.7); k.rgb = t.shopRGB(true, 0.37, 1.8, 13, 4.7); k.uvMap = (q, y) => [q - b, y - g]; k.wall('shopglass', b - 1.82, b + 1.82, g, 0.06, 0.13); k.rgb = null; k.uvMap = null; paint([0.3, 0.29, 0.27], 0.6); k.wall('stone', b - 1.82, b + 1.82, g - 1.6, g + 0.02, 0.13);
    if (lod < 2) { paint([0.1, 0.075, 0.045], 1); for (const q of [-1.8, -0.9, 0, 0.9, 1.8]) k.box('roofkit', b + q - 0.06, b + q + 0.06, g, 0.06, 0.13, 0.22, ['back', 'bottom'], 1, 0.8); for (const y of [g, g + 2.35, g + 3.6, -0.1]) k.box('roofkit', b - 1.82, b + 1.82, y, y + 0.16, 0.13, 0.21, ['back', 'left', 'right'], 1, 0.8); paint([0.45, 0.34, 0.15], 1); for (const q of [-1.02, -0.78, 0.78, 1.02]) k.box('roofkit', b + q - 0.025, b + q + 0.025, g + 0.85, g + 1.35, 0.22, 0.28, ['back']); for (const e of [-1, 1]) { paint([0.07, 0.055, 0.035], 1); k.box('roofkit', b + e * 2.2 - 0.17, b + e * 2.2 + 0.17, g + 3.05, g + 3.13, 0.24, 0.6, []); paint([0.95, 0.8, 0.55], 1); k.box('globe', b + e * 2.2 - 0.13, b + e * 2.2 + 0.13, g + 2.5, g + 3.05, 0.28, 0.54, ['top', 'bottom']); } }
  }
  for (let f = 0; f < m; f++) { const y = y1 + f * h, arch = f === mid; paint(arch ? STONE : B, 0.95); storey(arch ? LS : BR, L, y, y + h, small(cs, arch ? 1.05 : 1.2, y + 0.8, y + h - (arch ? 0.5 : 0.7), arch), 0.22, { lit: 0.25, blinds: 0.5, sill: f < 4 && lod === 0 ? 'stone' : null }); }
  paint(STONE, 0.96); storey(LS, L, y3, H, small(cs, 1.25, y3 + 1.3, y3 + 4.4), 0.25, { lit: 0.25 });
  if (lod < 2) { quoins(c, y1 + 0.4, y1 + mid * h - 0.3, STONE); quoins(c, y1 + (mid + 1) * h + 0.6, y3 - 0.3, STONE); const y = y1 + (mid + 1) * h; paint(PALE, 1); for (let q = 0; q <= n; q++) { const s = 0.9 + (q * (L - 1.8)) / n; k.box(LS, s - 0.2, s + 0.2, y - 1.9, y - 0.05, 0, 0.75, ['back', 'top'], 0.9, 0.45); } for (const b of big) archRing({ c: b, w: 3.6, n: 1, y0: 0, y1: 6.8, arch: true }, LS, 0.4, 0.14); for (let s = 0.3; s < L; s += 0.4) k.box(LS, s - 0.07, s + 0.07, y3 + 0.12, y3 + 0.85, 0.2, 0.34, ['top', 'bottom', 'back'], 1, 0.7); k.box(LS, 0, L, y3 + 0.85, y3 + 1.0, 0.14, 0.4, [], 1, 0.6); ledge(c, y - 0.1, 0.4, 0.95, PALE); }
  ledge(c, y1 - 0.3, 0.42, 0.4, PALE); ledge(c, y3 - 0.25, 0.37, 0.44, PALE); ledge(c, H - 0.6, 0.6, 0.6, PALE); streaks(c, y3 - 0.3, 7, 0.04); coping(c, STONE);
} };
/** its low wing beside it: pale banded stone, a balustrade */
export const wing336: Real = { out: 0.3, far: () => ({ c: [0.4, 0.375, 0.32], rows: 1, cols: 5, y1: 3.6 }), draw: (c) => {
  const { k, L, H, lod } = c; paint(PALE, 0.96); storey(RU, L, 0, H, at(L, Math.max(2, Math.round(L / 3.6)), 0.6).map((s): Group => ({ c: s, w: 2.2, n: 2, y0: 1.0, y1: H - 1.2 })), 0.3, { lit: 0.35 }); ledge(c, H - 0.4, 0.4, 0.3, PALE); paint(PALE, 1);
  if (lod < 2) for (let s = 0.25; s < L; s += 0.36) k.box(LS, s - 0.07, s + 0.07, H, H + 0.7, -0.3, -0.16, ['bottom', 'top'], 1, 0.7); k.box(LS, 0, L, H + 0.7, H + 0.86, -0.36, -0.1, [], 1, 0.6); if (lod === 2) k.wall(LS, 0, L, H, H + 0.7, -0.2);
} };

/** 408-430 Ninth Avenue (block 757 lot 1): two storeys of orange-tan brick, very wide dark windows upstairs, a pale line under the roof */
const NA: P2 = [-1123.9, -892.15], NB: P2 = [-1138.2, -892.15], NC: P2 = [-1137.99, -832.68], ND: P2 = [-1123.69, -832.68];
export const low408: Real = { h: 5.4, faces: [{ a: NA, b: NB }, { a: NB, b: NC }, { a: NC, b: ND }], lots: [{ a: ND, b: NA, from: 0 }], cut: { h: 16, ring: [...NB, ...NC, ...ND, -1123.86, -878.86, -1123.89, -888.86, ...NA] }, roofs: [{ r: [NB, NC, ND, NA], h: 5.4 }], far: (i) => ({ c: [0.36, 0.21, 0.13], rows: 1, cols: i === 1 ? 11 : 3, y1: 4.2 }), draw: (c) => {
  const { k, L, H, lod } = c, B = [1.05, 1.06, 1.15] as V3, n = Math.max(2, Math.round(L / 5.4)); paint(B, 0.96); storey(BR, L, 0, H, at(L, n, 0.7).map((s): Group => ({ c: s, w: (L - 1.4) / n - 0.9, n: 4, y0: 1.25, y1: 3.75 })), 0.22, { lit: 0.35, mull: 'paint' });
  if (lod < 2) { paint(PALE, 1); k.box(LS, 0, L, H - 0.85, H - 0.55, 0, 0.12, ['back'], 1, 0.5); k.box(LS, 0, L, 1.05, 1.2, 0, 0.1, ['back'], 1, 0.5); } streaks(c, H - 0.9, 1.4, 0.012); coping(c, [0.42, 0.4, 0.35]);
} };

/** 340 W 31st (block 754 lot 63, 1972): a parking garage: cars stand behind columns at the walk, over them a pale band and a screen of thin metal bars in ten bays,
 *  a tall sign of pale panels at its east end */
export const garage340: Real = { noShop: true, far: () => ({ c: [0.17, 0.165, 0.13] }), draw: (c) => {
  const { k, L, H, lod } = c, g = 3.5, y0 = 5.2, D = 2.1, n = 10, bay = L / n; foot(c, STONE, 0.05);
  paint([0.3, 0.29, 0.27], 0.6); k.wall('stone', 0, L, 0, g, -D); k.poly('stone', [[0, 0.02, 0], [L, 0.02, 0], [L, 0.02, -D], [0, 0.02, -D]], [0, 1, 0]); paint([0.4, 0.39, 0.36], 0.6); k.poly('stone', [[0, g, -D], [L, g, -D], [L, g, 0], [0, g, 0]], [0, -1, 0]);
  k.poly('stone', [[0, 0, 0], [0, 0, -D], [0, g, -D], [0, g, 0]], [1, 0, 0]); k.poly('stone', [[L, 0, -D], [L, 0, 0], [L, g, 0], [L, g, -D]], [-1, 0, 0]);
  paint(onStone(0.42, 0.4, 0.35), 0.8); for (let q = 0; q <= n; q += 2) { const s = Math.min(L - 0.3, Math.max(0.3, q * bay)); k.box('stone', s - 0.3, s + 0.3, 0, g, -0.65, -0.05, ['top', 'bottom'], 1, 0.6); }
  paint(onStone(0.5, 0.45, 0.35), 1); k.box(LS, 0, L, g, y0, -0.02, 0.18, ['back'], 1, 0.5); paint([0.062, 0.06, 0.046], 1); k.wall('paint', 0, L, y0, H, 0);
  if (lod < 2) { paint([0.13, 0.125, 0.095], 1); for (let f = 1; f < 7; f++) { const y = y0 + (f * (H - y0)) / 7; k.wall('paint', 0, L, y - 0.35, y, 0.01); } paint([0.19, 0.18, 0.13], 1); const st = lod ? 0.7 : 0.35; for (let s = st / 2; s < L; s += st) k.box('paint', s - 0.03, s + 0.03, y0, H, 0.1, 0.14, ['back', 'top', 'bottom'], 1, 0.8); paint([0.4, 0.37, 0.26], 1); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.07, Math.max(0.07, q * bay)); k.box('paint', s - 0.07, s + 0.07, y0, H, 0.08, 0.26, ['back', 'top', 'bottom'], 1, 0.6); } for (let q = 0; q <= 7; q++) k.box('paint', 0, L, y0 + (q * (H - y0)) / 7 - 0.05, y0 + (q * (H - y0)) / 7 + 0.05, 0.08, 0.2, ['back'], 1, 0.6); }
  upright(c, 1.1, y0 + 0.6, H - 0.6, 'PARKING', [0.2, 0.2, 0.18], [0.62, 0.61, 0.55], [0.4, 0.035, 0.03], 1.1); coping(c, [0.3, 0.29, 0.26]);
} };

export const NINTH34: Record<number, Real> = { 1765: center311, 311: bands333, 920010: temple347, 429: church325, 957: sloane356, 1069: penney330, 2514: wing336, 74: low408, 3042: garage340 };
