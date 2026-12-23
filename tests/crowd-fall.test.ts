/** The fall plays when the sim knocks someone down, once, and only then. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knockedDown, onTheirFront } from '../src/characters/crowd/fall';

test('a fall plays when someone upright goes down', () => { for (const s of ['walk', 'stumble', 'flee', 'idle', 'vendor']) assert.ok(knockedDown(s, 'down'), s); });
test('not twice, not for someone first seen down, in bed or getting up', () => {
  assert.ok(!knockedDown('down', 'down')); assert.ok(!knockedDown(undefined, 'down')); assert.ok(!knockedDown('getUp', 'down')); assert.ok(!knockedDown('idle', 'down', 'lie')); assert.ok(!knockedDown('walk', 'walk'));
});
test('who fell forward lies and gets up face down; everyone else, and every other action, is as it was', () => {
  assert.deepEqual(['down', 'get_up', 'talk', ''].map((a) => onTheirFront(a, true)), ['down_prone', 'get_up_prone', 'talk', '']);
  assert.deepEqual(['down', 'get_up'].map((a) => onTheirFront(a, false)), ['down', 'get_up']);
});
