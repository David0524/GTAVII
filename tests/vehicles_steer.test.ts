import test from 'node:test';
import assert from 'node:assert/strict';
import { steerOf, steerCode, MAX_STEER, type Roll } from '../src/vehicles/steer';

/** Drive a circle of radius R (left turn for +1) at speed v, or in reverse, and return the wheel angle. */
function circle(R: number, dir: 1 | -1, v = 6, back = false) {
  const r: Roll = { x: 0, z: 0, yaw: 0, to: 0, at: 0 }; let x = 0, z = 0, yaw = 0, a = 0; const dt = 1 / 60;
  for (let i = 0; i < 240; i++) { const s = (back ? -1 : 1) * v * dt; yaw += (dir * s) / R; x -= Math.sin(yaw) * s; z -= Math.cos(yaw) * s; a = steerOf(r, { x, z, yaw }, 3, dt); }
  return a;
}
test('traffic front wheels follow the path', () => {
  assert.ok(Math.abs(circle(12, 1) - Math.atan(3 / 12)) < 0.01, 'left');
  assert.ok(Math.abs(circle(12, -1) + Math.atan(3 / 12)) < 0.01, 'right');
  assert.ok(Math.abs(circle(12, 1, 2, true) - Math.atan(3 / 12)) < 0.01, 'the same wheels, backing round the same circle');
  assert.ok(Math.abs(circle(2, 1)) <= MAX_STEER + 1e-9, 'limited');
});
test('a standing car keeps its wheels; a jump straightens them', () => {
  const r: Roll = { x: 0, z: 0, yaw: 0, to: 0.3, at: 0.3 };
  for (let i = 0; i < 60; i++) steerOf(r, { x: 0, z: 0, yaw: 0 }, 3, 1 / 60);
  assert.equal(r.at, 0.3);
  steerOf(r, { x: 50, z: 0, yaw: 1 }, 3, 1 / 60);
  assert.equal(r.at, 0);
});
test('the kingpin code survives a 32-bit float', () => {
  for (const [x, z] of [[0.76, -1.5], [-1.05, -5.93], [0.9, 7.99]]) {
    const c = Math.fround(steerCode(x, z)), k = Math.floor(c / 10000);
    assert.ok(Math.abs((c - k * 10000) / 1000 - Math.abs(x)) < 0.002 && Math.abs(k / 100 - 8 - z) < 0.006);
  }
});
