import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Simulation } from '../src/sim';
test('nobody sells on the first ground the player stands on, on any day of the summer; the shoeshine by the prow stays', async () => {
  const sim = new Simulation({ seed: 1974, maxVehicles: 4, maxPeds: 4, fetchBinary: async (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; } } as never); await sim.load();
  let day = 0; const V = (sim as unknown as { vendors: { S: { net: { g: { spots: { x: number; z: number }[] } } }; dayOf(): number; kindFor(i: number): string | null } }).vendors; V.dayOf = () => day;
  const by = V.S.net.g.spots.map((q, i) => ({ i, d: Math.hypot(q.x + 2, q.z + 20) })).filter((q) => q.d < 9); assert.ok(by.length > 0, 'places there are');
  const found = new Set<string>(); for (day = 0; day < 80; day++) for (const { i } of by) { const k = V.kindFor(i); if (k) found.add(k); } assert.deepEqual([...found], ['shoeshine']);
});
