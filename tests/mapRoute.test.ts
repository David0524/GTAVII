/** The pencilled route keeps to the streets: it ends on the street of the door, not at the nearest corner across the block. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RouteGraph, turns } from '../src/ui/map/Route';
const raw = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), streets = (raw.streets ?? raw) as ConstructorParameters<typeof RouteGraph>[0], G = new RouteGraph(streets);
const last = (r: { pts: number[] }) => { const p = r.pts, n = p.length; return Math.hypot(p[n - 2] - p[n - 4], p[n - 1] - p[n - 3]); };

test('M24: from 31st & Seventh to the loft in the middle of W 30th', () => {
  const r = G.find(-612.9, -674.5, -467, -596, 'foot')!; assert.ok(last(r) < 20, `leaves the street ${last(r).toFixed(0)} m from the door`);
  assert.match(streets[r.streets.at(-1)!].n ?? '', /30th/i);
});
test('every leg between two street points lies on a street, on foot and by car', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let n = 0;
  for (let i = 0; i < 40; i++) for (const mode of ['foot', 'car'] as const) {
    const a = [-900 + rnd() * 900, -1400 + rnd() * 1300], b = [-900 + rnd() * 900, -1400 + rnd() * 1300], r = G.find(a[0], a[1], b[0], b[1], mode); if (!r) continue; n++;
    assert.equal(r.streets.length, r.pts.length / 2 - 3, 'a street for each leg'); let sum = 0; for (let k = 2; k + 5 < r.pts.length; k += 2) { const leg = Math.hypot(r.pts[k + 2] - r.pts[k], r.pts[k + 3] - r.pts[k + 1]); assert.ok(leg >= 0.01 || r.streets.length === 1, 'no leg without a length'); sum += leg; }
    assert.ok(Math.abs(sum - r.length) < 0.1, `length ${sum} ${r.length}`); turns(r, streets);
    const e = G.nearestPoint(b[0], b[1], mode)!; assert.ok(Math.hypot(e.x - r.pts.at(-4)!, e.z - r.pts.at(-3)!) < 1e-6);
  }
  assert.ok(n > 60);
});
test('quick enough to be drawn again while driving', () => { const t = performance.now(); for (let i = 0; i < 20; i++) G.find(-612, -674, -467 + i, -596, 'car'); const ms = (performance.now() - t) / 20; assert.ok(ms < 25, `${ms.toFixed(1)} ms`); });
