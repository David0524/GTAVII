import test from 'node:test';
import assert from 'node:assert/strict';
import { outside, RADIUS } from '../tools/streets/corners';
import { onWalk } from '../tools/streets/onWalk';

test('Fifth and W 23rd: every curb corner is round, and a second run finds nothing left', () => {
  assert.equal(outside({ x: -18, z: -32, reach: 30 }).pieces.length, 0);
  // the southwest corner: today's square one lay at -27.1, -22.1. On the bisector the curb now stands back (sqrt 2 - 1) R
  const back = (Math.SQRT2 - 1) * RADIUS, at = (d: number): [number, number] => [-27.1 - d * Math.SQRT1_2, -22.1 + d * Math.SQRT1_2];
  assert.ok(!onWalk(...at(back - 0.35)) && onWalk(...at(back + 0.35)));
});
test('a crossing not laid yet still has its square corners, each an arc’s area', () => {
  const { pieces } = outside({ x: -334, z: -587, reach: 26 }), a = pieces.map((p) => { let s = 0; const r = p[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s / 2); }).filter((v) => v > 1);
  if (pieces.length) assert.ok(a.length >= 2 && a.every((v) => v > (1 - Math.PI / 4) * RADIUS ** 2 * 0.8 && v < 9), a.map((v) => v.toFixed(1)).join(' ')); // (none once the whole map is round)
});
