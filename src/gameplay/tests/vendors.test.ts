import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rig } from './harness';
import { Gameplay } from '../index';
import { EFFECTS, goodId, loadVendorMenus, Monte, MONTE, parsePrice, TILL } from '../economy/vendors';
import { Rng } from '../core/rng';
import { observe } from '../police/description';

const T = 'char.teddy_arce';
// narrative's content/vendors.json (claude/sharp-maxwell-jnb6hr): the single source of menus and prices
const VJ = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative/vendors.json'), 'utf8'));
const vrig = () => { const r = rig(); r.g.loadVendorContent(VJ); return r; };

test('vendors.json is the single source: every gameplay effect resolves to an entry, and every entry has an effect', () => {
  const ids = new Set<string>();
  for (const [kind, items] of Object.entries(VJ.menus as Record<string, { item: string; price: string }[]>)) for (const x of items) ids.add(goodId(kind, x.item));
  for (const id of Object.keys(EFFECTS)) assert.ok(ids.has(id), `effects row ${id} has no vendors.json entry`);
  const warnings: string[] = []; loadVendorMenus(VJ, (m) => warnings.push(m));
  assert.deepEqual(warnings, [], 'every vendors.json good has an effects row');
  assert.equal(parsePrice('35¢'), 35); assert.equal(parsePrice('$1.00'), 100); assert.equal(parsePrice('$6.00'), 600);
});

test('vendors: prices are narrative\'s; a frank heals a little, an ice restores breath and cools, coffee sobers a touch', () => {
  const r = vrig();
  const price = (kind: string, id: string) => r.g.vendorMenus[kind as 'hot_dog'].find((g) => g.id === id)!.cents;
  assert.equal(price('hot_dog', 'hot_dog.frank'), 35); assert.equal(price('coffee_cart', 'coffee_cart.coffee'), 20);
  assert.equal(price('italian_ice', 'italian_ice.small_ice'), 25); assert.equal(price('italian_ice', 'italian_ice.large_ice'), 40);
  r.g.registerVendor('cart1', 'hot_dog', 2, 0); r.g.registerVendor('ice1', 'italian_ice', -2, 0); r.g.registerVendor('cof1', 'coffee_cart', 0, 3);
  (r.g as any).applyDamage('player', { amount: 30, type: 'melee' });
  const hp = r.g.health.get('player').hp, m0 = r.g.inv.ensure(T).money;
  assert.ok(r.g.buyFromVendor('cart1', 'hot_dog.frank'));
  assert.equal(r.g.health.get('player').hp, hp + 6); assert.equal(m0 - r.g.inv.ensure(T).money, 35);
  const st = r.g.inv.ensure(T).stamina; st.value = 20;
  r.g.buyFromVendor('ice1', 'italian_ice.small_ice'); assert.equal(st.value, 32);
  r.g.inv.ensure(T).intox = 0.5; r.g.buyFromVendor('cof1', 'coffee_cart.coffee'); assert.ok(Math.abs(r.g.inv.ensure(T).intox - 0.42) < 1e-9);
  r.g.inv.ensure(T).money = 10; assert.ok(!r.g.buyFromVendor('cart1', 'hot_dog.frank'), 'not on a dime');
  // without narrative's file nothing is for sale (no duplicate price list in gameplay)
  const bare = rig(); bare.g.registerVendor('c', 'hot_dog', 0, 0);
  assert.equal(bare.g.vendorMenu('c')!.goods.length, 0);
});

