/** The fall plays when the sim knocks someone down, once, and only then. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knockedDown } from '../src/characters/crowd/fall';

test('a fall plays when someone upright goes down', () => { for (const s of ['walk', 'stumble', 'flee', 'idle', 'vendor']) assert.ok(knockedDown(s, 'down'), s); });
test('not twice, not for someone first seen down, in bed or getting up', () => {
  assert.ok(!knockedDown('down', 'down')); assert.ok(!knockedDown(undefined, 'down')); assert.ok(!knockedDown('getUp', 'down')); assert.ok(!knockedDown('idle', 'down', 'lie')); assert.ok(!knockedDown('walk', 'walk'));
});
