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

test('a house on a corner keeps its windows from far off on every side, not only on the first', async () => {
  const { buildFar } = await import('../src/world/exteriors/far');
  for (const id of ['row2723_up', 'marbridge_up']) {
    const uv = buildFar(HERO_BUILDINGS[id], 0).farwall!.uv, n = buildFar(HERO_BUILDINGS[id], 0).farwall!.normal, sides = new Set<string>();
    for (let i = 0; i * 2 < uv.length; i++) if (uv[i * 2 + 1] > 400) sides.add(`${Math.round(n[i * 3])},${Math.round(n[i * 3 + 2])}`);
    assert.ok(sides.size >= 3, `${id}: windows on ${sides.size} sides`);
  }
});
