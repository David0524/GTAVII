/**
 * The Hotel McAlpin's door on W 34th (src/sim/hotel.ts) by the hour: doorman, cab at the curb, guests in and out.
 *   npx tsx tools/sim/hotel.ts [--seed 1974] [-v]
 */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index.ts'; import { roadway } from '../../src/sim/peds.ts'; import { HOUSES } from '../../src/sim/hotel.ts';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), i0 = process.argv.indexOf('--seed'), SEED = i0 > 0 ? +process.argv[i0 + 1] : 1974, V = process.argv.includes('-v');
const fetchBinary = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, problems: string[] = [];
const PEOPLE = path.join(ROOT, 'content/npc_archetypes'), GAME = fs.readdirSync(PEOPLE).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(fs.readFileSync(path.join(PEOPLE, n), 'utf8')));
const H = HOUSES[0];
for (const [h, mp, man] of [[9.5, 500, true], [17.5, 500, true], [21, 240, true], [15.45, 500, true], [3, 500, false]] as [number, number, boolean][]) {
  const sim = new Simulation({ archetypes: GAME, seed: SEED, maxVehicles: 120, maxPeds: mp, fetchBinary }); await sim.load(); sim.setClock(h * 60); const C = (sim as any).core, x = -285, z = -905;
  let there = 0, n = 0, cab = 0, road = 0, jump = 0, walkers = 0, exits = 0, enters = 0; const last = new Map<number, [number, number]>(), men = new Set<number>(); sim.on('carDoor', (e: any) => { if (e.ped >= 0 && Math.hypot(e.x - H.curb[0], e.z - H.curb[1]) < 16) { if (e.act === 'exit') exits++; else enters++; } });
  for (let k = 0; k < 600 / SIM_DT; k++) {
    if (k && k % 1800 === 0) sim.setClock(h * 60 + k / 1800); sim.setView(x, z, 0, 1); sim.update(SIM_DT, { x, z }); const T = sim.hotels; const d = C.pedById.get(T.doorman);
    for (const p of C.peds) if (T.has(p.id)) { const l = last.get(p.id); if (l && Math.hypot(p.x - l[0], p.z - l[1]) > 0.6) { jump++; if (V) console.log('jump', p.id, l, p.x, p.z, p.state, p.then); } last.set(p.id, [p.x, p.z]); }
    if (k % 30) continue; n++; if (d?.alive && d.state === 'act') { there++; men.add(d.id); if (roadway(C, d.x, d.z)) road++; }
    if (C.vehicles.some((v: any) => v.id === T.cabId && v.state === 'curb')) cab++;
    walkers += C.peds.filter((p: any) => p.state === 'walk' && Math.abs(p.x - H.x) < 8 && p.z > -901 && p.z < -893).length;
  }
  const st = sim.hotels.stats, r = { doorman: +(there / n).toFixed(2), men: men.size, cabThere: +(cab / n).toFixed(2), ...st, gotIn: enters, gotOut: exits, jump, road, passing: +(walkers / n).toFixed(1) }; console.log(`${h}h, ${mp} people`, JSON.stringify(r));
  if (h > 15.4 && h < 15.5 && men.size < 2) problems.push(`${h}h: the evening man never came`);
  if (man ? r.doorman < 0.85 : r.doorman > 0) problems.push(`${h}h: doorman there ${r.doorman} of the time`); if (jump || road) problems.push(`${h}h: ${jump} jumps, ${road} in the road`);
  if (man && (st.out + st.in < 3 || mp > 300 && (st.out < 1 || st.in < 1))) problems.push(`${h}h: ${st.out} came out, ${st.in} went in, in ten minutes`); if (man && mp > 300 && (cab === 0 || cab > n * 0.8)) problems.push(`${h}h: a cab at the curb ${r.cabThere} of the time`);
}
console.log(problems.length ? `FAIL\n  ${problems.join('\n  ')}` : 'PASS'); process.exit(problems.length ? 1 : 0);
