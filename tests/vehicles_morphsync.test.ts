import { test } from 'node:test';
import assert from 'node:assert/strict';

// Its own file (own module state): the morph worker here is a stub that never answers. Anything on the
// synchronous spawn path that waited on it would spin forever (engine P0 on a792fd3b5: placeRole -> spawn froze).
const g = globalThis as unknown as { Worker?: unknown };
let posted = 0;
g.Worker = class { addEventListener() {} postMessage() { posted++; } };

test('a synchronous spawn of a cold asset returns promptly under a worker that never answers', async () => {
  const { getAsset, holdAsset, releaseAsset, damageMorphBake, variantOf } = await import('../src/vehicles/assets');
  const { MODEL_BY_ID } = await import('../src/vehicles/models');
  const { hasDamageMorphs } = await import('../src/vehicles/gen/morphs');
  // cold: nothing staged
  const s1 = MODEL_BY_ID.get('ferris')!, a1 = getAsset(s1, variantOf(s1, 0));
  let t0 = performance.now();
  holdAsset(a1);
  assert.ok(performance.now() - t0 < 5000, 'bounded');
  assert.ok(hasDamageMorphs(a1.lod0.body), 'baked synchronously');
  assert.equal(posted, 0, 'the sync path never posts to the worker');
  // a staged bake has posted its job and waits on the (silent) worker; a sync spawn of the same asset
  const s2 = MODEL_BY_ID.get('fareway')!, a2 = getAsset(s2, variantOf(s2, 0));
  const it = damageMorphBake(a2);
  assert.equal(it.next().value, 'wait');
  assert.equal(posted, 1, 'the staged bake went to the worker');
  t0 = performance.now();
  holdAsset(a2);
  assert.ok(performance.now() - t0 < 5000, 'bounded');
  assert.ok(hasDamageMorphs(a2.lod0.body), 'baked synchronously over the waiting job');
  assert.equal(posted, 1, 'and posted nothing more');
  assert.ok(it.next().done, 'the staged generator finds the morphs done');
  releaseAsset(a1); releaseAsset(a2);
});
