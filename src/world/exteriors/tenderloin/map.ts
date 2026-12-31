/** 950 is also the outline of the three houses at Broadway and W 29th in engine's a8c5f39fe (nw29.ts).
 *  Which of engine's maps the fronts stand on; it must match the city data in public/data/chunks, or fronts stand on houses that aren't there. 946: engine 9.4.6 (in the game since Dec 25).
 *  950: the third batch of 1974 houses, 0c21c139f. Change this one number in the commit that brings that map in. The old map is fronts.ts, rows.ts and returns.ts alone; each new one is kept as
 *  the difference to it. */
export const MAP = 946 as 946 | 950;
import { TENDERLOIN_FRONTS as F } from './fronts';
import { TENDERLOIN_ROWS as R } from './rows';
import { RETURNS as E } from './returns';
import * as M946 from './map946';
import * as M950 from './map950';
import type { RowFront } from '../rowFronts';
import { FRONTS_778, ROWS_778 } from './block778';

const { FRONTS_946: FN, GONE_946: GONE, RETURNS_946: EN, ROWS_946: RN } = MAP === 950 ? M950 : M946;
const NEW = new Map(FN.map((f) => [f.id, f]));
export const FRONTS: RowFront[] = [...F.filter((f) => !GONE.includes(f.id)).map((f) => NEW.get(f.id) ?? f), ...FN.filter((f) => !F.some((q) => q.id === f.id)), ...FRONTS_778];
export const ROWS = Object.fromEntries(Object.entries({ ...R, ...RN, ...ROWS_778 }).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b))) as Record<string, [number, number][]>;
export const RETURNS: typeof E = { ...E, ...EN };
