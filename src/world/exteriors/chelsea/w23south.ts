/** W 23rd Street, south side, Seventh to Eighth: the houses beside the Hotel Chelsea, each by its record in docs/research/buildings/772.json (one 1980s city
 *  photograph a lot, so storeys, bays, kind of window and cornice are read off, colors are close and to be checked on present-day pictures).
 *  Not here yet: No. 204 (height to settle) and No. 254-262 (invented buildings on the map: they need a new outline). */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { BATCH3, begin, OUT, paint, ring, soot, wallWith, win, type P2, type V3, type Win } from './parts';

/** real reflectances turned into multipliers on the painted-brick set (rowKit.ts does the same) */
export const onBrick = (c: V3): V3 => [c[0] / 0.095, c[1] / 0.105, c[2] / 0.08];
const Z = -15.76;
const street = (x0: number, x1: number, n: number, o: Partial<FaceSpec> = {}, z = Z): FaceSpec => { const L = Math.abs(x1 - x0), margin = 0.35; return { a: [x0, z], b: [x1, z], kind: 'street', margin, bay: (L - 2 * margin) / n, shopBay: L < 9 ? (L - 2 * margin) / 2 : 3.7, ...o }; };
export const up = (n: number, f: FloorSpec): FloorSpec[] => Array.from({ length: n }, () => ({ ...f }));
interface House { id: number; name: string; faces: FaceSpec[]; floors: FloorSpec[]; h: number; cornice: BuildingSpec['cornice']; crown: BuildingSpec['crown']; heads?: BuildingSpec['heads']; tint: BuildingSpec['tint']; lots?: BuildingSpec['lots']; more?: Partial<BuildingSpec> }
export const house = (q: House): BuildingSpec => {
  const xs = q.faces.flatMap((f) => [f.a[0], f.b[0]]), zs = q.faces.flatMap((f) => [f.a[1], f.b[1]]);
  return { id: `ch${q.id}`, name: q.name, address: q.name, gameId: q.id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: q.floors, cornice: q.cornice, crown: q.crown, heads: q.heads ?? 'lintel', tint: q.tint, roofH: q.h, reveal: 0.22, faces: q.faces, blades: [], phase: q.id % 6, lots: q.lots, ...q.more };
};
const IRON_DARK: V3 = [0.062, 0.072, 0.066], CREAM: V3 = [0.42, 0.4, 0.34], DARK: V3 = [0.07, 0.066, 0.062];

/** No. 208-214, 1927: eighteen storeys of buff brick, pairs of narrow windows, two storeys of pale stone at the foot */
const TOWER = house({ id: 2676, name: '208-214 West 23rd Street', h: 60.6, cornice: { h: 1.1, proj: 0.12, frieze: 'brick_paint', corbel: 'brick_paint', cap: 'limestone_smooth' }, crown: 'parapet', heads: 'brick',
  tint: { brick_paint: onBrick([0.3, 0.255, 0.19]), limestone_smooth: [0.78, 0.76, 0.74], shopfront: [0.9, 0.8, 0.7] },
  faces: [street(-652.34, -674.61, 5, {}, -14.97), street(-674.61, -678.6, 1, {}, -15.8), street(-648.42, -652.34, 1, {}, -15.82)],
  floors: [{ kind: 'shop', h: 5.2, mat: 'limestone_smooth', courseAbove: 0.3, trim: 'limestone_smooth' }, { kind: 'paired', h: 4.1, mat: 'limestone_smooth', w: 0.8, sill: 0.8, head: 3.1, surround: false, courseAbove: 0.35, trim: 'limestone_smooth' }, ...up(15, { kind: 'paired', h: 3.346, mat: 'brick_paint', trim: 'limestone_smooth', w: 0.8, sill: 0.85, head: 2.65, surround: false })],
  lots: [{ a: [-652.34, -15.82], b: [-652.34, -14.98], from: 0, fill: true }, { a: [-674.61, -14.96], b: [-674.61, -15.81], from: 0, fill: true }] });
