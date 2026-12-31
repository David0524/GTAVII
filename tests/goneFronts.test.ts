import { test } from 'node:test';
import assert from 'node:assert/strict';
import ids from '../src/world/houseIds.json';
import { dropGoneFronts, houseExists } from '../src/world/goneFronts';
import { houseIds } from '../tools/pipeline/massing/houseIds';

const H = { last: 20, gone: [[3, 5], [9, 9]], added: [900001] };
test('a house exists when the city still has it, or research added it', () => {
  for (const i of [1, 2, 6, 20, 900001]) assert.ok(houseExists(i, H), String(i));
  for (const i of [3, 4, 5, 9, 21, 900002]) assert.ok(!houseExists(i, H), String(i));
});
test('a front without its house goes, its group keeps the others', () => {
  const s = { a: { gameId: 4 }, b: { gameId: 6 }, c: { gameId: 9 }, d: {} }, g: Record<string, string[]> = { row: ['a', 'b'], alone: ['c'], free: ['d'] };
  assert.deepEqual(dropGoneFronts(s, g, H, () => undefined), ['a (4)', 'c (9)']);
  assert.deepEqual(Object.keys(s), ['b', 'd']); assert.deepEqual(g, { row: ['b'], free: ['d'] });
});
test('the list belongs to the city data that is in this build', () => {
  assert.deepEqual(ids, houseIds('public/data/chunks'), 'run: npx tsx tools/pipeline/massing/houseIds.ts');
});
