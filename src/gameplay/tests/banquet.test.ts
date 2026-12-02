import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { Seating } from '../economy/seating';

test('seating: feuds can not share a table; the key buyers sit with the host; likes add up', () => {
  const s = new Seating([
    { id: 'gimbel', key: true, likes: ['strauss'] }, { id: 'strauss', feuds: ['kallis'] }, { id: 'kallis' }, { id: 'nick' },
  ], [{ id: 'head', seats: 3, host: true }, { id: 'side', seats: 3 }]);
  s.seat('nick', 'head'); s.seat('gimbel', 'side'); s.seat('strauss', 'side'); s.seat('kallis', 'side');
  const bad = s.check();
  assert.equal(bad.ok, false); assert.deepEqual(bad.feuds, [['kallis', 'strauss']]); assert.deepEqual(bad.keyMissing, ['gimbel']);
  s.seat('gimbel', 'head'); s.seat('strauss', 'head');
  const good = s.check();
  assert.ok(good.ok, JSON.stringify(good)); assert.equal(good.happiness, 1);
  assert.equal(s.seat('kallis', 'head'), false, 'the head table is full');
});

test("the banquet: find the man by his tells, remove him quietly; a guest who sees it blows it", () => {
  const mk = (guestFacing: number) => {
    const r = rig('char.nick_varelas');
    r.g.spawnCombatant({ id: 'bellhop', faction: 'hood', squad: 'k', pos: [0, 0, -2.2], yaw: 0, weapon: null });
    r.g.beginRoom('banquet', [{ id: 'bellhop', actor: 'bellhop', truth: true, tells: [{ text: 'A vial in his cuff', subtle: 0.5 }] }, { id: 'waiter', at: [3, -3], tells: [{ text: 'Sweating in the heat', subtle: 0.2 }] }]);
    r.g.beginStealth({ watchers: [{ id: 'guest', at: [0, -6], yaw: guestFacing }], zones: [] });
    return r;
  };
  const a = mk(0); // the guest faces away (-z), the bellhop is behind him from the guest's view? he's at z=-1, guest at z=-6 facing -z: away
  assert.ok(!a.g.inspect('banquet', 'bellhop')!.tells.includes('A vial in his cuff'), 'Nick misses it at a glance');
  a.step(4.5); // watch him for a while from 2 m behind him
  assert.ok(a.g.inspect('banquet', 'bellhop')!.tells.includes('A vial in his cuff'));
  assert.equal(a.g.guessRoom('banquet', 'bellhop')!.correct, true);
  a.g.setContext({ crouch: true, speed: 0.5 });
  a.pos[2] = -1.0; // step in behind him
  assert.ok(a.g.takedown(), 'from behind, unaware');
  assert.equal(a.g.stealthView().detected, false, 'nobody saw');
  const b = mk(Math.PI); // the guest faces the bellhop
  const ev: any[] = []; b.g.on('stealth', (e: any) => ev.push(e));
  b.g.setContext({ crouch: true, speed: 0.5 });
  b.pos[2] = -1.0;
  assert.ok(b.g.takedown());
  assert.ok(b.g.stealthView().detected, 'a guest saw it');
  assert.ok(ev.some((e) => e.kind === 'spotted' && e.resolution === 'detected'));
});
