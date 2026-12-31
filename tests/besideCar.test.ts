/** A car pulling over to the curb, or changing lanes, doesn't slide over someone standing beside it (missions 2: a car through Teddy at Penn Station's cab line). */
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path';
import { Simulation } from '../src/sim/index.ts'; import { setTerrainData } from '../src/shared/terrain.ts';
const DATA = path.resolve(import.meta.dirname, '../public/data'), bin = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
test('nobody is swept from the side', async () => {
  setTerrainData(await bin('terrain.bin')); let inside = 0, near = 0; const ex: string[] = [];
  for (const [seed, x0, z0] of [[7, -596.5, -762], [1974, -596.5, -800], [23, -300, -812]] as const) {
    const sim = new Simulation({ seed, maxVehicles: 120, maxPeds: 60, fetchBinary: bin } as any); await sim.load(); sim.setClock(17 * 60); const C = (sim as any).core, N = C.net;
    // he stands in the parking lane, by the curb lane's edge: where one waits for a cab. A new place every 25 s
    const spots: number[][] = []; for (const l of N.lanesNear(x0, z0, 150, new Set()) as Set<number>) { const L = N.g.links[l]; if (L.kind !== 0 || L.laneIndex !== 0 || !(L.flags & 4) || N.len[l] < 40) continue; const p = L.pts, dx = p[2] - p[0], dz = p[3] - p[1], q = Math.hypot(dx, dz), a = Math.min(q, N.len[l]) * 0.6, lat = L.width / 2 + 0.35; spots.push([p[0] + dx / q * a - dz / q * lat, p[1] + dz / q * a + dx / q * lat]); }
    assert.ok(spots.length > 3);
    for (let k = 0; k < 30 * 300; k++) { const [x, z] = spots[Math.floor(k / 750) % spots.length], fresh = k % 750 < 60; sim.setExternalActors([{ id: 'player', x, z, vx: 0, vz: 0, radius: 0.4, kind: 'player' }]); sim.setView(x, z, 0, 1); sim.update(1 / 30, { x, z });
      if (fresh) continue; for (const v of C.vehicles) { if (!v.alive) continue; const rx = x - v.x, rz = z - v.z, f = Math.abs(rx * -Math.sin(v.yaw) + rz * -Math.cos(v.yaw)), s = Math.abs(rx * Math.cos(v.yaw) - rz * Math.sin(v.yaw)); if (f < v.len / 2 + 0.5 && s < v.wid / 2 + 1.5) near++; if (f < v.len / 2 && s < v.wid / 2 + 0.05) { inside++; if (ex.length < 8) ex.push(`${seed} t${(k / 30).toFixed(0)} ${v.kind}${v.id} ${v.state} v${v.v.toFixed(1)} lat${v.lat.toFixed(2)}>${v.latTarget.toFixed(2)} lc${v.lcT.toFixed(2)}`); } } }
  }
  console.log('beside', near, 'inside', inside, ex.join(' | ')); assert.ok(near > 200); assert.equal(inside, 0);
});
