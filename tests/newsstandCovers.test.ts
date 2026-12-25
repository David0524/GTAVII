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
