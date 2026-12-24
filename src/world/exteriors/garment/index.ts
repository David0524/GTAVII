/** The Garment District, W 35th to W 40th between Sixth and Ninth: this area's fronts for ../areas.ts. The tall lofts are ../setback.ts over
 *  setbacks.ts (measured steps), the rest the row kit over fronts.ts; one hero group a building or a short run of street. */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { setbackSpecs, type SetbackStyle } from '../setback';
import { GARMENT_FRONTS } from './fronts';
import { GARMENT_SETBACKS } from './setbacks';
import { GARMENT_ROWS } from './rows';

/** what a building's own pictures or records say; everything else is seeded */
const STYLE: Record<number, SetbackStyle> = {
  // the Garment Center Capitol, 1921: one design on both sides of W 37th, plain buff brick on a tall stone base
  1896: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 }, 1190: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 },
  2634: { wall: 'brick', manner: 0, baseFloors: 4 }, 2840: { manner: 0 },
};
/** the kit's stone lofts are all one gray here, where dozens stand in a row: brick over a stone base, each its own brick and stone (as drawn: brick 15 to 30%) */
const BRICK: [number, number, number][] = [[1.15, 1.3, 1.5], [0.95, 1.45, 1.95], [1.4, 2.1, 2.5], [1.0, 1.9, 2.7], [1.45, 2.0, 2.0]];
const STONE: [number, number, number][] = [[0.88, 0.85, 0.8], [0.66, 0.66, 0.68], [0.8, 0.72, 0.6], [0.95, 0.94, 0.92], [0.6, 0.55, 0.48]];
function dress(spec: BuildingSpec, i: number) {
  const L = 'limestone_smooth' as const; if (!spec.floors.some((f) => f.mat === L)) return;
  spec.tint = { ...spec.tint, [L]: STONE[(spec.gameId * 7 + i) % STONE.length] };
  if (spec.gameId % 4 === 3 || spec.floors.length < 5) return; // one in four keeps its stone front
  spec.floors = spec.floors.map((f, k) => (k > 2 && f.mat === L ? { ...f, mat: 'brick' as const, trim: L } : f)); if (spec.piers) spec.piers = { ...spec.piers, fromFloor: 3, mat: 'brick' };
  spec.tint = { ...spec.tint, brick: BRICK[(spec.gameId * 3 + i) % BRICK.length] };
}
/** built so far (streets in ./rows.ts); the rest stays engine's shell until its board is judged */
const READY = /^g_sev/;
export const AREA_BUILDINGS: Record<string, BuildingSpec> = {}, AREA_GROUPS: Record<string, string[]> = {};
for (const [run, ids] of Object.entries(GARMENT_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined, last: { manner: number; brick: number } | undefined; const row: string[] = [];
  for (const id of ids) {
    const f = GARMENT_FRONTS.find((q) => q.id === id), s = GARMENT_SETBACKS.find((q) => q.id === id);
    if (s) { const r = setbackSpecs(s, f, STYLE[id], last); last = r; for (const p of r.specs) AREA_BUILDINGS[p.id] = p; AREA_GROUPS[`g_sb${id}`] = r.specs.map((p) => p.id); }
    else if (f?.faces.length) { const r = rowSpec(f, prev); prev = r; dress(r.spec, row.length); AREA_BUILDINGS[r.spec.id] = r.spec; row.push(r.spec.id); }
  }
  if (row.length) AREA_GROUPS[run] = row;
}
