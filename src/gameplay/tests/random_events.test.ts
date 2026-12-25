import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RandomEvents, fromContentTrigger, inWindow, latePay, type EventTrigger } from '../meta/randomEvents';
import { rig } from './harness';

const MUG: EventTrigger = { id: 'trigger.enc_ev_mugging', spec: 'mission.side_ev_mugging', spots: [[0, 0], [400, 0]], radius: 120, time: ['21:00', '04:00'], noHeat: true, notDuringMission: true, minActs: 1, cooldownMin: 180, group: 'random_event', groupCooldownMin: 6, groupMaxLive: 1, groupMinMFromLast: 150 };
const FIRE: EventTrigger = { ...MUG, id: 'trigger.enc_ev_cart_fire', spec: 'mission.side_ev_cart_fire', time: ['10:00', '20:00'], spots: [[30, 0], [600, 0]], cooldownMin: 240 };
const W = { x: 0, z: 0, minutes: 23 * 60, day: 1, heat: false, inMission: false, act: 1 };

test('random events fire by the rules: window (wrapping midnight), no heat, no story mission, act, cooldown', () => {
  assert.ok(inWindow(23 * 60, ['21:00', '04:00']) && inWindow(2 * 60, ['21:00', '04:00']) && !inWindow(12 * 60, ['21:00', '04:00']));
  const e = new RandomEvents(); e.load([MUG]);
  assert.equal(e.tick({ ...W, minutes: 12 * 60 }), null, 'noon: outside the window');
  assert.equal(e.tick({ ...W, heat: true }), null, 'the police are on you');
  assert.equal(e.tick({ ...W, inMission: true }), null, 'a story mission');
  assert.equal(e.tick({ ...W, act: 0 }), null, 'before act 1');
  assert.equal(e.tick({ ...W, x: 1000 }), null, 'no spot within 120 m');
  const f = e.tick(W)!; assert.equal(f.trigger.id, MUG.id); assert.deepEqual(f.spot, [0, 0]);
  e.ended(MUG.id);
  assert.equal(e.tick({ ...W, x: 400, minutes: 23 * 60 + 30 }), null, 'its own 180 min cooldown');
  assert.ok(e.tick({ ...W, x: 400, minutes: 2 * 60, day: 2 }), 'next night it can fire again');
});

test('the group: one live at a time, 6 min between any two, never within 150 m of the last spot', () => {
  const e = new RandomEvents(); e.load([MUG, FIRE]);
  const day = { ...W, minutes: 19 * 60 + 50 }; // inside the cart fire's window only... and the mugging's? no: 19:50 is before 21:00
  assert.equal(e.tick(day)!.trigger.id, FIRE.id);
  assert.equal(e.tick({ ...W, minutes: 23 * 60 }), null, 'the cart fire is still live: no second event');
  e.ended(FIRE.id);
  assert.equal(e.tick({ ...W, day: 1, minutes: 19 * 60 + 53 }), null, 'within 6 min of the last');
  assert.equal(e.tick({ ...W, minutes: 23 * 60 }), null, 'the mugging spot (0,0) is 30 m from the cart fire spot: too close');
  assert.equal(e.tick({ ...W, x: 400, minutes: 23 * 60 })!.trigger.id, MUG.id, 'the other spot, 370 m away, is fine');
  // saved and restored
  const q = new RandomEvents(); q.load([MUG, FIRE]); q.restore(JSON.parse(JSON.stringify(e.serialize())));
  assert.equal(q.tick({ ...W, x: 400, minutes: 23 * 60 + 10 }), null, 'cooldowns survive a save');
});

