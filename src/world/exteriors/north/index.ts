/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue above 35th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { DEUCE, DEUCE_GROUPS } from './deuce';
import { NORTH_ROWS } from './rows';

let prev: RowPrev | undefined;
const ROWS = NORTH_ROWS.filter((f) => f.faces.length).map((f) => { const r = rowSpec(f, prev); prev = r; return r.spec; });
export const NORTH_BUILDINGS: Record<string, BuildingSpec> = { ...DEUCE, ...Object.fromEntries(ROWS.map((s) => [s.id, s])) };
export const NORTH_GROUPS: Record<string, string[]> = { ...DEUCE_GROUPS, ...Object.fromEntries(ROWS.map((s) => [s.id, [s.id]])) };
