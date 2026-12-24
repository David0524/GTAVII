import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { byteWeights, CrowdBatch, peopleTexture } from '../src/characters/crowd/crowdBatch';

const mesh = (n: number, k: number) => ({ pos: new Float32Array(n * 3).fill(k), nrm: new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? -1 : 0)), uv: new Float32Array(n * 2).fill(0.5), ji: new Float32Array(n * 4).fill(22), jw: new Float32Array(n * 4).map((_, i) => [0.335, 0.335, 0.33, 0][i % 4]), cut: new Float32Array(n).fill(k & 1), idx: Uint16Array.from({ length: n }, (_, i) => i) });

test('byte weights always add up to 1', () => {
  for (let k = 0; k < 500; k++) { const w = Float32Array.from({ length: 4 }, () => Math.random()), s = w.reduce((a, b) => a + b); const b = byteWeights(w.map((v) => v / s)); assert.equal(b.reduce((a, x) => a + x, 0), 255); }
});
test('the batch keeps each person\'s bones, hair flag and picture layer, and draws once per visible body', () => {
  const b = new CrowdBatch(8, 3 + 12, 3 + 12, new THREE.MeshBasicMaterial(), peopleTexture(8)); b.warm();
  const s = [b.addShape(mesh(6, 1), 7), b.addShape(mesh(6, 2), 200)], g = b.geometry.attributes;
  assert.deepEqual([g.cj.getComponent(3, 0) * 255, g.cl.array[3 * 4], g.cl.array[3 * 4 + 1]].map(Math.round), [22, 255, 7]);
  assert.deepEqual([g.cl.array[9 * 4], g.cl.array[9 * 4 + 1]], [0, 200]);
  assert.equal(g.normal.array[3 * 4 + 1], -127);
  let bytes = 0; for (const a of Object.values(g)) bytes += a.array.BYTES_PER_ELEMENT * a.itemSize; assert.equal(bytes, 32);
  b.begin(); for (const p of [1, 0, 1, 1]) b.push(s[p], 0, 0, 0, 0, 0, 0, 0, 1); b.commit();
  assert.equal(b.drawn.people, 4); assert.equal(b.drawn.shapes, 2); assert.equal(b.drawn.tris, 8);
});
