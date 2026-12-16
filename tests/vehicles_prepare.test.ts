import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PreparedSpawns } from '../src/vehicles/prepare';

/** A stand-in Vehicle: one mesh, no physics. */
function fakeCar() {
  const object = new THREE.Object3D();
  for (let i = 0; i < 6; i++) object.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()));
  return { object, body: { setEnabled() {} }, pendingDents: 0, prefetchHero: () => Promise.resolve(), setHero: () => false, setPose() {}, dispose() {} };
}

test('prepare builds the car when its damage morphs are already baked', () => {
  let made = 0;
  // the asset is morphed already: the bake finishes on its first step, every time it is asked for
  const ps = new PreparedSpawns(() => { made++; return fakeCar() as never; }, () => (function* (): Generator<void | 'wait', void> { /* nothing to bake */ })());
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  for (let i = 0; i < 3; i++) ps.prepare(world, scene, 'm', pose, 1);
  assert.equal(made, 1, 'built within the first calls, once');
  let ready = false;
  for (let i = 0; i < 20 && !ready; i++) ready = ps.prepare(world, scene, 'm', pose, 1);
  assert.ok(ready, 'staged and ready');
  assert.ok(ps.take(world, scene, 'm', pose, 1), 'spawn takes the prepared car');
});

test('prepare builds the frame after a bake that did work', () => {
  let made = 0;
  const ps = new PreparedSpawns(() => { made++; return fakeCar() as never; }, () => (function* (): Generator<void | 'wait', void> { yield; yield; })());
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  ps.prepare(world, scene, 'm', pose, 1);
  assert.equal(made, 0, 'the bake call does not also build');
  ps.prepare(world, scene, 'm', pose, 1);
  assert.equal(made, 1);
});
