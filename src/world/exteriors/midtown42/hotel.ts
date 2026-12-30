/**
 * The Hotel Dicey, 250 West 43rd Street (1929): tan brick, hundreds of small single windows on every side, a tall bare slab at the west end with the hotel's
 * painted board high on it, the rest stepping down toward the east, a small lit sign on the highest roof. After a color photograph of 1978 from Eighth and
 * W 42nd, for shape and content only (docs/research/buildings/BUILT_VS_EVIDENCE.md, west branch). Heights of the steps by eye. West of it, where the map has
 * two later buildings of 43 and 36 m, that picture shows nothing over 25 m: two low fronts here, their looks a guess (confidence C).
 */
import type { BuildingSpec, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, storey, type Group } from '../herald/mercys';
import { tower } from '../herald/west';
import type { Mass } from '../mass';
import { even, runs, shopRow } from './deuce';
import { cornice, roof } from './eighth';
import { boxHouse } from './filledIn';
import { ink } from './lettering';
import { NORTH_ROWS_3 } from './rows3';
import { glow, INK, RED_LETTER, TUBE, type Lod, type P2, type V3 } from './theater';

const R: MatKey = 'roofkit', B: MatKey = 'brick_paint', LS: MatKey = 'limestone_smooth', TAN: V3 = [3.6, 2.4, 2.05] /* 0.34, 0.25, 0.165: the texture itself leans to green */, N = -1625.9, S = -1594.55, W = -814.3, SLAB = -807, HS = 71.5;
const box = (w: number, e: number, n = N, s = S): P2[] => [[e, n], [e, s], [w, s], [w, n]];
/** the west slab: hides the shaft's wall behind it, and is drawn below */
const slab: Mass = { h: HS, kind: 'deco', ring: box(W, SLAB) };
const row = NORTH_ROWS_3.find((r) => r.id === 2980)!, base: FloorSpec[] = [{ kind: 'arched', h: 5.0, mat: LS, trim: LS, w: 2.2, sill: 0.6, head: 4.4, surround: false, courseAbove: 0.35 }];
const shaft: P2[] = [[-787, N], [-787, S], [-795, S], [-795, -1601], [-798, -1601], [-798, S], [SLAB, S], [SLAB, N]];
const [body, street] = tower({ id: 'loft2980', name: 'Hotel Dicey', address: '250 West 43rd Street', gameId: 2980, storey: 2.95, bay: 2.15, wall: B, tint: TAN, seed: 2980, base, others: [slab], lit: 0.22,
  parts: [[2980, 66.5, shaft], [2980, 60, box(-787, -779)], [2980, 51.5, box(-779, -774)], [2980, 43.5, box(-774, -770.2)], [2980, 75.5, box(-804, -792, -1620, -1603)]],
  fronts: row.faces.map((f): [number, number, number, number, [number, number, number][]] => [f[0], f[1], f[2], f[3], f[4] as [number, number, number][]]) });
/** the slab: bare walls west and south with a few windows at the inner edge, windows on the street, the painted board, the sign on the roof */
const wall = (k: Kit, len: number, side: 'w' | 's' | 'n' | 'e', lod: Lod) => { const y0 = side === 'n' ? street.roofH : side === 'e' ? 65 : -1.2, y1 = HS - 0.5, n = Math.floor((y1 - 14) / 2.95);
  if (side === 'e') { paint(null, 0.92); k.wall(B, 0, len, y0, y1); } else { const cs = side === 'n' ? even(0.6, len - 0.6, 3) : side === 's' ? [len - 0.95] : even(len * 0.7, len - 0.4, 3); paint(null, 0.9); k.wall(B, 0, len, y0, 14);
    for (let f = 0; f < n; f++) { const y = 14 + f * 2.95; paint(null, 0.92); storey(B, len, y, y + 2.95, cs.map((c): Group => ({ c, w: 0.95, n: 1, y0: y + 0.85, y1: y + 2.4 })), 0.16, { lit: 0.2, blinds: 0.6, sill: B }); } paint(null, 0.92); k.wall(B, 0, len, 14 + n * 2.95, y1); }
  paint(null, 1); k.box(LS, -0.03, len + 0.03, y1, HS, -0.35, 0.12, ['bottom', 'back'], 1, 0.8); if (lod < 2) runs(k, even(0, len, Math.max(2, Math.round(len / 5))).map((c): P2 => [c - 1.6, c + 1.6]), y1, 9, 0.5, lod);
  if (side === 'w') { const a = len * 0.36, b = a + 8.6; paint([0.56, 0.54, 0.47], 0.95); k.wall(R, a, b, 52.5, 64.5, 0.02); paint([0.05, 0.1, 0.24], 0.95); k.wall(R, a, b, 46.5, 52.5, 0.02); ink(k, 'HOTEL', (a + b) / 2, 49.7, 0.04, 2.3, 7.4, { face: 'gothic', ink: [0.6, 0.58, 0.5] }, lod, R); ink(k, 'DICEY', (a + b) / 2, 47.0, 0.04, 2.3, 7.4, { face: 'gothic', ink: [0.6, 0.58, 0.5] }, lod, R); { ink(k, '500 ROOMS', (a + b) / 2, 61.6, 0.04, 1.5, 7.2, { face: 'gothic', ink: INK }, lod, R); ink(k, 'ALL OF THEM', (a + b) / 2, 59.2, 0.04, 1.3, 7.2, { face: 'gothic', ink: INK }, lod, R); ink(k, 'NEAR', (a + b) / 2, 56.9, 0.04, 1.3, 5, { face: 'gothic', ink: INK }, lod, R); ink(k, 'SOMETHING', (a + b) / 2, 54.2, 0.04, 1.6, 7.2, { face: 'gothic', ink: RED_LETTER }, lod, R); } } };
