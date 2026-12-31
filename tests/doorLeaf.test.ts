import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leafRay } from '../src/interiors/runtime/leaf';
test('a leaf that stands open is in the way of a look, shut it lies in its wall', () => {
  const from = { x: 0.45, y: 1.5, z: -2 }, on = { x: 0, y: 0, z: 1 }, h: [number, number, number] = [0, 0, 0];
  assert.ok(Math.abs(leafRay(h, 0.9, 2.05, 0, from, on, 4)! - 2) < 1e-9, 'shut: across the doorway'); assert.equal(leafRay(h, 0.9, 2.05, Math.PI / 2, from, on, 4), null, 'open: along the look');
  const side = { x: 2, y: 1.5, z: -0.5 }, west = { x: -1, y: 0, z: 0 }; assert.ok(Math.abs(leafRay(h, 0.9, 2.05, Math.PI / 2, side, west, 4)! - 2) < 1e-9, 'open, seen from the side');
  assert.equal(leafRay(h, 0.9, 2.05, Math.PI / 2, side, west, 1.9), null, 'beyond the face looked for'); assert.equal(leafRay(h, 0.9, 2.05, Math.PI / 2, { ...side, y: 2.2 }, west, 4), null, 'over it'); assert.equal(leafRay(h, 0.9, 2.05, Math.PI / 2, { ...side, z: -1.1 }, west, 4), null, 'past its edge');
});
