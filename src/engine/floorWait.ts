/**
 * Put back into a room (Retry, a switch of lead, a load) before that room is built: he is held until its floor is there. Counted in pictures rather than in
 * seconds, at most a tenth of a second for each: a slow machine needs longer to build the room and draws fewer pictures meanwhile. (M27: Retry at the
 * lockers under Penn Station ran out of its 20 s and left Delphine on top of the concourse, where the fight never began.)
 */
export interface FloorWait { y: number; t: number }
export const FLOOR_WAIT_S = 20;
/** 'there': let him go; 'wait'; 'never': the room did not come, to its street door with him */
export function waitForFloor(w: FloorWait, dt: number, floorThere: boolean): 'there' | 'wait' | 'never' {
  if (floorThere) return 'there'; w.t += Math.min(dt, 0.1); return w.t > FLOOR_WAIT_S ? 'never' : 'wait';
}