test('vendors: the context button buys, shines and finds the lady; peddlers sell things you carry; umbrellas only in the rain', () => {
  const r = vrig();
  r.g.registerVendor('shine1', 'shoeshine', 1, 0);
  assert.equal(r.g.contextAction()?.label, 'Shine 50¢');
  const m0 = r.g.inv.ensure(T).money; r.g.doContextAction();
  assert.equal(m0 - r.g.inv.ensure(T).money, 75, '50¢ and a quarter tip');
  assert.ok(r.g.inv.ensure(T).grooming.includes('shined shoes'));
  r.g.registerVendor('ped', 'peddler', 30, 30);
  r.pos[0] = 30; r.pos[2] = 30;
  assert.equal(r.g.contextAction()?.kind, 'buy');
  r.g.inv.addMoney(T, 2000);
  assert.ok(!r.g.vendorMenu('ped')!.goods.some((g) => g.id === 'peddler.umbrella_rain_only'), 'no umbrellas on a dry day');
  assert.ok(!r.g.buyFromVendor('ped', 'peddler.umbrella_rain_only'));
  r.g.setContext({ raining: true });
  assert.ok(r.g.buyFromVendor('ped', 'peddler.umbrella_rain_only')); assert.ok(r.g.inv.has(T, 'item.umbrella'));
  assert.ok(r.g.buyFromVendor('ped', 'peddler.gold_watch')); assert.ok(r.g.inv.has(T, 'item.fake_watch'));
});

test('vendors: robbing a cart is small change for real heat; an overturned cart is closed; tills refill over game hours', () => {
  const r = vrig();
  r.g.addProp('box', 'call_box', 30, 0, -10);
  (r.sim as any).add('ped_lunch', 4, -3, { nerve: 0.9, yaw: Math.PI / 2 });
  r.g.registerVendor('cart2', 'hot_dog', 1, 0);
  const crimes: string[] = []; r.g.on('crimeWitnessed', (e: any) => crimes.push(JSON.stringify(e)));
  const got = r.g.robVendor('cart2')!;
  assert.ok(got.cents > 0 && got.cents <= TILL.hot_dog, `a few dollars (${got.cents})`);
  assert.ok(crimes.some((c) => c.includes('theft')), 'seen and reported');
  assert.equal(r.g.robVendor('cart2')!.cents, 0, 'nothing left straight after');
  r.g.equip('weapon.service');
  r.g.passTime(6, 'wait');
  const again = r.g.robVendor('cart2')!;
  assert.ok(again.armed && again.cents >= TILL.hot_dog * 0.9, 'refilled after six hours; a gun makes it armed robbery');
  assert.ok(r.g.cartHit('cart2', { by: 'car', speed: 9 }));
  assert.equal(r.g.vendorMenu('cart2')!.open, false);
  assert.ok(!r.g.buyFromVendor('cart2', 'hot_dog.frank'), 'closed while it is on its side');
  assert.ok(!r.g.cartHit('cart2', { by: 'npc', speed: 1 }), 'a nudge does nothing');
});

test('three-card monte is rigged: without the tell you never win; catch the bent corner and you do; win twice and the box folds', () => {
  const m = new Monte(new Rng(5));
  let lost = 0;
  for (let i = 0; i < 50; i++) { const d = m.deal(500, 0.5)!; if (!m.pick(d, d.queen, null).won) lost++; }
  assert.equal(lost, 50, 'pointing at the "right" card without the tell still loses: the palm');
  const d1 = m.deal(500, 0.5)!; assert.ok(m.pick(d1, 0, d1.tellAt + d1.tellWindow / 2).won, 'caught the tell');
  const d2 = m.deal(500, 0.5)!; m.pick(d2, 0, d2.tellAt + 0.01);
  assert.ok(m.folded && m.deal(500, 0.5) === null, 'the dealer folds after two wins');
  assert.ok(new Monte(new Rng(1)).deal(500, 1)!.tellWindow > new Monte(new Rng(1)).deal(500, 0)!.tellWindow, 'a sharp eye widens the tell');
  assert.equal(new Monte(new Rng(1)).deal(MONTE.maxStake + 1, 1), null, 'table limits');
  const r = vrig(); r.g.registerVendor('deuce_monte', 'monte', 1, 0); r.g.inv.addMoney(T, 5000);
  const m0 = r.g.inv.ensure(T).money;
  const deal = r.g.monteDeal('deuce_monte', 1000)!;
  assert.equal(r.g.inv.ensure(T).money, m0 - 1000);
  r.g.montePick(deal.dealId, 1, deal.tellAt + deal.tellWindow / 2);
  assert.equal(r.g.inv.ensure(T).money, m0 + 1000);
});

