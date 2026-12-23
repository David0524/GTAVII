import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goreGeometry, goreLayout, vendorArtUrl } from '../src/vehicles/props/vendorArt';

test('umbrella gores: 8 groups, apex at uv (0.5, 1), rim spans u 0..1 at v 0', () => {
  const g = goreGeometry(0, 0, 2.3, 1.05, 6, 4);
  assert.equal(g.groups.length, 8);
  assert.deepEqual(g.groups.map((x) => x.materialIndex), [0, 1, 2, 3, 4, 5, 6, 7]);
  const uv = g.getAttribute('uv'), per = 7 * 5;
  assert.equal(uv.count, 8 * per);
  for (let j = 0; j <= 4; j++) { assert.equal(uv.getX(j), 0.5); assert.equal(uv.getY(j), 1); }
  const rim = [...Array(5)].map((_, j) => uv.getX(6 * 5 + j));
  assert.deepEqual(rim, [1, 0.75, 0.5, 0.25, 0]);
  // canopy faces up
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0.5);
});

test('no art ingested: every gore keeps its stripes, carts keep the canvas panel', () => {
  assert.equal(vendorArtUrl('big_cyrus', 'cart'), null);
  assert.deepEqual(goreLayout('big_cyrus', null, false), Array(8).fill(null));
  assert.deepEqual(goreLayout('big_cyrus', 'dominick_red_hots', true), Array(8).fill(null));
});
