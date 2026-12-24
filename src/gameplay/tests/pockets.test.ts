import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rig } from './harness';
import { eaten } from '../items/edible';
import { fromContentTrigger, RandomEvents } from '../meta/randomEvents';

const T = 'char.teddy_arce';
test('what the shops sell to eat, drink or smoke can be used, and nothing else of theirs', () => {
  const words = new Set<string>(); for (const s of JSON.parse(fs.readFileSync('content/shops.json', 'utf8')).shops) for (const x of s.sells ?? []) if (typeof x === 'string' && !x.startsWith('item.')) words.add(x.replace(/\s+\$?[\d.]+¢?$/, ''));
  const yes = [...words].filter((w) => eaten(w)), no = [...words].filter((w) => !eaten(w)); if (process.env.SHOW) console.log(yes, no);
  for (const w of ['cruller', 'candy bar', 'chewing gum', 'cigar', 'bottle of wine', 'bottle of rye', 'soda']) assert.ok(yes.includes(w), w);
  for (const w of no) assert.ok(!/bar 15|cruller|sandwich|soup|coffee/.test(w), w);
});
test('a cruller helps a little, rye goes to the head, gauze is not wasted on a whole man', () => {
  const r = rig(T, { armed: false }), inv = r.g.inv, add = (id: string, name: string) => { r.g.reg.items.set(id, { id, name, kind: 'misc', price: 20, stack: 5, sellable: false } as never); inv.give(T, id, 1); }, h = () => r.g.healthSys.state('player')!;
  add('item.cruller', 'Cruller'); add('item.bottle_of_rye', 'Bottle of rye'); h().hp = 50; assert.ok(r.g.use('item.cruller')); assert.ok(h().hp > 50 && h().hp < 60); assert.ok(!inv.has(T, 'item.cruller'));
  assert.ok(r.g.use('item.bottle_of_rye')); assert.ok(inv.ensure(T).intox > 0.5); inv.give(T, 'item.bandage', 1); h().hp = h().maxHp; assert.equal(r.g.useRefusal('item.bandage'), 'You\'re not hurt.'); assert.ok(!r.g.use('item.bandage')); assert.ok(inv.has(T, 'item.bandage'));
  h().hp = 40; assert.ok(r.g.use('item.bandage'));
});
test('put down and picked up again: a gun with its state, rounds all at once; a key stays', () => {
  const r = rig(T, { armed: false }), inv = r.g.inv; inv.give(T, 'item.service', 1); inv.give(T, 'item.ammo_38', 17); inv.give(T, 'item.key_corwin', 1); r.g.equip('weapon.service');
  assert.equal(r.g.drop('item.key_corwin').ok, false); assert.ok(r.g.drop('item.service').ok); assert.equal(r.g.pc.weapon, 'weapon.fists'); assert.ok(!inv.has(T, 'item.service')); assert.ok(r.g.drop('item.ammo_38').ok); assert.equal(inv.count(T, 'item.ammo_38'), 0);
  assert.equal(r.g.contextAction()?.kind, 'pickUp'); r.g.loot(); r.g.loot(); assert.ok(inv.has(T, 'item.service')); assert.equal(inv.count(T, 'item.ammo_38'), 17); assert.equal(r.g.loose.length, 0);
  assert.equal(r.g.drop('item.service').ok, true); assert.equal(r.g.drop('item.service').ok, false, 'he has none left');
});
test('the police look for what the lead has on: his own clothes by the act, bought ones by their pieces', () => {
  const r = rig('char.delphine_moore', { armed: false }), said = () => r.g.wardrobe.look('char.delphine_moore').words.join(', ');
  assert.equal(said(), 'dark red dress'); r.g.setStory({ act: 2 }); assert.match(said(), /^tan raincoat, cream blouse/); r.g.setStory({ act: 3 }); assert.match(said(), /pantsuit/);
  r.g.inv.ensure('char.delphine_moore').outfits.add('outfit.delphine_plain'); r.g.wardrobe.change('char.delphine_moore', 'outfit.delphine_plain', { atHome: true }); assert.match(said(), /cream blouse, brown skirt/);
});
test('office talk is for the working week', () => {
  const E = new RandomEvents(), t = fromContentTrigger({ id: 'trigger.a', volume: { at: 'x', radius: 12 }, when: { days: 'weekday' }, do: [{ type: 'overhear' }] }, () => [0, 0])!; E.load([t]);
  const w = { x: 0, z: 0, minutes: 600, day: 3, heat: false, inMission: false, act: 1 }; assert.equal(E.tick({ ...w, date: '1974-06-22' }), null, 'a Saturday'); assert.ok(E.tick({ ...w, date: '1974-06-24' }), 'a Monday');
  const N = new RandomEvents(); N.load([{ ...t, days: 'weekend', time: ['22:00', '02:00'] }]); assert.ok(N.tick({ ...w, minutes: 60, date: '1974-06-24' }), 'Sunday night, one o\'clock'); assert.equal(new RandomEvents().tick({ ...w, date: '1974-06-24' }), null);
});
test('an officer who sees him strike the first blow of a story fight calls it an assault; one who comes later does not', () => {
  const go = (theySwing: boolean) => { const r = rig('char.teddy_arce', { armed: false }), M = r.g.melee as unknown as { emit(k: string, e: object): void }; r.g.beginCombatObjective({ id: 'x', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 1 }] } as never, [0, 0, 0]);
    const a = [...r.g.ai.agents.values()][0], cop = r.g.policeSys.addUnit('foot', r.g.policeSys.precinctAt(0, 0).id, 0, -6); cop.yaw = Math.PI; cop.yaw = 0; if (theySwing) M.emit('windup', { id: a.id, kind: 'light' });
    for (const y of [0, Math.PI]) { cop.yaw = y; M.emit('hit', { attacker: r.g.suspect()!.id, target: a.id, damage: 1, region: 'torso', kind: 'light', blocked: false, counter: false, push: [0, 1] }); } return r.g.policeSys.reports.length; };
  assert.equal(go(false), 1); assert.equal(go(true), 0);
});
