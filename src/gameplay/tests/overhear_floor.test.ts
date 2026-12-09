import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RandomEvents, fromContentTrigger, OVERHEAR_REAL_FLOOR_MIN } from '../meta/randomEvents';

const grate = { id: 'trigger.grate_chelsea', volume: { at: 'W 23rd St & 7th Ave', radius: 10 }, when: { flags: [], time: ['07:00', '02:00'], weather: ['any'] }, once: false, cooldownMin: 240, do: [{ type: 'overhear', script: 'dlg.amb_grate_chelsea' }] };
const resolve = (r: string) => (r === 'W 23rd St & 7th Ave' ? [100, 200] as [number, number] : null);
const at = (minutes: number, realS: number, extra: Record<string, unknown> = {}) => ({ x: 100, z: 200, minutes, day: Math.floor(minutes / 1440), heat: false, inMission: false, act: 1, realS, ...extra });

test('overheard street talk never repeats inside 20 real minutes, however short the day is set', () => {
  const t = fromContentTrigger(grate, resolve)!; assert.ok(t);
  const ev = new RandomEvents(); ev.load([t]);
  assert.ok(ev.tick(at(600, 0)), 'fires the first time'); ev.ended(t.id);
  // a 6-minute day: 240 game minutes pass in 60 real seconds; the game cooldown is met, the real floor isn't
  assert.equal(ev.tick(at(600 + 300, 75)), null, 'not again after 75 real seconds');
  assert.equal(ev.tick(at(600 + 1200, OVERHEAR_REAL_FLOOR_MIN * 60 - 5)), null, 'not at 19:55');
  assert.ok(ev.tick(at(600 + 1300, OVERHEAR_REAL_FLOOR_MIN * 60 + 5)), 'again after 20 real minutes');
  // the game cooldown still binds when it's the longer one (a long day)
  const ev2 = new RandomEvents(); ev2.load([t]); ev2.tick(at(600, 0)); ev2.ended(t.id);
  assert.equal(ev2.tick(at(600 + 200, 3000)), null, '200 game minutes < 240, though 50 real minutes passed');
});

test('cooldownRealMinMin overrides the floor; once fires once; flags gate; encounters have no default floor', () => {
  const short = fromContentTrigger({ ...grate, id: 'g2', cooldownRealMinMin: 5 }, resolve)!;
  const ev = new RandomEvents(); ev.load([short]); ev.tick(at(600, 0)); ev.ended('g2');
  assert.ok(ev.tick(at(900, 5 * 60 + 1)), '5-minute floor from the data');
  const once = fromContentTrigger({ ...grate, id: 'g3', once: true }, resolve)!;
  const e3 = new RandomEvents(); e3.load([once]); assert.ok(e3.tick(at(600, 0))); e3.ended('g3');
  assert.equal(e3.tick(at(5000, 99999)), null, 'once');
  const flagged = fromContentTrigger({ ...grate, id: 'g4', when: { ...grate.when, flags: ['flag.m01_done'] } }, resolve)!;
  const e4 = new RandomEvents(); e4.load([flagged]);
  assert.equal(e4.tick(at(600, 0, { flag: () => false })), null, 'flag not set');
  assert.ok(e4.tick(at(600, 0, { flag: (f: string) => f === 'flag.m01_done' })), 'flag set');
  const enc = fromContentTrigger({ ...grate, id: 'e1', do: [{ type: 'encounter', spec: 'enc.x' }] }, resolve)!;
  const e5 = new RandomEvents(); e5.load([enc]); e5.tick(at(600, 0)); e5.ended('e1');
  assert.ok(e5.tick(at(600 + 241, 10)), 'an encounter keeps its game-minute cooldown only');
});

test('the floor survives save and load, even when the save loads before the triggers', () => {
  const t = fromContentTrigger(grate, resolve)!;
  const ev = new RandomEvents(); ev.load([t]); ev.tick(at(600, 100)); ev.ended(t.id);
  const saved = JSON.parse(JSON.stringify(ev.serialize(100 + 300))); // saved 5 real minutes after firing: 15 left
  const ev2 = new RandomEvents(); ev2.restore(saved, 0); ev2.load([t]); // a fresh session: real clock at 0
  assert.equal(ev2.tick(at(2000, 14 * 60)), null, '14 minutes into the new session: still cooling');
  assert.ok(ev2.tick(at(2000, 15 * 60 + 5)), 'after the 15 left');
});
