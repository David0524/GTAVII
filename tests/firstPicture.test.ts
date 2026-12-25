import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { FirstPicture } from '../src/engine/firstPicture';

const box = (name: string, x: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicNodeMaterial()); m.name = name; m.position.set(x, 0, z); m.updateMatrixWorld(true); return m; };
test('a picture waits for what is in the lens, and only for that', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 500), budget: { track?: Map<object, { frame: number; ok: boolean }> | null } = {};
  const room = new THREE.Group(), wall = box('room', 0, -5), behind = box('back wall', 0, 5), front = box('buildings', 2, -30), far = box('buildings', 2, -200), hidden = box('off', 0, -5); hidden.visible = false;
  room.add(wall, behind, hidden); scene.add(room, front, far, camera); scene.updateMatrixWorld(true);
  const P = new FirstPicture({ scene, camera, budget, now: () => 1 });
  assert.deepEqual(P.missing([room], false), ['room']); assert.deepEqual(P.missing([room], true), ['room']); // (the same view within a quarter of a second: the same list)
  budget.track!.get(wall)!.ok = true; assert.deepEqual(P.missing([room], false), []);
  camera.rotation.y = Math.PI; camera.updateMatrixWorld(true); assert.deepEqual(P.missing([room], true), ['back wall'], 'the lens turned: another list');
  camera.rotation.y = 0; camera.updateMatrixWorld(true); assert.deepEqual(P.missing([room], true), ['buildings'], 'the street within 60 m, not the far one');
  P.end(); assert.equal(budget.track, null);
});
