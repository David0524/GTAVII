import test from 'node:test';
import assert from 'node:assert/strict';
import { wantsBake } from '../src/render/gi/wantsBake';
import { lookOf } from '../src/render/lookName';

const look = (s: string) => lookOf(new URLSearchParams(s)), w = (s: string) => wantsBake(new URLSearchParams(s));
test('the game starts in the neutral HDR look; the address decides over it', () => {
  assert.equal(look(''), 'hdr'); assert.equal(look('look=film'), 'film'); assert.equal(look('look=hdr'), 'hdr');
  assert.equal(look('look=hdr-neutral'), 'hdr-neutral'); assert.equal(look('look=nonsense'), 'hdr'); assert.equal(look('look=toString'), 'hdr');
});
test('the bake follows the HDR look', () => {
  assert.equal(w(''), true); assert.equal(w('look=hdr'), true); assert.equal(w('gi=1'), true);
  assert.equal(w('gi=0'), false); assert.equal(w('look=hdr&gi=0'), false); assert.equal(w('look=film'), false); assert.equal(w('look=film&gi=1'), true); assert.equal(w('look=hdr-neutral'), false);
});
