/** Front-wheel steering of traffic cars, read off the path they drive (the simulation moves cars, not wheels). */

/** Most a front wheel turns (35 degrees). */
export const MAX_STEER = (35 * Math.PI) / 180;
/** Where a car was when its path was last read, the angle its wheels are heading for and the one they are at. */
export interface Roll { x: number; z: number; yaw: number; to: number; at: number }
/** The path is read every this many metres (over less, a heading's rounding reads as a turn); a longer hop is a jump. */
const READ_M = 0.25, JUMP_M = 6, SETTLE_S = 0.16;

/**
 * The front wheels' angle (positive left, as yaw) for a car now at `it`: atan(wheelbase x turn per metre), which is
 * atan(wheelbase x heading rate / speed) without either rate. Backing up turns them the other way; a standing car
 * keeps them as they were.
 */
export function steerOf(r: Roll, it: { x: number; z: number; yaw: number }, wheelbase: number, dt: number): number {
  const dx = it.x - r.x, dz = it.z - r.z, d = Math.hypot(dx, dz);
  if (d >= READ_M) {
    if (d > JUMP_M) { r.to = r.at = 0; } else {
      const turn = it.yaw - r.yaw, w = turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
      const along = -(dx * Math.sin(it.yaw) + dz * Math.cos(it.yaw)); // the nose points to -z at yaw 0
      // sliding sideways more than rolling: the path says nothing about the wheels
      if (Math.abs(along) > d * 0.5) r.to = Math.max(-MAX_STEER, Math.min(MAX_STEER, Math.atan((wheelbase * w) / along)));
    }
    r.x = it.x; r.z = it.z; r.yaw = it.yaw;
  }
  r.at += (r.to - r.at) * (1 - Math.exp(-Math.min(dt, 0.25) / SETTLE_S));
  return r.at;
}

/** A front wheel's kingpin in one vertex number: |x| in mm plus 10000 x (z + 8 m, in cm). 0 is no front wheel. */
export function steerCode(x: number, z: number) { return Math.round(Math.abs(x) * 1000) + 10000 * Math.round((z + 8) * 100); }
