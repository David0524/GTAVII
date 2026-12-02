import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { BILL_BASE, LAWYER_FEE, MORNING } from '../outcomes';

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
  r.g.inv.ensure(T).money = 2000; // $20 on hand against an $85+ bill
  r.g.outcomes.wasted(T, [0, 0]);
  const e = r.events.find((x) => x.type === 'wasted')!.e;
  assert.equal(e.paid, 2000); assert.ok(e.debt >= BILL_BASE - 2000); assert.equal(e.debtTotal, e.debt);
  const owed = r.g.outcomes.debt.get(T)!;
  r.g.inv.addMoney(T, 4000, 'job');
  assert.equal(r.g.outcomes.debt.get(T), owed - 2000, 'half the $40 went to the collector');
  assert.equal(r.g.inv.ensure(T).money, 2000);
  r.g.inv.ensure(T).savings = 50000; r.g.inv.withdraw(T, 10000);
  assert.equal(r.g.outcomes.debt.get(T), owed - 2000, 'a withdrawal from your own savings is not income');
  // the cashier: pay it off
  const paid = r.g.payHospital();
  assert.equal(paid, owed - 2000); assert.equal(r.g.outcomes.debt.get(T), undefined);
  r.g.inv.addMoney(T, 1000, 'job'); assert.equal(r.g.inv.ensure(T).money, 12000 - paid + 1000, 'nothing taken once settled');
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
