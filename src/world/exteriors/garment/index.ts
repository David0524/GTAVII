/** The Garment District, W 35th to W 40th between Sixth and Ninth: this area's fronts for ../areas.ts. The tall lofts are ../setback.ts over
 *  setbacks.ts (measured steps), the rest the row kit over fronts.ts; one hero group a building or a short run of street. */
import type { BuildingSpec, FaceSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import type { RowFront } from '../rowFronts';
import { escapesOf, shopEdges } from '../facade';
import { brickTint, setbackSpecs, type SetbackStyle } from '../setback';
import { GARMENT_FRONTS as WEST_FRONTS } from './fronts';
import { GARMENT_FRONTS_EAST } from './frontsEast';
import { GARMENT_SETBACKS } from './setbacks';
import { GARMENT_ROWS as WEST_ROWS } from './rows';
import { EAST_ROWS } from './east';
import { ARDEN, roofThings } from './arden';
import { COUNTED, withStories } from './stories';
import { chaseRoof, CORNER_ROOFS, LOW_ROOF_LIFE, WING_ROOF } from './chaseRoofs';
import { byRecord, RECORDS } from './records';
import { church, CHURCH } from './holyInnocents';
import { parkingLot, SILK, silkWindow } from './places';
import { LONG_EDGES, LONG_ROW, longRow } from './longRow';
export { longRowFood } from './longRow';
import { DECKS, parkingDeck } from './decks';
import { LOT_CIRCLES, LOTS, openLot } from './lots';
import { GAME_ID, rebuild } from './broadway1411';
import { ZELNICKS, fitDeli, zelnicks } from './zelnicks';
import { LOFT_523, redraw523 } from './eighth523';
import { TWO_SHIFT, twoShift } from './twoShift';
import { kindOfSign } from '../trades';
import { FOOD, foodStand, standCircles, type Stand } from './foodRow';
import { STYLE_WALLS, tone } from './walls';
import { STYLE_811, notched, prepare811, rebuild463, redraw481 } from './seventh811';
import { tradeWindows } from './windows';
import { NEIGHBORS, type Beat } from './neighbors';
import { BAY_KINDS } from '../bayFloors';
import { papered, signs, type Blade, type FloorSign, type TradeWall } from './signs';

const GARMENT_FRONTS: RowFront[] = [...WEST_FRONTS, ...GARMENT_FRONTS_EAST], GARMENT_ROWS: Record<string, number[]> = { ...WEST_ROWS, ...EAST_ROWS };
/** what a building's own pictures or records say; everything else is seeded */
const STYLE: Record<number, SetbackStyle> = {
  // the Garment Center Capitol, 1921: one design on both sides of W 37th, plain buff brick on a tall stone base
  1896: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 }, 1190: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 },
  2634: { wall: 'brick', manner: 0, baseFloors: 4, brick: 4 }, 2840: { wall: 'brick', manner: 5, brick: 2 }, 3817: { wall: 'brick', manner: 5, brick: 3 }, 634: { wall: 'terracotta_buff', manner: 5 }, 3163: { wall: 'brick', manner: 5, brick: 1 },
  1296: { shopH: 5.4, sto: 3.95 }, // its low roof at exactly 18 m: the player lands on it
  // 1407 Broadway, Kahn & Jacobs 1950: green ribbon windows in vermilion frames between bands of serpentine green brick (Historic Districts Council, 2007)
  4610: { wall: 'brick_soot', manner: 6, baseFloors: 0, shopH: 5.4, tint: { brick_soot: [0.46, 0.74, 0.7], paint: [0.42, 0.085, 0.04] } },
  // 1411 Broadway, 1969: only its outline and shops come from here (broadway1411.ts builds the rest)
  4220: { wall: 'brick', manner: 7, baseFloors: 0, shopH: 5.6, tint: { limestone_smooth: [0.98, 0.96, 0.92], paint: [0.05, 0.05, 0.048] } },
  // 320-324 and 306-308 W 37th: pale terracotta from foot to top, narrow piers over dark bays, a point on every pier at the setbacks (survey of September 1966)
  1298: { wall: 'terracotta_buff', manner: 5, baseFloors: 2, bay: 3.3, tint: { terracotta_buff: [1.02, 0.97, 0.9] } }, 3833: { wall: 'terracotta_buff', manner: 5, baseFloors: 3, bay: 3.1, tint: { terracotta_buff: [0.92, 0.88, 0.82] } },
  5177: { wall: 'terracotta_buff', manner: 5, baseFloors: 3, bay: 3.5 }, // 1400 Broadway, 1930: four floors of flat stone piers, tan brick over them with windows close between unbroken piers (record 814)
  5010: { wall: 'brick', manner: 0, brick: 1 }, 4388: { wall: 'terracotta_buff', manner: 2 },
  // neighbors on the avenue, set apart by brick and window rhythm
  2185: { wall: 'brick', manner: 1, brick: 0, bay: 4.4 }, 2764: { wall: 'brick', manner: 0, brick: 3, bay: 3.6 }, 2359: { wall: 'terracotta_buff', manner: 4, bay: 2.6 }, 931: { wall: 'brick', manner: 2, brick: 4, bay: 3.4 },
  ...STYLE_811, ...STYLE_WALLS,
};
/** the kit's stone lofts are all one gray here, where dozens stand in a row: brick over a stone base, each its own brick and stone (as drawn: brick 15 to 30%) */
const STONE: [number, number, number][] = [[0.88, 0.85, 0.8], [0.66, 0.66, 0.68], [0.8, 0.72, 0.6], [0.95, 0.94, 0.92], [0.6, 0.55, 0.48]];
function dress(spec: BuildingSpec, i: number) {
  const L = 'limestone_smooth' as const; if (!spec.floors.some((f) => f.mat === L)) return;
  spec.tint = { ...spec.tint, [L]: STONE[(spec.gameId * 7 + i) % STONE.length] };
  if (spec.gameId % 4 === 3 || spec.floors.length < 5) return; // one in four keeps its stone front
  spec.floors = spec.floors.map((f, k) => (k > 2 && f.mat === L ? { ...f, mat: 'brick' as const, trim: L } : f)); if (spec.piers) spec.piers = { ...spec.piers, fromFloor: 3, mat: 'brick' };
  spec.tint = { ...spec.tint, brick: brickTint(spec.gameId * 3 + i) };
}
/** who rents which floor on the avenue, W 36th to W 38th (narrative's block for each name) */
export const TENANTS: Record<number, string[]> = {
  1896: ['ABELMAR DRESS CO.', 'LUSTGARDEN COATS', 'FISCHBAUM MODES', 'THREE COUSINS SUITS'], 1486: ['MISS PRUDENCE JUNIORS', "MODEL'S OWN SAMPLES", 'CAROUSELLA CASUALS'], 2764: ['REGALETTE GOWNS', 'HAPPILY EVER BRIDAL'], 309: ['WEXELBLUM & WEXELBLUM'],
  1190: ['GOTTESBLUM BLOUSE', 'PLOTNITSKY SUITS', 'TRI-STATE BUYING OFFICE'], 2185: ['PARIS BY TUESDAY', 'ROSALBA KNITWEAR', 'SWEET SPITE DRESSES'], 5010: ['POLYESTER PAVILION', 'MACKINLOW RAINWEAR'],
  2377: ['VALENCIANO LACE'], 2693: ['TRACEWELL PATTERNS'],
};
/** walls over the low roofs, seen down the avenue: [building, lot wall that starts near here, from what height, sign] */
export const WALLS: { id: number; near: [number, number]; y: number; w: number; h: number; at: number; lines: string[]; ground: [number, number, number]; ink: [number, number, number]; faded?: boolean; bare?: boolean }[] = [
  { id: 2185, near: [-531, -1189], y: 33, w: 25, h: 16, at: 0.8, lines: ['GRAND ILLUSION', 'GIRDLES · FOUNDATIONS', 'ENGINEERS ON STAFF'], ground: [0.42, 0.38, 0.29], ink: [0.05, 0.05, 0.075], faded: true },
  { id: 2112, near: [-622, -1040], y: 31, w: 13.5, h: 13, at: 0.5, lines: ['LUSTGARDEN', 'COATS', 'MADE IN JULY. THINK ABOUT IT'], ground: [0.05, 0.06, 0.12], ink: [0.55, 0.51, 0.41], faded: true },
  { id: 2840, near: [-623, -1347], y: 37, w: 19, h: 14, at: 0.36, lines: ['DUCHESS OF CANARSIE', 'ROBES · HOUSECOATS'], ground: [0.16, 0.04, 0.035], ink: [0.56, 0.52, 0.42], faded: true },
  // old firms lettered on the brick, where building research 2 found such signs (STREET_1974.md, record proven; which wall is mostly a guess). Words from content/signs_walls.json (11cd26f61)
  ...([[1331, [-510.87, -1112.6], 45.3, 24, 4.6, 0.5, ['PIEDMONTESE DRESSES']], [1331, [-510.87, -1112.6], 39.6, 22, 4.6, 0.4, ['COCO PAMPLEMOUSSE']], [1331, [-510.87, -1112.6], 24.6, 2.2, 14.4, 0.93, [...'MIMIPIROUETTE']], [1331, [-510.87, -1112.6], 19.4, 24, 4, 0.5, ['BETTER HALF WAIST & DRESS CO.']],
    [294, [-745.78, -1113.69], 36.5, 23, 9, 0.5, ['W. SONNTAG & CO.', 'COATS & SUITS']], [1459, [-649, -1237.93], 36, 20, 12, 0.5, ['LODESTAR', 'ELECTROTYPE CO.', 'GENERAL PRINTERS', 'EIGHTH FLOOR']], [1459, [-649, -1237.93], 25, 20, 8, 0.5, ['EDGAR N. STILLWATER CO.', 'COLOR PRINTERS']],
    [711, [-973.03, -1282], 44, 14, 4, 0.5, ['DEADLINE PRINTING']], [711, [-973.03, -1282], 37, 14, 6, 0.5, ['SEYMOUR LEINWEBER', 'TEXTILES']], [711, [-973.03, -1282], 27, 14, 9, 0.5, ['INKSTER HOLLIS PRINTERS', 'DAY AND NIGHT', 'KLONDIKE 5-0184']], [711, [-973.03, -1282], 21.5, 14, 4, 0.5, ['SAME AGAIN COPY CORP.']],
    [711, [-1011.04, -1297.77], 44, 22, 4, 0.4, ['FINE DOT PHOTO ENGRAVING']], [711, [-1011.04, -1297.77], 38.5, 22, 4, 0.4, ['TREFOLIO PAPER & CARD']], [711, [-1011.04, -1297.77], 33, 22, 4, 0.4, ['BOOMERANG PRESS']], [711, [-1011.04, -1297.77], 27.5, 22, 4, 0.4, ['SPIEGELSCHRIFT BROTHERS']],
  ] as [number, [number, number], number, number, number, number, string[]][]).map(([id, near, y, w, h, at, lines]) => ({ id, near, y, w, h, at, lines, ground: [0, 0, 0] as [number, number, number], ink: [0.62, 0.58, 0.48] as [number, number, number], faded: true, bare: true })),
  // narrative's painted ads (each on a wall one sees from the sidewalk: ranked by sight lines), words from content/wall_ads.json (claude/sharp-maxwell-jnb6hr): shuffler_hk, zephyrtone_garment, crunchies_ghost, marlbrawl_herald, pepup_ninth
  { id: 1918, near: [-1095, -1218.9], y: 37, w: 21, h: 15, at: 0.45, lines: ['SHUFFLER BEER', 'WALK IT OFF'], ground: [0.36, 0.045, 0.035], ink: [0.6, 0.55, 0.42] },
  { id: 2112, near: [-651, -1062.2], y: 36, w: 19, h: 12.5, at: 0.5, lines: ['ZEPHYRTONE COLOR TV', 'SEE THE NEWS IN FULL RED'], ground: [0.36, 0.33, 0.26], ink: [0.22, 0.05, 0.04], faded: true },
  { id: 3929, near: [-928, -1321], y: 28, w: 16.5, h: 13, at: 0.5, lines: ['CORN CRUNCHIES', 'LOUDER THAN THE SEWING MACHINES'], ground: [0.3, 0.24, 0.15], ink: [0.42, 0.36, 0.25], faded: true },
  { id: 3184, near: [-1109, -1032], y: 33, w: 19, h: 12, at: 0.55, lines: ['MARLBRAWL', 'SMOKE FIRST. SWING LATER'], ground: [0.55, 0.52, 0.45], ink: [0.4, 0.04, 0.035] },
  { id: 2251, near: [-974, -1346.5], y: 10, w: 19, h: 11, at: 0.62, lines: ['PEP-UP COLA 5¢', 'SLEEP IS FOR TUESDAYS'], ground: [0.09, 0.11, 0.19], ink: [0.38, 0.34, 0.28], faded: true },
];
/** street doors of the story rooms, where interiors built them (1f8221b0): building -> [x, z, width]. They win over the index's shop doors in their way */
export const STORY_DOORS: Record<number, [number, number, number][]> = { 294: [[-760.58, -1140.92, 1.6]], 2842: [[-708.9, -1159.29, 1.6], [-714.1, -1159.29, 0.95]], 1896: [[-671.9, -1080.74, 1.6]],
  3131: [[-865.72, -1174.03, 1.6]], 2180: [[-911.84, -1237.6, 1.6]], 2730: [[-912.04, -1297.78, 1.6]],
  1296: [[-936.9, -1297.79, 1]] /* the stairs down from the chase's roof */ };
