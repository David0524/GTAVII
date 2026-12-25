import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_FRAMES, HOLD_MS, heldLongEnough, MAX_MS, MAY_GO_MS, Rehearsal, STOP_FRAMES } from '../src/cinematics/rehearse';

/** draws picture after picture; `missing(at, n)`: what the n-th picture at that stop lacks */
const run = (missing: (at: number, n: number) => string[], ms = 16, seconds = 9) => {
  let f = 100, t = 0, at = 0, n = 0; const seen: number[] = [], r = new Rehearsal(seconds, { frames: () => f, now: () => t, missing: () => missing(at, n) });
  for (;;) { const s = r.next(); if (s === null) return { r, seen, pictures: f - 100, ms: t }; if (s !== at || !seen.length) { at = s; n = 0; seen.push(s); } f++; n++; t += ms; }
};
test('goes through the seconds and back to the first picture, two pictures a stop when all is there', () => {
  const { r, seen, pictures } = run(() => []); assert.deepEqual(seen, [0, 1.5, 3, 4.5, 6, 7.5, 8.95, 0]); assert.equal(pictures, 16); assert.deepEqual(r.left, []);
});
test('waits where something is missing, and only there', () => {
  const { r, pictures } = run((at, n) => (at === 3 && n < 40 ? ['lm.flatiron'] : [])); assert.equal(pictures, 14 + 40); assert.deepEqual(r.left, []);
});
test('something that never comes holds one stop for its pictures at most, and is named', () => {
  const { r, pictures } = run((at) => (at === 1.5 ? ['w23s'] : [])); assert.equal(pictures, 14 + STOP_FRAMES); assert.deepEqual(r.left, [{ at: 1.5, missing: ['w23s'] }]);
  const all = run(() => ['all']); assert.equal(all.pictures, ALL_FRAMES);
});
test('a machine that draws a picture in 15 s is let go after the seconds, not after minutes', () => {
  const { ms, r } = run(() => ['fronts'], 15_000); assert.ok(ms >= MAX_MS && ms <= MAX_MS + 15_000); assert.equal(r.left.length, 1);
});
test('asked several times a picture it counts the picture once', () => {
  let f = 0; const r = new Rehearsal(9, { frames: () => f, now: () => 0, missing: () => [] }); for (let k = 0; k < 20; k++) assert.equal(r.next(), 0); f = 2; assert.equal(r.next(), 1.5); assert.equal(r.next(), 1.5);
});
test('after ten seconds a key press goes on with what is ready, not before', () => {
  let f = 0, t = 0; const r = new Rehearsal(9, { frames: () => f, now: () => t, missing: () => ['fifth'] }); f = 5; r.next(); t = MAY_GO_MS - 1; assert.equal(r.mayGo, false); assert.equal(r.go(), false); assert.equal(r.next(), 0);
  t = MAY_GO_MS; assert.equal(r.mayGo, true); assert.equal(r.go(), true); assert.equal(r.next(), null); assert.deepEqual(r.left, [{ at: 0, missing: ['fifth'] }]); assert.equal(r.mayGo, false);
});
test('one of its people never gets ready: any scene but the opening begins after 8 s all the same, and says who was missing; a machine that draws one picture a second gets its sixty first', () => {
  const go = (ms: number) => { let f = 0, t = 0; const r = new Rehearsal(1.1, { frames: () => f, now: () => t, missing: () => ['char.walter_hollis not loaded'] }, 90_000, false); while (r.next() !== null) { f++; t += ms; } return { t, r }; };
  for (const ms of [16, 33, 100]) { const q = go(ms); assert.ok(q.t <= HOLD_MS + 2 * ms, `${q.t} ms at ${ms}`); assert.match(q.r.left[0].missing[0], /walter_hollis/); } const slow = go(1000).t; assert.ok(slow >= 55_000 && slow <= 90_000, `${slow}`);
  assert.equal(heldLongEnough(7000, 500, 90_000), false); assert.equal(heldLongEnough(8000, 500, 90_000), true); assert.equal(heldLongEnough(8000, 8, 90_000), false);
});
