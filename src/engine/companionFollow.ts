/**
 * Mission companions walking with the player (escort/follow; MissionGlue companion).
 * Slot: 1.6 m off the player's right shoulder. The slot turns with the player only while the player moves (or the
 * companion is well off), so turning on the spot or looking around doesn't send him circling the player.
 * Speed: the player's own speed plus a catch-up term, so a walking or jogging player can't outpace him (gameplay
 * pass 8: he drifted to 4–5 m at a 1.6 m/s cap). He snaps to the slot when left far behind (a cut, a car).
 */
export type Follower = { x: number; z: number; vx: number; vz: number; slotH?: number };
export const FOLLOW = { side: 1.6, stopAt: 0.35, gain: 1.6, maxSpeed: 7.5, runAbove: 2.6, snapAt: 30, accel: 5 }; // maxSpeed above the player's sprint (6 m/s)

export function followStep(c: Follower, p: { x: number; z: number; heading: number; vx: number; vz: number }, dt: number) {
  const ps = Math.hypot(p.vx, p.vz);
  const far = Math.hypot(p.x - c.x, p.z - c.z) > 3;
  if (c.slotH === undefined || ps > 0.5 || far) c.slotH = p.heading;
  const h = c.slotH, tx = p.x + Math.cos(h) * FOLLOW.side, tz = p.z - Math.sin(h) * FOLLOW.side;
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (d > FOLLOW.snapAt) { c.x = tx; c.z = tz; c.vx = c.vz = 0; return { d: 0, run: false }; }
  const sp = d < FOLLOW.stopAt ? 0 : Math.min(FOLLOW.maxSpeed, ps + d * FOLLOW.gain);
  const k = Math.min(1, dt * FOLLOW.accel);
  c.vx += ((d > 0 ? (dx / d) * sp : 0) - c.vx) * k; c.vz += ((d > 0 ? (dz / d) * sp : 0) - c.vz) * k;
  c.x += c.vx * dt; c.z += c.vz * dt;
  return { d, run: Math.hypot(c.vx, c.vz) > FOLLOW.runAbove };
}
