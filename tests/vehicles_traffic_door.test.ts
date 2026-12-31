import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createStaticCar } from '../src/vehicles/staticCar';
import { doorSwing } from '../src/vehicles/traffic';
import { DOOR_SWING, doorData, onDoor } from '../src/vehicles/doors';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';

(globalThis as Record<string, unknown>).document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }) }) };

test('a traffic cab\'s rear door swings about the same hinge as the near car\'s, and shuts again', () => {
  assert.equal(doorSwing(0), 0); assert.equal(doorSwing(0.5), 1); assert.equal(doorSwing(1), 0);
  const spec = MODEL_BY_ID.get('bancroft_cab')!, v = variantOf(spec, 0), g = getAsset(spec, v).lod0;
  const car = createStaticCar(new THREE.Scene(), 'bancroft_cab', { x: 0, y: 0, z: 0, yaw: 0 }, { merged: true, share: true, onGround: true });
  const mesh = car.object.getObjectByName('car') as THREE.Mesh, M = mesh.userData.partM as Float32Array;
  for (const seat of ['rearLeft', 'rearRight'] as const) {
    const d = doorData(spec, g).find((x) => x.seat === seat)!, side = d.side === 'left' ? -1 : 1, before = M.slice();
    assert.equal(car.door!(side, true, 1), true);
    const parts = [...Array(24).keys()].filter((i) => M.slice(i * 16, i * 16 + 16).some((x, k) => Math.abs(x - before[i * 16 + k]) > 1e-6));
    assert.equal(parts.length, 1, 'one part moves');
    const at = new THREE.Vector3(...d.handle).applyMatrix4(new THREE.Matrix4().fromArray(M, parts[0] * 16)), want = onDoor(d, d.handle, 1);
    want.forEach((w, k) => assert.ok(Math.abs(at.getComponent(k) - w) < 2e-3, `${seat} handle ${at.toArray()} against ${want}`));
    assert.ok(Math.abs(at.x) > Math.abs(d.handle[0]) + 0.5, 'outward'); assert.ok(DOOR_SWING > 1);
    car.door!(side, true, 0);
    before.forEach((x, k) => assert.ok(Math.abs(x - M[k]) < 1e-6, 'shut again'));
  }
  assert.equal(car.door!(1, true, 0.5), true);
  car.dispose();
});

test('an unmerged static car never draws the damage zones, so a trim gaining or losing them can\'t break its programs', () => {
  const spec = MODEL_BY_ID.get('bancroft_cab')!, a = getAsset(spec, variantOf(spec, 3));
  const car = createStaticCar(new THREE.Scene(), 'bancroft_cab', { x: 0, y: 0, z: 0, yaw: 0 }, { onGround: true, variant: 3 });
  a.lod0.body.setAttribute('dmgP0', a.lod0.body.getAttribute('position'));
  let n = 0; car.object.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) { n++; assert.ok(!g.getAttribute('dmgP0')); } });
  assert.ok(n > 8); a.lod0.body.deleteAttribute('dmgP0'); car.dispose();
});
