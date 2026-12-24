import test from 'node:test'; import assert from 'node:assert/strict';
import { cloudCover, cloudsFor, dawnFogAt, hazeAt, heatAt, hotDay, mistAt } from '../src/world/air'; import { addDays } from '../src/world/Clock'; import { steamAmount } from '../src/world/steamVents';
import { duskSky } from '../src/world/skyModel';
test('every kind of sky turns up over the summer, always the same for a date', () => {
  const n = { clear: 0, high: 0, broken: 0 }; for (let d = '1974-06-21', i = 0; i < 74; i++, d = addDays(d, 1)) { const c = cloudsFor(d); assert.equal(c, cloudsFor(d)); n[c]++; }
  assert.ok(n.clear > 12 && n.high > 12 && n.broken > 12, JSON.stringify(n));
});
test('haze: a seventh of the contrast gone at 500 m in the rush, crisp after rain, thickest in rain', () => {
  const kept = (h: number, wet = 0, rain = 0) => Math.exp(-500 * hazeAt(h * 60, wet, rain));
  assert.ok(kept(17.8) > 0.92); for (const t of [6, 8.4, 12, 17.8]) assert.ok(hazeAt(t * 60, 0, 0, 1) <= 2.5e-4 + 1e-9 && hazeAt(t * 60, 0, 0, 1) > hazeAt(t * 60, 0, 0)); assert.ok(kept(12) > 0.85); assert.ok(kept(17.8, 0.8) > 0.93); assert.ok(kept(17.8, 1, 0.7) < 0.75);
  for (let m = 0; m < 1440; m += 10) for (const w of [0, 0.3, 1]) for (const r of [0, 0.7, 1]) { const k = hazeAt(m, w, r); assert.ok(k > 1e-4 && k < 1.5e-3); }
  assert.ok(mistAt(0.95, 0, 30) > 0.8); assert.equal(mistAt(0.6, 0, 30), 0); assert.equal(mistAt(1, 0.7, 30), 0);
});
test('steam: thin at a June noon, thick on a wet night', () => { assert.ok(steamAmount(780, 0, 0) < 0.45 && steamAmount(180, 1, 0) > 0.85); });

test('cloud cover: overcast is 1 whatever the day, broken cloud alone 0.4', () => {
  for (const c of ['clear', 'high', 'broken'] as const) assert.equal(cloudCover(c, 1), 1);
  assert.equal(cloudCover('broken', 0), 0.4); assert.equal(cloudCover('clear', 0), 0);
});

test('hot days and foggy dawns: some of the summer, the same for a date; no heat on a wet road, no fog by eight', () => {
  let hot = 0, foggy = 0; for (let d = '1974-06-21', i = 0; i < 74; i++, d = addDays(d, 1)) { if (hotDay(d)) hot++; if (dawnFogAt(d, 336, 0) > 0.3) foggy++; assert.equal(dawnFogAt(d, 500, 0), 0); assert.equal(dawnFogAt(d, 720, 0), 0); }
  assert.ok(hot >= 8 && hot <= 32, String(hot)); assert.ok(foggy >= 15 && foggy <= 48, String(foggy)); assert.ok(heatAt(1, 890, 0, 0) > 0.95); assert.equal(heatAt(1, 890, 0.2, 0), 0);
});

test('the evening sky only gets darker from a low sun to night', () => {
  let was = 1; for (let el = 6; el > -14; el -= 0.25) { const { level, hold } = duskSky(el); assert.ok(level <= was && hold >= 0 && hold <= 1); was = level; }
  assert.ok(duskSky(-3).level < duskSky(0).level * 0.75 && duskSky(-3).level > 0.1); assert.ok(duskSky(-12).level < 0.03); assert.equal(duskSky(6).hold, 0);
});
