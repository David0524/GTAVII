/**
 * Officers on foot from a radio car: it is sent to a man standing in the street, pulls in, its officer gets out and
 * faces him; called off, he walks back, gets in and the car drives away. Nobody appears or vanishes in plain sight.
 *   npx tsx tools/sim/police.ts [--seed 1974]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index.ts';
import { hiddenSpawn } from '../../src/sim/state.ts';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), i0 = process.argv.indexOf('--seed'), SEED = i0 >= 0 ? +process.argv[i0 + 1] : 1974;
const fetchBinary = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const problems: string[] = [];
for (const [name, x, z] of [['Flatiron', -8, -8], ['Herald Square', -400, -898], ['W 37th', -740, -1156], ['Lexington', 330, -1537]] as [string, number, number][]) {
  const sim = new Simulation({ seed: SEED, maxVehicles: 140, maxPeds: 300, fetchBinary }); await sim.load(); sim.setClock(14 * 60 + 30); const C = (sim as any).core;
  let t = 0; const step = () => { sim.setExternalActors([{ id: 'player', x, z, vx: 0, vz: 0, radius: 0.3, kind: 'player' } as any]); sim.setView(x, z, 1, 0); sim.update(SIM_DT, { x, z }); t += SIM_DT; };
  const run = (sec: number, until: () => boolean) => { const t0 = t; while (t - t0 < sec) { step(); if (until()) return t - t0; } return -1; };
  run(10, () => false); const doors: string[] = []; let car = -1; sim.on('carDoor', (e: any) => { if (e.vehicle === car) doors.push(e.act); });
  car = sim.spawnPolice({ kind: 'car', x: x + 200, z, siren: true, respondTo: { x, z } }); sim.setPoliceGoal(car, { kind: 'goto', x, z, urgent: true });
  const at = () => sim.police.find((v) => v.id === car), come = run(150, () => !!at()?.arrived), cv = at()!;
  if (come < 0) { problems.push(`${name}: the car never arrived (${cv ? Math.hypot(cv.x - x, cv.z - z).toFixed(0) : '-'} m off)`); continue; }
  // both get out as gameplay asks for them: a man on foot at either door
  const sx = Math.cos(cv.yaw) * 1.6, sz = -Math.sin(cv.yaw) * 1.6, near1 = (x - cv.x) * sx + (z - cv.z) * sz >= 0 ? 1 : -1;
  const id = sim.spawnPolice({ kind: 'foot', x: cv.x + sx * near1, z: cv.z + sz * near1 }), id2 = sim.spawnPolice({ kind: 'foot', x: cv.x - sx * near1, z: cv.z - sz * near1 }), p = () => C.pedById.get(id), p2 = () => C.pedById.get(id2);
  if (id2 < 0 || C.vehicles.find((q: any) => q.id === car).cop.crew.length !== 2) problems.push(`${name}: only one got out`);
  if (sim.officerOut(car, x, z) >= 0) problems.push(`${name}: a third man got out`); if (id < 0) { problems.push(`${name}: nobody got out`); continue; }
  if (Math.hypot(p().x - cv.x, p().z - cv.z) > 3) problems.push(`${name}: he got out ${Math.hypot(p().x - cv.x, p().z - cv.z).toFixed(1)} m from the car`);
  if (sim.setPoliceGoal(car, { kind: 'patrol', around: [x, z], radius: 200 })) problems.push(`${name}: the car took orders with nobody in it`);
  { const V = C.vehicles.find((q: any) => q.id === car), fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw); let through = 0; run(6, () => { for (const q of [p(), p2()]) if (q?.alive) { const dx = q.x - V.x, dz = q.z - V.z; if (Math.abs(dx * fx + dz * fz) < V.len / 2 - 0.1 && Math.abs(dx * -fz + dz * fx) < V.wid / 2 - 0.1) through++; } return false; }); if (through) problems.push(`${name}: walked through the car (${through} steps)`); }
  sim.setPoliceGoal(id2, { kind: 'pursue', target: 'player' }); sim.setPoliceGoal(id, { kind: 'pursue', target: 'player' }); const near = run(120, /* (a light on the way) */ () => Math.hypot(p().x - x, p().z - z) < 3.5);
  if (near < 0) problems.push(`${name}: he never got to the man (${Math.hypot(p().x - x, p().z - z).toFixed(1)} m)`);
  sim.setPoliceGoal(id, { kind: 'stand', x, z }); run(3, () => false); const off = Math.atan2(-(x - p().x), -(z - p().z)) - p().yaw, turn = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
  if (turn > 0.3) problems.push(`${name}: stands looking ${(turn * 57).toFixed(0)}° away`);
  sim.despawnPolice(car); sim.despawnPolice(id2); sim.despawnPolice(id); let last = { x: p().x, z: p().z }; const back = run(240, /* (two lights on the way) */ () => { const q = p(); if (q?.alive) last = { x: q.x, z: q.z }; return !q?.alive && !p2()?.alive; });
  if (back < 0) problems.push(`${name}: he never got back to his car (${Math.hypot(last.x - cv.x, last.z - cv.z).toFixed(1)} m)`);
  else if (Math.hypot(last.x - at()!.x, last.z - at()!.z) > 3) problems.push(`${name}: he vanished ${Math.hypot(last.x - at()!.x, last.z - at()!.z).toFixed(0)} m from his car`);
  let lc = { x: cv.x, z: cv.z }; const gone = run(180, () => { const q = at(); if (q) lc = { x: q.x, z: q.z }; return !q; });
  if (gone >= 0 && !hiddenSpawn(C, lc.x, lc.z, 20)) problems.push(`${name}: the car vanished in plain sight`);
  if (gone < 0 && Math.hypot(lc.x - cv.x, lc.z - cv.z) < 20 && C.vehicles.find((q: any) => q.id === car)?.state !== 'drive') // (a red light may still hold it)
    problems.push(`${name}: the car never drove off`);
  console.log(`${name}: car after ${come.toFixed(0)} s, at him ${near.toFixed(0)} s later, back in after ${back.toFixed(0)} s, doors ${doors.join(' ')}`);
}
console.log(problems.length ? `FAIL\n  ${problems.join('\n  ')}` : 'PASS'); process.exit(problems.length ? 1 : 0);
