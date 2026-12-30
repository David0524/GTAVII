/** Times Square, W 42nd to W 47th Street, July 1974 (exteriors 8): this area's fronts, merged into the shared lists by ../areas.ts */
import { buildHeroBuilding, type BuildingSpec } from '../facade';
import { collectLights, type SignLight } from '../midtown42/theater';
import { AREA_BUILDINGS as NEXT, TO_TIMES_SQUARE } from '../midtown42';
import { BOOTHS } from './booths';
import { BRONZES } from './bronzes';
import { foot1500, front1515 } from './foot1500';
import { HOUSES, HOUSE_GROUPS } from './houses';
import { SIGN_IDS, signs } from './signs';
import { stateColumns } from './state';
import { streetLight } from './streetLight';

/** the trade's own fronts (trade.ts) stand in these shop bays: no awnings, boards or shutters of the kit's there */
for (const [id, x, from, to] of [['row1970', -623.6, 7.3, 14.3], ['row3910', -550.2, 4.3, 24]] as [string, number, number, number][]) { const f = NEXT[id]?.faces.find((q) => Math.abs(q.b[0] - x) < 0.3 && Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 12); if (f) f.quiet = [from, to]; }
for (const id of ['ts_w46b_street', 'ts_711_street', 'ts_island_street', 'ts_1552_street', 'ts_717_street', 'ts_719_street', 'ts_w46c_street', 'ts_w46d_street', 'ts_w46e_street', 'ts_1560_street']) for (const f of HOUSES[id].faces) f.quiet = [-1, 99];
/** the signs hang on this area's houses, and on three of ../midtown42's */
const SIGNS = signs((g) => HOUSES[g] ?? NEXT[g]);
const GROUND = streetLight((id) => HOUSES[id] ?? NEXT[id]);
/** past the modelled city the data holds no house: such a front names none (engine's rule, goneFronts.ts: a front whose house is not in the data stays out) */
const free = (all: Record<string, BuildingSpec>) => Object.fromEntries(Object.entries(all).map(([id, b]) => [id, b.host ? { ...b, gameId: 0 } : b]));
export const AREA_BUILDINGS: Record<string, BuildingSpec> = free({ ...HOUSES, ts_state_columns: stateColumns(HOUSES.ts_state), ts_1500_foot: foot1500(NEXT.broadway1500), ts_1515_front: front1515(NEXT.astor1515), ...SIGNS, ...BOOTHS, ...BRONZES, ...Object.fromEntries(GROUND.map(([, b]) => [b.id, b])) });
const GROUPS: Record<string, string[]> = { ...HOUSE_GROUPS, ts_state: [...HOUSE_GROUPS.ts_state, 'ts_state_columns'], ...TO_TIMES_SQUARE, broadway1500: [...TO_TIMES_SQUARE.broadway1500, 'ts_1500_foot'], astor1515: [...TO_TIMES_SQUARE.astor1515, 'ts_1515_front'] };
export const AREA_GROUPS: Record<string, string[]> = { recruiting: ['recruiting'], ticket_booth: ['ticket_booth'], duffy_statue: ['duffy_statue'], cohan_statue: ['cohan_statue'], ...Object.fromEntries(Object.entries(GROUPS).map(([g, ids]) => [g, [...ids, ...SIGN_IDS.filter(([q, id]) => q === g && SIGNS[id]).map(([, id]) => id), ...GROUND.filter(([q]) => q === g).map(([, b]) => b.id)]])) };
/** every lit sign for the light bake, as ../midtown42's signLights */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => [...Object.values(SIGNS), ...Object.values(BOOTHS)].flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
