import { test } from 'node:test';
import assert from 'node:assert/strict';

// PERF Low heap diff (3a883d02 vs a5b2c0c8): heroCache kept every prepared car's hero model (+29 MB). Hero meshes no
// car shows are now an LRU per tier; a shown one is never evicted.
test('unshown hero meshes are evicted past the tier budget, shown ones stay', async () => {
  const { getHeroModel, holdHero, releaseHero, heroModelIfReady, heroCacheSize, setVehicleCacheBudget, variantOf } = await import('../src/vehicles/assets');
  const { MODELS } = await import('../src/vehicles/models');
  setVehicleCacheBudget('low');
  const specs = MODELS.filter((m) => ['sedan', 'coupe', 'compact', 'wagon', 'taxi'].includes(m.cls)).slice(0, 5);
  assert.equal(specs.length, 5);
  const shown = getHeroModel(specs[0], variantOf(specs[0], 0));
  holdHero(shown);
  for (const s of specs.slice(1)) getHeroModel(s, variantOf(s, 0));
  assert.ok(heroModelIfReady(specs[0], variantOf(specs[0], 0)) === shown, 'the shown hero stays cached');
  assert.deepEqual(heroCacheSize(), { cached: 4, idle: 3 }, 'one shown + three unshown on Low');
  assert.equal(heroModelIfReady(specs[1], variantOf(specs[1], 0)), null, 'the oldest unshown one left');
  releaseHero(shown);
  assert.deepEqual(heroCacheSize(), { cached: 3, idle: 3 }, 'released: it joins the LRU, the oldest leaves');
  assert.ok(heroModelIfReady(specs[0], variantOf(specs[0], 0)) === shown, 'most recent stays');
});

// PERF 15x: High also caps the unshown heroes' bytes at 64 MB (buses are ~4x a coupe); the count cap stays as a ceiling.
test('High caps unshown hero bytes at 64 MB', async () => {
  const { getHeroModel, heroCacheSize, heroIdleBytesNow, setVehicleCacheBudget, variantOf } = await import('../src/vehicles/assets');
  const { MODELS } = await import('../src/vehicles/models');
  setVehicleCacheBudget('high');
  const specs = MODELS.filter((m) => ['sedan', 'coupe', 'compact', 'wagon', 'taxi', 'bus'].includes(m.cls)).slice(0, 8);
  for (const s of specs) getHeroModel(s, variantOf(s, 1));
  const { idle } = heroCacheSize();
  assert.ok(heroIdleBytesNow() <= 64 * 1024 * 1024, `idle hero bytes ${(heroIdleBytesNow() / 1048576).toFixed(1)} MB within 64 MB`);
  assert.ok(idle >= 3 && idle < 8, `byte cap binds before the count cap (${idle} kept)`);
  setVehicleCacheBudget('low');
});
