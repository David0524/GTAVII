import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bakeNoise, PERIOD } from '../src/vehicles/gen/noiseTex';

test('the baked noise tiles, has no jumps, and spreads like gradient noise', () => {
  const t0 = performance.now(), v = bakeNoise(), ms = performance.now() - t0, S = PERIOD * 4, at = (x: number, y: number, z: number) => v[((((z + S) % S) * S + ((y + S) % S)) * S) + ((x + S) % S)];
  let mean = 0, sq = 0, top = 0, inner = 0, edge = 0;
  for (const x of v) { mean += x; sq += x * x; top = Math.max(top, Math.abs(x)); }
  mean /= v.length; const sd = Math.sqrt(sq / v.length);
  assert.ok(Math.abs(mean) < 0.02 && sd > 0.2 && sd < 0.36 && top > 0.75 && top <= 1, `mean ${mean} sd ${sd} top ${top}`);
  for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) { edge = Math.max(edge, Math.abs(at(-1, y, z) - at(0, y, z)), Math.abs(at(y, -1, z) - at(y, 0, z)), Math.abs(at(y, z, -1) - at(y, z, 0))); inner = Math.max(inner, Math.abs(at(31, y, z) - at(32, y, z))); }
  assert.ok(edge < 0.75 && edge < inner * 1.4, `edge ${edge} inner ${inner}`);
  assert.ok(ms < 1500);
});
