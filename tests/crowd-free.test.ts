/** A template's vertices leave main memory only once they are on the card: a draw that was put off must not empty them (or the body never appears). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { freeShared } from '../src/characters/crowd/freeCpu';

test('a draw put off frees nothing; the first real one frees the shared vertices and leaves what is written every frame', () => {
  const geo = new THREE.BufferGeometry(), d = new THREE.InterleavedBuffer(new Float32Array(9 * 6).map((_, i) => i % 7), 6), own = new THREE.BufferAttribute(new Float32Array(12), 4);
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(d, 3, 0)); geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(d, 3, 3)); geo.setAttribute('iA', own);
  const mesh = new THREE.Mesh(geo), card = new Map<object, object>(), r = { backend: { has: (o: object) => card.has(o), get: (o: object) => card.get(o) } }, draw = () => (mesh.onAfterRender as (r: unknown) => void)(r); freeShared(mesh);
  draw(); draw(); assert.equal(d.array.length, 54, 'nothing on the card yet'); card.set(d, {}); draw(); assert.equal(d.array.length, 54, 'known, no buffer');
  card.set(d, { bufferGPU: {} }); draw(); assert.equal(d.array.length, 0); assert.equal(own.array.length, 12); assert.ok(geo.boundingSphere && Number.isFinite(geo.boundingSphere.radius) && geo.boundingBox); draw();
});
