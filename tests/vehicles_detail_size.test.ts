import test from 'node:test';
import assert from 'node:assert/strict';
import { widthPx } from '../src/vehicles/traffic';

const sedan = { minZ: -2.75, maxZ: 2.75, halfW: 1 }, eye = { x: 0, z: 0 };
test('a car counts by the width it takes on the screen, not by distance alone', () => {
  const side = (d: number) => widthPx({ x: d, z: 0, yaw: 0 }, sedan, eye), front = (d: number) => widthPx({ x: 0, z: -d, yaw: 0 }, sedan, eye);
  assert.ok(side(14) > 300 && side(17) < 300, `side ${side(14)} ${side(17)}`);
  assert.ok(front(7) > 300 && front(9) < 300, `front ${front(7)} ${front(9)}`);
  assert.equal(widthPx({ x: 1, z: 1, yaw: 0 }, sedan, eye), Infinity);
});
