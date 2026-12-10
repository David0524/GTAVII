import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

/** M1 o7b: Mr. Lefkowitz walks from the lobby to the call box; the objective must end in exactly one outcome. */
function lefkowitz(o: { timeoutS?: number } = {}) {
  const r = rig();
  r.g.addProp('box31', 'call_box', 30, 0, 0);
  r.sim.add('lefko', 12, 0, { nerve: 0.8 });
  assert.ok(r.g.missionWitness('m01.o7b', { ped: 'lefko', to: 'box31', catchDistanceM: 3, ...o }));
  return r;
}

test('let him go: he reaches the box, files, the outcome is called and a report exists', () => {
  const r = lefkowitz();
  assert.equal(r.g.missionWitnessOutcome('m01.o7b'), 'pending');
  r.until(() => r.g.missionWitnessOutcome('m01.o7b') !== 'pending', 60);
  assert.equal(r.g.missionWitnessOutcome('m01.o7b'), 'called');
  assert.ok(r.g.policeSys.reports.length >= 1, 'the call went in');
});

test('catch him within 3 m before the box: stopped, no report', () => {
  const r = lefkowitz();
  r.step(0.5);
  const q = r.sim.peds.find((p) => p.id === 'lefko')!; r.pos[0] = q.x - 1; r.pos[2] = q.z;
  r.step(0.2);
  assert.equal(r.g.missionWitnessOutcome('m01.o7b'), 'stopped');
  r.step(30);
  assert.equal(r.g.policeSys.reports.length, 0, 'no report after a catch');
  assert.equal(r.g.missionWitnessOutcome('m01.o7b'), 'stopped', 'latched');
});

test('time runs out (the bot waited): counts as called, and the report still goes in', () => {
  const r = lefkowitz({ timeoutS: 1 });
  r.step(1.2);
  assert.equal(r.g.missionWitnessOutcome('m01.o7b'), 'called');
  r.step(2);
  assert.ok(r.g.policeSys.reports.length >= 1);
});

test('unknown key reads null; a missing ped is refused', () => {
  const r = rig();
  assert.equal(r.g.missionWitnessOutcome('nope'), null);
  assert.equal(r.g.missionWitness('x', { ped: 'ghost' }), false);
});

test('a witness enlisted at the lead\'s elbow is not caught on the first tick; once he has his head start, closing in catches him', () => {
  const r = rig();
  r.g.addProp('box31', 'call_box', 30, 0, 0);
  r.sim.add('near', 1.5, 0, { nerve: 0.8 });
  assert.ok(r.g.missionWitness('k', { ped: 'near', to: 'box31', catchDistanceM: 3 }));
  r.step(0.3);
  assert.equal(r.g.missionWitnessOutcome('k'), 'pending', 'not caught at t=0');
  assert.equal(r.g.missionWitnessInfo('k')!.startDist, 1.5);
  r.until(() => r.g.missionWitnessInfo('k')!.armed, 20);
  const q = r.sim.peds.find((p) => p.id === 'near')!; r.pos[0] = q.x - 1; r.pos[2] = q.z; r.step(0.2);
  assert.equal(r.g.missionWitnessOutcome('k'), 'stopped');
  assert.equal(r.g.missionWitnessInfo('k')!.why, 'caught');
});
