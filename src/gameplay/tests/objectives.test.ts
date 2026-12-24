import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { startRace, stepRace, RACE } from '../missions/race';

test('chase.race: the rival rubber-bands, easing off when it gets away and pushing when you draw level', () => {
  const r = startRace([0, -1000], 'veh:9', [0, 0], [0, 0]);
  stepRace(r, [0, -100], [0, -200]); // rival 100 m up
  assert.equal(r.rivalSpeedMul, RACE.minMul, 'far ahead: eases right off');
  stepRace(r, [0, -300], [0, -290]); // you're 10 m ahead
  assert.ok(r.rivalSpeedMul > 1.3, `pushes when passed (${r.rivalSpeedMul})`);
  stepRace(r, [0, -400], [0, -410]); // it holds its 10 m
  assert.ok(Math.abs(r.rivalSpeedMul - 1) < 0.01);
});

test('chase.race: whoever reaches the corner first settles it, once; no timer', () => {
  const r = startRace([0, -500], 'veh:9', [0, 0], [5, 0]);
  for (let i = 0; i < 1000; i++) assert.equal(stepRace(r, [0, -10], [5, -10]), null, 'nobody arrives: it goes on as long as it takes');
  assert.equal(stepRace(r, [0, -470], [3, -486]), 'lost');
  assert.equal(stepRace(r, [0, -500], [5, -500]), null, 'settled once');
  const w = startRace([0, -500], 'veh:9', [0, 0], [5, 0]);
  assert.equal(stepRace(w, [0, -490], [5, -470]), 'won');
});

test('chase.race in the facade: the rival pace goes to sim; raceWon/raceLost events; losing is not a fail', () => {
  const r = rig();
  let rival: [number, number] = [3, 0];
  const muls: number[] = []; (r.sim as any).setVehicleSpeedMul = (_id: number, m: number) => muls.push(m);
  (r.g as any).simLike = r.sim; // the stand-in has no setGoal: give the facade its SimLike view for this test
  const ev: any[] = []; r.g.on('race', (e: any) => ev.push(e));
  assert.ok(r.g.beginRace({ to: [0, -300], rival: 9, rivalPos: () => rival }));
  for (let i = 0; i < 30; i++) { r.pos[2] -= 9; rival = [3, rival[1] - 8]; r.g.update(1 / 30); }
  assert.ok(muls.length > 0 && muls.at(-1)! > 1, 'you pulled ahead, it pushes');
  rival = [3, -295]; r.g.update(1 / 30);
  assert.deepEqual(ev.map((e) => e.kind), ['raceLost']);
  assert.equal(r.g.raceView()!.done, 'lost');
  assert.equal(r.g.health.get('player').hp > 0, true);
});

test('deliver.getaway: starts at heat 2 with radio cars on your tail; the brownout darkens the signals', () => {
  const r = rig();
  let dark = false; (r.sim as any).setSignalsDark = (d: boolean) => { dark = d; }; (r.g as any).simLike = r.sim;
  r.g.setContext({ vehicle: { id: 'van', vclass: 'van', colour: '#ddd' }, speed: 10, vehicleYaw: 0 });
  const got = r.g.startGetaway({ heat: 2, cars: 2, brownout: true })!;
  assert.equal(got.units.length, 2);
  const rep = r.g.policeSys.reportFor('player')!;
  assert.ok(rep.heat >= 2);
  for (const id of got.units) { const u = r.g.policeSys.units.get(id)!; assert.equal(u.state, 'pursuit'); assert.ok(u.z > 60, `behind the van (${u.z})`); }
  assert.equal(r.g.policeSys.phase('player'), 'pursuit');
  assert.ok(dark, 'every signal dark');
  r.g.endBrownout(); assert.ok(!dark);
});
