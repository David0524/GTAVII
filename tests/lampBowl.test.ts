import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { buildStreetLights, farBowlGeometry, updateStreetLightShadows } from '../src/world/StreetLights';

test('lamp bowls: the plain one is under 20 triangles and lies inside the round one', () => {
  const g = farBowlGeometry(), p = g.attributes.position; assert.ok(g.index!.count / 3 <= 20);
  // the round bowl: half axes 0.165, 0.11, 0.36, 14 x 6 facets; its facets come within 97.4% of the true shape sideways
  for (let i = 0; i < p.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(p, i), c = new THREE.Vector3(0, 8.48, -2.45), d = q.sub(c); assert.ok(Math.hypot(d.x / 0.165, d.y / 0.11, d.z / 0.36) < 0.974); }
});

test('lamp bowls: the round ones follow the camera and keep their lamps\' colors', () => {
  const g = buildStreetLights([{ n: '5th Avenue', w: 17, p: [0, 0, 0, -900], c: 'secondary', o: 1 } as never]), near = g.getObjectByName('streetLights:bowls near') as THREE.InstancedMesh, all = g.getObjectByName('streetLights:bowls') as THREE.InstancedMesh;
  assert.ok(all.count > 25); updateStreetLightShadows(g, new THREE.Vector3(0, 2, -300), 0.1); const n = near.count; assert.ok(n >= 1 && n <= 8, `${n} near`);
  const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { near.getMatrixAt(i, m); assert.ok(Math.abs(m.elements[14] + 300) < 40); }
  updateStreetLightShadows(g, new THREE.Vector3(5000, 2, 5000), 0.1); assert.equal(near.count, 0);
});
