import test from 'node:test';
import assert from 'node:assert/strict';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { MODEL_BY_ID } from '../src/vehicles/models';

test('a cab carries its hack license above the dash, facing the back seat', () => {
  const spec = MODEL_BY_ID.get('bancroft_cab')!, hack = getAsset(spec, variantOf(spec, 3)).lod0.decals.filter((d) => d.kind === 'hack');
  assert.equal(hack.length, 1);
  assert.ok(hack[0].normal[2] > 0.9, 'faces the back seat');
  assert.ok(hack[0].pos[1] - hack[0].h / 2 > spec.beltY + 0.09, 'clear of the dash top');
  assert.ok(hack[0].pos[1] + hack[0].h / 2 < spec.gh.roofY, 'under the roof');
});