/** No. 221 W 37th: the closed beauty shop, 5 m wide beside the hotel stair. Papered over until the lease, no name on it */
const BEAUTY = { id: 2842, shop: [-711.4, -706.4] as const };
function withStory(f0: RowFront): RowFront {
  const list = STORY_DOORS[f0.id]; if (!list) return f0;
  return { ...f0, faces: f0.faces.map((q) => { const L = Math.hypot(q[2] - q[0], q[3] - q[1]), t = [(q[2] - q[0]) / L, (q[3] - q[1]) / L], mine = list.map(([x, z, w]) => ({ w, s: (x - q[0]) * t[0] + (z - q[1]) * t[1], off: Math.abs((x - q[0]) * t[1] - (z - q[1]) * t[0]) })).filter((d) => d.off < 0.8 && d.s > 0 && d.s < L);
    return mine.length ? [q[0], q[1], q[2], q[3], [...(f0.id === BEAUTY.id ? [] : q[4].filter((d) => !mine.some((m) => Math.abs(m.s - d[0]) < 2.6))), ...mine.map((m) => [+m.s.toFixed(2), m.w, 0])]] : q; }) as RowFront['faces'] };
}
/** freight entrances for sim's racks and trucks, level with the sidewalk; tools/exteriors/garment_bays.ts writes content/exteriors/loading_bays.json from this list */
/** the doors sim's racks use, standing open (sim, Dec 24) */
const OPEN = new Set(['bay_3163_1', 'bay_3163_2', 'bay_1406_1', 'bay_2221_1', 'bay_2377_1', 'bay_1489_1', 'bay_2693_1', 'bay_1190_2', 'bay_1190_3', 'bay_1896_1']);
export interface LoadingBay { open?: boolean; id: string; gameId: number; x: number; z: number; yaw: number; width: number; floor: number; building: string; quiet?: string }
export const LOADING_BAYS: LoadingBay[] = [];
/** crosstown lofts that get none: story fronts whose doors are still being settled, and houses too narrow */
const NO_FREIGHT = new Set([2842, 2029, 507, 2652, 1711]);
/** bays chosen by hand: 226 W 37th's lobby stands beside the bay the rule takes */
const FREIGHT_AT: Record<number, number[]> = { 2693: [3], 1896: [11], 2017: [4, 9] };
function freight(id: number, parts: BuildingSpec[], address: string) {
  if (NO_FREIGHT.has(id) || id === 3925 || id === DECKS) return;
  for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L]; if (Math.abs(t[0]) < 0.9 || L < 14 || LOADING_BAYS.some((q) => q.gameId === id && L < 40)) continue; // on the side street, never the avenue
    const e = shopEdges(f, L), free = e.slice(0, -1).map((_, i) => i).filter((i) => e[i + 1] - e[i] > 2.9 && !(f.doors ?? []).some((d) => d.s > e[i] - 0.4 && d.s < e[i + 1] + 0.4) && i > 0 && i < e.length - 2 || (i === 0 && f === p.faces[p.faces.length - 1] && !(f.doors ?? []).some((d) => d.s < e[1] + 0.4)));
    // away from the avenue's corner; a long front has two side by side where it can
    const nearAv = (i: number) => { const x = f.a[0] + t[0] * (e[i] + e[i + 1]) / 2; return Math.min(Math.abs(x + 607), Math.abs(x + 881)); }, pick = free.sort((i, j) => nearAv(j) - nearAv(i)).slice(0, L > 40 ? 2 : 1); if (FREIGHT_AT[id] && (id !== 1896 || L > 60)) pick.splice(0, 9, ...FREIGHT_AT[id]); if (!pick.length) continue;
    f.freight = pick; for (const i of pick) { const s = (e[i] + e[i + 1]) / 2, nx = -t[1], nz = t[0]; LOADING_BAYS.push({ id: `bay_${id}_${LOADING_BAYS.filter((q) => q.gameId === id).length + 1}`, gameId: id, x: +(f.a[0] + t[0] * s).toFixed(2), z: +(f.a[1] + t[1] * s).toFixed(2), yaw: +Math.atan2(-nx, -nz).toFixed(4), width: +(e[i + 1] - e[i] - 0.55).toFixed(2), floor: 0, building: address }); const last = LOADING_BAYS[LOADING_BAYS.length - 1]; if (OPEN.has(last.id)) { last.open = true; f.freightOpen = [...(f.freightOpen ?? []), i]; } }
  }
}
/** no pier in front of a story door: the one in its way moves aside */
function clearDoors(id: number, parts: BuildingSpec[]) {
  for (const [x, z, w] of STORY_DOORS[id] ?? []) for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], s = (x - f.a[0]) * t[0] + (z - f.a[1]) * t[1]; if (f.shopEdges || Math.abs((x - f.a[0]) * t[1] - (z - f.a[1]) * t[0]) > 0.8 || s < 0 || s > L) continue;
    const e = [...shopEdges(f, L)], need = w / 2 + 0.45, i = e.findIndex((v) => Math.abs(v - s) < need); if (i < 0) continue;
    const to = i === 0 ? s - need : i === e.length - 1 ? s + need : e[i] < s ? s - need : s + need; if (to < 0.28 || to > L - 0.28) continue; e[i] = +to.toFixed(2); f.shopEdges = e;
  }
}
/** interiors' coffee shop on W 37th, south side (their unit b1896s6, x -684.25 to -677.7, door -681.02, flush): one bay as wide as the room, its window open on it. The name is one of narrative's
 *  plain shops, its trade the room's */
