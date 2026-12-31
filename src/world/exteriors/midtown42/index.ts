/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue above 35th: this area's fronts, merged into the shared lists by ../areas.ts */
import { buildHeroBuilding, type BuildingSpec } from '../facade';
import { rowSpec, type RowPrev } from '../rowKit';
import { DEUCE, DEUCE_GROUPS } from './deuce';
import type { RowFront } from '../rowFronts';
import { NORTH_ROWS } from './rows';
import { NORTH_ROWS_2 } from './rows2';
import { NORTH_ROWS_3 } from './rows3';
import { NORTH_ROWS_4 } from './rows4';
import { booth, SQUARE_IDS, squareSigns } from './square';
import { GIANTS } from './giants';
import { BRYANT, BRYANT_GROUPS } from './bryant';
import { LOFT, LOFT_GROUPS, LOFT_IDS, THEIRS } from './lofts';
import { MODERN, MODERN_GROUPS } from './modern';
import { BILTMORE, BILTMORE_GROUPS } from './biltmore';
import { CORNER, CORNER_GROUPS } from './corner';
import { EIGHTH, EIGHTH_GROUPS } from './eighth';
import { CLOTHIER } from './clothier';
import { PLAYHOUSES, PLAYHOUSE_GROUPS } from './playhouses';
import { SEVENTH, SEVENTH_GROUPS } from './seventh';
import { EIGHTH_EAST, EIGHTH_EAST_GROUPS } from './eighthEast';
import { FILLED, FILLED_GROUPS } from './filledIn';
import { EIGHTH_TERMINAL, EIGHTH_TERMINAL_GROUPS } from './eighthTerminal';
import { EAST, EAST_GROUPS } from './east';
import { BLUE_TOWER, BLUE_TOWER_GROUPS } from './blueTower';
import { EIGHTH_NORTH, EIGHTH_NORTH_GROUPS } from './eighthNorth';
import { BROADWAY_SOUTH, BROADWAY_SOUTH_GROUPS } from './broadwaySouth';
import { PARK_IDS, PARK_SIDE, PARK_SIDE_GROUPS } from './parkSide';
import { SIXTH_WEST, SIXTH_WEST_GROUPS } from './sixthWest';
import { TENEMENTS42, TENEMENTS42_GROUPS } from './tenements42';
import { NINTH_WEST, NINTH_WEST_GROUPS } from './ninthWest';
import { HOTEL, HOTEL_GROUP, HOTEL_LOW } from './hotel';
import { FIFTH, FIFTH_GROUPS } from './fifth';
import { LIBRARY, LIBRARY_GROUPS } from './library';
import { PARK, PARK_GROUPS } from './park';
import { TERMINAL, TERMINAL_GROUPS } from './terminal';
import { TOWERS, TOWER_GROUPS } from './towers';
import { VANDERBILT_BLOCK, VANDERBILT_GROUPS } from './vanderbilt';
import { rowSigns } from './rowSigns';
import { standIn } from './shadows';
import { collectLights, setHouse, type SignLight } from './theater';
import { NAMED } from './named';