const SIDES: [P2, P2, 'w' | 's' | 'n' | 'e'][] = [[[SLAB, N], [W, N], 'n'], [[W, N], [W, S], 'w'], [[W, S], [SLAB, S], 's'], [[SLAB, S], [SLAB, N], 'e']];
const west: BuildingSpec = { ...street, id: 'dicey_slab', floors: [{ kind: 'single', h: HS }], cornice: { h: 0, proj: 0 }, crown: undefined, roofH: HS, ownSigns: true, keepFar: true, bbox: [W, SLAB, N, S], tint: { brick_paint: TAN }, faces: SIDES.filter((q) => q[2] !== 'e').map(([a, b]) => ({ a, b, kind: 'street' as const })),
  build: (k, oy, lod, t) => { SIDES.forEach(([a, b, d], i) => { begin(k, lod, t, 2981 + i); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; wall(k, L, d, lod); k.resetState(); }); roof(k, oy, W, SLAB, N, S, HS - 0.3); k.resetState();
    // on the highest roof, small: the name in script over HOTEL, on an iron frame, to the south
    const { fr, L } = t.frameFor([-804, -1603.4], [-792, -1603.4], oy); begin(k, lod, t, 2990); k.f = fr; const y = 76, c = L / 2; paint([0.1, 0.09, 0.08], 0.8); for (const s of [c - 4, c, c + 4]) { k.bar('iron', [s, y - 0.8, 0], [s, y + 5.4, 0], 0.09); if (lod < 2) k.bar('iron', [s, y - 0.8, -2], [s, y + 4, 0], 0.07); } for (const v of [y + 0.1, y + 2.2, y + 5.2]) k.bar('iron', [c - 4.4, v, 0], [c + 4.4, v, 0], 0.07);
    k.uvMap = () => [0, 2001]; ink(k, 'Dicey', c, y + 2.4, 0.12, 2.6, 7.6, { face: 'script', ink: TUBE.red }, lod, 'globe'); k.uvMap = () => [0, 2001]; ink(k, 'HOTEL', c, y + 0.25, 0.12, 1.7, 7.4, { face: 'gothic', ink: TUBE.red }, lod, 'globe'); k.uvMap = null; glow(k, [c, y + 2.6, 0.2], [4, 0, 0], [0, 2.4, 0], [0, 0, 1], TUBE.red, 0.4); k.resetState(); },
  proxy: (k, oy, t) => { for (const [a, b, d] of SIDES) { if (d === 'e') continue; const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -1.2, HS, -0.1); } k.worldPoly('shadow', [[W, oy + HS - 0.6, N], [W, oy + HS - 0.6, S], [SLAB, oy + HS - 0.6, S], [SLAB, oy + HS - 0.6, N]], [0, 1, 0]); } };
/** what stood low west of it */
const low = (id: string, gameId: number, name: string, b: [number, number, number, number], h: number, was: number, tint: V3, sign: Parameters<typeof shopRow>[5], floors: number): BuildingSpec => ({ ...boxHouse({ id, gameId, name, box: b, h, m: 'brick_soot', tint: { brick_soot: tint }, street: { n: (k, t, len, lod) => {
  shopRow(k, t, len, Math.max(1, Math.round(len / 5)), [18, 13, 20], sign, lod, 0.4, 'brick_soot'); const f = (h - 0.9 - 4.6) / floors; for (let i = 0; i < floors; i++) { const y = 4.6 + i * f; paint(null, 0.9); storey('brick_soot', len, y, y + f, even(0.5, len - 0.5, Math.round(len / 2.4)).map((c): Group => ({ c, w: 1.4, n: 1, y0: y + 0.8, y1: y + f - 0.45 })), 0.2, { lit: 0.1, blinds: 0.5, sill: 'stone' }); } cornice(k, len, h, 0.35, [0.08, 0.07, 0.06], lod); } } }), cut: { ring: [b[0] - 0.05, b[2] - 0.45, b[1] + 0.05, b[2] - 0.45, b[1] + 0.05, b[3] + 0.05, b[0] - 0.05, b[3] + 0.05], h: was + 4 } });
export const HOTEL: Record<string, BuildingSpec> = Object.fromEntries([{ ...body, cut: { ring: [W - 0.05, N - 0.45, -770.15, N - 0.45, -770.15, S + 0.05, W - 0.05, S + 0.05], h: 80 } }, street, west,
  low('w43_266', 3847, '266 West 43rd Street', [-836.65, -821.45, -1626, -1594.6], 11.5, 43.2, [0.9, 0.82, 0.74], [[['GARAGE', 'DAY  NIGHT  TRANSIENT'], 'opal', INK, [0.3, 0.27, 0.2]], [['STAGE SCENERY', 'HAULED'], 'opal', RED_LETTER, [0.3, 0.27, 0.2]]], 2),
  low('w43_262', 3848, '262 West 43rd Street', [-821.35, -814.4, -1626, -1594.6], 8.2, 36.2, [0.7, 0.62, 0.56], [[['LUNCH', 'STAGE DOOR SPECIAL'], 'neon', TUBE.gold, [0.03, 0.03, 0.035]]], 1)].map((q) => [q.id, q]));
export const HOTEL_GROUP = ['loft2980', 'loft2980_street', 'dicey_slab'], HOTEL_LOW = ['w43_266', 'w43_262'];
