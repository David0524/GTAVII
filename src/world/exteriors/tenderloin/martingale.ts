/**
 * The Hotel Martingale (the Martinique in life, 1897 to 1911; game building 3690), NE corner of Broadway and W 32nd. After the Landmarks
 * Commission's report LP-1983: four storeys of rusticated limestone, pale glazed brick laid like stone up to a key-pattern band, two storeys
 * studded with ornament, a balcony at the fourteenth floor and a tall mansard with rows of pedimented dormers and square towers. By 1974 it let rooms to the
 * city for families with nowhere to go. The name is narrative's (docs/narrative/NAMING_RULINGS.md, R2).
 */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { letters } from '../props';
import { mansard, roofOf, shadowOf, tower, withFar, type P2 } from './roofs';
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
  { kind: 'arched', h: 3.65, mat: LIME, trim: LIME, w: 1.5, sill: 0.6, head: 3.2, surround: false },
];
const WALL = floors.reduce((n, f) => n + f.h, 0), TOP = WALL + CORN + MANS, xs = LOT.map((p) => p[0]), zs = LOT.map((p) => p[1]);
const face = (a: P2, b: P2, o: Partial<FaceSpec>): FaceSpec => ({ a, b, kind: 'street', margin: 0.8, hipA: true, hipB: true, ...o });
const door = (s: number, kindId: number, w = 0.95) => ({ s, w, kindId });
const main: BuildingSpec = {
  id: 'tl_martingale', name: 'Hotel Martingale', address: '1260 Broadway', gameId: 3690, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], seat: LOT, floors, heads: 'frame', crown: 'corbel', blades: [], phase: 3,
  tint: { limestone: [0.8, 0.78, 0.75], limestone_smooth: [0.78, 0.76, 0.72], terracotta_buff: [0.86, 0.82, 0.76], stone: [1.7, 1.9, 2.2], paint: [0.1, 0.095, 0.085], slate: [0.95, 0.85, 0.82], shopfront: [0.55, 0.42, 0.42] },
  cornice: { h: CORN, proj: 1.1, frieze: LIME, corbel: LIME, cap: LIME }, mansard: undefined, roofH: TOP, reveal: 0.28,
  faces: [face(A, B, { bay: 4.0, shopBay: 4.2, doors: [door(4.27, 17), door(12.83, 11), door(21.39, 7)] }), face(B, C, { bay: 2.6, margin: 0.45, shopBay: 3.4 }), face(C, D, { bay: 3.8, shopBay: 4.4, doors: [door(7.81, 13, 1.6), door(17.7, 11), door(27.56, 7), door(34.75, 4)] }), face(E, F, { bay: 3.7, shopBay: 4.4, doors: [door(3.36, 12), door(10.09, 7), door(19.25, 8)] })],
  lots: LOT.map((a, i) => ({ a, b: LOT[(i + 1) % LOT.length], from: [0, 0, 0, 46, 10, 10, 0, 46, 46, 46, 46, 46, 46][i] })).filter((_, i) => ![0, 1, 2, 6].includes(i)),
};
const top: BuildingSpec & { build: NonNullable<BuildingSpec['build']> } = { id: 'tl_martingale_top', name: 'Hotel Martingale, roof and signs', address: main.address, gameId: 3690, bbox: main.bbox, seat: LOT, tint: main.tint, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [], roofH: TOP + 5,
  build: (k, oy, lod, t) => {
    const y0 = WALL + CORN, run = [A, B, C, D], q = mansard(k, oy, lod, t, run, y0, MANS, 1.7, { every: 3.9, rows: 2, w: 2.0, tall: 2.6, skip: (e) => e === 1 }), r = mansard(k, oy, lod, t, [E, F], y0, MANS, 1.7, { every: 3.7, rows: 2, w: 2.0, tall: 2.6 });
    const L = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    tower(k, oy, lod, t, B, C, -1.1, L(B, C) + 1.1, y0, MANS + 3.2, { deep: 5.6, draw: 0.9 }); tower(k, oy, lod, t, C, D, 28.4, 35.2, y0, MANS + 2, { draw: 0.9 }); tower(k, oy, lod, t, A, B, 0.3, 6.2, y0, MANS + 2, { draw: 0.9 });
    k.resetState(); roofOf(k, [...q, LOT[4], LOT[5], ...r, ...LOT.slice(8)], oy + TOP - 0.1);
    // two stone balconies round the street fronts, at the fifth and the fourteenth floor
    for (const y of [4.9 + 3 * 4.1, WALL - 3.65]) for (const [a, b] of [[A, B], [B, C], [C, D], [E, F]]) {
      const f = t.frameFor(a, b, oy); k.f = f.fr; k.resetState(); k.grime = 0.85; k.box(LIME, -0.3, f.L + 0.3, y - 0.3, y, 0, 0.95, ['back'], 1, 0.4); k.box(LIME, -0.3, f.L + 0.3, y + 0.72, y + 0.86, 0.75, 0.95, []);
      if (lod === 2) continue; const n = Math.round(f.L / 0.62); for (let i = 0; i <= n; i++) { const s = (f.L * i) / n; k.box(LIME, s - 0.07, s + 0.07, y, y + 0.72, 0.79, 0.91, ['top', 'bottom']); }
      if (lod < 2 && y < 20) for (let s = 1; s < f.L; s += 3.9) k.box(LIME, s - 0.16, s + 0.16, y - 1.0, y - 0.3, 0, 0.6, ['back', 'top'], 0.8, 0.5);
    }
    // the roof sign over 32nd St: red sheet-metal letters on an iron frame, a neon tube down each
    const f = t.frameFor(C, D, oy), m = 15.5, h = 2.5, y = TOP + 1.3, d = -3.2; k.f = f.fr; k.resetState(); k.col = [0.36, 0.05, 0.04]; letters(k, 'roofkit', 'HOTEL MARTINGALE', m, y, d, h, 0.1, lod ? 2 : 0, 0.12);
    { const T = 'HOTEL MARTINGALE', w = strokeWidth(T, h - 0.2), wide = 25.5; k.col = [0.95, 0.12, 0.06]; k.uvMap = () => [0, 2500]; strokes(T, h - 0.2, 0.09, (c) => k.poly('globe', c.map(([u, v]) => [m + (u - w / 2) * (wide / w), y + 0.1 + v, d + 0.16] as [number, number, number]), [0, 0, 1])); k.uvMap = null; }
    k.resetState(); k.grime = 0.8; if (lod < 2) { for (const yy of [y - 0.1, y + h + 0.1]) k.bar('iron', [m - 13.5, yy, d - 0.06], [m + 13.5, yy, d - 0.06], 0.09); for (let s = m - 13; s <= m + 13; s += 3.25) { k.bar('iron', [s, TOP - 0.2, d - 0.06], [s, y + h + 0.1, d - 0.06], 0.08); k.bar('iron', [s, TOP - 0.2, d - 2], [s, y + h * 0.8, d - 0.08], 0.06); } }
  } };
top.proxy = shadowOf(top.build); top.build = withFar(top.build); top.ownFar = true;
export const MARTINGALE: BuildingSpec[] = [main, top];
export const MARTINGALE_GROUPS: Record<string, string[]> = { tl_martingale: ['tl_martingale', 'tl_martingale_top'] };