const COFFEE = { id: 1896, x0: -684.25, x1: -677.7, text: 'CUPPA & CRUST · COFFEE', look: 2 };
function coffeeShop(id: number, parts: BuildingSpec[]): void {
  if (id !== COFFEE.id) return; for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    if (Math.abs(f.a[1] + 1141.1) > 1 || f.a[0] < f.b[0]) continue; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), s0 = f.a[0] - COFFEE.x1, s1 = f.a[0] - COFFEE.x0, e = [...shopEdges(f, L).filter((s) => s < s0 - 1.4 || s > s1 + 1.4), s0, s1].sort((a, b) => a - b).map((v) => +v.toFixed(2)), at = e.indexOf(+s0.toFixed(2));
    f.shopEdges = e; f.named = [at]; const D: NonNullable<FaceSpec['dress']> = []; D[at] = { trade: 'COFFEE SHOP', open: true, awning: 'stripe', panes: [[0.42, 2.645], [3.995, 6.13]].map(([p, q]): [number, number] => [f.a[0] - COFFEE.x1 + p, f.a[0] - COFFEE.x1 + q]) }; f.dress = D; // (panes: the room's own two windows beside its doorway, interiors/facade.ts)
  }
}
/** where each of narrative's plain shops hangs */
export const HUNG: { name: string; at: { x: number; z: number; on: string }[] }[] = [];
/** which way a front looks: north, south, east or west */
const facing = (a: readonly number[], b: readonly number[]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; return Math.abs(nx) > 0.7 ? (nx > 0 ? 'e' : 'w') : nz > 0 ? 's' : 'n'; };
const sides = (p: BuildingSpec): [string, FaceSpec[]][] => { const m = new Map<string, FaceSpec[]>(); for (const f of p.faces) if (f.kind === 'street') { const w = facing(f.a, f.b); m.set(w, [...(m.get(w) ?? []), f]); } return [...m]; };
/** the side a part without faces of its own belongs to (signs, trade windows) */
const SIDE = new Map<string, string>();
/** no cloth in these windows: hotels, the savings and postwar houses, the beauty shop's rooming house */
const NO_TRADE = new Set([2017, 2730, 522, 2842, 4610, 4220, 4586, 2264]);
export const FIRMS = ['HALPERN PLEATING', 'RIVKIN BUTTONS', 'DORFMAN DYE WORKS', 'KAPLOWITZ HANGERS', 'VALENCIANO LACE', 'SPOOLMAN THREAD', 'ZUCKERBRAUN ZIPPERS', 'BELKOWITZ BELTS', 'NOBODY SEES IT', 'BAAKER WOOLENS', 'LABELLE LABELS', 'DAZZELMAN SEQUINS', 'TRACEWELL PATTERNS', 'NEXT DOOR BUTTONS'];
function inWindows(id: number, parts: BuildingSpec[]): BuildingSpec[] {
  if (NO_TRADE.has(id) || GARMENT_FRONTS.find((q) => q.id === id)?.style === 1) return []; const own = TENANTS[id] ?? [];
  return parts.flatMap((p) => sides(p).map(([w, faces], i) => ({ ...p, id: i ? `${p.id}_${w}` : p.id, faces, seat: p.seat ?? p.faces.flatMap((f) => [f.a, f.b]) }))).filter((p) => !p.lift && p.floors.length > 5 && p.floors[0].kind === 'shop' && p.faces.some((f) => f.kind === 'street' && (f.minLod ?? 0) < 2 && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 5)).map((p) => { const q = tradeWindows(`gw_${p.id}`, p, [...own, ...FIRMS.slice(id % 9, (id % 9) + 4)]); SIDE.set(q.id, facing(p.faces[0].a, p.faces[0].b)); return q; });
}
/** narrative's shops at the sidewalk: [building, the way the front looks, name, look] (content/signs_garment.json, content/businesses.json) */
export const SHOPS: [number, 'n' | 's' | 'e' | 'w', string, number][] = [
  [2377, 's', "MENDELBLOOM'S DELI · PASTRAMI", 2], [3163, 's', 'RIVKIN BUTTONS', 3], [3163, 's', 'VALENCIANO LACE', 1], [1406, 's', 'KAPLOWITZ HANGERS', 0], [2221, 's', 'HALPERN PLEATING', 5], [1190, 's', 'SPOOLMAN THREAD', 4], [1190, 's', 'BELKOWITZ BELTS', 0], [1190, 's', 'THE HOT IRON · LUNCHEONETTE', 2],
  [1896, 'n', 'ZUCKERBRAUN ZIPPERS', 3], [1896, 'n', "MODEL'S OWN SAMPLES", 5], [1489, 'n', 'DORFMAN DYE WORKS', 1], [294, 'n', 'LABELLE LABELS · WOVEN', 0], 
  [1896, 'e', 'POLYESTER PAVILION', 2], [1190, 'e', 'NOBODY SEES IT CO.', 1], [2764, 'w', "CUTTERS' COUNTER", 3], [2185, 'w', 'HAPPILY EVER BRIDAL', 5], [2264, 'w', 'DAZZELMAN SEQUINS', 0], [2264, 'w', 'BAAKER WOOLENS', 1], [2264, 'n', 'BLINTZ BROTHERS · DAIRY', 4], [2359, 'w', 'REMNANT RABINOFF · FABRIC', 3],
  [3817, 'w', 'EIGHTH AVENUE LOAN OFFICE', 0], [3817, 'w', 'REGALETTE GOWNS', 5], [3817, 'w', 'BOBBIN & SONS · MACHINES', 1], [1829, 'w', 'PRESSING MATTERS', 3], [1822, 'e', 'BROADSHOULDER PADS', 4], [634, 'e', 'THE THIN MODEL · SALADS', 1],
  // W 35th, 36th, 38th, 39th and 40th between Seventh and Eighth; the button shop stands next door to the buttonholes, as Benny's wall says
  [3041, 's', 'GROSGRAIN GUS · RIBBONS', 5], [3041, 's', 'STITCHKOWITZ EMBROIDERY', 1], [2861, 's', 'SNIPKIN SHEARS · TABLES', 3], [606, 's', 'BUTTONHOLE BENNY', 2], [3812, 's', 'NEXT DOOR BUTTONS', 4], [1379, 's', 'OSTRICHMAN FEATHERS', 0], [2805, 's', 'CLOSE ENOUGH · BARBER', 5],
  [768, 's', 'SKINFLINTER · SKINS', 0], [768, 's', 'HEADLESS HELEN DRESS FORMS', 4], [489, 'n', 'ODDS & EDELSTEIN · NOTIONS', 1], [123, 's', 'STOGIEMAN CIGARS · PAPERS', 2], [1146, 'n', 'CROSSHATCHETT · MONOGRAMS', 3],
  [625, 's', 'BINDELBAUMER · BIAS TAPE', 0], [625, 's', 'PETALOVSKY · SILK FLOWERS', 5], [1140, 'n', 'HALF-YARD HARRY · REMNANTS', 2], [1459, 's', 'TONGUE TIED · SHOE SHINE', 1], [2571, 's', 'THE SHORT SLEEVE · LUNCH', 4],
  [2294, 'n', 'MOULTMAN · FEATHERS', 4], [1978, 's', 'SHARPLESSLY · KNIVES GROUND', 3], [1978, 's', 'KREPLOVSKY BEADING', 0], [523, 'n', 'MOSTLY WOOL · REMNANTS', 1], [3073, 'n', 'BOWNOTT BROS. · RIBBON', 5],
  [1016, 'n', 'LEVELMANN CUTTING TABLES', 3], [944, 'n', 'MUSKRATSKY · FURS & SKINS', 0], [944, 'n', 'PINCUSHION PEARL · NOTIONS', 5], [371, 'n', 'FIGURE ATE · DRESS FORMS', 4], [371, 'n', 'EAT UPRIGHT · LUNCH', 2], [1593, 'n', 'ASH WEDNESDAY · CIGARS', 1],
  // the side streets toward Ninth: trucking, garages, lunch; and W 40th's grill
  [659, 's', 'LIFT & LAMENT TRUCKING', 0], [659, 's', 'RACK & VAN · RENTALS', 5], [3469, 's', "PUSHBOYS' LUNCH · NO RACKS INSIDE", 2], [3833, 's', 'TOMORROW FREIGHT', 4], [2612, 's', 'PARK & PRAY · $2 A DAY', 3], [1778, 's', 'ACHSELROD TRUCK REPAIR', 1], [1016, 'n', 'THE EXPENSE ACCOUNT · GRILL', 0],
  // the ground floor of 1411 Broadway, where the opera house stood until 1967
  [4220, 'w', 'BOLT & BOLTON TEXTILES', -1], [4220, 'w', "FORTY REGULAR · MEN'S", -1], [4220, 's', 'SELVAGE TRUST COMPANY', -1], [4220, 's', 'NET THIRTY FACTORS', -1], [4220, 'e', 'THE LAST ARIA · LUNCH', -1], [4220, 'e', 'BOX FIVE CIGARS · PAPERS', -1], [4220, 'n', 'SECOND ACT SHOES', -1],
  // Ninth Avenue, shop by shop at its own address: trades of building research 2, names of narrative's content/signs_avenues.json (5b362410f)
  [161, 'w', "KINSELLA'S LAST STOP · BAR", 0], [1011, 'w', 'CORK & CONSEQUENCE · WINES', 2], [136, 'w', 'FORNO SANTORELLA', 3], [1554, 'w', 'THIN SLICED DELI', 4], [2889, 'w', 'DOWNWIND COFFEE & TEA', 1], [4017, 'w', 'SALUMERIA BONACORTE', 5], [3804, 'w', 'TRE SALSICCE PORK STORE', 2],
  [2114, 'w', 'POTS WITHOUT LIDS', 0], [2013, 'w', 'POPPY & CRUMB · BAKERY', 3], [879, 'e', 'PEPPER ALLEY PRODUCE', 1], [1159, 'w', 'DRY BEANS & SONS', 4], [1751, 'e', 'THE COLD SCALE · FISH', 4], [1981, 'w', 'SIX COLD ONES · GROCERY', 0], [2567, 'e', 'THALASSINOS & NEPHEW', 5],
  [1091, 'e', 'PLUM CORNER', 3], [3078, 'w', 'TINDAHAN NI ALING NENA', 1],
  // Ninth Avenue's food shops, each on narrative's block
  [3182, 'w', 'WASH & WRING LAUNDRY', 4], [2292, 'w', 'HEEL & FAREWELL · SHOE REPAIR', 5], [1424, 'w', 'THE EIGHTH HOUR · BAR', 2], [4079, 'e', 'SCARAMELLA PRIME MEATS', 2], [863, 'w', 'CHICKARELLI POULTRY', 3], [863, 'w', 'FINKEL GYM · UPSTAIRS', 0],
  [920157, 'e', 'BIG REGRET HAMBURGERS', 1],
  [3442, 'e', 'BACCALARO FISH', 4], [3443, 'e', 'CROSTARELLA BAKERY', 1], [2799, 'w', 'TOMATO TOMMASINO · PRODUCE', 1], [763, 'e', 'PROVOLINI CHEESE', 0], [157, 'e', 'ZITELLA MACARONI', 5], [1072, 'w', 'PAPRIKAS & DAUGHTERS · SPICES', 2],
];
/** the window shows what the board over it says, whatever interiors' index had behind it */
function sells(f: FaceSpec, i: number, text: string, e: number[]) { const kind = kindOfSign(text); if (!kind) return; const D = [...(f.dress ?? [])]; D[i] = { ...D[i], trade: text, ...(/\bGYM\b/.test(text) ? { painted: [0.045, 0.075, 0.06] as [number, number, number] } : {}) }; /* (nobody watches the boxers: a gym's glass is painted over) */ f.dress = D; f.doors = f.doors?.map((d) => (d.s >= e[i] && d.s < e[i + 1] ? { ...d, kindId: kind } : d)); }
/** a board that hangs behind a fire escape's drop ladder moves to the wider side of it */
function besideLadder(p: BuildingSpec, f: FaceSpec, b: FloorSign): FloorSign {
  for (const { ladder: q } of escapesOf(p, f)) { const M = b.w > 4 ? 0.2 : 0.45; /* (it stands a metre out: from the side it covers more than its own width) */ if (!q || q.s1 + M < b.s - b.w / 2 || q.s0 - M > b.s + b.w / 2) continue; const l = q.s0 - M - (b.s - b.w / 2), r = b.s + b.w / 2 - q.s1 - M, w = Math.max(l, r); if (w < 1.3) continue; return { ...b, w, s: l > r ? b.s - b.w / 2 + w / 2 : b.s + b.w / 2 - w / 2 }; }
  return b;
}
/** the four food shops behind the long fruit stand, 541 to 547 Ninth from the south: narrative's names (content/signs_avenues.json); the awnings there are the streets chat's, 2.3 to 2.74 m up, so the boards stand over them */
const LONG_TRADE = ['FISH', 'BUTCHER', 'GROCERY · BREAD', 'FRUIT'];
function dressLongRow(p: BuildingSpec): void {
  const f = p.faces.find((q) => Math.abs(q.b[0] - q.a[0]) < 1)!, L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = LONG_EDGES(L); f.shopEdges = e; f.named = [0, 1, 2, 3]; f.freight = undefined; f.dress = []; p.blades = []; p.plainShops = true; p.tint = { ...p.tint, shopfront: [0.62, 0.6, 0.55], brick_paint: [0.55, 0.62, 0.62] };
  LONG_TRADE.forEach((trade, i) => { sells(f, i, trade, e); f.dress![i] = { trade, awning: 'none', open: 'always' }; });
}
/** the food shops' goods on the sidewalk (foodRow.ts) */
const STANDS: Stand[] = [];
function shopNames(id: number, parts: BuildingSpec[]): FloorSign[] {
  const out: FloorSign[] = [];
  for (const [, way, text, look] of SHOPS.filter((q) => q[0] === id)) { const N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[way];
    search: for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
      const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); if (L < 5 || (-(f.b[1] - f.a[1]) * N[0] + (f.b[0] - f.a[0]) * N[1]) / L < 0.9) continue;
      const e = shopEdges(f, L), free = e.slice(0, -1).map((_, i) => i).filter((i) => e[i + 1] - e[i] > 2.6 && !f.freight?.includes(i) && !f.named?.includes(i) && !(f.quiet && e[i + 1] > f.quiet[0] + 0.1 && e[i] < f.quiet[1] - 0.1) && !(f.doors ?? []).some((d) => d.kindId === 13 && d.s > e[i] && d.s < e[i + 1])); if (!free.length) continue;
      // the names of one front stand apart, a shop with its own door first
      const taken = f.named ?? [], far = (i: number) => Math.min(9, ...taken.map((q) => Math.abs(q - i))) + ((f.doors ?? []).some((d) => d.s >= e[i] && d.s < e[i + 1]) ? 1.5 : 0) - (escapesOf(p, f).some((q) => q.ladder && q.ladder.s1 > e[i] + 0.3 && q.ladder.s0 < e[i + 1] - 0.3) ? 3 : 0), i = free.sort((a, b) => far(b) - far(a) || a - b)[0];
      f.named = [...taken, i]; sells(f, i, FOOD[text] ? (FOOD[text][0] === 'pots' ? 'HOUSEWARES' : 'GROCERY') : text, e); if (FOOD[text]) { const D = [...(f.dress ?? [])]; D[i] = { ...D[i], awning: 'stripe' }; f.dress = D; STANDS.push({ f, of: p, e0: e[i], e1: e[i + 1], goods: FOOD[text][0], card: FOOD[text][1] }); } out.push(besideLadder(p, f, { a: f.a, b: f.b, s: (e[i] + e[i + 1]) / 2, y: p.floors[0].h - 0.95, w: e[i + 1] - e[i] - 0.4, h: 0.82, text, look })); break search;
    } }
  return out;
}
/** FREIGHT over the steel doors, as cut or painted over every loft's second entrance */
function freightWords(parts: BuildingSpec[]): FloorSign[] {
  return parts.flatMap((p) => (p.lift || p.gameId === 3925 || p.floors[0].kind !== 'shop' ? [] : p.faces.flatMap((f) => (f.freight ?? []).map((i): FloorSign => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L); return { a: f.a, b: f.b, s: (e[i] + e[i + 1]) / 2, y: p.floors[0].h - 0.78, w: 1.7, h: 0.46, text: i % 3 === 1 ? 'DELIVERIES' : 'FREIGHT', look: 3 }; }))));
}
/** the story houses' own names: a board over the door interiors built, and for the hotel a blade on the avenue corner */
export const NAMES: Record<number, { door: [number, number]; text: string; look: number; blade?: { text: string; h: number; y: number }; /** a second board outside the floor the firm rents (1 = the first over the shops) */ upper?: { text: string; floor: number } }> = {
  1896: { door: [-671.9, -1080.74], text: 'THE IRON GATE CHOP HOUSE', look: 0 },
  294: { door: [-760.58, -1140.92], text: 'FELD FROCKS · NINTH FLOOR', look: 1, upper: { text: 'FELD FROCKS', floor: 8 } }, // (the ninth floor is the eighth over the shops)
  2730: { door: [-912.04, -1297.78], text: 'HOTEL ARDEN', look: 2, blade: { text: 'HOTEL ARDEN', h: 11, y: 7.2 } },
};
function trade(id: number, parts: BuildingSpec[]): BuildingSpec[] {
  const boards: FloorSign[] = [], blades0: Blade[] = [], walls: TradeWall[] = [], names = TENANTS[id] ?? [], fronts = parts.filter((p) => p.faces.some((f) => (f.minLod ?? 0) < 2) && !p.lift), ground = fronts.find((p) => p.faces.some((f) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 12)) ?? fronts[0];
  if (ground && names.length) {
    const av = ground.faces.filter((f) => Math.abs(f.b[0] - f.a[0]) < 2 && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 11), side = ground.faces.filter((f) => !av.includes(f) && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > (av.length ? 20 : 12)), at = [...av, ...av, ...side]; if (!at.length) at.push(ground.faces.reduce((p, q) => (Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) ? q : p)));
    const onTan = ground.floors.some((f) => f.mat === 'terracotta_buff');
    names.forEach((text, i) => {
      const f = at[i % at.length], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), k = Math.min(ground.floors.length - 2, 1 + ((i * 2 + (id % 2)) % 7)), y = ground.floors.slice(0, k + 1).reduce((n, q) => n + q.h, 0), under = ground.floors[k], room = under.h - (under.head ?? under.h - 0.7) + (ground.floors[k + 1].sill ?? 0.75);
      // on the wall between one storey's window heads and the next one's sills, whole bays wide
      const h = Math.min(0.95, room - 0.3), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))), bw = (L - 2 * m) / n, take = Math.min(n, Math.max(2, Math.round((text.length * 0.55) / bw))), first = Math.min(n - take, Math.floor(((i * 0.37 + (id % 5) * 0.13) % 1) * (n - take + 1)));
      boards.push({ a: f.a, b: f.b, s: m + (first + take / 2) * bw, y: y - (under.h - (under.head ?? under.h - 0.7)) + (room - h) / 2, w: take * bw - 0.5, h, text, look: onTan ? [0, 1, 2, 4][(id + i * 3) % 4] : id + i * 5 }); // (a cream board is lost on tan brick)
    });
  }
  for (const g of WALLS.filter((q) => q.id === id)) for (const p of parts) for (const w of p.lots ?? []) if (Math.hypot(w.a[0] - g.near[0], w.a[1] - g.near[1]) < 2.5 && Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > g.w && p.roofH > g.y + g.h) { w.plain = true; const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); walls.push({ ...g, a: w.a, b: w.b, s: Math.max(g.w / 2 + 0.6, Math.min(L - g.w / 2 - 0.6, L * g.at)) }); }
  const own = NAMES[id], blades: Blade[] = blades0;
  if (own) for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], s = (own.door[0] - f.a[0]) * t[0] + (own.door[1] - f.a[1]) * t[1], off = Math.abs((own.door[0] - f.a[0]) * t[1] - (own.door[1] - f.a[1]) * t[0]);
    if (own.blade && Math.abs(t[1]) > 0.9) blades.push({ a: f.a, b: f.b, s: Math.abs(f.a[1] - own.door[1]) < Math.abs(f.b[1] - own.door[1]) ? 1.1 : L - 1.1, y: own.blade.y, h: own.blade.h, text: own.blade.text, ground: [0.12, 0.028, 0.026], ink: [0.6, 0.55, 0.42] }); // at the door's corner
    if (off > 0.8 || s < 0 || s > L) continue; const e = shopEdges(f, L), i = e.findIndex((v, n) => s >= v && s < (e[n + 1] ?? 0)); if (i < 0) continue;
    f.quiet = [e[i], e[i + 1]]; if (id === 1896 && i) { f.quiet[0] = e[i - 1]; f.dress = [...(f.dress ?? [])]; for (const q of [i - 1, i]) f.dress[q] = { ...f.dress[q], shop: 'iron gate' }; } /* (the chop house is 8 m wide, behind both bays: one flush front, or the next window's recess stands in its room) */ boards.push({ a: f.a, b: f.b, s: (e[i] + e[i + 1]) / 2, y: p.floors[0].h - 0.95, w: e[i + 1] - e[i] - 0.15, h: 0.84, text: own.text, look: own.look });
    if (own.upper) { const k = own.upper.floor, y = p.floors.slice(0, k).reduce((n, q) => n + q.h, 0), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))), bw = (L - 2 * m) / n, under = p.floors[k - 1], gap = under.h - (under.head ?? under.h - 0.7), room = gap + (p.floors[k].sill ?? 0.75), h = Math.min(0.95, room - 0.3); boards.push({ a: f.a, b: f.b, s: m + bw * Math.min(n / 2, 1.5), y: y - gap + (room - h) / 2, w: Math.min(n, 3) * bw - 0.5, h, text: own.upper.text, look: own.look }); }
  }
  if (id === COFFEE.id) for (const p of parts) if (!p.lift) for (const f of p.faces) { const at = f.dress?.findIndex((d) => d?.trade === 'COFFEE SHOP') ?? -1; if (at < 0 || !f.shopEdges) continue; const [a, b] = [f.shopEdges[at], f.shopEdges[at + 1]]; boards.push({ a: f.a, b: f.b, s: (a + b) / 2, y: p.floors[0].h - 0.95, w: b - a - 0.5, h: 0.82, text: COFFEE.text, look: COFFEE.look }); }
  if (id === 3925) { const f = parts[0].faces[0], y = parts[0].floors[0].h - 0.95; boards.push({ a: f.a, b: f.b, s: 7.4, y, w: 5.2, h: 0.82, text: 'GARAGE · DAY & NIGHT', look: 0 }, { a: f.a, b: f.b, s: 22.2, y, w: 10.4, h: 0.82, text: 'PARKING · STORAGE · REPAIRS', look: 3 }); blades0.push({ a: f.a, b: f.b, s: 13.8, y: 4.2, h: 4.4, text: 'MORIBUND', ground: [0.5, 0.48, 0.41], ink: [0.03, 0.05, 0.11] }); }
  if (id === LONG_ROW) dressLongRow(parts[0]);
  boards.push(...shopNames(id, parts), ...freightWords(parts));
  const ways = [...new Set([...boards, ...walls, ...blades].map((g) => facing(g.a, g.b)))], on = (w: string) => <T extends { a: [number, number]; b: [number, number] }>(l: T[]) => l.filter((g) => facing(g.a, g.b) === w);
  return ways.map((w, i) => { const q = signs(i ? `gs${id}_${w}` : `gs${id}`, ground ?? parts[0], on(w)(boards), on(w)(walls), on(w)(blades)); SIDE.set(q.id, w); return q; });
}
/** built so far (streets in ./rows.ts); the rest stays engine's shell until its board is judged */
const READY = /^g_/;
/** single houses out of runs not built yet: the low roof of the chase behind the Arden */
const ALSO = new Set([1296]);
export const AREA_BUILDINGS: Record<string, BuildingSpec> = {}, AREA_GROUPS: Record<string, string[]> = {};
/** a tower that the map cuts into slices stands once, under the id that leads it */
const LEAD = new Map(GARMENT_SETBACKS.flatMap((q) => (q.slices ?? []).map((id) => [id, q.id] as const))), stood = new Set<number>();
for (const [run, ids0] of Object.entries(GARMENT_ROWS)) {
  const ids = [...new Set(ids0.map((id) => LEAD.get(id) ?? id))].filter((id) => { if (!LEAD.has(id)) return true; if (stood.has(id)) return false; stood.add(id); return true; });
  const list = READY.test(run) ? ids : ids.filter((id) => ALSO.has(id)); if (!list.length) continue; let prev: RowPrev | undefined, last: { manner: number; brick: number } | undefined; const row: string[] = [];
  for (const id of list) {
    if (id === 522) { prev = undefined; continue; } // the map's invented house on the Arden's rear lot: arden.ts's wing stands there
    if (id === TWO_SHIFT /* needs engine 9.5.0's map: before it nine floors of rooms stood on this lot */) { const q = twoShift(); AREA_BUILDINGS[q.id] = q; AREA_GROUPS[`g_sb${id}`] = [q.id]; prev = undefined; continue; }
    if (id === CHURCH) { const q = church(); AREA_BUILDINGS[q.id] = q; AREA_GROUPS[`g_sb${id}`] = [q.id]; prev = undefined; continue; }
    const s = GARMENT_SETBACKS.find((q) => q.id === id), one = GARMENT_FRONTS.find((q) => q.id === id), all = s?.slices ? GARMENT_FRONTS.filter((q) => s.slices!.includes(q.id)) : [], f0 = all.length ? { ...(one ?? all[0]), id, address: one?.address || all.find((q) => q.address)?.address || '', faces: all.flatMap((q) => q.faces) } : one, f = f0 && withStory(f0);
    if (s) { const r = setbackSpecs(notched(s), f, STYLE[id], last); last = r; prepare811(id, r.specs); r.specs.forEach(tone); coffeeShop(id, r.specs); clearDoors(id, r.specs); freight(id, r.specs, f?.address ?? ''); const g = trade(id, r.specs); r.specs.push(...inWindows(id, r.specs), ...g); if (id === 1296) r.specs.push(roofThings(r.specs[0]), chaseRoof('arden_lowroof', r.specs[0], LOW_ROOF_LIFE)); for (const p of r.specs) AREA_BUILDINGS[p.id] = p; AREA_GROUPS[`g_sb${id}`] = r.specs.map((p) => p.id); }
    else if (f?.faces.length) { const r = rowSpec(f, prev); prev = r; if (COUNTED[id] && !RECORDS[id]) r.spec = withStories(r.spec, COUNTED[id]); if (RECORDS[id]) r.spec = byRecord(r.spec); else dress(r.spec, row.length); if (id === 309) redraw481(r.spec); if (id === 3925) { const f = r.spec.faces[0]; f.shopEdges = [0.3, 4.6, 10.2, 13.8, 16.6, 22.2, 27.8, 30.1]; f.freight = [1, 4, 5]; f.dress = []; r.spec.blades = []; } /* the long garage's three car doors */ if (id === 920157) { r.spec.floors = [{ ...r.spec.floors[0], h: 3.3 }]; r.spec.cornice = { h: 0.25, proj: 0.5 }; r.spec.mansard = { h: 1.45, inset: 1.6, dormers: false }; r.spec.tint = { ...r.spec.tint, slate: [1.5, 1.05, 0.8] }; } if (id === LOFT_523) redraw523(r.spec); if (id === 863) r.spec.faces.forEach((f) => { if (Math.abs(f.a[0] - f.b[0]) < 1) f.shopEdges = [0.37, 3.1, 7.11]; }); /* the shop's own door stands just past the middle of the front */ if (id === ZELNICKS) { fitDeli(r.spec); const z = zelnicks(r.spec); AREA_BUILDINGS[z.id] = z; }
      if (id === BEAUTY.id) { // a narrow stair door and one shop; the paper is garment/signs.ts
        const q = r.spec.faces[0], s0 = Math.abs(BEAUTY.shop[1] - q.a[0]), s1 = Math.abs(BEAUTY.shop[0] - q.a[0]), L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
        const at = (x: number) => Math.abs(x - q.a[0]), e = [0.3, at(BEAUTY.shop[0]) , at(BEAUTY.shop[1]), L - 0.3].sort((m, n) => m - n).filter((v, i, l) => !i || v - l[i - 1] > 1); q.shopEdges = e.map((v) => +v.toFixed(2)); q.quiet = [Math.min(s0, s1), Math.max(s0, s1)]; q.doors = q.doors?.map((d) => ({ ...d, kindId: d.w < 1.2 ? 13 : undefined })); r.spec.blades = [];
        const p = papered('gs2842', r.spec, q, e.findIndex((v, i) => Math.abs((v + (e[i + 1] ?? 99)) / 2 - (s0 + s1) / 2) < 0.6), e); AREA_BUILDINGS[p.id] = p; row.push(p.id);
      } tone(r.spec); AREA_BUILDINGS[r.spec.id] = r.spec; row.push(r.spec.id); if (id === ZELNICKS) row.push('gz_zelnicks'); clearDoors(id, [r.spec]); freight(id, [r.spec], f.address); for (const q of inWindows(id, [r.spec])) { AREA_BUILDINGS[q.id] = q; row.push(q.id); } for (const g of trade(id, [r.spec])) { AREA_BUILDINGS[g.id] = g; row.push(g.id); } }
  }
  // a long row in stretches of about 45 m: each takes its own distance step (no more draws: engine merges all fronts by material)
  let k = 0, from = 0, part: string[] = []; const mid = (id: string) => { const b = AREA_BUILDINGS[id].bbox; return [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2]; };
  row.forEach((id, i) => { const [x, z] = mid(id), [x0, z0] = mid(row[from]); if (part.length > 1 && AREA_BUILDINGS[id].gameId !== AREA_BUILDINGS[row[i - 1]].gameId && Math.hypot(x - x0, z - z0) > 32) { AREA_GROUPS[k ? `${run}_${k}` : run] = part; k++; part = []; from = i; } part.push(id); });
  if (part.length === 1 && k) AREA_GROUPS[k > 1 ? `${run}_${k - 1}` : run].push(...part); else if (part.length) AREA_GROUPS[k ? `${run}_${k}` : run] = part;
}
for (const p of [...ARDEN, chaseRoof('arden_wing_life', ARDEN[0], WING_ROOF)]) (AREA_BUILDINGS[p.id] = p, (AREA_GROUPS.g_arden_wing ??= []).push(p.id));
for (const [id, R] of Object.entries(CORNER_ROOFS)) { const of = AREA_BUILDINGS[`row${id}`], g = Object.values(AREA_GROUPS).find((q) => q.includes(`row${id}`)); if (of && g) { const p = chaseRoof(`roof${id}`, of, R); AREA_BUILDINGS[p.id] = p; g.push(p.id); } }

