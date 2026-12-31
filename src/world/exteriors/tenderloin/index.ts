/** The Tenderloin, W 27th to W 33rd between Fifth and Seventh: this area's fronts, merged into the shared lists by ../areas.ts. The named
 *  buildings are their own files; the rest is the row kit over fronts.ts (tools/exteriors/rowdata.ts), one hero group a run of street front
 *  (rows.ts), so a corner house's two fronts change detail by their own street. */
import { shopEdges, type BuildingSpec, type FaceSpec } from '../facade';
import type { V3 } from './roofs';
import { rowSpec, type RowPrev } from '../rowKit';
import { CORWIN, CORWIN_GROUPS } from './corwin';
import { MAP, FRONTS as TENDERLOIN_FRONTS, RETURNS, ROWS as TENDERLOIN_ROWS } from './map';
import type { RowFront } from '../rowFronts';
import { GRAND, GRAND_GROUPS } from './grand';
import { eyeLevelPart } from './eyeLevel';
import { DESCRIBED, describe, repaint } from './described';
import { dressShops } from './shops';
import { NAMES } from './names';
import { WALK, WALK_GROUPS } from './walk';
import { PANELS, panelPart } from './panels';
import { MARTINGALE, MARTINGALE_GROUPS } from './martingale';
import { setbackSpecs, type SetbackStyle } from '../setback';
import { TENDERLOIN_SETBACKS } from './setbacks';
import { BAY_KINDS } from '../bayFloors';
import { signPart, type WallSign } from './signs';
import { HIGHLINE, HIGHLINE_GROUPS } from './highline';
import { CLINTON } from './clinton';
import { STFRANCIS, STFRANCIS_GROUPS } from './stfrancis';
import { STATION } from './station';
import { STACKS, stackPart } from './stacks';
import { BAYS28, bayPart } from './bays28';
import { STRIPS, stripPart, strips } from './strips1158';
import { FRAMES, FRAME_GROUPS } from './frame340';
import { LOT1241, LOT_SIGNS } from './lot1241';
import { TOWER1250, TOWER1250_GROUPS } from './tower1250';
import { CAPS, CAPS_BUILDINGS, CAPS_GROUPS, capPart, LOW1162, LOW_H, SHUL } from './caps';
import { STYLE_778, TOWERS_778 } from './block778';
import { FRONT_LOT, LOFT2821, LOFT2821_GROUPS } from './loft2821';
import { CARPARKS, CARPARK_GROUPS } from './carparks';
import { NW29, NW29_BUILDINGS, NW29_GROUPS } from './nw29';

