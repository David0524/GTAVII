/** Times Square, W 42nd to W 47th Street, July 1974 (exteriors 8): this area's fronts, merged into the shared lists by ../areas.ts */
import { buildHeroBuilding, type BuildingSpec } from '../facade';
import { collectLights, type SignLight } from '../midtown42/theater';
import { AREA_BUILDINGS as NEXT } from '../midtown42';
import { HOUSES, HOUSE_GROUPS } from './houses';
import { SIGN_IDS, signs } from './signs';

/** the signs hang on this area's houses, and Grudge's on 1515 Broadway, which still is ../midtown42's */
const SIGNS = signs((g) => HOUSES[g] ?? NEXT[g]);
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...HOUSES, ...SIGNS };
export const AREA_GROUPS: Record<string, string[]> = Object.fromEntries(Object.entries(HOUSE_GROUPS).map(([g, ids]) => [g, [...ids, ...SIGN_IDS.filter(([q, id]) => q === g && SIGNS[id]).map(([, id]) => id)]]));
/** signs that belong to a house of another area: a group of their own */
{ const rest = SIGN_IDS.filter(([g, id]) => !HOUSE_GROUPS[g] && SIGNS[id]).map(([, id]) => id); if (rest.length) AREA_GROUPS.ts_roof_signs = rest; }
/** every lit sign for the light bake, as ../midtown42's signLights */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => Object.values(SIGNS).flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
