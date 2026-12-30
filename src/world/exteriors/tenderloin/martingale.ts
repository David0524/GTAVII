/**
 * The Hotel Martingale (the Martinique in life, 1897 to 1911; game building 3690), NE corner of Broadway and W 32nd. After the Landmarks
 * Commission's report LP-1983: four storeys of rusticated limestone, pale glazed brick laid like stone up to a key-pattern band, two storeys
 * studded with ornament, a balcony at the fourteenth floor and a tall mansard with rows of pedimented dormers and square towers. By 1974 it let rooms to the
 * city for families with nowhere to go. The name is narrative's (docs/narrative/NAMING_RULINGS.md, R2).
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { cresting, litRooms, mansard, roofOf, shadowOf, tower, withFar, type P2, type V3 } from './roofs';
import { strokes, strokeWidth } from '../herald/strokes';

const A: P2 = [-280.8, -780.31], B: P2 = [-271.14, -756.53], C: P2 = [-268.54, -754.14], D: P2 = [-232.87, -754.15], E: P2 = [-243.11, -814.09], F: P2 = [-263.28, -814.09];
/** the lot, the way its faces run */
const LOT: P2[] = [A, B, C, D, [-232.97, -784.34], [-243.02, -784.34], E, F, [-263.24, -802.68], [-259.03, -802.68], [-259, -792.84], [-254.77, -792.84], [-254.75, -786.95]];
const LIME: MatKey = 'limestone_smooth', GLAZE: MatKey = 'terracotta_buff', CORN = 1.4, MANS = 8.2;
const floors: FloorSpec[] = [
  { kind: 'shop', h: 4.9, mat: LIME, trim: LIME, courseAbove: 0.35 },
  ...[0, 1, 2].map((i): FloorSpec => ({ kind: 'single', h: 4.1, mat: 'limestone', trim: LIME, w: 1.5, sill: 0.7, head: 3.4, surround: false, ...(i === 2 ? { courseAbove: 0.55 } : {}) })),
  ...Array.from({ length: 7 }, (_, i): FloorSpec => ({ kind: 'single', h: 3.75, mat: GLAZE, trim: LIME, w: 1.35, sill: 0.75, head: 3.1, ...(i === 6 ? { courseAbove: 0.6 } : {}) })),
  ...[0, 1].map((i): FloorSpec => ({ kind: 'single', h: 3.7, mat: LIME, trim: LIME, w: 1.35, sill: 0.75, head: 3.05, surround: false, ...(i === 1 ? { courseAbove: 0.55 } : {}) })),
  { kind: 'single', h: 3.65, mat: LIME, trim: LIME, w: 1.35, sill: 0.6, head: 2.95, surround: false },
];
const WALL = floors.reduce((n, f) => n + f.h, 0), TOP = WALL + CORN + MANS, xs = LOT.map((p) => p[0]), zs = LOT.map((p) => p[1]);
/** Broadway's windows, three close together and three wide apart, scaled off the Commission's photograph */
const BWAY = [2.05, 5.4, 8.85, 14.1, 18.6, 23.2];
const face = (a: P2, b: P2, o: Partial<FaceSpec>): FaceSpec => ({ a, b, kind: 'street', margin: 0.8, hipA: true, hipB: true, ...o });
const door = (s: number, kindId: number, w = 0.95) => ({ s, w, kindId });
const main: BuildingSpec = {
  id: 'tl_martingale', name: 'Hotel Martingale', address: '1260 Broadway', gameId: 3690, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], seat: LOT, floors, heads: 'frame', crown: 'corbel', blades: [], phase: 3, lit: litRooms(14),
  tint: { limestone: [0.8, 0.78, 0.75], limestone_smooth: [0.78, 0.76, 0.72], terracotta_buff: [0.86, 0.82, 0.76], stone: [1.7, 1.9, 2.2], paint: [0.1, 0.095, 0.085], slate: [0.95, 0.85, 0.82], shopfront: [0.55, 0.42, 0.42] },
  cornice: { h: CORN, proj: 1.1, frieze: LIME, corbel: LIME, cap: LIME }, mansard: undefined, roofH: TOP, reveal: 0.28,
  faces: [face(A, B, { at: BWAY, shopBay: 4.2, doors: [door(4.27, 17), door(12.83, 11), door(21.39, 7)] }), face(B, C, { bay: 2.6, margin: 0.45, shopBay: 3.4 }), face(C, D, { bay: 3.8, shopBay: 4.4, doors: [door(7.81, 13, 1.6), door(17.7, 11), door(27.56, 7), door(34.75, 4)] }), face(E, F, { bay: 3.7, shopBay: 4.4, doors: [door(3.36, 12), door(10.09, 7), door(19.25, 8)] })],
  lots: LOT.map((a, i) => ({ a, b: LOT[(i + 1) % LOT.length], from: [0, 0, 0, 46, 10, 10, 0, 46, 46, 46, 46, 46, 46][i] })).filter((_, i) => ![0, 1, 2, 6].includes(i)),
};
/** what the photographs of LP-1983 show on the shaft: glazed brick laid in deep courses like stone, a molded frame round every window, cartouches over the third storey's, two storeys studded with
 *  small pyramids, and a slit of a bathroom window beside every other room */
