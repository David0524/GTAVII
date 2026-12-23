import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rig } from './harness';
import { saboteurScene, specRoom } from '../data/sideAdapter';

// narrative's own files (claude/sharp-maxwell-jnb6hr, 2026-12-02), snapshotted in fixtures/narrative
const J = (f: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative', f), 'utf8'));
const T = 'char.teddy_arce';

test("narrative's markets open as written: the real tip pays, the con doesn't settle by itself, the fight is in the bag", () => {
  const r = rig(); r.g.inv.addMoney(T, 100000);
  const views = r.g.sideMarkets([...J('side_otb_tips.json').markets, ...J('side_fight_door.json').markets]);
  assert.deepEqual(views.map((v: any) => v.id), ['mkt.otb_sixth', 'mkt.otb_eighth', 'mkt.fight_last_card']);
  assert.equal(views[0].runners[0].name, 'Second Thoughts');
  assert.ok(r.g.placeBet('mkt.otb_sixth', 'h1', 5000)); // Second Thoughts, the real fix
  assert.equal(r.g.settleMarket('mkt.otb_sixth')!.result, 'h1');
  assert.equal(r.g.book.markets.get('mkt.otb_eighth')!.fixed, null, 'Rainy Thursday is a con: not fixed');
  assert.equal(r.g.book.markets.get('mkt.fight_last_card')!.fixed, 'b', 'Benny Cruz');
});

test("Corner Pocket: the Jersey hustler plays at 85 while the view shows 55; his tells are a room Delphine can read", () => {
  const r = rig('char.delphine_moore'); r.g.inv.addMoney('char.delphine_moore', 100000);
  const big = J('side_corner_pocket.json').markets.find((m: any) => m.id === 'mkt.pocket_big');
  const v = r.g.sidePool(big, 2000)!;
  assert.equal(v.opponentRating, 55); assert.equal(r.g.pool!.game.opponentRating, 85);
  const seen = r.g.inspect('pool:mkt.pocket_big', 'opponent')!;
  assert.ok(seen.tells.length >= 2, JSON.stringify(seen));
  assert.equal(r.g.guessRoom('pool:mkt.pocket_big', 'opponent')!.correct, true, 'he sandbags');
});

test("the Buyers' Banquet from narrative's data: Nick plus the three key buyers fills his table; Kallis's man is the answer", () => {
  const r = rig('char.nick_varelas');
  const b = J('side_buyers_banquet.json').banquet;
  const s = r.g.sideBanquet(b);
  assert.equal(s.tables.find((t: any) => t.id === 't.nick')!.seats, 3, 'Nick takes a seat');
  for (const g of ['g.strauss', 'g.lindqvist', 'g.kettering']) assert.ok(r.g.seatGuest(g, 't.nick'));
  assert.equal(r.g.seatGuest('g.okafor', 't.nick'), false, 'full');
  for (const [g, t] of [['g.dubois', 't.window'], ['g.marchetti', 't.window'], ['g.okafor', 't.window'], ['char.stavros_kallis', 't.bar']]) r.g.seatGuest(g, t);
  assert.ok(r.g.checkSeating()!.ok, JSON.stringify(r.g.checkSeating()));
  assert.equal(r.g.guessRoom('banquet_waiters', 'w1')!.correct, true);
  assert.equal(r.g.guessRoom('banquet_waiters', 'w2'), null, 'one guess');
});

test("Read the Room rounds from the activity: narrative's answer key wins (the joke round's answer is 'every man at the bar', s0)", () => {
  const r = rig('char.delphine_moore'); const a = J('activity_read_the_room.json');
  assert.deepEqual(r.g.sideRoom(a, 'arden_1'), ['s1']);
  for (const [round, ans] of Object.entries({ arden_1: ['s1'], arden_2: ['s1'], pennsylvania_1: ['s2'], pennsylvania_2: ['s1'], shamrock_1: ['s0'] })) assert.deepEqual(r.g.sideRoom(a, round), ans, round);
  assert.ok(r.g.inspect('arden_1', 's1')!.tells.length >= 2, 'Delphine sees the sneakers');
});

test('rewards: vendor perks by brand (sim variant picks the brand) and the deferred Labor Day instalment', () => {
  const r = rig(); r.g.loadVendorContent(J('vendors.json'));
  r.g.registerVendor('v7', 'italian_ice', 300, 0, 0); // as sim's vendorSpawned {variant: 0} does
  r.g.sideRewards(J('side_cart_racket.json').rewards, () => ({ x: 0, z: 0, r: 50 }));
  assert.equal(r.g.vendorBrand.get('v7'), 'brand.mama_lucchese');
  r.g.setFlags(['flag.vito_works']);
  assert.equal(r.g.vendorMenu('v7')!.goods.every((g: any) => g.cents === 0), true, "Mama Lucchese's ices, free");
  r.g.setFlags(['flag.vito_works', 'flag.vito_paid']);
  r.g.sideRewards(J('side_vito_again.json').rewards);
  const m0 = r.g.inv.ensure(T).money;
  r.g.setClock({ date: '1974-08-30' }); r.g.update(0.1); assert.equal(r.g.inv.ensure(T).money, m0);
  r.g.setClock({ date: '1974-09-02' }); r.g.update(0.1); assert.equal(r.g.inv.ensure(T).money, m0 + 4000, '$40 at Labor Day');
  r.g.update(0.1); assert.equal(r.g.inv.ensure(T).money, m0 + 4000, 'once');
});

test("monte's crowd from narrative's data: the shills are the answer to 'who's in on it', the dealer to his own question", () => {
  const r = rig('char.delphine_moore'); const m = J('side_monte.json').readRoom;
  assert.deepEqual(r.g.sideSpecRoom(m, 'shills'), ['m1', 'm3']);
  const r2 = rig(); assert.deepEqual(r2.g.sideSpecRoom(m, 'dealer'), ['m0']);
});

test("the first A.D. calls it: barks.stunt_ad with print, or the first beat missed", () => {
  const r = rig(); const barks: any[] = []; r.g.on('bark', (e: any) => barks.push(e));
  r.g.setContext({ vehicle: { id: 'pic', vclass: 'wagon', colour: '#333' } });
  r.g.startTake({ beats: [{ kind: 'mark', at: [0, -30], r: 6, label: 'Miss the camera car' }, { kind: 'stop', at: [0, -40] }], timeLimit: 5 });
  for (let i = 0; i < 400; i++) { r.g.setContext({ speed: 0, vehicleYaw: 0 }); r.g.update(1 / 60); }
  const ad = barks.find((b) => b.bark === 'barks.stunt_ad');
  assert.equal(ad.context, 'mark'); assert.equal(ad.label, 'Miss the camera car');
});

test("narrative's answer keys: the Banquet saboteur is w1; at Corner Pocket the sandbagger is p1, his partner p2", () => {
  const b = J('side_buyers_banquet.json');
  assert.deepEqual(saboteurScene(b.banquet ?? b)!.answer, ['w1']);
  const c = J('side_corner_pocket.json').readRoom;
  assert.deepEqual(specRoom(c, 'sandbagger').answer, ['p1']);
  assert.deepEqual(specRoom(c, 'partner').answer, ['p2']);
});
