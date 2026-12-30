import test from 'node:test'; import assert from 'node:assert/strict'; import { EXTRAS, partAt, partOf } from '../src/cinematics/extras';
test('the men of a film are the men of the fight after it (M2: two movers)', () => {
  assert.equal(partAt('npc.prentiss_mover', 0), partOf('npc.prentiss_mover', [])); assert.equal(partAt('npc.prentiss_mover', 1), partOf('npc.prentiss_mover', ['npc.prentiss_mover:0']));
  assert.equal(partAt('npc.prentiss_mover', 2), 'npc.prentiss_mover:0'); assert.equal(partAt('npc.shopper', 0), null); assert.ok(EXTRAS.every((e) => e.age >= 21));
});
