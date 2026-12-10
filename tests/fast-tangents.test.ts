import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { fastTangents } from '../src/characters/render/tangents';

// fastTangents must reproduce BufferGeometry.computeTangents bit for bit (the head's tangent frame feeds the iris parallax and the normal map)
test('fastTangents matches three computeTangents exactly', () => {
  let s = 7; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (const detail of [8, 32]) {
    const g = new THREE.SphereGeometry(1, detail, detail);
    const P = g.attributes.position.array as Float32Array; for (let i = 0; i < P.length; i++) P[i] += (rnd() - 0.5) * 0.05;
    const U = g.attributes.uv.array as Float32Array; for (let i = 0; i < U.length; i++) U[i] += (rnd() - 0.5) * 0.01;
    g.computeVertexNormals();
    const a = g.clone(), b = g.clone();
    a.computeTangents(); fastTangents(b);
    assert.deepEqual(Array.from(b.attributes.tangent.array), Array.from(a.attributes.tangent.array));
  }
});
