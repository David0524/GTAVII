import test from 'node:test';
import assert from 'node:assert/strict';
import { gazeAngle, gazeStep } from '../src/characters/crowd/gaze';

test('angle off the body: left, right, behind, across the +-180 seam, and nobody', () => {
  assert.ok(Math.abs(gazeAngle(0, 0, 0, 1, 0)! - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(gazeAngle(0, 0, 3.1, Math.sin(-3.1), Math.cos(-3.1))! - (2 * Math.PI - 6.2)) < 1e-9);
  assert.equal(gazeAngle(0, 0, 0, NaN, NaN), null); assert.equal(gazeAngle(0, 0, 0), null); assert.equal(gazeAngle(2, 2, 0, 2, 2), null);
});
test('the head eases there, stays within a neck and never jumps; released or behind, it comes back to rest', () => {
  const run = (from: number, to: number | null, secs: number) => { let v = from; for (let t = 0; t < secs; t += 1 / 60) { const n = gazeStep(v, to, 1 / 60); assert.ok(Math.abs(n - v) <= 3 / 60 + 0.0101); v = n; } return v; };
  assert.ok(Math.abs(run(0, 0.8, 2) - 0.8) < 0.01); assert.ok(Math.abs(run(0, 1.7, 2) - 1.2) < 0.01);
  assert.equal(run(1.2, null, 2), 0); assert.equal(run(0.9, 2.6, 2), 0);
});