function dress(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  if (lod === 2) return; const Y = (i: number) => floors.slice(0, i).reduce((n, f) => n + f.h, 0);
  for (const [a, b, at] of [[A, B, BWAY], [B, C, null], [C, D, 3.8], [E, F, 3.7]] as [P2, P2, number[] | number | null][]) {
    const { fr, L } = t.frameFor(a, b, oy), n = typeof at === 'number' ? Math.round((L - 1.6) / at) : 1, cs = Array.isArray(at) ? at : at === null ? [L / 2] : Array.from({ length: n }, (_, i) => 0.8 + ((i + 0.5) * (L - 1.6)) / n); k.f = fr; k.resetState();
    const small = cs.slice(0, -1).map((c, i) => (c + cs[i + 1]) / 2).filter((_, i) => (Array.isArray(at) ? i > 2 : i % 2 === 1)), gaps = (half: number): [number, number][] => { const e: [number, number][] = []; let s = 0; for (const c of [...cs]) { e.push([s, c - half]); s = c + half; } e.push([s, L]); return e.filter(([p, q]) => q - p > 0.1); };
    for (let i = 4; i <= 12; i++) { const f = floors[i], y = Y(i), brick = i < 11;
      if (brick) { k.grime = 0.5; for (const [p, q] of gaps(0.92)) for (let v = y + 0.375; v < y + f.h - (f.courseAbove ?? 0); v += 0.75) k.wall(GLAZE, p, q, v, v + 0.055, 0.008); }
      else { k.grime = 0.95; const m = Math.round(L / 0.8), rows = 4; for (let j = 0; j < rows; j++) for (let u = 0; u < m; u++) { const s = ((u + (j % 2 ? 1 : 0.5)) * L) / m, v = y + 0.4 + (j * (f.h - 0.9)) / (rows - 1), z = 0.13; if (s > L - 0.2 || cs.some((c) => Math.abs(s - c) < 1.05) || small.some((c) => Math.abs(s - c) < 0.42)) continue; const P: [number, number, number][] = [[s - z, v, 0], [s, v - z, 0], [s + z, v, 0], [s, v + z, 0]], o: [number, number, number] = [s, v, 0.11], N: [number, number, number][] = [[-0.6, -0.6, 0.53], [0.6, -0.6, 0.53], [0.6, 0.6, 0.53], [-0.6, 0.6, 0.53]]; for (let e = 0; e < 4; e++) k.poly(LIME, [P[e], P[(e + 1) % 4], o], N[e]); } }
      const w = 0.675, y0 = y + f.sill!, y1 = y + f.head!; for (const c of cs) { k.grime = 0.97; for (const e of [-1, 1]) k.box(LIME, c + e * (w + 0.11) - 0.11, c + e * (w + 0.11) + 0.11, y0, y1, 0, 0.09, ['back', 'top', 'bottom']); k.box(LIME, c - w - 0.34, c + w + 0.34, y1, y1 + 0.24, 0, 0.13, ['back'], 1, 0.6); k.box(LIME, c - w - 0.28, c + w + 0.28, y0 - 0.17, y0, 0, 0.17, ['back'], 1, 0.6); }
      for (const c of small) { const v = y0 + 0.75; k.grime = 0.85; k.box(LIME, c - 0.33, c + 0.33, v - 0.12, v, 0, 0.1, ['back']); k.col = [0.1, 0.09, 0.075]; k.wall('paint', c - 0.27, c + 0.27, v, v + 1.2, 0.012); k.col = null; k.rgb = t.glassRGB(false, Math.abs(Math.sin(c * 3.1 + i * 7.7)), 0.22, 99, 0); k.uvMap = (q, z) => [q - c, z - v]; k.wall('glass', c - 0.22, c + 0.22, v + 0.05, v + 1.15, 0.02); k.rgb = null; k.uvMap = null; } }
    { const y = Y(2) + floors[2].head!; for (const c of cs) { k.grime = 0.95; k.box(LIME, c - 0.95, c + 0.95, y, y + 0.2, 0, 0.22, ['back'], 1, 0.6); k.poly(LIME, [[c - 0.62, y + 0.2, 0.14], [c + 0.62, y + 0.2, 0.14], [c + 0.45, y + 0.62, 0.14], [c, y + 0.85, 0.14], [c - 0.45, y + 0.62, 0.14]], [0, 0, 1]); k.box(LIME, c - 0.2, c + 0.2, y + 0.16, y + 0.6, 0.1, 0.26, ['back'], 1, 0.7); } }
  }
  k.resetState();
}
/** a stone gable of two storeys before a great roof: three windows, two over them, a broken pediment with an urn, scrolls at its foot (photographs of LP-1983) */
function gable(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, a: P2, b: P2, c: number, y0: number) {
  k.f = t.frameFor(a, b, oy).fr; k.resetState(); k.grime = 0.95; const d = 0.05, pane = (s: number, w: number, y: number, h: number, q: number) => { k.col = [0.1, 0.09, 0.075]; k.wall('paint', s - w - 0.06, s + w + 0.06, y - 0.06, y + h + 0.06, d + 0.006); k.col = null; k.rgb = t.glassRGB(q < 0.4, q, w, q > 0.6 ? h * 0.5 : 99, h); k.uvMap = (u, v) => [u - s, v - y]; k.wall('glass', s - w, s + w, y, y + h, d + 0.012); k.rgb = null; k.uvMap = null; if (lod < 2) { k.box(LIME, s - w - 0.2, s + w + 0.2, y - 0.2, y - 0.04, d, d + 0.18, ['back'], 1, 0.6); k.box('paint', s - w, s + w, y + h * 0.5 - 0.03, y + h * 0.5 + 0.03, d + 0.01, d + 0.05, ['back']); } };
  k.box(LIME, c - 2.7, c + 2.7, y0, y0 + 3.9, -3, d, ['back', 'bottom'], 1, 0.75); k.box(LIME, c - 1.9, c + 1.9, y0 + 3.9, y0 + 6.5, -3.4, d, ['back', 'bottom'], 1, 0.75);
  for (const [w, y, p] of [[2.85, y0 + 3.7, 0.3], [2.05, y0 + 6.5, 0.34]]) { k.grime = 0.9; k.box(LIME, c - w, c + w, y, y + 0.26, -3, d + p, ['back'], 1, 0.5); }
  for (const [i, s] of [-1.6, 0, 1.6].entries()) pane(c + s, 0.52, y0 + 0.75, 2.35, Math.abs(Math.sin(c * 3.3 + i * 5.1))); for (const s of [-0.8, 0.8]) pane(c + s, 0.48, y0 + 4.45, 1.6, Math.abs(Math.sin(c * 1.7 + s * 4)));
  if (lod < 2) for (const s of [-2.4, -0.8, 0.8, 2.4]) k.box(LIME, c + s - 0.16, c + s + 0.16, y0 + 0.2, y0 + 3.7, d, d + 0.2, ['back', 'top', 'bottom'], 1, 0.7);
  // the pediment, open in the middle
  k.grime = 0.95; const yp = y0 + 6.76; for (const e of [-1, 1]) { const p: V3[] = [[c + e * 2.05, yp, d + 0.25], [c + e * 0.5, yp, d + 0.25], [c + e * 0.5, yp + 0.95, d + 0.25]]; k.poly(LIME, e > 0 ? [p[1], p[0], p[2]] : p, [0, 0, 1]); const q0: V3[] = [[c + e * 2.05, yp, d + 0.25], [c + e * 0.5, yp + 0.95, d + 0.25]], q1: V3[] = q0.map(([x, y]) => [x, y, -2.6]); k.strip(LIME, q0, q1, true); k.poly(LIME, [[c + e * 0.5, yp, -2.6], [c + e * 0.5, yp, d + 0.25], [c + e * 0.5, yp + 0.95, d + 0.25], [c + e * 0.5, yp + 0.95, -2.6]], [-e, 0, 0], 0.6);
    const sc: V3[] = [[c + e * 2.7, y0 + 3.96, d], [c + e * 1.9, y0 + 3.96, d], [c + e * 1.9, y0 + 5.3, d], [c + e * 2.15, y0 + 4.5, d]]; k.poly(LIME, e > 0 ? [sc[1], sc[0], sc[3], sc[2]] : sc, [0, 0, 1]); }
  if (lod < 2) { k.box(LIME, c - 0.24, c + 0.24, yp, yp + 0.4, -0.3, d + 0.18, ['bottom']); k.lathe(LIME, [c, yp + 0.4, -0.06], [0, 1, 0], [[0.12, 0], [0.32, 0.35], [0.36, 0.65], [0.16, 0.95], [0.2, 1.05], [0.02, 1.5]], 10, [false, false]); }
  k.resetState();
}
const top: BuildingSpec & { build: NonNullable<BuildingSpec['build']> } = { id: 'tl_martingale_top', name: 'Hotel Martingale, roof and signs', address: main.address, gameId: 3690, bbox: main.bbox, seat: LOT, tint: main.tint, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [], roofH: TOP + 5,
  build: (k, oy, lod, t) => {
    const y0 = WALL + CORN, run = [A, B, C, D], q = mansard(k, oy, lod, t, run, y0, MANS, 1.7, { every: 3.9, rows: 2, w: 2.0, tall: 2.6, skip: (e, s) => e === 1 || (e === 0 ? s > 0.4 && s < 8.8 : s > 9.4 && s < 21.6) }), r = mansard(k, oy, lod, t, [E, F], y0, MANS, 1.7, { every: 3.7, rows: 2, w: 2.0, tall: 2.6 });
    const L = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    tower(k, oy, lod, t, B, C, -0.9, L(B, C) + 0.9, y0, MANS + 0.5, { deep: 5.6, draw: 1.5 }); /* (the corner is no higher than the roof beside it) */
    // the two great square roofs, steep, cut off flat, a crest on top: one over the middle of W 32nd, one at Broadway's south end; before each a stone gable of two storeys, chimneys beside them
    for (const [a, b, s0, s1, h, deep, c, chim] of [[C, D, 9.6, 21.4, MANS + 7.4, 9.5, 15.5, [8.6, 22.4]], [A, B, 0.6, 8.6, MANS + 5.8, 8, 4.6, [9.6]]] as [P2, P2, number, number, number, number, number, number[]][]) {
      tower(k, oy, lod, t, a, b, s0, s1, y0, h, { deep, draw: 2.5, dormer: false }); cresting(k, s0 + 2.5, s1 - 2.5, y0 + h + 0.4, -2.5, lod); gable(k, oy, lod, t, a, b, c, y0);
      for (const x of chim) { k.f = t.frameFor(a, b, oy).fr; k.resetState(); k.grime = 0.85; k.box('brick_soot', x - 0.55, x + 0.55, y0 + 1.5, y0 + MANS + 3.4, -3.4, -1.9, ['bottom'], 0.95, 0.7); k.box(LIME, x - 0.68, x + 0.68, y0 + MANS + 3.4, y0 + MANS + 3.75, -3.53, -1.77, [], 1, 0.6); } }
    k.resetState(); roofOf(k, [...q, LOT[4], LOT[5], ...r, ...LOT.slice(8)], oy + TOP - 0.1);
    // two stone balconies round the street fronts, at the fifth and the fourteenth floor
    for (const y of [4.9 + 3 * 4.1, WALL - 3.65]) for (const [a, b] of [[A, B], [B, C], [C, D], [E, F]]) {
      const f = t.frameFor(a, b, oy); k.f = f.fr; k.resetState(); k.grime = 0.85; k.box(LIME, -0.3, f.L + 0.3, y - 0.3, y, 0, 0.95, ['back'], 1, 0.4); k.box(LIME, -0.3, f.L + 0.3, y + 0.72, y + 0.86, 0.75, 0.95, []);
      if (lod === 2) continue; const n = Math.round(f.L / 0.62); for (let i = 0; i <= n; i++) { const s = (f.L * i) / n; k.box(LIME, s - 0.07, s + 0.07, y, y + 0.72, 0.79, 0.91, ['top', 'bottom']); }
      if (lod < 2) for (let i = 0, m = Math.max(2, Math.round(f.L / 1.35)); i < m; i++) { const s = ((i + 0.5) * f.L) / m; k.box(LIME, s - 0.14, s + 0.14, y - 1.0, y - 0.3, 0, 0.6, ['back', 'top'], 0.8, 0.5); }
    }
    dress(k, oy, lod, t);
    // the roof sign over 32nd St: red sheet-metal letters on an iron frame, a neon tube down each
    const f = t.frameFor(C, D, oy), m = 28.9, h = 1.9, y = TOP + 1.1, d = -3.2; /* (east of the great roof) */ k.f = f.fr; k.resetState(); k.col = [0.36, 0.05, 0.04]; letters(k, 'roofkit', 'HOTEL MARTINGALE', m, y, d, h, 0.1, lod ? 2 : 0, 0.12);
    { const T = 'HOTEL MARTINGALE', w = strokeWidth(T, h - 0.2), wide = 12.2; k.col = [0.95, 0.12, 0.06]; k.uvMap = () => [0, 2500]; strokes(T, h - 0.2, 0.09, (c) => k.poly('globe', c.map(([u, v]) => [m + (u - w / 2) * (wide / w), y + 0.1 + v, d + 0.16] as [number, number, number]), [0, 0, 1])); k.uvMap = null; }
    k.resetState(); k.grime = 0.8; if (lod < 2) { for (const yy of [y - 0.1, y + h + 0.1]) k.bar('iron', [m - 6.3, yy, d - 0.06], [m + 6.3, yy, d - 0.06], 0.09); for (let s = m - 6.2; s <= m + 6.3; s += 3.1) { k.bar('iron', [s, TOP - 0.2, d - 0.06], [s, y + h + 0.1, d - 0.06], 0.08); k.bar('iron', [s, TOP - 0.2, d - 2], [s, y + h * 0.8, d - 0.08], 0.06); } }
  } };
top.proxy = shadowOf(top.build); top.build = withFar(top.build); top.ownFar = true;
export const MARTINGALE: BuildingSpec[] = [main, top];
export const MARTINGALE_GROUPS: Record<string, string[]> = { tl_martingale: ['tl_martingale', 'tl_martingale_top'] };
