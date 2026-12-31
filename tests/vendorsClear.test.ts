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

test('the carts that stood there before gameplay arrived are known to it: one can buy from every one of them (a new game knew three of ten, and not the hot dog man)', async () => {
  const fs = await import('node:fs'), { Simulation, SIM_DT } = await import('../src/sim/index'), { setTerrainData } = await import('../src/shared/terrain'), { Gameplay } = await import('../src/gameplay/index');
  const bin = async (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }; setTerrainData(await bin('terrain.bin'));
  const s = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).spawn as { x: number; z: number }, sim = new Simulation({ seed: 1974, maxVehicles: 60, maxPeds: 200, fetchBinary: bin }); await sim.load(); sim.setClock(20 * 60 + 16);
  for (let t = 0; t < 8; t += SIM_DT) sim.update(SIM_DT, s); const there = (sim as unknown as { vendorViews: readonly { id: string }[] }).vendorViews; assert.ok(there.length >= 3, `${there.length} carts`);
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } } as never); g.bindSim(sim as never); const known = (g as unknown as { vendorPos: Map<string, unknown> }).vendorPos;
  assert.deepEqual(there.filter((v) => !known.has(v.id)).map((v) => v.id), []);
});
