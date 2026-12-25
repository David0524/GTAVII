import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CityEdge, INSIDE, laneSpot, type Spot } from '../src/engine/cityEdge';
import { EDGE, PLAYABLE_ANNEX, PLAYABLE_CORE, edgeDistance, inwardDirection } from '../src/shared/bounds';
import { inModelled } from '../src/shared/geo';
import { readLaneGraph } from '../src/sim/laneFormat';
import { Network } from '../src/sim/network';

const C = PLAYABLE_CORE, A = PLAYABLE_ANNEX;
/** out of the city on every side, from 60 m inside: [x, z, dx, dz] */
const WAYS: [string, number, number, number, number][] = [['north', -607, C.minZ + 60, 0, -1], ['south', -607, C.maxZ - 60, 0, 1], ['west', C.minX + 60, -907, -1, 0], ['east', C.maxX - 60, -907, 1, 0], ['the annex, north', 330, A.minZ + 60, 0, -1], ['the annex, east', A.maxX - 60, -1547, 1, 0]];

for (const [name, x0, z0, dx, dz] of WAYS) for (const [how, v, dt] of [['on foot', 6, 1 / 60], ['driving flat out', 50, 1 / 60], ['driving flat out at 5 pictures a second', 50, 1 / 5]] as const) test(`${name}, ${how}: he says so at the line and is turned back while the street is still solid`, () => {
  const e = new CityEdge(); let x = x0, z = z0, said = 0, seen = null;
  const yaw = Math.atan2(-dx, -dz);
  for (let i = 0; i < 20000 && !seen; i++) { x += dx * v * dt; z += dz * v * dt; const r = e.frame({ x, y: 0, z, yaw }, 0, true, v > 10, dt); if (r === 'say') said++; else if (r) seen = r; assert.ok(inModelled(x, z), `past the solid city at ${x}, ${z}`); }
  assert.equal(seen, 'turn'); assert.equal(said, 1); assert.ok(edgeDistance(x, z) <= EDGE.RESET);
  const b = e.back({ x, z }, 'turn')!; assert.ok(edgeDistance(b.x, b.z) >= INSIDE); assert.ok(Math.hypot(b.x - x, b.z - z) > 40, 'far enough that the picture cuts');
  assert.ok(-Math.sin(b.yaw) * -dx + -Math.cos(b.yaw) * -dz > 0.9, 'facing back');
});
test('a falling car comes back to where it last stood well, as it stood', () => {
  const e = new CityEdge();
  for (let i = 0; i < 20; i++) assert.equal(e.frame({ x: -600, y: 0.2, z: -600 - i * 5, yaw: 0.3 }, 0, true, true, 0.1), null);
  assert.equal(e.frame({ x: -600, y: -4.9, z: -705, yaw: 0.3 }, 0, false, true, 0.1), null);
  assert.equal(e.frame({ x: -600, y: -5.1, z: -706, yaw: 0.3 }, 0, false, true, 0.1), 'fall');
  assert.deepEqual(e.back({ x: -600, z: -706 }, 'fall'), { x: -600, z: -695, yaw: 0.3 });
  assert.deepEqual(e.back({ x: -600, z: -706 }, 'fall', (s) => Math.hypot(s.x + 600, s.z + 695) > 5.5), { x: -600, z: -685, yaw: 0.3 }, 'not on top of somebody');
  assert.equal(e.back({ x: -100, z: 0 }, 'fall'), null, 'not across the city'); e.forget(); assert.equal(e.back({ x: -600, z: -706 }, 'fall'), null);
});
test('every way out has a lane near by, inside the line, that does not lead out again', () => {
  const buf = readFileSync('public/data/lanes.bin'), net = new Network(readLaneGraph(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer));
  for (let k = 0; k < 60; k++) for (const [name, , , dx, dz] of WAYS.slice(0, 4)) {
    const x = dx ? (dx < 0 ? C.minX - 50 : C.maxX + 50) : C.minX + 20 + (k / 60) * (C.maxX - C.minX - 40), z = dz ? (dz < 0 ? C.minZ - 50 : C.maxZ + 50) : C.minZ + 20 + (k / 60) * (C.maxZ - C.minZ - 40);
    if (edgeDistance(x, z) > EDGE.RESET) continue; // (that is the annex)
    const s: Spot | null = laneSpot(net, x, z, true); assert.ok(s, `${name} ${x}, ${z}`);
    const [nx, nz] = inwardDirection(x, z); assert.ok(edgeDistance(s.x, s.z) >= INSIDE); assert.ok(-Math.sin(s.yaw) * nx - Math.cos(s.yaw) * nz > -0.31, `${name} at ${x | 0}, ${z | 0}: leads out again`);
    assert.ok(Math.hypot(s.x - x, s.z - z) < 220);
  }
});
