import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Kit } from '../src/world/exteriors/kit'; import { SQUARE_LAMPS, squareBulbs, squareLamp, squareLampsOwn } from '../src/world/streets/squareLamp'; import { onWalk } from '../tools/streets/onWalk'; import { placeStreetLights } from '../src/world/StreetLights';

test("Times Square's two-arm lamps: on the island, clear of its curb and of everything there, with no usual lamp beside them", () => {
  const f = JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')), s = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), poles = placeStreetLights(s.streets ?? s), things: [number, number][] = [...f.items.map((q: number[]) => [q[1], q[2]]), ...f.signals.map((q: number[]) => [q[0], q[1]]), ...f.signs.map((q: number[]) => [q[0], q[1]]), ...poles.map((p) => [p.x, p.z])];
  for (const q of SQUARE_LAMPS) { for (let a = 0; a < 6.28; a += 0.5) assert.ok(onWalk(q.x + Math.cos(a) * 0.6, q.z + Math.sin(a) * 0.6), `${q.id} stands off the island`); const d = Math.min(...things.map(([x, z]) => Math.hypot(x - q.x, z - q.z))); assert.ok(d > 1.5, `${q.id}: ${d.toFixed(2)} m to the next thing`); }
  assert.ok(!poles.some((p) => squareLampsOwn(p.x, p.z))); assert.equal(squareBulbs().length, 6);
});
test("Times Square's two-arm lamps: finite, on the ground, faces outward, few triangles", () => {
  for (const near of [true, false]) { const k = new Kit(); squareLamp(k, SQUARE_LAMPS[0], () => 0, near); let lo = 9, hi = 0, tris = 0; for (const a of Object.values(k.finish())) { assert.ok(a!.position.every(Number.isFinite)); for (let i = 1; i < a!.position.length; i += 3) { lo = Math.min(lo, a!.position[i]); hi = Math.max(hi, a!.position[i]); } tris += a!.index.length / 3; } assert.ok(lo < 0 && lo > -0.2 && hi > 8.6 && hi < 9.4, `${lo} ${hi}`); console.log(near ? 'near' : 'far', tris); assert.ok(tris < (near ? 2600 : 700), `${tris}`); }
});
