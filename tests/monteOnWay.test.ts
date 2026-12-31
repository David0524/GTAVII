/** M12: a monte game stands on Calloway's way to her car and folds for her (sim/vendors.ts monteAhead, monteScatter). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Simulation, SIM_DT } from '../src/sim/index';
import { setTerrainData } from '../src/shared/terrain';

test('a monte game stands on her way, some way ahead, and is gone before she passes', async () => {
  const bin = async (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }; setTerrainData(await bin('terrain.bin'));
  const A = JSON.parse(process.env.WAY ?? '[-300,-690,-19.6,-823.4]') as number[], sim = new Simulation({ seed: 1974, maxVehicles: 40, maxPeds: 160, fetchBinary: bin }); await sim.load(); sim.setClock(13 * 60);
  const her = { x: A[0], z: A[1] }, V = (sim as unknown as { vendors: { list: Map<string, { kind: string; cx: number; cz: number; crew: unknown[] }> } }).vendors; for (let t = 0; t < 2; t += SIM_DT) sim.update(SIM_DT, her);
  sim.startAgent({ id: 'way', role: 'tail', body: 'foot', x: A[0], z: A[1], route: [{ x: A[2], z: A[3] }], cast: 'char.ruth_calloway', oblivious: true, noticeM: 0.01 } as never);
  sim.vendorNotice({ kind: 'monteAhead', vendor: 'way', share: 0.2 }); const at = () => sim.agentStates.find((v) => v.id === 'way')!;
  const f = { ...her }, step = (s: number) => { for (let t = 0; t < s; t += SIM_DT) { const a = at(); if (a && Math.hypot(a.x - f.x, a.z - f.z) > 18) { const d = Math.hypot(a.x - f.x, a.z - f.z); f.x += (a.x - f.x) / d * 0.06; f.z += (a.z - f.z) / d * 0.06; } sim.update(SIM_DT, f); } };
  const find = () => [...V.list.values()].find((v) => v.kind === 'monte'); for (let i = 0; i < 240 && !find(); i++) step(0.25); const game = find(); assert.ok(game, 'a game is there'); assert.equal(game.crew.length, 3, 'two shills and the lookout');
  const d0 = Math.hypot(game.cx - at().x, game.cz - at().z); assert.ok(d0 > 25, `${d0.toFixed(0)} m ahead`);
  let least = Infinity, folded = false; for (let i = 0; i < 400 && !folded; i++) { step(0.25); least = Math.min(least, Math.hypot(game.cx - at().x, game.cz - at().z)); if (Math.hypot(game.cx - at().x, game.cz - at().z) < 22) { sim.vendorNotice({ kind: 'monteScatter', vendor: '', from: 'way' }); folded = true; } }
  assert.ok(folded, `she comes by it (nearest ${least.toFixed(0)} m)`); const crew = game.crew as { x: number; z: number }[]; step(5);
  assert.ok(![...V.list.values()].includes(game), 'the box is gone'); assert.ok(crew.filter((q) => Math.hypot(q.x - game.cx, q.z - game.cz) > 8).length >= 2, `they are off: ${crew.map((q) => Math.hypot(q.x - game.cx, q.z - game.cz).toFixed(0))} m from it`);
});