/** Two neighbors' footprints that stop a hand short of each other leave a slit with the sky in it now that the old shell is cut: each is closed, 6 cm
 *  behind the wall line, up to the lower of the two, as a part of the first one's group */
export const SLITS: { a: [number, number]; b: [number, number]; top: number; ids: [number, number] }[] = [];
{
  const E: { p: [number, number]; q: [number, number]; n: [number, number]; id: number }[] = [], high = new Map<number, number>();
  for (const s of Object.values(AREA_BUILDINGS)) if (s.floors.length > 1) {
    const h = s.floors.reduce((m, q) => m + q.h, 0); high.set(s.gameId, Math.max(high.get(s.gameId) ?? 0, (s.lift ?? 0) + h));
    if (!s.lift) for (const f of s.faces) { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), n: [number, number] = [-(f.b[1] - f.a[1]) / L, (f.b[0] - f.a[0]) / L]; E.push({ p: f.a, q: f.b, n, id: s.gameId }, { p: f.b, q: f.a, n, id: s.gameId }); }
  }
  for (const e of E) for (const g of E) {
    if (e.id >= g.id || (e.id === 522 && g.id === 1296) /* M8's open shaft */ || e.n[0] * g.n[0] + e.n[1] * g.n[1] < 0.98) continue; const d = Math.hypot(e.p[0] - g.p[0], e.p[1] - g.p[1]); if (d < 0.03 || d > 2.2) continue;
    const t = [e.n[1], -e.n[0]], along = (g.p[0] - e.p[0]) * t[0] + (g.p[1] - e.p[1]) * t[1]; if (Math.abs(along) < 0.03 || ((e.q[0] - e.p[0]) * t[0] + (e.q[1] - e.p[1]) * t[1]) * along > 0) continue; // side by side, not over each other
    const [a, b] = along > 0 ? [e.p, g.p] : [g.p, e.p]; SLITS.push({ a, b, top: Math.min(high.get(e.id)!, high.get(g.id)!), ids: [e.id, g.id] });
  }
  SLITS.forEach((q, i) => {
    const t = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), u = [(q.b[0] - q.a[0]) / t, (q.b[1] - q.a[1]) / t], back = [u[1] * 0.06, -u[0] * 0.06], a: [number, number] = [q.a[0] - u[0] * 0.15 + back[0], q.a[1] - u[1] * 0.15 + back[1]], b: [number, number] = [q.b[0] + u[0] * 0.15 + back[0], q.b[1] + u[1] * 0.15 + back[1]];
    const [group, first] = Object.entries(AREA_GROUPS).map(([k, v]) => [k, v.find((id) => AREA_BUILDINGS[id].gameId === q.ids[0])] as const).find(([, v]) => v)!, of = AREA_BUILDINGS[first!], id = `g_slit${i}`;
    AREA_BUILDINGS[id] = { id, name: 'joint between two lofts', address: '', gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: q.top, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((f) => [f.a, f.b]), tint: { brick: brickTint(3) },
      build: (k, oy, _lod, T) => { k.f = T.frameFor(a, b, oy).fr; k.resetState(); k.grime = 0.6; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.wall('brick', 0, l, -1.5, q.top);
        for (const e of [0.15, l - 0.15]) { const p: [number, number, number][] = [[e, -1.5, 0], [e, -1.5, 0.06], [e, q.top, 0.06], [e, q.top, 0]]; k.poly('brick', p, [-1, 0, 0]); k.poly('brick', [...p].reverse(), [1, 0, 0]); } } /* (along the wall the eye slips between the two planes) */, proxy: () => { /* hidden behind both walls */ } };
    AREA_GROUPS[group].push(id);
  });
}

