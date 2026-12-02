import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rig } from './harness';
import { loadLuxury, parseMoney } from '../economy/luxury';

const LUX = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative/luxury.json'), 'utf8'));
const T = 'char.teddy_arce', N = 'char.nick_varelas', D = 'char.delphine_moore';
const lux = (lead = T) => { const r = rig(lead); assert.deepEqual(r.g.loadLuxury(LUX), [], 'loads clean'); r.g.inv.ensure(lead).money = 500000; return r; };

test("narrative's luxury file: 19 goods priced in dollars, homes per lead with rent periods, equity and garages", () => {
  const { goods, homes } = loadLuxury(LUX);
  assert.equal(goods.length, 19);
  assert.equal(goods.find((g) => g.id === 'lux.suit_abramowitz')!.price, 42000);
  assert.deepEqual(parseMoney('$45 a week'), { cents: 4500, per: 'week' });
  assert.deepEqual(parseMoney('$2,100 equity share'), { cents: 210000, per: null });
  const penn = homes.find((h) => h.id === 'home.delphine_penn_2br')!;
  assert.equal(penn.buy, 210000); assert.equal(penn.garage, 3500); assert.equal(penn.rent!.per, 'month');
  assert.ok(homes.find((h) => h.id === 'home.nick_murray_hill')!.garageIncluded, "the townhouse's own garage");
});

test('outfit goods are tailoring at their seller; the perk applies while worn (custom shoes: a longer sprint)', () => {
  const r = lux();
  const shoes = r.g.luxuryView().find((g) => g.id === 'lux.shoes_custom')!;
  assert.equal(r.g.buyLuxury('lux.shoes_custom'), 'ordered', 'five days at the cobbler');
  r.g.passTime(5 * 24, 'wait');
  assert.equal(r.g.collectTailoring(shoes.sellerId).length, 1);
  assert.ok(r.g.ownsLux('lux.shoes_custom'));
  const colour = r.g.closet.pieces.get('lux.shoes_custom')!.colours[0];
  // sprint to exhaustion, without and with them
  const sprint = () => { const li = r.g.inv.ensure(T); li.stamina.value = li.stamina.max; li.stamina.exhausted = false; let t = 0; r.g.setContext({ speed: 7, sprinting: true }); while (!li.stamina.exhausted && t < 120) { r.step(0.1); t += 0.1; } return t; };
  const bare = sprint();
  assert.ok(r.g.wearLook([{ piece: 'lux.shoes_custom', colour }], { atHome: true }));
  assert.ok(r.g.wearingLux('lux.shoes_custom'));
  const shod = sprint();
  assert.ok(shod > bare * 1.05, `sprint ${bare.toFixed(1)} s → ${shod.toFixed(1)} s`);
});

test('accessories and gifts are owned, set <id>.<lead> for narrative, and the pinkie ring helps collections; the cufflinks fit Nick only', () => {
  const r = lux();
  assert.equal(r.g.buyLuxury('lux.cufflinks'), 'doesnt_fit');
  assert.equal(r.g.buyLuxury('lux.watch_steel'), 'owned');
  assert.equal(r.g.buyLuxury('lux.watch_steel'), 'owned_already');
  assert.ok((r.g as any).flags.has(`lux.watch_steel.${T}`), 'the flag narrative reads: <id>.<lead>');
  // the ring: fewer failed collections over many tries
  const fails = (ring: boolean) => { const q = lux(); if (ring) q.g.buyLuxury('lux.pinkie_ring'); let f = 0; for (let i = 0; i < 400; i++) { q.g.passTime(10, 'wait'); const res = q.g.economy.attempt(T, 'crime.collections'); if (!res.ok && res.reason !== 'no_supply' && res.reason !== 'unavailable') f++; } return f; };
  const without = fails(false), withRing = fails(true);
  assert.ok(withRing < without, `fails ${without} → ${withRing}`);
});

