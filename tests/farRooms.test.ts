import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { decodeIndex } from '../src/interiors/indexFormat';
import gone from '../src/interiors/goneBays.json';
import { farQuads } from '../src/interiors/runtime/farRooms';
import { goneBays, sliceBays, SLICE, sliceUnit } from '../src/interiors/slice';

const units = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings.flatMap((b) => b.units);
test('every room behind a modelled front has a panel that stands in until it is live, facing the street', () => {
  const q = farQuads(units), ids = new Set(q.map((x) => x.id)), want = units.filter((u) => sliceUnit(u));
  assert.ok(want.length > 1000); assert.deepEqual(want.filter((u) => !ids.has(u.id)).map((u) => u.id), []);
  const by = new Map(units.map((u) => [u.id, u]));
  for (const p of q) { const u = by.get(p.id)!, cx = u.ox + u.ux * u.w / 2 + u.nx * u.d / 2, cz = u.oz + u.uz * u.w / 2 + u.nz * u.d / 2;
    assert.ok((p.a[0] - cx) * p.n[0] + (p.a[1] - cz) * p.n[1] > 0, `${p.id} faces the street`);
    assert.ok((p.b[0] - p.a[0]) * p.n[1] - (p.b[1] - p.a[1]) * p.n[0] > 0, `${p.id} runs left to right`); }
  assert.ok(ids.has('interior.mcalpin_lobby'));
});
test('a front has clear glass only where the index has a room (npx tsx tools/interiors/goneBays.ts)', () => {
  assert.deepEqual(goneBays(units), gone);
  const set = new Set(gone as string[]);
  for (const [hero, h] of Object.entries(SLICE)) for (const f of Object.keys(h.faces)) for (const b of sliceBays(hero, +f)) assert.ok(!b.unit || !set.has(`${hero}/${b.unit}`), `${hero} ${b.unit}`);
});
