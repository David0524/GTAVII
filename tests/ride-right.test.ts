// rideFrame's rein hands: right = fwd × up (three.js, +y up). fwd +z → right -x; the left hand's grip is left of the
// right hand's (oversight: forearms crossed on the real Horse with the old sign).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { rightOf } from '../src/characters/Character';

test('rightOf: fwd +z → -x, and matches fwd × up for any heading', () => {
  const r = rightOf({ x: 0, z: 1 });
  assert.ok(Math.abs(r.x + 1) < 1e-9 && Math.abs(r.z) < 1e-9, `got ${r.x}, ${r.z}`);
  for (let a = 0; a < Math.PI * 2; a += 0.37) {
    const f = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), c = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0));
    assert.ok(rightOf(f).distanceTo(c) < 1e-9, `heading ${a}`);
  }
});
