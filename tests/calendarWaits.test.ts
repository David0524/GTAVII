import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { dayPasses, type Wait } from '../src/world/calendar'; import { advance, calendar, worldClock } from '../src/world/Clock';
const waits = (JSON.parse(readFileSync('content/calendar.json', 'utf8')) as { waits: Wait[] }).waits;
const missions = new Map(readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => { const m = JSON.parse(readFileSync(`content/missions/${f}`, 'utf8')) as { id: string; date: string }; return [m.id, m.date]; }));
test('every day that waits is the day of its job', () => { for (const w of waits) assert.equal(missions.get(w.mission), w.date, w.mission); });
test('July 3 repeats while Independence Day is shut, July 4 while it is open, and midnight counts while it is played', () => {
  let s: 'done' | 'open' | 'active' | 'shut' = 'shut'; calendar.passes = (d) => dayPasses(waits, d, (m) => (m === 'mission.independence_day' ? s : 'shut'));
  try {
    Object.assign(worldClock, { date: '1974-06-21', minutes: 600 }); for (let i = 0; i < 40; i++) advance(1440); assert.equal(worldClock.date, '1974-07-03'); assert.equal(worldClock.minutes, 600, 'the hour runs on');
    s = 'open'; advance(1440); assert.equal(worldClock.date, '1974-07-04'); advance(2880); assert.equal(worldClock.date, '1974-07-04');
    s = 'active'; advance(1440); assert.equal(worldClock.date, '1974-07-05'); s = 'done'; for (let i = 0; i < 60; i++) advance(1440); assert.equal(worldClock.date, new Date(Date.parse(`${waits[1].date}T12:00:00Z`) - 86400e3).toISOString().slice(0, 10), 'the eve of the next one');
  } finally { calendar.passes = () => true; }
});
test('a save from before, past a day that waits, goes on', () => { assert.ok(dayPasses(waits, '1974-07-20', () => 'shut')); });
