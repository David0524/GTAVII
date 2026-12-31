import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Regulars } from '../meta/regulars';
const FILE = JSON.parse(fs.readFileSync('content/food.json', 'utf8')), D = 1440, P = FILE.regulars.places[0];
test('regulars: known from the third visit, something more at the tenth once, missed after ten days once; the same visit counts once', () => {
  const r = new Regulars(); r.load(FILE); const at = (d: number, h = 12) => d * D + h * 60, say = (t: number) => r.visit(P.biz, t);
  assert.equal(say(at(0)), null); assert.equal(say(at(0, 14)), null); assert.equal(r.visits.get(P.biz)!.n, 1, 'two hours later is the same visit'); assert.equal(say(at(0, 19)), null, 'the evening is another'); assert.equal(say(at(1)), P.third); assert.equal(say(at(1, 13)), P.third, 'asked again at the counter');
  for (let d = 2; d < 8; d++) say(at(d)); assert.equal(r.visits.get(P.biz)!.n, 9); assert.equal(say(at(8)), P.tenth); assert.equal(say(at(9)), P.third); assert.equal(say(at(19)), P.away); assert.equal(say(at(20)), P.third); assert.equal(r.visit('biz.nobody', 0), null);
  const s = new Regulars(); s.load(FILE); s.restore(JSON.parse(JSON.stringify(r.serialize()))); assert.equal(s.visit(P.biz, at(21)), P.third); assert.equal(s.days(P.biz, at(23)), 2);
});
test('one special a day by the weekday; a brownout, rain and heat beat it, in that order', () => {
  const r = new Regulars(); r.load(FILE); const S = FILE.specials; assert.equal(r.special('1974-06-21', {})!.dish, S.byDay.fri.dish); assert.equal(r.special('1974-06-24', {})!.dish, S.byDay.mon.dish);
  assert.equal(r.special('1974-06-24', { heat: true })!.dish, S.byWeather.heat.dish); assert.equal(r.special('1974-06-24', { heat: true, rain: true })!.dish, S.byWeather.rain.dish); assert.equal(r.special('1974-06-24', { rain: true, brownout: true })!.dish, S.byWeather.brownout.dish); assert.equal(new Regulars().special('1974-06-24', {}), null);
});
test('the game counts and saves them, and a low night halves the plate', async () => {
  const { rig } = await import('./harness'); const r = rig('char.teddy_arce'); r.g.loadFood(FILE); assert.equal(r.g.greetedAt(P.biz), null); const saved = JSON.parse(JSON.stringify(r.g.serialize())); const q = rig('char.teddy_arce'); q.g.loadFood(FILE); q.g.deserialize(saved); assert.equal(q.g.regulars.visits.get(P.biz)!.n, 1);
  const shop = [...r.g.reg.shops.values()].find((s) => s.stock.length)!, it = shop.stock[0].item, full = r.g.shops.price(shop.id, it)!; r.g.shops.sale = () => 0.5; assert.equal(r.g.shops.price(shop.id, it), Math.round(full / 2));
});
