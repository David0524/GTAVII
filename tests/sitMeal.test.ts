import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { MEAL, SitMeal, cookLine, mealShot, mealShotOut, plateAt, stoolBy, type MealEvent } from '../src/engine/sitMeal';
const seat = { x: 10, y: 0.2, z: 5, yaw: Math.PI / 2, seat: 0.72 };
const run = (dt: number, secs: number, moving: (t: number) => boolean, paid = () => true) => { const m = new SitMeal(), ev: [number, MealEvent][] = []; m.sit(seat, 'No rush.'); for (let t = 0; t < secs && m.at; t += dt) for (const e of m.update(dt, moving(t), paid)) ev.push([m.t, e]); return { m, ev }; };
for (const fps of [60, 20, 1]) test(`a whole meal at ${fps} fps: plate, one line, half, empty, all of its health once, and he sits on`, () => {
  const { m, ev } = run(1 / fps, 400, () => false), n = (k: string) => ev.filter(([, e]) => e.kind === k).length;
  assert.equal(n('plate'), 1); assert.equal(n('line'), 1); assert.equal(n('stage'), 2); assert.equal(n('left'), 0); assert.ok(m.at, 'staying has no limit');
  assert.ok(Math.abs(ev.reduce((s, [, e]) => s + (e.kind === 'bite' ? e.share : 0), 0) - 1) < 1e-9);
});
test('any movement leaves, but not the stick he walked up with', () => {
  assert.ok(run(0.05, 3, () => true).m.at, 'the stick held from before keeps him seated'); const { m, ev } = run(0.05, 60, (t) => t < 1 || t > 30); assert.equal(m.at, null); assert.equal(ev.at(-1)![1].kind, 'left');
  const ate = ev.reduce((s, [, e]) => s + (e.kind === 'bite' ? e.share : 0), 0); assert.ok(ate > 0.05 && ate < 0.4, `ate ${ate}`);
});
test('without money there is no plate, and he may still sit', () => { const { m, ev } = run(0.1, 200, () => false, () => false); assert.ok(m.at); assert.deepEqual(ev.map(([, e]) => e.kind), ['line']); });
test('the nearest free stool, on his floor, high enough to be one', () => {
  const s = (x: number, o = {}) => ({ x, y: 0, z: 0, yaw: 0, pose: 'sit', seat: 0.72, ...o }), p = { x: 0, y: 0, z: 0 };
  assert.equal(stoolBy([s(0.6), s(-0.3)], p, () => false)!.x, -0.3); assert.equal(stoolBy([s(0.6), s(-0.3)], p, (q) => q.x < 0)!.x, 0.6);
  assert.equal(stoolBy([s(0.2, { seat: 0.45 }), s(0.2, { pose: 'stand' }), s(0.2, { y: 3 }), s(1.4)], p, () => false), null);
});
test('the picture is behind his shoulder, looks the way he looks, over the plate, and comes nearer when a wall is there', () => {
  const a = mealShot(seat, () => 9), b = mealShot(seat, () => 0.4), pl = plateAt(seat); assert.ok(pl.x > seat.x && Math.abs(pl.z - seat.z) < 1e-6); assert.ok(a.eye.x < seat.x && a.at.x > pl.x && a.at.y < a.eye.y);
  assert.ok(Math.hypot(b.eye.x - seat.x, b.eye.z - seat.z) < Math.hypot(a.eye.x - seat.x, a.eye.z - seat.z)); assert.ok(a.eye.y - seat.y > 1.4 && a.eye.y - seat.y < 1.75);
});
test('the cook says one thing or nothing; rain only before rain', () => {
  const L = (JSON.parse(readFileSync('content/food.json', 'utf8')) as { sit: { lines: string[] } }).sit.lines, all = (o: { clouds: boolean; rain: boolean }) => Array.from({ length: 200 }, (_, i) => cookLine(L, { ...o, roll: i / 200 }));
  assert.ok(all({ clouds: false, rain: false }).every((l) => !l || !/rain/i.test(l))); assert.ok(all({ clouds: true, rain: true }).every((l) => !l || !/rain/i.test(l))); assert.ok(all({ clouds: true, rain: false }).some((l) => /rain/i.test(l ?? '')));
  const quiet = all({ clouds: false, rain: false }).filter((l) => !l).length; assert.ok(quiet > 80, `silent ${quiet} of 200`);
});
test('at the open counter on the avenue the lens stands on the kitchen side, over the plate, and looks out at him and the street', () => { const a = mealShotOut(seat, () => 9), pl = plateAt(seat); assert.ok(a.eye.x > pl.x + 0.5, 'beyond the plate'); assert.ok(a.at.x < seat.x - 1.5, 'out over his shoulder'); assert.ok(a.eye.y > a.at.y); });
test('a slice of pie in the middle of a mission is gone in half a minute, and then he is done', () => {
  const m = new SitMeal(); m.sit(seat, null, 4); let t = 0; for (; t < 200 && !m.done; t += 0.05) m.update(0.05, false, () => true); assert.ok(t > 30 && t < 45, `${t.toFixed(0)} s`); assert.ok(m.at, 'and sits on');
});
