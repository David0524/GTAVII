/**
 * What a tire rolls on, for sound and handling, without three.js: the same worn-through Belgian block the ground shader draws
 * (render/GroundMaterial.ts `bare`), from the same noise (public/data/roadnoise.bin, 256 x 256 bytes, the alpha of 5_noise).
 * Only for points on a roadway: sidewalks and curbs are concrete, and the caller knows when it is on one. Checked against the shader by
 * tools/streets/surfaceCheck.ts. The shader's wheel tracks shift the edge by a few centimeters; that is left out here.
 */
export type RoadSurface = 'asphalt' | 'cobble';
const N = 256;
let noise: Uint8Array | null = null;
export function setRoadNoise(b: ArrayBuffer | Uint8Array) { const a = b instanceof Uint8Array ? b : new Uint8Array(b); if (a.length !== N * N) throw new Error(`roadnoise.bin: ${a.length} bytes`); noise = a; }
export async function loadRoadNoise(url: string) { setRoadNoise(await (await fetch(url)).arrayBuffer()); }

function read(u: number, v: number): number {
  const x = (u - Math.floor(u)) * N - 0.5, y = (v - Math.floor(v)) * N - 0.5, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const at = (a: number, b: number) => noise![((b + N) % N) * N + ((a + N) % N)];
  return ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy) / 255;
}
/** 0 asphalt .. 1 all block */
export function blockShowing(x: number, z: number): number {
  if (!noise) return 0;
  const n = read(x / 97, z / 97) * 0.55 + read((x * 0.8 - z * 0.6) / 11.3, (x * 0.6 + z * 0.8) / 11.3) * 0.45, t = Math.min(1, Math.max(0, (n - 0.7) / 0.035));
  return t * t * (3 - 2 * t);
}
export function roadSurfaceAt(x: number, z: number): RoadSurface { return blockShowing(x, z) > 0.5 ? 'cobble' : 'asphalt'; }
