import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { adaptNarrative } from '../data/narrativeAdapter';
import { Gameplay } from '../index';

const F = (n: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative', `${n}.json`), 'utf8'));
const content = () => adaptNarrative({ ammo: F('ammo'), consumables: F('consumables'), keys: F('keys'), evidence: F('evidence'), weapons: F('weapons'), shops: F('shops'), precincts: F('precincts') }, () => {});
const game = () => {
  const g = new Gameplay({ quality: 'high', content: content() as any });
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => [0, 0, 0], aim: () => ({ origin: [0, 1.5, 0], dir: [0, 0, -1] }) });
  return g;
};

test('every weapon in the real catalogue can be given and equipped (oversight: the wheel got silent failures)', () => {
  const g = game(); const lead = 'char.teddy_arce';
  const cat = g.weaponCatalog();
  assert.ok(cat.length >= 10, `catalogue ${cat.length}`);
  for (const w of cat) {
    assert.ok(g.giveItem(lead, w.item, 1), `give ${w.item}`);
    assert.ok(g.inv.weapons(lead).includes(w.weapon), `${w.item} → ${w.weapon} in his weapons`);
    g.equip(w.weapon); assert.equal(g.pc.weapon, w.weapon, `equip ${w.weapon}`);
  }
});

test('any id form resolves: the canon id, the old placeholder (item.snub), the weapon id; an unknown gun is refused loudly', () => {
  const g = game(); const lead = 'char.teddy_arce';
  assert.equal(g.resolveItemId('item.snub'), 'item.mercer_38_pocketbook');
  assert.equal(g.resolveItemId('item.service'), 'item.revolver_service');
  const svc = g.weaponCatalog().find((w) => w.item === 'item.revolver_service')!;
  assert.equal(g.resolveItemId(svc.weapon), 'item.revolver_service', 'weapon.* → its item');
  assert.ok(g.giveItem(lead, 'item.snub', 1)); assert.ok(g.inv.has(lead, 'item.mercer_38_pocketbook'));
  const notes: any[] = []; g.on('notice', (e: any) => { if (e.kind === 'unknownItem') notes.push(e); });
  const warn = console.warn; console.warn = () => {};
  try { assert.equal(g.giveItem(lead, 'weapon.ray_gun', 1), false); } finally { console.warn = warn; }
  assert.equal(notes.length, 1, 'refused with a notice, not registered as a misc item');
  assert.ok(!g.reg.items.has('weapon.ray_gun'));
  assert.ok(g.giveItem(lead, 'item.sugar_sack', 1), 'a quest prop the catalogue lacks is still registered');
});
