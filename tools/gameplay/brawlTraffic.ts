/** A brawl in the roadway (M10, Sixth & 38th): how often the street's cars hit a man who fights in it, five metres this way and that, with the ring held round him and without.  npx tsx tools/gameplay/brawlTraffic.ts [x,z] */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index'; import { setTerrainData } from '../../src/shared/terrain'; import { createCutsceneTrafficHold } from '../../src/engine/CutsceneTrafficHold';
const bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }; setTerrainData(await bin('terrain.bin'));
const [X, Z] = (process.argv[2] ?? '-336,-1235').split(',').map(Number);
for (const held of [false, true]) { let hits = 0; const says: string[] = [];
  for (let seed = 1; seed <= 8; seed++) { const sim = new Simulation({ seed, maxVehicles: 100, maxPeds: 200, fetchBinary: bin }); await sim.load(); sim.setClock(8 * 60 + 20); let t = 0, on = false;
    const S = sim as unknown as { on(k: string, f: (e: never) => void): void; vehicles: { id: number; x: number; z: number; v: number; vclass: string; cop?: unknown; yaw: number }[] };
    S.on('collision', ((e: { vehicle?: number; actor?: string; speed?: number; own?: number }) => { if (!on || e.actor !== 'player' || !e.speed || Math.min(e.speed, e.own ?? 99) < 2.5) return; hits++; const v = S.vehicles.find((q) => q.id === e.vehicle); says.push(`seed ${seed} +${(t - 40).toFixed(1)} s: ${v?.vclass}${v?.cop ? ' (cop)' : ''} at ${(e.own ?? e.speed).toFixed(1)} m/s`); }) as never);
    const hold = createCutsceneTrafficHold(sim as never); const a = { id: 'player', x: X, z: Z, vx: 0, vz: 0, radius: 1.2, kind: 'player' as const };
    // he arrives in his car, stands at the lights a moment, and gets out
    for (; t < 80; t += SIM_DT) { on = t > 40; if (on) { const w = t * 0.9; const nx = X + Math.sin(w) * 5, nz = Z + Math.sin(w * 0.6) * 5; a.vx = (nx - a.x) / SIM_DT; a.vz = (nz - a.z) / SIM_DT; a.x = nx; a.z = nz; } sim.setExternalActors(on ? [a] : []); if (held) hold.update(on ? { cx: X, cz: Z, r2: 256 } : null, SIM_DT); sim.setView(X, Z, 0, 1); sim.update(SIM_DT, { x: X, z: Z }); } }
  console.log(held ? 'held ring' : 'no ring  ', `${hits} hits in 8 x 40 s`, says.slice(0, 6).join(' | ')); }
