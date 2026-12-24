/**
 * Props and holsters share their geometry (engine CYCLE soak, batch 8: geometries climbed 3-7/min). handProp's broom and
 * cards and the holster leather built new geometry on every call; the crowd re-holds props on every near-ring action
 * change and every wardrobe rebuild re-arms the holster. Two builds must reuse the same geometry objects.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';
import { handProp } from '../src/characters/weaponRig';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
const geos = (o: THREE.Object3D) => { const s = new Set<THREE.BufferGeometry>(); o.traverse((m) => { if ((m as THREE.Mesh).isMesh) s.add((m as THREE.Mesh).geometry); }); return s; };

test('hand props and holster leather reuse their geometry', async () => {
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() });
  const bones = (ch as any).bones as THREE.Bone[];
  for (const k of ['broom', 'cards', 'notepad', 'frank', 'cup'] as const) {
    const a = geos(handProp(k, bones)), b = geos(handProp(k, bones));
    assert.ok(a.size > 0, `${k}: has geometry`);
    for (const g of b) assert.ok(a.has(g), `${k}: a second build made new geometry`);
  }
  ch.setWeapon('revolver');
  const l1 = (ch as any).wrig?.leather as THREE.Mesh | null;
  ch.setWeapon(null); ch.setWeapon('revolver');
  const l2 = (ch as any).wrig?.leather as THREE.Mesh | null;
  assert.ok(l1 && l2, 'revolver holster built');
  assert.equal(l2!.geometry, l1!.geometry, 'holster geometry reused');
  assert.equal(l2!.material, l1!.material, 'holster material reused');
});
