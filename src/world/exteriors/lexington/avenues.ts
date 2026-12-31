/** Fifth to Park Avenue, E 39th to E 46th Streets: the ordinary houses in the shared row grammar and the stepped towers in the setback grammar, each in the
 *  wall that building research read off its photograph (docs/research/buildings/EAST_MIDTOWN and 1275 to 1279 on claude/building-research-74). Houses the 42nd Street chat
 *  has (../midtown42) are left to it. Everything but wall color, height and outline is the grammars' own: these fronts are grade D, stand-ins for study. */
import type { BuildingSpec } from '../facade';
import type { RowFront } from '../rowFronts';
import { rowSpec, type RowPrev } from '../rowKit';
import { setbackSpecs, type SetbackStyle } from '../setback';
import { closeCorners } from '../fifth/corners';
import { rewall, type Wall } from '../fifth/rewall';
import { AVENUE_FRONTS } from './fronts';
import { BY_HAND, MADISON } from './madison';
import { TOWER40 } from './tower40';
import { CORNERS, CORNER_PIECES } from './corners';
import { MIDTOWN, MIDTOWN_PIECES } from './midtown';
import { AVENUE_ROWS } from './rows';
import { AVENUE_SETBACKS } from './setbacks';

const WALLS: Record<number, Wall> = { 168: 'stone', 216: 'tan', 300: 'pale', 601: 'pale', 758: 'stone', 962: 'brown', 1141: 'stone', 1205: 'tan', 1421: 'stone', 1470: 'stone', 1588: 'stone', 1708: 'pale', 1757: 'stone', 1788: 'gray', 1805: 'brown', 1819: 'gray', 1874: 'stone', 1902: 'brown', 2097: 'stone', 2272: 'stone', 2550: 'brown', 2573: 'pale', 2744: 'stone', 2858: 'pale', 2885: 'brown', 2886: 'pale', 3047: 'brown', 3158: 'stone', 3421: 'tan', 3711: 'pale', 41: 'pale', 772: 'dark', 6134: 'stone', 6133: 'brown', 900054: 'brown', 900055: 'pale', 900105: 'tan', 900106: 'brown', 900107: 'tan' };
/** 100 Park; 295 Madison; 473, 521, 529 and 531 Fifth; 340, 346 and 352 Madison; 10 E 40th; 90 Park */
const STYLE: Record<number, SetbackStyle> = { 4529: { manner: 5, wall: 'limestone_smooth', baseFloors: 1 }, 4424: { manner: 3, wall: 'brick', brick: 3, baseFloors: 4 }, 5143: { manner: 3, wall: 'brick', brick: 1, baseFloors: 4 }, 4976: { manner: 2, wall: 'terracotta_buff', brick: 6, baseFloors: 4 }, 5002: { manner: 2, wall: 'terracotta_buff', brick: 8, baseFloors: 4 }, 4968: { manner: 7, wall: 'limestone_smooth', baseFloors: 1 }, 4438: { manner: 4, wall: 'terracotta_buff', brick: 7, baseFloors: 3 }, 4454: { manner: 3, wall: 'brick', brick: 1, baseFloors: 3 }, 5463: { manner: 0, wall: 'brick', brick: 1, baseFloors: 4 }, 4665: { manner: 4, wall: 'terracotta_buff', brick: 7, baseFloors: 3 }, 4669: { manner: 4, wall: 'terracotta_buff', brick: 7, baseFloors: 3 }, 4532: { manner: 7, wall: 'limestone_smooth', baseFloors: 1 } };
for (const p of [...MIDTOWN_PIECES, ...CORNER_PIECES, TOWER40.gameId!, ...TOWER40.covers!]) BY_HAND.add(p);
const STACKED = new Set(AVENUE_SETBACKS.flatMap((q) => q.parts)), front = (id: number) => AVENUE_FRONTS.find((q) => q.id === id);

export const AVENUE_BUILDINGS: Record<string, BuildingSpec> = { ...MADISON, ...MIDTOWN, ...CORNERS, e40_10: TOWER40 }, AVENUE_GROUPS: Record<string, string[]> = Object.fromEntries([...Object.keys(MADISON), ...Object.keys(MIDTOWN), ...Object.keys(CORNERS), 'e40_10'].map((id) => [id, [id]]));
for (const d of AVENUE_SETBACKS) {
  if (BY_HAND.has(d.id)) continue;
  const own = AVENUE_FRONTS.filter((q) => d.parts.includes(q.id)), f: RowFront = { ...(front(d.id) ?? own[0]), address: own.find((q) => q.address)?.address ?? '', faces: own.flatMap((q) => q.faces) }, { specs } = setbackSpecs(d, f, STYLE[d.id]);
  for (const p of specs) AVENUE_BUILDINGS[p.id] = { ...p, covers: d.parts.filter((q) => q !== d.id) }; AVENUE_GROUPS[`av_sb${d.id}`] = specs.map((p) => p.id);
}
const whole = new Map<number, BuildingSpec>();
for (const [run, list] of Object.entries(AVENUE_ROWS)) {
  let prev: RowPrev | undefined; const ids: string[] = [];
  for (const [id, i] of list) {
    if (STACKED.has(id) || BY_HAND.has(id) || id === 5066) continue; let spec = whole.get(id); // (5066: the Pershing Square Building, built by the 42nd Street chat)
    if (!spec) { const r = rowSpec(closeCorners(front(id)!), prev); prev = r; spec = WALLS[id] ? rewall(r.spec, r.wall, WALLS[id]) : r.spec; whole.set(id, spec); }
    const f = spec.faces[i]; if (!f) continue; const pid = `av${id}_${i}`; ids.push(pid);
    AVENUE_BUILDINGS[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: spec.faces.flatMap((q) => [q.a, q.b]), bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  if (ids.length) AVENUE_GROUPS[run] = ids;
}
