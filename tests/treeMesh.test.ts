import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, STREET_FORMS } from '../src/vegetation/gen/species';
import { buildTree, generateSkeleton, lodFor, LOD0, LOD1 } from '../src/vegetation/gen/tree';

// the bark shipped inside-out until 2026-12-23: triangles must face the way their vertex normals (outward) do
for (const sp of SPECIES) for (const [name, lod] of [['lod0', LOD0], ['lod1', LOD1]] as const) {
  test(`${sp.key} ${name}: bark faces outward`, () => {
    const { position: P, normal: N, index: I } = buildTree(sp, generateSkeleton(sp, 1), 1, lod).bark;
    let out = 0, all = 0;
    for (let t = 0; t < I.length; t += 3) {
      const v = (k: number, A: ArrayLike<number>) => [A[I[t + k] * 3], A[I[t + k] * 3 + 1], A[I[t + k] * 3 + 2]];
      const [a, b, c] = [v(0, P), v(1, P), v(2, P)], e = b.map((x, i) => x - a[i]), f = c.map((x, i) => x - a[i]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], area = Math.hypot(...n);
      if (area < 1e-6) continue;
      const m = [0, 1, 2].map((i) => v(0, N)[i] + v(1, N)[i] + v(2, N)[i]);
      all += area; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) out += area;
    }
    assert.ok(out / all > 0.98, `${(100 * out / all).toFixed(1)}% of the bark area faces out`);
  });
}

test('a street tree is its own small tree: leaves of full size, few sprays, light on triangles', () => {
  for (const sp of STREET_FORMS) for (const seed of [3, 26]) {
    const nodes = generateSkeleton(sp, seed), big = SPECIES[sp.kind], m = buildTree(sp, nodes, seed, lodFor(sp, LOD0)), far = buildTree(sp, nodes, seed, lodFor(sp, LOD1));
    assert.ok(sp.card > big.card * 0.7, 'sprays keep their size'); assert.ok(m.bounds.h > 7 && m.bounds.h < 9.5, `height ${m.bounds.h}`); assert.ok(m.bounds.w > 4 && m.bounds.w < 7, `width ${m.bounds.w}`);
    assert.ok(m.stats.cards > 120 && m.stats.cards < 420, `${m.stats.cards} sprays`); assert.ok(m.stats.barkTris + m.stats.leafTris < 5000, 'near'); assert.ok(far.stats.barkTris + far.stats.leafTris < 1300, `far ${far.stats.barkTris + far.stats.leafTris}`);
  }
});
