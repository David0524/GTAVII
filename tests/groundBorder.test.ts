/** No block of the city covers an opening in the ground, its own or a neighbor's: a hall that lies across a block border is open on both sides of it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { setTerrainData, heightAt } from '../src/shared/terrain';
import { groundMesh } from '../src/world/meshBuilder';
import { groundOpeningsIn, loadOpenings, unitFloorsIn } from '../src/world/openings';

const D = 'public/data/', bin = (p: string) => { const b = fs.readFileSync(D + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, J = (p: string) => JSON.parse(fs.readFileSync(D + p, 'utf8'));

test('over the middle of every opening there is no ground, whichever block it was built by', async () => {
  const was = globalThis.fetch; globalThis.fetch = (async (u: string) => ({ ok: fs.existsSync(u), json: async () => JSON.parse(fs.readFileSync(u, 'utf8')) })) as never;
  try { await loadOpenings(`${D}interiors/index.json`); } finally { globalThis.fetch = was; }
  setTerrainData(bin('terrain.bin') as never); const man = J('world.json') as { chunkSize: number; chunks: { i: number; j: number; key: string }[] }, C = man.chunkSize;
  const mids = (J('interiors/below.json').cutouts as { interior: string; poly: [number, number][] }[]).map((o) => ({ id: o.interior, x: o.poly.reduce((a, p) => a + p[0], 0) / o.poly.length, z: o.poly.reduce((a, p) => a + p[1], 0) / o.poly.length })); assert.ok(mids.length > 20);
  const covered = new Set<string>();
  for (const c of man.chunks) {
    const ox = (c.i + 0.5) * C, oz = (c.j + 0.5) * C, near = mids.filter((m) => Math.abs(m.x - ox) < C && Math.abs(m.z - oz) < C); if (!near.length) continue; // a unit is never longer than half a block
    const box = [ox - C / 2, oz - C / 2, ox + C / 2, oz + C / 2] as const, g = groundMesh(readChunk(bin(`chunks/${c.key}.bin`)), C, (x, z) => heightAt(ox + x, oz + z), unitFloorsIn(...box), ox, oz, groundOpeningsIn(...box)), P = g.position, I = g.index;
    for (let t = 0; t < I.length; t += 3) {
      const [ax, az, bx, bz, cx, cz] = [0, 1, 2].flatMap((k) => [P[I[t + k] * 3] + ox, P[I[t + k] * 3 + 2] + oz]), det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(det) < 1e-4) continue;
      for (const m of near) { const u = ((m.x - ax) * (cz - az) - (cx - ax) * (m.z - az)) / det, v = ((bx - ax) * (m.z - az) - (m.x - ax) * (bz - az)) / det; if (u > 0 && v > 0 && u + v < 1) covered.add(`${m.id} at ${m.x.toFixed(0)}, ${m.z.toFixed(0)} by block ${c.key}`); }
    }
  }
  assert.deepEqual([...covered], []);
});
