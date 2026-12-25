import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { dayPasses, eveFor, type Standing, type Wait } from '../src/world/calendar'; import { advance, calendar, worldClock } from '../src/world/Clock';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime'; import { Places } from '../src/mission/places';
const waits = (JSON.parse(readFileSync('content/calendar.json', 'utf8')) as { waits: Wait[] }).waits;
const missions = new Map(readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => { const m = JSON.parse(readFileSync(`content/missions/${f}`, 'utf8')) as MissionDef & { date: string }; return [m.id, m]; }));
test('every day that waits is the day of its job', () => { for (const w of waits) assert.equal(missions.get(w.mission)!.date, w.date, w.mission); });
for (const w of waits) test(`${w.mission}: ten days of doing nothing stay on the evening before, open or not; the hour runs; the next day comes when it has been played`, () => {
  let s: Standing = 'shut'; calendar.passes = (d) => dayPasses(waits, d, (m) => (m === w.mission ? s : waits.find((q) => q.mission === m)!.date < w.date ? 'done' : 'shut')); const eve = eveFor(waits, w.mission)!;
  try { for (const q of ['shut', 'open'] as const) { s = q; const start = new Date(Date.parse(`${eve}T12:00:00Z`)).toISOString().slice(0, 10); Object.assign(worldClock, { date: start, minutes: 600 }); for (let i = 0; i < 10; i++) { advance(1440); assert.equal(worldClock.date, eve); assert.equal(worldClock.minutes, 600); } }
    s = 'active'; worldClock.date = w.date; advance(1440); assert.ok(worldClock.date > w.date || waits.some((q) => eveFor(waits, q.mission) === w.date), 'or it is the eve of the next one'); } finally { calendar.passes = () => true; }
});
test('a save from before, past a day that waits, goes on', () => { assert.ok(dayPasses(waits, '1974-07-20', () => 'shut')); });
test('Independence Day opens on the evening of July 3 at its hour, brings July 4 along, and leaves July 3 behind it when it is lost or left', () => {
  const m = missions.get('mission.independence_day')!, r = m.requires!, st: NarrativeState = { act: 1, flags: Object.fromEntries((r.flags ?? []).map((f) => [f, true])), missions: Object.fromEntries((r.missionsDone ?? []).map((q) => [q, 'done'])), relationships: {} } as never, c = { date: '1974-07-03', minutes: 18 * 60, weather: 'clear' };
  const p = { x: 0, z: 0, lead: 'char.delphine_moore', inCar: false, interior: null }, host = { player: () => p, clock: () => c, state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), say: async () => {}, stage: () => () => {}, eveFor: (id: string) => eveFor(waits, id), setDate: (d: string) => { if (d > c.date) c.date = d; }, backToEve: (d: string) => { if (c.date > d) c.date = d; } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([[m.id, m]]), [], new Map());
  assert.equal(rt.requirementsMet(m), false, 'not at six'); c.minutes = 21 * 60; assert.equal(rt.requirementsMet(m), true); assert.equal(rt.storyGap(), null); c.date = '1974-07-02'; assert.equal(rt.requirementsMet(m), false); assert.equal(rt.storyGap()?.date, '1974-07-03');
  c.date = '1974-07-03'; rt.begin(m); assert.equal(c.date, '1974-07-04'); rt.fail('wasted'); assert.equal(c.date, '1974-07-03'); rt.begin(m); rt.abandon(); assert.equal(c.date, '1974-07-03');
});
