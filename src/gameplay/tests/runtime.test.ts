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
