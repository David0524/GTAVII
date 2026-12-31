/** The warm-up's triangles stand for real people: every material on every layout people are drawn with (render/warmMeshes.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import LIST from '../src/characters/render/warmLayouts.json';
import { layoutOf, layoutTriangle, warmMeshes, type Layout } from '../src/characters/render/warmMeshes';
import { peopleLayouts } from '../tools/characters/lib/warmPeople';

const list = LIST as unknown as Layout[], text = (l: Layout) => JSON.stringify(l);
test('a triangle has the layout it was asked for', () => { for (const l of list) { const m = new THREE.SkinnedMesh(layoutTriangle(l)); m.bind(new THREE.Skeleton(Array.from({ length: l.bones }, () => new THREE.Bone())), new THREE.Matrix4()); assert.equal(text(layoutOf(l.kind, m)), text(l)); } });
test('people wear nothing the list does not have (else: npx tsx tools/characters/warmLayouts.ts --write)', async () => {
  const { layouts } = await peopleLayouts(12, 9), had = new Set(list.map(text)); assert.ok(layouts.length >= 6, `${layouts.length} kinds met`);
  for (const l of layouts) assert.ok(had.has(text(l)), `new: ${l.kind}, ${l.bones} bones, ${l.attrs.map((a) => a[0]).join(' ')}`);
});
test('each is one small skinned mesh with a material', () => {
  const px = new THREE.DataTexture(new Uint8Array(4), 1, 1), l = warmMeshes(px); assert.ok(l.length >= list.length - 1); // (grown hair waits for its sheet)
  for (const m of l) { assert.equal(m.geometry.index!.count, 3); assert.ok(m.material); assert.ok(m.castShadow); }
});
test.after(() => setTimeout(() => process.exit(), 50)); // (the factory's timers)
