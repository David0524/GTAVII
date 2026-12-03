import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../index';

test('new game loadouts follow the story: Teddy fists only (his revolver comes back in M7), the snub-nose in Delphine handbag, Nick unarmed; nothing shows', () => {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } });
  const guns = (lead: string) => g.inv.weapons(lead).filter((w) => g.reg.weapon(w).class !== 'melee');
  assert.deepEqual(guns('char.teddy_arce'), [], 'Teddy: fists only');
  assert.equal(guns('char.delphine_moore').length, 1, 'Delphine: the snub-nose (the Halvorsen Pocketbook) from M6; M27 hands it to her');
  assert.ok(g.inv.has('char.delphine_moore', 'item.handbag'));
  assert.deepEqual(guns('char.nick_varelas'), [], 'Nick never fights; he hires muscle');
  // no VISIBLE firearm at new game for anyone (her snub-nose rides in the handbag)
  for (const lead of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) {
    g.bindPlayer({ id: 'player', lead, position: () => [0, 0, 0], aim: () => ({ origin: [0, 1.5, 0], dir: [0, 0, -1] }) });
    g.setContext({ tempF: 84 });
    assert.deepEqual(g.concealment()!.visible, [], `${lead}: nothing shows`);
  }
  assert.ok(g.inv.has('char.teddy_arce', 'item.key_corwin'), 'his key to the Corwin');
});
