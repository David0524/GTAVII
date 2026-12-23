// Truck shapes that moving traffic (LOD1) lost or never had: a van's rear windows and doors, a walk-in's open doorway.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { stepRange } from '../src/vehicles/gen/body';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { sMid } from '../src/vehicles/gen/spec';
import { skinLay, SKIN_LAYS } from '../src/vehicles/gen/boxSkin';

test('a walk-in\'s doorway is open on both sides at both levels, clear of the front wheel', () => {
  for (const id of ['walkin', 'courier']) {
    const m = MODEL_BY_ID.get(id)!, [d0, d1] = stepRange(m)!, mid = sMid(m), a = getAsset(m, variantOf(m, 3));
    assert.ok(d0 > m.sF + m.wheelR + m.archGap, `${id}: the doorway starts behind the arch`);
    const y = m.beltY + 0.4, z = (d0 + d1) / 2 - mid;
    for (const lod of [a.lod0, a.lod1]) {
      const g = lod.body.toNonIndexed(), P = g.getAttribute('position');
      let hit = 0;
      for (let t = 0; t < P.count; t += 3) { // triangles of the outer skin that a ray along x at the doorway's middle meets
        const [ay, az, by, bz, cy, cz] = [P.getY(t), P.getZ(t), P.getY(t + 1), P.getZ(t + 1), P.getY(t + 2), P.getZ(t + 2)];
        const e = (py: number, pz: number, qy: number, qz: number) => (qy - py) * (z - pz) - (qz - pz) * (y - py);
        const s1 = e(ay, az, by, bz), s2 = e(by, bz, cy, cz), s3 = e(cy, cz, ay, az);
        if (((s1 > 0 && s2 > 0 && s3 > 0) || (s1 < 0 && s2 < 0 && s3 < 0)) && Math.abs(P.getX(t)) > m.W / 2 - 0.12) hit++;
      }
      assert.equal(hit, 0, `${id}: nothing closes the doorway`);
    }
  }
});

test('trucks wear the painted skin in every lay', () => {
  assert.equal(new Set(Array.from({ length: 200 }, (_, i) => skinLay(i))).size, SKIN_LAYS);
});
