import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Brands } from '../data/brands';

test('held things are named for what they are; shops keep the brand', () => {
  const b = new Brands();
  b.load([{ parody: 'Hartwell Arms', ids: ['item.revolver_service', 'item.hartwell_30_longshot'] }, { parody: 'Ferrante & Sons', ids: ['item.ferrante_12_farmhand'] }, { parody: "Mama Lucchese's", ids: ['shop.lucchese'] }]);
  assert.equal(b.name('item.revolver_service', 'Hartwell .38 “Patrolman”'), 'Hartwell .38 “Patrolman”', 'the name already carries the maker');
  assert.equal(b.name('item.ferrante_12_farmhand', 'Pump shotgun'), 'Ferrante pump shotgun', 'maker + what it is');
  assert.equal(b.name('item.revolver_service', 'item.revolver_service'), 'Hartwell Arms', 'no name of its own: the brand');
  assert.equal(b.name('shop.lucchese', 'Lucchese deli'), "Mama Lucchese's", 'a shop is its brand');
  assert.equal(b.maker('item.revolver_service'), 'Hartwell');
  assert.equal(b.name('item.unbranded', 'Straight razor'), 'Straight razor');
});
