/** The switch between the two maps. Engine 9.4.6 (cccf36c3f) puts the researched houses of 1974 into the city data: 8 of our buildings are gone there, 9 are new, many have another outline or height.
 *  Turn it on in the same commit that brings that map in: with one of the two alone, fronts stand on houses that aren't there. When the map is in for good, fold map946.ts into fronts.ts, rows.ts and
 *  returns.ts and delete both files. */
export const MAP_946 = true;
import { TENDERLOIN_FRONTS as F } from './fronts';
import { TENDERLOIN_ROWS as R } from './rows';
import { RETURNS as E } from './returns';
import { FRONTS_946, GONE_946, RETURNS_946, ROWS_946 } from './map946';
import type { RowFront } from '../rowFronts';

/** described for engine 9.4.7's map, where it is lower; until that is in, its old front fits (drop this line then) */
const WAITS_947 = new Set([4077]);
const NEW = new Map(FRONTS_946.filter((f) => !WAITS_947.has(f.id)).map((f) => [f.id, f]));
export const FRONTS: RowFront[] = MAP_946 ? [...F.filter((f) => !GONE_946.includes(f.id)).map((f) => NEW.get(f.id) ?? f), ...FRONTS_946.filter((f) => !F.some((q) => q.id === f.id))] : F;
export const ROWS: Record<string, [number, number][]> = MAP_946 ? (Object.fromEntries(Object.entries({ ...R, ...ROWS_946 }).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b))) as Record<string, [number, number][]>) : R;
export const RETURNS: typeof E = MAP_946 ? { ...E, ...RETURNS_946 } : E;
