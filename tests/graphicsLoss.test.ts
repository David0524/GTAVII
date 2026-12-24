import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { applyLoss, webgl2AfterLoss } from '../src/engine/graphicsLoss';
import { limitsToRequest } from '../src/engine/renderer';
import { objectVertexBuffers, packVertexBuffers, vertexBufferCount } from '../src/render/vertexBuffers';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

test('lost during boot: one reload on WebGL2, then the card', () => {
  const s = store();
  assert.equal(webgl2AfterLoss(s), false);
  assert.equal(applyLoss('boot', s), 'reload');
  assert.equal(webgl2AfterLoss(s), true);
  assert.equal(applyLoss('boot', s), 'card', 'no loop');
});
test('lost on the date card: the card, and WebGL2 on its reload; lost in play: the card, WebGPU stays', () => {
  const a = store(); assert.equal(applyLoss('opening', a), 'card'); assert.equal(webgl2AfterLoss(a), true);
  const b = store(); assert.equal(applyLoss('play', b), 'card'); assert.equal(webgl2AfterLoss(b), false);
});
test('no session storage: never a reload that could loop', () => {
  assert.equal(applyLoss('boot', null), 'card');
  assert.equal(applyLoss('boot', { getItem: () => null, setItem: () => { throw new Error('full'); } }), 'card');
});
test('limits are asked for only above the defaults', () => {
  assert.deepEqual(limitsToRequest({ maxInterStageShaderVariables: 28, maxVertexBuffers: 8 }), { maxInterStageShaderVariables: 28 });
  assert.deepEqual(limitsToRequest(undefined), {});
});
test('an instanced mesh leaves room for its matrices, colours and last frame\'s matrices', () => {
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < 7; i++) g.setAttribute(`a${i}`, new THREE.BufferAttribute(new Float32Array(9), 3));
  const m = new THREE.InstancedMesh(g, undefined, 2);
  assert.equal(packVertexBuffers(g, 8), false, 'fits on its own');
  assert.equal(objectVertexBuffers(m, true), 2);
  assert.equal(packVertexBuffers(g, 8 - objectVertexBuffers(m, true)), true, 're-checked against the tighter limit');
  assert.ok(vertexBufferCount(g) + 2 <= 8);
});
