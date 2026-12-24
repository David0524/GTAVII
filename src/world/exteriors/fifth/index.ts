/** Fifth Avenue from W 27th to W 35th St with the Empire State Building, and Madison Avenue (sixth exteriors chat). Plugged in through ../areas.ts. */
import type { BuildingSpec } from '../facade';
import { EMPIRE } from './empire';

export const AREA_BUILDINGS: Record<string, BuildingSpec> = { empire: EMPIRE };
export const AREA_GROUPS: Record<string, string[]> = { empire: ['empire'] };
