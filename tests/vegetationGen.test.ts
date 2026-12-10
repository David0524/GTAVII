import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES } from '../src/vegetation/gen/species';
import { generateSkeleton, buildTree, packSkeleton, unpackSkeleton, LOD0, LOD1 } from '../src/vegetation/gen/tree';

test('tree generator: deterministic, finite, within per-LOD triangle budgets', () => {
  for (const sp of SPECIES) {
    const a = generateSkeleton(sp, 3), b = generateSkeleton(sp, 3);
    assert.deepEqual(packSkeleton(a), packSkeleton(b), `${sp.key} deterministic`);
    const t0 = buildTree(sp, a, 3, LOD0), t1 = buildTree(sp, a, 3, LOD1);
    for (const m of [t0.bark, t0.leaves, t1.bark, t1.leaves]) {
      assert.ok(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite) && m.windA.every(Number.isFinite), `${sp.key} finite`);
      const n = m.position.length / 3; assert.ok(m.index.every((i) => i < n), `${sp.key} index range`);
    }
    const tris0 = t0.stats.barkTris + t0.stats.leafTris, tris1 = t1.stats.barkTris + t1.stats.leafTris;
    assert.ok(tris0 < 30000, `${sp.key} LOD0 ${tris0} tris`);
    assert.ok(tris1 < tris0 * 0.35 && tris1 < 5000, `${sp.key} LOD1 ${tris1} tris`);
    assert.ok(t0.bounds.h > sp.H * 0.85 && t0.bounds.h < sp.H * 1.2, `${sp.key} height ${t0.bounds.h}`);
  }
});

test('skeleton wire format round-trips', () => {
  const sp = SPECIES[0], n = generateSkeleton(sp, 1), back = unpackSkeleton(packSkeleton(n));
  assert.equal(back.length, n.length);
  assert.deepEqual(back.map((x) => x.children.length), n.map((x) => x.children.length));
});