/** low ground floors on a street that climbs along them: the storey is taller by the climb, so that the uphill shops can step up with the sidewalk
 *  (facade.ts baySeat) and still take a whole door; the floors over it give the height back */
for (const [id, up] of [['row1772', 0.9], ['row625', 0.6]] as const) { const p = AREA_BUILDINGS[id], n = p.floors.length - 1; p.floors = p.floors.map((f, i) => (i ? { ...f, h: f.h - up / n, head: (f.head ?? f.h - 0.7) - up / n } : { ...f, h: f.h + up })); }

for (const q of STANDS) { const p = foodStand(q); if (!p) continue; const at = Object.keys(AREA_GROUPS).find((g) => AREA_GROUPS[g].includes(q.of.id)); if (!at) continue; AREA_BUILDINGS[p.id] = p; SIDE.set(p.id, facing(q.f.a, q.f.b)); AREA_GROUPS[at].push(p.id); }
/** what the sim's walkers go round here: docs/patches/garment_stands.patch adds them to its list of obstacles */
export const GARMENT_CIRCLES = [...standCircles(STANDS), ...LOT_CIRCLES];
/** narrative's plain shops between the named ones, over goods of their own trade. Runs before the sides are split; bayFloors.ts knows a side by its own id */
{
  const hung = NEIGHBORS.map((): { x: number; z: number; on: string }[] => []), order = (q: string) => [...q].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const fronts = Object.entries(AREA_GROUPS).flatMap(([group, ids]) => ids.map((id) => ({ group, id, p: AREA_BUILDINGS[id] }))).filter(({ p }) => !p.lift && p.floors[0].kind === 'shop'); for (const { p } of fronts) p.ownBoards = true;
  for (const { group, id, p } of fronts.sort((a, b) => order(a.id) - order(b.id))) {
    const boards = new Map<string, FloorSign[]>(), first = sides(p)[0]?.[0]; p.faces.forEach((f, fi) => {
      const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); if (f.kind !== 'street' || L < 5 || p.gameId === BEAUTY.id || p.gameId === GAME_ID) return; /* (a showroom tower of 1969 has no grocers) */ const w = facing(f.a, f.b), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], mx = (f.a[0] + f.b[0]) / 2, e = shopEdges(f, L);
      const beat: Beat = w === 'n' || w === 's' ? 'side' : mx > -400 ? '6' : mx > -760 ? '7' : mx > -1000 ? '8' : '9', on = beat === 'side' ? `side${Math.round(f.a[1] / 39)}` : `${beat}${mx > -570 && mx < -400 ? 'b' : ''}`; // (Broadway has the list of Seventh, once more)
      const at = (AREA_BUILDINGS[id].faces.length === p.faces.length ? sides(p).find(([v]) => v === w)?.[1] ?? [] : []).indexOf(f), kinds = BAY_KINDS[`${first === w ? id : `${id}_${w}`}:${first === w ? p.faces.filter((q) => q.kind !== 'street').length + at : at}`] ?? BAY_KINDS[`${id}:${fi}`];
      for (let i = 0; i + 1 < e.length; i++) {
        const bw = e[i + 1] - e[i], s = (e[i] + e[i + 1]) / 2, x = f.a[0] + t[0] * s, z = f.a[1] + t[1] * s; if (bw < 2.6 || f.freight?.includes(i) || f.named?.some((q) => Math.abs(q - i) < 2) || (f.quiet && e[i + 1] > f.quiet[0] + 0.1 && e[i] < f.quiet[1] - 0.1) || (f.doors ?? []).some((d) => d.kindId === 13 && d.s > e[i] && d.s < e[i + 1])) continue;
        const kind = kinds?.[i] ?? 0, fit = NEIGHBORS.map((q, n) => ({ q, n })).filter(({ q, n }) => q[0] === beat && q[2].includes(kind) && hung[n].every((h) => Math.hypot(h.x - x, h.z - z) > 240 && (beat === 'side' || h.on !== on))).sort((a, b) => hung[a.n].length - hung[b.n].length || ((a.n * 7 + i) % 41) - ((b.n * 7 + i) % 41))[0]; if (!fit) continue;
        hung[fit.n].push({ x, z, on }); f.named = [...(f.named ?? []), i]; sells(f, i, fit.q[1], e); const l = boards.get(w) ?? []; l.push(besideLadder(p, f, { a: f.a, b: f.b, s, y: p.floors[0].h - 0.95, w: bw - 0.4, h: 0.82, text: fit.q[1], look: fit.q[3] })); boards.set(w, l);
      } });
    for (const [w, l] of boards) { const q = signs(`gs_n${id}_${w}`, p, l, []); SIDE.set(q.id, w); AREA_BUILDINGS[q.id] = q; AREA_GROUPS[group].push(q.id); }
  }
  HUNG.push(...hung.map((h, n) => ({ name: NEIGHBORS[n][1], at: h })));
}

