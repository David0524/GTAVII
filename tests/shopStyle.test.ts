/** Shop fronts: no two neighbors alike, along a front and over the lot line; every facing gets used; the porches and frames are wound the right way. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { bayKinds, buildHeroBuilding } from '../src/world/exteriors/facade';
import { shopGroups, shopStyles } from '../src/world/exteriors/shopStyle';
test('never the same twice in a row', () => {
  const seen = new Map<string, number>(), piers = new Map<string, number>();
  for (let q = 0; q < 400; q++) { const n = 1 + (q % 9), side = q % 2, A = shopStyles(Array.from({ length: n }, (_, i) => (i * 7 + q) % 24), (q * 0.137) % 1, side), B = shopStyles([5, 8, 1], (q * 0.71) % 1, 1 - side);
    for (let i = 0; i < n; i++) { seen.set(A[i].id, (seen.get(A[i].id) ?? 0) + 1); piers.set(A[i].pier, (piers.get(A[i].pier) ?? 0) + 1); if (i) assert.notEqual(A[i].id, A[i - 1].id); }
    assert.notEqual(A[n - 1].id, B[0].id); assert.notEqual(A[0].id, B[2].id); }
  assert.equal(seen.size, 12); assert.equal(piers.size, 4); assert.ok(Math.max(...seen.values()) < 4 * Math.min(...seen.values()), JSON.stringify([...seen]));
});
test('one shop over several bays is one shop', () => { assert.deepEqual(shopGroups([{ unit: 'a' }, { unit: 'a' }, { unit: 'a' }, { kindId: 5 }, { kindId: 5 }, { kindId: 5 }, { kindId: 6 }], false), [0, 0, 0, 1, 1, 2, 3]); assert.deepEqual(shopGroups([{ kindId: 1 }, { kindId: 2 }], true), [0, 0]); });
test('every triangle of the shop fronts looks where its normal says', () => {
  let porches = 0;
  for (const id of ['f200', 'b1107', 'wu186', 'row3109', 'row2870', 'row1659']) { const spec = HERO_BUILDINGS[id]; assert.ok(spec, id);
    for (const lod of [0, 1, 2] as const) { const a = buildHeroBuilding(spec, 0, { lod, night: true, seed: 1 }).kit.finish(); if (lod === 2) assert.ok(!a.bronze, 'Low has no bronze');
      for (const m of ['bronze', 'shopfront', 'shopglass', 'clearglass'] as const) { const g = a[m]; if (!g) continue; const P = g.position, N = g.normal, I = g.index; let bad = 0;
        for (let i = 0; i < I.length; i += 3) { const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((o) => P[q + o] - P[p + o]), v = [0, 1, 2].map((o) => P[r + o] - P[p + o]); if ((u[1] * v[2] - u[2] * v[1]) * N[p] + (u[2] * v[0] - u[0] * v[2]) * N[p + 1] + (u[0] * v[1] - u[1] * v[0]) * N[p + 2] < -1e-6) bad++; }
        assert.equal(bad, 0, `${id} LOD${lod} ${m}: ${bad} inside out`); if (m === 'bronze' && lod === 1) { const u = g.uv; for (let i = 1; i < u.length; i += 2) if (u[i] >= 400 && u[i] < 500) porches++; } } } }
  assert.ok(porches > 20, `${porches} tile corners`); void bayKinds;
});
