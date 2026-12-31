import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { MOST, canLoop, writeRows } from '../src/render/lightLoop';

const rows = () => Array.from({ length: MOST * 4 }, () => new THREE.Vector4());
test('what goes into the loop: small lights only', () => {
  const shadowed = new THREE.SpotLight(), own = new THREE.SpotLight(), pic = new THREE.SpotLight(); shadowed.castShadow = true; (own as unknown as { colorNode: object }).colorNode = {}; pic.map = new THREE.Texture();
  assert.ok(canLoop(new THREE.PointLight())); assert.ok(canLoop(new THREE.SpotLight()));
  for (const l of [shadowed, own, pic, new THREE.DirectionalLight(), new THREE.HemisphereLight()]) assert.equal(canLoop(l), false, l.type);
});
test('a dark light takes no row; a spot has its cone, a point light shines all round', () => {
  const off = new THREE.PointLight(0xffffff, 0), p = new THREE.PointLight(0xffffff, 2, 9, 2), s = new THREE.SpotLight(0xffffff, 3, 20, 0.5, 0.4, 1.5), r = rows(); p.position.set(1, 2, 3); s.position.set(0, 5, 0); s.target.position.set(0, 0, 0); for (const l of [off, p, s, s.target]) l.updateMatrixWorld();
  assert.equal(writeRows([off, p, s], new THREE.Matrix4(), r), 2); assert.deepEqual(r[1].toArray(), [1, 2, 3, 9]); assert.equal(r[0].x, 2); assert.ok(r[3].y < -1, 'every angle is inside its cone');
  assert.deepEqual(r[5].toArray(), [0, 5, 0, 20]); assert.deepEqual(r[6].toArray(), [0, 1, 0, 1.5]); assert.ok(Math.abs(r[7].x - Math.cos(0.5)) < 1e-9 && Math.abs(r[7].y - Math.cos(0.3)) < 1e-9);
});
test('no more than the buffer holds', () => { assert.equal(writeRows(Array.from({ length: 40 }, () => new THREE.PointLight()), new THREE.Matrix4(), rows()), MOST); });
