/** Fifth Avenue from W 27th to W 35th St with the Empire State Building, and Madison Avenue (sixth exteriors chat). Plugged in through ../areas.ts.
 *  Named buildings are their own files; the rest is the row kit over fronts.ts, grouped into runs of street front (rows.ts). */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { rowSpec, type RowPrev } from '../rowKit';
import { boardPart } from './boards';
import { closeCorners } from './corners';
import { EMPIRE } from './empire';
import { FIFTH_FRONTS } from './fronts';
import { FIFTH_ROWS } from './rows';
import { STORE } from './store';
import { FIFTH271 } from './fifth271';
import { FIFTH277 } from './fifth277';
import { FIFTH290, FIFTH292 } from './fifth292';
import { FIFTH314 } from './fifth314';
import { FIFTH445 } from './fifth445';
import { GORHAM } from './gorham';
import { STORE38 } from './store38';
import { WILBRAHAM } from './wilbraham';

// (fifth262.ts, 262 and 264 Fifth, waits for its lots: games 900031 and 900032 come with engine 9.4.7; so do fifth444.ts's three houses beside the Knox, 900111, 900109, 900110. The store at W 38th is 940001 there, 1055 until then)
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { empire: EMPIRE, fifth277: FIFTH277, fifth290: FIFTH290, wilbraham: WILBRAHAM, store38: STORE38, fifth445: FIFTH445, gorham: GORHAM, fifth292: FIFTH292, ...Object.fromEntries([...FIFTH271, ...FIFTH314].map((s) => [s.id, s])), ...Object.fromEntries(STORE.map((s) => [s.id, s])) };
export const AREA_GROUPS: Record<string, string[]> = { empire: ['empire'], fifth277: ['fifth277'], fifth290: ['fifth290'], wilbraham: ['wilbraham'], store38: ['store38'], fifth445: ['fifth445'], gorham: ['gorham'], fifth292: ['fifth292'], ...Object.fromEntries([...FIFTH271, ...FIFTH314].map((s) => [s.id, [s.id]])), ...Object.fromEntries(STORE.map((s) => [s.id, [s.id]])) };

/** the kit's red brick as it comes, brown, plum, liver-gray, tan by turns, so a block is not one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.7, 0.84, 0.86], [0.62, 0.66, 0.78], [0.86, 1.02, 1.1], [0.52, 0.64, 0.74], [0.84, 0.76, 0.78]];
/** walls whose color family is known from photographs (building research's WALLS.md on claude/building-research-74), where the row kit's dice said another */
const WALLS: Record<number, 'gray' | 'tan' | 'brown' | 'red'> = { 2740: 'gray', 428: 'gray', 2139: 'gray', 696: 'tan', 319: 'tan', 735: 'brown', 2218: 'brown', 2099: 'brown', 2002: 'brown', 3415: 'red', 3416: 'red', 3750: 'red' };
const SETS = ['brownstone', 'brick_paint', 'brick', 'brick_soot', 'paint', 'limestone_smooth', 'terracotta_buff'] as const, FAMILY: Record<string, { set: MatKey; tint: [number, number, number] }> = { gray: { set: 'brick_paint', tint: [2.55, 2.3, 2.95] }, tan: { set: 'terracotta_buff', tint: [0.66, 0.57, 0.45] }, brown: { set: 'brick', tint: [0.66, 0.8, 0.82] }, red: { set: 'brick', tint: [1, 0.92, 0.9] } };
/** the same front in another wall: its upper floors, piers and cornice brick; stone floors of a tower stay stone */
function rewall(spec: BuildingSpec, wall: number, to: string): BuildingSpec { const { set, tint } = FAMILY[to], was: MatKey = SETS[wall], sw = <M extends MatKey | undefined>(m: M) => (m === was ? set : m) as M; return { ...spec, tint: { ...spec.tint, [set]: tint }, floors: spec.floors.map((f, i) => (i ? { ...f, mat: sw(f.mat) } : f)), ...(spec.piers ? { piers: { ...spec.piers, mat: sw(spec.piers.mat) } } : {}), cornice: { ...spec.cornice, corbel: sw(spec.cornice.corbel) } }; }
/** built elsewhere (chat 3 keeps the two corners of W 32nd it has already) or a landmark of its own to come */
const SKIP = new Set([738, 1508, 4030, 494, 3981, 3317, /* gone, moved or redrawn in engine 9.4.6, not fitted yet: */ 2834, 4130, 319, 3934, 2835]), /** one face of a building: chat 3 draws 276 Fifth's W 30th St side */ SKIP_FACE = new Set(['2740_1']);
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(FIFTH_ROWS)) {
  let prev: RowPrev | undefined; const ids: string[] = [], built: { id: number; spec: BuildingSpec; i: number }[] = [];
  for (const [id, i] of list) {
    if (SKIP.has(id) || SKIP_FACE.has(`${id}_${i}`)) continue; let spec = whole.get(id);
    if (!spec) { const r = rowSpec(closeCorners(FIFTH_FRONTS.find((q) => q.id === id)!), prev); prev = r; spec = WALLS[id] ? rewall(r.spec, r.wall, WALLS[id]) : r.spec; const b = WALLS[id] ? undefined : spec.tint?.brick, t = BRICK[whole.size % BRICK.length]; if (b) spec.tint = { ...spec.tint, brick: [b[0] * t[0], b[1] * t[1], b[2] * t[2]] }; whole.set(id, spec); }
    const f = spec.faces[i]; if (!f) continue; const pid = `fa${id}_${i}`; ids.push(pid); built.push({ id, spec, i });
    AREA_BUILDINGS[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  const names = boardPart(run, built); if (names) { AREA_BUILDINGS[names.id] = names; ids.push(names.id); }
  if (ids.length) AREA_GROUPS[run] = ids;
}