test('the home ladder: open by the story, rent up front then each period, a stash limit, a cheaper garage, eviction after two missed', () => {
  const r = lux();
  assert.equal(r.g.moveIn('home.teddy_corwin_11'), 'not_open', 'after M19');
  r.g.setFlags(['done:mission.rewiring']);
  const m0 = r.g.inv.ensure(T).money;
  assert.equal(r.g.moveIn('home.teddy_corwin_11'), 'moved');
  assert.equal(m0 - r.g.inv.ensure(T).money, 4500, 'the first week');
  assert.equal(r.g.homeLadder().find((h) => h.current)!.id, 'home.teddy_corwin_11');
  r.g.passTime(7 * 24 + 1, 'wait');
  assert.equal(m0 - r.g.inv.ensure(T).money, 9000, 'the second week came out of the wallet');
  // the stash holds 12 kinds of thing
  const li = r.g.inv.ensure(T); for (let i = 0; i < 12; i++) li.stash.set(`x${i}`, 1);
  assert.equal(r.g.inv.toStash(T, 'item.ammo_38', 1), false, 'full');
  li.stash.clear();
  // broke: two missed weeks and the lock is changed
  r.g.inv.ensure(T).money = 0; r.g.inv.ensure(T).savings = 0;
  r.g.passTime(14 * 24, 'wait');
  assert.equal(r.g.tenancy.get(T), undefined, 'evicted');
  assert.ok(r.events.some((x) => x.type === 'notice' && x.e.kind === 'evicted'));
  // Delphine can buy the co-op share and take the garage at $35 a month
  const d = lux(D); d.g.setFlags(['done:mission.the_lease']);
  const dm = d.g.inv.ensure(D).money;
  assert.equal(d.g.moveIn('home.delphine_penn_2br', 'buy', true), 'moved');
  assert.equal(dm - d.g.inv.ensure(D).money, 210000 + 3500, 'equity, plus the first month of the garage');
  d.g.passTime(30 * 24 + 1, 'wait');
  assert.equal(dm - d.g.inv.ensure(D).money, 210000 + 7000, 'owners pay the garage, not rent');
  // a save keeps the tenancy and the goods
  const s = JSON.parse(JSON.stringify(d.g.serialize())); const e = lux(D); e.g.deserialize(s);
  assert.equal(e.g.tenancy.get(D)!.home, 'home.delphine_penn_2br');
  void N;
});

test("the fur: retail from Kallis or wholesale from Nick once you know him; either is the same gift for narrative", () => {
  const r = lux();
  assert.equal(r.g.buyLuxury('lux.fur_partner_wholesale'), 'not_here', 'not before meeting Nick');
  r.g.setFlags(['met:char.nick_varelas']);
  const m = r.g.inv.ensure(T).money;
  assert.equal(r.g.buyLuxury('lux.fur_partner_wholesale'), 'owned');
  assert.equal(m - r.g.inv.ensure(T).money, 90000);
  assert.ok((r.g as any).flags.has(`lux.fur_partner.${T}`), 'counts as the gift narrative reads');
  assert.equal(r.g.buyLuxury('lux.fur_partner'), 'owned_already', 'one fur is the gift');
  assert.equal(lux(N).g.buyLuxury('lux.fur_partner_wholesale'), 'doesnt_fit', "Nick doesn't buy from his own vault");
});

test('the landlord speaks on the rent notices: moving in, rent paid, rent missed, the lock changed', () => {
  const r = lux(); r.g.setFlags(['done:mission.rewiring']);
  const barks: any[] = []; r.g.on('bark', (e) => { if (e.bark === 'landlord') barks.push(e); });
  r.g.moveIn('home.teddy_corwin_11');
  r.g.passTime(7 * 24 + 1, 'wait');
  r.g.inv.ensure(T).money = 0; r.g.inv.ensure(T).savings = 0;
  r.g.passTime(14 * 24, 'wait');
  assert.deepEqual(barks.map((b) => b.context), ['movedIn', 'rentPaid', 'rentMissed', 'evicted']);
  assert.ok(barks.every((b) => b.speaker && b.text && b.text.length <= 90));
});
