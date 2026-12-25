import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { FreightTrain, RAIL_CARS, buildRailCar, highLineTrack } from '../src/vehicles/rail/FreightTrain';

test('rail cars sit on the rail, inside the deck, few triangles', () => {
  for (const k of Object.keys(RAIL_CARS) as (keyof typeof RAIL_CARS)[]) {
    const g = buildRailCar(k); g.computeBoundingBox(); const b = g.boundingBox!;
    assert.ok(Math.abs(b.min.y) < 0.02, `${k} foot ${b.min.y}`); assert.ok(b.max.y < 4.9 && b.max.x < 1.65, `${k} ${b.max.x} ${b.max.y}`);
    assert.ok(Math.abs(b.max.z - b.min.z - RAIL_CARS[k].over) < 0.8, `${k} length ${b.max.z - b.min.z}`); assert.ok(g.index!.count / 3 < 3500, `${k} ${g.index!.count / 3}`);
  }
});
test('a train comes, crosses nose first with its cars coupled, and is gone', () => {
  const scene = new THREE.Scene(), t = new FreightTrain(scene, { track: highLineTrack(0), every: 50 });
  for (let i = 0; i < 60; i++) t.update(0);
  assert.equal(t.running, false); t.call(120); t.update(0.1);
  const cars = t.object.children, shown = cars.filter((m) => m.visible); assert.equal(shown.length, 5); assert.equal(t.object.visible, true);
  for (let i = 1; i < 5; i++) { const d = cars[i].position.distanceTo(cars[i - 1].position); assert.ok(d > 11 && d < 14, `gap ${d}`); }
  const nose = new THREE.Vector3(0, 0, -1).applyQuaternion(cars[0].quaternion), p = cars[0].position.clone(); t.update(1);
  const v = cars[0].position.clone().sub(p); assert.ok(v.normalize().dot(nose) > 0.98); assert.ok(t.center());
  for (let i = 0; i < 400 && t.running; i++) t.update(1);
  assert.equal(t.running, false); assert.equal(t.object.visible, false); t.dispose();
});
