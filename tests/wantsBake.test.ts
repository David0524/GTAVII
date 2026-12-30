import test from 'node:test';
import assert from 'node:assert/strict';
import { wantsBake } from '../src/render/gi/wantsBake';
import { lookOf } from '../src/render/lookName';

const look = (s: string, low = false) => lookOf(new URLSearchParams(s), low), w = (s: string, low = false) => wantsBake(new URLSearchParams(s), low);
test('the game starts in the neutral HDR look, on Low still in the film look; the address decides over both', () => {
  assert.equal(look(''), 'hdr'); assert.equal(look('', true), 'film'); assert.equal(look('look=film'), 'film'); assert.equal(look('look=hdr', true), 'hdr');
  assert.equal(look('look=hdr-neutral'), 'hdr-neutral'); assert.equal(look('look=nonsense'), 'hdr'); assert.equal(look('look=toString', true), 'film');
});
test('the bake follows the HDR look', () => {
  assert.equal(w(''), true); assert.equal(w('', true), false); assert.equal(w('look=hdr', true), true); assert.equal(w('gi=1', true), true);
  assert.equal(w('gi=0'), false); assert.equal(w('look=hdr&gi=0'), false); assert.equal(w('look=film'), false); assert.equal(w('look=film&gi=1'), true); assert.equal(w('look=hdr-neutral'), false);
});
