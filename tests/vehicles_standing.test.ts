import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { MODELS } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';

/** A minute of standing with these pedals, on a road that climbs `slope` (radians) along z; how far the car has gone, and how far after a shove. */
async function stand(id: string, input: { brake?: number; handbrake?: boolean }, slope = 0, yaw = 0) {
  const RAPIER = (await import('../src/vehicles/rapier')).default; await RAPIER.init();
  const { VehiclePhysics } = await import('../src/vehicles/physics');
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), spec = MODELS.find((m) => m.id === id)!, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), slope);
  world.createCollider(RAPIER.ColliderDesc.cuboid(60, 0.5, 60).setTranslation(0, -0.5, 0).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  const car = new VehiclePhysics(world, spec, getAsset(spec, variantOf(spec, 3)).lod0, { x: 0, y: 0.35, z: 0, yaw }); car.mods.engineOn = false;
  Object.assign(car.input, { throttle: 0, steer: 0, brake: 0, handbrake: false }, input);
  const run = (s: number) => { for (let k = 0; k < s * 60; k++) { car.step(1 / 60); world.timestep = 1 / 60; world.step(); } }, at = () => { const t = car.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); };
  run(3); const a = at(); run(60); const b = at(), crept = Math.hypot(b.x - a.x, b.z - a.z);
  car.body.applyImpulse({ x: 0, y: -car.mass * 0.4, z: 0 }, true); let dip = 0; for (let k = 0; k < 30; k++) { run(1 / 60); dip = Math.max(dip, b.y - at().y); }
  car.body.applyImpulse({ x: car.mass * 3 * Math.sin(yaw), y: 0, z: car.mass * 3 * Math.cos(yaw) }, true); run(4); const c = at();
  return { crept, dip, shoved: Math.hypot(c.x - b.x, c.z - b.z) };
}

test('a car left with its handbrake on, or held on the brake, stays where it stands', async () => {
  for (const [id, input, slope, yaw] of [['bancroft', { handbrake: true }, 0, 0], ['bancroft_cab', { handbrake: true, brake: 1 }, 0, 0.7], ['bancroft_cab', { brake: 0.4 }, 0, 0], ['bancroft', { handbrake: true }, 0.05, 0], ['bancroft', { handbrake: true }, 0.05, 1.57], ['b60', { handbrake: true }, 0, 0]] as const) {
    const r = await stand(id, input, slope, yaw), what = `${id} ${JSON.stringify(input)} slope ${slope} yaw ${yaw}: crept ${(r.crept * 100).toFixed(1)} cm, dips ${(r.dip * 100).toFixed(1)} cm, shoved ${r.shoved.toFixed(2)} m`;
    console.log(what);
    assert.ok(r.crept < 0.02, what); assert.ok(r.dip > 0.01, what); assert.ok(r.shoved > 0.05, what);
  }
});
