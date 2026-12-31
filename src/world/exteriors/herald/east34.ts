/**
 * W 34th St from Sixth to Fifth, both sides, over the shops: after the city's tax photographs of blocks 836 (north) and 835 (south), 1983 to 1988
 * (docs/refs/exteriors.md), and building research 1's records. Shape, storeys, bays and wall from the picture; no shop names. GUESS marks what no picture
 * settles for 1974. The Hotel McAlpin is mcalpin.ts, the Empire State Building and Fifth Avenue's corners are exteriors 6's.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { rowSpec, type RowPrev } from '../rowKit';
import { EAST34_FRONTS } from './east34Fronts';
import { letters, lettersWidth } from '../props';
import { archRing, paint, storey, type Group } from './mercys';
import { SOUTH35, SOUTH35_FRONTS } from './south35';
import { at, bracketed, coping, fins112, lights, METAL, onBuff, onPaint, onStone, split, sq, streaks, type C, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const BP: MatKey = 'brick_paint', LS: MatKey = 'limestone_smooth', BU: MatKey = 'terracotta_buff', SH = 4.5;
const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

/** a masonry grid: `rows` storeys of `h` from y0, `n` bays between piers, each opening of `lights` sashes */
interface Grid { y0: number; h: number; rows: number; n: number; fill: number; lights: number; e: number; sill: number; head: number; M: MatKey; W: V3; F: V3; pier?: number; band?: boolean; lit?: number }
function grid(c: C, g: Grid) {
  const { k, L, lod } = c, b = (L - 2 * g.e) / g.n, cs = Array.from({ length: g.n }, (_, q) => g.e + (q + 0.5) * b);
  for (let f = 0; f < g.rows; f++) { const y = g.y0 + f * g.h; paint(g.W, 0.95); storey(g.M, L, y, y + g.h, cs.map((s): Group => ({ c: s, w: b * g.fill, n: g.lights, y0: y + g.sill, y1: y + g.h - g.head })), 0.24, { lit: g.lit ?? 0.25, blinds: 0.5, mull: 'paint', sill: !g.band && lod === 0 ? 'stone' : null });
    if (g.band && lod < 2) { paint(g.F, 1); k.box(g.M, 0, L, y - 0.1, y + 0.12, 0, 0.12, ['back'], 1, 0.4); } }
  if (g.pier && lod < 2) for (let q = 0; q <= g.n; q++) { const w = g.pier, s = Math.min(L - w, Math.max(w, g.e + q * b)); paint(g.F, 1); k.box(g.M, s - w, s + w, g.y0, g.y0 + g.rows * g.h, 0, 0.17, ['back', 'top', 'bottom'], 1, 0.8); }
}
/** a blank facing of big panels */
function facing({ k, L, lod }: C, y0: number, y1: number, c: V3, w: number, h: number, d = 0.06) { paint(c, 0.95); k.box('paint', 0, L, y0, y1, 0, d, ['back'], 1, 0.6); if (lod < 2) { paint([c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], 1); for (let s = w; s < L - 0.2; s += w) k.wall('paint', s - 0.01, s + 0.01, y0, y1, d + 0.004); for (let y = y0 + h; y < y1 - 0.2; y += h) k.wall('paint', 0, L, y - 0.01, y + 0.01, d + 0.004); } }

/** Nos. 43-45 (lot 7, 1907): cream-white, seen in full sun: a wide window under a low pediment, a floor of six windows between ledges, five floors with a single window at
 *  each end and a group of two, three and two between, six windows under a bracketed balcony, two more floors, a ledge, small square windows, a thin cap */
