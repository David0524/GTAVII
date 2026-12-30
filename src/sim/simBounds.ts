/**
 * Where the street sim runs: the playable area (src/shared/bounds.ts, engine's) and strips beyond it that the player
 * looks into but can't enter. Times Square north of 43rd St is one: seen from 42nd St it must not be empty.
 * Mission cars, the player's cab and the police don't route through a strip (offLimits).
 */
import { edgeDistance } from '../shared/bounds';

/** To mid-block between 45th and 46th on the side streets' account; the two avenues go on north (NORTH_SQ).
 *  Overlaps the core to the south, so that the distance to the edge has no seam at 43rd St. Mid-block to mid-block. */
const TIMES_SQ = { minX: -760, maxX: -430, minZ: -1845, maxZ: -1540 } as const;
/** The square itself on past W 47th, on streets' ground there (src/world/streets/northGround.ts, 10 m inside its edges): Seventh and Broadway come and go at the top, W 46th and W 47th at the sides. */
const NORTH_SQ = { minX: -705, maxX: -555, minZ: -1990, maxZ: -1790 } as const;

/** Signed distance to the edge of what the sim fills: positive inside. */
export function simEdge(x: number, z: number): number {
  const d = edgeDistance(x, z), T = TIMES_SQ, N = NORTH_SQ;
  if (z > T.maxZ || x < T.minX - 60 || x > T.maxX + 60) return d;
  return Math.max(d, Math.min(x - T.minX, T.maxX - x, z - T.minZ, T.maxZ - z), Math.min(x - N.minX, N.maxX - x, z - N.minZ, N.maxZ - z));
}
/** In a strip only: filled with people and cars, but the player can't get there. */
export function offLimits(x: number, z: number): boolean { return (z < -1660 || x > 200 || x < -1280 || z > 80) && edgeDistance(x, z) < -2; }
