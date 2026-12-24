import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { LAWYER_FEE, MORNING } from '../outcomes';

const T = 'char.teddy_arce', N = 'char.nick_varelas';
const fileShooting = (r: ReturnType<typeof rig>) => r.g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['shooting'], desc: { clothes: [] }, lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as any);

test('wasted: six hours pass for the world (the report on you cools off, the clock moves), you wake at the nearest hospital', () => {
  const r = rig();
  fileShooting(r);
  assert.ok(r.g.policeSys.reports.length > 0);
  const m0 = r.g.clock.clock.day * 1440 + r.g.clock.clock.minutes;
  r.g.outcomes.wasted(T, [280, 50]);
  const e = r.events.find((x) => x.type === 'wasted')!.e;
  assert.equal(e.hospital.id, 'hospital.east');
  assert.equal(r.g.clock.clock.day * 1440 + r.g.clock.clock.minutes - m0, 6 * 60, 'six hours lost');
  assert.equal(r.g.policeSys.reports.length, 0, 'a street shooting does not outlast six hours in a hospital bed');
  assert.equal(e.checkpoint, false);
});

test('hospital debt: what you could not pay is collected from what comes in, half at a time, never from your own savings', () => {
  const r = rig();
  r.g.inv.ensure(T).money = 2000; // $20 on hand: at most $7 can go, the hospital's $15 floor leaves $8 owed
  r.g.outcomes.wasted(T, [0, 0]);
  const e = r.events.find((x) => x.type === 'wasted')!.e;
  assert.equal(e.paid, 700); assert.equal(e.debt, 800); assert.equal(e.debtTotal, 800);
  assert.equal(r.g.inv.ensure(T).money, 1300, 'lost exactly 35%');
  r.g.inv.addMoney(T, 1000, 'job');
  assert.equal(r.g.outcomes.debt.get(T), 300, 'half the $10 went to the collector');
  r.g.inv.ensure(T).savings = 50000; r.g.inv.withdraw(T, 10000);
  assert.equal(r.g.outcomes.debt.get(T), 300, 'a withdrawal from your own savings is not income');
  assert.equal(r.g.payHospital(), 300); assert.equal(r.g.outcomes.debt.get(T), undefined);
  const m = r.g.inv.ensure(T).money; r.g.inv.addMoney(T, 1000, 'job'); assert.equal(r.g.inv.ensure(T).money, m + 1000, 'nothing taken once settled');
});

test('death cost cap: never more than 35% of cash on hand, whatever the wallet', () => {
  for (const wallet of [500, 10000, 30000, 100000, 1000000]) {
    const r = rig(); r.g.inv.ensure(T).money = wallet;
    r.g.outcomes.wasted(T, [0, 0]);
    const lost = wallet - r.g.inv.ensure(T).money;
    assert.ok(lost <= Math.floor(wallet * 0.35), `$${wallet / 100}: lost $${lost / 100}`);
  }
});

test('custody screen: every way out priced, with hours and the property; the night lets you out at seven and the judge takes the fine', () => {
  const r = rig();
  r.g.inv.ensure(T).money = 50000; r.g.inv.give(T, 'item.snub', 1);
  r.g.policeSys.setPayoff('pct.gramercy', 0.4);
  r.g.outcomes.arrested(T, 'pct.gramercy', 2, ['shooting']);
  const v = r.g.custodyView()!;
  const by = Object.fromEntries(v.options.map((o) => [o.how, o]));
  assert.deepEqual(Object.keys(by).sort(), ['bail', 'desk', 'lawyer', 'night']);
  assert.equal(by.lawyer.cents, LAWYER_FEE + v.fine); assert.ok(by.lawyer.propertyBack && !by.bail.propertyBack && !by.night.propertyBack);
  assert.ok(by.desk.chance! > 0 && by.desk.chance! <= 0.95);
  assert.ok(by.bail.by!.includes(N));
  assert.ok(by.desk.hours < by.bail.hours && by.bail.hours < by.lawyer.hours && by.night.hours >= 4);
  assert.ok(r.g.release('night'));
  assert.equal(r.g.clock.clock.minutes, MORNING * 60, 'out at seven');
  assert.equal(r.g.inv.ensure(T).money, 50000 - v.fine, 'the wallet came back from the clerk, less the fine');
  assert.ok(r.g.outcomes.held(T, 'pct.gramercy').some((i) => i.id === 'item.snub'), 'the gun stays with the property clerk');
});

