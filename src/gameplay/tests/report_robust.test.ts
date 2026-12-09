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

test('every partial or malformed description degrades to a vaguer one: file, merge, match, read out, police tick', () => {
  const bad: unknown[] = [undefined, null, {}, { clothes: null }, { clothes: 'red' }, { subject: 'male' }, { sex: { v: 3, c: 1 } }, { hat: { v: 'grey fedora' } },
    { armed: { v: 'yes', c: 1 } }, { vehicle: null }, { vehicle: {} }, { vehicle: { vclass: 'sedan', plate: { v: '4K', c: NaN }, features: [null] } }, { clothes: [{ v: 'tan suit', c: 5 }] }];
  const r = rig();
  for (const [i, d] of bad.entries()) {
    assert.doesNotThrow(() => describeText(d as any), `describeText #${i}`);
    assert.doesNotThrow(() => r.g.policeSys.file({ witness: `w${i}`, perp: 'player', kinds: ['assault'], desc: d, lastKnown: [0, 0], crimeAt: [i * 600, 0], via: 'callbox', time: 0 } as any), `file #${i}`);
  }
  assert.doesNotThrow(() => r.step(5), 'the police tick and every reader of the reports survive');
  const tan = r.g.policeSys.reports.find((x) => x.description.clothes.some((c) => c.v === 'tan suit'));
  assert.ok(tan && tan.description.clothes[0].c <= 1, 'confidence clamped to 1');
});

test('a throw inside a frame never escapes into the engine loop (live mode): counted, noticed once, next frame runs', async () => {
  const { Gameplay } = await import('../index');
  const g = new Gameplay({ quality: 'high', strict: false, content: { items: null, shops: null, weapons: null } });
  const notices: any[] = []; g.on('notice', (e: any) => { if (e.kind === 'error') notices.push(e); });
  const orig = (g as any).updateTeach.bind(g); let boom = 2;
  (g as any).updateTeach = (dt: number) => { if (boom-- > 0) throw new Error('bad report'); return orig(dt); };
  assert.doesNotThrow(() => { g.update(1 / 30); g.update(1 / 30); g.update(1 / 30); });
  assert.equal(g.frameErrors.get('bad report'), 2);
  assert.equal(notices.length, 1, 'noticed once');
  const s = new Gameplay({ quality: 'high', strict: true, content: { items: null, shops: null, weapons: null } });
  (s as any).updateTeach = () => { throw new Error('x'); };
  assert.throws(() => s.update(1 / 30), /x/, 'strict (tests) rethrows');
});
