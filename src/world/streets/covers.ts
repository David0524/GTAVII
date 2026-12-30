/**
 * Where the manhole covers of the loaded chunks lie, for sound (a loose one clanks under a cab) and handling, without three.js.
 * World.ts fills it as chunks come and go, from the very list the covers are drawn by; it is empty when the dressing is off (?dress=0).
 */
const byChunk = new Map<string, Float32Array>();
/** `at`: x, z pairs in world meters */
export function setCovers(chunk: string, at: Float32Array) { if (at.length) byChunk.set(chunk, at); else byChunk.delete(chunk); }
export function dropCovers(chunk: string) { byChunk.delete(chunk); }
/** covers (0.84 m across, on the roadway) whose middle is within `r` meters */
export function coversNear(x: number, z: number, r: number): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [], r2 = r * r;
  for (const a of byChunk.values()) for (let k = 0; k < a.length; k += 2) { const dx = a[k] - x, dz = a[k + 1] - z; if (dx * dx + dz * dz <= r2) out.push({ x: a[k], z: a[k + 1] }); }
  return out;
}
