import test from 'node:test'; import assert from 'node:assert/strict';
import { cloudCover, cloudsFor, hazeAt, fogRange } from '../src/world/air'; import { addDays } from '../src/world/Clock'; import { steamAmount } from '../src/world/steamVents';
test('every kind of sky turns up over the summer, always the same for a date', () => {
  const n = { clear: 0, high: 0, broken: 0 }; for (let d = '1974-06-21', i = 0; i < 74; i++, d = addDays(d, 1)) { const c = cloudsFor(d); assert.equal(c, cloudsFor(d)); n[c]++; }
  assert.ok(n.clear > 12 && n.high > 12 && n.broken > 12, JSON.stringify(n));
});
test('haze: rush hour over late morning, rain thickest, always a sane fog', () => {
  assert.ok(hazeAt(17.8 * 60, 0, 0) > hazeAt(11 * 60, 0, 0) + 0.15); assert.ok(hazeAt(720, 1, 0) > hazeAt(720, 0, 0)); assert.ok(hazeAt(720, 1, 0.7) > hazeAt(720, 1, 0));
  for (let m = 0; m < 1440; m += 10) for (const r of [0, 0.7, 1]) { const [a, b] = fogRange(hazeAt(m, r ? 1 : 0, r)); assert.ok(a >= 30 && b > a + 500, `${m} ${a} ${b}`); }
});
test('steam: thin at a June noon, thick on a wet night', () => { assert.ok(steamAmount(780, 0, 0) < 0.45 && steamAmount(180, 1, 0) > 0.85); });

test('cloud cover: overcast is 1 whatever the day, broken cloud alone 0.4', () => {
  for (const c of ['clear', 'high', 'broken'] as const) assert.equal(cloudCover(c, 1), 1);
  assert.equal(cloudCover('broken', 0), 0.4); assert.equal(cloudCover('clear', 0), 0);
});