test('the night when broke: time served, no debt; the lawyer can draw on savings; a refused envelope is kept and the desk closes', () => {
  const r = rig();
  r.g.inv.ensure(T).money = 300;
  r.g.outcomes.arrested(T, 'pct.gramercy', 3, ['shooting']);
  r.g.release('night');
  assert.equal(r.g.inv.ensure(T).money, 0, '20% to the clerk, the rest to the judge');
  assert.equal(r.g.outcomes.debt.get(T), undefined);
  // lawyer from savings
  r.g.inv.ensure(T).money = 0; r.g.inv.ensure(T).savings = 100000;
  r.g.outcomes.arrested(T, 'pct.gramercy', 1, ['theft']);
  assert.ok(r.g.custodyView()!.options.find((o) => o.how === 'lawyer')!.affordable);
  assert.ok(r.g.release('lawyer'));
  // an honest desk: the envelope comes back to you
  r.g.policeSys.setPayoff('pct.gramercy', 0.3); r.g.policeSys.pct('pct.gramercy').corruptibility = 0;
  r.g.inv.ensure(T).money = 50000;
  let refused = 0;
  for (let i = 0; i < 20 && !refused; i++) {
    r.g.outcomes.arrested(T, 'pct.gramercy', 1, ['theft']);
    const before = r.g.inv.ensure(T).money;
    if (!r.g.release('desk')) { refused++; assert.equal(r.g.inv.ensure(T).money, before, 'kept the envelope'); assert.ok(!r.g.custodyView()!.options.some((o) => o.how === 'desk')); }
    if (r.g.outcomes.custody) r.g.release('night');
  }
  assert.ok(refused > 0);
});

test('release: the hours pass for the world and the event says where you walk out', () => {
  const r = rig();
  r.g.inv.ensure(T).money = 100000;
  r.g.outcomes.arrested(T, 'pct.gramercy', 1, ['theft']);
  let rel: any = null; r.g.on('released', (e) => (rel = e));
  const m0 = r.g.clock.clock.day * 1440 + r.g.clock.clock.minutes;
  assert.ok(r.g.release('lawyer'));
  assert.equal(r.g.clock.clock.day * 1440 + r.g.clock.clock.minutes - m0, 180);
  const pct = r.g.policeSys.pct('pct.gramercy');
  assert.deepEqual([rel.at.x, rel.at.z], [pct.station[0], pct.station[1]]);
  assert.equal(rel.finePaid, r.events.find((x) => x.type === 'arrested')!.e.fine);
});

test('mission checkpoint: wasted inside a mission can be retried with nothing lost', () => {
  const r = rig();
  r.g.inv.ensure(T).money = 30000; r.g.inv.give(T, 'item.ammo_38', 24);
  const ammo = r.g.inv.ensure(T).items.get('item.ammo_38');
  r.g.checkpoint();
  r.g.outcomes.wasted(T, [0, 0]);
  const e = r.events.find((x) => x.type === 'wasted')!.e;
  assert.equal(e.checkpoint, true);
  assert.ok(r.g.inv.ensure(T).money < 30000);
  assert.ok(r.g.retryCheckpoint());
  assert.equal(r.g.inv.ensure(T).money, 30000);
  assert.equal(r.g.inv.ensure(T).items.get('item.ammo_38'), ammo);
  r.g.clearCheckpoint(); assert.ok(!r.g.retryCheckpoint());
});

import { observe } from '../police/description';
import { Rng } from '../core/rng';
import { ON_FILE_MINUTES } from '../police/police';
const officerDown = (r: ReturnType<typeof rig>) => {
  r.g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['officer_down'], desc: observe(r.g.appearance(), 1, new Rng(4)), lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as any);
  r.g.outcomes.wasted(T, [0, 0]); // six hours in the hospital: the active case cools off
  r.g.equip('weapon.fists'); for (const it of r.g.inv.illicit(T)) r.g.inv.take(T, it.id, it.qty); // walking about, nothing on him
  return r.g.policeSys.precinctAt(0, 0).id;
};

