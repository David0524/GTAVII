/** The story's parts have the body their name says. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAppearance } from '../src/characters/body/appearance';
import { npcSeed, sexOf } from '../src/engine/npcSeed';

test('the stick-up man is a man, the stoop wife a woman, whatever the seed; a shopper keeps his own', () => {
  for (let s = 1; s < 60; s++) { assert.equal(generateAppearance(npcSeed('npc.stickup_man', s)).sex, 1); assert.equal(generateAppearance(npcSeed('npc.stoop_wife', s)).sex, 0); assert.equal(npcSeed('npc.shopper', s), s); }
  assert.equal(sexOf('npc.served_man'), 1); assert.equal(sexOf('npc.woman'), 0); assert.equal(sexOf('npc.beat_cop'), null);
});