const n43: Real = { out: 0.35, faces: [{ a: [-270.87, -923.6], b: [-255.79, -923.65] }, { a: [-261.26, -983.9], b: [-270.4, -983.87] }], far: () => ({ c: [0.47, 0.44, 0.36], rows: 11, cols: 7 }), draw: (c) => {
  const { k, L, H, lod, i } = c, W = onStone(0.5, 0.47, 0.385), F = onStone(0.55, 0.515, 0.425), h = (H - 0.6) / 11, e = Math.min(1.5, L * 0.1), m = L / 2;
  const six = (y: number, y0: number, y1: number, w = 1.15): Group[] => [e, ...(L > 12 ? [-3.15, -1.05, 1.05, 3.15].map((q) => m + q) : [m]), L - e].map((s) => ({ c: s, w, n: 1, y0: y + y0, y1: y + y1 }));
  const trio = (y: number): Group[] => (L > 12 ? [{ c: e, w: 1.05, n: 1 }, { c: m - 3.35, w: 2.1, n: 2 }, { c: m, w: 3.2, n: 3 }, { c: m + 3.35, w: 2.1, n: 2 }, { c: L - e, w: 1.05, n: 1 }] : [{ c: e, w: 1.05, n: 1 }, { c: m, w: L - 2 * e - 2.2, n: 3 }, { c: L - e, w: 1.05, n: 1 }]).map((g) => ({ ...g, y0: y + 0.8, y1: y + h - 0.55 }));
  for (let f = 0; f < 11; f++) { const y = f * h; paint(W, 0.97); storey(LS, L, y, f === 10 ? H : y + h, f === 0 ? [{ c: e + 0.6, w: 1.4, n: 1, y0: 1.7, y1: h - 0.6 }, { c: m, w: L > 12 ? 6.2 : 3, n: L > 12 ? 4 : 2, y0: 1.7, y1: h - 0.6 }, { c: L - e - 0.6, w: 1.4, n: 1, y0: 1.7, y1: h - 0.6 }] : f === 1 || f === 7 ? six(y, 0.75, h - 0.75) : f === 10 ? six(y, 1.0, 2.05, 0.95) : trio(y), 0.28, { lit: 0.25, blinds: 0.45, mull: LS, sill: f > 1 && f < 7 && lod === 0 ? LS : null }); }
  if (lod < 2) { paint(F, 1); for (const [f, p] of [[1, 0.28], [2, 0.42], [10, 0.4]] as const) k.box(LS, 0, L, f * h - 0.16, f * h + 0.16, 0, p, ['back'], 1, 0.35);
    // the balcony on its brackets
    const y = 8 * h; for (let q = 0; q <= 7; q++) { const s = 0.5 + (q * (L - 1)) / 7; k.box(LS, s - 0.17, s + 0.17, y - 0.95, y - 0.1, 0, 0.7, ['back', 'top'], 1, 0.4); } k.box(LS, 0.2, L - 0.2, y - 0.1, y + 0.14, 0, 0.95, ['back'], 1, 0.35); k.box(LS, 0.25, L - 0.25, y + 0.14, y + 0.62, 0.78, 0.92, [], 1, 0.7);
    // slim strips up the shaft beside the end windows
    for (const s of [e + 1.08, L - e - 1.08]) k.box(LS, s - 0.14, s + 0.14, 2 * h + 0.16, 7 * h, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.7);
    if (i === 0) { const P: V3[] = [[1.6, 0.75, 0.2], [L - 1.6, 0.75, 0.2], [m, 1.42, 0.2]]; k.poly(LS, P, [0, 0, 1], 0.95); for (const e2 of [0, 1]) { const a = P[e2 ? 1 : 0], b = P[2], q: V3[] = [[a[0], a[1], 0], [a[0], a[1], 0.34], [b[0], b[1], 0.34], [b[0], b[1], 0]]; const t: V3[] = [[a[0], a[1] - 0.16, 0.34], [b[0], b[1] - 0.16, 0.34], [b[0], b[1], 0.34], [a[0], a[1], 0.34]]; k.poly(LS, e2 ? q : [...q].reverse(), [0, 1, 0]); k.poly(LS, e2 ? [...t].reverse() : t, [0, 0, 1]); } }
  }
  paint(F, 1); k.box(LS, 0, L, H - 0.35, H + 0.1, -0.35, 0.35, [], 1, 0.35); streaks(c, 7 * h, 4, 0.012); streaks(c, 2 * h - 0.2, 2, 0.012);
} };