test('officer down: the case clears with the hospital stay, the description stays on file three days, a beat cop there knows the face up close', () => {
  const r = rig(); const pct = officerDown(r);
  assert.equal(r.g.policeSys.reports.length, 0, 'the active report is gone');
  assert.equal(r.g.policeSys.onFile.length, 1); assert.equal(r.g.policeSys.onFile[0].precinct, pct);
  // a beat cop 25 m off doesn't place him; at 6 m he does, and the case reopens
  const far = r.g.policeSys.addUnit('foot', pct, 0, -25); far.yaw = 0;
  r.step(3);
  assert.ok(!r.events.some((x) => x.type === 'police' && x.e.kind === 'recognised'), 'not from across the street');
  const near = r.g.policeSys.addUnit('foot', pct, 0, -6); near.yaw = Math.PI; // strolling his beat, looking about
  const t = r.until(() => r.events.some((x) => x.type === 'police' && x.e.kind === 'recognised'), 40);
  assert.ok(t >= 0, 'a beat cop on his rounds places the face');
  assert.ok(r.g.policeSys.reports.some((x) => x.kinds.includes('officer_down')), 'the case is open again');
  assert.equal(r.g.policeSys.onFile.length, 0);
});

test('the file: a change of clothes clears it; so does the desk sergeant; otherwise it lapses after three days', () => {
  const a = rig(); officerDown(a);
  const other = a.g.inv.ensure(T).outfits; const next = [...a.g.reg.outfits.keys()].find((o) => o !== a.g.inv.ensure(T).wearing)!;
  other.add(next); a.g.changeOutfit(next, true);
  assert.equal(a.g.policeSys.onFile.length, 0, 'new clothes, new man');

  const b = rig(); const pct = officerDown(b);
  b.g.inv.ensure(T).money = 100000; b.g.policeSys.setPayoff(pct, 1);
  let res: string = 'refused'; for (let i = 0; i < 10 && res !== 'cleared'; i++) res = b.g.fixFile(pct, 6000);
  assert.equal(res, 'cleared'); assert.equal(b.g.policeSys.onFile.length, 0);
  assert.equal(b.g.fixFile(pct, 6000), 'nothing', 'nothing left to lose');

  const c = rig(); const p3 = officerDown(c);
  c.g.passTime(ON_FILE_MINUTES / 60 + 1, 'wait');
  const cop = c.g.policeSys.addUnit('foot', p3, 0, -6); cop.yaw = Math.PI;
  c.step(12);
  assert.equal(c.g.policeSys.onFile.length, 0, 'lapsed');
  assert.ok(!c.events.some((x) => x.type === 'police' && x.e.kind === 'recognised'));
});

test('retry goes back to the step: money, pockets, rounds in the gun and health as they were when it began, after a knockout and after an arrest', () => {
  for (const how of ['wasted', 'arrested'] as const) {
    const r = rig(), inv = () => r.g.inv.ensure(T), hp = () => r.g.healthSys.state('player')!.hp; inv().money = 30000; r.g.checkpoint(); r.g.stepCheckpoint('m#0');
    // earned, picked up and fired in the steps before
    inv().money = 45000; r.g.inv.give(T, 'item.ammo_38', 12); inv().loaded.set('weapon.service', 3); r.g.stepCheckpoint('m#2'); const ammo = inv().items.get('item.ammo_38'), gun = r.g.inv.has(T, 'item.service');
    inv().loaded.set('weapon.service', 0); r.g.inv.give(T, 'item.ammo_38', -6);
    if (how === 'wasted') r.g.outcomes.wasted(T, [0, 0]); else { r.g.outcomes.arrested(T, 'pct.gramercy', 1, ['theft']); r.g.release('lawyer'); }
    assert.ok(inv().money < 45000, `${how} costs him`); assert.ok(r.g.retryStep('m#2')); assert.equal(inv().money, 45000, how); assert.equal(inv().items.get('item.ammo_38'), ammo, how); assert.equal(inv().loaded.get('weapon.service'), 3, how); assert.equal(r.g.inv.has(T, 'item.service'), gun, how); assert.equal(hp(), 100, how);
    assert.ok(!r.g.retryStep('m#5')); r.g.clearCheckpoint(); assert.ok(!r.g.retryStep('m#2'), 'the job is over');
  }
});
test('retry: who tries again does so with his whole health, whatever he had when the step began', () => {
  const r = rig(); r.g.healthSys.state('player')!.hp = 12; r.g.stepCheckpoint('m#1'); assert.ok(r.g.retryStep('m#1')); assert.ok(Math.abs(r.g.healthSys.state('player')!.hp - 100) < 1, `${r.g.healthSys.state('player')!.hp}`);
});
