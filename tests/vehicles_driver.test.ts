import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { driverGeometry, DriverFigures, SITTING } from '../src/vehicles/driverFigure';

test('a seated adult: right size, faces forward, hands at the wheel', () => {
  const g = driverGeometry(); g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(Math.abs(b.max.y - SITTING) < 0.03, `top ${b.max.y}`); assert.ok(b.max.x - b.min.x < 0.66 && b.max.x - b.min.x > 0.45);
  const p = g.getAttribute('position'), k = g.getAttribute('part'); let hand = 0;
  for (let i = 0; i < p.count; i++) { assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))); if (k.getX(i) === 1 && p.getZ(i) < -0.33 && p.getY(i) > 0.2) hand++; }
  assert.ok(hand > 20); assert.ok(p.count / 3 < 5000, `${p.count / 3} triangles`);
});
test('figures: under the headliner, in one mesh, never more than there is room for', () => {
  const f = new DriverFigures(2); f.begin(); for (let i = 0; i < 4; i++) f.add(i, 0.5, 0, 0, 0.8, 0, 0.3); f.end();
  assert.equal(f.mesh.count, 2); const m = new THREE.Matrix4(); f.mesh.getMatrixAt(0, m);
  assert.ok(SITTING * m.getMaxScaleOnAxis() < 0.8); f.begin(); f.end(); assert.equal(f.mesh.visible, false); f.dispose();
});
test('the material leaves the instance placement alone', () => {
  const f = new DriverFigures(1); assert.equal((f.mesh.material as THREE.MeshStandardNodeMaterial).positionNode, null); f.dispose();
});
test('cabs: every one yellow, no two in a row the same', async () => {
  const { variantOf } = await import('../src/vehicles/assets'); const { MODEL_BY_ID } = await import('../src/vehicles/models');
  const spec = [...MODEL_BY_ID.values()].find((m) => m.cls === 'taxi')!, paints = Array.from({ length: 12 }, (_, k) => variantOf(spec, k).paint);
  for (const p of paints) { const r = p >> 16, g = (p >> 8) & 255, b = p & 255; assert.ok(r > g && g > b * 1.6, p.toString(16)); }
  assert.ok(new Set(paints).size >= 11);
});
