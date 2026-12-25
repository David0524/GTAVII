import test from 'node:test';
import assert from 'node:assert/strict';
import { SkipHold } from '../src/cinematics/skipHold';

test('a tap never skips, however far apart the pictures are', () => {
  for (const gap of [1 / 60, 0.2, 2.5, 30]) { const h = new SkipHold(); let t = 100; for (const down of [false, false, true, false, false, true, false]) { t += gap; assert.equal(h.update(down, t), false, `${gap} s a picture`); } }
});
test('a second held skips, at 60 pictures a second and at one', () => {
  const a = new SkipHold(); let n = 0; for (let t = 0; !a.update(true, t); t += 1 / 60) n++; assert.ok(n >= 59 && n <= 61, `${n}`);
  const b = new SkipHold(); assert.equal(b.update(true, 10), false); assert.equal(b.update(true, 11), true);
});
test('the time since the last scene does not count when the key is down as a scene begins', () => {
  const h = new SkipHold(); h.update(false, 5); h.reset(); assert.equal(h.update(true, 600), false); assert.equal(h.held, 0); assert.equal(h.update(true, 600.5), false);
});
test('let go halfway, it runs back', () => { const h = new SkipHold(); h.update(true, 0); h.update(true, 0.8); h.update(false, 1); assert.ok(h.held < 0.5); });
