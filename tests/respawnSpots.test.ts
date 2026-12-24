import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Simulation } from '../src/sim/index';
import { HOSPITALS } from '../src/gameplay/outcomes';
import { edgeDistance } from '../src/shared/bounds';
import { PRECINCTS } from '../src/gameplay/data/defaults';

// Playtest: he died, woke in the middle of Ninth Avenue and a car took 45 health.
type Street = { n: string; w: number; p: number[] };
const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as Street[];
/** metres outside the nearest kerb (negative: in the roadway) */
const kerb = (x: number, z: number) => { let best = Infinity; for (const s of streets) for (let i = 2; i < s.p.length; i += 2) {
  const ax = s.p[i - 2], az = s.p[i - 1], dx = s.p[i] - ax, dz = s.p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - s.w / 2); } return best; };

test('after a hospital or an arrest he stands on a sidewalk, not in the road', async () => {
  const sim = new Simulation({ seed: 1974, maxVehicles: 1, maxPeds: 1, fetchBinary: async (n: string) => { const b = fs.readFileSync('public/data/' + n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; } });
  await sim.load();
  for (const [name, x, z] of [...HOSPITALS.map((h) => [h.name, h.x, h.z] as const), ...PRECINCTS.map((p) => [p.name, p.station[0], p.station[1]] as const)]) {
    const at = sim.sidewalkSpot(x, z) ?? sim.sidewalkSpot(x, z, 400); assert.ok(at, `${name}: a sidewalk`); // as main.ts respawnAt
    assert.ok(edgeDistance(at.x, at.z) > 0, `${name}: inside the playable city`);
    assert.ok(kerb(at.x, at.z) > 0.3, `${name}: ${kerb(at.x, at.z).toFixed(1)} m from the kerb at ${at.x.toFixed(0)}, ${at.z.toFixed(0)}`);
  }
});
