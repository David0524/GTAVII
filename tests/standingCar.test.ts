/** B43: a car standing on the sidewalk, lengthwise and across it. Nobody piles up behind it, nobody stands inside it for long, and people get by. */
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../src/sim/index.ts'; import { sampleAt } from '../src/sim/geom.ts'; import { setTerrainData } from '../src/shared/terrain.ts';
const ROOT = path.resolve(import.meta.dirname, '..'), DATA = path.join(ROOT, 'public/data');
const bin = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const D = path.join(ROOT, 'content/npc_archetypes'), archetypes = fs.readdirSync(D).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')));
for (const across of [false, true]) test(`people go round a car standing ${across ? 'across' : 'along'} the sidewalk`, async () => {
  setTerrainData(await bin('terrain.bin')); const sim = new Simulation({ seed: 7, archetypes, maxVehicles: 60, maxPeds: 500, fetchBinary: bin } as any); await sim.load(); sim.setClock(17 * 60 + 30);
  const C = (sim as any).core, N = C.net, o = [0, 0, 0, 0]; let ed = -1, bd = 1e9;
  N.g.walkEdges.forEach((W: any, i: number) => { if (W.kind !== 0 || N.walkLen[i] < 60) return; const m = (W.pts.length >> 2) * 2, d = Math.hypot(W.pts[m] + 300, W.pts[m + 1] + 812); if (d < bd) { bd = d; ed = i; } });
  sampleAt(N.g.walkEdges[ed].pts, N.walkCum[ed], N.walkLen[ed] / 2, o); const x = o[0], z = o[1], yaw = Math.atan2(-o[2], -o[3]) + (across ? Math.PI / 2 : 0);
  const step = () => { sim.setView(x - o[2] * 14, z - o[3] * 14, o[2], o[3]); sim.update(SIM_DT, { x, z }); }; for (let k = 0; k < 15 / SIM_DT; k++) step();
  sim.setStandingCars([{ x, z, yaw, len: 5.2, wid: 1.95 }]); let most = 0, inside = 0; const side = new Map<number, number>(), past = new Set<number>();
  for (let k = 0; k < 60 / SIM_DT; k++) { step(); if (k % 15) continue; let c = 0; for (const p of C.peds) { if (!p.alive) continue; const rx = p.x - x, rz = p.z - z, a = rx * -Math.sin(yaw) + rz * -Math.cos(yaw), b = rx * Math.cos(yaw) - rz * Math.sin(yaw), al = rx * o[2] + rz * o[3];
    if (Math.hypot(rx, rz) < 5.5 && p.v < 0.2 && p.state === 'walk') c++; if (k > 5 / SIM_DT && Math.abs(a) < 2.5 && Math.abs(b) < 0.9) inside++;
    if (p.edge === ed && Math.abs(al) > 3.5 && Math.abs(al) < 12) { const s = Math.sign(al), w = side.get(p.id); if (w !== undefined && w !== s) past.add(p.id); side.set(p.id, s); } } most = Math.max(most, c); }
  console.log(across ? 'across' : 'along', { most, inside, past: past.size, of: side.size });
  assert.ok(most <= 10, `${most} people stand before it`); assert.ok(past.size >= 10, `only ${past.size} got past`); assert.ok(inside <= 6, `inside it ${inside} times`);
  sim.setStandingCars([]); step(); assert.equal(C.shutWalks.length, 0);
});
