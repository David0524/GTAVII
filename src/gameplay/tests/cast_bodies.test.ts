import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

const MAYHEW = 'char.carl_mayhew', ODESSA = 'char.odessa_pruitt';
type V3 = [number, number, number];
const body = (at: V3) => ({ pos: () => at, yaw: () => 0 });
const hurt = (g: ReturnType<typeof rig>['g'], id: string, amount: number) => (g as unknown as { applyDamage(id: string, d: object): unknown }).applyDamage(id, { amount, type: 'bullet', region: 'torso' });

test('a story character in the world can be hit, and his death is essentialKilled, once', () => {
  const r = rig(), dead: string[] = []; r.g.on('essentialKilled', (e) => dead.push(e.id));
  assert.ok(!r.g.hitboxes().some((h) => h.id === MAYHEW));
  r.g.bindCast(MAYHEW, body([3, 0, 0]));
  assert.ok(r.g.hitboxes().some((h) => h.id === MAYHEW), 'bullets can find him');
  hurt(r.g, MAYHEW, 60); assert.deepEqual(dead, [], 'one round is not the end of him');
  for (let i = 0; i < 8; i++) hurt(r.g, MAYHEW, 60);
  assert.deepEqual(dead, [MAYHEW]);
});

test('the player cannot lock on to him or hit him with fists', () => {
  const r = rig(); r.g.bindCast(MAYHEW, body([0, 0, -1]));
  assert.equal(r.g.aimTargets().find((t) => t.id === MAYHEW)?.hostile, false);
  const hits: string[] = []; r.g.on('hit', (e) => hits.push(e.target));
  for (let i = 0; i < 5; i++) { r.g.meleeAttack('light'); r.step(1); }
  assert.ok(!hits.includes(MAYHEW), hits.join());
});

test('released: gone from every list; an old release never removes the body that replaced it', () => {
  const r = rig(), first = r.g.bindCast(MAYHEW, body([3, 0, 0])), second = r.g.bindCast(MAYHEW, body([5, 0, 0]));
  first(); assert.ok(r.g.hitboxes().some((h) => h.id === MAYHEW));
  second(); assert.ok(!r.g.hitboxes().some((h) => h.id === MAYHEW));
  assert.ok(!r.g.essential.has(MAYHEW) && !r.g.melee.fighters.has(MAYHEW) && !r.g.healthSys.state(MAYHEW));
});

test('the enemy goes for the one the player must protect, and only then', () => {
  const r = rig(); r.g.bindCast(ODESSA, body([2, 0, 0]));
  assert.ok(!r.g.combatTargets().some((t) => t.id === ODESSA));
  r.g.beginCombatObjective({ id: 'o2b', mode: 'defend', protect: ODESSA, targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [0, 0, 0], 0);
  assert.equal(r.g.combatTargets().find((t) => t.id === ODESSA)?.team, 'player');
  for (let i = 0; i < 9; i++) hurt(r.g, ODESSA, 60);
  assert.ok(!r.g.combatTargets().some((t) => t.id === ODESSA), 'not once she is dead');
  assert.equal(r.g.combatObjectiveState()?.failed, 'protect_down');
});
