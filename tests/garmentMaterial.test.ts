import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { garmentMaterial, type GarmentAsset } from '../src/characters/build/rbGarment';

// the warm-up draws kits on 1x1 placeholder maps to compile their programs: the material it makes must not be the one
// real builds of that kit get (keyed by kit id alone, every lead's kit drew the 1x1 grey after a warm-up)
test('garmentMaterial: a kit on placeholder maps does not hand its material to the real kit', () => {
  const meta = { id: 'test_kit', kind: 'rb' } as unknown as GarmentAsset['meta'];
  const real = { meta, maps: { c: new THREE.Texture(), n: new THREE.Texture(), r: null } } as unknown as GarmentAsset;
  const ph = new THREE.Texture(), warm = { ...real, maps: { c: ph, n: ph, r: null } } as GarmentAsset;
  const mw = garmentMaterial(warm) as THREE.MeshPhysicalNodeMaterial, mr = garmentMaterial(real) as THREE.MeshPhysicalNodeMaterial;
  assert.notEqual(mw, mr);
  assert.equal(mr.map, real.maps.c);
  assert.equal(garmentMaterial(real), mr, 'the real kit still shares one material');
});
