/** Herald Square, W 34th St, Penn and Broadway up from W 27th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { MERCYS, MERCYS_GROUPS } from './mercys';
import { MASSES, MASS_GROUPS } from './masses';
import { SQUARE, SQUARE_GROUPS } from './square';
import { W34, W34_GROUPS } from './w34';
import { FUMBELS, FUMBELS_GROUPS } from './fumbels';
import { GARDEN } from './garden';
import { WEST, WEST_GROUPS } from './west';

export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...MERCYS, ...MASSES, ...SQUARE, ...W34, ...WEST, ...FUMBELS, garden: GARDEN };
export const AREA_GROUPS: Record<string, string[]> = { ...MERCYS_GROUPS, ...MASS_GROUPS, ...SQUARE_GROUPS, ...W34_GROUPS, ...WEST_GROUPS, ...FUMBELS_GROUPS, garden: ['garden'] };
