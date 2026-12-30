/**
 * Times Square past the map's modeled ground (REGION_CORE.minZ): real roadway, sidewalks and islands from W 46th to beyond W 47th, laid by tools/streets/northGround.ts into
 * the chunks that reach there, so that surface, curbs, dirt, covers, lamps and litter come from the same places as everywhere else. The made-up floor (Fringe.ts) keeps out.
 * House lines from exteriors 8 (exteriors/timessq/houses.ts); curbs and islands after the photographs in docs/research/buildings/TIMES_SQUARE_SIGNS_1972_1976.md, section 4.
 */
type P2 = [number, number];
/** x0, x1, z0, z1 */
export const NORTH = [-715, -545, -2000, -1874] as const;
export const inNorth = (x: number, z: number, m = 0) => x > NORTH[0] - m && x < NORTH[1] + m && z > NORTH[2] - m && z <= NORTH[3];
/** Broadway's middle there, as the street list has it */
export const broadwayNorth = (z: number) => (z > -1954 ? -636 + ((z + 1882) / 64) * 17 : -659 + ((z + 1954) / 78) * 13);
/** curbs of the two avenues: Broadway 15 m, Seventh 20 m wide */
const west = (z: number) => broadwayNorth(z) - 7.5, isle = (z: number) => broadwayNorth(z) + 7.5, SEVENTH: P2 = [-619, -599];
/** Duffy Square: pale, its south end a wide shallow curve a few meters north of W 46th; to W 47th, corners round */
export const DUFFY: P2[] = (() => {
  const E = SEVENTH[0] + 0.8, S = -1884.5, N = -1948.6, w = isle(S - 5), mid = (E + w) / 2, half = (E - w) / 2, nose = Array.from({ length: 13 }, (_, i): P2 => { const a = (Math.PI * i) / 12; return [mid + Math.cos(a) * half, S - 4.2 + Math.sin(a) * 4.2]; });
  return [[E, N + 1.5], ...nose, [isle(N + 1.5), N + 1.5], [isle(N) + 1.5, N], [E - 1.5, N]];
})();
/** the wedge of open asphalt before Duffy Square belongs to neither avenue's strip (roadFields.ts) */
export const NORTH_FIELDS: { w: number; p: number[]; x?: 1 }[] = [{ w: 13, p: [-624.6, -1866, -625.4, -1889], x: 1 }];
/** the next island, from W 47th on, under exteriors 8's houses */
export const ISLE47: P2[] = [[SEVENTH[0], -2000], [SEVENTH[0], -1961.5], [SEVENTH[0] - 2.2, -1959.4], [isle(-1961) + 2.2, -1959.4], [isle(-1962), -1961.6], [isle(-2000), -2000]];
const R = 3.66, arc = (cx: number, cz: number, a0: number): P2[] => Array.from({ length: 6 }, (_, i): P2 => { const a = a0 + (Math.PI / 2) * (i / 5); return [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; });
const W46 = -1874 - 5.2, S47 = -1954 + 5.2, N47 = -1954 - 5.2, [X0, X1, Z0] = NORTH;
/** the four blocks round the square, corners on the usual twelve feet */
export const BLOCKS: P2[][] = [
  [[X1, W46], [X1, S47], ...arc(SEVENTH[1] + R, S47 + R, Math.PI).reverse(), ...arc(SEVENTH[1] + R, W46 - R, Math.PI / 2).reverse()],
  [[X1, N47], ...arc(SEVENTH[1] + R, N47 - R, Math.PI / 2), [SEVENTH[1], Z0], [X1, Z0]],
  [[X0, W46], ...arc(west(W46 - 3) - R, W46 - R, 0).reverse(), ...arc(west(S47 + 3) - R, S47 + R, -Math.PI / 2).reverse(), [X0, S47]],
  [[X0, N47], ...arc(west(N47 - 3) - R, N47 - R, 0).reverse(), [west(Z0), Z0], [X0, Z0]],
];
