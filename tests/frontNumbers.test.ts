import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { buildHeroBuilding } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS } from '../src/world/exteriors/herald';
Object.assign(HERO_BUILDINGS, AREA_BUILDINGS);

// a stroke or strut of length zero gives points that are not numbers: the mesh may vanish or flicker (a P on the Hotel McAlpin's sign did)
test('every point of every front is a number, at all three levels of detail', () => {
  const bad: string[] = [];
  for (const id of Object.keys(HERO_BUILDINGS)) for (const lod of [0, 1, 2] as const) for (const [mat, g] of Object.entries(buildHeroBuilding(HERO_BUILDINGS[id], 0, { night: true, seed: 7, lod }).kit.finish()))
    for (const key of ['position', 'normal', 'color', 'uv'] as const) if (((g as any)[key] as ArrayLike<number> | undefined) && Array.prototype.some.call((g as any)[key], (v: number) => !Number.isFinite(v))) bad.push(`${id} LOD${lod} ${mat} ${key}`);
  assert.deepEqual(bad, []);
});
