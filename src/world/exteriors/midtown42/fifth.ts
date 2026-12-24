/**
 * Fifth Avenue, W 35th to W 42nd: the two department stores and the Knox Building. Lordling & Tailor (building 1850, 1914): limestone below, gray brick
 * above, a cut corner on W 38th. Arnold Cummerbund (3843, 1915): six white storeys on E 40th, trading on its last floors in 1974. The Knox Building
 * (4249, 1902): a hatter's ten storeys facing the Library. Storeys add up to the map's heights.
 */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { letters } from '../props';
import { begin, canopy, paint } from '../herald/mercys';
import { say, INK, type P2, type V3 } from './theater';

const LS: MatKey = 'limestone_smooth', R: MatKey = 'roofkit', GILT: V3 = [0.5, 0.4, 0.2], DULL: V3 = [0.12, 0.105, 0.08];
const box = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
/** a store's street wall: wide show windows, no awnings, no boards of other shops */
const wall = (a: P2, b: P2, o: Partial<FaceSpec> = {}): FaceSpec => ({ a, b, kind: 'street', bay: 4.4, shopBay: 5.2, margin: 0.8, quiet: [0, 999], shopKind: 5, ...o });
const rep = (n: number, f: FloorSpec, at: Record<number, Partial<FloorSpec>> = {}): FloorSpec[] => Array.from({ length: n }, (_, i) => ({ ...f, ...at[i] }));
/** letters and canopies on a store's fronts, drawn as a second part of its group */
const signsFor = (id: string, gameId: number, seat: P2[], build: NonNullable<BuildingSpec['build']>): BuildingSpec => ({ id, name: id, address: '', gameId, bbox: box(seat), collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 8, reveal: 0, seat, faces: [], build });

// ---------------------------------------------------------------- Lordling & Tailor
const LA: P2 = [-37.3, -1238.2], LB: P2 = [-35.4, -1240.2], LC: P2 = [-35.5, -1285.8], LD: P2 = [-37.3, -1285.8], LE: P2 = [-37.3, -1298.4], LS0: P2 = [-39.6, -1235.9], LSW: P2 = [-116.6, -1235.9], LNW: P2 = [-116.8, -1298.5];
const lordling: BuildingSpec = { id: 'lordling', name: 'Lordling & Tailor', address: '424 Fifth Avenue', gameId: 1850, bbox: box([LSW, LB, LNW]), collapse: 'faces', heads: 'lintel', reveal: 0.35, blades: [], ownSigns: true, seat: [LB, LC], roofH: 61.4,
  tint: { limestone_smooth: [0.8, 0.79, 0.74], limestone: [0.8, 0.79, 0.74], brick: [1.03, 1.37, 1.55], shopfront: [0.8, 0.62, 0.5], acunit: [0.45, 0.44, 0.41] },
  floors: [{ kind: 'shop', h: 6.2, mat: LS, trim: LS, courseAbove: 0.3 }, { kind: 'arched', h: 5, mat: LS, trim: LS, w: 2.7, sill: 0.4, head: 4.5, courseAbove: 0.4 }, ...rep(8, { kind: 'paired', h: 4.75, mat: 'brick', trim: LS, w: 1.35, sill: 0.8, head: 3.95, surround: false }, { 0: { mat: LS, courseAbove: 0.3 }, 7: { courseAbove: 0.4 } }), { kind: 'arched', h: 5.4, mat: LS, trim: LS, w: 2.5, sill: 0.6, head: 4.8, courseAbove: 0.3 }, { kind: 'paired', h: 4.4, mat: LS, trim: LS, w: 1.2, sill: 0.9, head: 3.6, surround: false }],
  cornice: { h: 2.4, proj: 1.6, frieze: LS, corbel: LS, cap: LS },
  faces: [wall(LB, LC, { hipB: true, doors: [{ s: 22.8, w: 3.6, kindId: 13 }] }), wall(LSW, LS0, { minLod: 1, bay: 6.4, doors: [{ s: 40, w: 1.8, kindId: 13 }] }), wall(LD, LE, { hipB: true }), wall(LE, LNW, { minLod: 1, bay: 6.6, doors: [{ s: 30, w: 1.8, kindId: 13 }] }), { a: LS0, b: LA, kind: 'street', bay: 3, shopBay: 3, margin: 0.2, quiet: [0, 99], shopKind: 5, doors: [{ s: 1.6, w: 1.6, kindId: 13 }] }, { a: LA, b: LB, kind: 'street', bay: 2.8, shopBay: 2.8, margin: 0.2, quiet: [0, 99], shopKind: 5 }, { a: LC, b: LD, kind: 'corner' }] };
const lordlingSigns = signsFor('lordling_signs', 1850, [LB, LC], (k, oy, lod, t) => { begin(k, lod, t, 424); const { fr, L } = t.frameFor(LB, LC, oy); k.f = fr; canopy(L / 2, 6, 4.5, 2.6); paint(GILT, 1); letters(k, R, 'LORDLING & TAILOR', L / 2, 5.45, 0.33, 0.62, 0.05, lod ? 2 : 0, 0.2); const s = t.frameFor(LSW, LS0, oy); k.f = s.fr; paint(GILT, 1); letters(k, R, 'LORDLING & TAILOR', s.L - 12, 5.45, 0.33, 0.55, 0.05, 2, 0.2);
  if (!lod) { k.f = fr; for (const q of [L / 2 - 9, L / 2 + 9]) { paint([0.62, 0.58, 0.48], 1); k.wall(R, q - 0.45, q + 0.45, 1.0, 1.32, 0.2); paint(INK, 1); say(k, R, 'CLOTHES ABOVE', q, 1.19, 0.206, 0.06, 0.01); say(k, R, 'YOUR STATION', q, 1.07, 0.206, 0.06, 0.01); } } k.resetState(); });

