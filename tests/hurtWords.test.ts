import test from 'node:test';
import assert from 'node:assert/strict';
import { hurtBy } from '../src/ui/hurtWords';
test('health lost without a fight has its reason; a fight speaks for itself', () => {
  assert.equal(hurtBy('impact', false), 'Hit by a car'); assert.equal(hurtBy('impact', true), 'Crash'); assert.equal(hurtBy('fall', false), 'A bad fall'); assert.equal(hurtBy('bullet', false), undefined); assert.equal(hurtBy('melee', false), undefined);
});
