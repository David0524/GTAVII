import { test } from 'node:test';
import assert from 'node:assert/strict';
import { twoColourMask } from '../src/world/twoColourMask';

test('two-colour mask: the two colours are 0 and 255, edges mix in linear light, rows flip', () => {
  const px = (r: number) => [r, 0, 0, 255];
  const m = twoColourMask(new Uint8ClampedArray([...px(0x11), ...px(0xe3), ...px(0x80), ...px(0x00)]), 2, 2, 0x11, 0xe3);
  assert.equal(m[2], 0); assert.equal(m[3], 255);            // the top row lands last
  assert.ok(m[0] > 60 && m[0] < 80, `sRGB 0x80 is about 28% of the light: ${m[0]}`);
  assert.equal(m[1], 0, 'below the dark colour clamps');
});
