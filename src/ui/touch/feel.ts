/**
 * How the touch stick and the look drag feel (board 13). Pure, so the tests and the board's charts read the same numbers
 * the game uses.
 *
 * Stick: a round dead zone (a resting thumb drifts a few pixels in every direction, not just along an axis), then a
 * gentle curve so the first half of the throw is a walk you can steer and the outer half opens up to a run, as console
 * sticks are tuned; direction is kept exactly.
 * Look: drag speed sets the gain. A slow drag is precise (lining up a door, a face), a fast swipe turns the camera
 * round, the way GTA's and every good mobile shooter's touch look accelerates.
 */
export const STICK = { radius: 56, dead: 0.12, curve: 1.35 } as const;
export const LOOK = { base: 0.006, slow: 0.7, fast: 1.65, from: 0.15, to: 1.8 } as const;

/** Thumb offset in px from where it landed → stick output, each axis -1..1 (y up), magnitude ≤ 1. */
export function stickResponse(dx: number, dy: number, r: number = STICK.radius): { x: number; y: number; mag: number } {
  const m = Math.hypot(dx, dy) / r;
  if (m <= STICK.dead) return { x: 0, y: 0, mag: 0 };
  const mag = Math.pow(Math.min(1, (m - STICK.dead) / (1 - STICK.dead)), STICK.curve);
  const k = mag / (m * r);
  return { x: dx * k, y: -dy * k, mag };
}

/** Drag speed in px per ms → multiplier on the base look gain (smoothstep from slow to fast). */
export function lookGain(pxPerMs: number): number {
  const t = Math.max(0, Math.min(1, (pxPerMs - LOOK.from) / (LOOK.to - LOOK.from)));
  return LOOK.slow + (LOOK.fast - LOOK.slow) * t * t * (3 - 2 * t);
}

/** The old linear stick (5 px per-axis dead zone on a 52 px radius), kept for the board's before/after chart. */
export function stickResponseBefore(dx: number, dy: number): { x: number; y: number } {
  const R = 52, dz = (v: number) => (Math.abs(v) < 5 ? 0 : (v - Math.sign(v) * 5) / (R - 5));
  return { x: Math.max(-1, Math.min(1, dz(dx))), y: Math.max(-1, Math.min(1, -dz(dy))) };
}
