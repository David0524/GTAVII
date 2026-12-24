import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Input } from '../src/input/Input';

test('looking at a press does not take it: the help cards see E, and the elevator still gets it (set 7: no elevator, punch or weapon wheel)', () => {
  const i = Object.assign(Object.create(Input.prototype), { edges: new Set(['use']) }) as Input;
  assert.ok(i.sees('use')); assert.ok(i.sees('use')); assert.ok(i.pressed('use')); assert.ok(!i.pressed('use')); assert.ok(!i.sees('use'));
  assert.doesNotMatch(fs.readFileSync('src/ui/hud/Onboarding.ts', 'utf8'), /\.pressed\(/, 'the help cards only look');
});
