/**
 * The stepped towers of 42nd Street east of Fifth, on the game's own outlines: 501 Fifth, 50 East 42nd, the Lincoln Building, the Pershing Square
 * Building and the Chanin Building. Doors and shop kinds are the interiors index's.
 */
import type { BuildingSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { tower } from '../herald/west';
import { CHANIN, FIFTY_EAST, FIVE_ONE, LINCOLN, PERSHING } from './towerParts';

const LS: MatKey = 'limestone_smooth', TC: MatKey = 'terracotta_buff';
const base = (mat: MatKey, arched: number, h: number, n: number): FloorSpec[] => [{ kind: 'arched', h: arched, mat, trim: LS, w: 2.2, sill: 0.5, head: arched - 0.6, courseAbove: 0.4 }, ...Array.from({ length: n }, (_, i): FloorSpec => ({ kind: 'paired', h, mat, trim: LS, w: 1.05, sill: 0.8, head: h - 0.7, surround: false, ...(i === n - 1 ? { courseAbove: 0.35 } : {}) }))];
const TOWERS = [
  tower({ id: 'fifth501', name: '501 Fifth Avenue', address: '501 Fifth Avenue', parts: FIVE_ONE, gameId: 3193, storey: 3.7, bay: 2.8, wall: TC, tint: [0.82, 0.78, 0.7], seed: 501, deep: true, base: base(LS, 5.5, 3.7, 1), fronts: [
    [19.5, -1533.7, -8.1, -1533.7, [[9.4, 0.95, 21], [18.8, 1.6, 13], [2.4, 0.95, 11]]], [-8.1, -1533.7, -8, -1511.7, []]] }),
  tower({ id: 'east50', name: '50 East 42nd Street', address: '50 East 42nd Street', parts: FIFTY_EAST, gameId: 4225, storey: 3.75, bay: 2.8, wall: 'brick_paint', tint: [1.75, 1.35, 1.35], seed: 50, deep: true, base: base(LS, 5.6, 3.75, 2), fronts: [
    [180.8, -1534.5, 147.9, -1534.6, [[3.3, 0.95, 12], [12.3, 0.95, 1], [18.2, 1.6, 13], [23, 0.95, 6]]], [147.9, -1534.6, 145.6, -1532.4, []], [145.6, -1532.4, 145.6, -1507.1, [[3.2, 0.95, 2]]]] }),
  tower({ id: 'lincoln', name: 'Lincoln Building', address: '60 East 42nd Street', parts: LINCOLN, gameId: 4177, storey: 3.75, bay: 2.8, wall: LS, tint: [0.74, 0.7, 0.62], seed: 60, deep: true, strips: [0.16, 0.14, 0.115], /* light piers without a break from the base up */ base: base('limestone', 5.6, 3.75, 1), fronts: [
    [237.9, -1536.4, 186, -1536.2, [[2.9, 0.95, 9], [11.2, 1.6, 13], [18.5, 0.95, 9], [31.5, 0.95, 8], [40.3, 1.6, 13], [46.3, 0.95, 21]]], [186, -1534.5, 180.8, -1534.5, [[2.6, 0.95, 4]]], [238.2, -1474.1, 237.9, -1536.4, []]] }),
  tower({ id: 'pershing', name: 'Pershing Square Building', address: '125 Park Avenue', parts: PERSHING, gameId: 5069, storey: 3.7, bay: 2.75, wall: 'brick_paint', tint: [3.1, 2.35, 2.2], seed: 125, deep: true, arcade: TC, crown: 0.9, base: base('brick_paint', 7.4, 3.7, 1), /* one tan to brown-gray brick from the street to the top */ fronts: [
    [348.2, -1533.3, 309.8, -1533.3, [[6, 0.95, 12], [19.2, 1.6, 13], [32, 0.95, 5]]], [309.8, -1533.3, 310, -1473.5, [[29, 1.6, 13]]]] }),
  tower({ id: 'chanin', name: 'Chanin Building', address: '122 East 42nd Street', parts: CHANIN, gameId: 4487, storey: 3.7, bay: 2.7, wall: 'brick_paint', tint: [4.3, 3.35, 3.2], seed: 122, deep: true, base: base(TC, 5.8, 3.7, 2), fronts: [
    [432.7, -1533.2, 395.3, -1533.3, [[5, 0.95, 22], [18.5, 1.6, 13], [31, 0.95, 5]]], [432.8, -1473.4, 432.7, -1533.2, [[17.6, 0.95, 8], [23.7, 0.95, 6], [31.9, 0.95, 7], [35.9, 0.95, 1], [42, 0.95, 2]]]] }),
];
export const EAST: Record<string, BuildingSpec> = Object.fromEntries(TOWERS.flat().map((s) => [s.id, s]));
export const EAST_GROUPS: Record<string, string[]> = Object.fromEntries(TOWERS.map((p) => [p[0].id, p.map((s) => s.id)]));
