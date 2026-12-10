import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

/** oversight: the bed never says a silent no, and a police search can't block sleep for good. */
function reported(copAt: [number, number]) {
  const r = rig();
  r.g.addProp('box', 'call_box', 30, 0, 0);
  (r.g as any).pc.atHome = true;
  r.sim.add('lefko', 10, 0, {});
  r.g.missionWitness('k', { ped: 'lefko', to: 'box' });
  r.until(() => r.g.missionWitnessOutcome('k') === 'called', 90);
  assert.ok(r.g.policeSys.reports.length >= 1, 'the report went in');
  // the harness has no precinct cars: put a foot cop on the report, searching (as the Corwin call does in game)
  const rep = r.g.policeSys.reportFor('player')!, u = r.g.policeSys.addUnit('foot', 'pct.test', copAt[0], copAt[1], { state: 'search' });
  u.report = rep.id; u.searchFor = 0; rep.sinceSighting = 999;
  return r;
}
function sleepWait(r: ReturnType<typeof rig>, maxS: number) {
  const lines = new Set<string>(); let n = 0, first: ReturnType<typeof r.g.restRefusal> = null;
  for (; n < maxS && r.g.canSleep() !== null; n++) { const w = r.g.restRefusal(); assert.ok(w && w.line.length > 0, `silent no at ${n} s`); first ??= w; lines.add(w.line); r.step(1); }
  return { n, lines: [...lines], first };
}

test('a cop searching downstairs: the bed says so, every second has a reason, and it ends', () => {
  const r = reported([5, 5]);
  assert.equal(r.g.canSleep(), 'police');
  const w = sleepWait(r, 600);
  assert.equal(w.first!.line, 'Cops downstairs asking about you. Not tonight.');
  assert.ok(w.first!.untilS! > 0 && w.first!.untilS! <= 45, `estimate ${w.first!.untilS}`);
  assert.equal(r.g.canSleep(), null, `still refused after ${w.n} s (${w.lines.join(' / ')})`); // he may be spotted on the way: that reads too
});

test('a search that starts out of sight: the bed says they are still out looking, and it ends (they search where he was last seen, so he may be found first)', () => {
  const r = reported([90, 90]);
  assert.equal(r.g.canSleep(), 'police');
  const w = sleepWait(r, 600);
  assert.equal(w.first!.line, "They're still out looking for you. Lie low a while.");
  assert.ok(w.n <= 180, `blocked ${w.n} s`);
  assert.equal(r.g.canSleep(), null);
});

test('the other refusals read as the world: not home, a job, a pursuit', () => {
  const r = rig();
  (r.g as any).pc.atHome = false;
  assert.deepEqual([r.g.restRefusal()?.why, r.g.restRefusal()?.line], ['notHome', "This isn't your bed."]);
  (r.g as any).pc.atHome = true; r.g.clock.inMission = true;
  assert.equal(r.g.restRefusal()?.why, 'mission');
  r.g.clock.inMission = false;
  assert.equal(r.g.restRefusal(), null);
});
