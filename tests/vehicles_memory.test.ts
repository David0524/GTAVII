// Damage morphs live only while a physics car holds the asset (plus a short keep-list): Low heap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAsset, holdAsset, releaseAsset, releaseIdleAssets, hasDamageMorphs, assetHolds, variantOf } from '../src/vehicles/assets';
import { MODELS } from '../src/vehicles/models';

test('damage morphs follow the cars holding the asset', () => {
  const spec = MODELS[0], a = getAsset(spec, variantOf(spec, 0));
  releaseIdleAssets();
  holdAsset(a); holdAsset(a);
  assert.ok(hasDamageMorphs(a));
  assert.ok(a.lod0.body.morphAttributes.position?.length);
  releaseAsset(a);
  assert.equal(assetHolds(a), 1);
  assert.ok(hasDamageMorphs(a), 'still held');
  releaseAsset(a);
  assert.ok(hasDamageMorphs(a), 'kept a while after the last car');
  holdAsset(a); // taken again: no re-bake
  assert.ok(hasDamageMorphs(a));
  releaseAsset(a);
  releaseIdleAssets();
  assert.ok(!hasDamageMorphs(a));
  assert.equal(a.lod0.body.morphAttributes.position, undefined);
  holdAsset(a); // baked again on the next car
  assert.ok(a.lod0.body.morphAttributes.position?.length);
  releaseAsset(a); releaseIdleAssets();
});

test('the stepped damage-morph bake matches the one-shot bake', async () => {
  const { damageMorphBake } = await import('../src/vehicles/assets');
  const spec = MODELS[1], a = getAsset(spec, variantOf(spec, 0));
  releaseIdleAssets();
  holdAsset(a); const ref = Float32Array.from(a.lod0.body.morphAttributes.position![2].array as Float32Array);
  releaseAsset(a); releaseIdleAssets();
  assert.equal(a.lod0.body.morphAttributes.position, undefined);
  const it = damageMorphBake(a); let steps = 0;
  while (!it.next().done) steps++;
  assert.ok(steps >= 8, `sliced (${steps} steps)`);
  assert.ok(hasDamageMorphs(a));
  assert.deepEqual(Float32Array.from(a.lod0.body.morphAttributes.position![2].array as Float32Array), ref);
  holdAsset(a); releaseAsset(a); releaseIdleAssets();
});
