import test from 'node:test'; import assert from 'node:assert/strict';
import { flashAt, makeStrike, nextStrikeIn, storm, stormy, updateStorm } from '../src/world/storm'; import { addDays } from '../src/world/Clock';
test('never more than three flashes in any second, and a gentle strike is one slow dim glow', () => {
  for (let seed = 1; seed < 3000; seed++) {
    const s = makeStrike(seed); assert.ok(s.distance >= 350 && s.distance <= 8850); assert.ok(s.strokes.length <= 3);
    for (const o of s.strokes) assert.ok(s.strokes.filter((p) => p.t >= o.t && p.t < o.t + 1).length <= 3);
    let turns = 0, up = true, last = -1, peak = 0; for (let t = 0; t < 4; t += 1 / 60) { const k = flashAt(s, t, true); if ((k > last) !== up) { turns++; up = !up; } last = k; peak = Math.max(peak, k); }
    assert.ok(turns <= 1 && peak <= 0.2);
  }
  assert.ok(nextStrikeIn(0, 1) >= 2.2);
});
test('a storm needs a stormy day and hard rain, tells the sound of each strike once, and ends', () => {
  let n = 0, stormyDays = 0; for (let d = '1974-06-21', i = 0; i < 74; i++, d = addDays(d, 1)) if (stormy(d)) stormyDays++; assert.ok(stormyDays > 15 && stormyDays < 45, String(stormyDays));
  storm.listeners.add(() => n++); storm.pinned = true; for (let t = 0; t < 600; t += 1 / 30) updateStorm(1 / 30, '1974-06-21', 1, false); assert.ok(n > 25 && n < 130, String(n));
  const was = n; for (let t = 0; t < 60; t += 1 / 30) updateStorm(1 / 30, '1974-06-21', 0, false); assert.ok(n - was <= 6); assert.equal(storm.flash, 0);
});
