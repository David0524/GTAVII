import test from 'node:test'; import assert from 'node:assert/strict';
import { FAR, NEAR, SPREAD, freeLive, freeSlot, mapCode, mapPoint, nextMap, stepLive, stepMaps } from '../src/render/own/lampPick';

test('maps go to the nearest wanted lamps and are drawn in that order', () => {
  const s = [freeSlot(), freeSlot()]; stepMaps(s, [7, 3, 9], 0.016);
  assert.deepEqual(s.map((q) => q.id), [7, 3]); assert.equal(nextMap(s, [3, 7, 9], 1, 20), 1); s[1].drawn = true; assert.equal(nextMap(s, [3, 7, 9], 1, 20), 0);
});
test('a lamp shows no shadow before its map is drawn, then fades in', () => {
  const s = [freeSlot()]; stepMaps(s, [5], 0.1); stepMaps(s, [5], 10); assert.equal(s[0].fade, 0); s[0].drawn = true; stepMaps(s, [5], 0.1); assert.ok(s[0].fade > 0 && s[0].fade < 0.2);
});
test('a map changes hands only when its lamp has faded out', () => {
  const s = [freeSlot()]; stepMaps(s, [1], 0.1); s[0].drawn = true; s[0].fade = 1; let last = 1;
  for (let k = 0; k < 200 && s[0].id === 1; k++) { stepMaps(s, [2], 0.016); if (s[0].id === 1) { assert.ok(last - s[0].fade < 0.03); last = s[0].fade; } }
  assert.equal(s[0].id, 2); assert.ok(last < 0.03); assert.equal(s[0].drawn, false);
});
test('finished maps are looked over again, oldest first, one every so many frames', () => {
  const s = [freeSlot(), freeSlot()]; stepMaps(s, [1, 2], 0.1); s.forEach((q) => { q.drawn = true; }); s[0].age = 5; s[1].age = 9;
  assert.equal(nextMap(s, [1, 2], 19, 20), -1); assert.equal(nextMap(s, [1, 2], 20, 20), 1);
});
test('the code holds map and fade apart', () => {
  assert.equal(mapCode(-1, 1), 0); assert.equal(mapCode(4, 0), 0);
  for (const f of [0.01, 0.5, 1]) for (const k of [0, 27]) { const c = Math.fround(mapCode(k, f)); assert.equal(Math.floor(c) - 1, k); assert.ok(Math.abs((c % 1) / 0.99 - f) < 1e-3); }
});
test('map points: depth grows with the drop, straight below is the middle, x and z are not mirrored', () => {
  const a = mapPoint(0, 2, 0), b = mapPoint(0, 8.3, 0); assert.equal(a.u, 0.5); assert.ok(b.depth > a.depth && a.depth > 0 && b.depth < 1); assert.ok(Math.abs(mapPoint(0, NEAR * 1.02, 0).depth) < 0.03); assert.ok(mapPoint(0, FAR, 0).depth > 0.9999);
  assert.ok(mapPoint(3, 8, 0).u > 0.5 && mapPoint(0, 8, 3).v > 0.5);
});
test('a point above the rim is judged by the walls before it: nothing behind a house gets light', () => {
  // a wall 6 m out hides a point 10 m out at head height, and does not hide a point at 5 m
  const rim = 6 / SPREAD, wall = mapPoint(6, rim, 0).depth;
  assert.ok(mapPoint(10, 0.1, 0).depth > wall); assert.ok(mapPoint(5, 0.1, 0).depth < wall); const p = mapPoint(10, -4, 0); assert.ok(p.u < 1 && p.u > 0.98);
});
test('live maps follow the nearest lamps, fade in once drawn, fade out before they are handed on, and take turns', () => {
  const live = [freeLive(), freeLive()]; assert.deepEqual(stepLive(live, [4, 9], 2, 0.016), [0, 1]); assert.equal(live[0].fade, 0);
  for (let k = 0; k < 60; k++) stepLive(live, [9, 4], 1, 0.016); assert.deepEqual(live.map((m) => [m.of, m.fade]), [[4, 1], [9, 1]]);
  let last = 1; for (let k = 0; k < 200 && live[0].of === 4; k++) { stepLive(live, [9, 7], 1, 0.016); if (live[0].of === 4) { assert.ok(last - live[0].fade < 0.05); last = live[0].fade; } } assert.ok(last < 0.05); assert.equal(live[0].of, 7); assert.ok(live[0].fade < 0.05);
  const seen = new Set<number>(); for (let k = 0; k < 2; k++) for (const m of stepLive(live, [9, 7], 1, 0.016)) seen.add(m); assert.equal(seen.size, 2);
});
test('one number holds map, live map and both fades', () => {
  for (const map of [0, 27]) for (const live of [0, 5]) for (const f of [0.2, 1]) for (const g of [0.02, 0.5, 1]) { const c = Math.fround(mapCode(map, f, live, g)), w = Math.floor(c); assert.equal((w & 63) - 1, map); assert.equal(((w >> 6) & 7) - 1, live); assert.ok(Math.abs((w >> 9) / 63 - g) < 0.01); assert.ok(Math.abs((c % 1) / 0.99 - f) < 0.004); }
  assert.equal(Math.floor(mapCode(3, 1, 2, 0)), 4);
});
test('when houses arrive, finished maps are drawn again at once, nearest first, and keep their shadow until then', () => {
  const s = [freeSlot(), freeSlot()]; stepMaps(s, [1, 2], 0.1); s.forEach((q) => { q.drawn = true; q.fade = 1; q.stale = true; });
  assert.equal(nextMap(s, [2, 1], 7, 20), 1); s[1].stale = false; assert.equal(nextMap(s, [2, 1], 7, 20), 0); stepMaps(s, [1, 2], 0.016); assert.equal(s[0].fade, 1);
});
