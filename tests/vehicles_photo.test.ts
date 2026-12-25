// The reference car's close-up hero mesh (gen/photo.ts): no more draws than the plain hero mesh, at most twice its
// triangles, sound geometry, and the same movable parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models';
import { generate, type GeneratedModel } from '../src/vehicles/gen/body';

const geos = (g: GeneratedModel) => [g.body, g.hood, g.bumperF, g.bumperR, g.trunkLid?.geo ?? null, g.steering?.geo ?? null, ...g.doors.map((d) => d.geo), g.wheelL, g.wheelR];
/** Hero draws and triangles (density 1, 2) of each reference car before its rework: the budget it has to keep. */
const BEFORE: Record<string, { draws: number; tris: [number, number] }> = { 
  bancroft_cab: { draws: 90, tris: [142015, 206557] }, bancroft: { draws: 84, tris: [138533, 203567] }, butterfly: { draws: 84, tris: [127393, 177875] },
  bancroft_patrol: { draws: 94, tris: [137085, 201627] }, tiverton: { draws: 68, tris: [122858, 170818] }, ferris: { draws: 90, tris: [128777, 184234] },
  homestead: { draws: 83, tris: [139769, 200442] }, fareway: { draws: 89, tris: [131534, 187300] }, promenade: { draws: 83, tris: [131385, 180090] },
};
const draws = (g: GeneratedModel) => geos(g).reduce((a, x) => a + (x?.groups.length ?? 0), 0);

for (const m of MODELS.filter((x) => x.photo)) for (const heroSub of [1, 2]) test(`${m.id} close-up mesh, density ${heroSub}`, () => {
  const v = { lod: 0 as const, vinyl: 'none' as const, whitewall: false, wheelStyle: m.wheelStyle, hero: true, heroSub };
  const plain = generate(m, v), photo = generate(m, { ...v, photo: true });
  assert.ok(draws(photo) <= draws(plain), `draws ${draws(photo)} vs ${draws(plain)}`);
  assert.ok(photo.tris <= plain.tris * 2, `triangles ${photo.tris} vs ${plain.tris}`);
  const was = BEFORE[m.id];
  assert.ok(was, 'record the draws and triangles from before the rework');
  assert.ok(draws(photo) <= was.draws && draws(plain) <= was.draws, `draws ${draws(photo)} / ${draws(plain)}, was ${was.draws}`);
  assert.ok(photo.tris <= was.tris[heroSub - 1] * 2, `triangles ${photo.tris}, was ${was.tris[heroSub - 1]}`);
  assert.equal(photo.doors.length, plain.doors.length);
  assert.equal(!!photo.trunkLid, !!plain.trunkLid, 'the same trunk lid (a wagon has none)');
  assert.ok(photo.hood && photo.steering);
  for (const g of geos(photo)) if (g) for (const k of ['position', 'normal']) assert.ok(Array.prototype.every.call(g.getAttribute(k).array, Number.isFinite), `${k} is finite`);
});
