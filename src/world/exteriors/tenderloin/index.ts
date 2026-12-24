/** The Tenderloin, W 27th to W 33rd between Fifth and Seventh: this area's fronts, merged into the shared lists by ../buildings.ts. The named
 *  buildings are their own files; the rest is the row kit over fronts.ts (tools/exteriors/rowdata.ts), one hero group a run of street front
 *  (rows.ts), so a corner house's two fronts change detail by their own street. */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { CORWIN, CORWIN_GROUPS } from './corwin';
import { TENDERLOIN_FRONTS } from './fronts';
import type { RowFront } from '../rowFronts';
import { GRAND, GRAND_GROUPS } from './grand';
import { TENDERLOIN_ROWS } from './rows';
import { signPart, type WallSign } from './signs';
import { TOWER1250, TOWER1250_GROUPS } from './tower1250';

/** seventy years of soot fell unevenly: the kit's red brick as it comes, plum, brown, liver-gray, near-black by turns, so a block isn't one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.62, 0.66, 0.78], [0.72, 0.86, 0.86], [0.5, 0.62, 0.72], [0.84, 0.74, 0.76], [0.62, 0.8, 0.95]];
/** what the row data misses: a face it could not read, and walls that open now that a neighbor stands at its real height */
const FACES: Record<number, RowFront['faces']> = { 2989: [[-285.23, -657.27, -291.37, -657.27, [[3.07, 0.95, 11]]]] };
const LOTS: Record<number, BuildingSpec['lots']> = { 2140: [{ a: [-206.87, -626.87], b: [-220.36, -626.8], from: 24.6 }] };
/** walls that carry a sign from narrative's list instead of the kit's stock ad: building -> wall index in its lots */
const PLAIN: Record<number, number[]> = {};
const SIGNS: Record<string, { gameId: number; list: WallSign[] }> = {};
/** built so far, by run; the rest stays engine's shell until its board is judged */
const READY = /^t_(w31._b6.?|bway._3[01]|sixthe_3[01])$/;
export const TENDERLOIN: Record<string, BuildingSpec> = Object.fromEntries([...CORWIN, ...TOWER1250, ...GRAND].map((s) => [s.id, s]));
export const TENDERLOIN_GROUPS: Record<string, string[]> = { ...CORWIN_GROUPS, ...TOWER1250_GROUPS, ...GRAND_GROUPS };
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(TENDERLOIN_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined; const ids: string[] = [];
  for (const [id, i] of list) {
    let spec = whole.get(id);
    if (!spec) { const f0 = TENDERLOIN_FRONTS.find((q) => q.id === id)!, r = rowSpec(FACES[id] ? { ...f0, faces: FACES[id] } : f0, prev); r.spec.lots = [...(r.spec.lots ?? []).map((w, n) => (PLAIN[id]?.includes(n) ? { ...w, plain: true } : w)), ...(LOTS[id] ?? [])]; prev = r; if (r.spec.tint?.brick) r.spec.tint.brick = BRICK[(whole.size * 5 + id) % BRICK.length]; whole.set(id, (spec = r.spec)); }
    const f = spec.faces[i], pid = `tl${id}_${i}`; ids.push(pid);
    TENDERLOIN[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  const g = SIGNS[run]; if (g) { const p = signPart(`${run}_signs`, whole.get(g.gameId)!.faces.flatMap((q) => [q.a, q.b]), g.gameId, g.list); TENDERLOIN[p.id] = p; ids.push(p.id); }
  TENDERLOIN_GROUPS[run] = ids;
}
