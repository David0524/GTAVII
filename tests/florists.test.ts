import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { floristFootprints, floristPlan, plantGeometry, KINDS, type Shop } from '../src/vegetation/Florists';

const shops: Shop[] = Array.from({ length: 20 }, (_, i) => ({ x: -691 + i * 4.11, z: i % 2 ? -421.15 : -439.67, n: [0, i % 2 ? -1 : 1], w: 4.11 }));
test('plants stand before their own shop, within 1.2 m of the wall, and never behind it', () => {
  const p = floristPlan(shops); assert.ok(p.length > 80 && p.length < 420, `${p.length}`); assert.deepEqual(p, floristPlan(shops));
  for (const q of p) assert.ok(shops.some((s) => { const d = (q.x - s.x) * s.n[0] + (q.z - s.z) * s.n[1], a = Math.abs((q.x - s.x) * s.n[1] - (q.z - s.z) * s.n[0]); return d > 0.25 && d < 1.2 && a < s.w / 2; }));
  assert.equal(floristPlan([{ ...shops[0], door: true }]).length, 0);
});
test('every plant is plant-sized, stands on the ground, and is light from afar', () => {
  KINDS.forEach((k, i) => { const a = plantGeometry(i, true), b = plantGeometry(i, false), box = new THREE.Box3().setFromBufferAttribute(a.attributes.position as THREE.BufferAttribute); assert.ok(Math.abs(box.min.y) < 0.06, `${k} foot ${box.min.y}`); assert.ok(box.max.y > 0.15 && box.max.y < 1.9, `${k} height ${box.max.y}`); const t = a.index!.count / 3, u = b.index!.count / 3; assert.ok(t < 6000 && (u < t * 0.5 || u < 700), `${k}: ${t} near, ${u} far`); for (const x of a.attributes.position.array) assert.ok(Number.isFinite(x)); });
});
test('footprints for walkers hold every pot', () => {
  const F = floristFootprints(shops), P = floristPlan(shops); assert.ok(F.length > 10 && F.length <= shops.length);
  for (const p of P) assert.ok(F.some((f) => { const dx = p.x - f.x, dz = p.z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw); return Math.abs(dx * c - dz * s) <= f.along && Math.abs(dx * s + dz * c) <= f.out; }), `(${p.x}, ${p.z})`);
  for (const f of F) assert.ok(f.out * 2 < 1.4, `${f.out * 2} m deep`);
});