/** No. 41 (lot 9): a cream frame round a tall dark panel of glass and metal, a dark blank facing under it. Altered in 1982 by the records: GUESS for 1974 */
const n41: Real = { far: () => ({ c: [0.3, 0.29, 0.25], rows: 5, cols: 2, y0: 7 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.52, 0.49, 0.41), e = 1.15, y0 = 7.1, y1 = H - 1.5, h = (y1 - y0) / 5; facing(c, 0, 6.4, [0.088, 0.081, 0.073], 1.6, 1.6); paint(W, 1); k.wall(LS, 0, L, 6.4, y0); k.wall(LS, 0, L, y1, H); for (const s of [0, L - e]) k.wall(LS, s, s + e, y0, y1);
  for (let f = 0; f < 5; f++) { const y = y0 + f * h; paint([0.055, 0.051, 0.047], 1); k.wall('paint', e, L - e, y, y + (f % 2 ? h : 1.3)); if (!(f % 2)) lights(c, e, L - e, y + 1.3, y + h, 5, 0, [0.12, 0.12, 0.12], 0.3); }
  if (lod < 2) { paint(W, 1); for (const s of [e - 0.18, L - e]) k.box(LS, s, s + 0.18, y0, y1, 0, 0.16, ['back'], 1, 0.6); k.box(LS, e, L - e, y1, y1 + 0.2, 0, 0.16, ['back', 'left', 'right'], 1, 0.4); k.box(LS, 0, L, 6.35, 6.6, 0, 0.22, ['back'], 1, 0.4); } streaks(c, H, 3, 0.012); coping(c, W);
} };

/** No. 31 (lot 10, 1912): pale tan masonry (building research 1, sure: it only looked dark because the sun falls along it), broad piers, three lights a bay, a ledge over the two lowest floors, a rich top storey under a deep cornice; its lower
 *  east wing alike */
const n31 = (rows: number, n: number): Real => ({ out: 1.1, far: (i) => ({ c: [0.36, 0.315, 0.245], rows: rows + 1, cols: i ? n * 2 : n * 2, y0: 4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.4, 0.35, 0.27), F = onBuff(0.45, 0.4, 0.315), bays = Math.max(2, Math.round(L / 4.7)), y0 = 4.4, top = H - 1.9, h = (top - y0) / (rows + 1);
  facing(c, 0, 3.6, [0.3, 0.29, 0.26], 2.4, 3.6, 0.1); paint(W, 1); k.wall(BU, 0, L, 3.6, y0); k.box(BU, 0, L, 3.9, 4.4, 0, 0.5, ['back'], 1, 0.35);
  grid(c, { y0, h, rows: rows + 1, n: bays, fill: 0.78, lights: 3, e: 0.5, sill: 0.8, head: 0.5, M: BU, W, F, pier: 0.4, band: true });
  if (lod < 2) { const y = y0 + rows * h, b = (L - 1) / bays; paint(F, 1); k.box(BU, 0, L, y - 0.35, y + 0.1, 0, 0.4, ['back'], 1, 0.35); for (let q = 0; q <= bays; q++) { const s = Math.min(L - 0.45, Math.max(0.45, 0.5 + q * b)); k.box(BU, s - 0.3, s + 0.3, y + 0.5, y + h - 0.4, 0.17, 0.32, ['back'], 1, 0.6); k.lathe(BU, [s, y + h - 0.1, 0.3], [0, 0, 1], [[0.3, 0], [0.24, 0.12], [0, 0.16]], 8, [false, false]); } }
  bracketed(c, 1.9, 1.1, [0.34, 0.3, 0.235], 1.15); streaks(c, top, 6, 0.012);
} });

