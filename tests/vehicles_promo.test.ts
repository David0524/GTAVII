import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyDist2, displaced } from '../src/vehicles/traffic';

const near = (...a: [string, number][]) => a.map(([key, d]) => ({ key, d2: d * d }));
const ring = (...k: string[]) => new Map(k.map((x) => [x, { live: true }]));

test('a full ring gives a place to a car that comes closer than all of it', () => {
  // five promoted, two newcomers nearer than any: the old rule kept all five (none was two places out)
  const list = near(['truck', 3], ['van', 5], ['a', 8], ['b', 9], ['c', 10], ['d', 11], ['e', 12]);
  assert.equal(displaced(list, ring('a', 'b', 'c', 'd', 'e'), 5), 'e');
  assert.equal(displaced(list, ring('a', 'b', 'c', 'd', 'truck'), 5), 'd');
  assert.equal(displaced(list, ring('a', 'b', 'c', 'truck', 'van'), 5), null, 'the nearest five hold it');
  assert.equal(displaced(list, ring('a', 'b'), 5), null, 'there is room');
});
test('cars at about the same distance do not trade places', () => {
  assert.equal(displaced(near(['a', 8], ['x', 8.6], ['b', 9]), ring('a', 'b'), 2), null);
});
test('distance is to the body, not its center', () => {
  const box = { minZ: -3, maxZ: 6, halfW: 1.2 };
  assert.ok(Math.abs(bodyDist2({ x: 0, z: 0, yaw: 0 }, box, { x: 3.2, z: 5.5 }) - 4) < 1e-9, '2 m off its side near the tail');
  assert.equal(bodyDist2({ x: 0, z: 0, yaw: 0 }, box, { x: 1, z: 2 }), 0);
  // turned a quarter: its tail (+z) now points along +x
  assert.ok(Math.abs(bodyDist2({ x: 10, z: 0, yaw: Math.PI / 2 }, box, { x: 18, z: 0 }) - 4) < 1e-6);
});
