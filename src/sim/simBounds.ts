/**
 * Where the street sim runs: the playable area (src/shared/bounds.ts, engine's) and strips beyond it that the player
 * looks into but can't enter. Times Square north of 43rd St is one: seen from 42nd St it must not be empty.
 * Mission cars, the player's cab and the police don't route through a strip (offLimits).
 */
import { edgeDistance } from '../shared/bounds';

/** To mid-block between 45th and 46th: north of z -1866 the city data has no ground.
 *  Overlaps the core to the south, so that the distance to the edge has no seam at 43rd St. Mid-block to mid-block. */
const TIMES_SQ = { minX: -760, maxX: -430, minZ: -1845, maxZ: -1540 } as const;

/** Signed distance to the edge of what the sim fills: positive inside. */
export function simEdge(x: number, z: number): number {
  const d = edgeDistance(x, z), T = TIMES_SQ;
  if (z > T.maxZ || x < T.minX - 60 || x > T.maxX + 60) return d;
  return Math.max(d, Math.min(x - T.minX, T.maxX - x, z - T.minZ, T.maxZ - z));
}
/** In a strip only: filled with people and cars, but the player can't get there. */
export function offLimits(x: number, z: number): boolean { return (z < -1660 || x > 200 || x < -1280 || z > 80) && edgeDistance(x, z) < -2; }
