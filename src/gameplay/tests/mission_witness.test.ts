import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

/** M1 o7b: Mr. Lefkowitz walks from the lobby to the call box; the objective must end in exactly one outcome. */
/** the player runs him down: 4 m/s toward him, 0.1 s steps */
function runDown(r: ReturnType<typeof rig>, id: string, secs = 6) {
  for (let t = 0; t < secs; t += 0.1) {
    const q = r.sim.peds.find((p) => p.id === id)!; const dx = q.x - r.pos[0], dz = q.z - r.pos[2], L = Math.hypot(dx, dz) || 1;
    if (L > 0.5) { r.pos[0] += dx / L * 0.4; r.pos[2] += dz / L * 0.4; }
    r.step(0.1);
    if (r.g.missionWitnessOutcome(id === 'lefko' ? 'm01.o7b' : 'k') !== 'pending') return;
  }
}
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
  runDown(r, 'lefko');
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
  runDown(r, 'near');
  assert.equal(r.g.missionWitnessOutcome('k'), 'stopped');
  assert.equal(r.g.missionWitnessInfo('k')!.why, 'caught');
});

test('standing still while his route brushes past is not a catch (bot fh3); no named box: he goes for a street call box clear of the perp', () => {
  const r = rig();
  r.g.addReportPoint({ id: 'lobbyPhone', kind: 'payphone', x: 4, z: 0, broken: false }); // the cheap one, right past the player
  r.g.addProp('boxFar', 'call_box', 0, 0, 30);      // the street box, path clear of the player
  r.sim.add('w', 8, 0, { nerve: 0.8 });
  assert.ok(r.g.missionWitness('k', { ped: 'w', catchDistanceM: 3 }));
  assert.equal((r.g as any).witnesses.list.get('w').target.id, 'boxFar');
  const q = r.sim.peds.find((p) => p.id === 'w')!; q.x = 2; q.z = 0; // walks right by the player
  for (let i = 0; i < 20; i++) r.step(0.1);
  assert.equal(r.g.missionWitnessOutcome('k'), 'pending', 'no catch without chasing');
});

test('he picks a box he can walk to (≤ 55 m) over a farther one, and the timeout covers his walk', () => {
  const r = rig();
  r.g.addProp('far', 'call_box', 0, 0, -120);
  r.g.addProp('walkable', 'call_box', 40, 0, 20);
  r.sim.add('w', 10, 0, { nerve: 0.8 });
  assert.ok(r.g.missionWitness('k', { ped: 'w', catchDistanceM: 3 }));
  assert.equal((r.g as any).witnesses.list.get('w').target.id, 'walkable');
  const i = r.g.missionWitnessInfo('k')!;
  assert.ok(i.etaS! > 20 && i.etaS! < 30, `eta ${i.etaS}`);
  assert.ok(i.timeoutS >= 40);
  const r2 = rig(); r2.g.addProp('far', 'call_box', 0, 0, -120); r2.sim.add('w', 10, 0, {});
  r2.g.missionWitness('k', { ped: 'w' });
  assert.ok(r2.g.missionWitnessInfo('k')!.timeoutS >= Math.ceil(r2.g.missionWitnessInfo('k')!.etaS! + 10), 'a long walk gets a long timeout');
});

test('a near box whose path passes the perp beats a far clear one (bot fh7: 39 m box skipped for a 90 m one)', () => {
  const r = rig();
  r.g.addProp('nearPastPerp', 'call_box', -30, 0, 0); // straight through the player at the origin
  r.g.addProp('farClear', 'call_box', 10, 0, 120);
  r.sim.add('w', 10, 0, {});
  assert.ok(r.g.missionWitness('k', { ped: 'w' }));
  assert.equal((r.g as any).witnesses.list.get('w').target.id, 'nearPastPerp');
});

test('the mission witness hurries: his walk to the box is urgent (crosses on a red when traffic is clear)', () => {
  const r = rig();
  r.g.addProp('box', 'call_box', 30, 0, 0);
  r.sim.add('w', 10, 0, {});
  const cmds: any[] = []; const port = (r.g as any).port, orig = port.command.bind(port);
  port.command = (id: string, c: any) => { cmds.push(c); return orig(id, c); };
  r.g.missionWitness('k', { ped: 'w', to: 'box' });
  const go = cmds.find((c) => c.type === 'goto');
  assert.ok(go, 'a goto was issued'); assert.equal(go.pace, 'walk'); assert.equal(go.urgent, true);
});
