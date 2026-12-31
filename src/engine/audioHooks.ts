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

/**
 * Where the ears are: most of the way from the camera to the person one plays (the camera's own way of looking stays). Five meters behind him, on a side street, the
 * nearest car was 12 m off instead of 7 and the street lost its loud moments. A camera that isn't with him (a scene, a title) hears for itself.
 */
export function earsAt(cam: { x: number; z: number }, who: { x: number; z: number } | null | undefined, k = 0.8, far = 12): [number, number] {
  if (!who) return [cam.x, cam.z]; const d = Math.hypot(who.x - cam.x, who.z - cam.z), w = k * Math.max(0, Math.min(1, (far - d) / 3)); return [cam.x + (who.x - cam.x) * w, cam.z + (who.z - cam.z) * w];
}
