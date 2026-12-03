import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Carriage, CARRIAGE_DIMS } from '../src/vehicles/carriage/Carriage';

/** a stand-in for a carriage-harnessed Horse: an Object3D with shaft tugs on its sides */
function mockHorse() {
  const object = new THREE.Group();
  const h = {
    object, traceTo: null as unknown, reinsTo: null as unknown,
    anchors() { object.updateMatrixWorld(true); return { tugL: object.localToWorld(new THREE.Vector3(-0.29, 1.2, -0.32)), tugR: object.localToWorld(new THREE.Vector3(0.29, 1.2, -0.32)) }; },
  };
  return h;
}

test('carriage hitches behind the horse, straight, with traces and reins set', () => {
  const h = mockHorse();
  const c = new Carriage({ seed: 1 });
  c.hitch(h as never);
  // the turntable sits behind the horse (the horse faces -z), and the body points the same way
  assert.ok(c.object.position.z > 1.6, `fifth wheel behind the hind legs: ${c.object.position.z}`);
  assert.ok(Math.abs(c.object.position.x) < 1e-6);
  assert.ok(Math.abs(c.object.rotation.y) < 1e-6);
  assert.ok(Array.isArray(h.traceTo) && (h.traceTo as unknown[]).length === 2);
  assert.ok(h.reinsTo instanceof THREE.Vector3);
});

test('wheels roll by the distance travelled; the rear axle trails at the wheelbase through a turn', () => {
  const h = mockHorse();
  const c = new Carriage({ seed: 1 });
  c.hitch(h as never);
  const wheelR = (c as unknown as { wheelsR: THREE.Object3D[] }).wheelsR[0];
  const start = wheelR.rotation.x;
  // 5 m straight ahead at 1.5 m/s
  for (let i = 0; i < 200; i++) { h.object.position.z -= 5 / 200; c.update(5 / 200 / 1.5); }
  assert.ok(Math.abs(Math.abs(wheelR.rotation.x - start) - 5 / CARRIAGE_DIMS.rr) < 0.02, 'rear wheel turned 5 m / r');
  // a quarter turn to the left, radius ~8 m
  for (let i = 0; i < 400; i++) {
    h.object.rotation.y += (Math.PI / 2) / 400;
    const y = h.object.rotation.y; h.object.position.x -= Math.sin(y) * 0.031; h.object.position.z -= Math.cos(y) * 0.031;
    c.update(0.02);
  }
  const rear = (c as unknown as { rear: THREE.Vector3 }).rear, kp = c.object.position;
  assert.ok(Math.abs(Math.hypot(rear.x - kp.x, rear.z - kp.z) - CARRIAGE_DIMS.wb) < 1e-6, 'wheelbase kept');
  // the body lags the horse through the turn and the front axle is turned toward it
  assert.ok(c.object.rotation.y < h.object.rotation.y && c.object.rotation.y > 0.5, `body yaw ${c.object.rotation.y}`);
  assert.ok(c.front.rotation.y > 0.02, `front axle turned ${c.front.rotation.y}`);
  c.dispose();
  assert.equal(h.traceTo, null);
});