test('the sidewalk wire: a regular hears where the cops are and whether they are asking about you; once an hour', () => {
  const r = vrig();
  r.g.registerVendor('cyrus', 'hot_dog', 2, 0);
  assert.equal(r.g.vendorTip('cyrus'), null, 'a stranger gets nothing');
  for (let i = 0; i < 3; i++) r.g.buyFromVendor('cyrus', 'hot_dog.frank');
  assert.ok(r.g.isRegular('cyrus') && r.g.vendorMenu('cyrus')!.regular, 'three franks and you are a regular');
  r.g.registerPolice('foot', 'pct.gramercy', 120, -40, { corrupt: 0 });
  let tip = r.g.vendorTip('cyrus')!;
  assert.ok(tip.hints.some((h) => h.kind === 'post') && /beat cop/.test(tip.line), tip.line);
  assert.equal(tip.bark!.key, 'barks.vendor_tip_cops'); assert.equal(tip.bark!.context, tip.hints[0].kind);
  assert.ok(tip.bark!.vars.where, 'the {where} slot is filled');
  assert.equal(r.g.vendorTip('cyrus')!.hints.length, 0, 'nothing new inside the hour');
  // a report describing you: he warns you
  r.g.passTime(1.1, 'wait');
  r.g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['theft'], desc: observe(r.g.appearance(), 1, new Rng(3)), lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as any);
  tip = r.g.vendorTip('cyrus')!;
  assert.match(tip.line, /asking about .*like you/, tip.line);
  assert.equal(tip.bark!.key, 'barks.vendor_tip_warning'); assert.ok(tip.bark!.vars.description);
  // narrative's flag after The Sidewalk Wire makes every vendor talk
  r.g.registerVendor('peppy', 'pretzel_knish', 40, 0);
  assert.equal(r.g.vendorTip('peppy'), null);
  r.g.setFlags(['flag.sidewalk_wire']);
  const quiet = r.g.vendorTip('peppy')!;
  assert.ok(quiet);
  assert.ok(['barks.vendor_tip_warning', 'barks.vendor_tip_cops', 'barks.vendor_tip_quiet'].includes(quiet.bark!.key));
});

test('carts go over on foot: sprinting through one is reckless; a fleeing suspect knocks one over too; a walk does nothing', () => {
  const r = vrig();
  r.g.registerVendor('cart', 'hot_dog', 0.5, 0);
  r.g.setContext({ speed: 1.4, sprinting: false }); r.g.update(1 / 30);
  assert.ok(r.g.vendorMenu('cart')!.open, 'walking past');
  const notes: any[] = []; r.g.on('notice', (e: any) => notes.push(e));
  r.g.setContext({ speed: 6, sprinting: true }); r.g.update(1 / 30);
  assert.equal(r.g.vendorMenu('cart')!.open, false);
  assert.ok(notes.some((n) => n.kind === 'cartOverturned' && n.by === 'player'));
  assert.equal((r.sim as any).memLog.at(-1).kind, 'reckless');
  // a runner through another cart, 20 m off
  r.g.registerVendor('ice', 'italian_ice', 20, 0);
  r.g.setContext({ speed: 0, sprinting: false });
  r.g.spawnCombatant({ id: 'runner', faction: 'hood', squad: 'q', pos: [20, 0, 6], weapon: null, hp: 30 });
  const a = r.g.ai.agents.get('runner')!;
  for (let i = 0; i < 30 && r.g.vendorMenu('ice')!.open; i++) { a.pos[2] -= 6 / 30; r.g.update(1 / 30); }
  assert.equal(r.g.vendorMenu('ice')!.open, false, 'knocked over by someone running through it');
  assert.ok(notes.some((n) => n.kind === 'cartOverturned' && n.by === 'npc'));
});