// ---------------------------------------------------------------- Arnold Cummerbund & Co.
const AW0: P2 = [-7.3, -1377.6], AW1: P2 = [-7.1, -1342.5], ANE: P2 = [46.7, -1377.7];
const cummerbund: BuildingSpec = { id: 'cummerbund', name: 'Arnold Cummerbund & Co.', address: '453 Fifth Avenue', gameId: 3843, bbox: box([AW0, AW1, ANE]), collapse: 'faces', heads: 'lintel', reveal: 0.35, blades: [], ownSigns: true, seat: [AW0, AW1], roofH: 31.1,
  tint: { limestone_smooth: [0.84, 0.83, 0.8], limestone: [0.84, 0.83, 0.8], shopfront: [0.42, 0.4, 0.38], acunit: [0.45, 0.44, 0.41] },
  floors: [{ kind: 'shop', h: 6.2, mat: LS, trim: LS, courseAbove: 0.4 }, ...rep(5, { kind: 'paired', h: 4.5, mat: LS, trim: LS, w: 1.45, sill: 0.7, head: 3.8, surround: false }, { 3: { courseAbove: 0.35 }, 4: { kind: 'arched', w: 2.4, sill: 0.5, head: 4.0 } })], cornice: { h: 2.4, proj: 1.3, frieze: LS, corbel: LS, cap: LS }, piers: { fromFloor: 1, toFloor: 4, mat: LS, w: 0.7, proj: 0.22 },
  faces: [wall(AW0, AW1, { hipA: true, doors: [{ s: 17.5, w: 3, kindId: 13 }] }), wall(ANE, AW0, { hipB: true, doors: [{ s: 27, w: 1.8, kindId: 13 }] })], lots: [{ a: AW1, b: [23.1, -1342.6], from: 15.2 }] };
const cummerbundSigns = signsFor('cummerbund_signs', 3843, [AW0, AW1], (k, oy, lod, t) => { begin(k, lod, t, 453); for (const [a, b, h] of [[AW0, AW1, 0.6], [ANE, AW0, 0.7]] as [P2, P2, number][]) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; paint(DULL, 1); letters(k, R, 'ARNOLD CUMMERBUND & CO.', L / 2, 5.4, 0.43, h, 0.05, lod ? 2 : 0, 0.2);
  if (!lod && a === AW0) for (const q of [L / 2 - 7, L / 2 + 7]) { paint([0.66, 0.6, 0.46], 1); k.wall(R, q - 0.5, q + 0.5, 1.0, 1.34, 0.2); paint(INK, 1); say(k, R, 'OLDEST STORE IN TOWN.', q, 1.2, 0.206, 0.055, 0.009); say(k, R, 'ASK THE CARPET', q, 1.08, 0.206, 0.055, 0.009); } } k.resetState(); });

// ---------------------------------------------------------------- the Knox Building
const KE0: P2 = [-38.1, -1361.6], KNE: P2 = [-38.3, -1377], KNW: P2 = [-77.8, -1376.7];
const knox: BuildingSpec = { id: 'knox', name: 'Knox Building', address: '452 Fifth Avenue', gameId: 4249, bbox: box([KE0, KNE, KNW]), collapse: 'faces', heads: 'frame', reveal: 0.35, blades: [], seat: [KNE], roofH: 45.1,
  tint: { limestone_smooth: [0.76, 0.74, 0.68], limestone: [0.72, 0.7, 0.65], acunit: [0.45, 0.44, 0.41] },
  floors: [{ kind: 'shop', h: 5.4, mat: 'limestone', trim: LS, courseAbove: 0.3 }, { kind: 'arched', h: 5, mat: 'limestone', trim: LS, w: 2.3, sill: 0.5, head: 4.4, courseAbove: 0.4 }, ...rep(7, { kind: 'paired', h: 3.9, mat: LS, trim: LS, w: 1.05, sill: 0.75, head: 3.15 }, { 6: { courseAbove: 0.4, surround: false } }), { kind: 'arched', h: 4.4, mat: LS, trim: LS, w: 1.6, sill: 0.6, head: 3.8 }], cornice: { h: 3, proj: 1.5, frieze: LS, corbel: LS, cap: 'slate' },
  faces: [{ a: KE0, b: KNE, kind: 'street', bay: 3.7, shopBay: 4.8, margin: 0.6, hipB: true }, { a: KNE, b: KNW, kind: 'street', bay: 3.9, shopBay: 4.8, margin: 0.6, hipA: true, minLod: 1 }] };

export const FIFTH: Record<string, BuildingSpec> = { lordling, lordling_signs: lordlingSigns, cummerbund, cummerbund_signs: cummerbundSigns, knox };
export const FIFTH_GROUPS: Record<string, string[]> = { lordling: ['lordling', 'lordling_signs'], cummerbund: ['cummerbund', 'cummerbund_signs'], knox: ['knox'] };
