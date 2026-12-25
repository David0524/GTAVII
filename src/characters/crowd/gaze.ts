/**
 * Where a near person looks (sim PedView.lookX / lookZ: someone who greets or remarks on them, a companion; NaN: nothing).
 * The head goes there at a head's pace and comes back the same way, relative to the body, which may be turning.
 */
const REACH = 1.2, GIVE_UP = 2.0, PACE = 5, MAX_RATE = 3; // rad: how far a neck turns, and past which nobody bothers; 1/s; rad/s
/** The head's next angle off the body's forward. `to`: the target's angle off it, null for nobody. */
export function gazeStep(now: number, to: number | null, dt: number): number {
  const goal = to === null || Math.abs(to) > GIVE_UP ? 0 : Math.max(-REACH, Math.min(REACH, to)), step = (goal - now) * (1 - Math.exp(-PACE * dt)), max = MAX_RATE * dt;
  const v = now + Math.max(-max, Math.min(max, step)); return goal === 0 && Math.abs(v) < 0.01 ? 0 : v;
}
/** The angle of (lookX, lookZ) off a body at (x, z) facing `heading` (0: +Z), -pi..pi; null for NaN, undefined or their own spot */
export function gazeAngle(x: number, z: number, heading: number, lookX?: number, lookZ?: number): number | null {
  if (lookX === undefined || lookZ === undefined || Number.isNaN(lookX) || Number.isNaN(lookZ)) return null;
  const dx = lookX - x, dz = lookZ - z; if (dx * dx + dz * dz < 0.04) return null;
  const d = Math.atan2(dx, dz) - heading; return Math.atan2(Math.sin(d), Math.cos(d));
}