test('spilled goods: grab a frank off the pavement; with the vendor standing over it, it is a petty theft', () => {
  const r = vrig();
  r.g.registerVendor('cart', 'hot_dog', 3, 0);
  const notes: any[] = []; r.g.on('notice', (e: any) => notes.push(e));
  assert.ok(r.g.cartHit('cart', { by: 'car', speed: 9 }));
  const ov = notes.find((n) => n.kind === 'cartOverturned');
  assert.ok(ov.spills.length >= 1 && ov.spills.length <= 3);
  const sp = ov.spills[0];
  r.pos[0] = sp.x; r.pos[2] = sp.z;
  const c = r.g.contextAction()!; assert.equal(c.kind, 'grabSpill'); assert.match(c.label, /^Grab /);
  const n0 = (r.sim as any).memLog.length;
  r.g.doContextAction();
  assert.ok(notes.some((n) => n.kind === 'spillGrabbed' && n.theft));
  assert.equal((r.sim as any).memLog.at(-1).kind, 'theft'); assert.equal((r.sim as any).memLog.length, n0 + 1);
  // they don't last
  r.step(Gameplay.SPILL.seconds + 1, 1);
  assert.equal(r.g.spills.size, 0);
});

test('monte: the lookout sees a uniform at 40 m: no deal, and a stake on the table goes with the crew', () => {
  const r = vrig(); r.g.registerVendor('deuce_monte', 'monte', 1, 0); r.g.inv.addMoney(T, 5000);
  const m0 = r.g.inv.ensure(T).money;
  const deal = r.g.monteDeal('deuce_monte', 1000)!; assert.ok(deal);
  const notes: any[] = []; r.g.on('notice', (e: any) => notes.push(e));
  r.g.registerPolice('foot', 'pct.gramercy', 30, 10, { corrupt: 0 });
  r.g.update(1 / 30);
  assert.ok(notes.some((n) => n.kind === 'monteScatter' && n.lost === 1000));
  assert.equal(r.g.montePick(deal.dealId, 1, deal.tellAt + deal.tellWindow / 2), null, 'the table is gone');
  assert.equal(r.g.inv.ensure(T).money, m0 - 1000, 'the stake went with them');
  assert.equal(r.g.monteDeal('deuce_monte', 500), null);
  assert.notEqual(r.g.contextAction()?.kind, 'monte');
});

test('vendor perks: the carts on Eighth chip in (free in an area), Vito\'s free ices (only while flag.vito_works), the brothers\' franks; saved', () => {
  const r = vrig(); r.g.inv.addMoney(T, 30000);
  r.g.registerVendor('eighth1', 'hot_dog', 100, 0); r.g.registerVendor('eighth2', 'pretzel_knish', 130, 10);
  r.g.registerVendor('lucchese', 'italian_ice', 300, -5); r.g.registerVendor('herald', 'hot_dog', -400, 0);
  r.g.addVendorPerk({ id: 'perk.cart_racket', where: { x: 115, z: 0, r: 60 }, free: true });
  r.g.addVendorPerk({ id: 'perk.vito_ices', vendors: ['lucchese'], kinds: ['italian_ice'], free: true, flag: 'flag.vito_works' });
  r.g.addVendorPerk({ id: 'perk.brothers', vendors: ['herald'], goods: ['hot_dog.frank'], discount: 1 });
  const m0 = r.g.inv.ensure(T).money;
  r.pos[0] = 100; assert.ok(r.g.buyFromVendor('eighth1', 'hot_dog.frank'));
  assert.equal(r.g.inv.ensure(T).money, m0, 'free on Eighth');
  assert.equal(r.g.vendorMenu('eighth2')!.goods[0].perk, true);
  // Vito's ices: only on that path
  const ice = r.g.vendorMenu('lucchese')!.goods.find((g: any) => g.id === 'italian_ice.small_ice')!;
  assert.equal(ice.cents, 25, 'not without the flag');
  r.g.setFlags(['flag.vito_works']);
  assert.equal(r.g.vendorMenu('lucchese')!.goods.find((g: any) => g.id === 'italian_ice.small_ice')!.cents, 0);
  assert.equal(r.g.vendorMenu('herald')!.goods.find((g: any) => g.id === 'hot_dog.frank')!.cents, 0, 'the brothers\' franks');
  // a choice that costs money: Vito's $200
  assert.ok(!r.g.canAfford(200000)); assert.ok(r.g.canAfford(20000));
  assert.ok(r.g.pay(20000, 'vito_debt')); assert.equal(r.g.inv.ensure(T).money, m0 - 20000);
  // saved
  const save = r.g.serialize(); const r2 = vrig(); r2.g.deserialize(save);
  assert.equal(r2.g.vendorPerks.size, 3);
});
