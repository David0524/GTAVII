import test from 'node:test';
import assert from 'node:assert/strict';
import { N, between, elbow, even, level } from '../src/ui/line/pose';
import { LOOK, ease, leadColor } from '../src/ui/line/look';

test('every pose of the line has the same number of points, at even distances', () => {
  for (const p of [level(890, 1920, 44), elbow(150, 890, 1920, 44, 110)]) {
    assert.equal(p.length, N); const d = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
    assert.ok(Math.max(...d) - Math.min(...d) < 1.5, `uneven: ${Math.min(...d)} to ${Math.max(...d)}`);
  }
});
test('a change cut short goes on from the shape it had: no jump', () => {
  const a = level(890, 1920, 44), b = elbow(150, 890, 1920, 44, 110), c = even([[1150, -44, 44], [1150, 900, 44]]);
  const mid = between(a, b, .4, LOOK.wave, ease), next = between(mid, c, 0, LOOK.wave, ease);
  next.forEach((q, i) => assert.ok(Math.hypot(q[0] - mid[i][0], q[1] - mid[i][1]) < 1e-6));
  assert.equal(between(mid, c, 1, LOOK.wave, ease), c);
});
test('the line has the lead\'s color', () => {
  assert.equal(leadColor('char.delphine_moore'), LOOK.lead.delphine); assert.equal(leadColor('char.nick_varelas'), LOOK.lead.nick); assert.equal(leadColor('nobody'), LOOK.lead.teddy);
});
