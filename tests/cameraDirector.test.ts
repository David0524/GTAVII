import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { CameraDirector } from '../src/camera/CameraDirector';

test('the gameplay lens reaches the screen (sprint and aim FOV offsets)', () => {
  const cam = new THREE.PerspectiveCamera(60, 1.6), d = new CameraDirector(cam);
  d.gameplay.fov = 66; d.gameplay.position.set(1, 2, 3); d.update(1 / 60);
  assert.equal(cam.fov, 66); assert.deepEqual(cam.position.toArray(), [1, 2, 3]);
  assert.ok(Math.abs(cam.projectionMatrix.elements[5] - 1 / Math.tan(THREE.MathUtils.degToRad(33))) < 1e-6);
});

test('a hand-back blends to the live gameplay lens, not the one at acquire', () => {
  const cam = new THREE.PerspectiveCamera(60, 1.6), d = new CameraDirector(cam);
  d.gameplay.fov = 60; d.update(0);
  d.acquire('cine'); cam.fov = 30; d.gameplay.fov = 54; d.update(0.1);
  assert.equal(cam.fov, 30, 'the owner keeps its lens');
  d.release(1); d.update(0.5); assert.ok(cam.fov > 30 && cam.fov < 54);
  d.update(0.6); assert.equal(cam.fov, 54);
});

test('a lens on its way back from a scene is still landing: the HUD waits for it', () => {
  const d = new CameraDirector(new THREE.PerspectiveCamera(60, 1.6));
  d.acquire('cine'); assert.equal(d.landing, false); d.release(0.9); assert.equal(d.landing, true);
  d.update(0.5); assert.equal(d.landing, true); d.update(0.5); assert.equal(d.landing, false);
  d.acquire('cine'); d.release(0); assert.equal(d.landing, false, 'a cut has landed at once');
});
