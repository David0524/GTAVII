/**
 * What the picture knows and the sound needs (audio request 28). Pure: tests/audioHooks.test.ts.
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
