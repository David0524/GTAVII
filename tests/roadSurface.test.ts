import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { blockShowing, roadSurfaceAt, setRoadNoise } from '../src/world/streets/surface';

test('road surface: asphalt until the noise is in, then a few worn places of Belgian block, a patch meters wide', () => {
  assert.equal(roadSurfaceAt(-276, -666), 'asphalt');
  assert.throws(() => setRoadNoise(new Uint8Array(10)));
  setRoadNoise(new Uint8Array(fs.readFileSync('public/data/roadnoise.bin')));
  let block = 0, changes = 0, n = 0;
  for (let z = -1400; z < 0; z += 7) for (let x = -600, was = ''; x < 100; x += 0.5) { const s = roadSurfaceAt(x, z), b = blockShowing(x, z); assert.ok(b >= 0 && b <= 1); assert.equal(s === 'cobble', b > 0.5); if (s === 'cobble') block++; if (was && s !== was) changes++; was = s; n++; }
  assert.ok(block / n > 0.002 && block / n < 0.05, `${block / n}`); assert.ok(block / (changes / 2) > 1.5, 'patches of at least 0.75 m on average');
  assert.equal(roadSurfaceAt(-24, -194), 'asphalt');
});
