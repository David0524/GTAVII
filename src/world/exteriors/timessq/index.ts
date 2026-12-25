/** Times Square, W 42nd to W 47th Street, July 1974 (exteriors 8): this area's fronts, merged into the shared lists by ../areas.ts */
import { buildHeroBuilding, type BuildingSpec } from '../facade';
import { collectLights, type SignLight } from '../midtown42/theater';
import { AREA_BUILDINGS as NEXT, GROUP_1515 } from '../midtown42';
import { HOUSES, HOUSE_GROUPS } from './houses';
import { SIGN_IDS, signs } from './signs';

/** the signs hang on this area's houses, and Grudge's on 1515 Broadway, which still is ../midtown42's */
const SIGNS = signs((g) => HOUSES[g] ?? NEXT[g]);
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...HOUSES, ...SIGNS };
const GROUPS: Record<string, string[]> = { ...HOUSE_GROUPS, astor1515: GROUP_1515 };
export const AREA_GROUPS: Record<string, string[]> = Object.fromEntries(Object.entries(GROUPS).map(([g, ids]) => [g, [...ids, ...SIGN_IDS.filter(([q, id]) => q === g && SIGNS[id]).map(([, id]) => id)]]));
/** every lit sign for the light bake, as ../midtown42's signLights */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => Object.values(SIGNS).flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
