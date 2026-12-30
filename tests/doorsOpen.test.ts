import test from 'node:test'; import assert from 'node:assert/strict';
import { blockedDoors } from '../tools/interiors/doorsOpen';

test('no wall of the city stands in the way behind an unlocked street door', () => {
  const r = blockedDoors(); assert.ok(r.doors > 5000, `${r.doors} doors`);
  assert.deepEqual(r.blocked.map((b) => `${b.id} (${b.kind}): a wall ${b.at} m in`), []);
});
