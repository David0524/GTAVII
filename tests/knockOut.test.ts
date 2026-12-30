/** A blow meets a passer-by where he walks now (he was looked for where he had first been seen).
 *  A passer-by beaten with bare hands is out cold and gets up again; he is not dead, and the police hear of a beating, not of a killing. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Simulation, SIM_DT } from '../src/sim/index'; import { setTerrainData } from '../src/shared/terrain'; import { Gameplay } from '../src/gameplay/index'; import { bindStreetSees } from '../src/engine/streetSees';
const bin = async (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
test('four punches: down, half a minute, up and away; an assault', async () => {
  setTerrainData(await bin('terrain.bin')); const sim = new Simulation({ seed: 1974, maxVehicles: 30, maxPeds: 120, fetchBinary: bin }); await sim.load(); sim.setClock(14 * 60); const pos: [number, number, number] = [-869, 0, -1218], dir: [number, number, number] = [0, 0, -1];
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } } as never) as any; g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir }) }); g.bindSim(sim); bindStreetSees(g, (e) => sim.emit(e as never)); // (as in the game: the blow that puts him down is also told to the street, which once stood him up again)
  const step = () => { sim.setExternalActors([{ id: 'player', x: pos[0], z: pos[2], vx: 0, vz: 0, radius: 0.4, kind: 'player' } as never]); sim.update(SIM_DT, { x: pos[0], z: pos[2] }); g.update(SIM_DT); };
  for (let t = 0; t < 10; t += SIM_DT) step(); const kinds = new Set<string>(); const crime = g.crime.bind(g); g.crime = (k: string, o: object) => { kinds.add(k); return crime(k, o); };
  const man = [...sim.peds].filter((p) => p.state === 'walk' && !/cop|officer/.test(p.archetype)).sort((a, b) => Math.hypot(a.x - pos[0], a.z - pos[2]) - Math.hypot(b.x - pos[0], b.z - pos[2]))[0].id, now = () => sim.peds.find((p) => p.id === man);
  let t = 0, next = 2; for (; t < 20 && now()?.state !== 'down'; t += SIM_DT) { const m = now()!; pos[0] = m.x + Math.sin(m.yaw) * 0.9; pos[2] = m.z + Math.cos(m.yaw) * 0.9; pos[1] = m.y; const L = Math.hypot(m.x - pos[0], m.z - pos[2]); dir[0] = (m.x - pos[0]) / L; dir[2] = (m.z - pos[2]) / L; if (t >= next) { g.meleeAttack('light'); next = t + 0.5; } step(); }
  assert.equal(now()?.state, 'down', 'he goes down'); assert.ok(g.healthSys.state(`ped:${man}`).hp > 0); let lay = 0; for (; lay < 60 && now()?.state === 'down'; lay += SIM_DT) step(); assert.ok(lay > 20 && lay < 45, `${lay.toFixed(0)} s`);
  for (let k = 0; k < 4; k += SIM_DT) step(); assert.ok(now() && /flee|walk/.test(now()!.state), now()?.state); assert.deepEqual([...kinds], ['assault']);
});