// (794, 813, 1971, 3962 and 3963 are houses of deuce.ts; 3239 keeps its W 41st St back beside the New Rotterdam's front)
/** side walls that run on in one line over the same roof, as one wall (the footprint has a point wherever a neighbour's corner touches it) */
const joined = (lots: number[][]): number[][] => lots.reduce<number[][]>((o, w) => { const p = o[o.length - 1]; if (p && Math.abs(p[4] - w[4]) < 1 && Math.hypot(p[2] - w[0], p[3] - w[1]) < 0.05) { const u = [p[2] - p[0], p[3] - p[1]], v = [w[2] - w[0], w[3] - w[1]], c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])); if (c > 0.9995) { o[o.length - 1] = [p[0], p[1], w[2], w[3], p[4]]; return o; } } o.push(w); return o; }, []);
/** the round north end of the wedge between Broadway and the side street (3910), in four flats with a window each */
const NOSE: [number, number][] = [[-550.19, -1625.12], [-554.07, -1623.63], [-556.6, -1620.91], [-557.76, -1617.38], [-557.79, -1615.89]];
let prev: RowPrev | undefined;
const ROWS = [...NORTH_ROWS, ...NORTH_ROWS_2, ...NORTH_ROWS_3, ...NORTH_ROWS_4].filter((f) => ![278, 279, 280, 281].includes(f.id) && f.id !== 794 && ![3494, 3495, 3496, 3497].includes(f.id) && f.id !== 3845 && f.id !== 3846 && f.id !== 1440 && f.id !== 416 && f.id !== 84 && f.id !== 2876 && f.id !== 4907 && f.id !== 3962 && f.id !== 3963 && f.id !== 813 && f.id !== 1971 && f.id !== 1310 && f.id !== 2980 && f.id !== 2259 && f.id !== 3471 && !PARK_IDS.has(f.id) && !LOFT_IDS.has(f.id) && !THEIRS.has(f.id)).map((f) => (f.id === 3239 ? { ...f, faces: f.faces.slice(1), lots: f.lots.filter((w) => w[1] > -1503) } : f)).map((f) => (f.id === 3910 ? { ...f, faces: [...NOSE.slice(0, -1).map((p, i): RowFront['faces'][number] => [...p, ...NOSE[i + 1], i === 2 ? [[2, 0.95, 12]] : []]), ...f.faces], lots: f.lots.slice(-1), fills: [] } : f)).map((f) => ({ ...f, lots: joined(f.lots) })).map((f) => { const r = rowSpec(f, prev); prev = r; return r.spec; });
const SIGNS = new Map(ROWS.map((s) => [s.id, rowSigns(s)]).filter((q): q is [string, BuildingSpec] => !!q[1]));
const WHITE_SIGNS = rowSigns(TOWERS.white_base)!;
const HOUSES: Record<string, BuildingSpec> = { ...DEUCE, ...TOWERS, [WHITE_SIGNS.id]: WHITE_SIGNS, grand_central: TERMINAL, public_library: LIBRARY, ...PARK, ...FIFTH, ...BRYANT, ...EAST, ...LOFT, ...EIGHTH_NORTH, ...NINTH_WEST, ...BROADWAY_SOUTH, ...PARK_SIDE, ...SIXTH_WEST, ...TENEMENTS42, ...BLUE_TOWER, ...HOTEL, ...MODERN, ...CORNER, ...VANDERBILT_BLOCK, ...BILTMORE, ...EIGHTH, ...SEVENTH, ...PLAYHOUSES, ...EIGHTH_EAST, ...EIGHTH_TERMINAL, ...FILLED, row1440: CLOTHIER, ...GIANTS, ...Object.fromEntries([...ROWS, ...SIGNS.values()].map((s) => [s.id, s])) };
/** Times Square's signs hang on the houses above and join their groups */
const SQUARE = squareSigns((g) => HOUSES[g === 'chemical' ? 'chemical_north' : g]); delete SQUARE.dicey_roof; // (the hotel's own small sign stands in hotel.ts)
export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...HOUSES, ...SQUARE, ticket_booth: booth };
for (const s of [...Object.values(DEUCE), ...Object.values(TOWERS), ...Object.values(PARK), ...Object.values(FIFTH)]) if (s.build && !s.proxy && s.faces.length) { s.proxy = standIn(s); if (s.id === 'pan_amity') s.keepFar = true; } // (signs alone cast next to nothing)
for (const s of Object.values(AREA_BUILDINGS)) if (s.build && NAMED[s.gameId!]) { const own = s.build; s.build = (k, oy, lod, t) => { setHouse(s.gameId!); try { own(k, oy, lod, t); } finally { setHouse(0); } }; }
export const AREA_GROUPS: Record<string, string[]> = { ...DEUCE_GROUPS, ...TOWER_GROUPS, ...TERMINAL_GROUPS, ...LIBRARY_GROUPS, ...PARK_GROUPS, ...FIFTH_GROUPS, ...BRYANT_GROUPS, ...EAST_GROUPS, ...LOFT_GROUPS, ...EIGHTH_NORTH_GROUPS, ...NINTH_WEST_GROUPS, ...BROADWAY_SOUTH_GROUPS, ...PARK_SIDE_GROUPS, ...SIXTH_WEST_GROUPS, ...TENEMENTS42_GROUPS, ...BLUE_TOWER_GROUPS, loft2980: HOTEL_GROUP, [HOTEL_LOW[0]]: HOTEL_LOW, ...MODERN_GROUPS, ...CORNER_GROUPS, ...VANDERBILT_GROUPS, ...BILTMORE_GROUPS, ...EIGHTH_GROUPS, ...SEVENTH_GROUPS, ...PLAYHOUSE_GROUPS, ...EIGHTH_EAST_GROUPS, ...EIGHTH_TERMINAL_GROUPS, ...FILLED_GROUPS, row1440: ['row1440'], ticket_booth: ['ticket_booth'], ...Object.fromEntries(ROWS.map((s) => [s.id, [s.id, ...(SIGNS.has(s.id) ? [SIGNS.get(s.id)!.id] : [])]])) };
AREA_GROUPS.white_base = [...AREA_GROUPS.white_base, WHITE_SIGNS.id];
AREA_GROUPS.ballyhoo = [...AREA_GROUPS.ballyhoo, 'broadway1485']; // (a lot the map has empty calls no front up by itself)
for (const [g, id] of SQUARE_IDS) if (SQUARE[id]) AREA_GROUPS[g] = [...AREA_GROUPS[g], id];
/** every lit sign on 42nd Street for the light bake: marquees, blades, shop boxes; `oy`: the house's ground height, as the loader seats it */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => [...Object.values(DEUCE), WHITE_SIGNS, ...SIGNS.values(), ...Object.values(GIANTS), ...Object.values(SQUARE), booth, TOWERS.chemical_tower, TOWERS.chemical_north, TERMINAL, PARK.commodore_signs, ...Object.values(EIGHTH), ...Object.values(SEVENTH), ...Object.values(EIGHTH_EAST), ...Object.values(EIGHTH_TERMINAL), ...Object.values(FILLED), HOTEL.dicey_slab, ...Object.values(EIGHTH_NORTH), ...Object.values(NINTH_WEST), ...Object.values(BROADWAY_SOUTH), ...Object.values(PARK_SIDE), ...Object.values(SIXTH_WEST), ...Object.values(TENEMENTS42), CLOTHIER].flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
