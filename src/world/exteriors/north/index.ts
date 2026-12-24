/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue above 35th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { DEUCE, DEUCE_GROUPS } from './deuce';
import { NORTH_ROWS } from './rows';

// (813 and 1971 are the Palisade and the Ballyhoo; 3239 keeps its W 41st St back beside the New Rotterdam's front)
let prev: RowPrev | undefined;
const ROWS = NORTH_ROWS.filter((f) => f.id !== 813 && f.id !== 1971).map((f) => (f.id === 3239 ? { ...f, faces: f.faces.slice(1), lots: f.lots.filter((w) => w[1] > -1503) } : f)).map((f) => { const r = rowSpec(f, prev); prev = r; return r.spec; });
export const NORTH_BUILDINGS: Record<string, BuildingSpec> = { ...DEUCE, ...Object.fromEntries(ROWS.map((s) => [s.id, s])) };
export const NORTH_GROUPS: Record<string, string[]> = { ...DEUCE_GROUPS, ...Object.fromEntries(ROWS.map((s) => [s.id, [s.id]])) };
