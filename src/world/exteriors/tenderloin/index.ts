/** The Tenderloin, W 27th to W 33rd between Fifth and Seventh: this area's fronts, merged into the shared lists by ../areas.ts. The named
 *  buildings are their own files; the rest is the row kit over fronts.ts (tools/exteriors/rowdata.ts), one hero group a run of street front
 *  (rows.ts), so a corner house's two fronts change detail by their own street. */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { CORWIN, CORWIN_GROUPS } from './corwin';
import { TENDERLOIN_FRONTS } from './fronts';
import type { RowFront } from '../rowFronts';
import { GRAND, GRAND_GROUPS } from './grand';
import { TENDERLOIN_ROWS } from './rows';
import { WALK, WALK_GROUPS } from './walk';
import { MARTINGALE, MARTINGALE_GROUPS } from './martingale';
import { signPart, type WallSign } from './signs';
import { TOWER1250, TOWER1250_GROUPS } from './tower1250';

/** seventy years of soot fell unevenly: the kit's red brick as it comes, plum, brown, liver-gray, near-black by turns, so a block isn't one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.62, 0.66, 0.78], [0.72, 0.86, 0.86], [0.5, 0.62, 0.72], [0.84, 0.74, 0.76], [0.62, 0.8, 0.95]];
/** what the row data misses: a face it could not read, and walls that open now that a neighbor stands at its real height */
const FACES: Record<number, RowFront['faces']> = { 2989: [[-285.23, -657.27, -291.37, -657.27, [[3.07, 0.95, 11]]]] };
const LOTS: Record<number, BuildingSpec['lots']> = { 2140: [{ a: [-206.87, -626.87], b: [-220.36, -626.8], from: 24.6 }] };
/** walls that carry a sign from narrative's list instead of the kit's stock ad: building -> wall index in its lots */
const PLAIN: Record<number, number[]> = { 3978: [0] };
const SIGNS: Record<string, { gameId: number; list: WallSign[] }> = {
  t_w31s_b6a: { gameId: 3978, list: [
    { a: [-285.58, -656.98], b: [-285.29, -637.94], s: 8.6, y: 13, w: 14, h: 9.5, lines: ['DRIZZLEMAN', 'UMBRELLAS · CANES', 'PRAY FOR US'], style: 'ghost', ground: [0.3, 0.29, 0.25], ink: [0.05, 0.05, 0.07] },
    { a: [-270.38, -656.99], b: [-285.58, -656.98], s: 8.4, y: 7.8, w: 11.5, h: 0.95, lines: ['MADAME ORLANDA WIGS'], style: 'board', ground: [0.23, 0.05, 0.1], ink: [0.58, 0.52, 0.42] },
    { a: [-257.18, -657], b: [-270.38, -656.99], s: 6.6, y: 7.8, w: 10, h: 0.9, lines: ['NEVERFADE SILK FLOWERS'], style: 'board', ground: [0.5, 0.47, 0.38], ink: [0.04, 0.12, 0.06] },
  ] },
  t_bwayw_31: { gameId: 1361, list: [{ a: [-275.79, -705.78], b: [-282.79, -723.39], s: 9.4, y: 8.3, w: 14, h: 1.05, lines: ['SHADY SAM SUNGLASSES'], style: 'board', ground: [0.55, 0.38, 0.05], ink: [0.03, 0.03, 0.035] }] },
  t_bwaye_30: { gameId: 2140, list: [{ a: [-221.05, -626.84], b: [-209.63, -597.05], s: 15.5, y: 8.4, w: 19, h: 1.1, lines: ['MADIGAN DOLLS WHOLESALE'], style: 'board', ground: [0.05, 0.075, 0.13], ink: [0.58, 0.55, 0.47] }] },
};
/** Fifth Avenue's own fronts are the sixth exteriors chat's (738, 1508 and 2740 stay here, their side-street fronts) */
const READY = /^t_(?!fifth|w2[789][ns]_5b|w3[0123][ns]_5b)/, NOT_MINE = new Set([152, 434, 444, 645, 1368, 1390, 1482, 2068, 2460, 3704, 4910]);
export const AREA_BUILDINGS: Record<string, BuildingSpec> = Object.fromEntries([...CORWIN, ...TOWER1250, ...GRAND, ...WALK, ...MARTINGALE].map((s) => [s.id, s]));
export const AREA_GROUPS: Record<string, string[]> = { ...CORWIN_GROUPS, ...TOWER1250_GROUPS, ...GRAND_GROUPS, ...WALK_GROUPS, ...MARTINGALE_GROUPS };
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(TENDERLOIN_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined; const ids: string[] = [];
  for (const [id, i] of list) {
    if (NOT_MINE.has(id)) continue;
    let spec = whole.get(id);
    if (!spec) { const f0 = TENDERLOIN_FRONTS.find((q) => q.id === id)!, r = rowSpec(FACES[id] ? { ...f0, faces: FACES[id] } : f0, prev); r.spec.lots = [...(r.spec.lots ?? []).map((w, n) => (PLAIN[id]?.includes(n) ? { ...w, plain: true } : w)), ...(LOTS[id] ?? [])]; prev = r; if (r.spec.tint?.brick) r.spec.tint.brick = BRICK[(whole.size * 5 + id) % BRICK.length]; whole.set(id, (spec = r.spec)); }
    const f = spec.faces[i], pid = `tl${id}_${i}`; ids.push(pid);
    AREA_BUILDINGS[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  if (!ids.length) continue;
  const g = SIGNS[run]; if (g) { const p = signPart(`${run}_signs`, whole.get(g.gameId)!.faces.flatMap((q) => [q.a, q.b]), g.gameId, g.list); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  AREA_GROUPS[run] = ids;
}
