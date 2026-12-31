// The ice truck of M15 o7 with the player a slow start behind it: how far apart they get, with and without `waits`.
// npx tsx tools/sim/ledTruck.ts [ahead]      (ahead: the player drives down the avenue before it and stops at the end)
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index.ts'; import { setTerrainData } from '../../src/shared/terrain.ts';
const D = path.resolve('public/data'), rd = (p: string) => { const b = fs.readFileSync(path.join(D, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
setTerrainData(rd('terrain.bin')); const from = { x: -1174, z: -1215 }, way = [{ x: -1155, z: -830 }];
for (const waits of [40]) for (const late of [2, 4, 6, 8, 10, 15]) {
  const s = new Simulation({ seed: 1974 + late, maxVehicles: 150, maxPeds: 300, fetchBinary: async (p: string) => rd(p) }); await s.load(); s.setClock(5 * 60);
  const p = { ...from, vx: 0, vz: 0 }, trail: [number, number][] = [[from.x, from.z]]; const step = () => { s.setExternalActors([{ id: 'player', ...p, radius: 2.2, kind: 'player' as const }]); s.setView(p.x, p.z, 0, 1); s.update(SIM_DT, p); };
  for (let k = 0; k < 8 / SIM_DT; k++) step();
  s.startAgent({ id: 't', role: 'driver', body: 'car', vclass: 'box_truck', x: from.x + 24, z: from.z + 30, route: way, oblivious: true, noticeM: 0.01, ...(waits ? { waits } : {}) }); let far = 0, t = 0, last = ''; s.on('missionAgent', (e) => console.log('event', JSON.stringify(e)));
  // the player: along the truck's own track, up to 13 m/s, 12 m behind it
  for (; t < 900; t += SIM_DT) { const w = s.agentStates.find((q) => q.id === 't'); if (!w) { console.log(`GONE at ${last}`); break; } last = `${Math.round(w.x)} ${Math.round(w.z)} ${w.state}`; const l = trail[trail.length - 1]; if (Math.hypot(l[0] - w.x, l[1] - w.z) > 2) trail.push([w.x, w.z]);
    const d = Math.hypot(w.x - p.x, w.z - p.z), g = trail[0], L = Math.hypot(g[0] - p.x, g[1] - p.z); p.vx = p.vz = 0; if (process.argv.includes('ahead')) { const e = way[0], M = Math.hypot(e.x - p.x, e.z - p.z); if (t > late && M > 6) { p.vx = (e.x - p.x) / M * 12; p.vz = (e.z - p.z) / M * 12; p.x += p.vx * SIM_DT; p.z += p.vz * SIM_DT; } } else if (L < 2 && trail.length > 1) trail.shift(); else if (t > late && d > 12 && L > 0.1) { p.vx = (g[0] - p.x) / L * 13; p.vz = (g[1] - p.z) / L * 13; p.x += p.vx * SIM_DT; p.z += p.vz * SIM_DT; }
    step(); far = Math.max(far, d); if (process.argv.includes('-v') && Math.round(t * 60) % 600 === 0) console.log(t.toFixed(0), 'truck', Math.round(w.x), Math.round(w.z), w.speed.toFixed(1), 'd', d.toFixed(0), 'me', Math.round(p.x), Math.round(p.z), (s as any).core.vehicles.find((q: any) => q.id === w.agentId)?.chase?.why, t > 20 && t < 150 ? (s as any).core.vehicles.filter((q: any) => Math.hypot(q.x - w.x, q.z - w.z) < 16 && q.id !== w.agentId).map((q: any) => [q.cls ?? q.vclass, Math.round(q.x), Math.round(q.z), +q.v.toFixed(1), q.state, q.link].join(' ')) : ''); if (w.state === 'arrived') break; }
  console.log(`waits ${waits} m, player sets off after ${late} s: at most ${far.toFixed(0)} m apart, truck there after ${t.toFixed(0)} s`);
}
