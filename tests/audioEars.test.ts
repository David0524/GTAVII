import test from 'node:test'; import assert from 'node:assert/strict'; import { earsAt } from '../src/engine/audioHooks';
test('the ears go with the person one plays, not with a camera that is elsewhere', () => {
  assert.deepEqual(earsAt({ x: 0, z: 0 }, { x: 0, z: 5 }), [0, 4]); assert.deepEqual(earsAt({ x: 0, z: 0 }, null), [0, 0]); assert.deepEqual(earsAt({ x: 0, z: 0 }, { x: 0, z: 40 }), [0, 0]);
  let last = 0; for (let d = 0; d < 14; d += 0.1) { const z = earsAt({ x: 0, z: 0 }, { x: 0, z: d })[1]; assert.ok(Math.abs(z - last) < 0.5); last = z; } // no jump as the camera leaves
});
