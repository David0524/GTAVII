import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, getHeroModel, setHeroPhoto, variantOf } from '../src/vehicles/assets';
import { SLOTS } from '../src/vehicles/gen/builder';

const PASSENGER = new Set(['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi']);
/** Black teeth at the lower corners of the windshield: the dash and its pad came out through the glass. */
test('no part of the dash comes through the windshield', () => {
  for (const s of MODEL_BY_ID.values()) {
    if (!PASSENGER.has(s.cls)) continue;
    const v = variantOf(s, 1), a = getAsset(s, v);
    setHeroPhoto(true);
    for (const [lod, g] of [['lod0', a.lod0.body], ['lod1', a.lod1.body], ['street', getHeroModel(s, v, 'street').body]] as const) {
      const box = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
      const mesh = new THREE.Mesh(g, SLOTS.map(() => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0, -0.25, 1).normalize();
      let glass = 0, teeth = 0;
      for (let i = 0; i <= 40; i++) for (let j = 0; j <= 16; j++) {
        ray.set(new THREE.Vector3((i / 20 - 1) * 0.98 * box.max.x, s.beltY + 0.54 + (j / 16) * (s.gh.roofY - s.beltY), box.min.z - 1), dir);
        const seen = ray.intersectObject(mesh).map((h) => ({ slot: SLOTS[h.face!.materialIndex] as string, at: h.distance }));
        const k = seen.findIndex((h) => h.slot.startsWith('glass'));
        if (k < 0) continue;
        glass++;
        if (seen.some((h) => h.slot === 'interior' && h.at < seen[k].at + 0.004)) teeth++;
      }
      assert.ok(glass > 100, `${s.id} ${lod}: the windshield was looked at`);
      assert.equal(teeth, 0, `${s.id} ${lod}: the dash shows in front of the glass`);
    }
  }
});
