/** Retry into a room that is not built yet. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { landWaitS, RoomSight, waitForFloor, waitStep } from '../src/engine/floorWait';

const run = (dt: number, builtAfter: number) => { const w = { y: -7.7, t: 0 }; for (let i = 1; i < 10_000; i++) { const r = waitForFloor(w, dt, i * dt >= builtAfter); if (r !== 'wait') return { r, s: i * dt }; } return null; };
test('a slow machine, two pictures a second, builds the concourse in 45 s: he waits for it (M27, Retry at the lockers)', () => { assert.equal(run(0.5, 45)!.r, 'there'); });
test('at 60 pictures a second he waits 20 s and no longer', () => { const q = run(1 / 60, 1e9)!; assert.equal(q.r, 'never'); assert.ok(Math.abs(q.s - 20) < 0.2); });
test('the floor is there: at once', () => { assert.equal(run(0.1, 0)!.s, 0.1); });
test('a save under Penn Station is held as long as Retry is, one at the street\'s height 4 s (M32, Continue)', () => { assert.equal(landWaitS(-7.7, -2.1), 20); assert.equal(landWaitS(0.9, 0.2), 4); assert.equal(waitStep(0.5), 0.1); });
test('the room is solid before it is drawn: he is let go after two pictures with nothing left to link, at most 8 s (M32, the gray concourse)', () => {
  const s = new RoomSight(); assert.equal(s.drawn(0.1, 10, 0), false); assert.equal(s.drawn(0.1, 11, 0), false); assert.equal(s.drawn(0.1, 12, 5), false); assert.equal(s.drawn(0.1, 13, 0), true);
  s.reset(); let t = 0; while (!s.drawn(0.1, 5, 3)) t += 0.1; assert.ok(Math.abs(t - 8) < 0.3);
});
