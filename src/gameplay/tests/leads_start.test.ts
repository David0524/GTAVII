import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../index';

test('new game loadouts follow the story: Teddy and Delphine carry no firearm (Teddy gets his revolver back in M7)', () => {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } });
  const guns = (lead: string) => g.inv.weapons(lead).filter((w) => g.reg.weapon(w).class !== 'melee');
  assert.deepEqual(guns('char.teddy_arce'), [], 'Teddy: fists only');
  assert.deepEqual(guns('char.delphine_moore'), [], 'Delphine: no firearm');
  assert.ok(g.inv.has('char.teddy_arce', 'item.key_corwin'), 'his key to the Corwin');
});
