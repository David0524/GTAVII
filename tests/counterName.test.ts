import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counterName } from '../src/ui/screens/Overlays';
test('counter names drop the parenthesis the shop already says', () => {
  assert.equal(counterName('Pie (Royal Cafeteria)', 'Royal Cafeteria'), 'Pie');
  assert.equal(counterName('First-aid kit (drugstore)', 'All-night drugstore'), 'First-aid kit');
  assert.equal(counterName('Hartwell .38 (blued)', 'Wexler Sporting Arms'), 'Hartwell .38 (blued)');
  assert.equal(counterName('Coffee, to go', 'Royal Cafeteria'), 'Coffee, to go');
});
