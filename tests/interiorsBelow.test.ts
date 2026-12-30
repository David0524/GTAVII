import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex } from '../src/interiors/indexFormat';

const D = new URL('../public/data/interiors/', import.meta.url).pathname;
const cuts = (JSON.parse(fs.readFileSync(D + 'below.json', 'utf8')) as { cutouts: { interior: string; kind: string; poly: [number, number][]; y: number }[] }).cutouts;
const idx = decodeIndex(JSON.parse(fs.readFileSync(D + 'index.json', 'utf8')), () => undefined);
const has = (p: [number, number][], x: number, z: number) => { let s = 0; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], c = Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)); if (c && s && c !== s) return false; if (c) s = c; } return true; };
const unit = (id: string) => idx.buildings.flatMap((b) => b.units).find((u) => u.id === id)!;
const at = (id: string, x: number, z: number) => { const u = unit(id); return cuts.some((c) => has(c.poly, u.ox + u.ux * x + u.nx * z, u.oz + u.uz * x + u.nz * z)); };

test('ground cut-outs: the way down is open, the floor inside each street door is not', () => {
  assert.ok(at('interior.penn_station_concourse', -4, 1.6), 'Penn, the 8th Ave stair');
  assert.ok(at('interior.herald_sq_station', 5, 6), 'Herald Sq, the entrance stair');
  assert.ok(at('interior.grand_central_concourse', 42, 40), 'Grand Central, the Main Concourse');
  for (const id of new Set(cuts.map((c) => c.interior))) { const u = unit(id); assert.ok(!at(id, u.door.t, 0.8), `${id}: floor inside the door`); }
});
test('ground cut-outs are convex and near their room', () => {
  for (const c of cuts) { const n = c.poly.length, cx = c.poly.reduce((a, p) => a + p[0], 0) / n, cz = c.poly.reduce((a, p) => a + p[1], 0) / n; assert.ok(has(c.poly, cx, cz)); let s = 0; for (let i = 0; i < n; i++) { const a = c.poly[i], b = c.poly[(i + 1) % n], d = c.poly[(i + 2) % n], k = Math.sign((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0])); assert.ok(!k || !s || k === s, `${c.interior} not convex`); if (k) s = k; } }
});
