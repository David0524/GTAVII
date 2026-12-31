import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cornerGaps, gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';

// every named building, and a third of the row fronts (the row kit is one grammar): no ray gets inside past a frame, a reveal or a door
// (277 to 281 Fifth turns its corner in a curve and cuts it off below, which rays square to a flat front take for a hole: tests/fifth277Closed.test.ts)
const ids = Object.keys(HERO_BUILDINGS).filter((id, i) => !HERO_BUILDINGS[id].lot && id !== 'fifth277' && id !== 'fifth385' /* (its street door is interiors' and stands open here: next test) */ && (!id.startsWith('row') || i % 3 === 0));
test('no gap in any facade: a ray from the street always meets something solid', () => {
  for (const id of ids) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0], [2.5, 0], [-1, 1.5]]))
    assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});

// 385 Fifth: with interiors' two leaves in their place (1.6 by 2.6 m on the wall line) it is as closed as the others
const door = (A: any) => { const m = A.roofkit, n = m.position.length / 3, z = -1062.5 + 12.575, q = (dz: number, y: number) => [-6.06, y, z + dz]; m.position = new Float32Array([...m.position, ...q(-0.8, 0), ...q(0.8, 0), ...q(0.8, 2.6), ...q(-0.8, 2.6)]); m.index = new Uint32Array([...m.index, n, n + 1, n + 2, n, n + 2, n + 3]); };
test('385 Fifth is closed but for its live door', { skip: !HERO_BUILDINGS.fifth385 }, () => {
  for (const lod of [0, 1] as const) for (const g of gaps('fifth385', lod, [[0, 0], [2.5, 0], [-1, 1.5]], door)) assert.ok(g.m2 < 0.01, `LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});

test('nor round a corner: rays fanned along the curve of the Flatiron\'s prow, up and down, all meet something solid', () => {
  for (const id of ['flatiron', 'flatiron_ph']) for (const lod of [0, 1] as const) { const c = cornerGaps(id, lod, 0.13); assert.ok(c.rays > 1000, `${id}: ${c.rays} rays`); assert.equal(c.through, 0, `${id} LOD${lod}: ${c.through} of ${c.rays} through, e.g. ${c.at.slice(0, 3).join(' | ')}`); }
});

test('the checker sees a real opening: every pane 3 cm narrower, or no panes at all, is reported', () => {
  const id = 'wu186', none = gaps(id, 0, [[0, 0]], (A) => { delete A.glass; }), slim = gaps(id, 0, [[0, 0]], (A) => { // each pane is a quad of 4 vertices: pull its right side in
    const f = HERO_BUILDINGS[id].faces[0], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L];
    for (const k of ['glass', 'sash']) { const P = A[k].position; for (let q = 0; q + 11 < P.length; q += 12) { const s = [0, 1, 2, 3].map((v) => P[q + v * 3] * t[0] + P[q + v * 3 + 2] * t[1]), hi = Math.max(...s); if (hi - Math.min(...s) < 0.1) continue; s.forEach((v, n) => { if (hi - v < 1e-3) { P[q + n * 3] -= t[0] * 0.03; P[q + n * 3 + 2] -= t[1] * 0.03; } }); } } });
  assert.ok((none[0]?.m2 ?? 0) > 1, `panes out: ${none[0]?.m2 ?? 0} m2`); assert.ok((slim[0]?.m2 ?? 0) > 0.05, `panes 3 cm short: ${slim[0]?.m2 ?? 0} m2`);
});
