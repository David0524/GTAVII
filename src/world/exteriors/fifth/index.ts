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
import { FIFTH444 } from './fifth444';
import { STORE } from './store';
import { FIFTH271 } from './fifth271';
import { FIFTH277 } from './fifth277';
import { FIFTH290, FIFTH292 } from './fifth292';
import { FIFTH314 } from './fifth314';
import { FIFTH445 } from './fifth445';
import { GORHAM } from './gorham';
import { MARBLE } from './marble';
import { FIFTH375 } from './fifth375';
import { FIFTH384 } from './fifth384';
import { FIFTH385 } from './fifth385';
import { FIFTH389 } from './fifth389';
import { FIFTH392 } from './fifth392';
import { fifth406 } from './fifth406';
import { FIFTH262 } from './fifth262';
import { STORE38 } from './store38';
import { WILBRAHAM } from './wilbraham';

// (fifth262.ts, 262 and 264 Fifth, waits for its lots: games 900031 and 900032 come with engine 9.4.7; so do fifth444.ts's three houses beside the Knox, 900111, 900109, 900110. The store at W 38th is 940001 there, 1055 until then)
/** Houses that came with the engine's map after 9.5.2 (9ca74a80d): 262 (900031), 323-325 (2834), 444-448 (900111, 900109, 900110) and the store at 420
 *  (940001, was 1055). A front without its house is never shown and fails the tests, so this stays false until that map is in the same tree; then set it
 *  true and run tests/fifth*.test.ts. */
export const MAP_952 = false;
/** 381-387 Fifth: true once interiors' index has the Lisle office's door where this front has its own (house 1364: from the party wall 2.0 m, today 7.16 m, the
 *  middle of the front) and none of the five other shop bays of 1364, 1036 and 1623. Before that the story's door would stand in a shop window. */
export const LISLE_DOOR = false;
/** engine's map from de886e5e7 on: a house for the white store at the northwest corner of W 37th St (940064; a front without a house can be walked through) and
 *  295 Fifth (152) at its true 70.7 m. Set true with that map */
export const MAP_953 = false;
export const CORNER_37: number | null = MAP_953 ? 940064 : null;
const NEW = new Set([900031, 2834, 900109, 900110, 900111]), LATER = [...FIFTH314, ...FIFTH262, ...FIFTH444].filter((s) => MAP_952 || !NEW.has(s.gameId)), S38 = MAP_952 ? { ...STORE38, gameId: 940001 } : STORE38;
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { empire: EMPIRE, fifth277: FIFTH277, fifth290: FIFTH290, wilbraham: WILBRAHAM, store38: S38, fifth445: FIFTH445, gorham: GORHAM, marble: MARBLE, ...(LISLE_DOOR ? { fifth385: FIFTH385 } : {}), ...(CORNER_37 ? { fifth406: fifth406(CORNER_37) } : {}), fifth375: FIFTH375, fifth384: FIFTH384, fifth389: FIFTH389, fifth392: FIFTH392, fifth292: FIFTH292, ...Object.fromEntries([...FIFTH271, ...LATER].map((s) => [s.id, s])), ...Object.fromEntries(STORE.map((s) => [s.id, s])) };
export const AREA_GROUPS: Record<string, string[]> = { empire: ['empire'], fifth277: ['fifth277'], fifth290: ['fifth290'], wilbraham: ['wilbraham'], store38: ['store38'], fifth445: ['fifth445'], gorham: ['gorham'], marble: ['marble'], ...(LISLE_DOOR ? { fifth385: ['fifth385'] } : {}), ...(CORNER_37 ? { fifth406: ['fifth406'] } : {}), fifth375: ['fifth375'], fifth384: ['fifth384'], fifth389: ['fifth389'], fifth392: ['fifth392'], fifth292: ['fifth292'], ...Object.fromEntries([...FIFTH271, ...LATER].map((s) => [s.id, [s.id]])), ...Object.fromEntries(STORE.map((s) => [s.id, [s.id]])) };

/** the kit's red brick as it comes, brown, plum, liver-gray, tan by turns, so a block is not one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.7, 0.84, 0.86], [0.62, 0.66, 0.78], [0.86, 1.02, 1.1], [0.52, 0.64, 0.74], [0.84, 0.76, 0.78]];
/** walls whose color family is known from photographs (building research's WALLS.md on claude/building-research-74), where the row kit's dice said another */
const WALLS: Record<number, 'pale' | 'gray' | 'tan' | 'brown' | 'red' | 'stone' | 'dark'> = { 2154: 'stone', 1390: 'stone', 2922: 'brown', 999: 'dark', 2740: 'gray', 428: 'gray', 2139: 'pale', 696: 'tan', 319: 'tan', 735: 'brown', 2218: 'brown', 2099: 'brown', 2002: 'brown', 3415: 'red', 3416: 'red', 3750: 'red' };
const SETS = ['brownstone', 'brick_paint', 'brick', 'brick_soot', 'paint', 'limestone_smooth', 'terracotta_buff'] as const, FAMILY: Record<string, { set: MatKey; tint: [number, number, number] }> = { pale: { set: 'limestone_smooth', tint: [0.86, 0.885, 0.92] }, gray: { set: 'brick_paint', tint: [2.6, 2.28, 2.5] }, tan: { set: 'terracotta_buff', tint: [0.66, 0.57, 0.45] }, brown: { set: 'brick', tint: [0.66, 0.8, 0.82] }, red: { set: 'brick', tint: [1, 0.92, 0.9] }, stone: { set: 'limestone_smooth', tint: [0.86, 0.83, 0.77] }, dark: { set: 'paint', tint: [0.05, 0.042, 0.036] } };
/** (the shared kit takes one row of piers, later kits a list of them) */
const repier = (p: any, sw: <M extends MatKey | undefined>(m: M) => M): any => (Array.isArray(p) ? p.map((q: any) => ({ ...q, mat: sw(q.mat) })) : { ...p, mat: sw(p.mat) });
/** the same front in another wall: its upper floors, piers and cornice brick; stone floors of a tower stay stone */
function rewall(spec: BuildingSpec, wall: number, to: string): BuildingSpec { const { set, tint } = FAMILY[to], was: MatKey = SETS[wall], sw = <M extends MatKey | undefined>(m: M) => (m === was ? set : m) as M; return { ...spec, tint: { ...spec.tint, [set]: tint }, floors: spec.floors.map((f, i) => (i ? { ...f, mat: sw(f.mat) } : f)), ...(spec.piers ? { piers: repier(spec.piers, sw) } : {}), cornice: { ...spec.cornice, corbel: sw(spec.cornice.corbel) } }; }
/** 285-299 Fifth, E 30th to E 31st: after building research's reading of its 1980s photograph (block 860, lot 1; it stands in shade there, so its colors are not
 *  known; a print of 1932 shows dark brick, a pale arcaded base and two pale top stories, research's block 860): brown brick with windows in close groups, a stone base with tall arches and a band, a deep cornice. The rhythm changes on the way up (belts, a stone
 *  floor in the middle, arches at the top), so the grid does not run unbroken over seventeen stories: that part is a guess */
