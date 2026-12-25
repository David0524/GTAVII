/** The Library's terrace in numbers: what library.ts draws and what the engine makes solid. Imports nothing of the drawing kit, so main.ts can take it. */
import { heightAt } from '../../../shared/terrain';
/** the terrace along Fifth Avenue: a retaining wall with a balustrade, a broad flight of steps in the middle, lions beside it, urns, two flagpoles.
 *  Frame: s from the south end, d = 0 at the wall's face (x = TX) */
/** The terrace is drawn only once engine's collision has it (docs/exteriors/library_terrace.json, made by tools/exteriors/north_terrace.ts): people
 *  walking through stone are worse than a flat front. Whoever adds the collision sets this true; nothing else changes. */
export const TERRACE_SOLID: boolean = true;
export const RISE = 1.35, TX = -52, RUN = 0.4, STEP = 0.15, RISERS = 11 /* nine from the middle of the sidewalk; Fifth Avenue falls to the north, and the last two come out of it there */, STEP_HALF = 17;
/** the one point the Library is seated on (its spec's `seat`) */
export const LIBRARY_SEAT: [number, number] = [-62.5, -1466];
/** what a body can't pass or can stand on, in world x, z and heights over the building's base (its own drawn numbers) */
export function terraceSolids(): { name: string; x: [number, number]; z: [number, number]; y: [number, number]; walk?: boolean }[] {
  const Z = (s: number) => -1410.9 - s, c = 55.3, a = c - STEP_HALF, b = c + STEP_HALF, L = 113.3, o: ReturnType<typeof terraceSolids> = [], put = (name: string, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, walk = false) => { o.push({ name, x: [TX + d0, TX + d1], z: [Z(s1), Z(s0)], y: [y0, y1], ...(walk ? { walk } : {}) }); };
  put('terrace', 0, L, -17.2, 0, -0.8, RISE, true); for (let i = 1; i < RISERS; i++) put(`step ${i}`, a, b, (i - 1) * RUN, i * RUN, -0.8, RISE - i * STEP, true);
  put('balustrade south', 0, a, -0.42, 0.1, -0.8, RISE + 1.06); put('balustrade north', b, L, -0.42, 0.1, -0.8, RISE + 1.06);
  for (const e of [-1, 1]) { const n = e < 0 ? 'south' : 'north', l = c + e * (STEP_HALF + 1.4), p = c + e * 30; put(`lion plinth ${n}`, l - 1.51, l + 1.51, -2.01, 3.81, -0.8, 2.5); put(`lion ${n}`, l - 0.95, l + 0.95, -1.9, 3.3, 2.5, 5.4); put(`flagpole foot ${n}`, p - 1.1, p + 1.1, -4.3, -2.1, RISE, RISE + 0.9); put(`flagpole ${n}`, p - 0.6, p + 0.6, -3.8, -2.6, RISE + 0.9, RISE + 3.4);
    for (const [m, s] of [['inner', c + e * 23.5], ['end', e < 0 ? 1.6 : L - 1.6]] as [string, number][]) put(`urn ${m} ${n}`, s - 0.75, s + 0.75, -2.05, -0.55, RISE, RISE + 2.75); const f = c + e * 17.4; put(`fountain ${n}`, f - 2.1, f + 2.1, -17.2, -15.9, RISE, RISE + 5.1); put(`basin ${n}`, f - 1.6, f + 1.6, -15.9, -13.8, RISE, RISE + 1.05); }
  return o;
}
/** The empty corner of Broadway and 42nd Street (corner.ts): its three buildings are drawn, and solid, once this is true */
export const CORNER_SOLID: boolean = true;
export const CORNER_ID = { office: 940051, low: 940052, back: 940053 };
export const OFFICE_RING: [number, number][] = [[-512, -1564.7], [-535, -1564.7], [-538.3, -1565.5], [-541.2, -1567], [-543.6, -1569.2], [-545, -1571.8], [-550.2, -1588.7], [-550.2, -1594], [-512, -1594]];
/** the lot's street line as one closed wall: 42nd Street, the round corner, Broadway, the gap to the wedge building, 43rd Street */
export const CORNER_WALLS: [number, number][][] = [[[-489.4, -1566.8], [-511.7, -1567], [-512, -1564.7], [-535, -1564.7], [-538.3, -1565.5], [-541.2, -1567], [-543.6, -1569.2], [-545, -1571.8], [-550.2, -1588.7], [-550.2, -1625.2], [-489.4, -1625.6]]];
/** the northwest corner of 42nd Street and Vanderbilt Avenue (vanderbilt.ts): open ground in the map, a building of 18 storeys until long after 1974 */
export const VANDERBILT_WALLS: [number, number][][] = [[[209.8, -1626], [210.5, -1565.5], [189.2, -1565.3], [189.6, -1626], [209.8, -1626]]];
/** the bank at 42nd Street and Eighth Avenue (deuce.ts) stands up to 4 m in front of the map's outline */
/** and what the map leaves open on the north side: the corner of Eighth, and the gap beside the Velvet Moon */
export const DEUCE_WALLS: [number, number][][] = [[[-745.95, -1564.5], [-760.7, -1564.5]], [[-843.9, -1564.5], [-867.5, -1564.5], [-867.5, -1594.4]]];
export const BANK_WALLS: [number, number][][] = [[[-865.4, -1477.3], [-865.4, -1533.1], [-835.1, -1533.1]]];
type StaticBox = { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch: number };
/** a wall 0.6 m thick behind each line, 12 m high: nobody gets into the lot, and a camera or a car stops at the front */
export function cornerBoxes(on = CORNER_SOLID): StaticBox[] {
  return on ? [...CORNER_WALLS, ...VANDERBILT_WALLS, ...BANK_WALLS, ...DEUCE_WALLS].flatMap((r) => r.slice(1).map((q, i) => { const p = r[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-t[1], t[0]] /* (into the lot: it stood on the sidewalk until 24 December) */, x = (p[0] + q[0]) / 2 + n[0] * 0.3, z = (p[1] + q[1]) / 2 + n[1] * 0.3; return { x, y: heightAt(x, z) + 5, z, hx: L / 2, hy: 7, hz: 0.3, yaw: Math.atan2(-t[1], t[0]), pitch: 0 }; })) : [];
}
/** Everything this area makes solid that the map doesn't have, as boxes for Physics.addStatic (engine): the terrace and the corner's walls, none while
 *  their switches are off, so the call may stand in main.ts already. Call it after loadTerrain. */
export const terraceBoxes = (terrace = TERRACE_SOLID, corner = CORNER_SOLID): StaticBox[] => [...stoneBoxes(terrace), ...cornerBoxes(corner)];
function stoneBoxes(on: boolean): StaticBox[] {
  const base = heightAt(...LIBRARY_SEAT) + 0.15; // the kerb, as the loader seats the building
  return on ? terraceSolids().map(({ x, y, z }) => { const X = [Math.min(...x), Math.max(...x)], Z = [Math.min(...z), Math.max(...z)]; return { x: (X[0] + X[1]) / 2, y: base + (y[0] + y[1]) / 2, z: (Z[0] + Z[1]) / 2, hx: (X[1] - X[0]) / 2, hy: (y[1] - y[0]) / 2, hz: (Z[1] - Z[0]) / 2, yaw: 0, pitch: 0 }; }) : [];
}
