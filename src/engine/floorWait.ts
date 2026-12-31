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
/** A save made indoors (`landY`: the height he stood at) after a load: how long he is held for that floor. A save near the street's height may have been
 *  made in mid-air and gets 4 s; one on another storey waits as long as Retry does (M32: Continue in Penn Station let Delphine go on the street above it). */
export const landWaitS = (landY: number, streetY: number) => Math.abs(landY - streetY) > 1.5 ? FLOOR_WAIT_S : 4;
/** one picture's share of that wait */
export const waitStep = (dt: number) => Math.min(dt, 0.1);
/**
 * The floor is solid before the room is drawn: its programs are linked a few a picture, and until then its meshes are left out (M32: Continue in Penn
 * Station began the fight between signs that hung in gray air). He is let go when two pictures with the room in them had nothing left to link, after
 * at most ROOM_SIGHT_S (the street outside may go on linking for ever).
 */
export const ROOM_SIGHT_S = 8;
export class RoomSight {
  private from = -1; private t = 0;
  reset() { this.from = -1; this.t = 0; }
  drawn(dt: number, pictures: number, pending: number): boolean {
    if (this.from < 0) this.from = pictures;
    this.t += waitStep(dt);
    return (pictures > this.from + 1 && pending === 0) || this.t > ROOM_SIGHT_S;
  }
}
