import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { AirShot } from '../src/world/AirShot';
test('fronts are whole from the air to the next cut, and never in play', () => {
  const s = new AirShot(), c = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 3000), at = (x: number, y: number, z: number, cine = true) => { c.position.set(x, y, z); c.lookAt(0, 10, 0); return s.view(cine, c, 0, 1 / 60); };
  assert.equal(at(90, 86, -230, false), null, 'play');
  const v = at(90, 86, -230); assert.ok(v && v.containsPoint(new THREE.Vector3(0, 10, 0)) && !v.containsPoint(new THREE.Vector3(180, 80, -460)), 'the view is the camera\'s');
  for (let y = 86, x = 90; y > 2; y -= 0.6, x -= 0.6) assert.ok(at(x, y, -230), 'the crane comes down: still whole');
  assert.equal(at(-4, 1.7, -142), null, 'the cut to the street'); assert.equal(at(-3.9, 1.7, -141.9), null);
  assert.ok(at(-4, 40, -100), 'a cut back up'); assert.equal(at(-4, 40, -100, false), null, 'the scene is over');
});
