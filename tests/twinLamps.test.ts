import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Kit } from '../src/world/exteriors/kit'; import { TWIN_LAMPS, twinBulbs, twinLamp } from '../src/world/streets/twinLamps'; import { onWalk } from '../tools/streets/onWalk'; import { placeStreetLights } from '../src/world/StreetLights';

test('the old twin lamps: on the sidewalk, clear of its curb and of everything that stands there', () => {
  const f = JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')), s = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), things: [number, number][] = [...f.items.map((q: number[]) => [q[1], q[2]]), ...f.signals.map((q: number[]) => [q[0], q[1]]), ...f.signs.map((q: number[]) => [q[0], q[1]]), ...placeStreetLights(s.streets ?? s).map((p) => [p.x, p.z])];
  for (const q of TWIN_LAMPS) { for (let a = 0; a < 6.28; a += 0.5) assert.ok(onWalk(q.x + Math.cos(a) * 0.42, q.z + Math.sin(a) * 0.42), `${q.id} stands off the sidewalk`); const d = Math.min(...things.map(([x, z]) => Math.hypot(x - q.x, z - q.z))); assert.ok(d > 1.5, `${q.id}: ${d.toFixed(2)} m to the next thing`); }
  assert.equal(twinBulbs().length, 6);
});
test('the old twin lamps: finite, on the ground, as high as drawn, few triangles', () => {
  for (const q of TWIN_LAMPS) for (const near of [true, false]) { const k = new Kit(); twinLamp(k, q, () => 0, near); let lo = 9, hi = 0, tris = 0; for (const a of Object.values(k.finish())) { assert.ok(a!.position.every(Number.isFinite)); for (let i = 1; i < a!.position.length; i += 3) { lo = Math.min(lo, a!.position[i]); hi = Math.max(hi, a!.position[i]); } tris += a!.index.length / 3; } assert.ok(lo < 0 && lo > -0.2 && Math.abs(hi - 7.9) < 0.02, `${q.id} ${lo} ${hi}`); assert.ok(tris < (near ? 5500 : 1200), `${tris}`); if (q.id === 'fifth_sw') console.log(near ? 'near' : 'far', tris); }
});
