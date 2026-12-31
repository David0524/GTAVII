/** The landmarks east of Fifth nobody else has, and the avenues E 40th to E 46th St (sixth exteriors chat). Plugged in through ../areas.ts. */
import type { BuildingSpec } from '../facade';
import { CHANIN } from './chanin';
import { CHRYSLER } from './chrysler';
import { GRAYBAR } from './graybar';
import { MOBIL } from './mobil';
import { RADIATOR } from './radiator';
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { chrysler: CHRYSLER, radiator: RADIATOR, graybar: GRAYBAR, chanin: CHANIN, mobil: MOBIL };
export const AREA_GROUPS: Record<string, string[]> = { chrysler: ['chrysler'], radiator: ['radiator'], graybar: ['graybar'], chanin: ['chanin'], mobil: ['mobil'] };
