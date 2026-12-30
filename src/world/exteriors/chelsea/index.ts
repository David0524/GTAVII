/** Chelsea, W 21st to W 27th from Sixth Avenue west (exteriors 7): this area's fronts, merged into the shared lists by ../areas.ts. Border and order of work:
 *  docs/exteriors/CHELSEA.md. A front goes in here only with its record in docs/research/buildings. */
import type { BuildingSpec } from '../facade';
import { W23_EIGHTH, W23_EIGHTH_GROUPS } from './w23eighth';
import { AVENUES30, AVENUES30_GROUPS } from './avenues30';
import { COLUMBA, COLUMBA_GROUPS } from './columba';
import { EIGHTH, EIGHTH_GROUPS } from './eighth';
import { HOTEL_CHELSEA, HOTEL_GROUPS } from './hotel';
import { PENN_LOW, PENN_LOW_GROUPS } from './pennlow';
import { PENN_GROUPS, PENN_SOUTH } from './penn';
import { NINTH, NINTH_GROUPS } from './ninth';
import { MASSES_IN, PENDING, PENDING_GROUPS } from './pending';
import { SEVENTH, SEVENTH_GROUPS } from './seventh';
import { SIXTH, SIXTH_GROUPS } from './sixth';
import { W23_NORTH, W23_NORTH_GROUPS } from './w23north';
import { W23_SOUTH, W23_SOUTH_GROUPS } from './w23south';
import { withNames } from './names';

const NAMED = withNames([HOTEL_CHELSEA, ...W23_SOUTH, ...EIGHTH, ...W23_NORTH, ...PENN_SOUTH, ...PENN_LOW, ...SIXTH, ...SEVENTH, ...NINTH, ...COLUMBA, ...AVENUES30, ...W23_EIGHTH, ...(MASSES_IN ? PENDING : [])], { ...HOTEL_GROUPS, ...W23_SOUTH_GROUPS, ...EIGHTH_GROUPS, ...W23_NORTH_GROUPS, ...PENN_GROUPS, ...PENN_LOW_GROUPS, ...SIXTH_GROUPS, ...SEVENTH_GROUPS, ...NINTH_GROUPS, ...COLUMBA_GROUPS, ...AVENUES30_GROUPS, ...W23_EIGHTH_GROUPS, ...(MASSES_IN ? PENDING_GROUPS : {}) });
export const AREA_BUILDINGS: Record<string, BuildingSpec> = Object.fromEntries(NAMED.specs.map((s) => [s.id, s]));
export const AREA_GROUPS: Record<string, string[]> = NAMED.groups;
