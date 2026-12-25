/** Sixth Avenue at W 22nd to W 24th (records: building research 2, blocks 798 and 799; research 1, block 825; one 1980s photograph of the city's each, confidence C, 727 Sixth B).
 *  The old McCreery store across W 23rd waits for its outline. */
import type { BuildingSpec, FaceSpec } from '../facade';
import { cornice, paint, ring, soot, wallWith, win, type P2, type V3, type Win } from './parts';
import { coping, drawn, shops, sills } from './pending';
import { house, onBrick, up } from './w23south';

const DARK: V3 = [0.06, 0.055, 0.05], X = -343.8;

/** 695-707 Sixth, Ehrich Brothers, 1889 and 1894: five storeys of cast iron, three windows a bay between pilasters, round heads on the fourth, a low fifth under a deep bracketed cornice.
 *  Pale paint at the W 22nd corner, dark along the rest, as in the 1980s */
const PALE: V3 = [0.36, 0.35, 0.315], GRIM: V3 = [0.1, 0.092, 0.082];
const EHRICH = drawn(1924, '695-707 Sixth Avenue', 25.1, [[[-406.52, 44.24], [-343.61, 44.21]], [[-343.61, 44.21], [X, -7.89]], [[-362.36, -16.06], [-389.1, -16.04]]], { shopfront: [0.6, 0.5, 0.5] }, (k, l, t, L, n) => {
  const S = 5.4, Y = [S, 10.2, 14.8, 19.2, 22.6], bays = Math.round(L / 5.8), w = L / bays, m = 'paint' as const, e = Array.from({ length: bays + 1 }, (_, i) => Math.min(L - 0.3, Math.max(0.3, i * w)));
  shops(k, t, L, e, S, 'brick_paint', n + 4);
  for (let b = 0; b < bays; b++) { const a = b * w, c = a + w / 2, pale = (n === 0 && c > L * 0.55) || (n === 1 && c < 6), P = pale ? PALE : GRIM, ws = (y0: number, y1: number, rise = 0): Win[] => [-1.62, 0, 1.62].map((q) => ({ c: c + q, w: 1.28, y0, y1, ...(rise ? { rise } : {}) }));
    const R: [number, number, Win[]][] = [[Y[0], Y[1], ws(6.3, 9.35)], [Y[1], Y[2], ws(11.0, 14.0)], [Y[2], Y[3], ws(15.6, 17.75, 0.62)], [Y[3], Y[4], ws(20.0, 21.75)]];
    for (const [y0, y1, q] of R) { paint(P, 0.92); wallWith(m, a, a + w, y0, y1, q); for (const z of q) { paint(P, 0.92); win(z, m, 0, 0.3, 0.12); } }
    paint(P, 1); for (const s of [a, a + w]) k.box(m, Math.max(0, s - 0.34), Math.min(L, s + 0.34), S, Y[4], 0, 0.22, ['back', 'top', 'bottom'], 1, 0.7);
    for (const y of Y.slice(0, 4)) k.box(m, a, a + w, y - 0.12, y + 0.24, 0, 0.32, ['back'], 1, 0.6);
    if (l < 2) { for (const [y0, y1] of [[6.0, 9.6], [10.7, 14.25]]) for (const q of [-0.81, 0.81]) { paint(P, 0.95); k.box(m, c + q - 0.09, c + q + 0.09, y0, y1, 0, 0.12, ['back', 'top', 'bottom']); } for (const q of R[2][2]) { paint(P, 1); ring(q.c, 0.64, 17.75, 0.62, 0.16, m, 0, 0.08); } }
    cornice(m, P, a, a + w, Y[4], 25.1, 0, 1.25, 0.72); }
  if (!n) { paint(PALE, 0.95); const h = 25.1 - Y[4]; k.box(m, L, L + 1.08, Y[4] + h * 0.62, Y[4] + h * 0.8, 0, 1.08, ['back', 'left'], 1, 0.3); k.box(m, L, L + 1.25, Y[4] + h * 0.8, 25.1, 0, 1.25, ['back', 'left'], 1, 0.6); } // the cornice's corner
  soot(0.3, L - 0.3, Y[4], 2.4, 0.6, 0.02, 2.9);
}, [{ a: [-406.63, 16], b: [-406.52, 44.24], from: 8 }]);

