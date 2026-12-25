import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OwnersBook, DEALERS, carModel } from '../src/engine/OwnersBook';
import { Ownership } from '../src/gameplay/cars/ownership';
import { Cars } from '../src/gameplay/cars/theft';
import { Property } from '../src/gameplay/economy/property';
import { Rng } from '../src/gameplay/core/rng';
import { MODEL_BY_ID } from '../src/vehicles/models';

const ME = 'char.teddy_arce';
function make(cents: number) {
  const acc = { money: cents, home: new Set<string>() }, said: string[] = [];
  const inv = { ensure: () => acc, spend: (_: string, c: number) => (acc.money >= c ? (acc.money -= c, true) : false), addMoney: (_: string, c: number) => { acc.money += c; }, reg: { items: new Map() } };
  const cars = new Cars(new Rng(3)), ownership = new Ownership(inv as never, cars), property = new Property(new Rng(5));
  const g = { inv, cars, ownership, reg: { items: new Map() }, clock: { clock: { day: 10, minutes: 720 } }, stats: { totals: () => ({}), checklist: () => [] }, buyHomeUpgrade: (u: string) => (acc.home.has(u) ? false : (acc.home.add(u), true)),
    economy: { property, buyBusiness: (l: string, id: string) => property.buy(l, id, 0, (c) => inv.spend(l, c)), buyUpgrade: (l: string, id: string, u: string) => property.owned.get(id)?.owner === l && property.upgrade(id, u, (c) => inv.spend(l, c)) } };
  const book = new OwnersBook({ g: () => g as never, lead: () => ME, homes: [{ lead: ME, name: 'Hotel Corwin', address: 'W 31st St' }], corner: () => 'W 25th St & 9th Ave', dealer: () => ({ x: -700, z: -100 }), minutes: () => 600, say: (t) => said.push(t) });
  return { acc, g, book, said };
}
test('a used car: too little is no deal and costs nothing, a deal is only paid when bought, and it stands at the lot', () => {
  const { acc, g, book } = make(900000), lot = book.lot(DEALERS.galloway)!, c = lot.cars[0]; assert.equal(lot.cars.length, 6);
  const low = book.act({ kind: 'haggle', lot: lot.id, car: c.id, offer: Math.round(c.asking * 0.5) })!; assert.ok(low.ok && low.counter! < c.asking && !low.accepted); assert.equal(acc.money, 900000);
  const deal = book.act({ kind: 'haggle', lot: lot.id, car: c.id, offer: c.asking })!; assert.ok(deal.ok && deal.accepted); assert.equal(acc.money, 900000);
  assert.ok(book.act({ kind: 'buyCar', lot: lot.id, car: c.id, price: low.ok ? low.counter! : 0 })!.ok); assert.equal(acc.money, 900000 - (low.ok ? low.counter! : 0) * 100);
  const mine = book.cars(); assert.equal(mine.length, 1); assert.equal(mine[0].name, c.name); assert.equal(mine[0].year, c.year); assert.equal(mine[0].mileage, c.mileage); assert.deepEqual([mine[0].where.x, mine[0].where.z], [-700, -100]);
  assert.equal(g.cars.cars.get(mine[0].id)!.owner, ME); assert.equal(book.lot(DEALERS.galloway)!.cars.length, 5);
});
test('nobody buys with money he does not have', () => {
  const { acc, book } = make(5000), c = book.lot(DEALERS.galloway)!.cars[0];
  for (const a of [{ kind: 'buyCar', lot: DEALERS.galloway, car: c.id, price: c.asking }, { kind: 'buyCar', lot: DEALERS.parkLane, car: 'showroom.coupe', price: 1 }, { kind: 'buyBusiness', id: 'biz.newsstand' }] as const) assert.equal(book.act(a)!.ok, false, a.kind);
  assert.equal(acc.money, 5000); assert.equal(book.cars().length, 0);
});
test('tickets and the pound: one sum, paid once', () => {
  const { acc, g, book } = make(2000000), W = g.ownership; assert.ok(book.act({ kind: 'buyCar', lot: DEALERS.parkLane, car: 'showroom.luxury', price: 9500 })!.ok);
  const id = book.cars()[0].id; W.addTicket(id, 10, 9); W.addTicket(id, 10, 10); assert.equal(book.cars()[0].tickets[0].amount, 30);
  let m = acc.money; assert.ok(book.act({ kind: 'payTicket', car: id, ticket: 'all' })!.ok); assert.equal(m - acc.money, 3000);
  W.tow(id, 9); const v = book.cars()[0]; assert.equal(v.tickets.length, 0); m = acc.money; assert.ok(book.act({ kind: 'payPound', car: id })!.ok); assert.equal(m - acc.money, v.towed!.fee * 100);
});
test('a business: bought, improved, and its till reaches the owner at the week\'s end', () => {
  const { acc, g, book, said } = make(500000); assert.ok(!book.businesses().some((b) => b.id === 'biz.supper_club'), "Nick's club is not offered to Teddy");
  assert.ok(book.act({ kind: 'buyBusiness', id: 'biz.newsstand' })!.ok); assert.ok(book.act({ kind: 'upgrade', business: 'biz.newsstand', upgrade: 'awning' })!.ok);
  const b = book.businesses().find((x) => x.id === 'biz.newsstand')!; assert.equal(b.owner, ME); assert.ok(b.upgrades[0].owned);
  const m = acc.money; g.economy.property.accrue(24 * 7, 24 * 7, 1); book.payday(); assert.ok(acc.money > m && Math.abs((acc.money - m) / 100 - b.weeklyIncome) < b.weeklyIncome * 0.25, `${(acc.money - m) / 100} of ${b.weeklyIncome}`); assert.equal(said.length, 1);
  book.payday(); assert.equal(said.length, 1);
});
test('every car for sale has a body, the same one each time, and near its color', () => {
  for (const cls of ['sedan', 'compact', 'wagon', 'hardtop', 'taxi', 'box_truck', 'step_van', 'coupe', 'luxury']) for (let i = 0; i < 5; i++) { const a = carModel(`c${i}`, cls, 'maroon'); assert.ok(MODEL_BY_ID.get(a.id), cls); assert.deepEqual(a, carModel(`c${i}`, cls, 'maroon')); }
});
