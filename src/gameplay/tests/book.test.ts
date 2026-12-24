import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Book, STAKES } from '../economy/book';
import { Rng } from '../core/rng';
import { rig } from './harness';

const T = 'char.teddy_arce';

test('book: betting blind loses over time at the Teletrack and ringside (the house edge holds)', () => {
  const b = new Book(new Rng(11)); let staked = 0, back = 0;
  for (let i = 0; i < 4000; i++) {
    const m = b.openRace(`r${i}`, 'Aqueduct 4th', ['Gallant Lad', 'Miss Duchess', 'Iron Pike', 'Bowery Boy', 'Sea Lamp', 'Tin Whistle']);
    const pick = m.runners[i % 6].id; b.bet(m.id, pick, 200, 'x'); staked += 200;
    for (const p of b.settle(m.id)!.pays) back += p.returns;
  }
  const otbRoi = back / staked - 1;
  assert.ok(otbRoi < -0.05 && otbRoi > -0.4, `OTB blind ROI ${otbRoi.toFixed(3)} (take 17%)`);
  let s2 = 0, b2 = 0;
  for (let i = 0; i < 4000; i++) { const m = b.openFight(`f${i}`, 'Garden', { name: 'Ruiz', rating: 70 + (i % 15) }, { name: 'Kowalski', rating: 75 }); b.bet(m.id, i % 2 ? 'a' : 'b', 1000, 'x'); s2 += 1000; for (const p of b.settle(m.id)!.pays) b2 += p.returns; }
  const fightRoi = b2 / s2 - 1;
  assert.ok(fightRoi < -0.02 && fightRoi > -0.15, `ringside blind ROI ${fightRoi.toFixed(3)} (8% overround)`);
});

test('book: a fixed market settles the fixed way (the tip that is real); limits per window; the board shows odds', () => {
  const b = new Book(new Rng(3));
  const m = b.openRace('tele', 'Belmont 7th', ['A', 'B', 'C', 'D']);
  assert.ok(m.runners.every((r) => r.odds > 1), JSON.stringify(m.runners));
  b.fix('tele', 'h4');
  assert.equal(b.bet('tele', 'h4', 100, 'x'), null, 'under the $2 window minimum');
  assert.ok(b.bet('tele', 'h4', 10000, 'x'));
  assert.equal(b.bet('tele', 'h4', 200, 'x'), null, '$100 a ticket at the window');
  const s = b.settle('tele')!;
  assert.equal(s.result, 'h4'); assert.ok(s.pays[0].returns > 10000);
  assert.equal(b.settle('tele'), null, 'settled once');
  assert.deepEqual(STAKES.otb, [200, 10000]);
});

test('book in the facade: stake comes out, winnings go in, a street race settles on the result; saved', () => {
  const r = rig(); r.g.inv.addMoney(T, 100000);
  const m0 = r.g.inv.ensure(T).money;
  r.g.openStreetBet('hill1', 'Madison to Fifth', [{ id: 'player', name: 'You', odds: 2 }, { id: 'heir', name: 'The heir', odds: 2 }], 10000);
  assert.ok(r.g.placeBet('hill1', 'player', 5000));
  assert.equal(r.g.inv.ensure(T).money, m0 - 5000);
  assert.ok(!r.g.placeBet('hill1', 'player', 6000), 'the pot is capped');
  assert.equal(r.g.inv.ensure(T).money, m0 - 5000, 'refused bets cost nothing');
  const save = r.g.serialize();
  const res = r.g.settleMarket('hill1', 'player')!;
  assert.equal(res.net, 5000); assert.equal(r.g.inv.ensure(T).money, m0 + 5000);
  const r2 = rig(); r2.g.deserialize(save);
  assert.equal(r2.g.marketView('hill1')!.open, true, 'an open market survives a save');
  r2.g.openFight('card', 'Garden, the last card', { name: 'Ruiz', rating: 78 }, { name: 'Kowalski', rating: 74 });
  r2.g.fixMarket('card', 'b');
  r2.g.inv.addMoney(T, 100000); const before = r2.g.inv.ensure(T).money;
  assert.ok(r2.g.placeBet('card', 'b', 10000));
  r2.g.settleMarket('card');
  assert.ok(r2.g.inv.ensure(T).money > before, "Nick's ringside bet came in");
});