/** A building through the block shows a front on two streets: each side is a group of its own, so that the one on the next street takes its far version
 *  while a player walks this one (docs/patches/fronts_facing_away.patch). The first side keeps the roof, the lot walls and the cut of the old shell. */
for (const [group, ids] of Object.entries(AREA_GROUPS)) {
  if (group === 'g_arden_wing') continue; const more: Record<string, string[]> = {}, put = (w: string, id: string) => (more[w] ??= []).push(id); let main = '';
  // only sides with a front on the sidewalk; rear walls over courts stay with the first
  const ground = new Set(ids.map((id) => AREA_BUILDINGS[id]).filter((p) => !p.lift && p.floors[0].kind === 'shop').flatMap((p) => sides(p).map(([w]) => w)));
  const keep = ids.filter((id) => {
    const p = AREA_BUILDINGS[id], own = SIDE.get(id); if (own) { if (main && own !== main && ground.has(own)) { put(own, id); return false; } return true; }
    const s0 = sides(p); if (!s0.length) return true; if (!main) main = s0.find(([w]) => ground.has(w))?.[0] ?? s0[0][0];
    const stay = s0.filter(([w]) => w === main || !ground.has(w)), go = s0.filter(([w]) => w !== main && ground.has(w)); if (!go.length) return true;
    const s: [string, FaceSpec[]][] = [...(stay.length ? [[main, stay.flatMap(([, f]) => f)] as [string, FaceSpec[]]] : []), ...go];
    const first = s.find(([w]) => w === main) ?? s[0], seat = p.seat ?? p.faces.flatMap((f) => [f.a, f.b]), rest = p.faces.filter((f) => f.kind !== 'street');
    for (const [w, faces] of s) if (w !== first[0]) { const q: BuildingSpec = { ...p, id: `${id}_${w}`, faces, lots: [], roof: undefined, cut: undefined, blades: [], seat }; AREA_BUILDINGS[q.id] = q; put(w, q.id); }
    if (s.length > 1) AREA_BUILDINGS[id] = { ...p, faces: [...rest, ...first[1]], seat }; if (first[0] !== main) { put(first[0], id); return false; } return true;
  });
  AREA_GROUPS[group] = keep; for (const [w, l] of Object.entries(more)) AREA_GROUPS[`${group}_${w}`] = l;
}

