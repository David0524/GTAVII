import test from 'node:test'; import assert from 'node:assert/strict';
import { coverOf } from '../src/engine/audioHooks';
test('cover: an awning drums, a marquee only shelters, a sill or open sky do nothing', () => {
  assert.deepEqual(coverOf([12.8, 12.7, 12.6], 10), { amount: 1, kind: 'canvas' });
  assert.deepEqual(coverOf([15.2, 15.2, 15.2], 10), { amount: 1, kind: 'solid' });
  assert.equal(coverOf([12.8, 10, 10], 10).amount, 0); assert.equal(coverOf([10, 10, 10], 10).amount, 0); assert.equal(coverOf([-1000, -1000, -1000], 10).amount, 0); assert.equal(coverOf([], 10).amount, 0);
  assert.equal(coverOf([11.5, 11.5, 11.5], 10).amount, 0, 'a car roof or a barrow beside you is not over you');
});
