import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickResponse, lookGain, STICK, LOOK } from '../src/ui/touch/feel';

test('stick: a resting thumb inside the round dead zone is still, in every direction', () => {
  const r = STICK.radius * STICK.dead * 0.95;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) assert.equal(stickResponse(Math.cos(a) * r, Math.sin(a) * r).mag, 0);
});
test('stick: direction is kept, magnitude rises smoothly to 1 at the rim, never past it', () => {
  const s = stickResponse(30, -40); // up-right
  assert.ok(Math.abs(Math.atan2(s.y, s.x) - Math.atan2(40, 30)) < 1e-9);
  let last = 0;
  for (let d = 8; d <= STICK.radius * 1.5; d += 4) { const m = stickResponse(d, 0).mag; assert.ok(m >= last - 1e-12 && m <= 1); last = m; }
  assert.equal(stickResponse(STICK.radius, 0).mag, 1);
});
test('stick: half the throw is a walk, not a run (curve below linear)', () => {
  assert.ok(stickResponse(STICK.radius / 2, 0).mag < 0.45);
});
test('look: slow drags are precise, fast swipes turn faster, monotonic between', () => {
  assert.equal(lookGain(0), LOOK.slow); assert.equal(lookGain(10), LOOK.fast);
  let last = 0; for (let v = 0; v <= 3; v += 0.1) { const g = lookGain(v); assert.ok(g >= last - 1e-12); last = g; }
});
