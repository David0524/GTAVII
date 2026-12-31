import test from 'node:test'; import assert from 'node:assert/strict';
import { airAt, climate, forecast, holdClimate, skyAt, updateClimate, wetAt } from '../src/world/climate'; import { addDays } from '../src/world/Clock';

test('the record: thunder on the opening afternoon, a rained-out Sunday, a dry July week, the cloudburst of August 17', () => {
  const any = (d: string, f: (s: ReturnType<typeof skyAt>) => boolean) => { for (let m = 0; m < 1440; m += 5) if (f(skyAt(d, m))) return true; return false; };
  assert.ok(any('1974-06-21', (s) => s.thunder)); assert.equal(skyAt('1974-06-23', 720).kind, 'rain'); assert.ok(any('1974-08-17', (s) => s.rain === 1 && s.thunder));
  for (let d = '1974-07-11'; d <= '1974-07-14'; d = addDays(d, 1)) assert.ok(!any(d, (s) => s.kind === 'rain'), d);
});
test('every day of the story: cloud comes before rain, all numbers in range, the same twice', () => {
  let wet = 0, changes = 0, was = ''; const thick = new Set<string>();
  for (let d = '1974-06-21', i = 0; i < 74; i++, d = addDays(d, 1)) for (let m = 0; m < 1440; m += 5) {
    const s = skyAt(d, m); assert.deepEqual(s, skyAt(d, m)); assert.ok(s.rain >= 0 && s.rain <= 1 && s.sight >= 800 && s.high > 60 && s.high < 100); const a = airAt(d, m); assert.ok(a >= 1e-4 && a <= 2.5e-4); if (a > 1.85e-4) thick.add(d);
    if (s.kind === 'rain') { wet++; assert.notEqual(was, 'clear', `${d} ${m}: rain out of a clear sky`); } if (s.kind !== was) changes++; was = s.kind;
  }
  assert.ok(wet > 1200 && wet < 3400, String(wet)); assert.ok(changes > 150, String(changes)); assert.ok(thick.size >= 4 && thick.size <= 11, `hazy days: ${[...thick].join()}`);
});
test('the first real hour after the opening shows another sky', () => {
  const seen = new Set<string>(); for (let m = 21 * 60 + 45; m < 20 * 60 + 15 + 1800; m += 10) { const s = skyAt(addDays('1974-06-21', Math.floor(m / 1440)), m % 1440); seen.add(s.kind === 'clear' ? s.clouds : s.kind); }
  assert.ok(seen.size >= 3, [...seen].join());
  assert.ok(!seen.has('rain'), 'the first real hour stays dry (oversight)');
});
test('a mission orders its weather and hands it back; anybody else keeps his for three hours; dates outside the record work', () => {
  const c = { date: '1974-06-23', minutes: 720, weather: 'clear' as 'clear' | 'overcast' | 'rain' }; climate.at = -1; climate.held = -1; climate.wrote = null;
  updateClimate(c, null); assert.equal(c.weather, 'rain'); updateClimate(c, ['clear']); assert.equal(c.weather, 'clear'); updateClimate(c, ['clear', 'rain']); assert.equal(c.weather, 'rain'); updateClimate(c, null); assert.equal(c.weather, 'rain');
  c.weather = 'overcast'; updateClimate(c, null); assert.equal(c.weather, 'overcast'); for (let i = 0; i < 100; i++) { c.minutes++; updateClimate(c, null); } assert.equal(c.weather, 'overcast'); for (let i = 0; i < 100; i++) { c.minutes++; updateClimate(c, null); } assert.equal(c.weather, 'rain');
  c.weather = 'clear'; holdClimate(c, 90); updateClimate(c, null); assert.equal(c.weather, 'clear'); assert.ok(skyAt('1975-03-02', 600).high > 60);
});
test('a jump of the clock finds the streets as the hours before left them', () => {
  assert.ok(wetAt('1974-08-17', 21 * 60 + 5) > 0.3); assert.ok(wetAt('1974-06-22', 900) === 0); assert.ok(wetAt('1974-06-23', 720) > 0.9);
});
test('the paper says what the day brings', () => {
  assert.match(forecast('1974-06-21').text, /THUNDERSTORMS/); assert.match(forecast('1974-06-23').text, /RAIN/); assert.match(forecast('1974-07-04').text, /^HOT/); assert.equal(forecast('1974-07-04').high, 95);
});
