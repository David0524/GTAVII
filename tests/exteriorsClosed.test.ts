import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cornerGaps, gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';

// every named building, and a third of the row fronts (the row kit is one grammar): no ray gets inside past a frame, a reveal or a door
// (three fronts stand deeper than this test looks, or open onto interiors' own doors: northClosed.test.ts holds them to their real depth)
const DEEP = new Set(['corner200', 'public_library', 'grace', 'grand_central', 'bus_terminal', 'eighth_south', 'eighth_north', 'loft72', 'blue_tower' /* steps back 25 m */, 'dicey_slab' /* their shops are a part of their own, loft72_street and loft2980_street */]);
const ids = Object.keys(HERO_BUILDINGS).filter((id, i) => !DEEP.has(id) && !HERO_BUILDINGS[id].lot && (!id.startsWith('row') || i % 3 === 0));
test('no gap in any facade: a ray from the street always meets something solid', () => {
  for (const id of ids) for (const lod of [0, 1] as const) for (const g of gaps(id, lod, [[0, 0], [2.5, 0], [-1, 1.5]]))
    assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});

test('nor round a corner: rays fanned along the curve of the Flatiron\'s prow, up and down, all meet something solid', () => {
  for (const id of ['flatiron']) for (const lod of [0, 1] as const) { const c = cornerGaps(id, lod, 0.13); assert.ok(c.rays > 1000, `${id}: ${c.rays} rays`); assert.equal(c.through, 0, `${id} LOD${lod}: ${c.through} of ${c.rays} through, e.g. ${c.at.slice(0, 3).join(' | ')}`); }
});

test('the checker sees a real opening: every pane 3 cm narrower, or no panes at all, is reported', () => {
  const id = 'wu186', none = gaps(id, 0, [[0, 0]], (A) => { delete A.glass; }), slim = gaps(id, 0, [[0, 0]], (A) => { // each pane is a quad of 4 vertices: pull its right side in
    const f = HERO_BUILDINGS[id].faces[0], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L];
    for (const k of ['glass', 'sash']) { const P = A[k].position; for (let q = 0; q + 11 < P.length; q += 12) { const s = [0, 1, 2, 3].map((v) => P[q + v * 3] * t[0] + P[q + v * 3 + 2] * t[1]), hi = Math.max(...s); if (hi - Math.min(...s) < 0.1) continue; s.forEach((v, n) => { if (hi - v < 1e-3) { P[q + n * 3] -= t[0] * 0.03; P[q + n * 3 + 2] -= t[1] * 0.03; } }); } } });
  assert.ok((none[0]?.m2 ?? 0) > 1, `panes out: ${none[0]?.m2 ?? 0} m2`); assert.ok((slim[0]?.m2 ?? 0) > 0.05, `panes 3 cm short: ${slim[0]?.m2 ?? 0} m2`);
});

test('the street fronts for towers are closed too: columns, arcade, granite, glass lobby; and a deep cornice with balconies under it', () => {
  const kinds = ['columns', 'arcade', 'granite', 'glass'] as const;
  kinds.forEach((kind, i) => { HERO_BUILDINGS[`test_${kind}`] = { id: `test_${kind}`, name: kind, address: '', gameId: 90 + i, bbox: [-13, 13, -10, 0], floors: [{ kind: 'shop', h: 8 }, { kind: 'single', h: 3.5, balcony: true }], cornice: { h: 2, proj: 1.2, deep: { rail: i ? 0 : 1.2 } }, roofH: 13.5, reveal: 0.2, faces: [{ a: [-13, 0], b: [13, 0], kind: 'street', bay: 4, foot: { kind } }] }; });
  try { for (const kind of kinds) for (const lod of [0, 1, 2] as const) for (const g of gaps(`test_${kind}`, lod, [[0, 0], [2.5, 0], [-1, 1.5]])) assert.ok(g.m2 < 0.01, `${kind} LOD${lod}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`); }
  finally { for (const kind of kinds) delete HERO_BUILDINGS[`test_${kind}`]; }
});
