import test from 'node:test';
import assert from 'node:assert/strict';
import { wantsBake } from '../src/render/gi/wantsBake';

const w = (s: string, low = false) => wantsBake(new URLSearchParams(s), low);
test('the bake follows the HDR look, except on Low', () => {
  assert.equal(w('look=hdr'), true); assert.equal(w('look=hdr', true), false); assert.equal(w('look=hdr&gi=0'), false);
  assert.equal(w(''), false); assert.equal(w('look=film'), false); assert.equal(w('gi=1', true), true);
});
