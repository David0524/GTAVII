import test from 'node:test';
import assert from 'node:assert/strict';
import type { TravelOffer, TravelStop } from '../src/shared/uiHost';
import { cantRide, purse, fare, hour } from '../src/ui/travelWords';
const stop = (o: Partial<TravelStop> = {}): TravelStop => ({ id: 'a', name: '23rd St', x: 0, z: 0, minutes: 6, cents: 130, ...o });
const sub = (tokens: number): TravelOffer => ({ mode: 'subway', from: { name: '34th St', x: 0, z: 0 }, tokens, tokenCents: 35, stops: [stop()] });
test('a token rides anywhere; without one the price of a token must be in your pocket', () => {
  assert.equal(cantRide(sub(1), stop(), 0), null); assert.equal(cantRide(sub(0), stop(), 0.35), null);
  assert.match(cantRide(sub(0), stop(), 0.34)!, /35¢/); assert.equal(cantRide(sub(1), stop({ blocked: 'Closed for the night.' }), 9), 'Closed for the night.');
});
test('a cab asks what the meter will run to', () => { const cab: TravelOffer = { ...sub(3), mode: 'cab' }; assert.equal(cantRide(cab, stop(), 1.3), null); assert.match(cantRide(cab, stop(), 1.2)!, /\$1\.30/); });
test('the words', () => { assert.equal(purse(sub(1), 5), 'You have one token'); assert.equal(fare(90), '90¢'); assert.equal(hour(18 * 60 + 5), '6:05 PM'); assert.equal(hour(24 * 60), '12:00 AM'); });
