import test from 'node:test';
import assert from 'node:assert/strict';
import { pickCar, roomAhead } from '../tools/integration/carStep';

test('a parked car faces -z at yaw 0: only what stands ahead in its lane takes its room', () => {
  const c = { x: 0, z: 0, yaw: 0 };
  assert.equal(roomAhead(c, []), 30);
  assert.equal(roomAhead(c, [{ x: 0, z: -12 }]), 7);
  assert.equal(roomAhead(c, [{ x: 0, z: 12 }, { x: 4, z: -12 }]), 30);
  assert.equal(roomAhead({ x: 0, z: 0, yaw: Math.PI / 2 }, [{ x: -12, z: 0 }]), 7);
});
test('the car with the most room ahead, near the player, and never a two-wheeler', () => {
  const car = (id: number, z: number, vclass = 'sedan') => ({ id, x: 0, z, yaw: 0, vclass });
  assert.equal(pickCar({ x: 0, z: 0 }, [car(1, 0), car(2, -7), car(3, -14), car(4, -60, 'motorcycle'), car(5, -300)])?.id, 3);
  assert.equal(pickCar({ x: 0, z: 0 }, []), null);
});
