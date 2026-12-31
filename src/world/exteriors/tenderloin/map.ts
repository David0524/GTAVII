/** 950 now means engine's 865a493bd: the third batch with map951.ts over it, and the record's outlines at Broadway and W 29th (nw29.ts).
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
import { FRONTS_951, GONE_951, ROWS_951 } from './map951';

const { FRONTS_946: FN, GONE_946: GONE, RETURNS_946: EN, ROWS_946: RN } = MAP === 950 ? M950 : M946;
const NEW = new Map(FN.map((f) => [f.id, f]));
const LAST = new Map(MAP === 950 ? FRONTS_951.map((f) => [f.id, f]) : []), OUT = MAP === 950 ? GONE_951 : [], ALL: RowFront[] = [...F.filter((f) => !GONE.includes(f.id)).map((f) => NEW.get(f.id) ?? f), ...FN.filter((f) => !F.some((q) => q.id === f.id)), ...FRONTS_778];
export const FRONTS: RowFront[] = [...ALL.filter((f) => !OUT.includes(f.id)).map((f) => LAST.get(f.id) ?? f), ...[...LAST.values()].filter((f) => !ALL.some((q) => q.id === f.id))];
export const ROWS = Object.fromEntries(Object.entries({ ...R, ...RN, ...ROWS_778, ...(MAP === 950 ? ROWS_951 : {}) }).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b))) as Record<string, [number, number][]>;
export const RETURNS: typeof E = { ...E, ...EN };