/** 711 Sixth, corner of W 23rd, 1871 by Theodore Tribit, altered 1897, its mansard gone: sooty pale stone, a show window right across the second floor, three windows a storey above */
const CORNER23 = drawn(3766, '711 Sixth Avenue', 22.6, [[[-343.81, -7.89], [-343.84, -16.07]], [[-343.84, -16.07], [-362.36, -16.06]]], { stone: [1.45, 1.45, 1.45], shopfront: [0.6, 0.9, 0.7] }, (k, l, t, L, n) => {
  const m = 'stone' as const, S = 4.8; shops(k, t, L, n ? [0.3, 6.2, 12.2, L - 0.3] : [0.3, L - 0.3], S, 'brick_paint', n + 9);
  const cs = n ? Array.from({ length: 7 }, (_, i) => 1.65 + i * ((L - 3.3) / 6)) : [L / 2 - 1.95, L / 2, L / 2 + 1.95];
  if (!n) { const a = 0.7, b = L - 0.7; paint(null, 0.8); wallWith(m, 0, L, S, 9.0, [{ c: L / 2, w: b - a, y0: 5.6, y1: 8.3 }]); for (let i = 0; i < 4; i++) { const w = (b - a) / 4; win({ c: a + (i + 0.5) * w, w: w - 0.02, y0: 5.6, y1: 8.3 }, m, 0, 0.3, 0.2); } if (l < 2) { paint(DARK, 1); for (let i = 1; i < 4; i++) k.box('paint', a + (i * (b - a)) / 4 - 0.05, a + (i * (b - a)) / 4 + 0.05, 5.6, 8.3, -0.3, -0.12, ['back']); } }
  for (const [i, y] of (n ? [S, 9.0, 13.1, 17.1] : [9.0, 13.1, 17.1]).entries()) { const y1 = y === 17.1 ? 21.2 : y + (y === S ? 4.2 : y === 9 ? 4.1 : 4.0), ws = cs.map((c): Win => ({ c, w: n ? 1.15 : 1.5, y0: y + 0.85, y1: y + 3.05 })); paint(null, 0.86); wallWith(m, 0, L, y, y1, ws); for (const q of ws) { paint(null, 0.86); win(q, m, 0, 0.28, 0.2); } sills(k, l, ws, 0.9); void i; paint(null, 0.95); k.box(m, 0, L, y - 0.1, y + 0.18, 0, 0.2, ['back'], 1, 0.6); if (l < 2 && !n) for (const s of [0.35, L - 0.35]) k.box(m, s - 0.3, s + 0.3, y + 0.18, y1 - 0.1, 0, 0.16, ['back', 'top', 'bottom'], 1, 0.8); }
  paint(null, 0.9); k.wall(m, 0, L, 21.2, 22.5, 0); k.box(m, 0, L, 21.1, 21.45, 0, 0.42, ['back'], 1, 0.4); coping(k, L, 22.5, [0.24, 0.23, 0.2]); for (const y of [21.1, 13.0]) soot(0.2, L - 0.2, y, 2.2, 0.75, 0, 1.6);
}, [{ a: [-362.36, -16.06], b: [-362.33, -8], from: 0 }]);

/** 101-111 W 23rd, corner of Sixth: a plain apartment house of brown brick, six storeys, red fire escapes on every third window or so */
const apt = (a: P2, b: P2, n: number, o: Partial<FaceSpec> = {}): FaceSpec => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, kind: 'street', margin: 0.5, bay: (L - 1) / n, shopBay: 4.6, ...o }; };
const APT101 = house({ id: 2041, name: '101-111 West 23rd Street', h: 18.5, cornice: { h: 1.0, proj: 0.08, frieze: 'brick', corbel: 'brick', cap: 'stone' }, crown: 'parapet', heads: 'brick', tint: { brick: [0.62, 0.68, 0.74], iron: [3.2, 0.75, 0.55], stone: [1.1, 1.1, 1.1], shopfront: [0.8, 0.8, 0.9] },
  faces: [apt([-382, -46.6], [-343.77, -46.75], 12, { hipB: true, fireEscape: { bays: [2, 5], fromFloor: 1 } }), apt([-343.77, -46.75], [-343.91, -84.25], 12, { hipA: true, fireEscape: { bays: [4, 9], fromFloor: 1 } }), apt([-364.56, -106.82], [-382.23, -106.81], 5)],
  floors: [{ kind: 'shop', h: 3.6, mat: 'brick', courseAbove: 0.2 }, ...up(5, { kind: 'single', h: 2.78, mat: 'brick', w: 1.7, sill: 0.75, head: 2.3, surround: false })], lots: [{ a: [-364.47, -84.24], b: [-364.56, -106.82], from: 0 }] });

