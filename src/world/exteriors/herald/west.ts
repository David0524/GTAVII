/** W 34th St from Seventh to Ninth, Seventh Avenue round Penn Station, and both sides of Eighth: lofts, walk-ups and towers by the row kit
 *  (westFronts.ts), and two stepped towers of the 1920s by the mass kit on the game's own outlines (towerParts.ts). */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { massWalls, type Mass } from '../mass';
import { ENAMEL, rowSpec, type RowPrev } from '../rowKit';
import { bank1784, newYorkerBase, NORTH34, NY_BASE } from './north34';
import { LOFTS } from './lofts';
import { church3851, convent1599 } from './church30';
import { MORE34 } from './more34';
import { NINTH34 } from './ninth34';
import { split } from './real34';
import { BACK_112, NELSON, NEW_YORKER, W33_130, type TowerPart } from './towerParts';
import { STEPS } from './w34';
import { WALLS_WEST } from './walls34';
import { WEST30 } from './west30';
import { WEST_FRONTS } from './westFronts';

type P2 = [number, number]; type V3 = [number, number, number];
const ROW: Record<string, number[]> = {
  w34_ne: [2134, 1518, 920071, 920068, 920069, 920070], w34_225: [1689], w34_nm: [3404, 4129, 2350], w34_nw: [4126, 920066, 920019, 920018, 920132, 920131], eighth_480: [920176], eighth_ne: [2237], eighth_490: [920167], w34_s: [155, 479, 3838, 3913, 1784], sev_35: [806, 3196, 680],
  sev_392: [474], w33_137: [1320, 2102],
  w34_9ne: [1765, 1211, 311], w34_9nw: [920010, 1498, 1794], ninth_440: [1144], w34_9se: [2006, 2005, 2004, 2003], w34_330: [1069, 2514], w34_354: [957, 74, 1185], w33_9: [4113, 429], w31_9: [1897, 3042, 1326, 2378], ninth_362: [839], w31: [476, 2353, 1562, 2380], w30: [2848, 2398], church30: [3851, 1599], w31_254: [2838], eighth_e: [1452, 1454, 3523, 1735], eighth_461: [2723], eighth_w: [1523, 2278, 2650, 414, 834, 979],
};
/** walls the color photographs show painted, on houses the row kit draws (building research, MISSION_WAYS_WEST.md: sure, paint of the 1980s): wall, cornice */
const PAINTED: Record<number, [V3, V3]> = { 979: [[0.41, 0.4, 0.375], [0.02, 0.02, 0.021]], 834: [[0.56, 0.545, 0.5], [0.5, 0.485, 0.445]], 1735: [[0.15, 0.105, 0.085], [0.05, 0.043, 0.038]] /* 404 Eighth: dark, five floors, a head over its neighbors (photographs of 1923 and 1927, building research 2) */ };
/** storeys counted in a photograph where the kit's rule by height gives another number: the heights from the shop up */
const STOREYS: Record<number, number[]> = { 1735: [4.3, 3.05, 3.0, 2.95, 2.9] };
const counted = (s: BuildingSpec): BuildingSpec => { const h = STOREYS[s.gameId!]; return h ? { ...s, floors: h.map((v, i) => ({ ...s.floors[i === 0 ? 0 : i === h.length - 1 ? s.floors.length - 1 : 1], h: v })) } : s; };
const painted = (s0: BuildingSpec): BuildingSpec => { const s = counted(s0), p = PAINTED[s.gameId!]; if (!p) return s; const BP = 'brick_paint' as const; return { ...s, floors: s.floors.map((f, i) => (i ? { ...f, mat: BP } : f)), tint: { ...s.tint, brick_paint: [p[0][0] / 0.095, p[0][1] / 0.105, p[0][2] / 0.08], paint: p[1] }, cornice: { ...s.cornice, frieze: 'paint', corbel: 'paint', cap: 'paint' } }; };
const rows: BuildingSpec[] = []; { let prev: RowPrev | undefined; for (const id of Object.values(ROW).flat()) { const f = WEST_FRONTS.find((q) => q.id === id); if (!f || !f.faces.length) continue; const q0 = rowSpec(f, prev), r = { ...q0, spec: painted(q0.spec) }; prev = q0; const n = id % ENAMEL.length; rows.push(f.faces.some((q) => Math.hypot(q[2] - q[0], q[3] - q[1]) > 16) ? { ...r.spec, enamels: [...ENAMEL.slice(n), ...ENAMEL.slice(0, n)] } : r.spec); } }