test('outcomes: a tip, a fence, a kept bag as a witnessed theft, wallets to a cop take a heat off, a free frank, goodwill', () => {
  const r = rig(); const lead = 'char.teddy_arce'; r.g.inv.ensure(lead).money = 0;
  r.g.applyEventOutcome({ tip: [10, 10] });
  assert.equal(r.g.inv.ensure(lead).money, 1000);
  r.g.applyEventOutcome({ item: 'item.car_radio', fence: 15, heatIfWitnessed: 1, crime: 'theft', crimeVisible: true });
  assert.equal(r.g.inv.ensure(lead).money, 2500, 'fenced for $15');
  r.sim.add('w1', 6, 0, { yaw: Math.atan2(6, 0), nerve: 0.8 });
  const seen: string[] = []; r.g.on('crimeWitnessed', (e: any) => seen.push(e.crime.kind));
  r.g.applyEventOutcome({ item: 'item.shopping_bag', crime: 'theft', crimeVisible: true }, { id: 'ev_bike_snatch' });
  assert.ok(r.g.inv.has(lead, 'item.shopping_bag')); assert.ok(seen.includes('theft'), 'a witness saw him keep it');
  // heat -1: the wallets handed to a cop
  r.g.crime('assault', { visible: true }); r.until(() => r.g.policeSys.reports.length > 0, 60);
  const rep = r.g.policeSys.reports.find((x) => x.perp === 'player');
  if (rep) { const h0 = rep.heat; r.g.applyEventOutcome({ heat: -1 }); assert.equal(rep.heat, Math.max(0, h0 - 1)); }
  r.g.applyEventOutcome({ vendorFreeDays: 7 }, { at: [10, 0], id: 'ev_cart_fire' });
  assert.ok([...r.g.vendorPerks.values()].some((p) => p.free && p.where && p.where.x === 10));
});

test('the cart fire: hold the extinguisher on it (8 s) and it goes out; leave it 40 s and the cart is lost', () => {
  const r = rig(); r.g.giveItem('char.teddy_arce', 'item.fire_extinguisher', 1); // an id the default content doesn't declare
  r.g.startCartFire([0, -2]);
  assert.equal(r.g.contextAction()!.kind, 'douse');
  for (let t = 0; t < 12 && !r.g.cartFireState()!.out; t += 1) { r.g.doContextAction(); r.step(1); }
  assert.equal(r.g.cartFireState()!.out, true); assert.ok(r.g.cartFireState()!.elapsedS <= 10);
  const q = rig(); q.g.startCartFire([0, -2]); q.step(41);
  assert.equal(q.g.cartFireState()!.lost, true);
});

test('softTimerS: full pay on time, a quarter less per soft-timer late, never below half', () => {
  assert.equal(latePay(4000, 100, 120), 4000); assert.equal(latePay(4000, 130, 120), 3000);
  assert.equal(latePay(4000, 250, 120), 2000); assert.equal(latePay(4000, 999, 120), 2000); assert.equal(latePay(4000, 999), 4000);
});

test('a day in `when`: only on it, the day its hours began on counts; a range has both ends in', () => {
  const raw = (when: object) => fromContentTrigger({ id: 'trigger.t', volume: { at: 'x', radius: 50 }, when: { time: ['21:00', '02:00'], ...when }, do: [] }, () => [0, 0])!, fires = (when: object, date: string, minutes: number) => { const e = new RandomEvents(); e.load([raw(when)]); return !!e.tick({ ...W, date, minutes }); };
  const one = { date: '1974-08-07' }; assert.ok(!fires(one, '1974-08-06', 1320)); assert.ok(fires(one, '1974-08-07', 1320)); assert.ok(fires(one, '1974-08-08', 60), 'one in the morning is still that night'); assert.ok(!fires(one, '1974-08-07', 60)); assert.ok(!fires(one, '1974-08-08', 1320));
  const few = { dateRange: ['1974-07-11', '1974-07-15'] }; assert.deepEqual(['1974-07-10', '1974-07-11', '1974-07-15', '1974-07-16'].map((d) => fires(few, d, 1320)), [false, true, true, false]); assert.ok(fires({}, '1974-09-01', 1320), 'no day named: any');
});
