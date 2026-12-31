/** A row front in another wall, where a photograph is known and the row kit's dice said otherwise. */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
export type Wall = 'pale' | 'gray' | 'tan' | 'brown' | 'red' | 'stone' | 'dark';
const SETS = ['brownstone', 'brick_paint', 'brick', 'brick_soot', 'paint', 'limestone_smooth', 'terracotta_buff'] as const, FAMILY: Record<string, { set: MatKey; tint: [number, number, number] }> = { pale: { set: 'limestone_smooth', tint: [0.86, 0.885, 0.92] }, gray: { set: 'brick_paint', tint: [2.6, 2.28, 2.5] }, tan: { set: 'terracotta_buff', tint: [0.66, 0.57, 0.45] }, brown: { set: 'brick', tint: [0.66, 0.8, 0.82] }, red: { set: 'brick', tint: [1, 0.92, 0.9] }, stone: { set: 'limestone_smooth', tint: [0.86, 0.83, 0.77] }, dark: { set: 'paint', tint: [0.05, 0.042, 0.036] } };
/** (the shared kit takes one row of piers, later kits a list of them) */
const repier = (p: any, sw: <M extends MatKey | undefined>(m: M) => M): any => (Array.isArray(p) ? p.map((q: any) => ({ ...q, mat: sw(q.mat) })) : { ...p, mat: sw(p.mat) });
/** the same front in another wall: its upper floors, piers and cornice brick; stone floors of a tower stay stone */
export function rewall(spec: BuildingSpec, wall: number, to: Wall): BuildingSpec { const { set, tint } = FAMILY[to], was: MatKey = SETS[wall], sw = <M extends MatKey | undefined>(m: M) => (m === was ? set : m) as M; return { ...spec, tint: { ...spec.tint, [set]: tint }, floors: spec.floors.map((f, i) => (i ? { ...f, mat: sw(f.mat) } : f)), ...(spec.piers ? { piers: repier(spec.piers, sw) } : {}), cornice: { ...spec.cornice, corbel: sw(spec.cornice.corbel) } }; }