/** 725 Sixth: ornate brown brick, a bay of metal and glass right across the second floor, arched windows above */
const BR725: V3 = onBrick([0.19, 0.115, 0.075]);
const S725 = drawn(3045, '725 Sixth Avenue', 18.8, [[[-343.91, -84.25], [-343.94, -91.81]]], { brick_paint: BR725, stone: [1.2, 1.2, 1.15], shopfront: [0.4, 0.4, 0.45] }, (k, l, t, L) => {
  const m = 'brick_paint' as const, S = 4.7; shops(k, t, L, [0.3, L - 0.3], S, m, 12); const a = 0.6, b = L - 0.6, y0 = 5.3, y1 = 8.9; paint(null, 0.85); wallWith(m, 0, L, S, 9.4, [{ c: L / 2, w: b - a, y0, y1 }]);
  for (let i = 0; i < 4; i++) { const w = (b - a) / 4; win({ c: a + (i + 0.5) * w, w: w - 0.02, y0, y1 }, m, 0, 0.12, 0.2); if (l < 2) { paint(DARK, 1); for (const s of [a + i * w, a + (i + 1) * w]) k.box('paint', s - 0.05, s + 0.05, y0, y1, -0.12, 0.1, ['back']); for (const q of [0.25, 0.5, 0.75]) k.wall('paint', a + i * w, a + (i + 1) * w, y0 + (y1 - y0) * q - 0.025, y0 + (y1 - y0) * q + 0.025, -0.08); } }
  paint(DARK, 1); for (const y of [y0 - 0.25, y1]) k.box('paint', a - 0.15, b + 0.15, y, y + 0.25, 0, 0.3, ['back'], 1, 0.6);
  for (const [p, q, rise] of [[9.4, 13.3, 0.5], [13.3, 17.0, 0.5]]) { const ws = [1.35, 2.97, 4.59, 6.21].map((c): Win => ({ c, w: 1.05, y0: p + 0.9, y1: p + 2.55, rise })); paint(null, 0.88); wallWith(m, 0, L, p, q, ws); for (const z of ws) { paint(null, 0.88); win(z, m, 0, 0.28, 0.2); if (l < 2) { paint(null, 1.25); ring(z.c, 0.53, z.y1, rise, 0.24, m, 0, 0.1); } } sills(k, l, ws, 0.9); }
  cornice('paint', DARK, 0, L, 17.0, 18.8, 0, 0.8, 0.8); soot(0.2, L - 0.2, 17, 2, 0.6, 0, 1.3);
});

/** 727 Sixth: brick and pale stone, one great segment-arched window on the second floor, four square windows, four round-headed ones under the cornice */
const S727 = drawn(1977, '727 Sixth Avenue', 18.0, [[[-343.94, -91.81], [-343.97, -99.24]]], { brick: [0.6, 0.62, 0.68], stone: [1.75, 1.8, 1.8], shopfront: [0.8, 0.7, 0.6] }, (k, l, t, L) => {
  const S = 4.6, C = L / 2; shops(k, t, L, [0.3, C, L - 0.3], S, 'brick_paint', 13); const big: Win = { c: C, w: L - 1.5, y0: 5.2, y1: 7.3, rise: 1.25 }; paint(null, 0.9); wallWith('stone', 0, L, S, 9.2, [big]); win(big, 'stone', 0, 0.35, 0.2);
  if (l < 2) { paint(DARK, 1); for (const q of [-1, 1]) k.box('paint', C + q * 1.05 - 0.06, C + q * 1.05 + 0.06, 5.2, 8.4, -0.35, -0.2, ['back']); k.wall('paint', C - big.w / 2, C + big.w / 2, 7.25, 7.35, -0.3); } paint(null, 1.05); ring(C, big.w / 2, 7.3, 1.25, 0.34, 'stone', 0, 0.12);
  const cs = [-2.4, -0.8, 0.8, 2.4].map((q) => C + q), w3 = cs.map((c): Win => ({ c, w: 1.15, y0: 10.0, y1: 12.1 })), w4 = cs.map((c): Win => ({ c, w: 1.15, y0: 13.6, y1: 15.1, rise: 0.57 }));
  for (const [y0, y1, w] of [[9.2, 12.8, w3], [12.8, 16.4, w4]] as [number, number, Win[]][]) { paint(null, 0.92); wallWith('brick', 0, L, y0, y1, w); for (const q of w) { paint(null, 0.92); win(q, 'brick', 0, 0.26, 0.2); if (l < 2) { paint(null, 1); if (q.rise) ring(q.c, 0.58, q.y1, 0.57, 0.2, 'stone', 0, 0.09); else k.box('stone', q.c - 0.72, q.c + 0.72, q.y1, q.y1 + 0.28, 0, 0.07, ['back']); } } sills(k, l, w, 1); }
  paint(null, 1); for (const y of [9.1, 12.75]) k.box('stone', 0, L, y, y + 0.2, 0, 0.14, ['back'], 1, 0.6); cornice('paint', [0.17, 0.15, 0.12], 0, L, 16.4, 18.0, 0, 0.75, 0.75); soot(0.2, L - 0.2, 16.4, 1.6, 0.55, 0, 1.3);
});