/** the food row at Ninth and W 40th: its windows and boards, with the front they belong to */
{ const of = Object.values(AREA_BUILDINGS).find((p) => p.gameId === LONG_ROW && p.floors.length > 1 && p.faces.some((f) => Math.abs(f.b[0] - f.a[0]) < 1))!, q = longRow(of, of.faces.find((f) => Math.abs(f.b[0] - f.a[0]) < 1)!); AREA_BUILDINGS[q.id] = q; AREA_GROUPS[Object.keys(AREA_GROUPS).find((n) => AREA_GROUPS[n].includes(of.id))!].push(q.id); }
/** the parking deck on W 35th, both its fronts in one */
{ const ids = Object.keys(AREA_BUILDINGS).filter((id) => AREA_BUILDINGS[id].gameId === DECKS && AREA_BUILDINGS[id].floors.length > 1), all = ids.map((id) => AREA_BUILDINGS[id]), own = Object.keys(AREA_BUILDINGS).filter((id) => AREA_BUILDINGS[id].gameId === DECKS); const q = parkingDeck({ ...all[0], id: `deck${DECKS}`, faces: all.flatMap((p) => p.faces) }), g = Object.keys(AREA_GROUPS).find((n) => AREA_GROUPS[n].includes(ids[0]))!; for (const id of own) { delete AREA_BUILDINGS[id]; for (const n of Object.keys(AREA_GROUPS)) { AREA_GROUPS[n] = AREA_GROUPS[n].filter((v) => v !== id); if (!AREA_GROUPS[n].length) delete AREA_GROUPS[n]; } } AREA_BUILDINGS[q.id] = q; (AREA_GROUPS[g] ??= []).push(q.id); }
/** the open lots, each in the group of the house beside it: a group without a street wall never stands */
for (const l of LOTS) { const q = openLot(l), g = Object.keys(AREA_GROUPS).find((n) => AREA_GROUPS[n].some((id) => AREA_BUILDINGS[id].gameId === l.gameId && AREA_BUILDINGS[id].faces.some((f) => f.kind === 'street')))!; AREA_BUILDINGS[q.id] = q; AREA_GROUPS[g].push(q.id); }
/** the points that end each pier at the setbacks of 320-324 and 306-308 W 37th; their piers run from the foot of every tier to its top */
for (const id of [1298, 3833]) {
  for (const p of Object.values(AREA_BUILDINGS)) if (p.gameId === id && p.floors.length > 1 && p.faces.some((f) => f.kind === 'street' && (f.minLod ?? 0) < 2)) { const shop = p.floors[0].kind === 'shop'; p.piers = { fromFloor: shop ? 1 : 0, toFloor: p.floors.length - 1, mat: 'terracotta_buff', w: 0.74, proj: 0.3 }; p.tint = { ...p.tint, paint: [0.066, 0.06, 0.055], limestone_smooth: [0.86, 0.82, 0.75] }; }
  const tiers = Object.values(AREA_BUILDINGS).filter((p) => p.gameId === id && p.floors.length > 1 && !p.build), first = tiers[0], g = Object.keys(AREA_GROUPS).find((q) => AREA_GROUPS[q].includes(first.id))!;
  const run = tiers.flatMap((p) => p.faces.filter((f) => f.kind === 'street').map((f) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))); return { f, L, m, n, bw: (L - 2 * m) / n, y: (p.lift ?? 0) + p.floors.reduce((a, q) => a + q.h, 0) + p.cornice.h }; })).filter((r) => r.L > 9 && Math.abs(r.f.b[1] - r.f.a[1]) < 1);
  const q: BuildingSpec = { address: '', collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [], blades: [], id: `gp${id}`, name: 'points on the piers', gameId: id, bbox: first.bbox, roofH: 1, seat: first.seat ?? first.faces.flatMap((f) => [f.a, f.b]), tint: first.tint, proxy: () => { /* too small for a shadow */ },
    build: (k, oy, lod, t) => { if (lod === 2) return; for (const r of run) { k.f = t.frameFor(r.f.a, r.f.b, oy).fr; k.resetState(); k.grime = 0.9; for (let i = 0; i <= r.n; i++) { const s = Math.min(r.L - 0.3, Math.max(0.3, r.m + i * r.bw)); k.box('terracotta_buff', s - 0.24, s + 0.24, r.y - 1.5, r.y + 0.25, -0.2, 0.24, []); k.cyl('terracotta_buff', s, 0.02, r.y + 0.25, r.y + 1.15, 0.3, 0.02, 4); if (i % 2 === 0 && i < r.n) k.box('terracotta_buff', s + r.bw - 0.45, s + r.bw + 0.45, r.y - 0.95, r.y - 0.1, 0, 0.3, []); } } } };
  AREA_BUILDINGS[q.id] = q; AREA_GROUPS[g].push(q.id);
}
/** where the silk falls, for the streets chat: the middle of the sill at the wall line, y over the building's own base; (nx, nz) the way the wall faces */
export const SILK_SILL = (() => {
  const put = (id: string, q: BuildingSpec) => { AREA_BUILDINGS[q.id] = q; AREA_GROUPS[Object.keys(AREA_GROUPS).find((g) => AREA_GROUPS[g].includes(id))!].push(q.id); };
  put('row863', parkingLot(863)); const id = `row${SILK.gameId}`, of = AREA_BUILDINGS[id]; of.blades = []; /* nothing in the cloth's way */ const f = of.faces.find((q) => q.kind === 'street' && Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 8)!, { sill, ...q } = silkWindow(of, f); put(id, q);
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L]; return { x: f.a[0] + t[0] * sill.s, z: f.a[1] + t[1] * sill.s, y: sill.y, nx: -t[1], nz: t[0], seat: q.seat! };
})();
for (const [at, q] of [...rebuild(Object.values(AREA_BUILDINGS).filter((p) => p.gameId === GAME_ID)), ...rebuild463(Object.values(AREA_BUILDINGS).filter((p) => p.gameId === 2017))]) { AREA_BUILDINGS[q.id] = q; AREA_GROUPS[Object.keys(AREA_GROUPS).find((g) => AREA_GROUPS[g].includes(at))!].push(q.id); }

/** engine 9.4.6 stands this tower at 93 m: the cut of its old shell reaches as high */
{ const c = Object.values(AREA_BUILDINGS).find((p) => p.gameId === 4586 && p.cut); if (c) c.cut = { ...c.cut!, h: 93.5 }; }
