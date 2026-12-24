/**
 * What the picture knows and the sound needs (audio requests 28 to 31). Pure: tests/audioHooks.test.ts.
 */
/**
 * What is over a head: from the heights (absolute, m) of the lowest-canopy map at a few points round it
 * (render/RainShelter.ts `canopyTops`). Low cloth drums; a marquee or a scaffold higher up only keeps the rain off.
 * A sill or a sign that covers one point of three covers nobody.
 */
export function coverOf(tops: readonly number[], feet: number): { amount: number; kind: 'canvas' | 'solid' } {
  const over = tops.filter((t) => t > feet + 1.9);
  if (!tops.length || over.length < tops.length * 0.6) return { amount: 0, kind: 'canvas' };
  return { amount: 1, kind: over.reduce((a, b) => a + b, 0) / over.length - feet < 4 ? 'canvas' : 'solid' };
}
/** A door that moved, as interiors report it. `at`: the leaf's middle, world. */
export interface DoorSound { action: 'open' | 'close' | 'locked'; at: [number, number, number]; material?: 'wood' | 'glass' | 'metal'; old?: boolean; bell?: boolean }
export interface DoorNow { target: number; open: number; locked: boolean; near?: boolean }
/** The sound of one door between two frames: it starts to open, it meets the frame, or someone tries it and it is locked (once per approach). */
export function doorMoved(was: Readonly<DoorNow>, now: Readonly<DoorNow>): DoorSound['action'] | null {
  if (now.target === 1 && was.target === 0) return 'open';
  if (now.target === 0 && was.open > 0.02 && now.open <= 0.02) return 'close';
  if (now.locked && now.near && !was.near) return 'locked';
  return null;
}
