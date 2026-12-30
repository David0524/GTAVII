import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three/webgpu';
import { DROP, FallingSilk, HANG, HAUL, lengthOut, LOWEST, middle, YARDS } from '../src/world/streets/fallingSilk';
test('falling silk: never stretches, stays over the cars and off the wall, opens, hangs and goes in again', () => {
  for (const wind of [0, 0.5, 1]) for (let t = 0.2; t < DROP + HANG + HAUL - 0.5; t += 0.37) { const M = middle(t, wind), L = lengthOut(t); let sum = 0; for (let i = 1; i < M.length; i++) sum += Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1], M[i][2] - M[i - 1][2]); assert.ok(Math.abs(sum - L) < 0.02 * L + 1e-6, `${wind} ${t}: ${sum} of ${L}`); assert.ok(M.every((p) => p[0] > 0.05), 'through the wall'); }
  assert.equal(lengthOut(DROP + 1), YARDS); assert.ok(lengthOut(DROP + HANG + HAUL) < 1e-6);
  const s = new FallingSilk(); s.start({ x: 10, y: 13, z: 5, out: [0, 1], ground: 0.15 }); assert.ok(s.out && s.root.visible); let low = 99, steps = 0;
  while (s.out && steps++ < 2000) { s.update(1 / 30, 0.7); const p = (s.root.children[1] as THREE.Mesh).geometry.attributes.position; for (let i = 0; i < p.count; i++) { assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))); low = Math.min(low, p.getY(i)); } }
  assert.ok(!s.out && !s.root.visible && low >= 0.15 + LOWEST - 1e-4, `${low}`);
});
