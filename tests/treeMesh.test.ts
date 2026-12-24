import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES } from '../src/vegetation/gen/species';
import { buildTree, generateSkeleton, LOD0, LOD1 } from '../src/vegetation/gen/tree';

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
