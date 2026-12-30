/** Retry into a room that is not built yet. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waitForFloor } from '../src/engine/floorWait';

const run = (dt: number, builtAfter: number) => { const w = { y: -7.7, t: 0 }; for (let i = 1; i < 10_000; i++) { const r = waitForFloor(w, dt, i * dt >= builtAfter); if (r !== 'wait') return { r, s: i * dt }; } return null; };
test('a slow machine, two pictures a second, builds the concourse in 45 s: he waits for it (M27, Retry at the lockers)', () => { assert.equal(run(0.5, 45)!.r, 'there'); });
test('at 60 pictures a second he waits 20 s and no longer', () => { const q = run(1 / 60, 1e9)!; assert.equal(q.r, 'never'); assert.ok(Math.abs(q.s - 20) < 0.2); });
test('the floor is there: at once', () => { assert.equal(run(0.1, 0)!.s, 0.1); });
