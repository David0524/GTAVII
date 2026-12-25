import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunOverSky } from '../src/world/skyModel';
test('the higher the sun the more it outshines the sky, and clear air never less than hazy', () => {
  for (const c of [0, 0.5, 1]) for (let e = -1; e < 9; e += 0.1) assert.ok(sunOverSky(e + 0.1, c) >= sunOverSky(e, c), `${e.toFixed(1)} at ${c}`);
  for (let e = 0; e < 12; e += 0.5) assert.ok(sunOverSky(e, 1) >= sunOverSky(e, 0));
  assert.equal(sunOverSky(-2, 1), 0);
});
