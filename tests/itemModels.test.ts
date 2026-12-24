import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { itemFootprint, itemModel, disposeItemModel } from '../src/render/itemModels';
import * as THREE from 'three';
import { goodId } from '../src/gameplay/economy/vendors';

const WEAPONS = ['weapon.bat', 'weapon.pipe', 'weapon.nightstick', 'weapon.knife', 'weapon.bottle', 'weapon.snub', 'weapon.service',
  'weapon.pistol', 'weapon.pump', 'weapon.sawnoff', 'weapon.rifle', 'weapon.smg', 'item.straight_razor', 'item.tire_iron', 'item.crowbar'];

test('every droppable weapon rests on the ground at a believable size (the guns lie flat, none stands on its muzzle)', () => {
  for (const id of WEAPONS) {
    const f = itemFootprint(id);
    assert.ok(Math.abs(f.minY) < 0.003, `${id} rests on the ground (min y ${f.minY.toFixed(3)})`);
    assert.ok(f.h < 0.12, `${id} lies flat (height ${f.h.toFixed(3)} m)`);
    const len = Math.max(f.w, f.d);
    assert.ok(len > 0.1 && len < 1.4, `${id} length ${len.toFixed(2)} m`);
  }
  assert.ok(Math.max(itemFootprint('weapon.rifle').w, itemFootprint('weapon.rifle').d) > 0.9, 'a rifle is longer than a handgun');
  assert.ok(Math.max(itemFootprint('weapon.bat').w, itemFootprint('weapon.bat').d) > 0.8, 'a ball bat is ~86 cm');
});

test('every vendor good (content/vendors.json) and the postcard get a small model with a contact shadow', () => {
  const v = JSON.parse(readFileSync('content/vendors.json', 'utf8')) as { menus: Record<string, { item: string }[]> };
  for (const [kind, items] of Object.entries(v.menus)) for (const x of items) {
    const id = goodId(kind, x.item), f = itemFootprint(id);
    assert.ok(Math.abs(f.minY) < 0.003 && f.h < 0.2 && Math.max(f.w, f.d) < 1, `${id}: ${JSON.stringify(f)}`);
    const g = itemModel(id);
    assert.ok(g.children.some((c) => c.name === 'contactShadow'), `${id} has a contact shadow`);
  }
  const p = itemFootprint('item.hollis_postcard');
  assert.ok(p.w > 0.1 && p.w < 0.2 && p.h < 0.01, 'a postcard is a flat card');
  assert.ok(itemModel('item.something_new').children.length >= 2, 'unknown ids get a parcel, never nothing');
});

test('disposeItemModel frees the item\'s own primitives but not the shared contact shadow or a gun\'s weapon geometry (geometry soak)', () => {
  for (const id of ['weapon.bat', 'weapon.service', 'item.crowbar', 'weapon.smg']) {
    const g = itemModel(id), freed = new Set<THREE.BufferGeometry>(), keep: THREE.BufferGeometry[] = [], own: THREE.BufferGeometry[] = [];
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; (m.userData.sharedGeo ? keep : own).push(m.geometry); m.geometry.addEventListener('dispose', () => freed.add(m.geometry)); });
    disposeItemModel(g);
    assert.ok(keep.length >= 1, `${id}: shadow is shared`);
    for (const k of keep) assert.ok(!freed.has(k), `${id}: shared geometry left alone`);
    for (const o of own) assert.ok(freed.has(o), `${id}: own geometry freed`);
    if (/service|smg/.test(id)) assert.equal(own.length, 0, `${id}: a gun is only weapon geometry + shadow`);
    else assert.ok(own.length >= 1, `${id}: has own parts`);
  }
});