/** seventy years of soot fell unevenly: the kit's red brick as it comes, plum, brown, liver-gray, near-black by turns, so a block isn't one color */
const BRICK: [number, number, number][] = [[0.95, 0.9, 0.88], [0.62, 0.66, 0.78], [0.72, 0.86, 0.86], [0.5, 0.62, 0.72], [0.84, 0.74, 0.76], [0.62, 0.8, 0.95]];
/** what the row data misses: a face it could not read, and walls that open now that a neighbor stands at its real height */
const FACES: Record<number, RowFront['faces']> = { 2989: [[-285.23, -657.27, -291.37, -657.27, [[3.07, 0.95, 11]]]] };
const LOTS: Record<number, BuildingSpec['lots']> = { 2140: [{ a: [-206.87, -626.87], b: [-220.36, -626.8], from: 24.6 }] };
/** walls that carry a sign from narrative's list instead of the kit's stock ad: building -> wall index in its lots */
export const LOT_OPEN = !TENDERLOIN_FRONTS.some((q) => q.id === 3978); // (map.ts)
const PLAIN: Record<number, number[]> = { 3978: [0], 3975: LOT_OPEN ? [4] : [], 2425: [4], 2182: [5], 920052: [0, 1, 2, 3] };
const SIGNS: Record<string, { gameId: number; list: WallSign[] }> = {
  t_w31s_b6a: { gameId: 3978, list: [
    { a: [-285.58, -656.98], b: [-285.29, -637.94], s: 8.6, y: 13, w: 14, h: 9.5, lines: ['DRIZZLEMAN', 'UMBRELLAS · CANES', 'PRAY FOR US'], style: 'ghost', ground: [0.3, 0.29, 0.25], ink: [0.05, 0.05, 0.07] },
    { a: [-270.38, -656.99], b: [-285.58, -656.98], s: 8.4, y: 7.8, w: 11.5, h: 0.95, lines: ['MADAME ORLANDA WIGS'], style: 'board', ground: [0.23, 0.05, 0.1], ink: [0.58, 0.52, 0.42] },
    { a: [-257.18, -657], b: [-270.38, -656.99], s: 6.6, y: 7.8, w: 10, h: 0.9, lines: ['NEVERFADE SILK FLOWERS'], style: 'board', ground: [0.5, 0.47, 0.38], ink: [0.04, 0.12, 0.06] },
  ] },
  t_bwayw_31: { gameId: 1361, list: [{ a: [-275.79, -705.78], b: [-282.79, -723.39], s: 9.4, y: 8.3, w: 14, h: 1.05, lines: ['SHADY SAM SUNGLASSES'], style: 'board', ground: [0.55, 0.38, 0.05], ink: [0.03, 0.03, 0.035] }] },
  t_bwaye_30: { gameId: 2140, list: [{ a: [-221.05, -626.84], b: [-209.63, -597.05], s: 15.5, y: 8.4, w: 19, h: 1.1, lines: ['MADIGAN DOLLS WHOLESALE'], style: 'board', ground: [0.05, 0.075, 0.13], ink: [0.58, 0.55, 0.47] }] },
};
if (LOT_OPEN) { // the houses that carried these three are a parking lot (lot1241.ts)
  delete SIGNS.t_w31s_b6a; SIGNS.t_bwayw_30 = { gameId: 3975, list: LOT_SIGNS };
  SIGNS.t_w32s_b6a = { gameId: 1215, list: [{ a: [-287.66, -735.65], b: [-315.66, -735.64], s: 8, y: 7.4, w: 11.5, h: 0.95, lines: ['MADAME ORLANDA WIGS'], style: 'board', ground: [0.23, 0.05, 0.1], ink: [0.58, 0.52, 0.42] }] };
}
/** narrative's shops for trades a photograph or a list proves (content/signs_avenues.json, c0a5f8299), beside whatever else the run hangs: W 32nd's camera row after a color photograph of 1976 */
const CREAM: V3 = [0.56, 0.52, 0.41], PROVEN: { id: number; face: number; sign: Omit<WallSign, 'a' | 'b'> & { a?: [number, number]; b?: [number, number] } }[] = [
  { id: 2182, face: 0, sign: { s: 11.5, y: 6.4, w: 11.5, h: 1.3, lines: ['LONG EXPOSURE & SON', 'CAMERAS - FILM - THE SON IS SIXTY'], style: 'board', ground: [0.55, 0.38, 0.05], ink: [0.05, 0.045, 0.04], out: 0.3 } },
  { id: 920051, face: 0, sign: { s: 3.3, y: 5.2, w: 6, h: 1.25, lines: ['WHOSE ELBOW IS THAT', 'CAMERAS - REPAIRS'], style: 'board', ground: [0.56, 0.55, 0.51], ink: [0.36, 0.035, 0.025], out: 0.3 } },
  { id: 920052, face: 0, sign: { a: [-466.62, -735.6], b: [-466.62, -720.7], s: 7.4, y: 20.6, w: 13.6, h: 3.4, lines: ['THUMB IN', 'THE PICTURE'], style: 'wall', ground: CREAM, ink: [0.33, 0.04, 0.03] } },
  { id: 920052, face: 0, sign: { a: [-466.62, -735.6], b: [-466.62, -720.7], s: 4.2, y: 11.4, w: 6.2, h: 8.4, lines: ['WE BUY', 'CAMERAS', 'PRINTS BY THURSDAY'], style: 'wall', ground: CREAM, ink: [0.04, 0.07, 0.2] } },
  { id: 2483, face: 0, sign: { s: 11.6, y: 5.15, w: 5.4, h: 0.95, lines: ["THE FOX'S BUTTONS", "HOOKS - LININGS - FURRIERS' NEEDLES"], style: 'board', ground: [0.05, 0.1, 0.07], ink: [0.56, 0.5, 0.36], out: 0.3 } },
  { id: 835, face: 0, sign: { s: 3.76, y: 4.55, w: 6.4, h: 0.9, lines: ['DEAD BY SUNDAY', 'CUT FLOWERS - BUY THEM FRIDAY'], style: 'board', ground: [0.5, 0.48, 0.4], ink: [0.05, 0.16, 0.08], out: 0.3 } },
  { id: 2939, face: 0, sign: { s: 7.4, y: 8.6, w: 11, h: 0.95, lines: ['EVERY PLEAT COUNTED', 'PLEATING - STITCHING - TWICE IF ASKED'], style: 'board', ground: [0.045, 0.06, 0.11], ink: [0.56, 0.54, 0.48], out: 0.34 } },
];
/** narrative's painted wall ads (content/wall_ads.json), each on a blank wall that stands clear of its neighbor */
const ADS: Record<string, { gameId: number; list: WallSign[] }> = {
  t_w27n_67d: { gameId: 2425, list: [{ a: [-387.56, -362.44], b: [-387.61, -375.13], s: 6.3, y: 28, w: 11.4, h: 6.6, lines: ['UNANIMOUS CIGARS', 'NOBODY OBJECTED. 5¢'], style: 'ghost', ground: [0.3, 0.2, 0.08], ink: [0.55, 0.52, 0.44] }] },
  t_w32s_67c: { gameId: 2182, list: [{ a: [-389.59, -708.87], b: [-389.68, -734.01], s: 20, y: 15, w: 9.2, h: 5, lines: ['FUMBELS', 'WE DROPPED THE PRICE'], style: 'ghost', ground: [0.11, 0.07, 0.055], ink: [0.55, 0.53, 0.47] }] },
};
/** Fifth Avenue's own fronts are the sixth exteriors chat's (738, 1508 and 2740 stay here, their side-street fronts) */
const READY = /^t_(?!fifth|w3[0123][ns]_5b)/, /* (762, 500, 2680: stfrancis.ts, 3737: station.ts) */ NOT_MINE = new Set([3868, 762, 500, 2680, 3737, 152, 434, 444, 645, 1368, 1390, 1482, 2068, 2460, 3704, 4910]);
export const AREA_BUILDINGS: Record<string, BuildingSpec> = Object.fromEntries([...CORWIN, ...TOWER1250, ...NW29_BUILDINGS, ...CAPS_BUILDINGS, ...LOFT2821, ...CARPARKS, ...GRAND, ...WALK, ...MARTINGALE, ...HIGHLINE, ...FRAMES, STATION, ...STFRANCIS, ...(LOT_OPEN ? [LOT1241] : [])].map((s) => [s.id, s]));
export const AREA_GROUPS: Record<string, string[]> = { ...CORWIN_GROUPS, ...TOWER1250_GROUPS, ...NW29_GROUPS, ...CAPS_GROUPS, ...LOFT2821_GROUPS, ...CARPARK_GROUPS, ...GRAND_GROUPS, ...WALK_GROUPS, ...MARTINGALE_GROUPS, ...HIGHLINE_GROUPS, ...FRAME_GROUPS, ...STFRANCIS_GROUPS, t_station30: ['tl_station30'], ...(LOT_OPEN ? { t_lot1241: ['tl_lot1241'] } : {}) };
/** the trades' boards over the second floor: narrative's names in turn along a block, on about every other house, then plain trades as those blocks had */
const PLAIN_TRADES: Record<string, string[]> = { w28_67: ['CUT FLOWERS', 'PLANTS · FERNS', 'FLORISTS SUPPLIES', 'ROSES', 'WREATHS · RIBBON'], w27_67: ['PALMS · PLANTS', 'CUT FLOWERS'], w30_67: ['FURS', 'RAW SKINS', 'FUR STORAGE'], w29_67: ['FURS', 'FUR TRIMMINGS', 'LININGS'], w29_b6: ['WIGS', 'IMPORTS'], w30_b6: ['NOVELTIES', 'TOYS · GIFTS'], w32_b6: ['HANDBAGS', 'JEWELRY'] };
const BOARDS: [V3, V3][] = [[[0.5, 0.47, 0.38], [0.05, 0.09, 0.05]], [[0.05, 0.1, 0.07], [0.58, 0.52, 0.38]], [[0.26, 0.05, 0.04], [0.58, 0.54, 0.44]], [[0.045, 0.06, 0.11], [0.56, 0.54, 0.48]], [[0.52, 0.4, 0.1], [0.05, 0.045, 0.04]], [[0.45, 0.45, 0.43], [0.3, 0.04, 0.035]]];
const turn = new Map<string, number>();
function boardsFor(run: string, faces: { id: number; spec: BuildingSpec; i: number }[]): WallSign[] {
  const block = /^t_(w\d\d)[ns]_(67|b6|w7)/.exec(run); if (!block || SIGNS[run]) return []; const key = `${block[1]}_${block[2]}`, names = (NAMES[key] ?? []).map((q) => q[0]), more = PLAIN_TRADES[key] ?? [], out: WallSign[] = [];
  for (const { id, spec, i } of faces) {
    const f = spec.faces[i], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), n = turn.get(key) ?? 0; if (L < 6 || spec.floors.length < 4 || (n && id % 3 === 0)) continue;
    const text = names[n] ?? (more.length && id % 2 ? more[(n + id) % more.length] : null); if (!text) continue; turn.set(key, n + 1);
    const w = Math.min(L - 1, Math.max(4.5, text.length * 0.62)), [ground, ink] = BOARDS[(id * 7 + n) % BOARDS.length];
    out.push({ a: f.a, b: f.b, s: L / 2, y: spec.floors[0].h + spec.floors[1].h - 0.55, w, h: 0.92, lines: [text], style: 'board', ground, ink, out: spec.piers ? 0.26 : 0.16 });
  }
  return out;
}
/** Double doors the row data gives no trade: hotel lobbies, churches, a union hall and story rooms. Behind their glass stands an entrance hall (kind 13), not a shop's shelves; the
 *  Kallis salon's a clothing window until its live room opens. Doors of 5 m and more are garages: steel freight doors over the bays they cover */
