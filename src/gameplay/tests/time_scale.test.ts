import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

test('time scale: stackable by reason, the slowest wins, and gameplay runs on the scaled clock (weapon wheel slow-mo)', () => {
  const r = rig(); const g = r.g;
  assert.equal(g.timeScale(), 1);
  const seen: number[] = []; g.on('notice', (e: any) => { if (e.kind === 'timeScale') seen.push(e.scale); });
  g.setTimeScale(0.25, 'weaponWheel');
  g.setTimeScale(0.5, 'photo');
  assert.equal(g.timeScale(), 0.25, 'the slowest reason wins');
  const t0 = g.now; r.step(2); const slow = g.now - t0;
  assert.ok(Math.abs(slow - 0.5) < 0.05, `2 s of real time is ${slow.toFixed(2)} s of game time at 0.25`);
  g.clearTimeScale('weaponWheel');
  assert.equal(g.timeScale(), 0.5, 'the other reason still holds');
  g.clearTimeScale('photo'); assert.equal(g.timeScale(), 1);
  const t1 = g.now; r.step(1); assert.ok(Math.abs(g.now - t1 - 1) < 0.05, 'back to real time');
  assert.deepEqual(seen, [0.25, 0.5, 1], 'one notice per change of the effective rate');
  g.setTimeScale(-3, 'bad'); assert.equal(g.timeScale(), 0, 'clamped to 0..1'); g.clearTimeScale('bad');
});
