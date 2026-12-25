import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { skinPanel, skinUV, VAN_U } from '../src/vehicles/gen/boxSkin';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';

test('a commercial body\'s skin covers its whole side at both levels, and no car gets one', () => {
  for (const id of ['b60', 'walkin', 'bandbox']) {
    const m = MODEL_BY_ID.get(id)!, p = skinPanel(m)!, a = getAsset(m, variantOf(m, 3));
    for (const lod of [a.lod0, a.lod1]) {
      const g = lod.body.toNonIndexed() as unknown as THREE.BufferGeometry, uv = skinUV(g as never, m, () => true), P = g.getAttribute('position');
      let area = 0;
      for (let t = 0; t < P.count; t += 3) {
        if (uv[t * 2] < 0 || P.getX(t) < 0) continue;
        if (p.region === 'box' && Math.abs(P.getZ(t) - p.z1) < 0.02 && Math.abs(P.getZ(t + 1) - p.z1) < 0.02 && Math.abs(P.getZ(t + 2) - p.z1) < 0.02) continue; // the rear door
        area += Math.abs((P.getZ(t + 1) - P.getZ(t)) * (P.getY(t + 2) - P.getY(t)) - (P.getZ(t + 2) - P.getZ(t)) * (P.getY(t + 1) - P.getY(t))) / 2;
      }
      assert.ok(area > (p.z1 - p.z0) * (p.y1 - p.y0) * 0.9, `${id}: ${area.toFixed(1)} m2 skinned`);
      if (p.region === 'van') assert.ok(uv.every((v, i) => i % 2 === 1 || v === -1 || v > VAN_U - 0.5), `${id}: van uv stays clear of the box's`);
    }
  }
  assert.equal(skinPanel(MODEL_BY_ID.get('bancroft')!), null);
});
