/** The landmarks east of Fifth nobody else has, and the avenues E 40th to E 46th St (sixth exteriors chat). Plugged in through ../areas.ts. */
import type { BuildingSpec } from '../facade';
import { CHRYSLER } from './chrysler';
import { RADIATOR } from './radiator';
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { chrysler: CHRYSLER, radiator: RADIATOR };
export const AREA_GROUPS: Record<string, string[]> = { chrysler: ['chrysler'], radiator: ['radiator'] };
