import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simAgentPort } from '../integration/simAdapter';

/** perf (12-16): snapshots are reused in place, not rebuilt per call; values stay current and dropped peds are evicted */
test('sim agent port: snapshots are reused in place, current on every read, and dropped peds evicted', () => {
  const peds: any[] = [{ id: 1, x: 0, y: 0, z: 0, yaw: 0, state: 'walk', nerve: 0.5 }, { id: 2, x: 5, y: 0, z: 5, yaw: 1, state: 'walk', nerve: 0.2 }];
  const sim: any = { get peds() { return peds; }, setGoal() {}, on() {}, emit() {} };
  const port = simAgentPort(sim);
  const a = [...port.peds()], a1 = a[0];
  assert.equal(a1.id, 'ped:1'); assert.equal(a.length, 2);
  peds[0].x = 3; peds[0].state = 'dead';
  const b = [...port.peds()];
  assert.equal(b[0], a1, 'the same snapshot object');
  assert.equal(b[0].x, 3); assert.equal(b[0].alive, false, 'refreshed on read');
  assert.equal(port.ped('ped:2'), b[1]); assert.equal(port.ped('2')!.nerve, 0.2);
  // nested peds() inside a loop keeps the outer array intact
  let n = 0; for (const _ of port.peds()) { port.peds(); n++; } assert.equal(n, 2);
  peds.splice(0, 1);
  assert.equal(port.ped('ped:1'), undefined, 'a ped the sim dropped is gone');
  assert.deepEqual([...port.peds()].map((q) => q.id), ['ped:2']);
});
