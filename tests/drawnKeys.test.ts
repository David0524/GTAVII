import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { buildHeroBuilding } from '../src/world/exteriors/facade';
import { foldLow } from '../src/world/exteriors/heroMerge';
import { drawnKeys } from '../src/world/exteriors/materials';

// a material left out of drawnKeys is compiled when it first comes into view: a hitch in the middle of the street
test('every material a front is built with is warmed at its tier', () => {
  for (const lod of [0, 1, 2] as const) {
    const warm = new Set(drawnKeys(lod));
    for (const [id, spec] of Object.entries(HERO_BUILDINGS)) {
      const a = buildHeroBuilding(spec, 0, { night: true, lod, seed: 7, clearGlass: true }).kit.finish();
      for (const k of Object.keys(lod === 2 ? foldLow(a) : a)) assert.ok(warm.has(k as never), `${id} LOD${lod}: '${k}' is not in drawnKeys(${lod})`);
    }
  }
});
