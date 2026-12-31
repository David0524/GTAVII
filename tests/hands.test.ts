import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, notPassed, pickSteps, type Result } from '../tools/integration/hands';

test('the run asks for every control unless told otherwise, and always in its own order', () => {
  assert.deepEqual(pickSteps(undefined), [...STEPS]);
  assert.deepEqual(pickSteps('car,walk, jump'), ['walk', 'jump', 'car']);
  assert.throws(() => pickSteps('walk,fly'), /no such step: fly/);
  for (const s of ['walk', 'sprint', 'jump', 'ladder', 'vault', 'car', 'hotwire', 'punch', 'buy', 'sit', 'phone', 'map', 'save']) assert.ok((STEPS as readonly string[]).includes(s), s);
});
test('what was not tried has not passed, nor what left no result; a control the game does not have does not count', () => {
  const r = (step: string, state: Result['state']): Result => ({ step, state, why: 'why' });
  assert.deepEqual(notPassed(['walk', 'sit'], [r('walk', 'pass'), r('sit', 'no such control')]), []);
  assert.deepEqual(notPassed(['walk', 'vault', 'car'], [r('walk', 'fail'), r('vault', 'not tried')]), ['car: no result', 'walk: why', 'vault: NOT TRIED: why']);
});
