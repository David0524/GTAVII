import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Kit, frame } from '../src/world/exteriors/kit';
import { WORK, WORK_BUILDERS, workPosts } from '../src/world/streets/workKit';
import { foldFar } from '../src/world/StreetFurniture';

const make = (t: string, lod: 0 | 1 | 2, seed: number) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); WORK_BUILDERS[t](k, lod, seed); return k.finish(); };
const span = (a: ReturnType<typeof make>, ax: number) => { const v = Object.values(a).flatMap((q) => [...q!.position].filter((_, i) => i % 3 === ax)); return [Math.min(...v), Math.max(...v)]; };

test('goods by the doors stand on the ground, inside the footprint they were placed with, and get lighter with distance', () => {
  for (const t of Object.keys(WORK)) for (const seed of [0, 1, 3]) {
    const n = [0, 1, 2].map((l) => Object.values(make(t, l as 0, seed)).reduce((s, q) => s + q!.index.length / 3, 0));
    for (const l of [0, 1, 2] as const) {
      const a = make(t, l, seed), [y0, y1] = span(a, 1), [x0, x1] = span(a, 0), [z0, z1] = span(a, 2);
      assert.ok(y0 >= -0.001 && y0 < 0.03, `${t} ${seed} step ${l} foot ${y0}`); assert.ok(y1 < 1.45, `${t} top ${y1}`);
      assert.ok(Math.max(-x0, x1) <= WORK[t].half + 0.08, `${t} ${seed} width ${x0} ${x1}`); assert.ok(z0 >= -WORK[t].deep / 2 - 0.06 && z1 <= WORK[t].deep / 2 + 0.06, `${t} ${seed} depth ${z0} ${z1}`);
    }
    assert.ok(n[0] >= n[1] && n[1] >= n[2] && n[0] < 900 && n[2] <= 220, `${t} ${n}`); assert.deepEqual(Object.keys(foldFar(t, make(t, 2, 0))), ['paint']);
  }
});

test('placed goods: known kinds, none in another, the Corwin door clear', () => {
  const L = JSON.parse(fs.readFileSync('public/data/shopwork.json', 'utf8')) as [string, number, number, number][];
  assert.ok(L.length > 40);
  L.forEach(([t, x, z], i) => {
    assert.ok(WORK[t] || t === 'trashcan' || t === 'bundles' || t === 'trash', t); assert.ok(Math.hypot(x + 282.1, z + 675.1) >= 5);
    for (const [u, a, b] of L.slice(i + 1)) assert.ok(Math.hypot(a - x, b - z) > 0.55, `${t} ${x},${z} in ${u}`);
  });
});

test('goods are solid where they stand, turned with them, and light trash is not', () => {
  const at = workPosts([['stack', 10, 20, Math.PI / 2], ['bales', 0, 0, 0], ['bags', 5, 5, 0]], () => 1);
  assert.equal(at.length, 6); // three posts each, none for the bags
  // a kit's x axis turned by yaw a quarter turn runs along z
  assert.ok(at.slice(0, 3).every((p) => Math.abs(p.x - 10) < 1e-9 && Math.abs(p.z - 20) <= 0.361)); assert.ok(at.every((p) => p.y === 1 && p.r + 0.02 < 0.27));
});