/** No. 29 (lot 15): a tower one house wide: two dark lower floors, eight of light masonry with three windows, a dark two-storey top under a cornice */
const X29 = -204.3, H29 = 45.7 - SH - 0.3, H25 = 19.8 - SH - 0.3, X23 = -188.8;
const n29: Real = { shopH: SH, h: H29, out: 0.7, faces: [{ a: [-211.23, -923.79], b: [X29, -923.82] }, { a: [X29, -923.82], b: [X29, -951.4] }, { a: [-211.4, -951.4], b: [-211.23, -923.79] }], lots: [{ a: [X29, -951.4], b: [-211.4, -951.4], from: 0 }], box: { x0: -211.4, x1: X29, z0: -951.4, z1: -923.8, street: 's' }, cut: { h: 48, ring: rect(-211.45, X29, -953.65, -923.79).flat() }, roofs: [{ r: rect(-211.35, X29, -951.4, -923.8), h: H29 }],
  far: (i) => (i ? { c: [0.44, 0.42, 0.37] } : { c: [0.38, 0.35, 0.29], rows: 11, cols: 3, y0: 3.4, y1: 39 }), draw: (c) => {
    if (c.i) { // the long side walls, plain light plaster over brick with a few windows up their middle (its photograph, and No. 21's)
      const { L: l, H: t } = c, P = onPaint(0.47, 0.45, 0.395); for (let y = 0, f = 0; y < t; y += 3.9, f++) { const z = Math.min(t, y + 3.9); paint(P, 0.95); storey(BP, l, y, z, z - y > 3.5 && f > 3 ? sq([l * 0.38, l * 0.62], 0.9, y + 1.1, y + 2.7) : [], 0.16, { lit: 0.2, blinds: 0.5, sill: 'stone' }); } streaks(c, t, 7, 0.012); coping(c, P); return; }
    const { k, L, H } = c, W = onStone(0.44, 0.405, 0.335), D = onPaint(0.09, 0.08, 0.07), y0 = 4.0, y2 = H - 8.6, h = (y2 - y0) / 8, cs = at(L, 3, 0.5);
    paint(D, 0.95); storey(BP, L, 0, 3.7, [{ c: L / 2, w: L - 1.2, n: 3, y0: 1.1, y1: 3.0 }], 0.2, { lit: 0.35, mull: 'paint' }); paint(W, 1); k.wall(LS, 0, L, 3.7, y0); k.box(LS, 0, L, 3.7, y0, 0, 0.22, ['back'], 1, 0.4);
    for (let f = 0; f < 8; f++) { const y = y0 + f * h; paint(W, 0.95); storey(LS, L, y, y + h, sq(cs, 1.2, y + 0.75, y + h - 0.65), 0.2, { lit: 0.25, blinds: 0.5, sill: 'stone' }); }
    for (const f of [0, 1]) { const y = y2 + f * 3.5; paint(D, 0.95); storey(BP, L, y, y + 3.5, sq(cs, 1.35, y + 0.65, y + 2.95), 0.25, { lit: 0.25 }); } paint(D, 1); k.box(BP, 0, L, y2 - 0.1, y2 + 0.25, 0, 0.35, ['back'], 1, 0.4); bracketed(c, 1.6, 0.7, [0.08, 0.07, 0.06], 0.8);
  } };
