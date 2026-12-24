/** The Garment District, W 35th to W 40th between Sixth and Ninth: this area's fronts for ../areas.ts. The tall lofts are ../setback.ts over
 *  setbacks.ts (measured steps), the rest the row kit over fronts.ts; one hero group a building or a short run of street. */
import type { BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { shopEdges } from '../facade';
import { brickTint, setbackSpecs, type SetbackStyle } from '../setback';
import { GARMENT_FRONTS } from './fronts';
import { GARMENT_SETBACKS } from './setbacks';
import { GARMENT_ROWS } from './rows';
import { signs, type FloorSign, type TradeWall } from './signs';

/** what a building's own pictures or records say; everything else is seeded */
const STYLE: Record<number, SetbackStyle> = {
  // the Garment Center Capitol, 1921: one design on both sides of W 37th, plain buff brick on a tall stone base
  1896: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 }, 1190: { wall: 'terracotta_buff', manner: 2, baseFloors: 4, bay: 4.0 },
  2634: { wall: 'brick', manner: 0, baseFloors: 4, brick: 4 }, 2840: { wall: 'brick', manner: 0, brick: 2 },
  // neighbors on the avenue, set apart by brick and window rhythm
  2185: { wall: 'brick', manner: 1, brick: 0, bay: 4.4 }, 2764: { wall: 'brick', manner: 0, brick: 3, bay: 3.6 }, 276: { wall: 'brick', manner: 3, brick: 1 }, 2359: { wall: 'terracotta_buff', manner: 4, bay: 2.6 }, 931: { wall: 'brick', manner: 2, brick: 4, bay: 3.4 }, 2017: { wall: 'terracotta_buff', manner: 1, bay: 4.8 },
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
const TENANTS: Record<number, string[]> = {
  1896: ['ABELMAR DRESS CO.', 'LUSTGARDEN COATS', 'FISCHBAUM MODES', 'THREE COUSINS SUITS'], 1486: ['MISS PRUDENCE JUNIORS', "MODEL'S OWN SAMPLES", 'CAROUSELLA CASUALS'], 2764: ['REGALETTE GOWNS', 'HAPPILY EVER BRIDAL'], 309: ['WEXELBLUM & WEXELBLUM'],
  1190: ['GOTTESBLUM BLOUSE', 'PLOTNITSKY SUITS', 'TRI-STATE BUYING OFFICE'], 2185: ['PARIS BY TUESDAY', 'ROSALBA KNITWEAR', 'SWEET SPITE DRESSES'], 5012: ['POLYESTER PAVILION', 'MACKINLOW RAINWEAR'],
  2377: ['VALENCIANO LACE'], 2693: ['TRACEWELL PATTERNS'],
};
/** walls over the low roofs, seen down the avenue: [building, lot wall that starts near here, from what height, sign] */
const WALLS: { id: number; near: [number, number]; y: number; w: number; h: number; at: number; lines: string[]; ground: [number, number, number]; ink: [number, number, number]; faded?: boolean }[] = [
  { id: 2185, near: [-531, -1189], y: 33, w: 25, h: 16, at: 0.8, lines: ['GRAND ILLUSION', 'GIRDLES · FOUNDATIONS', 'ENGINEERS ON STAFF'], ground: [0.42, 0.38, 0.29], ink: [0.05, 0.05, 0.075], faded: true },
  { id: 2112, near: [-622, -1040], y: 31, w: 13.5, h: 13, at: 0.5, lines: ['LUSTGARDEN', 'COATS', 'MADE IN JULY. THINK ABOUT IT'], ground: [0.05, 0.06, 0.12], ink: [0.55, 0.51, 0.41], faded: true },
  { id: 2840, near: [-623, -1347], y: 37, w: 19, h: 14, at: 0.36, lines: ['DUCHESS OF CANARSIE', 'ROBES · HOUSECOATS'], ground: [0.16, 0.04, 0.035], ink: [0.56, 0.52, 0.42], faded: true },
];
/** freight entrances for sim's racks and trucks, level with the sidewalk; tools/exteriors/garment_bays.ts writes content/exteriors/loading_bays.json from this list */
export interface LoadingBay { id: string; gameId: number; x: number; z: number; yaw: number; width: number; floor: number; building: string; quiet?: string }
export const LOADING_BAYS: LoadingBay[] = [];
/** crosstown lofts that get none: story fronts whose doors are still being settled, and houses too narrow */
const NO_FREIGHT = new Set([2842, 2029, 507, 2652]);
function freight(id: number, parts: BuildingSpec[], address: string) {
  if (NO_FREIGHT.has(id)) return;
  for (const p of parts) if (!p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L]; if (Math.abs(t[0]) < 0.9 || L < 14 || LOADING_BAYS.some((q) => q.gameId === id && L < 40)) continue; // on the side street, never the avenue
    const e = shopEdges(f, L), free = e.slice(0, -1).map((_, i) => i).filter((i) => e[i + 1] - e[i] > 2.9 && !(f.doors ?? []).some((d) => d.s > e[i] - 0.4 && d.s < e[i + 1] + 0.4) && i > 0 && i < e.length - 2 || (i === 0 && f === p.faces[p.faces.length - 1] && !(f.doors ?? []).some((d) => d.s < e[1] + 0.4)));
    // away from the avenue's corner; a long front has two side by side where it can
    const nearAv = (i: number) => { const x = f.a[0] + t[0] * (e[i] + e[i + 1]) / 2; return Math.min(Math.abs(x + 607), Math.abs(x + 881)); }, pick = free.sort((i, j) => nearAv(j) - nearAv(i)).slice(0, L > 40 ? 2 : 1); if (!pick.length) continue;
    f.freight = pick; for (const i of pick) { const s = (e[i] + e[i + 1]) / 2, nx = -t[1], nz = t[0]; LOADING_BAYS.push({ id: `bay_${id}_${LOADING_BAYS.filter((q) => q.gameId === id).length + 1}`, gameId: id, x: +(f.a[0] + t[0] * s).toFixed(2), z: +(f.a[1] + t[1] * s).toFixed(2), yaw: +Math.atan2(-nx, -nz).toFixed(4), width: +(e[i + 1] - e[i] - 0.55).toFixed(2), floor: 0, building: address }); }
  }
}
function trade(id: number, parts: BuildingSpec[]): BuildingSpec | null {
  const boards: FloorSign[] = [], walls: TradeWall[] = [], names = TENANTS[id] ?? [], ground = parts.find((p) => p.faces.some((f) => (f.minLod ?? 0) < 2) && !p.lift);
  if (ground && names.length) {
    const av = ground.faces.filter((f) => Math.abs(f.b[0] - f.a[0]) < 2 && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 11), side = ground.faces.filter((f) => !av.includes(f) && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > (av.length ? 20 : 12)), at = [...av, ...av, ...side];
    const onTan = ground.floors.some((f) => f.mat === 'terracotta_buff');
    names.forEach((text, i) => {
      const f = at[i % at.length], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), k = Math.min(ground.floors.length - 2, 1 + ((i * 2 + (id % 2)) % 7)), y = ground.floors.slice(0, k + 1).reduce((n, q) => n + q.h, 0), under = ground.floors[k], room = under.h - (under.head ?? under.h - 0.7) + (ground.floors[k + 1].sill ?? 0.75);
      // on the wall between one storey's window heads and the next one's sills, whole bays wide
      const h = Math.min(0.95, room - 0.3), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))), bw = (L - 2 * m) / n, take = Math.min(n, Math.max(2, Math.round((text.length * 0.55) / bw))), first = Math.min(n - take, Math.floor(((i * 0.37 + (id % 5) * 0.13) % 1) * (n - take + 1)));
      boards.push({ a: f.a, b: f.b, s: m + (first + take / 2) * bw, y: y - (under.h - (under.head ?? under.h - 0.7)) + (room - h) / 2, w: take * bw - 0.5, h, text, look: onTan ? [0, 1, 2, 4][(id + i * 3) % 4] : id + i * 5 }); // (a cream board is lost on tan brick)
    });
  }
  for (const g of WALLS.filter((q) => q.id === id)) for (const p of parts) for (const w of p.lots ?? []) if (Math.hypot(w.a[0] - g.near[0], w.a[1] - g.near[1]) < 2.5 && p.roofH > g.y + g.h) { w.plain = true; const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); walls.push({ ...g, a: w.a, b: w.b, s: Math.max(g.w / 2 + 0.6, Math.min(L - g.w / 2 - 0.6, L * g.at)) }); }
  return boards.length + walls.length ? signs(`gs${id}`, ground ?? parts[0], boards, walls) : null;
}
/** built so far (streets in ./rows.ts); the rest stays engine's shell until its board is judged */
const READY = /^g_(sev|w37._78)/;
export const AREA_BUILDINGS: Record<string, BuildingSpec> = {}, AREA_GROUPS: Record<string, string[]> = {};
for (const [run, ids] of Object.entries(GARMENT_ROWS)) {
  if (!READY.test(run)) continue; let prev: RowPrev | undefined, last: { manner: number; brick: number } | undefined; const row: string[] = [];
  for (const id of ids) {
    const f = GARMENT_FRONTS.find((q) => q.id === id), s = GARMENT_SETBACKS.find((q) => q.id === id);
    if (s) { const r = setbackSpecs(s, f, STYLE[id], last); last = r; freight(id, r.specs, f?.address ?? ''); const g = trade(id, r.specs); if (g) r.specs.push(g); for (const p of r.specs) AREA_BUILDINGS[p.id] = p; AREA_GROUPS[`g_sb${id}`] = r.specs.map((p) => p.id); }
    else if (f?.faces.length) { const r = rowSpec(f, prev); prev = r; dress(r.spec, row.length); AREA_BUILDINGS[r.spec.id] = r.spec; row.push(r.spec.id); freight(id, [r.spec], f.address); const g = trade(id, [r.spec]); if (g) { AREA_BUILDINGS[g.id] = g; row.push(g.id); } }
  }
  if (row.length) AREA_GROUPS[run] = row;
}
