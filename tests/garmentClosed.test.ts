import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings'; // (without the fronts whose house the map does not have, or not yet)

import { AREA_BUILDINGS } from '../src/world/exteriors/garment';

// No ray gets through a Garment District street front at High: straight on, from either side and from below.
for (const id of Object.keys(AREA_BUILDINGS).filter((k) => HERO_BUILDINGS[k] && /^row|_g_\d+_0$/.test(k))) test(`${id}: closed at High`, () => {
  const g = gaps(id, 1, [[0, 0], [1, 0], [-1, 0], [0, 1]]).filter((q) => q.m2 > 0.05);
  assert.deepEqual(g.map((q) => [q.face, q.dir, +q.m2.toFixed(3), q.at?.slice(0, 2)]), []);
});
