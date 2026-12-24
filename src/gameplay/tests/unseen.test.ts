import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

// playtest: the movers took Teddy from 60 to 17 behind the elevator's black screen; four deaths in a row at the hospital's door, from the same man
const two = { id: 'x', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] } as const;
test('nobody hurts the player while he sees a black screen, a card or a film, or rides an elevator; nor in the first moment after', () => {
  const r = rig('char.teddy_arce', { armed: false }), hp = () => r.g.healthSys.state('player')!.hp; r.g.beginCombatObjective(two as never, [0, 0, 0]);
  r.g.setUnseen(true); for (let i = 0; i < 600; i++) r.step(1 / 30); assert.equal(hp(), 100, '20 s behind the black');
  for (const type of ['melee', 'bullet', 'blast'] as const) (r.g as unknown as { applyDamage(i: string, d: object): unknown }).applyDamage('player', { amount: 50, type }); assert.equal(hp(), 100);
  r.g.setUnseen(false); for (let i = 0; i < 20; i++) r.step(1 / 30); assert.equal(hp(), 100, 'the first moment is his');
  for (let i = 0; i < 600; i++) r.step(1 / 30); assert.ok(hp() < 100, 'then the fight goes on');
});
