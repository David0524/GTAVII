/**
 * The block's empty northeast corner at Broadway and 42nd Street: the map lost what stood there when the tower of 2000 was taken out. An office building of
 * twelve storeys on the corner, two low fronts beside and behind it. The office building follows a photograph of the 1980s now (see OFFICE); the two low
 * fronts are still invented (north_massing.json says so). Drawn only once engine has the three buildings (CORNER_SOLID): a front one can walk through is worse than a lot.
 */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit } from '../kit';
import { tower } from '../herald/west';
import { begin } from '../herald/mercys';
import { rowSpec } from '../rowKit';
import type { RowFront } from '../rowFronts';
import type { TowerPart } from '../herald/towerParts';
import { CORNER_ID as ID, CORNER_SOLID, OFFICE_RING } from './terrace';
import { shopSign, TUBE, type Lod, type P2 } from './theater';


/** 1472 to 1480 Broadway, after the record of research 1 (docs/research/buildings/995.md, confidence C: a photograph of the 1980s): dark red-brown brick
 *  round a curved corner, two light storeys of wide windows over the shops, two light, framed storeys and a cornice at the top. Twelve storeys are in the
 *  record; the height and the outline are ours. */
const LIGHT = 'terracotta_buff' as const, SHAFT = 38.4, TOP = 47, OFFICE: TowerPart = [ID.office, SHAFT, OFFICE_RING];
const base: FloorSpec[] = [{ kind: 'triple', h: 3.7, mat: 'paint', trim: 'paint', w: 1.1, sill: 0.5, head: 3.2, surround: false }, { kind: 'paired', h: 4.4, mat: LIGHT, trim: LIGHT, w: 1.45, sill: 0.6, head: 3.7, surround: false, courseAbove: 0.45 }];
const STREET: [number, number, number, number, [number, number, number][]][] = [
  [-550.2, -1588.7, -545, -1571.8, [[8.6, 1.6, 13], [3, 0.95, 12]]], [-545, -1571.8, -543.6, -1569.2, []], [-543.6, -1569.2, -541.2, -1567, [[1.6, 0.95, 8]]], [-541.2, -1567, -538.3, -1565.5, []], [-538.3, -1565.5, -535, -1564.7, []], [-535, -1564.7, -512, -1564.7, [[6, 0.95, 8], [14, 0.95, 21], [20, 0.95, 12]]]];
const office = tower({ id: 'broadway1472', name: '1472 Broadway', address: '1472 Broadway', parts: [OFFICE], gameId: ID.office, storey: 3.5, bay: 2.3, wall: 'brick', tint: [0.36, 0.42, 0.43], seed: 1472, base, deep: true, blank: 'brick', side: [0.42, 0.47, 0.48], fronts: STREET });
office[1].tint = { ...office[1].tint, paint: [0.05, 0.055, 0.05], terracotta_buff: [0.95, 0.92, 0.88] };
const crown: BuildingSpec = { ...office[1], id: 'broadway1472_top', base: SHAFT, floors: [{ kind: 'paired', h: 3.8, mat: LIGHT, trim: LIGHT, w: 0.95, sill: 0.8, head: 3.1, courseAbove: 0.3 }, { kind: 'paired', h: 3.6, mat: LIGHT, trim: LIGHT, w: 0.95, sill: 0.7, head: 2.9 }], cornice: { h: 1.2, proj: 1.25, frieze: LIGHT, corbel: LIGHT, cap: LIGHT }, piers: { fromFloor: 0, toFloor: 1, mat: LIGHT, w: 0.4, proj: 0.14 }, crown: 'corbel', roofH: TOP - SHAFT, roof: [...OFFICE_RING].reverse(),
  faces: STREET.map(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b); return { a: [a, b] as P2, b: [c, d] as P2, kind: 'street' as const, bay: L < 6 ? L : 3.3, margin: Math.min(0.5, L * 0.08) }; }), lots: [{ a: [-512, -1564.7], b: [-512, -1594], from: 0 }, { a: [-550.2, -1594], b: [-550.2, -1588.7], from: 0 }, { a: [-512, -1594], b: [-550.2, -1594], from: 0 }] };
const rows: RowFront[] = [
  { id: ID.low, address: '148 WEST 42 STREET', year: 1921, h: 9.4, style: 7, faces: [[-511.7, -1567, -489.4, -1566.8, [[4, 0.95, 1], [11, 0.95, 15], [18, 0.95, 5]]]], lots: [], fills: [] },
  { id: ID.back, address: '145 WEST 43 STREET', year: 1909, h: 22, style: 3, faces: [[-489.4, -1625.6, -550.2, -1625.2, [[5, 0.95, 16], [14, 0.95, 6], [23, 1.6, 13], [33, 0.95, 2], [42, 0.95, 9], [52, 0.95, 12]]]], lots: [], fills: [] }];
/** the hot dog chain's sign round the corner (content/brands.json, brand.nadines) */
const SIGN: [P2, P2][] = [[[-546.8, -1577.5], [-545, -1571.8]], [[-543.6, -1569.2], [-541.2, -1567]], [[-535, -1564.7], [-527, -1564.7]]];
const nadines: BuildingSpec = { id: 'nadines_sign', name: "Nadine's Infamous, sign", address: '', gameId: ID.office, bbox: [-546, -527, -1572, -1564], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 7, reveal: 0, seat: OFFICE[2], faces: [],
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { begin(k, lod, t, 1916); SIGN.forEach(([a, b], i) => { const { fr, L } = t.frameFor(a, b, oy); k.f = { ...fr, ox: fr.ox + fr.nx * 0.35, oz: fr.oz + fr.nz * 0.35 }; shopSign(k, 0.1, L - 0.1, 6.3, [["NADINE'S", 'INFAMOUS'], ["NADINE'S", 'HOT DOGS'], ["NADINE'S", 'FRANKS  FRIES']][i] as [string, string], 'neon', i === 1 ? TUBE.green : TUBE.gold, [0.04, 0.1, 0.05], lod); }); k.resetState(); } };
const list = CORNER_SOLID ? [...office, crown, nadines, ...rows.map((r) => rowSpec(r).spec)] : [];
export const CORNER: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const CORNER_GROUPS: Record<string, string[]> = CORNER_SOLID ? { broadway1472: ['broadway1472', 'broadway1472_street', 'broadway1472_top', 'nadines_sign'], ...Object.fromEntries(rows.map((r) => [`row${r.id}`, [`row${r.id}`]])) } : {};
