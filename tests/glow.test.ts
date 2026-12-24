/** The glow chain (src/render/glow.ts): energy kept, few passes, and a clear daytime sky stays out of it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glowWeights, GLOW_PASSES } from '../src/render/glow';
import { glowLevels } from '../src/render/PostFX';

test('the glow only spreads light: its level weights sum to 1, in 9 passes', () => {
  assert.ok(Math.abs(glowWeights().reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.equal(GLOW_PASSES, 9);
});
test('noon: the sky (exposed 0.6 on average, brighter parts twice that) is below the threshold; a sun glint is above', () => {
  for (const exposure of [0.6, 0.72, 1.1]) { const l = glowLevels(0, 0, exposure); assert.ok(l.threshold * exposure > 1.2 * 1.5); assert.ok(l.ceiling > l.threshold * 1.6); }
});
test('night: lamps, neon and lit windows (scene 0.6 and up) glow at full strength', () => {
  const l = glowLevels(1, 1, 1.2); assert.ok(l.threshold <= 0.36); assert.equal(l.strength, 1);
});

test('the shadow lift: deep shade up, sunlight alone, nothing changes order, less at night', async () => {
  const { shadowGain, liftAmount } = await import('../src/render/PostFX');
  const a = liftAmount(0); assert.ok(shadowGain(0.005, a) > 2.3 && shadowGain(0.5, a) < 1.01); assert.ok(liftAmount(1) < a / 2);
  let last = 0; for (let x = 0.0005; x < 1; x *= 1.03) { const y = x * shadowGain(x, a); assert.ok(y > last, `x ${x}`); last = y; }
});