/** street faces with their doors [s, width, shop kind], as rowdata.ts gives them for these ids */
type Front = [number, number, number, number, [number, number, number][]];
export interface Tower { id: string; name: string; address: string; parts: TowerPart[]; gameId: number; storey: number; bay: number; wall: MatKey; tint: V3; seed: number; fronts: Front[]; min?: number; /** its brick starts this high: a base of its own stands under it */ above?: number; /** storeys with real openings between the shops and the shaft, on the fronts */ base?: FloorSpec[]; /** the shaft's panes in real recesses (MassSpec.deep) */ deep?: boolean; crown?: number; blank?: MatKey; /** the bare walls' own tint, when the fronts aren't of the same brick */ side?: V3; kind?: Mass['kind']; others?: Mass[]; lit?: number }
const SHOP = 5.6;
export function tower(t: Tower): BuildingSpec[] {
  const masses: Mass[] = t.parts.map(([, h, ring]) => ({ h, ring, kind: t.kind ?? 'deco' })), pts = t.parts.flatMap(([, , r]) => r), own = t.parts.find((p) => p[0] === t.gameId)![2];
  const bbox: BuildingSpec['bbox'] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const walls = masses.flatMap((m) => massWalls([...masses, ...(t.others ?? [])], m)), common = { name: t.name, address: t.address, gameId: t.gameId, bbox, collapse: 'faces' as const, seat: own, blades: [], reveal: 0.24, heads: 'lintel' as const, tint: { ...(t.side && t.blank ? { [t.blank]: t.side } : {}), [t.wall]: t.tint, limestone_smooth: [0.72, 0.7, 0.68] as V3, shopfront: [1.3, 0.6, 0.5] /* bronze, darkened */ as V3 } };
  return [
    { ...common, id: t.id, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: Math.max(...masses.map((m) => m.h)), faces: walls.map(({ a, b }): FaceSpec => ({ a, b, kind: 'street' })),
      mass: { deep: t.deep, crown: t.crown, blank: t.blank, others: t.others, lit: t.lit, masses, storey: t.storey, bay: t.bay, seed: t.seed, wall: t.wall, above: t.above ?? SHOP + (t.base ?? []).reduce((n, f) => n + f.h, 0), fronts: t.fronts.map(([a, b, c, d]) => [[a, b], [c, d]] as [P2, P2]) } },
    { ...common, id: `${t.id}_street`, floors: [{ kind: 'shop', h: SHOP - 0.5, mat: 'limestone_smooth', courseAbove: 0.25, trim: 'limestone_smooth' }, ...(t.base ?? [])], cornice: { h: 0.5, proj: 0.38, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, crown: 'corbel', roofH: SHOP + (t.base ?? []).reduce((n, f) => n + f.h, 0),
      faces: t.fronts.map(([a, b, c, d, doors]): FaceSpec => { const L = Math.hypot(c - a, d - b); return { a: [a, b], b: [c, d], kind: 'street', bay: 4.2, margin: Math.min(0.5, L * 0.06), shopBay: L < 6 ? L : 4.3, hipA: true, hipB: true, doors: doors.map(([s, w, kindId]) => ({ s, w: Math.max(0.95, w), kindId: kindId || undefined })) }; }) },
  ];
}
const box = ([, x0, x1, z0, z1, , h]: (typeof STEPS)[number]): Mass => ({ h, ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], kind: 'office' }), part = ([, h, ring]: TowerPart): Mass => ({ h, ring, kind: 'office' });
const towers = [
  // the 33rd St side of 112 W 34th (1954) and the 1960 block beside it: pale brick stepping back from the street; w34.ts draws the front on 34th
  tower({ id: 'back112', name: '112 West 34th Street, 33rd St side', address: '111 West 33rd Street', parts: BACK_112, gameId: 5335, storey: 3.65, bay: 3.35, wall: 'brick_paint', tint: [4.4, 3.9, 4.7], seed: 112, kind: 'office', others: [...STEPS.map(box), ...W33_130.map(part)], fronts: [
    [-460.73, -832.01, -414.49, -832.06, [[8, 0.95, 6], [23, 1.6, 13], [38, 0.95, 4]]], [-414.49, -832.06, -391.94, -832.09, [[11, 0.95, 11]]]] }),
  tower({ id: 'w33_130', name: '130 West 34th Street, 33rd St side', address: '125 West 33rd Street', parts: W33_130, gameId: 5350, storey: 3.6, bay: 3.1, wall: 'brick_paint', tint: [3.5, 3.05, 3.8], seed: 130, kind: 'office', others: BACK_112.map(part), fronts: [
    [-498.52, -831.97, -475.65, -832, [[6, 1.6, 13], [17, 0.95, 10]]], [-475.65, -832, -460.73, -832.01, [[7, 0.95, 5]]]] }),
  tower({ id: 'nelson', name: 'Nelson Tower', address: '450 Seventh Avenue', parts: NELSON, gameId: 4731, storey: 3.72, bay: 2.9, wall: 'terracotta_buff', tint: [0.78, 0.72, 0.62], seed: 450, fronts: [
    [-659.42, -922.92, -639.15, -922.94, [[6.84, 1.6, 13], [16.7, 0.95, 0]]], [-621.5, -934.72, -621.59, -967.56, [[28.73, 0.95, 4], [17.34, 0.95, 11]]]] }),
  // closed from April 1972 to 1976: a watchman's lamp here and there, the roof sign dark (docs/refs/exteriors.md)
  tower({ id: 'newyorker', name: 'Hotel New Yorker', address: '481 Eighth Avenue', parts: NEW_YORKER, gameId: 4798, above: SHOP + 12.6, lit: 0.008, storey: 3.15, bay: 2.55, wall: 'terracotta_buff', tint: [0.6, 0.5, 0.36], seed: 481, fronts: [
    [-954.53, -922.72, -894.93, -922.79, [[17.4, 0.95, 6], [28.8, 1.6, 13], [38.6, 0.95, 2]]], [-894.93, -922.79, -895.2, -982.84, [[4.6, 0.95, 8], [9.4, 0.95, 16], [13.5, 0.95, 8], [30, 1.6, 13], [42.4, 0.95, 4], [47.4, 0.95, 7], [55.9, 0.95, 21]]], [-895.2, -982.84, -954.53, -982.79, [[24.2, 0.95, 6], [30.2, 1.6, 13], [39.9, 0.95, 8], [55.5, 0.95, 2]]]] }),
];
const nyFronts = [[-954.53, -922.72, -894.93, -922.79], [-894.93, -922.79, -895.2, -982.84], [-895.2, -982.84, -954.53, -982.79]].map(([a, b, c, d]) => ({ a: [a, b] as P2, b: [c, d] as P2, kind: 'street' as const }));
const NYT = towers.find((t) => t[0].id === 'newyorker')!, nyBase: BuildingSpec = { ...NYT[1], id: 'newyorker_base', name: 'Hotel New Yorker, stone base', lift: SHOP, floors: [{ kind: 'single', h: 13.8 }], cornice: { h: 0, proj: 0 }, roofH: NY_BASE, reveal: 0.42, tint: { ...NYT[1].tint, paint: [0.13, 0.12, 0.1] as V3 }, faces: nyFronts, blades: [], ownFar: true, build: newYorkerBase(nyFronts),
  proxy: (k, oy, t) => { for (const { a, b } of nyFronts) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.box('shadow', -0.6, L + 0.6, 12.4, 13.8, -0.3, 0.6, []); } } };
const REAL = { ...NORTH34, ...NINTH34, ...LOFTS, ...WALLS_WEST, ...WEST30, ...MORE34 };
export const WEST: Record<string, BuildingSpec> = Object.fromEntries([...rows.flatMap((r) => (REAL[r.gameId!] ? split(r, REAL[r.gameId!]) : r.gameId === 1784 ? [bank1784(r)] : r.gameId === 3851 ? [church3851(r), convent1599] : [r])), ...towers.flat(), nyBase].map((s) => [s.id, s]));
export const WEST_GROUPS: Record<string, string[]> = { ...Object.fromEntries(Object.entries(ROW).map(([k, ids]) => [k, ids.flatMap((id) => [`row${id}`, `row${id}_up`, `row${id}_low`]).filter((id) => WEST[id])])), ...Object.fromEntries(towers.map(([a, b]) => [a.id, [a.id, b.id, ...(a.id === 'newyorker' ? ['newyorker_base'] : [])]])) };
