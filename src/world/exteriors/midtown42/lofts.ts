/**
 * The tall lofts and office blocks of Fifth Avenue and 42nd Street: a shop floor and two carved storeys, a shaft of piers and recessed windows, a
 * cornice, bare brick on the lot lines. The street faces and doors are rowdata.ts's (rows2.ts), the outlines the game's own.
 */
import type { BuildingSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { tower } from '../herald/west';
import { NORTH_ROWS_2 } from './rows2';
import { NORTH_ROWS_3 } from './rows3';
import { LOFTS as ALL } from './towerParts';
import type { V3 } from './theater';
import { banded } from './banded';

/** drawn by the neighbors' areas: the Garment District (Sixth to Ninth, 35th to 40th) and Fifth Avenue's first block */
export const THEIRS = new Set([992, 3800, 586, 1568]);
/** W 40th opposite the park: parkSide.ts; Sixth's west side at W 42nd: sixthWest.ts */
const PARK = new Set([1787, 1067, 1883, 2499, 1169]);
const LOFTS = ALL.filter((p) => !THEIRS.has(p[0]) && p[0] !== 2980 /* the hotel: hotel.ts */ && !PARK.has(p[0]) && p[0] !== 2362 /* broadwaySouth.ts */);
const LS: MatKey = 'limestone_smooth', TC: MatKey = 'terracotta_buff';
/** wall, its tint, the base's stone: eight houses, no two neighbors alike */
const LOOKS: [MatKey, V3, MatKey][] = [[LS, [0.78, 0.75, 0.67], LS], ['brick', [0.95, 1.15, 1.15], LS], [TC, [0.88, 0.85, 0.78], TC], ['brick', [0.72, 0.8, 0.85], TC], [LS, [0.62, 0.6, 0.55], 'limestone'], [TC, [0.72, 0.66, 0.56], LS], ['brick', [1.1, 1.45, 1.5], LS], [LS, [0.7, 0.7, 0.68], LS]];
/** in walking order, so that a look repeats only eight houses on */
const ORDER = LOFTS.map((p) => p[0]).sort((a, b) => { const z = (id: number) => { const r = LOFTS.find((p) => p[0] === id)![2]; return r[0][1] * 3 + r[0][0]; }; return z(a) - z(b); });
const built = LOFTS.map((part) => {
  const [id, h] = part, row = [...NORTH_ROWS_2, ...NORTH_ROWS_3].find((r) => r.id === id)!, n = ORDER.indexOf(id), [wall, tint, stone] = LOOKS[n % 8], q = Math.round(((id * 0.618) % 1) * 10) / 10, storey = 3.65 + q * 0.5, bay = 2.55 + ((id * 0.367) % 1) * 1.0;
  if (id === 2335) return tower({ id: 'loft2335', name: '1071 Sixth Avenue', address: '1071 Avenue of the Americas', parts: [part], gameId: id, storey: 3.65, bay: 2.9, wall: 'brick', tint: [0.36, 0.4, 0.42], seed: id, deep: true, crown: 1.1, blank: 'brick', side: [0.6, 0.72, 0.78], // a dark loft of twelve storeys, a strong ledge over the third (993.json, 80snyc.bdon.org/photos/1/00993/0036.jpg)
    base: [0, 1].map((i): FloorSpec => ({ kind: 'triple', h: 3.9, mat: 'brick', trim: LS, w: 2.2, sill: 0.7, head: 3.2, surround: false, ...(i ? { courseAbove: 0.75 } : {}) })),
    fronts: row.faces.filter((f) => Math.hypot(f[2] - f[0], f[3] - f[1]) > 2).map((f): [number, number, number, number, [number, number, number][]] => [f[0], f[1], f[2], f[3], f[4] as [number, number, number][]]) });
  const base: FloorSpec[] = [{ kind: q < 0.6 ? 'arched' : 'paired', h: 4.6 + q, mat: stone, trim: LS, w: q < 0.6 ? 2.2 : 1.2, sill: 0.6, head: 4 + q, surround: false, courseAbove: 0.35 }, ...(h > 50 ? [{ kind: 'paired', h: storey, mat: stone, trim: LS, w: 1.05, sill: 0.8, head: storey - 0.7, surround: false, courseAbove: 0.3 } as FloorSpec] : [])];
  const longest = Math.max(...row.faces.map((f) => Math.hypot(f[2] - f[0], f[3] - f[1])));
  return tower({ id: `loft${id}`, name: row.address || `Loft ${id}`, address: row.address, parts: [part], gameId: id, storey, bay, wall, tint, seed: id, base, deep: true, crown: 0.7 + q * 0.7, blank: 'brick', side: [0.72 + q * 0.2, 0.86 + q * 0.12, 0.92 + q * 0.1],
    fronts: row.faces.filter((f) => Math.hypot(f[2] - f[0], f[3] - f[1]) > 2 || longest < 4).map((f): [number, number, number, number, [number, number, number][]] => [f[0], f[1], f[2], f[3], f[4] as [number, number, number][]]) });
});
export const LOFT_IDS = new Set(LOFTS.map((p) => p[0]));
export const LOFT: Record<string, BuildingSpec> = Object.fromEntries(built.flat().map((s) => [s.id, s]));
LOFT.loft72 = banded(LOFT.loft72, LOFTS.find((p) => p[0] === 72)![2] as [number, number][], 56.7, LOFT.loft72_street.roofH);
export const LOFT_GROUPS: Record<string, string[]> = Object.fromEntries(built.map((p) => [p[0].id, p.map((s) => s.id)]));
