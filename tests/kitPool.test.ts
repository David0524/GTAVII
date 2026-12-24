import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { acquireKit, ensureKits, kitStats, kitsLoaded, readyGarment, releaseKit, requestKit, setKitLoader, type GarmentAsset } from '../src/characters/build/rbGarment';

// kits load on demand (9.4 textures): one load per kit, held kits never evicted, idle kits kept up to the pool size
test('kit pool: loads once, holds, evicts idle kits past the pool (oldest first) and disposes their maps', async () => {
  const loads: string[] = [], disposed: string[] = [];
  const kit = (id: string) => { const t = new THREE.Texture(); t.addEventListener('dispose', () => disposed.push(id)); return { meta: { id, kind: 'mh' }, maps: { c: t, n: null, r: null } } as unknown as GarmentAsset; };
  setKitLoader(async (id) => { loads.push(id); return kit(id); }, 2);
  assert.equal(requestKit('a'), undefined, 'not loaded: undefined, and the load starts');
  await ensureKits(['a', 'a', 'b', null]);
  assert.deepEqual(loads, ['a', 'b']);
  assert.ok(requestKit('a') && readyGarment('b'));
  acquireKit('a'); acquireKit('a');
  await ensureKits(['c', 'd']); // idle: b, c, d -> pool 2: b evicted
  assert.deepEqual(disposed, ['b']);
  assert.equal(readyGarment('b'), undefined);
  assert.ok(readyGarment('a'), 'a held: never evicted');
  releaseKit('a'); assert.ok(readyGarment('a'), 'still held once');
  releaseKit('a'); // idle: c, d, a -> c evicted
  assert.deepEqual(disposed, ['b', 'c']);
  assert.deepEqual(kitsLoaded().sort(), ['a', 'd']);
  await ensureKits(['b']); assert.equal(loads.filter((x) => x === 'b').length, 2, 'an evicted kit loads again when asked');
  assert.ok(kitStats.evictions >= 2);
});
