import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../index';

const make = (seed?: number) => new Gameplay({ quality: 'high', seed, content: { items: null, shops: null, weapons: null } as never });

test('the same run seed gives the same rolls; a different seed differs', () => {
  const a = make(42), b = make(42), c = make(43);
  const roll = (g: Gameplay) => Array.from({ length: 8 }, () => g.rng.next());
  assert.equal(a.seed, 42);
  assert.deepEqual(roll(a), roll(b));
  assert.notDeepEqual(roll(make(42)), roll(c));
  assert.equal(a.economy.numberSeed, b.economy.numberSeed, 'numbers game follows the run seed');
});

test('no seed keeps the old default stream (0x1974)', () => {
  assert.equal(make().seed, 0x1974);
});
