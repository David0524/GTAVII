import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/exteriors/kit';
import { newsstand } from '../src/world/exteriors/props';

// the curved covers once took the paint's green instead of full white, and the whole back wall went black
test('newsstand: every magazine cover keeps its print colors and faces the customer, close by and one step off', () => {
  for (const lod of [0, 1] as const) {
    const k = new Kit(); newsstand(k, lod); const b = k.buf('papers'); let covers = 0;
    for (let i = 0; i < b.vc; i++) {
      const u = b.uv[i * 2] % 500, v = b.uv[i * 2 + 1]; if (v >= 0.5 || u > 1) continue; // covers: the atlas's lower half
      covers++; assert.ok(b.c[i * 3] > 0.95 && b.c[i * 3 + 2] > 0.95, `lod ${lod}, corner ${i}: tinted ${b.c.slice(i * 3, i * 3 + 3)}`);
      if (b.n[i * 3 + 2] <= 0.2) assert.fail(`lod ${lod}, corner ${i}: looks away, normal ${b.n.slice(i * 3, i * 3 + 3)} at ${b.p.slice(i * 3, i * 3 + 3)}`);
    }
    assert.ok(covers > 200, `${covers} corners`);
  }
});

test('newsstand: faces are wound the way their normals say', () => {
  for (const lod of [0, 1] as const) { const k = new Kit(); newsstand(k, lod); for (const [key, q] of Object.entries(k.finish())) { const P = q!.position, N = q!.normal, I = q!.index; const bad: string[] = [];
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-8 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] < 0) bad.push([P[a], P[a + 1], P[a + 2]].map((x) => x.toFixed(2)).join(',')); }
    assert.ok(bad.length === 0, `lod ${lod} ${key}: ${bad.length} of ${I.length / 3}: ${bad.slice(0, 200).filter((_, i) => i % 13 === 0).join(' | ')}`); } }
});
