/** Herald Square, W 34th St, Penn and Broadway up from W 27th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { MERCYS, MERCYS_GROUPS } from './mercys';
import { MASSES, MASS_GROUPS } from './masses';

export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...MERCYS, ...MASSES };
export const AREA_GROUPS: Record<string, string[]> = { ...MERCYS_GROUPS, ...MASS_GROUPS };
