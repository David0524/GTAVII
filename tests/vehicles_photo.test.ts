// The reference car's close-up hero mesh (gen/photo.ts): no more draws than the plain hero mesh, at most twice its
// triangles, sound geometry, and the same movable parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models';
import { generate, type GeneratedModel } from '../src/vehicles/gen/body';

const geos = (g: GeneratedModel) => [g.body, g.hood, g.bumperF, g.bumperR, g.trunkLid?.geo ?? null, g.steering?.geo ?? null, ...g.doors.map((d) => d.geo), g.wheelL, g.wheelR];
const draws = (g: GeneratedModel) => geos(g).reduce((a, x) => a + (x?.groups.length ?? 0), 0);

for (const m of MODELS.filter((x) => x.photo)) for (const heroSub of [1, 2]) test(`${m.id} close-up mesh, density ${heroSub}`, () => {
  const v = { lod: 0 as const, vinyl: 'none' as const, whitewall: false, wheelStyle: m.wheelStyle, hero: true, heroSub };
  const plain = generate(m, v), photo = generate(m, { ...v, photo: true });
  assert.ok(draws(photo) <= draws(plain), `draws ${draws(photo)} vs ${draws(plain)}`);
  assert.ok(photo.tris <= plain.tris * 2, `triangles ${photo.tris} vs ${plain.tris}`);
  assert.equal(photo.doors.length, plain.doors.length);
  assert.ok(photo.trunkLid && photo.hood && photo.steering);
  for (const g of geos(photo)) if (g) for (const k of ['position', 'normal']) assert.ok(Array.prototype.every.call(g.getAttribute(k).array, Number.isFinite), `${k} is finite`);
});
