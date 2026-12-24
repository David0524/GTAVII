/** The help cards watch the player's presses; watching must not use them up (playtest: E at the elevator did nothing). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Input } from '../src/input/Input';

test('went() leaves the press for whoever acts on it; pressed() takes it', () => {
  const me = { edges: new Set(['use']) } as unknown as Input, went = Input.prototype.went.bind(me), pressed = Input.prototype.pressed.bind(me);
  assert.ok(went('use') && went('use')); assert.ok(pressed('use')); assert.ok(!pressed('use') && !went('use'));
});
test('the help cards never take a press', () => { assert.ok(!/\.pressed\(/.test(fs.readFileSync('src/ui/hud/Onboarding.ts', 'utf8'))); });
