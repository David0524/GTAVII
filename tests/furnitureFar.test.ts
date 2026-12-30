import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Kit, frame } from '../src/world/exteriors/kit';
import { PROP_BUILDERS } from '../src/world/exteriors/props';
import { foldFar } from '../src/world/StreetFurniture';

test('far furniture: one painted mesh a type (an alarm box keeps its globe), as tall as the near one, few triangles', () => {
  for (const type of ['callbox', 'payphone', 'mailbox', 'meter', 'newsstand', 'trash', 'hydrant', 'busstop']) {
    const make = (lod: 0 | 2) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PROP_BUILDERS[type](k, lod, 0); return k.finish(); }, top = (a: ReturnType<typeof make>) => Math.max(...Object.values(a).flatMap((q) => [...q!.position].filter((_, i) => i % 3 === 1)));
    const f = foldFar(type, make(2)), tris = Object.values(f).reduce((n, q) => n + q!.index.length / 3, 0);
    assert.deepEqual(Object.keys(f).sort(), type === 'callbox' ? ['globe', 'paint'] : ['paint'], type);
    assert.ok(Math.abs(top(f) - top(make(0))) < 0.08, `${type}: ${top(f)} against ${top(make(0))} m`); assert.ok(tris <= 290, `${type}: ${tris}`);
    for (const q of Object.values(f)) { assert.ok(q!.index.every((i) => i < q!.position.length / 3)); assert.ok(q!.color.every(Number.isFinite) && q!.color.length === q!.position.length); }
  }
});

test('garbage bags: skin faces outward, stands on the ground, stays within its walkers\' circle and gets lighter with distance', () => {
  for (const seed of [0, 1]) { const n: number[] = [];
    for (const lod of [0, 1, 2] as const) { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PROP_BUILDERS.bags(k, lod, seed); const q = k.finish().bag!, P = q.position, N = q.normal; n.push(q.index.length / 3); let bad = 0, low = 9, wide = 0;
      for (let t = 0; t < q.index.length; t += 3) { const [a, b, c] = [q.index[t] * 3, q.index[t + 1] * 3, q.index[t + 2] * 3], u = [0, 1, 2].map((i) => P[b + i] - P[a + i]), v = [0, 1, 2].map((i) => P[c + i] - P[a + i]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-6 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] < 0) bad++; }
      for (let i = 0; i < P.length; i += 3) { assert.ok(Number.isFinite(P[i]) && Number.isFinite(N[i])); low = Math.min(low, P[i + 1]); wide = Math.max(wide, Math.hypot(P[i], P[i + 2])); }
      assert.ok(bad <= q.index.length / 3 * 0.03, `${bad} of ${q.index.length / 3} face in, step ${lod}`); assert.ok(low >= (lod === 2 ? -0.1 : -0.001) && low < 0.02, `${low}`); assert.ok(wide < 0.85, `${wide}`); }
    assert.ok(n[0] > n[1] && n[1] > n[2] && n[1] < 1100, `${n}`); }
});
