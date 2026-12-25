import test from 'node:test';
import assert from 'node:assert/strict';
import { HIGH, LOW, TowerSignal } from '../src/world/exteriors/towerSignal';
/** flashes from `from` minutes on, for `s` real seconds at `rate` game minutes a second */
const flashes = (from: number, s: number, rate = 0.5) => { const T = new TowerSignal(); let n = 0, on = false, g = LOW; for (let i = 0; i < s * 60; i++) { g = T.update(from + (i / 60) * rate, 1 / 60); if (g === HIGH && !on) n++; on = g === HIGH; } return [n, g]; };
test('one to four for the quarters, then the hour', () => {
  assert.deepEqual(flashes(21 * 60 + 14.5, 12), [1, LOW]); assert.deepEqual(flashes(21 * 60 + 29.5, 12), [2, LOW]); assert.deepEqual(flashes(21 * 60 + 44.5, 12), [3, LOW]);
  assert.deepEqual(flashes(21 * 60 + 59.5, 26), [4 + 10, LOW]); assert.deepEqual(flashes(23 * 60 + 59.5, 29), [4 + 12, LOW]); assert.deepEqual(flashes(24 * 60 + 59.5, 12), [4 + 1, LOW]);
});
test('a jump of the clock rings nothing', () => { const T = new TowerSignal(); T.update(600, 0.016); assert.equal(T.update(1290, 0.016), LOW); });
