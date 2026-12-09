import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { describeText } from '../police/description';

test('a hand-built report with no clothes (or junk in them) files, merges and reads out without throwing', () => {
  const r = rig();
  const base = { witness: 'w', perp: 'player', kinds: ['assault'], lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 };
  const a = r.g.policeSys.file({ ...base, desc: { sex: { v: 'male', c: 0.9 } } } as any);
  assert.ok(a, 'filed');
  r.g.policeSys.file({ ...base, desc: { clothes: [null, { v: 'tan suit', c: 0.8 }, 'x'] } } as any); // merges into the same report
  r.g.policeSys.file({ ...base, desc: undefined } as any);
  assert.doesNotThrow(() => r.step(2));
  assert.match(describeText(a.description), /male/);
  assert.match(describeText(a.description), /tan suit/);
  assert.doesNotThrow(() => describeText({} as any));
});
