import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { packVertexBuffers, vertexBufferCount } from '../src/render/vertexBuffers';

test('a character-like geometry over 8 vertex buffers is interleaved to fit, values and integer attributes intact', () => {
  const g = new THREE.BoxGeometry();
  const n = g.attributes.position.count;
  for (const [name, k] of [['uv1', 3], ['cA', 3], ['cB', 3], ['m0', 4], ['m1', 4], ['slot', 1], ['skinWeight', 4]] as const) {
    const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) a[i] = i * 0.5 + k; g.setAttribute(name, new THREE.BufferAttribute(a, k));
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).fill(3), 4));
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(16), 4); inst.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', inst);
  const before = Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize))]));
  assert.equal(vertexBufferCount(g), 12);
  assert.ok(packVertexBuffers(g as never, 8));
  assert.ok(vertexBufferCount(g) <= 8, String(vertexBufferCount(g)));
  assert.equal(g.attributes.skinIndex, g.getAttribute('skinIndex')); // untouched integer attribute
  assert.ok((g.attributes.skinIndex as THREE.BufferAttribute).array instanceof Uint16Array);
  assert.equal(g.attributes.iA, inst); // instanced attribute untouched (the crowd rewrites it every frame)
  for (const [k, vals] of Object.entries(before)) {
    const a = g.attributes[k];
    vals.forEach((v, i) => assert.equal(a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize), v, k));
  }
  assert.equal(packVertexBuffers(g as never, 8), false); // once only
});

test('geometry within the limit is left alone', () => {
  const g = new THREE.BoxGeometry();
  assert.equal(packVertexBuffers(g as never, 8), false);
  assert.ok(!(g.attributes.position as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute);
});
