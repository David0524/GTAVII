/** Is a point on a sidewalk or plaza, outside every house? From the drawn chunks (public/data/chunks). */
import fs from 'node:fs'; import { GroundKind, readChunk } from '../../src/shared/chunkFormat';
const S = (JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')) as { chunkSize: number }).chunkSize, cache = new Map<string, ReturnType<typeof readChunk> | null>();
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
export function onWalk(x: number, z: number): boolean {
  const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i}_${j}`; if (!cache.has(k)) { const f = `public/data/chunks/${k}.bin`; cache.set(k, fs.existsSync(f) ? readChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  const c = cache.get(k), lx = x - (i + 0.5) * S, lz = z - (j + 0.5) * S; return !!c && !c.buildings.some((b) => inRing(lx, lz, b.rings[0])) && c.ground.some((q) => (q.kind === GroundKind.Sidewalk || q.kind === GroundKind.Plaza) && inRing(lx, lz, q.rings[0]) && !q.rings.slice(1).some((r) => inRing(lx, lz, r)));
}
