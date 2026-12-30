import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { attachCastProp } from '../src/characters/props/castProps';
import { JOINTS } from '../src/characters/rig';
test('the key on its string hangs straight down however the hand is held (M31: it stood out of her wrist)', () => {
  const root = new THREE.Group(), bones = JOINTS.map(({ name: n }, i) => { const b = new THREE.Bone(); b.name = n; b.position.set(0.01 * (i % 5), 0.02, 0.013 * (i % 3)); root.add(b); return b; });
  const held = attachCastProp('key_on_string', bones, 'hand_r');
  for (const r of [[0, 0, 0], [1.2, 0.4, -2], [Math.PI, 0, 1]] as const) { root.rotation.set(...r); root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(held), s = box.getSize(new THREE.Vector3()); assert.ok(s.y > 0.15 && s.x < 0.04 && s.z < 0.04, `${s.x} ${s.y} ${s.z}`); }
});
