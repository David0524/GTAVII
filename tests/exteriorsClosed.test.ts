import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cornerGaps, gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';

// every named building, and a third of the row fronts (the row kit is one grammar): no ray gets inside past a frame, a reveal or a door
// (three fronts stand deeper than this test looks, or open onto interiors' own doors: northClosed.test.ts holds them to their real depth)
const DEEP = new Set(['public_library', 'grace', 'grand_central']);
const ids = Object.keys(HERO_BUILDINGS).filter((id, i) => !DEEP.has(id) && !HERO_BUILDINGS[id].lot && (!id.startsWith('row') || i % 3 === 0));
test('no gap in any facade: a ray from the street always meets something solid', () => {
  for (const id of ids) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0], [2.5, 0], [-1, 1.5]]))
    assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});

test('nor round a corner: rays fanned along the curve of the Flatiron\'s prow, up and down, all meet something solid', () => {
  for (const id of ['flatiron', 'flatiron_ph']) for (const lod of [0, 1] as const) { const c = cornerGaps(id, lod, 0.13); assert.ok(c.rays > 1000, `${id}: ${c.rays} rays`); assert.equal(c.through, 0, `${id} LOD${lod}: ${c.through} of ${c.rays} through, e.g. ${c.at.slice(0, 3).join(' | ')}`); }
});
