import test from 'node:test'; import assert from 'node:assert/strict';
import { coverOf, doorMoved, type DoorNow } from '../src/engine/audioHooks';
test('cover: an awning drums, a marquee only shelters, a sill or open sky do nothing', () => {
  assert.deepEqual(coverOf([12.8, 12.7, 12.6], 10), { amount: 1, kind: 'canvas' });
  assert.deepEqual(coverOf([15.2, 15.2, 15.2], 10), { amount: 1, kind: 'solid' });
  assert.equal(coverOf([12.8, 10, 10], 10).amount, 0); assert.equal(coverOf([10, 10, 10], 10).amount, 0); assert.equal(coverOf([-1000, -1000, -1000], 10).amount, 0); assert.equal(coverOf([], 10).amount, 0);
  assert.equal(coverOf([11.5, 11.5, 11.5], 10).amount, 0, 'a car roof or a barrow beside you is not over you');
});
test('doors: one sound per movement, one rattle per approach', () => {
  const run = (locked: boolean, nears: boolean[]) => { let d: DoorNow = { target: 0, open: 0, locked, near: false }; const out: string[] = []; for (const near of nears) { const n: DoorNow = { locked, near, target: near && !locked ? 1 : 0, open: d.open }; n.open += Math.sign(n.target - n.open) * Math.min(Math.abs(n.target - n.open), 0.04); const a = doorMoved(d, n); if (a) out.push(a); d = n; } return out; };
  const t = (n: number, v: boolean) => Array<boolean>(n).fill(v);
  assert.deepEqual(run(false, [...t(5, false), ...t(40, true), ...t(40, false)]), ['open', 'close']);
  assert.deepEqual(run(false, [...t(40, true), ...t(10, false), ...t(20, true), ...t(60, false)]), ['open', 'open', 'close'], 'caught half way it never met the frame');
  assert.deepEqual(run(true, [...t(30, true), ...t(5, false), ...t(30, true)]), ['locked', 'locked']);
});