/** No. 206: five storeys, dark, one wide band of windows each */
const LOFT206 = house({ id: 713, name: '206 West 23rd Street', h: 17.9, cornice: { h: 0.7, proj: 0.3, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { paint: DARK, brick_paint: onBrick([0.085, 0.075, 0.066]), shopfront: [0.8, 0.6, 0.5] },
  faces: [street(-640.56, -648.42, 1, { shopBay: 3.58 }, -15.82)], floors: [{ kind: 'shop', h: 4.2, mat: 'brick_paint', courseAbove: 0.25, trim: 'paint' }, ...up(4, { kind: 'triple', h: 3.25, mat: 'brick_paint', trim: 'paint', w: 1.95, sill: 0.8, head: 2.55, surround: false, courseAbove: 0.18 })] });
/** No. 240-242: eight storeys painted dark, three bays of triple sash */
const LOFT240 = house({ id: 800, name: '240-242 West 23rd Street', h: 28.9, cornice: { h: 0.8, proj: 0.14, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'parapet', tint: { paint: IRON_DARK, brick_paint: onBrick([0.07, 0.075, 0.07]), shopfront: [0.7, 0.7, 0.65] },
  faces: [street(-746.95, -759.18, 3)], floors: [{ kind: 'shop', h: 4.65, mat: 'paint', courseAbove: 0.3, trim: 'paint' }, ...up(7, { kind: 'triple', h: 3.35, mat: 'paint', trim: 'paint', w: 0.98, sill: 0.7, head: 2.75, surround: false, courseAbove: 0.16 })],
  lots: [{ a: [-746.85, 9.58], b: [-746.95, -15.76], from: 15.4 }] });
/** No. 244-246: brick with pale dressings, arches over the fifth storey and the seventh, a deep plain cornice */
const LOFT244 = house({ id: 1231, name: '244-246 West 23rd Street', h: 28.6, cornice: { h: 1.6, proj: 0.95, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick: [0.4, 0.45, 0.56], stone: [1.75, 1.8, 1.8], paint: DARK, shopfront: [1.1, 0.7, 0.6] },
  faces: [street(-759.18, -770.19, 4)], floors: [{ kind: 'shop', h: 4.9, mat: 'stone', courseAbove: 0.3 }, { kind: 'paired', h: 3.8, mat: 'stone', w: 1.12, sill: 0.5, head: 3.2, surround: false, courseAbove: 0.4 }, ...up(2, { kind: 'paired', h: 3.6, mat: 'brick', w: 1.05, sill: 0.7, head: 2.95, surround: false }), { kind: 'arched', h: 3.8, mat: 'brick', w: 1.9, sill: 0.6, head: 3.4, courseAbove: 0.35 }, { kind: 'paired', h: 3.4, mat: 'brick', w: 1.05, sill: 0.65, head: 2.7, surround: false, courseAbove: 0.3 }, { kind: 'arched', h: 3.9, mat: 'brick', w: 1.85, sill: 0.6, head: 3.45 }],
  lots: [{ a: [-770.19, -15.74], b: [-770.08, 11.42], from: 26.1 }] });
/** No. 248: an iron and glass front painted pale, a fire escape right across */
const LOFT248 = house({ id: 1730, name: '248 West 23rd Street', h: 26.1, cornice: { h: 1.15, proj: 0.6, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { paint: CREAM, brick_paint: onBrick([0.36, 0.34, 0.29]), shopfront: [0.7, 0.95, 0.85] },
  faces: [street(-770.19, -777.71, 2, { fireEscape: { bays: [0, 1], fromFloor: 1 } })], floors: [{ kind: 'shop', h: 4.7, mat: 'brick_paint', courseAbove: 0.25, trim: 'paint' }, ...up(5, { kind: 'paired', h: 4.05, mat: 'paint', trim: 'paint', w: 1.5, sill: 0.7, head: 3.35, surround: false, courseAbove: 0.2 })],
  lots: [{ a: [-777.71, -15.74], b: [-777.62, 11.43], from: 18.7 }] });
/** No. 264: five storeys, gray paint; No. 266: white paint, a showroom window over the shop, a heavy dark cornice */
const HOUSE264 = house({ id: 2625, name: '264 West 23rd Street', h: 18.2, cornice: { h: 0.8, proj: 0.4 }, crown: 'bracket', heads: 'brick', tint: { brick_paint: onBrick([0.27, 0.26, 0.24]), stone: [1.1, 1.1, 1.05], paint: [0.3, 0.29, 0.27], shopfront: [1.4, 0.5, 0.4] },
  faces: [street(-829.14, -835.85, 3, {}, -15.7)], floors: [{ kind: 'shop', h: 3.9, mat: 'brick_paint' }, ...[3.6, 3.4, 3.3, 3.2].map((h): FloorSpec => ({ kind: 'single', h, mat: 'brick_paint', w: 0.95, sill: 0.75, head: h - 0.65 }))] });
const HOUSE266 = house({ id: 95, name: '266 West 23rd Street', h: 16.5, cornice: { h: 1.1, proj: 0.55, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'lintel', tint: { brick_paint: onBrick([0.46, 0.45, 0.41]), paint: DARK, shopfront: [0.6, 0.6, 0.6] },
  faces: [street(-835.85, -843.23, 3, {}, -15.7)], floors: [{ kind: 'shop', h: 3.7, mat: 'brick_paint' }, { kind: 'single', h: 3.1, mat: 'brick_paint', trim: 'paint', w: 2.05, sill: 0.5, head: 2.6, surround: false, courseAbove: 0.25 }, ...up(3, { kind: 'single', h: 2.86, mat: 'brick_paint', w: 0.95, sill: 0.7, head: 2.3 })] });

/** No. 236-238: the synagogue in a former church, cream stucco: a gabled middle with one tall round-headed window over the door, lower wings with battlements */
const SX0 = -732.05, SX1 = -746.93, SL = SX0 - SX1, BACK = 9.57, SR: P2[] = [[SX0, Z], [SX0, BACK], [SX1, BACK], [SX1, Z]];
const SYNAGOGUE: BuildingSpec = {
  id: 'ch2123', name: '236-238 West 23rd Street', address: '236-238 West 23rd Street', gameId: 2123, bbox: [SX1, SX0, Z, BACK], collapse: 'faces', floors: [{ kind: 'single', h: 14.9 }], cornice: { h: 0, proj: 0 }, roofH: 15, reveal: 0.35, blades: [], ownSigns: true, cut: { ring: SR.flat(), h: 18.5 },
  tint: { brick_paint: onBrick([0.52, 0.43, 0.29]), stone: [2.2, 2.0, 1.55] }, faces: [{ a: [SX0, Z], b: [SX1, Z], kind: 'street' }],
  build: (k, oy, l, t, part) => {
    begin(k, l, t, 238); k.f = t.frameFor([SX0, Z], [SX1, Z], oy).fr; const W: MatKey = 'brick_paint', c = SL / 2, a = c - 3.7, b = c + 3.7, P = 0.28, wing = 14.9, eave = 14.6, apex = 18.4; void part;
    const small = (s: number): Win => ({ c: s, w: 1.7, y0: 0.9, y1: 2.0, rise: 0.4 }), slim = (s: number): Win => ({ c: s, w: 1.1, y0: 5.0, y1: 10.2, rise: 0.55 });
    for (const [p, q, s] of [[0, a, a / 2], [b, SL, (b + SL) / 2]]) { paint(null, 0.95); wallWith(W, p, q, -1.2, 3.6, [small(s)]); wallWith(W, p, q, 3.6, wing, [slim(s)]); win(small(s), W, 0, 0.3, 0.5); win(slim(s), W, 0, 0.35, 0.25); paint(null, 1); k.box(W, p, q, 3.5, 3.75, 0, 0.16, ['back'], 1, 0.6); ring(s, 0.55, 10.2, 0.55, 0.22, W, 0, 0.09); k.box(W, p, q, wing - 1.0, wing - 0.75, 0, 0.18, ['back'], 1, 0.6);
      const n = 3, u = (q - p) / (2 * n - 1); for (let i = 0; i < n; i++) k.box(W, p + 2 * i * u, p + (2 * i + 1) * u, wing, wing + 0.85, -0.4, 0.05, ['bottom'], 1, 0.8); }
    const big: Win = { c, w: 2.3, y0: 4.6, y1: 11.6, rise: 1.15 }, dr: Win = { c, w: 2.0, y0: 0.35, y1: 3.0 }; paint(null, 1); wallWith(W, a, b, -1.2, 3.6, [dr], P); wallWith(W, a, b, 3.6, eave, [big], P); k.poly(W, [[a, eave, P], [b, eave, P], [c, apex, P]], OUT);
    win(big, W, P, 0.4, 0.25); ring(c, 1.15, 11.6, 1.15, 0.3, W, P, 0.1); if (l < 2) { paint([0.03, 0.03, 0.035], 1); for (const e of [-0.55, 0, 0.55]) k.wall('paint', c + e - 0.03, c + e + 0.03, 4.6, 12.4, P - 0.36); for (let y = 5.6; y < 12; y += 1) k.wall('paint', c - 1.15, c + 1.15, y, y + 0.05, P - 0.36); }
    paint([0.05, 0.035, 0.025], 1); k.wall('paint', c - 1, c + 1, 0.35, 3.0, P - (l === 2 ? -0.02 : 0.29)); if (l < 2) for (const s of [c - 1, c + 1]) { const e = s < c ? 1 : -1; paint(null, 0.6); k.poly(W, e > 0 ? [[s, 0.35, P], [s, 0.35, P - 0.3], [s, 3, P - 0.3], [s, 3, P]] : [[s, 0.35, P - 0.3], [s, 0.35, P], [s, 3, P], [s, 3, P - 0.3]], [e, 0, 0]); } if (l < 2) { paint(null, 0.4); k.poly(W, [[c - 1, 3, P], [c - 1, 3, P - 0.3], [c + 1, 3, P - 0.3], [c + 1, 3, P]], [0, -1, 0]); }
    paint(null, 1); k.box('stone', c - 1.4, c + 1.4, -1.2, 0.35, 0, 0.95, ['back'], 0.8, 0.6); k.box(W, c - 1.3, c + 1.3, 3.05, 3.4, P, P + 0.3, ['back'], 1, 0.5);
    for (const s of [a, b]) { k.box(W, s - 0.45, s + 0.45, -1.2, wing + 0.9, 0, 0.5, ['back', 'bottom'], 1, 0.8); k.poly('stone', [[s - 0.5, wing + 0.9, 0.55], [s + 0.5, wing + 0.9, 0.55], [s, wing + 1.75, 0.25]], [0, 0.4, 0.9]); k.box(W, s - 0.36, s + 0.36, wing + 0.9, wing + 1.3, 0, 0.42, ['bottom'], 1, 0.9); }
    // raked coping, the nave's slate behind the gable, flat roofs over the aisles, the back
    const hy = apex + 0.3, m = Math.hypot(b - c, apex - eave), dy = (b - c) / m, ds = (apex - eave) / m, D = -(BACK - Z);
    for (const e of [-1, 1]) { const s = c + e * 3.85, y = eave + 0.18; paint(null, 1); k.poly(W, e < 0 ? [[s, y - 0.4, P + 0.12], [c, hy - 0.4, P + 0.12], [c, hy, P + 0.12], [s, y, P + 0.12]] : [[c, hy - 0.4, P + 0.12], [s, y - 0.4, P + 0.12], [s, y, P + 0.12], [c, hy, P + 0.12]], OUT); k.poly('slate', e < 0 ? [[s, y, P + 0.12], [c, hy, P + 0.12], [c, hy, D], [s, y, D]] : [[c, hy, P + 0.12], [s, y, P + 0.12], [s, y, D], [c, hy, D]], [e * ds, dy, 0]); }
    paint(null, 0.6); for (const [p, q] of [[0, a + 0.1], [b - 0.1, SL]]) k.poly('roof', [[p, 14.3, 0], [q, 14.3, 0], [q, 14.3, D], [p, 14.3, D]], [0, 1, 0]);
    const g = t.frameFor([SX1, BACK], [SX0, BACK], oy); k.f = g.fr; paint(null, 0.8); k.wall('brick_soot', 0, g.L, -1.2, 14.4); k.poly('brick_soot', [[g.L / 2 - 3.85, 14.4, 0], [g.L / 2 + 3.85, 14.4, 0], [g.L / 2, hy, 0]], OUT); k.resetState();
  },
  proxy: (k, oy, t) => { k.f = t.frameFor([SX0, Z], [SX1, Z], oy).fr; const c = SL / 2, D = -(BACK - Z); k.box('shadow', 0.1, SL - 0.1, -0.6, 14.4, D, -0.5, ['bottom']); for (const e of [-1, 1]) k.poly('shadow', [[c + e * 3.7, 14.5, 0.1], [c, 18.5, 0.1], [c, 18.5, D], [c + e * 3.7, 14.5, D]], [e * 0.7, 0.7, 0]); k.poly('shadow', [[c - 3.6, 14.4, -0.4], [c + 3.6, 14.4, -0.4], [c, 18.3, -0.4]], OUT); },
};
/** No. 250-252, 1948: a hall behind a blank gray stone front with one tall glazed opening */
const HX0 = -777.71, HX1 = -792.48, HZ = -15.43, HL = HX0 - HX1;
const HALL: BuildingSpec = {
  id: 'ch4094', name: '250-252 West 23rd Street', address: '250-252 West 23rd Street', gameId: BATCH3 ? 920102 : 4094, bbox: [HX1, HX0, HZ - 0.1, HZ + 0.1], collapse: 'faces', floors: [{ kind: 'single', h: 18 }], cornice: { h: 0, proj: 0 }, roofH: 18.7, reveal: 0.5, blades: [], ownSigns: true, tint: { limestone_smooth: [0.5, 0.52, 0.55] }, faces: [{ a: [HX0, HZ], b: [HX1, HZ], kind: 'street' }],
  build: (k, oy, l, t) => {
    begin(k, l, t, 250); k.f = t.frameFor([HX0, HZ], [HX1, HZ], oy).fr; const M: MatKey = 'limestone_smooth', c = 7.0, w = 5.2, y0 = 0.2, y1 = 11.2, dp = 0.9, a = c - w / 2, b = c + w / 2, g = l === 2 ? 0.02 : -dp;
    paint(null, 0.95); wallWith(M, 0, HL, -1.2, 18.7, [{ c, w, y0, y1 }]); paint(null, 1); k.box(M, 0, HL, 18.7, 18.95, -0.4, 0.1, ['bottom'], 1, 0.6);
    if (l < 2) { paint(null, 0.6); k.poly(M, [[a, y0, 0], [a, y0, -dp], [a, y1, -dp], [a, y1, 0]], [1, 0, 0], [0.8, 0.4, 0.4, 0.8]); k.poly(M, [[b, y0, -dp], [b, y0, 0], [b, y1, 0], [b, y1, -dp]], [-1, 0, 0], [0.4, 0.8, 0.8, 0.4]); k.poly(M, [[a, y1, 0], [a, y1, -dp], [b, y1, -dp], [b, y1, 0]], [0, -1, 0], 0.4); k.poly('stone', [[a, y0, -dp], [a, y0, 0], [b, y0, 0], [b, y0, -dp]], [0, 1, 0], 0.6); }
    paint([0.12, 0.03, 0.025], 0.9); k.wall('paint', a, b, y0, 3.1, g); paint([0.3, 0.29, 0.27], 1); k.box('paint', a, b, 3.1, 3.35, g, g + 0.5, ['back'], 1, 0.5); k.box('paint', a, b, 6.9, 7.5, g, g + 0.1, ['back'], 1, 0.8);
    for (const [p, q] of [[3.35, 6.9], [7.5, y1]]) for (let i = 0; i < 4; i++) { const s0 = a + (i * w) / 4, s1 = s0 + w / 4, m = (s0 + s1) / 2; k.rgb = t.glassRGB(false, 0.13 + 0.21 * i, w / 8, 99, 0); k.uvMap = (s, y) => [s - m, y - p]; k.wall('glass', s0, s1, p, q, g); k.rgb = null; k.uvMap = null; if (l < 2) { paint([0.2, 0.2, 0.19], 1); k.wall('paint', s0 - 0.03, s0 + 0.03, p, q, g + 0.03); } }
    if (l < 2) for (const s of [2.4, 4.8, 9.6, 12.2]) { paint(null, 0.55); k.wall(M, s, s + 0.02, 0, 18.7, 0.004); } k.resetState();
  },
  proxy: (k, oy, t) => { k.f = t.frameFor([HX0, HZ], [HX1, HZ], oy).fr; k.wall('shadow', 0, HL, -0.6, 18.8, -1); },
  lots: [{ a: [HX1, HZ], b: [HX1, 13.5], from: 4.7 }],
};
/** fifty years of weather on 208-214: long uneven streaks from the top and from every few floors (it stood beside the hotel as one clean gray) */
const TOWER_SOOT: BuildingSpec = { id: 'ch2676_soot', name: '208-214 West 23rd Street, soot', address: '', gameId: 2676, bbox: TOWER.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], ownFar: true, seat: TOWER.faces.flatMap((q) => [q.a, q.b]),
  build: (k, oy, l, t, part) => { if (part === 'distant' || l === 2) return; begin(k, l, t, 2676); for (const q of TOWER.faces) { const { fr, L } = t.frameFor(q.a, q.b, oy); k.f = fr; for (const [y, h, e] of [[59.3, 9, 0.75], [49.2, 6, 0.5], [39.1, 7, 0.55], [29.1, 5, 0.45], [19.1, 6, 0.55], [9.2, 3, 0.6], [5.0, 0.6, 0.4]]) soot(0.05, L - 0.05, y, h, e, 0.004, 1.3); } k.resetState(); }, proxy: () => {} };
export const W23_SOUTH: BuildingSpec[] = [LOFT206, TOWER, TOWER_SOOT, SYNAGOGUE, LOFT240, LOFT244, LOFT248, HALL, HOUSE264, HOUSE266];
export const W23_SOUTH_GROUPS: Record<string, string[]> = { ch_w23s_208: [LOFT206.id, TOWER.id, TOWER_SOOT.id], ch_w23s_238: [SYNAGOGUE.id], ch_w23s_240: [LOFT240.id, LOFT244.id, LOFT248.id, HALL.id], ch_w23s_264: [HOUSE264.id, HOUSE266.id] };
