/** Did a change to the kit alter any front? One line per front and LOD with a checksum of everything it builds: run before and after, then diff.
 *    npx tsx tools/exteriors/samefronts.ts > before.txt */
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import { buildHeroBuilding } from '../../src/world/exteriors/facade'; import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import { setTerrainData } from '../../src/shared/terrain'; import { heroBaseY } from '../../src/world/heroBase';
setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer);
for (const [id, s] of Object.entries(HERO_BUILDINGS)) for (const lod of [0, 1, 2] as const) { const h = createHash('sha1'), A = buildHeroBuilding(s, heroBaseY(s), { night: true, seed: 7, lod, clearGlass: true }).kit.finish() as Record<string, Record<string, Float32Array | Uint32Array | undefined>>;
  for (const k of Object.keys(A).sort()) { h.update(k); for (const a of ['position', 'normal', 'uv', 'color', 'index']) { const v = A[k][a]; if (v) h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); } } console.log(id, lod, h.digest('hex')); }
