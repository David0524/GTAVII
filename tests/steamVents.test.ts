import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { STEAM_VENTS } from '../src/world/steamVents'; import { GroundKind, PaintKind, readChunk, type ChunkData } from '../src/shared/chunkFormat'; import { CHUNK_SIZE } from '../src/shared/geo';
const chunks = new Map<string, ChunkData | null>();
const chunk = (i: number, j: number) => { const k = `${i}_${j}`; if (!chunks.has(k)) { const f = `public/data/chunks/${k}.bin`; const b = fs.existsSync(f) ? fs.readFileSync(f) : null; chunks.set(k, b && readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)); } return chunks.get(k)!; };
const inRings = (rings: ArrayLike<number>[], x: number, z: number) => { let c = false; for (const r of rings) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z) && x < ((r[b] - r[a]) * (z - r[a + 1])) / (r[b + 1] - r[a + 1]) + r[a]) c = !c; return c; };
const segDist = (x: number, z: number, x1: number, z1: number, x2: number, z2: number) => { const vx = x2 - x1, vz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(x - x1 - t * vx, z - z1 - t * vz); };
test('every steam vent is on the map, on the road, in no building and off the crosswalks', () => {
  const bad: string[] = [];
  for (const v of STEAM_VENTS) {
    const i = Math.floor(v.x / CHUNK_SIZE), j = Math.floor(v.z / CHUNK_SIZE), why: string[] = []; if (!chunk(i, j)) { bad.push(`${v.id}: off the map`); continue; }
    let road = false, other = '', cross = 99;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const c = chunk(i + a, j + b); if (!c) continue; const x = v.x - (i + a + 0.5) * CHUNK_SIZE, z = v.z - (j + b + 0.5) * CHUNK_SIZE;
      for (const o of c.buildings) if (inRings(o.rings as never, x, z)) why.push('in a building');
      for (const g of c.ground) if (inRings(g.rings as never, x, z)) { if (g.kind === GroundKind.Road) road = true; else other += ` ${g.kind}`; }
      for (const p of c.paint) if (p.kind === PaintKind.CrosswalkLine) { const q = (p as unknown as { pts: ArrayLike<number> }).pts; for (let k = 0; k + 3 < q.length; k += 2) cross = Math.min(cross, segDist(x, z, q[k], q[k + 1], q[k + 2], q[k + 3])); }
    }
    if (!road || other) why.push(`ground: road ${road}, other kinds${other || ' none'}`); if (cross < 2.5) why.push(`${cross.toFixed(1)} m from a crosswalk line`);
    if (why.length) bad.push(`${v.id} (${v.x}, ${v.z}): ${why.join('; ')}`);
  }
  assert.deepEqual(bad, []);
});
