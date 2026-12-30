import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { advance, nightHold, tickClock, worldClock } from '../src/world/Clock';
const min = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const run = (from: string, seconds: number, on: boolean) => { Object.assign(worldClock, { date: '1974-07-19', minutes: min(from) }); nightHold.on = () => on; try { for (let t = 0; t < seconds; t += 0.5) tickClock(0.5); return worldClock.minutes; } finally { nightHold.on = () => false; } };
test('a night job begun at midnight is still in the night twenty minutes later; without one the morning comes', () => {
  assert.ok(Math.abs(run('00:00', 1200, true) - 240) <= 1); assert.ok(run('00:00', 1200, false) > 590);
});
test('it runs over midnight as ever, the date with it, and stops at four', () => { assert.ok(Math.abs(run('23:00', 1200, true) - 240) <= 1); assert.equal(worldClock.date, '1974-07-20'); });
test('a minute past the hour after Continue is held as well', () => { assert.ok(run('04:01', 600, true) <= 242); });
test('one begun after half past four runs on, and a wait is not held', () => {
  assert.ok(run('04:31', 60, true) > 295); Object.assign(worldClock, { minutes: 200 }); nightHold.on = () => true; try { advance(120); assert.ok(worldClock.minutes >= 320); } finally { nightHold.on = () => false; }
});
test('no film of a night or evening mission is written for a later hour', () => {
  const M = new Map(readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => { const m = JSON.parse(readFileSync(`content/missions/${f}`, 'utf8')); return [m.id, m] as const; }));
  for (const f of readdirSync('content/cutscenes').filter((q) => q.endsWith('.json'))) { const c = JSON.parse(readFileSync(`content/cutscenes/${f}`, 'utf8')); if (!c.time || !['night', 'dusk'].includes(M.get(c.mission)?.timeOfDay)) continue; const t = min(c.time); assert.ok(t <= nightHold.until || t >= min('18:00'), `${c.id} at ${c.time}`); }
});