/** 729 Sixth, corner of W 24th: dark red brick with pale stone bands, a cornice painted greenish white, a fire escape on W 24th */
const S729 = house({ id: 1039, name: '729 Sixth Avenue', h: 17.8, cornice: { h: 1.25, proj: 0.6, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'lintel', tint: { brick: [0.4, 0.36, 0.42], paint: [0.42, 0.45, 0.39], stone: [1.5, 1.5, 1.45], brick_paint: onBrick([0.5, 0.49, 0.45]), shopfront: [1.4, 1.4, 1.4] },
  faces: [{ a: [-343.97, -99.24], b: [-344, -107.25], kind: 'street', bay: 2.4, margin: 0.4, shopBay: 3.6, hipB: true }, { a: [-344, -107.25], b: [-364.01, -107.07], kind: 'street', bay: 3.2, margin: 0.4, shopBay: 4.8, hipA: true, fireEscape: { bays: [2], fromFloor: 1 } }],
  floors: [{ kind: 'shop', h: 4.2, mat: 'brick_paint', courseAbove: 0.25 }, ...up(4, { kind: 'single', h: 3.08, mat: 'brick', w: 1.05, sill: 0.75, head: 2.45, courseAbove: 0.18 })] });

/** 71 W 23rd, the Masonic building, 1913: nineteen storeys, three of pale stone with large openings, a long dark brown shaft of close single windows, two richer storeys under the cornice */
const LODGE = house({ id: 1722, name: '71 West 23rd Street', h: 84.8, cornice: { h: 3.0, proj: 1.35, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, crown: 'corbel', heads: 'brick', tint: { brick_paint: onBrick([0.115, 0.088, 0.066]), limestone_smooth: [0.76, 0.75, 0.71], stone: [1.3, 1.3, 1.3], shopfront: [0.5, 0.5, 0.5] },
  faces: [{ a: [-312.72, -47.06], b: [-270.63, -47.13], kind: 'street', bay: 2.93, margin: 0.55, shopBay: 5.86, hipA: true, hipB: true }, { a: [-312.86, -76.87], b: [-312.72, -47.06], kind: 'street', bay: 2.87, margin: 0.55, shopBay: 5.74, hipB: true }, { a: [-270.63, -47.13], b: [-270.76, -74.23], kind: 'street', bay: 3.2, margin: 0.75, hipA: true, minLod: 1 }],
  floors: [{ kind: 'shop', h: 5.8, mat: 'limestone_smooth', courseAbove: 0.35, trim: 'limestone_smooth' }, { kind: 'single', h: 5.2, mat: 'limestone_smooth', w: 1.9, sill: 0.8, head: 4.2, surround: false }, { kind: 'paired', h: 4.6, mat: 'limestone_smooth', w: 0.85, sill: 0.9, head: 3.4, surround: false, courseAbove: 0.6, trim: 'limestone_smooth' }, ...up(14, { kind: 'single', h: 4.1, mat: 'brick_paint', w: 1.25, sill: 0.95, head: 3.05, surround: false }), { kind: 'arched', h: 4.6, mat: 'limestone_smooth', w: 1.5, sill: 0.8, head: 3.9 }, { kind: 'single', h: 4.2, mat: 'limestone_smooth', w: 1.25, sill: 0.8, head: 3.1, surround: false }],
  lots: [{ a: [-300.19, -76.89], b: [-312.86, -76.87], from: 20 }] });
export const SIXTH: BuildingSpec[] = [EHRICH, CORNER23, APT101, S725, S727, S729, LODGE];
export const SIXTH_GROUPS: Record<string, string[]> = { ch_6w_22: [EHRICH.id, CORNER23.id], ch_6w_23: [APT101.id, S725.id, S727.id, S729.id], ch_6e_23: [LODGE.id] };
