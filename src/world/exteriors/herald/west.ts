/** W 34th St from Seventh to Eighth, Seventh Avenue round Penn Station, and both sides of Eighth: lofts, walk-ups and towers by the row kit
 *  (westFronts.ts), and three stepped towers of the 1920s by the mass kit on the game's own outlines (towerParts.ts). */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { massWalls, type Mass } from '../mass';
import { rowSpec, type RowPrev } from '../rowKit';
import { NELSON, NEW_YORKER, TERMINAL, type TowerPart } from './towerParts';
import { WEST_FRONTS } from './westFronts';

type P2 = [number, number]; type V3 = [number, number, number];
const ROW: Record<string, number[]> = {
  w34_ne: [2134, 1518, 456, 455, 454], w34_225: [1689], w34_nm: [3404, 4129, 2350], w34_nw: [4126, 2626, 4127, 4128], eighth_ne: [61, 2237], w34_s: [155, 479, 3838, 3913, 1784], sev_35: [806, 3196, 680],
  sev_392: [425, 474], sev_370: [3853], sev_371: [2525], sev_se: [1744, 2070], sev_363: [577], w31: [476, 2353, 1562, 2380], eighth_e: [1452, 1454, 3523, 1735], eighth_461: [2723], eighth_w: [1523, 2278, 2650, 414, 834, 979],
};
const rows: BuildingSpec[] = []; { let prev: RowPrev | undefined; for (const id of Object.values(ROW).flat()) { const f = WEST_FRONTS.find((q) => q.id === id); if (!f || !f.faces.length) continue; const r = rowSpec(f, prev); prev = r; rows.push(r.spec); } }

/** street faces with their doors [s, width, shop kind], as rowdata.ts gives them for these ids */
type Front = [number, number, number, number, [number, number, number][]];
export interface Tower { id: string; name: string; address: string; parts: TowerPart[]; gameId: number; storey: number; bay: number; wall: MatKey; tint: V3; seed: number; fronts: Front[]; min?: number; /** storeys with real openings between the shops and the shaft, on the fronts */ base?: FloorSpec[]; /** the shaft's panes in real recesses (MassSpec.deep) */ deep?: boolean; crown?: number; blank?: MatKey; /** the bare walls' own tint, when the fronts aren't of the same brick */ side?: V3 }
const SHOP = 5.6;
export function tower(t: Tower): BuildingSpec[] {
  const masses: Mass[] = t.parts.map(([, h, ring]) => ({ h, ring, kind: 'deco' })), pts = t.parts.flatMap(([, , r]) => r), own = t.parts.find((p) => p[0] === t.gameId)![2];
  const bbox: BuildingSpec['bbox'] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const walls = masses.flatMap((m) => massWalls(masses, m)), common = { name: t.name, address: t.address, gameId: t.gameId, bbox, collapse: 'faces' as const, seat: own, blades: [], reveal: 0.24, heads: 'lintel' as const, tint: { ...(t.side && t.blank ? { [t.blank]: t.side } : {}), [t.wall]: t.tint, limestone_smooth: [0.72, 0.7, 0.68] as V3, shopfront: [0.7, 0.55, 0.5] as V3 } };
  return [
    { ...common, id: t.id, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: Math.max(...masses.map((m) => m.h)), faces: walls.map(({ a, b }): FaceSpec => ({ a, b, kind: 'street' })),
      mass: { deep: t.deep, crown: t.crown, blank: t.blank, masses, storey: t.storey, bay: t.bay, seed: t.seed, wall: t.wall, above: SHOP + (t.base ?? []).reduce((n, f) => n + f.h, 0), fronts: t.fronts.map(([a, b, c, d]) => [[a, b], [c, d]] as [P2, P2]) } },
    { ...common, id: `${t.id}_street`, floors: [{ kind: 'shop', h: SHOP - 0.5, mat: 'limestone_smooth', courseAbove: 0.25, trim: 'limestone_smooth' }, ...(t.base ?? [])], cornice: { h: 0.5, proj: 0.38, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, crown: 'corbel', roofH: SHOP + (t.base ?? []).reduce((n, f) => n + f.h, 0),
      faces: t.fronts.map(([a, b, c, d, doors]): FaceSpec => { const L = Math.hypot(c - a, d - b); return { a: [a, b], b: [c, d], kind: 'street', bay: 4.2, margin: Math.min(0.5, L * 0.06), shopBay: L < 6 ? L : 4.3, hipA: true, hipB: true, doors: doors.map(([s, w, kindId]) => ({ s, w: Math.max(0.95, w), kindId: kindId || undefined })) }; }) },
  ];
}
const towers = [
  tower({ id: 'nelson', name: 'Nelson Tower', address: '450 Seventh Avenue', parts: NELSON, gameId: 4731, storey: 3.72, bay: 2.9, wall: 'terracotta_buff', tint: [0.78, 0.72, 0.62], seed: 450, fronts: [
    [-659.42, -922.92, -639.15, -922.94, [[6.84, 1.6, 13], [16.7, 0.95, 0]]], [-621.5, -934.72, -621.59, -967.56, [[28.73, 0.95, 4], [17.34, 0.95, 11]]]] }),
  tower({ id: 'newyorker', name: 'Hotel New Yorker', address: '481 Eighth Avenue', parts: NEW_YORKER, gameId: 4798, storey: 3.15, bay: 2.55, wall: 'brick', tint: [0.86, 0.95, 1.0], seed: 481, fronts: [
    [-954.53, -922.72, -894.93, -922.79, [[17.4, 0.95, 6], [28.8, 1.6, 13], [38.6, 0.95, 2]]], [-894.93, -922.79, -895.2, -982.84, [[4.6, 0.95, 8], [9.4, 0.95, 16], [13.5, 0.95, 8], [30, 1.6, 13], [42.4, 0.95, 4], [47.4, 0.95, 7], [55.9, 0.95, 21]]], [-895.2, -982.84, -954.53, -982.79, [[24.2, 0.95, 6], [30.2, 1.6, 13], [39.9, 0.95, 8], [55.5, 0.95, 2]]]] }),
  tower({ id: 'terminal', name: 'Pennsylvania Terminal Building', address: '393 Seventh Avenue', parts: TERMINAL, gameId: 5163, storey: 3.85, bay: 3.05, wall: 'terracotta_buff', tint: [0.66, 0.62, 0.55], seed: 393, fronts: [
    [-544.1, -734.84, -584.72, -734.81, [[13.76, 1.6, 13], [37.19, 0.95, 4], [27.84, 0.95, 16], [23.48, 0.95, 1], [4.2, 0.95, 10]]], [-584.72, -734.81, -584.49, -678.76, [[28, 1.6, 13]]], [-584.49, -678.76, -544.1, -678.93, []]] }),
];
export const WEST: Record<string, BuildingSpec> = Object.fromEntries([...rows, ...towers.flat()].map((s) => [s.id, s]));
export const WEST_GROUPS: Record<string, string[]> = { ...Object.fromEntries(Object.entries(ROW).map(([k, ids]) => [k, ids.map((id) => `row${id}`).filter((id) => WEST[id])])), ...Object.fromEntries(towers.map(([a, b]) => [a.id, [a.id, b.id]])) };
