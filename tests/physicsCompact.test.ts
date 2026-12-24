import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { compactPieces } from '../src/physics/Physics';

const tri = (v: Float32Array, i: ArrayLike<number>, t: number) => [0, 1, 2].map((k) => [v[i[t * 3 + k] * 3], v[i[t * 3 + k] * 3 + 1], v[i[t * 3 + k] * 3 + 2]].map((q) => +q.toFixed(3)).join(',')).join('|');

test('a box welds 24 render vertices to 8, keeps its 12 triangles, in world coordinates', () => {
  const g = new THREE.BoxGeometry(2, 3, 4).translate(5, 1.5, -7);
  const p = compactPieces(g.attributes.position.array, g.index!.array, 100, -200, 6000);
  assert.equal(p.length, 1); assert.equal(p[0].v.length / 3, 8); assert.equal(p[0].i.length, 36);
  const src = new Float32Array(g.attributes.position.array); for (let k = 0; k < src.length; k += 3) { src[k] += 100; src[k + 2] -= 200; }
  for (let t = 0; t < 12; t++) assert.equal(tri(p[0].v, p[0].i, t), tri(src, g.index!.array, t));
});

test('pieces split at the triangle budget with 16-bit indices, and collapsed triangles drop', () => {
  const g = new THREE.PlaneGeometry(100, 100, 120, 120);   // 28,800 triangles
  const p = compactPieces(g.attributes.position.array, g.index!.array, 0, 0, 6000);
  assert.equal(p.length, 5); assert.equal(p.reduce((n, q) => n + q.i.length / 3, 0), 28800);
  for (const q of p) { assert.ok(q.i instanceof Uint16Array); assert.ok(Math.max(...q.i) < q.v.length / 3); }
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 1.001, 0, 0.001, 0, 0, 1]);   // vertex 2 welds onto vertex 1 at 1 cm
  const r = compactPieces(pos, [0, 1, 2, 0, 1, 3], 0, 0, 6000);
  assert.equal(r[0].i.length, 3);
});

test('sync with nowR 0 builds nothing at once; pump compacts, builds, and frees the render parts for World', async () => {
  const { Physics } = await import('../src/physics/Physics');
  const p = await Physics.create();
  const g = new THREE.BoxGeometry(20, 2, 20).translate(0, -1, 0);
  p.addChunk({ key: '0_0', ox: 0, oz: 0, parts: [g] });
  p.sync(0, 0, 200, 0);
  assert.equal(p.stats.colliders, 0); assert.equal(p.readyAround(0, 0, 200), false);
  for (let k = 0; k < 20 && !p.readyAround(0, 0, 200); k++) p.pump(8);
  assert.equal(p.readyAround(0, 0, 200), true);
  assert.equal(g.userData.physicsCopied, true);
  p.world.step();   // Rapier's query structure updates on a step
  assert.ok(Math.abs(p.ray(0, 5, 0, 0, -1, 0, 10)! - 5) < 1e-3);   // the reused ray, against a collider whose JS shape was cleared
  p.sync(0, 0, 200, 40);   // default path: nothing left to build, the ray still hits
  assert.ok(Math.abs(p.ray(3, 5, 3, 0, -1, 0, 10)! - 5) < 1e-3);
});

test('a street the map has and that is not loaded yet is not ready: nobody is let go over it', async () => {
  const { Physics } = await import('../src/physics/Physics'); const p = await Physics.create(); p.expect([{ i: 0, j: 0, key: '0_0' }, { i: 5, j: 0, key: '5_0' }]);
  assert.equal(p.readyAround(100, 100, 200), false, 'not even asked for'); assert.equal(p.readyAround(-900, 100, 200), true, 'off the map there is nothing to wait for');
  p.addChunk({ key: '0_0', ox: 100, oz: 100, parts: [new THREE.BoxGeometry(200, 2, 200).translate(0, -1, 0)] }); p.sync(100, 100, 200, 0); assert.equal(p.readyAround(100, 100, 200), false, 'loaded, not built');
  for (let k = 0; k < 20 && !p.readyAround(100, 100, 200); k++) p.pump(8); assert.equal(p.readyAround(100, 100, 200), true); assert.equal(p.readyAround(1100, 100, 200), false);
});
