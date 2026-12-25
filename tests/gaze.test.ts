import test from 'node:test';
import assert from 'node:assert/strict';
import { gazeBreak, shiftAim } from '../src/cinematics/gaze';
const mine = [{ t0: 2, t1: 12 }], none: { t0: number; t1: number }[] = [], amt = (t: number, own = mine, oth = none, id = 'a') => Math.hypot(...gazeBreak(id, t, own, oth));
const share = (own: typeof mine, oth: typeof mine, a: number, b: number) => { let n = 0, c = 0; for (let t = a; t < b; t += 0.02) { c++; if (amt(t, own, oth) > 1.5) n++; } return n / c; };
test('a speaker opens looking away and is back on the listener within 0.7 s', () => { assert.ok(amt(2.2) > 3); assert.equal(amt(2.71), 0); });
test('the last words are said to the face, and so is a short answer', () => { for (let t = 11.1; t < 12; t += 0.05) assert.equal(amt(t), 0); assert.equal(amt(2.3, [{ t0: 2, t1: 3 }]), 0); });
test('a listener breaks off less than a speaker, and nobody looks further off than 12 degrees', () => {
  const sp = share(mine, none, 2, 12), li = share(none, mine, 2, 12); assert.ok(sp > li && li > 0.03 && sp < 0.4, `${sp} ${li}`);
  for (let t = 0; t < 14; t += 0.02) for (const id of ['a', 'mayhew', 'teddy']) assert.ok(amt(t, mine, none, id) <= 12);
});
test('the eyes move in steps a face can make, and the same every time', () => { for (let t = 1; t < 13; t += 1 / 60) assert.ok(Math.abs(amt(t + 1 / 60) - amt(t)) < 1.8); assert.deepEqual(gazeBreak('a', 2.3, mine, none), gazeBreak('a', 2.3, mine, none)); });
test('the point moves by the angle asked', () => { const p = shiftAim([0, 1.6, -2], [0, 1.6, 0], [10, 0]); assert.ok(Math.abs(Math.atan2(Math.abs(p[0]), 2) * 57.2958 - 10) < 0.01); });
