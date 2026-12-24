/** The Tenderloin, W 27th to W 33rd between Fifth and Seventh: this area's fronts, merged into the shared lists by ../buildings.ts. The named
 *  buildings are their own files; the rest is the row kit over fronts.ts (tools/exteriors/rowdata.ts), one hero group a run of street front
 *  (rows.ts), so a corner house's two fronts change detail by their own street. */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { CORWIN, CORWIN_GROUPS } from './corwin';
import { TENDERLOIN_FRONTS } from './fronts';
import { GRAND, GRAND_GROUPS } from './grand';
import { TENDERLOIN_ROWS } from './rows';
import { TOWER1250, TOWER1250_GROUPS } from './tower1250';

/** seventy years of soot fell unevenly: the kit's red brick as it comes, plum, brown, liver-gray, near-black by turns, so a block isn't one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.62, 0.66, 0.78], [0.72, 0.86, 0.86], [0.5, 0.62, 0.72], [0.84, 0.74, 0.76], [0.62, 0.8, 0.95]];
/** built so far, by run; the rest stays engine's shell until its board is judged */
const READY = /^t_(w31._b6.?|bway._3[01]|sixthe_3[01])$/;
export const TENDERLOIN: Record<string, BuildingSpec> = Object.fromEntries([...CORWIN, ...TOWER1250, ...GRAND].map((s) => [s.id, s]));
export const TENDERLOIN_GROUPS: Record<string, string[]> = { ...CORWIN_GROUPS, ...TOWER1250_GROUPS, ...GRAND_GROUPS };
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(TENDERLOIN_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined; const ids: string[] = [];
  for (const [id, i] of list) {
    let spec = whole.get(id);
    if (!spec) { const r = rowSpec(TENDERLOIN_FRONTS.find((q) => q.id === id)!, prev); prev = r; if (r.spec.tint?.brick) r.spec.tint.brick = BRICK[(whole.size * 5 + id) % BRICK.length]; whole.set(id, (spec = r.spec)); }
    const f = spec.faces[i], pid = `tl${id}_${i}`; ids.push(pid);
    TENDERLOIN[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  TENDERLOIN_GROUPS[run] = ids;
}
