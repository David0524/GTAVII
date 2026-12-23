import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardWords } from '../src/ui/cardWords';

test('outcome card words never repeat a variant twice running, and fill the line', () => {
  let prev = '';
  for (let k = 0; k < 40; k++) {
    const w = cardWords('mission_passed', { mission: 'Walk with Me' }, () => 0.01);   // the same roll every time
    assert.notEqual(w.head, prev); prev = w.head;
    assert.equal(w.sub, 'Walk with Me');
  }
});

test('a line naming a missing or zero field is dropped, the head stays', () => {
  for (let k = 0; k < 10; k++) {
    const w = cardWords('custody', { precinct: 'the Fourteenth' , fine: 0, taken: undefined, hours: 0 });
    assert.ok(w.head.length > 0);
    assert.ok(w.sub === null || w.sub === 'the Fourteenth', `got ${w.sub}`);
  }
});

test('no outcome card says the words we do not use', () => {
  for (const kind of ['mission_passed', 'mission_failed', 'side_passed', 'hospital', 'custody', 'released', 'escaped'] as const)
    for (let k = 0; k < 12; k++) assert.doesNotMatch(cardWords(kind, {}).head, /mission passed|wasted|busted/i);
});
