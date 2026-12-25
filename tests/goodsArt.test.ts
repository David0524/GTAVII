import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { goodsPicture, PICTURES } from '../src/ui/goodsArt'; import { hasItemModel } from '../src/render/itemModels';
test('every picture named is there', () => { for (const [, p] of PICTURES) assert.ok(fs.existsSync(`public/${p}.webp`), p); });
test('goods are shown as what they are', () => {
  for (const [id, name, want] of [['item.street_map', 'Street map', 'street_map'], ['item.coffee', 'Coffee, to go', 'coffee_paper'], ['item.newspaper', 'Newspaper', 'newspaper'], ['item.pie', 'Pie (Royal Cafeteria)', 'pie'], ['item.candy_bar', 'candy bar', 'candy_bar'], ['item.whiskey', 'Whiskey, shot', 'whiskey'], ['item.bottle_of_rye', 'bottle of rye', 'rye'], ['item.beer', 'Beer, bar', 'beer'], ['hot_dog.frank', 'Frank', 'hot_dog'], ['item.dill_pickle', 'dill pickle', 'pickles'], ['item.ice', 'Ice block (5 lb)', 'ice'], ['item.diner_meal', 'Blue-plate special', 'diner_meal'], ['item.mug_bean', 'mung bean pancake', null], ['item.pickled_egg', 'pickled egg', null], ['weapon.revolver_38', 'Hartwell .38', null]] as const)
    assert.equal(goodsPicture(id, name)?.split('/').pop() ?? null, want, `${id} ${name}`);
});
test('no parcel in brown paper: a thing without a model says so', () => { assert.equal(hasItemModel('weapon.revolver_38'), true); assert.equal(hasItemModel('item.street_map'), false); });
test('the goods the shops name in words have a picture, or are on the list of those still to be taken', () => {
  const shops = JSON.parse(fs.readFileSync('content/shops.json', 'utf8')).shops as { type?: string; sells?: string[] }[], open = new Set<string>();
  for (const s of shops) if (s.type !== 'clothing') for (const x of (s.sells ?? []).filter((q) => /^item\.|\d|^ammo$/.test(q)) /* "watches": what a pawnbroker buys */) { const id = x.startsWith('item.') ? x : 'item.' + x.replace(/\s*\$?[\d.]+¢?$/, '').replace(/[^a-z0-9]+/gi, '_'); if (!goodsPicture(id, x) && !hasItemModel(id)) open.add(x.replace(/\s*\$?[\d.]+¢?$/, '')); }
  const TO_TAKE = ['grilled cheese', 'ham on a roll', 'ham on rye', 'cruller', 'doughnut', 'potato salad', 'pickled egg', 'cold noodles', 'beef soup with rice', 'barley tea', 'mung bean pancake'];
  assert.deepEqual([...open].filter((x) => !TO_TAKE.includes(x)), []);
});
