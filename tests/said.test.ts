import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { LINES, said } from '../src/ui/said';
test('no code word of gameplay reaches the screen: each refusal of shops, homes, cars and permits has a line', () => {
  const src = fs.readFileSync('src/gameplay/index.ts', 'utf8') + fs.readFileSync('src/gameplay/items/shop.ts', 'utf8') + fs.readFileSync('src/gameplay/cars/ownership.ts', 'utf8'), codes = new Set<string>();
  for (const m of src.matchAll(/^.*(?:\): |type ShopFail = )((?:'\w+' \| )+'\w+').*$/gm)) if (/buy|install|moveIn|Permit|ShopFail/.test(m[0])) for (const w of m[1].matchAll(/'(\w+)'/g)) codes.add(w[1]);
  assert.ok(codes.has('no_money') && codes.size > 15, [...codes].join(' ')); assert.deepEqual([...codes].filter((c) => !LINES[c]), []);
});
test('sentences pass as they are, a word nobody wrote a line for never shows', () => {
  assert.equal(said('You\'re not hurt.'), 'You\'re not hurt.'); assert.equal(said('Closed'), 'Closed'); assert.equal(said(undefined), undefined); assert.equal(said(''), '');
  const w = console.warn; console.warn = () => {}; try { assert.equal(said('some_new_reason'), 'Not now.'); assert.equal(said('notHome'), 'Not now.'); } finally { console.warn = w; }
});