/** Nos. 21-23 (lot 18): soot-black, three bays between strong piers, a heavy cornice, big enamel boards over the second floor (their words are ours) */
const n21: Real = { shopH: SH, h: 18.9 - SH - 0.3, out: 0.7, faces: [{ a: [X23, -923.86], b: [-173.31, -923.91] }], lots: [{ a: [-173.31, -923.91], b: [-173.5, -947.6], from: 0 }, { a: [-173.5, -947.6], b: [-181.4, -947.6], from: 0 }, { a: [-181.4, -947.6], b: [-181.44, -953.67], from: 0 }, { a: [-181.44, -953.67], b: [X23, -953.65], from: 0 }],
  roofs: [{ r: [[X23, -923.86], [-173.31, -923.91], [-173.45, -947.5], [-181.4, -947.5], [-181.44, -953.67], [X23, -953.65]], h: 18.9 - SH - 0.3 }], far: () => ({ c: [0.07, 0.064, 0.058], rows: 3, cols: 6, y0: 3.4, y1: 12.6 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onPaint(0.07, 0.063, 0.056), F = onPaint(0.09, 0.08, 0.07), y0 = 3.9; paint(W, 0.95); k.wall(BP, 0, L, 0, y0);
    const b = L / 3; for (let q = 0; q < 3; q++) { const red = q % 2 === 0; paint(red ? [0.36, 0.045, 0.03] : [0.52, 0.5, 0.45], 1); k.box('roofkit', q * b + 0.35, (q + 1) * b - 0.35, 0.95, 3.6, 0, 0.16, ['back'], 1, 0.7); (([['SHIRTS', 'TIES'], ['RAINCOATS', 'UMBRELLAS'], ['HATS', 'GLOVES']] as const)[q]).forEach((t, r) => { const h = Math.min(0.85, (0.85 * (b - 1.3)) / lettersWidth(t, 0.85, 0.1)); paint(red ? [0.6, 0.57, 0.5] : [0.36, 0.045, 0.03], 1); letters(k, 'roofkit', t, (q + 0.5) * b, 2.4 - r * 1.15, 0.165, h, 0.03, lod ? 2 : 0, 0.1); }); }
    grid(c, { y0, h: (H - 1.4 - y0) / 3, rows: 3, n: 3, fill: 0.76, lights: 4, e: 0.35, sill: 0.6, head: 0.45, M: BP, W, F, pier: 0.42, band: true }); if (lod < 2) { paint(F, 1); k.box(BP, 0, L, 3.65, 3.95, 0, 0.24, ['back'], 1, 0.4); } bracketed(c, 1.4, 0.7, [0.06, 0.055, 0.05], 0.8);
  } };
/** Nos. 25-27 (lot 16): gray-tan, three floors of six windows between slim piers with paneled spandrels, a plain attic with a low shaped parapet */
const n25: Real = { shopH: SH, h: H25, roofs: [{ r: rect(X29, X23, -953.6, -923.85), h: H25 }],
  far: () => ({ c: [0.31, 0.285, 0.235], rows: 4, cols: 6, y1: 12.6 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onStone(0.33, 0.3, 0.245), F = onStone(0.37, 0.34, 0.28), y0 = 3.4, h = (H - 2.1 - y0) / 3; paint(W, 0.95); storey(LS, L, 0, y0, [{ c: L / 2, w: 7.5, n: 5, y0: 1.2, y1: 2.8 }], 0.2, { lit: 0.35, mull: 'paint' });
    grid(c, { y0, h, rows: 3, n: 6, fill: 0.74, lights: 1, e: 0.5, sill: 0.85, head: 0.35, M: LS, W, F, pier: 0.19 }); paint(W, 0.97); k.wall(LS, 0, L, H - 2.1, H);
    if (lod < 2) { const b = (L - 1) / 6; for (let f = 0; f < 3; f++) for (let q = 0; q < 6; q++) { paint(onStone(0.26, 0.235, 0.19), 1); k.wall(LS, 0.5 + q * b + 0.4, 0.5 + (q + 1) * b - 0.4, y0 + f * h + 0.2, y0 + f * h + 0.68, 0.01); } paint(F, 1); k.box(LS, 0, L, y0 - 0.15, y0 + 0.1, 0, 0.2, ['back'], 1, 0.4); k.box(LS, 0, L, H - 2.1, H - 1.9, 0, 0.16, ['back'], 1, 0.4); }
    paint(F, 1); k.box(LS, L * 0.33, L * 0.67, H, H + 0.5, -0.35, 0.05, ['bottom'], 1, 0.8); k.box(LS, L * 0.28, L * 0.72, H, H + 0.25, -0.34, 0.04, ['bottom'], 1, 0.8); streaks(c, H, 2, 0.02); coping(c, F);
  } };

/** Nos. 17-19 (lot 20, 1907): light gray masonry, a flat grid of single windows, a band over the lower floors; a blank facing over the shops */
const n17: Real = { out: 0.3, far: (i) => ({ c: [0.36, 0.34, 0.29], rows: 12, cols: i ? 8 : 9, y0: 4.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.38, 0.355, 0.3), F = onStone(0.43, 0.4, 0.34), y0 = 4.6, top = H - 1.4, h = (top - y0) / 12; facing(c, 0, 4.0, [0.35, 0.335, 0.3], 1.9, 2, 0.08); paint(W, 1); k.wall(LS, 0, L, 4.0, y0);
  grid(c, { y0, h, rows: 12, n: Math.round(L / 2.75), fill: 0.47, lights: 1, e: 0.7, sill: 0.8, head: 0.7, M: LS, W, F }); paint(W, 1); k.wall(LS, 0, L, top, H); if (lod < 2) { paint(F, 1); for (const y of [y0 - 0.2, y0 + 2 * h - 0.1, y0 + 11 * h - 0.1]) k.box(LS, 0, L, y, y + 0.3, 0, 0.25, ['back'], 1, 0.4); k.box(LS, 0, L, H - 0.45, H, 0, 0.3, ['back'], 1, 0.4); } streaks(c, top, 6, 0.012); coping(c, F);
} };
/** No. 15 (condo lot, 1907): light masonry, wide groups of narrow lights between plain piers */
const n15: Real = { out: 0.45, far: () => ({ c: [0.36, 0.335, 0.28], rows: 7, cols: 6, y1: 27 }), draw: (c) => {
  const { L, H } = c, W = onStone(0.39, 0.36, 0.3), F = onStone(0.43, 0.4, 0.335), top = H - 1.2; grid(c, { y0: 0, h: top / 7, rows: 7, n: 3, fill: 0.8, lights: 4, e: 0.5, sill: 1.1, head: 0.45, M: LS, W, F, pier: 0.42 }); bracketed(c, 1.2, 0.45, [0.36, 0.335, 0.28], 0.9); streaks(c, top, 4, 0.012); void L;
} };
/** No. 11 (lot 25): a narrow stone front: a glazed second floor under a small balustrade, a tall arched blank panel with one dark strip of glass, three small windows on
 *  top. Whether the panel is a later facing is not known: GUESS */
const n11: Real = { out: 0.5, far: () => ({ c: [0.38, 0.355, 0.3], rows: 1, cols: 3, y0: 14, y1: 16.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.41, 0.385, 0.325), F = onStone(0.46, 0.43, 0.365), y0 = 3.6, y2 = H - 4.1, m = L / 2; paint(W, 0.96); storey(LS, L, 0, y0, [{ c: m, w: L - 1.2, n: 4, y0: 1.0, y1: 3.1 }], 0.25, { lit: 0.45, mull: 'paint' });
  storey(LS, L, y0, y2, [{ c: m, w: 1.5, n: 1, y0: y0 + 0.9, y1: y2 - 1.7 }], 0.2, { lit: 0.1, blinds: 0 }); storey(LS, L, y2, H, sq([m - 1.7, m, m + 1.7], 1.05, y2 + 0.8, y2 + 2.1), 0.2, { lit: 0.3, sill: 'stone' });
  if (lod < 2) { paint(F, 1); k.box(LS, 0, L, y0 - 0.1, y0 + 0.12, 0, 0.4, ['back'], 1, 0.4); k.box(LS, 0.4, L - 0.4, y0 + 0.62, y0 + 0.74, 0.22, 0.38, ['left', 'right'], 1, 0.5); for (let s = 0.55; s < L - 0.4; s += 0.36) k.box(LS, s - 0.06, s + 0.06, y0 + 0.12, y0 + 0.62, 0.25, 0.36, ['top', 'bottom'], 1, 0.7);
    const N = 10, a: V3[] = [], b: V3[] = [], u: V3[] = []; for (let i = 0; i <= N; i++) { const q = -1 + (2 * i) / N, y = y2 - 1.35 + 0.75 * (1 - q * q); a.push([m + q * (L / 2 - 0.75), y, 0.12]); b.push([m + q * (L / 2 - 0.55), y + 0.24, 0.12]); u.push([m + q * (L / 2 - 0.55), y + 0.24, 0]); } k.strip(LS, a, b); k.strip(LS, u, b, true); for (const s of [0.55, L - 0.75]) k.box(LS, s, s + 0.2, y0 + 0.9, y2 - 1.35, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.7);
    k.box(LS, 0, L, y2 - 0.1, y2 + 0.18, 0, 0.2, ['back'], 1, 0.4); }
  bracketed(c, 0.9, 0.5, [0.38, 0.355, 0.3], 0.7); streaks(c, y2 - 1.5, 3, 0.012);
} };
/** No. 7 (lot 26, 1910): a wide block of light stone, sooted (building research 1, grade B: pictures of 1930 and the 1980s, dark there only from shade), about seventeen windows wide, a close grid of windows with a thin band at every floor, a deep cornice; a long blank gray facing over the shops: GUESS */
const n7: Real = { out: 1.0, far: (i) => ({ c: [0.4, 0.37, 0.31], rows: 9, cols: i === 1 ? 17 : 21, y0: 7.5, y1: 40 }), draw: (c) => {
  const { k, L, H } = c, W = onBuff(0.44, 0.405, 0.34), F = onBuff(0.49, 0.455, 0.385), y0 = 7.6, top = H - 1.7; facing(c, 0, 7.0, [0.2, 0.19, 0.17], 1.5, 1.4, 0.12); paint(W, 1); k.wall(BU, 0, L, 7.0, y0);
  grid(c, { y0, h: (top - y0) / 9, rows: 9, n: Math.max(2, Math.round(L / 2.65)), fill: 0.52, lights: 1, e: 0.6, sill: 0.8, head: 0.6, M: BU, W, F, band: true }); bracketed(c, 1.7, 1.0, [0.38, 0.35, 0.295], 1.0); streaks(c, top, 6, 0.012);
} };

/** Nos. 22-26, south side (lot 56, 1937): dark brick, wide dark strips of windows, plain spandrels, a flat top */
const s22: Real = { far: () => ({ c: [0.09, 0.083, 0.077], rows: 5, cols: 4, y1: 17 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.095, 0.086, 0.08), h = (H - 0.9) / 5; for (let f = 0; f < 5; f++) { const y = f * h; paint(W, 0.95); storey(BP, L, y, f === 4 ? H : y + h, at(L, Math.max(1, Math.round(L / 6.5)), 0.5).map((s): Group => ({ c: s, w: (L - 1) / Math.max(1, Math.round(L / 6.5)) - 0.55, n: 4, y0: y + (f ? 1.05 : 1.25), y1: y + h - 0.45 })), 0.16, { lit: 0.3, blinds: 0.4, mull: 'paint' }); if (lod < 2) { paint(onPaint(0.12, 0.11, 0.1), 1); k.box(BP, 0, L, y + h - 0.42, y + h - 0.3, 0, 0.06, ['back'], 1, 0.6); } } streaks(c, H, 2, 0.012); coping(c, METAL);
} };
/** No. 36 (lot 63): glass from strip to strip, heavy dark metal bands, a terrace of old ironwork on the roof */
const s36: Real = { out: 0.35, far: () => ({ c: [0.16, 0.155, 0.145], rows: 3, cols: 2, y1: 11.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.46, 0.44, 0.39), D: V3 = [0.06, 0.058, 0.055], e = 0.85, h = (H - 0.8) / 3; paint(W, 0.95); for (const s of [0, L - e]) k.box(LS, s, s + e, 0, H, 0, 0.12, ['back'], 1, 0.7);
  for (let f = 0; f < 3; f++) { const y = f * h; paint(D, 1); k.wall('paint', e, L - e, y, y + 1.05); lights(c, e, L - e, y + 1.05, y + h, 4, 0, D, 0.5, y + h - 0.8); if (lod < 2) { paint(D, 1); k.box('paint', e, L - e, y + h - 0.22, y + h + 0.16, 0, 0.26, ['back'], 1, 0.4); } } paint(D, 1); k.box('paint', e, L - e, H - 0.8, H, 0, 0.35, ['back'], 1, 0.4); coping(c, D);
  if (lod < 2) { paint([0.09, 0.11, 0.1], 1); for (let s = 0.4; s <= L - 0.4; s += (L - 0.8) / 8) k.bar('iron', [s, H + 0.2, -0.3], [s, H + 1.35, -0.3], 0.035); for (const y of [0.6, 1.35]) k.bar('iron', [0.4, H + y, -0.3], [L - 0.4, H + y, -0.3], 0.04); }
} };
/** No. 38 (lot 64): dark panels from the second floor to the roof, no window, white sign letters on them (the photograph of c. 1982-1987 has the trade word SHOES).
 *  Altered 1987 by the records, the date of panels and letters not known: GUESS */
const s38: Real = { far: () => ({ c: [0.075, 0.073, 0.072] }), draw: (c) => { const { k, L, H, lod } = c; facing(c, 0, H, [0.082, 0.075, 0.068], 0.95, 3.4, 0.05); streaks(c, H, 3, 0.06); if (lod < 2) { const h = Math.min(1.1, (L * 0.62) / lettersWidth('SHOES', 1, 0.14)); paint([0.62, 0.6, 0.55], 1); letters(k, 'paint', 'SHOES', L / 2, H * 0.62, 0.06, h, 0.07, lod, 0.14); } coping(c, [0.2, 0.2, 0.19]); } };
/** Nos. 40-42 (lot 65): brown-gray stone, two tall floors of three metal windows with a dark panel between their halves, a plain attic */
const s40: Real = { faces: [{ a: [-232.72, -893.13], b: [-247.91, -893.11] }], far: () => ({ c: [0.27, 0.235, 0.19], rows: 2, cols: 3, y1: 13.5 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.285, 0.25, 0.2), F = onStone(0.33, 0.29, 0.235), cs = at(L, 3, 0.7), a = H - 2.7, y1 = a * 0.49;
  for (const [y0, y] of [[0, y1], [y1, a]]) { const lo = y0 + (y0 ? 0.7 : 1.15), hi = y - 0.6; paint(W, 0.95); storey(LS, L, y0, y, cs.map((s): Group => ({ c: s, w: 3.0, n: 3, y0: lo, y1: hi })), 0.3, { lit: 0.35, blinds: 0.15, mull: 'paint' }); if (lod < 2) for (const s of cs) { const m = (lo + hi) / 2; paint([0.06, 0.058, 0.055], 1); k.box('paint', s - 1.5, s + 1.5, m - 0.35, m + 0.35, -0.3, -0.16, ['back', 'left', 'right'], 1, 0.6); for (const q of [lo + (m - lo) * 0.45, m + (hi - m) * 0.55]) k.box('paint', s - 1.5, s + 1.5, q - 0.03, q + 0.03, -0.3, -0.24, ['back', 'left', 'right']); } }
  paint(W, 0.97); k.wall(LS, 0, L, a, H); if (lod < 2) { paint(F, 1); k.box(LS, 0, L, y1 - 0.15, y1 + 0.12, 0, 0.16, ['back'], 1, 0.4); k.box(LS, 0, L, a - 0.05, a + 0.1, 0, 0.08, ['back'], 1, 0.5); } streaks(c, H, 2.5, 0.012); coping(c, F);
} };
/** No. 44 (lot 67): a narrow ornate front: a projecting band of windows, a floor behind a sign, three tall arches between slim columns under a cornice */
const s44: Real = { out: 0.4, faces: [{ a: [-247.91, -893.11], b: [-255.6, -893.1] }], far: () => ({ c: [0.3, 0.265, 0.2], rows: 3, cols: 3, y1: 13 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.32, 0.285, 0.215), F = onStone(0.38, 0.34, 0.26), y1 = 3.9, y2 = 7.2, top = H - 1.0, cs = at(L, 3, 0.85); paint(W, 0.95); storey(LS, L, 0, y1, [{ c: L / 2, w: L - 1.3, n: 5, y0: 1.3, y1: 3.2 }], 0.12, { lit: 0.4, mull: 'paint' });
  k.box(LS, 0.5, L - 0.5, 0.95, 1.3, 0, 0.35, ['back'], 1, 0.4); k.box(LS, 0.5, L - 0.5, 3.2, 3.55, 0, 0.4, ['back'], 1, 0.4); paint(W, 0.9); k.wall(LS, 0, L, y1, y2); paint([0.1, 0.095, 0.09], 1); k.box('roofkit', 0.7, L - 0.7, y1 + 0.5, y2 - 0.55, 0, 0.12, ['back'], 1, 0.7);
  paint(W, 0.95); const gs = cs.map((s): Group => ({ c: s, w: 1.35, n: 1, y0: y2 + 0.6, y1: top - 0.55, arch: true })); storey(LS, L, y2, top, gs, 0.3, { lit: 0.35, blinds: 0.3 }); for (const g of gs) { paint(F, 1); archRing(g, LS, 0.18, 0.1); }
  if (lod < 2) { paint(F, 1); const b = (L - 1.7) / 3; for (let q = 0; q <= 3; q++) k.lathe(LS, [0.85 + q * b, y2 + 0.6, 0.14], [0, 1, 0], [[0.15, 0], [0.11, 0.15], [0.1, top - y2 - 2.1], [0.16, top - y2 - 1.85]], lod ? 6 : 10, [false, false]); k.box(LS, 0, L, y2 + 0.25, y2 + 0.6, 0, 0.32, ['back'], 1, 0.4); } bracketed(c, 1.0, 0.4, [0.3, 0.265, 0.2], 0.6);
} };

const REAL: Record<number, Real> = { 2447: n43, 2716: n41, 2871: n31(8, 6), 1528: n31(3, 2), 626: n29, 940002: n25, 112: n21, 977: n17, 285: n15, 2241: n11, 1130: n7, 616: fins112(true), 1643: s22, 2062: s22, 2455: s36, 3191: s38, 818: s40, 1793: s44, ...SOUTH35 };
const ROW: Record<string, number[]> = { w34_e1: [2447, 2716, 2871, 1528], w34_e2: [626, 940002, 112], w34_e3: [977, 285, 2241], w34_e4: [1130, 616], w34_es1: [1643, 2062], w34_es2: [2455, 3191, 818, 1793], w35_s: [1321, 1885, 624] };
const specs: BuildingSpec[] = []; { let prev: RowPrev | undefined; for (const id of Object.values(ROW).flat()) { const r = rowSpec([...EAST34_FRONTS, ...SOUTH35_FRONTS].find((q) => q.id === id)!, prev); prev = r; specs.push(...split(r.spec, REAL[id])); } }
export const EAST34: Record<string, BuildingSpec> = Object.fromEntries(specs.map((s) => [s.id, s]));
export const EAST34_GROUPS: Record<string, string[]> = Object.fromEntries(Object.entries(ROW).map(([k, ids]) => [k, ids.flatMap((id) => [`row${id}`, `row${id}_up`, `row${id}_low`]).filter((q) => EAST34[q])]));
