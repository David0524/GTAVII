import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat'; import { buildChunk } from '../src/world/meshBuilder'; import { applyHeroCuts } from '../src/world/heroCut'; import { heroCuts } from '../src/world/ExteriorHeroes';
import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings'; import { buildHeroBuilding } from '../src/world/exteriors/facade'; import { setTerrainData, heightAt } from '../src/shared/terrain';

// a landmark that stands at any distance (BuildingSpec.distant): its plain far shell is cut, its neighbors' stay, and its light version is there and light
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer); const S = 200;
const far = heroCuts().filter((c) => c.distant);
test('only landmarks lose their far shell', () => { for (const c of heroCuts()) assert.equal(!!c.distant, HERO_GROUPS[c.id].some((p) => !!HERO_BUILDINGS[p].distant), c.id); });
for (const c of far) test(`${c.id}: far shell cut, light version instead`, () => {
  const [x0, x1, z0, z1] = c.rects[0], i = Math.floor((x0 + x1) / 2 / S), j = Math.floor((z0 + z1) / 2 / S), ox = (i + 0.5) * S, oz = (j + 0.5) * S, data = readChunk(fs.readFileSync(`public/data/chunks/${i}_${j}.bin`).buffer as ArrayBuffer);
  const mesh = () => buildChunk(data, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz }), a = mesh(), b = mesh(), none = mesh();
  const inside = (m: typeof a) => { const P = m.buildingsLod1.position, I = m.buildingsLod1.index; let n = 0; for (let t = 0; t < I.length; t += 3) if ([0, 1, 2].every((k) => c.rects.some((r) => { const x = P[I[t + k] * 3] + ox, z = P[I[t + k] * 3 + 2] + oz; return x > r[0] && x < r[1] && z > r[2] && z < r[3]; }))) n++; return n; };
  applyHeroCuts(a, [c], ox, oz); applyHeroCuts(b, [{ ...c, distant: false }], ox, oz);
  assert.ok(inside(none) > 20, 'the shell is there to begin with'); assert.equal(inside(a), 0); assert.equal(b.buildingsLod1.index.length, none.buildingsLod1.index.length, 'without the field nothing changes');
  assert.equal(none.buildingsLod1.index.length / 3 - a.buildingsLod1.index.length / 3 - inside(none), 0, 'nothing of a neighbor went with it');
  const n = HERO_GROUPS[c.id].reduce((q, p) => q + Object.values(buildHeroBuilding(HERO_BUILDINGS[p], 0, { lod: 2, part: 'distant' }).kit.finish()).reduce((m, v) => m + v!.index.length / 3, 0), 0);
  assert.ok(n > 100 && n < 6000, `${n} triangles`);
});

test("the Empire State's floodlights: dark through the night of July 2, 1974, lit from dusk on the 3rd", async () => {
  const { floodlitOn } = await import('../src/world/ExteriorHeroes');
  for (const [d, m, on] of [['1974-06-21', 1300, false], ['1974-07-02', 1430, false], ['1974-07-03', 120, false], ['1974-07-03', 1235, true], ['1974-07-04', 60, true], ['1974-10-01', 1200, true]] as const) assert.equal(floodlitOn(d, m), on, `${d} ${m}`);
});