const HALL = 13, SALON: Record<number, number> = { 2291: 5 };
function entrances(spec: BuildingSpec) {
  for (const f of spec.faces as FaceSpec[]) { if (!f.doors?.length) continue; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), wide = f.doors.filter((d) => d.w >= 5);
    if (wide.length) { const at = e.slice(0, -1).map((_, i) => i).filter((i) => wide.some((d) => Math.min(e[i + 1], d.s + d.w / 2) - Math.max(e[i], d.s - d.w / 2) > (e[i + 1] - e[i]) * 0.45)); f.freight = [...new Set([...(f.freight ?? []), ...at])]; }
    f.doors = f.doors.filter((d) => d.w < 5).map((d) => (d.w >= 1.5 && !d.kindId ? { ...d, kindId: SALON[spec.gameId ?? 0] ?? HALL } : d)); }
}
/** the three setback towers of the 1920s (Seventh Avenue at W 31st and at W 28th, Sixth at W 31st), each one house in place of the map's stack of footprints */
const STYLE: Record<number, SetbackStyle> = { 5163: { manner: 2, wall: 'terracotta_buff', baseFloors: 2 } /* (no arcade: building research 2, 807) */, 5603: { manner: 0, wall: 'brick', brick: 1, baseFloors: 5 }, 2525: { manner: 3, wall: 'brick', baseFloors: 1, bay: 3.6, tint: { brick: [0.86, 1.02, 1.12], limestone_smooth: [0.86, 0.84, 0.8] } } /* grayish-pink tan brick over a pale base, tall arches on the second floor */, 5155: { manner: 2, wall: 'brick', brick: 3, baseFloors: 2, tint: { limestone: [1, 0.98, 0.94], limestone_smooth: [1, 0.98, 0.94] } } /* tan brick (below) over a white stone base */ };
const TOWERS = [...TENDERLOIN_SETBACKS, CLINTON, ...TOWERS_778], STACKED = new Set(TOWERS.flatMap((q) => q.parts));
for (const d of TOWERS) {
  const own = TENDERLOIN_FRONTS.filter((q) => d.parts.includes(q.id)), front: RowFront = { ...own.find((q) => q.id === d.id)!, faces: own.flatMap((q) => q.faces) }, { specs } = setbackSpecs(d, front, STYLE[d.id] ?? STYLE_778[d.id]);
  for (const p of specs) { AREA_BUILDINGS[p.id] = p; if (d.id === 5163 || d.id === 2525 || d.id === 5155) { p.flushFrom = 30; p.farOn = 75; }
    // a street front cut up by courts: each wing takes the doors that lie on it
    if (d.id === 2525 && !p.lift) for (const f of p.faces) { if (f.doors?.length || f.minLod) continue; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L; f.doors = front.faces.flatMap((q) => { const M = Math.hypot(q[2] - q[0], q[3] - q[1]), ux = (q[2] - q[0]) / M, uz = (q[3] - q[1]) / M; return ux * tx + uz * tz < 0.99 ? [] : q[4].map((v) => ({ s: (q[0] + ux * v[0] - f.a[0]) * tx + (q[1] + uz * v[0] - f.a[1]) * tz, w: Math.max(0.95, v[1]), kindId: v[2] || undefined, off: Math.abs((q[0] - f.a[0]) * -tz + (q[1] - f.a[1]) * tx) })).filter((v) => v.off < 0.6 && v.s > 0.6 && v.s < L - 0.6).map(({ s, w, kindId }) => ({ s: +s.toFixed(2), w, kindId })); }); }
    entrances(p); if (d.id === 5155) p.tint = { ...p.tint, brick: [1.1, 1.28, 1.22] }; /* tan brick: seen behind 1261 Broadway in its 2026 photograph */ } AREA_GROUPS[`t_sb${d.id}`] = specs.map((p) => p.id);
}
/** houses that touch no street: only their bare side walls show, over the roofs in front of them */
const INNER = [4043, 4063].filter((id) => TENDERLOIN_FRONTS.some((q) => q.id === id));
for (const id of INNER) {
  const f = TENDERLOIN_FRONTS.find((q) => q.id === id)!, r = rowSpec(f).spec, xs = f.lots.flatMap((q) => [q[0], q[2]]), zs = f.lots.flatMap((q) => [q[1], q[3]]);
  AREA_BUILDINGS[`tl${id}_walls`] = { ...r, id: `tl${id}_walls`, faces: [], floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, piers: undefined, seat: f.lots.map((q) => [q[0], q[1]]), roof: f.lots.map((q) => [q[0], q[1]]), cut: { ring: f.lots.flatMap((q) => [q[0], q[1]]), h: f.h }, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }; AREA_GROUPS[`t_in${id}`] = [`tl${id}_walls`];
}
/** bare side walls whose color is on record (research 1 and west, 1980s photographs); the others take one of the kit's tones */
const SIDE: Record<number, V3> = { 1396: [0.33, 0.29, 0.24], 1485: [0.29, 0.26, 0.185], 2407: [0.33, 0.265, 0.19], 2182: [0.3, 0.27, 0.23], 133: [0.44, 0.43, 0.4], 2273: [0.36, 0.33, 0.28] };
const whole = new Map<number, BuildingSpec>(), SHOP_BOARDS = new Map<string, ReturnType<typeof dressShops>>();
for (const [run, list] of Object.entries(TENDERLOIN_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined, escapes = 0; const ids: string[] = [], built: { id: number; spec: BuildingSpec; i: number }[] = [];
  for (const [id, i] of list) {
    if (NOT_MINE.has(id) || STACKED.has(id) || NW29.has(id) || id === LOW1162 || id === SHUL || (id === 2821 && i === 3)) continue;
    let spec = whole.get(id);
    if (!spec) { const f0 = TENDERLOIN_FRONTS.find((q) => q.id === id)!, r = rowSpec(FACES[id] ? { ...f0, faces: FACES[id] } : f0, prev); r.spec.lots = [...(r.spec.lots ?? []).map((w, n) => (PLAIN[id]?.includes(n) ? { ...w, plain: true } : w)), ...(LOTS[id] ?? []), ...(RETURNS[id] ?? []).map((q) => ({ a: [q[0], q[1]] as [number, number], b: [q[2], q[3]] as [number, number], from: q[4], plain: true }))]; if (MAP === 950 && [2663, 920234, 920235, 1340, 920041, 920042, 1823, 647].includes(id)) for (const w of r.spec.lots) if (w.from === 0) w.open = true; /* (the car parks) */ if (id === 2821) r.spec.lots = r.spec.lots.filter((w) => !(FRONT_LOT(w.a[1]) && FRONT_LOT(w.b[1]))); if (id === 1851 || id === 1267) for (const w of r.spec.lots) if (w.from === 15.2) w.from = LOW_H; /* (over the low house between them) */ if (SIDE[id]) for (const w of r.spec.lots) w.tone = SIDE[id]; prev = r; if (r.spec.tint?.brick) r.spec.tint.brick = BRICK[(whole.size * 5 + id) % BRICK.length]; if (r.spec.tint?.terracotta_buff) r.spec.tint.terracotta_buff = r.spec.tint.terracotta_buff.map((v) => v * 1.16) as V3; /* (27% as it comes: a touch dark for buff glazed brick) */ describe(r.spec, id); repaint(r.spec, id); if (BAYS28[id]) r.spec.blades = []; /* (a hanging sign went through the bay) */ if (STRIPS.has(id)) strips(r.spec); entrances(r.spec); whole.set(id, (spec = r.spec)); }
    const f = spec.faces[i], pid = `tl${id}_${i}`;
    // fire escapes the kit only guesses (no description): never three houses in a row, and none on a front under 5 m; a whole row of them is a pattern, and each casts a thousand triangles
    if (f.fireEscape && !DESCRIBED[id] && (escapes >= 2 || Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) < 5)) delete f.fireEscape; escapes = f.fireEscape ? escapes + 1 : 0;
    // the lofts of the side streets took their goods in at a steel door of their own: one end bay that has neither a street door nor a room of interiors' behind it
    if (/^t_w(27|28|29|30)/.test(run) && (/^t_w28[ns]_67/.test(run) /* the flower market: every house that has a free bay */ || (/\(loft\)/.test(spec.name) && id % 4 !== 1)) && !f.freight?.length) { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), n = e.length - 1, kinds = BAY_KINDS[`${pid}:0`] ?? [], open = [n - 1, 0, ...Array.from({ length: Math.max(0, n - 2) }, (_, b) => b + 1)].find((b) => n > 2 && !kinds[b] && !(f.doors ?? []).some((d) => d.s > e[b] - 0.3 && d.s < e[b + 1] + 0.3)); if (open !== undefined) f.freight = [open]; } ids.push(pid); built.push({ id, spec, i });
    const boards = dressShops(spec, f, `${pid}:0`, i); if (boards.length) SHOP_BOARDS.set(pid, boards);
    AREA_BUILDINGS[pid] = { ...spec, id: pid, faces: [f], lots: i ? [] : spec.lots, seat: [...spec.faces, ...(id === 3853 ? spec.lots ?? [] : [])].flatMap((q) => [q.a, q.b]) /* (3853 runs through a sloping block: its street ends alone sit 21 cm high) */, bbox: [Math.min(f.a[0], f.b[0]), Math.max(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.max(f.a[1], f.b[1])] };
  }
  if (!ids.length) continue;
  // the narrow filler walls beside a front: the shell cutter only follows street faces, so the game's own wall stayed in the same plane and showed through in rags. They are named
  // here as street faces of a part that draws nothing (the filler itself is the front's)
  for (const { id, spec, i } of built) { const fill = i ? [] : (spec.lots ?? []).filter((w) => w.fill); if (!fill.length) continue; const xs = fill.flatMap((w) => [w.a[0], w.b[0]]), zs = fill.flatMap((w) => [w.a[1], w.b[1]]), pid = `tl${id}_filler`;
    AREA_BUILDINGS[pid] = { id: pid, name: 'filler walls', address: '', gameId: id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: spec.roofH, reveal: 0, ownSigns: true, seat: AREA_BUILDINGS[`tl${id}_${i}`].seat, faces: fill.map((w) => ({ a: w.a, b: w.b, kind: 'street' as const })), ownFar: true, build: () => {}, proxy: () => {} }; ids.push(pid); }
  for (const { id, spec, i } of built) { const p = eyeLevelPart(`tl${id}_${i}_eye`, spec, spec.faces[i], i ? [] : (spec.lots ?? []).filter((w) => w.fill), SHOP_BOARDS.get(`tl${id}_${i}`) ?? []); if (p) { p.seat = AREA_BUILDINGS[`tl${id}_${i}`].seat; AREA_BUILDINGS[p.id] = p; ids.push(p.id); } }
  for (const { id, spec, i } of built) if (PANELS[id] && (i === 0 || !built.some((q) => q.id === id && q.i === 0)) && !AREA_BUILDINGS[`tl${id}_panels`]) { const p = panelPart(`tl${id}_panels`, spec, id); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  for (const { id, spec, i } of built) if (CAPS.has(id)) { const p = capPart(`tl${id}_${i}_caps`, spec, i, id); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  for (const { id, spec, i } of built) if (STRIPS.has(id) && i === 0) { const p = stripPart(`tl${id}_strips`, spec, id); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  for (const { id, spec, i } of built) if (BAYS28[id] && i === 0) { const p = bayPart(`tl${id}_bay`, spec, id); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  const own = built.flatMap(({ id, spec, i }) => PROVEN.filter((q) => q.id === id && q.face === i).map((q): WallSign => ({ ...q.sign, a: q.sign.a ?? spec.faces[i].a, b: q.sign.b ?? spec.faces[i].b }))); if (own.length) { const p = signPart(`${run}_proven`, built[0].spec.faces.flatMap((q) => [q.a, q.b]), built[0].id, own); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  const hung = boardsFor(run, built.filter((q) => !PROVEN.some((v) => v.id === q.id))), g = SIGNS[run] ?? (hung.length ? { gameId: built[0].id, list: hung } : undefined); if (g) { const p = signPart(`${run}_signs`, whole.get(g.gameId)!.faces.flatMap((q) => [q.a, q.b]), g.gameId, g.list); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  for (const { id, spec, i } of built) if (i === 0) STACKS.forEach((q, n) => { if (q[0] !== id) return; const p = stackPart(id, spec, n); if (p) { AREA_BUILDINGS[p.id] = p; ids.push(p.id); } });
  const ad = ADS[run]; if (ad) { const p = signPart(`${run}_ad`, whole.get(ad.gameId)!.faces.flatMap((q) => [q.a, q.b]), ad.gameId, ad.list); AREA_BUILDINGS[p.id] = p; ids.push(p.id); }
  AREA_GROUPS[run] = ids;
}
/** bays over whose window the board of the shop next door would be seated (tools/exteriors/shopnames.ts): they carry none */
for (const [id, face, bay] of [['tl_1250', 0, 2], ['tl_grand', 1, 0], ['tl_martingale', 3, 1], ['sb5163_g_25_0', 1, 8], ['tl3452_1', 0, 1], ['sb2525_g_3_0', 1, 0], ['sb2525_g_3_0', 1, 1], ['sb2525_g_3_0', 0, 0], ['sb2525_g_3_0', 0, 1], ['sb2525_g_17_0', 1, 4], ['sb2525_g_17_0', 2, 2]] as [string, number, number][]) { const f = AREA_BUILDINGS[id]?.faces[face]; if (f) f.named = [...(f.named ?? []), bay]; }
