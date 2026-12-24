/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue above 35th: this area's fronts, merged into the shared lists by ../areas.ts */
import { buildHeroBuilding, type BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { DEUCE, DEUCE_GROUPS } from './deuce';
import { NORTH_ROWS } from './rows';
import { TOWERS, TOWER_GROUPS } from './towers';
import { rowSigns } from './rowSigns';
import { collectLights, type SignLight } from './theater';

// (813 and 1971 are the Palisade and the Ballyhoo; 3239 keeps its W 41st St back beside the New Rotterdam's front)
let prev: RowPrev | undefined;
const ROWS = NORTH_ROWS.filter((f) => f.id !== 813 && f.id !== 1971).map((f) => (f.id === 3239 ? { ...f, faces: f.faces.slice(1), lots: f.lots.filter((w) => w[1] > -1503) } : f)).map((f) => { const r = rowSpec(f, prev); prev = r; return r.spec; });
const SIGNS = new Map(ROWS.map((s) => [s.id, rowSigns(s)]).filter((q): q is [string, BuildingSpec] => !!q[1]));
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...DEUCE, ...TOWERS, ...Object.fromEntries([...ROWS, ...SIGNS.values()].map((s) => [s.id, s])) };
export const AREA_GROUPS: Record<string, string[]> = { ...DEUCE_GROUPS, ...TOWER_GROUPS, ...Object.fromEntries(ROWS.map((s) => [s.id, [s.id, ...(SIGNS.has(s.id) ? [SIGNS.get(s.id)!.id] : [])]])) };
/** every lit sign on 42nd Street for the light bake: marquees, blades, shop boxes; `oy`: the house's ground height, as the loader seats it */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => [...Object.values(DEUCE), ...SIGNS.values()].flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
