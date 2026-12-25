/** The building's own outline (world metres), as the game gives it to the interior builder. Without it the upper floors come out with another layout:
 *  fightCheck, cameraCheck and shellCheck measured a Corwin whose room 1112 was 20 m from the real one until 24 Dec. */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk } from '../../src/shared/chunkFormat';
const chunks = new Map<string, ReturnType<typeof readChunk>['buildings']>();
export function ringOf(b: unknown): number[] | null {
  const { i, j, id } = b as { i: number; j: number; id: number }, k = `${i}_${j}`, f = path.join(process.cwd(), `public/data/chunks/${k}.bin`);
  if (!chunks.has(k)) { const q = fs.existsSync(f) ? fs.readFileSync(f) : null; chunks.set(k, q ? readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings : []); }
  const rec = chunks.get(k)!.find((x) => x.id === id); return rec ? Array.from(rec.rings[0], (v, q) => v + ((q % 2 ? j : i) + 0.5) * 200) : null;
}
