import test from 'node:test'; import assert from 'node:assert/strict';
import { stepWeather, updateWeather, loadWeather, saveWeather, settleWeather, weather, weatherParams } from '../src/world/weather';
import { worldClock, advance } from '../src/world/Clock';
const run = (s: { rain: number; wet: number }, k: 'clear' | 'overcast' | 'rain', secs: number, i = 0.7) => { for (let t = 0; t < secs; t += 0.1) s = stepWeather(s, k, i, 0.1); return s; };
test('rain wets the street within two minutes, smoothly', () => {
  let s = { rain: 0, wet: 0 }, max = 0;
  for (let t = 0; t < 120; t += 0.1) { const n = stepWeather(s, 'rain', 0.7, 0.1); max = Math.max(max, n.wet - s.wet); s = n; }
  assert.ok(s.rain > 0.69 && s.wet > 0.95, JSON.stringify(s)); assert.ok(max < 0.005, `step ${max}`);
});
test('rain stops in seconds, the street dries over many minutes and does reach zero', () => {
  let s = run({ rain: 0.7, wet: 1 }, 'clear', 30); assert.ok(s.rain < 0.02 && s.wet > 0.9);
  s = run(s, 'clear', 300); assert.ok(s.wet > 0.4 && s.wet < 0.9);
  s = run(s, 'clear', 900); assert.equal(s.wet, 0); assert.equal(s.rain, 0);
});
test('drizzle damps the street but leaves no standing water', () => { const s = run({ rain: 0, wet: 0 }, 'rain', 600, 0.2); assert.ok(s.wet > 0.4 && s.wet < 0.6, String(s.wet)); });
test('step size does not change the outcome much', () => { const a = run({ rain: 0, wet: 0 }, 'rain', 60); let b = { rain: 0, wet: 0 }; for (let i = 0; i < 60; i++) b = stepWeather(b, 'rain', 0.7, 1); assert.ok(Math.abs(a.wet - b.wet) < 0.03); });
test('sleeping through the night dries the street; a save keeps it', () => {
  worldClock.weather = 'rain'; settleWeather('rain'); assert.equal(weather.wet, 1);
  worldClock.weather = 'clear'; updateWeather(0.016); assert.ok(weather.wet > 0.99);
  const saved = JSON.parse(JSON.stringify(saveWeather()));
  advance(8 * 60); updateWeather(0.016); assert.equal(weather.wet, 0);
  loadWeather(saved, 'clear'); assert.ok(weather.wet > 0.99); updateWeather(0.016); assert.ok(weather.wet > 0.98, 'a load is not a clock jump');
  loadWeather(undefined, 'rain'); assert.equal(weather.wet, 1); loadWeather(undefined, 'clear'); assert.equal(weather.wet, 0);
});
test('url pins', () => { weatherParams(new URLSearchParams('wetness=0.8&rain=0.3')); updateWeather(1); assert.equal(weather.wet, 0.8); assert.equal(weather.rain, 0.3); weatherParams(new URLSearchParams('wet=0')); assert.equal(weather.enabled, false); });
