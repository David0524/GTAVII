/**
 * The block's empty northeast corner at Broadway and 42nd Street: the map lost what stood there when the tower of 2000 was taken out. An office building of
 * twelve storeys on the corner, two low fronts beside and behind it. What stood there is from memory, not from a source (north_massing.json says
 * so). Drawn only once engine has the three buildings (CORNER_SOLID): a front one can walk through is worse than a lot.
 */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit } from '../kit';
import { tower } from '../herald/west';
import { begin } from '../herald/mercys';
import { rowSpec } from '../rowKit';
import type { RowFront } from '../rowFronts';
import type { TowerPart } from '../herald/towerParts';
import { shopSign, TUBE, type Lod, type P2 } from './theater';

/** set true, with the ids engine gives the three, when they stand in the map */
export const CORNER_SOLID: boolean = false;
const ID = { office: 6140, low: 6141, back: 6142 };
const OFFICE: TowerPart = [ID.office, 47, [[-512, -1564.7], [-535, -1564.7], [-541, -1567.3], [-545, -1571.8], [-550.2, -1588.7], [-550.2, -1594], [-512, -1594]]];
const base: FloorSpec[] = [{ kind: 'paired', h: 4.6, mat: 'terracotta_buff', trim: 'terracotta_buff', w: 1.35, sill: 0.6, head: 4, surround: false, courseAbove: 0.4 }];
const office = tower({ id: 'broadway1472', name: '1472 Broadway', address: '1472 Broadway', parts: [OFFICE], gameId: ID.office, storey: 3.6, bay: 2.7, wall: 'terracotta_buff', tint: [0.84, 0.8, 0.72], seed: 1472, base, deep: true, crown: 1.3, blank: 'brick', side: [0.8, 0.92, 0.98], fronts: [
  [-550.2, -1588.7, -545, -1571.8, [[8.6, 1.6, 13], [3, 0.95, 12]]], [-545, -1571.8, -541, -1567.3, []], [-541, -1567.3, -535, -1564.7, [[3.2, 0.95, 8]]], [-535, -1564.7, -512, -1564.7, [[6, 0.95, 8], [14, 0.95, 21], [20, 0.95, 12]]]] });
const rows: RowFront[] = [
  { id: ID.low, address: '148 WEST 42 STREET', year: 1921, h: 9.4, style: 7, faces: [[-511.7, -1567, -489.4, -1566.8, [[4, 0.95, 1], [11, 0.95, 15], [18, 0.95, 5]]]], lots: [], fills: [] },
  { id: ID.back, address: '145 WEST 43 STREET', year: 1909, h: 22, style: 3, faces: [[-489.4, -1625.6, -550.2, -1625.2, [[5, 0.95, 16], [14, 0.95, 6], [23, 1.6, 13], [33, 0.95, 2], [42, 0.95, 9], [52, 0.95, 12]]]], lots: [], fills: [] }];
/** the hot dog chain's sign round the corner (content/brands.json, brand.nadines) */
const SIGN: [P2, P2][] = [[[-545, -1571.8], [-541, -1567.3]], [[-541, -1567.3], [-535, -1564.7]], [[-535, -1564.7], [-527, -1564.7]]];
const nadines: BuildingSpec = { id: 'nadines_sign', name: "Nadine's Infamous, sign", address: '', gameId: ID.office, bbox: [-546, -527, -1572, -1564], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 7, reveal: 0, seat: OFFICE[2], faces: [],
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { begin(k, lod, t, 1916); SIGN.forEach(([a, b], i) => { const { fr, L } = t.frameFor(a, b, oy); k.f = { ...fr, ox: fr.ox + fr.nx * 0.35, oz: fr.oz + fr.nz * 0.35 }; shopSign(k, 0.1, L - 0.1, 6.3, [["NADINE'S", 'INFAMOUS'], ["NADINE'S", 'HOT DOGS'], ["NADINE'S", 'FRANKS  FRIES']][i] as [string, string], 'neon', i === 1 ? TUBE.green : TUBE.gold, [0.04, 0.1, 0.05], lod); }); k.resetState(); } };
const list = CORNER_SOLID ? [...office, nadines, ...rows.map((r) => rowSpec(r).spec)] : [];
export const CORNER: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const CORNER_GROUPS: Record<string, string[]> = CORNER_SOLID ? { broadway1472: ['broadway1472', 'broadway1472_street', 'nadines_sign'], ...Object.fromEntries(rows.map((r) => [`row${r.id}`, [`row${r.id}`]])) } : {};
