import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gaps } from '../tools/exteriors/closed';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { STEPS, ATTIC } from '../src/world/exteriors/herald/mercys';
import { AREA_BUILDINGS } from '../src/world/exteriors/herald';
Object.assign(HERO_BUILDINGS, AREA_BUILDINGS); // also while the area is not switched on in areas.ts

/** a wall that starts in the air: the same builder, sunk so that the test's zero is that wall's foot */
const sunk = (id: string, face: number, from: number, to: number) => {
  const s = HERO_BUILDINGS[id], key = `${id}_test`; HERO_BUILDINGS[key] = { ...s, floors: [{ kind: 'single', h: to - from - 0.2 }], faces: [s.faces[face]], build: (k, oy, lod, t) => s.build!(k, oy - from, lod, t) };
  try { return ([0, 1] as const).flatMap((lod) => gaps(key, lod, [[0, 0], [2.5, 0], [-1, 1.5]])); } finally { delete HERO_BUILDINGS[key]; }
};
test("Mercy's upper steps, attic and corner sign are closed", () => {
  STEPS.forEach(([, , , , from, to], j) => { for (let f = 0; f < 4; f++) for (const g of sunk('mercys_steps', j * 4 + f, from, to)) assert.ok(g.m2 < 0.05, `step ${j} side ${f}: ${g.m2.toFixed(3)} m2 along ${g.dir} near ${g.at.join(' ')}`); });
  for (let f = 0; f < ATTIC.length - 1; f++) for (const g of sunk('mercys_attic', f, 46.4, 51)) assert.ok(g.m2 < 0.05, `attic ${f}: ${g.m2.toFixed(3)} m2 along ${g.dir} near ${g.at.join(' ')}`);
  for (const f of [0, 1]) for (const g of sunk('mercys_sign', f, 7.8, 22)) assert.ok(g.m2 < 0.05, `sign ${f}: ${g.m2.toFixed(3)} m2 along ${g.dir} near ${g.at.join(' ')}`);
});

// (exteriorsClosed looks at every third row front only; the fronts here are each drawn by hand)
test('every row front of the area is closed at both street tiers', () => {
  const ids = Object.keys(AREA_BUILDINGS).filter((id) => /^row/.test(id) && !HERO_BUILDINGS[id].lot); assert.ok(ids.length > 40, `${ids.length} fronts`);
  for (const id of ids) for (const lod of [0, 1] as const) for (const g of gaps(id, lod)) assert.ok(g.m2 < 0.01, `${id} LOD${lod} face ${g.face}: ${g.m2.toFixed(3)} m2 open along ${g.dir} near ${g.at.join(' ')}`);
});

test("the McAlpin's shop names have every letter they need", async () => {
  const [{ GLYPHS_ROMAN }, { GLYPHS_ITALIC }, { TRADE, SCRIPT }] = await Promise.all([import('../src/world/exteriors/glyphsRoman'), import('../src/world/exteriors/glyphsItalic'), import('../src/world/exteriors/herald/square')]);
  for (const [k, w] of Object.entries(TRADE)) for (const ch of (SCRIPT[+k] ?? w).replace(/ /g, '')) assert.ok((SCRIPT[+k] ? GLYPHS_ITALIC : GLYPHS_ROMAN)[ch], `${SCRIPT[+k] ?? w}: no ${ch}`);
});
