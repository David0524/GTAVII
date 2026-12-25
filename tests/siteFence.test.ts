import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/exteriors/kit';
import { FIT_SITES, fenceWalls, GATE, runs, sheets, siteFence } from '../src/world/streets/siteFence';

const flat = () => 0;
for (const site of FIT_SITES) test(`${site.id}: a whole fence, letters readable from the street, its walls where its sheets are`, () => {
  const R = runs(site.line), L = sheets(site), long = R.reduce((n, r) => n + r.len, 0);
  assert.ok(Math.abs(L.reduce((n, q) => n + q.s1 - q.s0, 0) - long) < 1e-6); assert.equal(L.filter((q) => q.gate).length, 1); assert.ok(L.every((q) => q.gate ? Math.abs(q.s1 - q.s0 - GATE) < 1e-6 : q.s1 - q.s0 > 0.9 && q.s1 - q.s0 < 1.5));
  // outward: away from the middle of the site; to the right as one looks at it from the street
  const mx = site.line.reduce((n, p) => n + p[0], 0) / site.line.length, mz = site.line.reduce((n, p) => n + p[1], 0) / site.line.length;
  for (const r of R) { const x = r.a[0] + (r.t[0] * r.len) / 2 - mx, z = r.a[1] + (r.t[1] * r.len) / 2 - mz; assert.ok(x * r.n[0] + z * r.n[1] > 0, 'faces the street'); assert.ok(r.t[0] * r.n[1] - r.t[1] * r.n[0] > 0.99, 'reads left to right'); }
  assert.ok(Math.abs(fenceWalls(site).reduce((n, w) => n + w.half * 2, 0) - long) < 1e-6);
  const count = (near: boolean) => { const k = new Kit(); siteFence(k, site, flat, near); let n = 0; for (const [key, a] of Object.entries(k.finish())) { n += a!.index.length / 3; assert.ok(a!.position.every(Number.isFinite), key); for (let i = 1; i < a!.position.length; i += 3) assert.ok(a!.position[i] > -0.05 && a!.position[i] < 3.6, `${key} ${a!.position[i]}`); } return n; };
  const n = [count(true), count(false)]; console.log(`# ${site.id}: ${long.toFixed(0)} m, ${n[0]} triangles near, ${n[1]} far`); assert.ok(n[0] < 26000 && n[1] < n[0] / 3);
});
