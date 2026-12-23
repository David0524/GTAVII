import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PreparedSpawns } from '../src/vehicles/prepare';

// a frame clock: prepare() calls in one frame share its staging budget; frame() steps to the next
let clock = 0;
performance.now = () => clock;
const frame = () => { clock += 16; };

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
  for (let i = 0; i < 3; i++, frame()) ps.prepare(world, scene, 'm', pose, 1);
  assert.equal(made, 1, 'built within the first calls, once');
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++, frame()) ready = ps.prepare(world, scene, 'm', pose, 1);
  assert.ok(ready, 'staged and ready');
  assert.ok(ps.take(world, scene, 'm', pose, 1), 'spawn takes the prepared car');
});

test('two prepared cars share one frame budget', () => {
  const cars: ReturnType<typeof fakeCar>[] = [];
  const ps = new PreparedSpawns(() => { const c = fakeCar(); cars.push(c); return c as never; });
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  const shown = () => cars.reduce((n, c) => n + c.object.children.filter((m) => m.visible).length, 0);
  frame(); ps.prepare(world, scene, 'a', pose); ps.prepare(world, scene, 'b', pose); // same frame
  assert.equal(shown(), 2, 'two render objects switched on across both cars');
});

test('prepare builds the frame after a bake that did work', () => {
  let made = 0;
  const ps = new PreparedSpawns(() => { made++; return fakeCar() as never; }, () => (function* (): Generator<void | 'wait', void> { yield; yield; })());
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  ps.prepare(world, scene, 'm', pose, 1); frame();
  assert.equal(made, 0, 'the bake call does not also build');
  ps.prepare(world, scene, 'm', pose, 1);
  assert.equal(made, 1);
});

test('a staged car stays drawn until every shadow cascade has drawn it', () => {
  const car = fakeCar();
  car.object.children.forEach((m) => { m.castShadow = true; });
  const ps = new PreparedSpawns(() => car as never);
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  const near = new THREE.OrthographicCamera(), far = new THREE.OrthographicCamera();
  // the near cascade draws every frame; the cached far one only on frame 60
  const shadowPass = (f: number) => car.object.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh || !o.visible || !car.object.visible) return;
    o.onBeforeShadow(null as never, o, null as never, near, null as never, null as never, null as never);
    if (f === 60) o.onBeforeShadow(null as never, o, null as never, far, null as never, null as never, null as never);
  });
  let hiddenAt = -1;
  for (let f = 0; f < 400 && hiddenAt < 0; f++, frame()) { ps.prepare(world, scene, 'm', pose); shadowPass(f); if (f > 5 && !car.object.visible) hiddenAt = f; }
  assert.ok(hiddenAt > 60 + 100, `kept drawn past the far cascade's refresh (hidden at ${hiddenAt})`);
  const v = ps.take(world, scene, 'm', pose)!;
  assert.ok(!Object.prototype.hasOwnProperty.call(v.object.children[0], 'onBeforeShadow'), 'shadow hook removed on take');
});

test('without shadows a staged car hides after its settle ticks', () => {
  const car = fakeCar();
  const ps = new PreparedSpawns(() => car as never);
  const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
  let ready = false;
  for (let i = 0; i < 20 && !ready; i++, frame()) ready = ps.prepare(world, scene, 'n', pose);
  assert.ok(ready);
  assert.equal(car.object.visible, false);
});

test('with the engine shadow warm-up, a staged car is queued to it and hides after settling', async () => {
  const { setVehicleShadowWarm } = await import('../src/vehicles/prepare');
  const queued: THREE.Object3D[] = [];
  setVehicleShadowWarm((r) => queued.push(r));
  try {
    const car = fakeCar();
    car.object.children.forEach((m) => { m.castShadow = true; });
    const ps = new PreparedSpawns(() => car as never);
    const world = {} as never, scene = new THREE.Scene(), pose = { x: 0, y: 0, z: 0, yaw: 0 };
    let ready = false;
    for (let i = 0; i < 20 && !ready; i++, frame()) ready = ps.prepare(world, scene, 'w', pose);
    assert.ok(ready);
    assert.deepEqual(queued, [car.object]);
    assert.equal(car.object.visible, false);
  } finally { setVehicleShadowWarm(null); }
});
