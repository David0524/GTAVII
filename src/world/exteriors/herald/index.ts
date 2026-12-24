/** Herald Square, W 34th St, Penn and Broadway up from W 27th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { withCurbs } from './curbs';
import { MERCYS, MERCYS_GROUPS } from './mercys';
import { MASSES, MASS_GROUPS } from './masses';
import { POST, POST_GROUPS } from './postoffice';
import { withSigns } from './signs34';
import { SQUARE, SQUARE_GROUPS } from './square';
import { W34, W34_GROUPS } from './w34';
import { FUMBELS, FUMBELS_GROUPS } from './fumbels';
import { GARDEN } from './garden';
import { WEST, WEST_GROUPS } from './west';

const fronts: Record<string, BuildingSpec> = { ...MERCYS, ...MASSES, ...SQUARE, ...W34, ...WEST, ...FUMBELS, ...POST, garden: GARDEN };
const groups: Record<string, string[]> = { ...MERCYS_GROUPS, ...MASS_GROUPS, ...SQUARE_GROUPS, ...W34_GROUPS, ...WEST_GROUPS, ...FUMBELS_GROUPS, ...POST_GROUPS, garden: ['garden'] };

/** the same, with 34th St's signs and what stands at the curb before each front */
const signed = withSigns(fronts, groups);
export const { AREA_BUILDINGS, AREA_GROUPS } = withCurbs(signed.fronts, signed.groups);
