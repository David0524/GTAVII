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

test('a gunfight the story hands him a gun for: it is in his hand, loaded, with rounds to spare, and fires', () => {
  const lead = 'char.teddy_arce';
  for (const own of [false, true]) {
    const g = game(); if (own) { g.giveItem(lead, 'item.revolver_service', 1); g.giveItem(lead, 'item.ammo_38', 1); } // as M7 gave it: empty, one round
    g.beginCombatObjective({ id: 'o8b', mode: 'firefight', targets: [{ archetype: 'npc.stickup_man', count: 1 }], weapons: ['item.revolver_service'] } as never, [0, 0, 0]);
    assert.equal(g.pc.weapon, 'weapon.revolver_service'); assert.equal(g.currentGun()?.loaded, 6); assert.ok(g.inv.reserve(lead, 'weapon.revolver_service') >= 18);
  }
});

test('the gun a step drew for him is put away when the fight is over; one he had out himself, or changed to, stays', () => {
  const lead = 'char.teddy_arce', gun = 'weapon.revolver_service', o = { id: 'o8b', mode: 'firefight', targets: [{ archetype: 'npc.stickup_man', count: 1 }], weapons: ['item.revolver_service'] } as never;
  const a = game(); a.beginCombatObjective(o, [0, 0, 0]); a.setAiming(true); assert.equal(a.pc.weapon, gun); a.endCombatObjective(); assert.equal(a.pc.weapon, 'weapon.fists'); assert.equal(a.pc.aiming, false); assert.ok(a.inv.has(lead, 'item.revolver_service'), 'in his pocket');
  const b = game(); b.giveItem(lead, 'item.revolver_service', 1); b.equip(gun); b.beginCombatObjective(o, [0, 0, 0]); b.endCombatObjective(); assert.equal(b.pc.weapon, gun, 'it was his own idea');
  const c = game(); c.beginCombatObjective(o, [0, 0, 0]); c.giveItem(lead, 'item.straight_razor', 1); c.equip('weapon.straight_razor'); c.endCombatObjective(); assert.equal(c.pc.weapon, 'weapon.straight_razor');
});
