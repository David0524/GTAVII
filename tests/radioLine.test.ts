import { test } from 'node:test';
import assert from 'node:assert/strict';
import { radioLine } from '../src/ui/hud/radio';

test('the radio describes who is being played, in whole sentences', () => {
  for (const phase of ['spotted', 'pursuit', 'lost', 'searching', 'cooling'] as const) for (let i = 0; i < 2; i++) {
    const her = radioLine({ phase } as never, true)!, him = radioLine({ phase } as never)!;
    assert.doesNotMatch(her, /\b(male|man|him|his)\b/i, her); assert.doesNotMatch(him, /\b(female|woman|her)\b/i, him);
    for (const l of [her, him]) { assert.doesNotMatch(l, /[.!?] [a-z]/, l); assert.doesNotMatch(l, /[{}]/, l); }
  }
});