function big(spec: BuildingSpec): BuildingSpec {
  const S: MatKey = 'limestone_smooth', B: MatKey = 'brick', f = (kind: BuildingSpec['floors'][number]['kind'], h: number, mat: MatKey, w: number, sill: number, head: number, courseAbove?: number) => ({ kind, h, mat, trim: S, w, sill, head, surround: false, ...(courseAbove ? { courseAbove } : {}) });
  const floors: BuildingSpec['floors'] = [{ ...spec.floors[0], h: 5.2 }, f('arched', 6.1, S, 2.5, 0.7, 5.3, 0.45), f('triple', 3.6, S, 0.95, 0.75, 2.95, 0.6), ...[3.45, 3.45, 3.45, 3.45].map((h) => f('triple', h, B, 0.95, 0.75, 2.75)), f('paired', 3.45, B, 1.25, 0.75, 2.75, 0.35), ...[3.4, 3.4].map((h) => f('triple', h, B, 0.95, 0.75, 2.7)), f('paired', 3.4, B, 1.25, 0.75, 2.7, 0.35), ...(MAP_953 ? [3.4, 3.4, 3.4] : []).map((h) => f('triple', h, B, 0.95, 0.75, 2.7)), ...[3.35, 3.35].map((h) => f('triple', h, B, 0.95, 0.75, 2.65)), f('triple', 3.6, S, 0.95, 0.75, 2.85, 0.5), f('arched', 5.3, S, 2.3, 0.7, 4.6)];
  const top = MAP_953 ? 70.7 : 60.4, up = floors.reduce((n, q) => n + q.h, 0), cornice = { h: Math.max(1.6, top - up), proj: 1.5, frieze: S, corbel: S, cap: 'paint' as MatKey }; return { ...spec, floors, cornice, crown: 'corbel', roofH: top, lots: spec.lots?.map((q) => ({ ...q, plain: true })) /* (its walls toward the block: seen from no street close by) */, tint: { ...spec.tint, brick: [0.74, 0.8, 0.78], limestone_smooth: [0.72, 0.7, 0.68], paint: [0.1, 0.12, 0.1] }, piers: { fromFloor: 3, toFloor: MAP_953 ? 15 : 12, mat: B, w: 0.85, proj: 0.16 }, faces: spec.faces.map((q) => ({ ...q, bay: 4.7, shopBay: 4.7 })) };
}
/** built elsewhere (chat 3 keeps the two corners of W 32nd it has already) or a landmark of its own to come */
const SKIP = new Set([738, 1508, 4030, 494, 3981, 3317, 3325, 4908, 4910, /* gone, moved or redrawn in engine 9.4.6, not fitted yet: */ 2834, 4130, 319, 3934, 2835]), /** one face of a building: chat 3 draws 276 Fifth's W 30th St side */ SKIP_FACE = new Set(['2740_1']);
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(FIFTH_ROWS)) {
  let prev: RowPrev | undefined; const ids: string[] = [], built: { id: number; spec: BuildingSpec; i: number }[] = [];
  for (const [id, i] of list) {
    if (SKIP.has(id) || SKIP_FACE.has(`${id}_${i}`)) continue; let spec = whole.get(id);
    if (!spec) { const r = rowSpec(closeCorners(FIFTH_FRONTS.find((q) => q.id === id)!), prev); prev = r; spec = WALLS[id] ? rewall(r.spec, r.wall, WALLS[id]) : r.spec; if (id === 152) spec = big(spec); const b = WALLS[id] || id === 152 ? undefined : spec.tint?.brick, t = BRICK[whole.size % BRICK.length]; if (b) spec.tint = { ...spec.tint, brick: [b[0] * t[0], b[1] * t[1], b[2] * t[2]] }; whole.set(id, spec); }
    const f = spec.faces[i]; if (!f) continue; const pid = `fa${id}_${i}`; ids.push(pid); built.push({ id, spec, i });
    AREA_BUILDINGS[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  const names = boardPart(run, built); if (names) { AREA_BUILDINGS[names.id] = names; ids.push(names.id); }
  if (ids.length) AREA_GROUPS[run] = ids;
}
