/** Chelsea, W 21st to W 27th from Sixth Avenue west (exteriors 7): this area's fronts, merged into the shared lists by ../areas.ts. Border and order of work:
 *  docs/exteriors/CHELSEA.md. A front goes in here only with its record in docs/research/buildings. */
import type { BuildingSpec } from '../facade';
import { HOTEL_CHELSEA, HOTEL_GROUPS } from './hotel';

export const AREA_BUILDINGS: Record<string, BuildingSpec> = { [HOTEL_CHELSEA.id]: HOTEL_CHELSEA };
export const AREA_GROUPS: Record<string, string[]> = { ...HOTEL_GROUPS };
