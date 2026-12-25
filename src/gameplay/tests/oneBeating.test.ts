import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

// M4, pl24: two men beaten with 36 blows were called in as thirteen assaults
test('one man beaten is one assault, whoever tells it; another man, or a minute later, is another', () => {
  const r = rig(); const ids = (o: { victim: string }) => r.g.crime('assault', { ...o, visible: true })!.id;
  const a = ids({ victim: 'x' }), b = ids({ victim: 'x' }), c = ids({ victim: 'y' }); assert.equal(a, b); assert.notEqual(a, c);
  r.step(20); assert.equal(ids({ victim: 'x' }), a, 'the same beating goes on'); r.step(30); assert.equal(ids({ victim: 'x' }), a, 'counted from the last blow');
  r.step(50); assert.notEqual(ids({ victim: 'x' }), a);
  assert.notEqual(r.g.crime('homicide', { victim: 'x' })!.id, r.g.crime('homicide', { victim: 'x' })!.id, 'only blows are run together');
});

test('the report of a brawl names each man once', () => {
  const r = rig(); r.sim.add('w1', 6, 0, { yaw: Math.atan2(6, 0), nerve: 0.9 }); r.g.on('crimeWitnessed', () => undefined);
  for (let i = 0; i < 12; i++) { r.g.crime('assault', { victim: i % 2 ? 'x' : 'y', visible: true }); r.step(0.4); }
  const w = r.g.witnesses.list.get('w1') ?? [...r.g.witnesses.list.values()][0]; assert.ok(w, 'somebody saw it'); assert.equal(w.kinds.length, 2);
});

test('no prompt while somebody of the story speaks to him', () => {
  const r = rig(); const g = r.g as unknown as { contextAction(): unknown; cover: { near: () => object } }; g.cover.near = () => ({});
  assert.ok(g.contextAction(), 'cover is offered'); r.g.setStory({ talking: true }); assert.equal(g.contextAction(), null); r.g.setStory({ talking: false }); assert.ok(g.contextAction());
});
