/** The on-foot camera stays out of the street's cars, which have no collider (mission play: the lens stood inside buses). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import RAPIER from '@dimforge/rapier3d-compat';
import { Physics } from '../src/physics/Physics';
import { GROUPS } from '../src/shared/physicsGroups';
import { ThirdPersonCamera } from '../src/camera/ThirdPersonCamera';
import { LensCars, type LensCar } from '../src/engine/lensCars';

const scene = async () => {
  const ph = await Physics.create(); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(60, 0.5, 60).setTranslation(0, -0.5, 0).setCollisionGroups(GROUPS.world)); ph.world.step();
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100), c = new ThirdPersonCamera(cam, null, ph), cars = new LensCars(); c.cars = cars; c.tune.swing = false; c.tune.recentre = false;
  return { cam, c, cars };
};
const inBus = (p: THREE.Vector3, b: LensCar) => { const s = Math.sin(b.yaw), k = Math.cos(b.yaw), X = p.x - b.x, Z = p.z - b.z; return Math.abs(X * k - Z * s) < 1.3 && Math.abs(X * s + Z * k) < 6 && p.y < 3.1; };

test('a bus standing behind him, at any angle: the lens stops in front of it', async () => {
  const { cam, c, cars } = await scene(), feet = { x: 0, y: 0, z: 0 };
  for (const yaw of [0, 0.6, Math.PI / 2, 2.4]) {
    const bus = { x: 0, y: 0, z: 7.5, yaw, vclass: 'bus' };
    c.snap(feet, 0); let near = 0; for (let i = 0; i < 90; i++) { cars.begin(); cars.add([bus], 0, 0); c.update(1 / 60, feet); assert.ok(!inBus(cam.position, bus), `yaw ${yaw}, frame ${i}: lens at ${cam.position.toArray().map((v) => v.toFixed(2))}`); near = cam.position.z; }
    assert.ok(near > 0.3, 'and it is still behind him');
  }
});

test('a bus driving past behind him: never inside it, no jump, and the arm comes out again', async () => {
  const { cam, c, cars } = await scene(), feet = { x: 0, y: 0, z: 0 }, bus = { x: 40, y: 0, z: 4.5, yaw: Math.PI / 2, vclass: 'bus', speed: 11 };
  c.snap(feet, 0); const run = (n: number, move: boolean) => { let jump = 0, was = cam.position.clone(); for (let i = 0; i < n; i++) { if (move) bus.x -= 11 / 60; cars.begin(); cars.add([bus], 0, 0); c.update(1 / 60, feet); assert.ok(!inBus(cam.position, bus), `bus at ${bus.x.toFixed(1)}, lens ${cam.position.toArray().map((v) => v.toFixed(2))}`); jump = Math.max(jump, cam.position.distanceTo(was)); was = cam.position.clone(); } return jump; };
  bus.x = 200; run(120, false); const full = cam.position.z; bus.x = 40;
  assert.ok(run(420, true) < 0.2, 'glides in and out'); run(180, false);
  assert.ok(Math.abs(cam.position.z - full) < 0.05, `back at full length (${cam.position.z.toFixed(2)} of ${full.toFixed(2)})`);
});

test('ordinary cars pass under the lens, and a car he stands in does not count', async () => {
  const { cam, c, cars } = await scene(), feet = { x: 0, y: 0, z: 0 }; c.snap(feet, 0); for (let i = 0; i < 60; i++) c.update(1 / 60, feet); const free = cam.position.z;
  for (let i = 0; i < 60; i++) { cars.begin(); cars.add([{ x: 0, y: 0, z: 0, yaw: 0, vclass: 'bus' }], 0, 0); c.update(1 / 60, feet); }
  assert.ok(Math.abs(cam.position.z - free) < 0.05); // stands in the bus
  for (const vclass of ['sedan', 'taxi', 'wagon', 'police']) for (let x = 12; x > -12; x -= 0.2) { cars.begin(); cars.add([{ x, y: 0, z: 5.5, yaw: Math.PI / 2, vclass, speed: 11 }], 0, 0); c.update(1 / 60, feet); assert.ok(Math.abs(cam.position.z - free) < 0.05, `${vclass} at ${x.toFixed(1)}`); }
  c.pitch = 0.3; for (let i = 0; i < 60; i++) { cars.begin(); cars.add([{ x: 0, y: 0, z: 5, yaw: Math.PI / 2, vclass: 'sedan' }], 0, 0); c.update(1 / 60, feet); } assert.ok(cam.position.z < 4, 'looking up, the lens is low, and the sedan stops it');
  cars.begin(); cars.add([{ x: 0, y: 0, z: 6, yaw: Math.PI / 2, vclass: 'bicycle' }, { x: 50, y: 0, z: 6, yaw: 0, vclass: 'bus' }], 0, 0); assert.equal(cars.count, 0);
});
