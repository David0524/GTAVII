import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';

// every named building, and a third of the row fronts (the row kit is one grammar): no ray gets inside past a frame, a reveal or a door
const ids = Object.keys(HERO_BUILDINGS).filter((id, i) => !HERO_BUILDINGS[id].lot && (!id.startsWith('row') || i % 3 === 0));
test('no gap in any facade: a ray from the street always meets something solid', () => {
  for (const id of ids) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0], [2.5, 0], [-1, 1.5]]))
    assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});
