import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { assembleArray } from '../src/render/MaterialLibrary';
import { GROUND_LAYERS } from '../src/render/groundDetail';
import { FACADE_SETS } from '../src/render/FacadeMaterial';

test('material library: every set the shaders use is built, square, tiered, CC0', () => {
  const content = JSON.parse(fs.readFileSync('content/materials.json', 'utf8')) as { sets: { id: string; tile: number; source: string }[] };
  const index = JSON.parse(fs.readFileSync('public/textures/materials/index.json', 'utf8')) as { licence: string; sets: { id: string; tile: number; mean?: number[] }[] };
  assert.match(index.licence, /CC0/);
  assert.deepEqual(index.sets.map((s) => s.id), content.sets.map((s) => s.id), 'index.json is stale: rerun tools/textures/materials.ts');
  for (const id of FACADE_SETS) {
    const s = index.sets.find((x) => x.id === id);
    assert.ok(s, `${id} missing from the library`);
    assert.ok(s.tile > 0 && s.mean?.length === 3, `${id}: tile and mean albedo`);
    for (const map of ['albedo', 'normal', 'orm']) {
      const meta = JSON.parse(fs.readFileSync(`public/textures/materials/${id}/${map}.json`, 'utf8')) as { kind: string; tiers: number[]; size: [number, number] };
      assert.equal(meta.size[0], meta.size[1], `${id}/${map} must be square (arrays)`);
      assert.ok(meta.tiers.includes(512) && meta.tiers.includes(1024), `${id}/${map} tiers ${meta.tiers}`);
      assert.ok(map === 'albedo' || !meta.tiers.includes(2048), `${id}/${map}: data maps are capped at 1K`);
      for (const t of meta.tiers) assert.ok(fs.existsSync(`public/textures/materials/${id}/${map}.${t}.ktx2`));
    }
  }
});

test('assembleArray: mip level i holds every layer back to back; mismatched layers are refused', () => {
  const layer = (fill: number, size = 8) => {
    const mips = [];
    for (let s = size; s >= 4; s /= 2) mips.push({ data: new Uint8Array((s / 4) * (s / 4) * 8).fill(fill), width: s, height: s });
    return new THREE.CompressedTexture(mips as never, size, size, THREE.RGBA_ASTC_4x4_Format);
  };
  const arr = assembleArray([layer(1), layer(2), layer(3)]) as THREE.CompressedArrayTexture;
  assert.ok(arr.isCompressedArrayTexture);
  assert.equal(arr.image.depth, 3);
  const m0 = arr.mipmaps[0] as unknown as { data: Uint8Array };
  assert.equal(m0.data.length, 3 * 32);
  assert.deepEqual([m0.data[0], m0.data[32], m0.data[64]], [1, 2, 3]);
  assert.equal(arr.mipmaps.length, 2);
  assert.throws(() => assembleArray([layer(1), layer(2, 16)]), /differ/);
});

test('ground detail: every layer is built, 1K and 512, one size (they stack into one array)', () => {
  for (const id of GROUND_LAYERS) {
    const meta = JSON.parse(fs.readFileSync(`public/textures/streets/${id}.json`, 'utf8')) as { kind: string; tiers: number[] };
    assert.equal(meta.kind, 'data'); assert.deepEqual(meta.tiers, [512, 1024], id);
    for (const t of meta.tiers) assert.ok(fs.existsSync(`public/textures/streets/${id}.${t}.ktx2`));
  }
});
