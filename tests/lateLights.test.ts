import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { buildHeroBuilding, roomCloses } from '../src/world/exteriors/facade';

test('200 Fifth: only the named offices burn after dusk, each with its code on the glass', () => {
  for (const lod of [0, 1, 2] as const) {
    const col = buildHeroBuilding(HERO_BUILDINGS.f200, 0, { night: true, lod, seed: 7, clearGlass: true }).kit.finish().glass!.color, codes = new Set<number>(); let plain = 0;
    for (let i = 0; i < col.length; i += 3) { const c = Math.floor(col[i] / 8); if (c) codes.add(c); else if (col[i] >= 0.5) plain++; }
    assert.equal(plain, 0, `tier ${lod}: a window lit that nobody named`); assert.deepEqual([...codes].sort(), [1, 2, 3, 4], `tier ${lod}`);
  }
});
test('an upright sign over a shop is wired: red 2 and up, never over 3', () => {
  const col = buildHeroBuilding(HERO_BUILDINGS.f200, 0, { night: true, lod: 1, seed: 7, clearGlass: true }).kit.finish().signs!.color; let wired = 0;
  for (let i = 0; i < col.length; i += 3) if (col[i] > 1.5) { wired++; assert.ok(col[i] >= 2 && col[i] < 3); }
  assert.ok(wired >= 16);
});
test('a sign over a live room goes out when the room closes', () => { assert.equal(roomCloses(6), 1200); assert.equal(roomCloses(1), 28 * 60); assert.equal(roomCloses(99), 3000); });
test("OPEN burns no longer than its shop: red carries the closing time", () => {
  const col = buildHeroBuilding(HERO_BUILDINGS.f200, 0, { night: true, lod: 1, seed: 7, clearGlass: true }).kit.finish().neon?.color; if (!col) return;
  for (let i = 0; i < col.length; i += 3) { const tens = Math.floor(col[i] / 2); assert.ok(tens >= 115 && tens <= 300, `${tens}`); assert.ok(col[i] - 2 * tens <= 1.001); }
});
test('Low draws the fire escapes the player is offered', () => {
  const spec = HERO_BUILDINGS.wu186, n = (lod: 0 | 1 | 2) => (buildHeroBuilding(spec, 0, { night: true, lod, seed: 7 }).kit.finish().iron?.index.length ?? 0) / 3;
  assert.ok(n(2) > 60 && n(2) < 400, `${n(2)}`);
});
