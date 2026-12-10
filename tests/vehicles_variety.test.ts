import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distinctVariant, lookKey } from '../src/vehicles/variety';

test('distinctVariant: a kerb run of 400 hashed slots has no identical neighbours (non-fleet classes)', () => {
  const classes = ['sedan', 'hardtop', 'compact', 'wagon', 'step_van', 'box_truck'] as const;
  let h = 12345; const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) % 100000) / 100000;
  let before = 0, after = 0;
  const run: [string, number][] = [];
  for (let i = 0; i < 400; i++) {
    const c = classes[Math.floor(rnd() * 2)]; // mostly two classes: the worst case for repeats
    const v0 = Math.floor(rnd() * 64);
    if (run.length && lookKey(c, v0) === lookKey(...run[run.length - 1])) before++;
    const v = distinctVariant(c, v0, run.length ? [run[run.length - 1]] : []);
    if (run.length && lookKey(c, v) === lookKey(...run[run.length - 1])) after++;
    run.push([c, v]);
  }
  assert.ok(before > 0, 'the raw hash does repeat (otherwise this test proves nothing)');
  assert.equal(after, 0);
});

test('distinctVariant is deterministic and keeps the variant when it is already distinct', () => {
  const a = distinctVariant('sedan', 5, [['sedan', 5]]);
  assert.equal(a, distinctVariant('sedan', 5, [['sedan', 5]]));
  assert.notEqual(lookKey('sedan', a), lookKey('sedan', 5));
  assert.equal(distinctVariant('sedan', 5, []), 5);
});
