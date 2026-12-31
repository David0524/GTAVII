/** Hair is drawn with one material a kind: a material or node graph for each person was a new shader for each person (PERF, stalls-high-walk.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { mhHairMesh } from '../src/characters/build/mhHair';
import { groomMaterial } from '../src/characters/hair/material';

const map = () => { const t = new THREE.DataTexture(new Uint8Array([90, 70, 50, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; return t; };
const hair = (id: string, colour: string, grey: number, c: THREE.Texture) => {
  const g = { meta: { id }, uv: new Uint16Array(6), sj: new Uint8Array(12), sw: Uint8Array.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), idx: Uint16Array.from([0, 1, 2]), maps: { c, n: null, r: null } } as any;
  return mhHairMesh(g, { nrm: new Float32Array(9) } as any, Float32Array.from([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]), colour, grey, new THREE.Skeleton([new THREE.Bone()]), new THREE.Matrix4());
};

test('every authored haircut, colour and gray is drawn with the same material and shader', () => {
  const a = map(), b = map(), one = hair('short01', '#3a2a1c', 0, a), two = hair('afro01', '#141010', 0.8, b), again = hair('short01', '#3a2a1c', 0, a);
  assert.equal(one.material, two.material); assert.equal(one.material, again.material);
  const key = one.material.customProgramCacheKey(); hair('bob02', '#c8b080', 0.1, map()); assert.equal(two.material.customProgramCacheKey(), key);
});

test('and each still has its own map, colour and gray', () => {
  const a = map(), b = map(), one = hair('short01', '#3a2a1c', 0, a), two = hair('afro01', '#141010', 0.8, b), l1 = one.userData.look, l2 = two.userData.look;
  assert.equal(one.userData.maps.c, a); assert.equal(two.userData.maps.c, b); assert.ok(l1.hair.x < l2.hair.x, 'gray hair is lighter'); assert.notEqual(l1.mean, l2.mean); assert.equal(l2.coil, 1); assert.equal(l1.coil, 0.1);
  // the numbers reach the shader from the mesh being drawn
  for (const m of [one, two]) {
    const found = new Set<unknown>(), seen = new Set<unknown>();
    const walk = (n: any) => { if (!n || seen.has(n)) return; seen.add(n); if (n.isTextureNode || n.isUniformNode) { n.update?.({ object: m }); found.add(n.value); } for (const c of n.getChildren?.() ?? []) walk(c); };
    walk((m.material as any).colorNode); assert.ok(found.has(m.userData.maps.c), 'its map'); assert.ok(found.has(m.userData.look.hair), 'its colour');
  }
});

test('grown hair has one material too', () => { assert.equal(groomMaterial(), groomMaterial()); });
