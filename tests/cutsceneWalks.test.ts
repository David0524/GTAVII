/** Every blocked cutscene passes the lint: marks on the street, walks that face where they go at a walking pace. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { lintAll } from '../tools/ui/cineLint';
import { faceThePath, legs } from '../tools/ui/walks';

test('no laid-out cutscene has a lint error', () => {
  const bad = Object.entries(lintAll()).flatMap(([id, is]) => is.filter((i) => i.level === 'error').map((i) => `${id} ${i.shot} [${i.rule}] ${i.text}`));
  assert.deepEqual(bad, []);
});
test('a walk faces its path, then turns at the mark; standing keys are untouched', () => {
  const k = faceThePath([{ t: 0, x: 0, z: 0, heading: 3 }, { t: 3, x: 0, z: -4, heading: 1.5 }], 6);
  assert.deepEqual(k.map((q) => [q.t, q.heading]), [[0, 0], [3, 0], [3.5, 1.5]].map(([t, h]) => [t, h || k[0].heading])); assert.ok(legs(k).every((l) => l.off < 0.01));
  const still = [{ t: 0, x: 1, z: 1, heading: 1 }, { t: 2, x: 1, z: 1, heading: 2 }]; assert.deepEqual(faceThePath(still, 4), still);
});
