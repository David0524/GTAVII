import { test } from 'node:test';
import assert from 'node:assert/strict';
import { objectiveActive, rotate } from '../missions/runtime';

test('choice-gated objectives: Whose Corner Is It? runs the licence-office leg only on that choice', () => {
  const o3 = { id: 'o3', when: { choice: 'dlg.side_permit_fight_1/l_permit' } };
  const o5 = { id: 'o5', when: { choice: 'dlg.side_permit_fight_1/l_pop' } };
  const o4 = { id: 'o4' };
  const permit = { flags: [], choices: { 'dlg.side_permit_fight_1': 'l_permit' } };
  assert.deepEqual([o3, o4, o5].filter((o) => objectiveActive(o, permit)).map((o) => o.id), ['o3', 'o4']);
  const pop = { flags: new Set<string>(), choices: new Map([['dlg.side_permit_fight_1', 'l_pop']]) };
  assert.deepEqual([o3, o4, o5].filter((o) => objectiveActive(o, pop)).map((o) => o.id), ['o4', 'o5']);
  assert.ok(objectiveActive({ when: { any: [{ flag: 'flag.a' }, { all: [{ notFlag: 'flag.b' }, { flag: 'flag.c' }] }] } }, { flags: ['flag.c'], choices: {} }));
  assert.ok(!objectiveActive({ when: { flag: 'flag.a' } }, { flags: [], choices: {} }));
});

test('weekly rotation: Sully week 1, 2, 3, then week 3\'s tip line for good', () => {
  const pool = ['dlg.side_sully_week_1', 'dlg.side_sully_week_2', 'dlg.side_sully_week_3'];
  assert.deepEqual([0, 1, 2, 3, 9].map((v) => rotate(pool, v)), [
    { item: pool[0], index: 0, repeat: false }, { item: pool[1], index: 1, repeat: false }, { item: pool[2], index: 2, repeat: false },
    { item: pool[2], index: 2, repeat: true }, { item: pool[2], index: 2, repeat: true },
  ]);
  assert.equal(rotate([], 0), null);
});

import { rig } from './harness';
test('quest state for audio: discovered, then after; never back; replayed to a late binding and saved', () => {
  const r = rig(); const ev: any[] = []; r.g.on('quest', (e: any) => ev.push(e));
  r.g.questState('mission.side_cart_racket', 'discovered'); r.g.questState('mission.side_cart_racket', 'discovered');
  r.g.questState('mission.side_cart_racket', 'after'); r.g.questState('mission.side_cart_racket', 'discovered');
  assert.deepEqual(ev.map((e) => e.state), ['discovered', 'after']);
  const calls: string[] = []; r.g.bindAudioQuests((id, st) => calls.push(`${id}:${st}`));
  assert.deepEqual(calls, ['mission.side_cart_racket:after']);
  const r2 = rig(); r2.g.deserialize(r.g.serialize()); assert.equal(r2.g.questStates.get('mission.side_cart_racket'), 'after');
});

import { RetryState, AUTO_CHECKPOINT, autoCheckpointable, safeToSave } from '../missions/runtime';
import { rig } from './harness';
test('mid-objective checkpoints: every 90 s of a tail, chase, escort or getaway, only when safe; a retry resumes there and skips heard lines', () => {
  const tail = { id: 'o5', type: 'follow', keepWithinM: 60 }, talk = { id: 'o1', type: 'dialogue' };
  assert.ok(autoCheckpointable(tail) && !autoCheckpointable(talk) && autoCheckpointable({ id: 'g', type: 'deliver', getaway: { startHeat: 2 } }) && !autoCheckpointable({ id: 'd', type: 'deliver' }));
  assert.ok(!safeToSave(tail, { player: { x: 0, z: 0 }, heat: 0, targetDist: 55 }), 'losing him: not now');
  assert.ok(!safeToSave(tail, { player: { x: 0, z: 0 }, heat: 0, hpFrac: 0.2 }), 'badly hurt: not now');
  const r = new RetryState(); let dist = 20;
  const pose = () => ({ player: { x: 1, z: 2 }, target: { id: 'char.ruth', x: 5, z: 9 }, heat: 1, targetDist: dist });
  assert.equal(r.autoCheckpoint(tail, 60, pose), null, 'not yet');
  dist = 55; assert.equal(r.autoCheckpoint(tail, AUTO_CHECKPOINT.everySec + 1, pose), null, 'unsafe at 91 s');
  dist = 20; const cp = r.autoCheckpoint(tail, 95, pose, () => ({ money: 123 }))!;
  assert.deepEqual([cp.objective, cp.elapsed, cp.target!.x, (cp.party as any).money], ['o5', 95, 5, 123]);
  assert.equal(r.autoCheckpoint(tail, 120, pose), null, 'next one 90 s later');
  assert.equal(r.autoCheckpoint(tail, 186, pose)!.elapsed, 186);
  r.heard('dlg.m12_tail_a');
  assert.ok(!r.skip('dlg.m12_tail_a'), 'first time through: play it');
  assert.equal(r.retry()!.elapsed, 186); assert.ok(r.skip('dlg.m12_tail_a') && !r.skip('dlg.m12_new'));
  // a new objective drops the old mid-checkpoint; a save round-trips
  r.begin('o6'); assert.equal(r.mid, null);
  const s = new RetryState(); s.restore(JSON.parse(JSON.stringify(r.serialize()))); assert.ok(s.skip('dlg.m12_tail_a'));
});

test('the facade: a mid-checkpoint carries the gameplay state; retryFromMid restores it and hands back the pose', () => {
  const g = rig().g; const T = 'char.teddy_arce';
  g.inv.ensure(T).money = 5000;
  const tail = { id: 'o5', type: 'follow', keepWithinM: 60 };
  assert.ok(g.midCheckpoint(tail, 91, { player: { x: 3, z: 4 }, target: { id: 'char.ruth', x: 10, z: 12 }, heat: 0, targetDist: 15 }));
  g.inv.ensure(T).money = 0; // then he lost the money and failed
  const m = g.retryFromMid()!;
  assert.equal(g.inv.ensure(T).money, 5000, 'state as it was at the checkpoint');
  assert.deepEqual([m.player.x, m.target!.x, m.elapsed], [3, 10, 91]);
  g.dialogueHeard('dlg.x'); assert.ok(g.skipDialogue('dlg.x'));
  g.clearCheckpoint(); assert.ok(!g.skipDialogue('dlg.x'));
});
