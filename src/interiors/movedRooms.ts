/**
 * Rooms that moved to another building after saves existed (23 Dec 2026: Penn Station from building 1137 to 4188, Carmen's
 * flat from 2445 to 1137; the Feld loft rebuilt; 24 Dec: the Feld loft and the beauty shop moved). A save stores the exact spot, so one made in the old room would load inside a sealed building
 * or under the ground. The save migration calls relocateSaved() on every character; it must run ONCE, on saves older than
 * the move: the old spots belong to other rooms now. No imports: the save schema can use it anywhere.
 */
export interface SavedSpot { x: number; y: number; z: number; heading: number }
/** world boxes the player's feet could be in: x0, x1, z0, z1, y0, y1 */
type Box = [number, number, number, number, number, number];
const MOVED: { id: string; was: Box[]; now: SavedSpot }[] = [
  { id: 'interior.penn_station_concourse', now: { x: -865.55, y: -2.7, z: -726.78, heading: -1.458 }, was: [
    [-907.7, -883.0, -229.8, -226.8, -10.6, -1.8],     // the 8th Ave vestibule and stair
    [-926, -850, -227.2, -204.5, -16.2, -7.0],         // IND mezzanine and platform
    [-926, -881, -290.8, -229.6, -10.6, -7.0],         // the connector and the concourse
    [-923, -912.5, -471.4, -290.6, -10.6, -6.5],       // the 7th Ave passage
    [-923.8, -909.5, -476.6, -471.2, -7.8, -2.6],      // its stair, below the sidewalk
  ] },
  { id: 'interior.carmen_apartment', now: { x: -916.11, y: -4.75, z: -255.7, heading: Math.PI }, was: [
    [-1297.4, -1282.4, -256.2, -239.8, -7.8, 47],      // lobby, fire stair, hall and flat; the roof is still there
  ] },
  // from No. 252 to No. 240 W 37th St
  { id: 'interior.feld_loft', now: { x: -760.58, y: -1.26, z: -1143.4, heading: Math.PI }, was: [[-811, -800.6, -1140.9, -1122.6, -2.4, 61.5]] },
  // from the south side of W 37th St to No. 221, north side
  { id: 'interior.beauty_shop', now: { x: -708.9, y: -0.42, z: -1156.8, heading: 0 }, was: [[-845.2, -839.6, -1140.8, -1124.5, -2.6, 3]] },
  // moved to a building deep enough for its stair
  { id: 'interior.corner_pocket', now: { x: -1027.16, y: -1.2, z: -1371.92, heading: Math.PI }, was: [[-1034.1, -1026.8, -1519.9, -1503.8, -1.5, 7]] },
  // the station entrance now stands behind its doorway; the old stair was 3 m to one side
  { id: 'interior.herald_sq_station', now: { x: -291.47, y: 2.6, z: -920.76, heading: 0.003 }, was: [[-289.8, -286.4, -932.6, -923.4, -1.95, 5.5]] },
  // its old door opened into the building next to it: from building 5323 to W 33rd St, north side
  { id: 'interior.taxi_bureau', now: { x: -437.73, y: 0.84, z: -829.55, heading: 0 }, was: [[-418.1, -402, -869.4, -860.2, 0.8, 5]] },
];
/** The spot to load at: outside the room's new street door for a save made inside its old one, else unchanged. */
export function relocateSaved(at: SavedSpot): SavedSpot {
  for (const m of MOVED) for (const [x0, x1, z0, z1, y0, y1] of m.was) if (at.x >= x0 && at.x <= x1 && at.z >= z0 && at.z <= z1 && at.y >= y0 && at.y <= y1) return { ...m.now };
  return at;
}
export const MOVED_ROOMS = MOVED.map((m) => ({ id: m.id, now: m.now }));
