/** The landmarks east of Fifth nobody else has, and the avenues E 40th to E 46th St (sixth exteriors chat). Plugged in through ../areas.ts. */
import type { BuildingSpec } from '../facade';
import { AVENUE_BUILDINGS, AVENUE_GROUPS } from './avenues';
import { CHANIN } from './chanin';
import { CHRYSLER } from './chrysler';
import { GRAYBAR } from './graybar';
import { LINCOLN } from './lincoln';
import { MOBIL } from './mobil';
import { POST_450 } from './postOffice450';
import { RADIATOR } from './radiator';
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { chrysler: CHRYSLER, radiator: RADIATOR, graybar: GRAYBAR, chanin: CHANIN, mobil: MOBIL, lincoln: LINCOLN, post450: POST_450, ...AVENUE_BUILDINGS };
export const AREA_GROUPS: Record<string, string[]> = { chrysler: ['chrysler'], radiator: ['radiator'], graybar: ['graybar'], chanin: ['chanin'], mobil: ['mobil'], lincoln: ['lincoln'], post450: ['post450'], ...AVENUE_GROUPS };
