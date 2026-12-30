import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

// M4, pl24: two men beaten with 36 blows were called in as thirteen assaults
test('one man beaten is one assault, whoever tells it; another man, or a minute later, is another', () => {
  const r = rig(); const ids = (o: { victim: string }) => r.g.crime('assault', { ...o, visible: true })!.id;
  const a = ids({ victim: 'x' }), b = ids({ victim: 'x' }), c = ids({ victim: 'y' }); assert.equal(a, b); assert.notEqual(a, c);
  r.step(20); assert.equal(ids({ victim: 'x' }), a, 'the same beating goes on'); r.step(30); assert.equal(ids({ victim: 'x' }), a, 'counted from the last blow');
  r.step(50); assert.notEqual(ids({ victim: 'x' }), a);
  assert.notEqual(r.g.crime('homicide', { victim: 'x' })!.id, r.g.crime('homicide', { victim: 'x' })!.id, 'only blows are run together');
});

test('the report of a brawl names each man once', () => {
  const r = rig(); r.sim.add('w1', 6, 0, { yaw: Math.atan2(6, 0), nerve: 0.9 }); r.g.on('crimeWitnessed', () => undefined);
  for (let i = 0; i < 12; i++) { r.g.crime('assault', { victim: i % 2 ? 'x' : 'y', visible: true }); r.step(0.4); }
  const w = r.g.witnesses.list.get('w1') ?? [...r.g.witnesses.list.values()][0]; assert.ok(w, 'somebody saw it'); assert.equal(w.kinds.length, 2);
});

test('no prompt while somebody of the story speaks to him', () => {
  const r = rig(); const g = r.g as unknown as { contextAction(): unknown; cover: { near: () => object } }; g.cover.near = () => ({});
  assert.ok(g.contextAction(), 'cover is offered'); r.g.setStory({ talking: true }); assert.equal(g.contextAction(), null); r.g.setStory({ talking: false }); assert.ok(g.contextAction());
});

test('fists knock a man out and do not kill him: no homicide after the vault fight (M14), nor in M1', () => {
  const r = rig(); r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [0, 0, 3], 0); const a = [...r.g.ai.agents.values()][0], seen: string[] = [], crime = r.g.crime.bind(r.g);
  r.g.crime = ((k: string, o: never) => { seen.push(k); return crime(k as never, o); }) as never; const hit = (n: number) => { for (let i = 0; i < n; i++) (r.g.melee as unknown as { emit(k: string, e: object): void }).emit('hit', { attacker: r.g.suspect()!.id, target: a.id, damage: 30, region: 'torso', kind: 'light', blocked: false, counter: false, push: [0, 1] }); };
  hit(12); assert.equal(a.alive, true); assert.equal(a.knockedOut, true); assert.deepEqual(seen, [], "not one crime: they came for him"); r.step(1); assert.equal(r.g.combatObjectiveState()?.done, true, 'the fight is won');
});
test('blows given back are no crime: the man who swung first, and the men of a story fight; whom he struck first is one', () => {
  const r = rig(); const seen: string[] = [], crime = r.g.crime.bind(r.g), M = r.g.melee as unknown as { emit(k: string, e: object): void };
  r.g.crime = ((k: string, o: never) => { seen.push(k); return crime(k as never, o); }) as never;
  const me = r.g.suspect()!.id, hit = (target: string) => M.emit('hit', { attacker: me, target, damage: 1, region: 'torso', kind: 'light', blocked: false, counter: false, push: [0, 1] });
  r.g.beginCombatObjective({ id: 'o1', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [0, 0, 3], 0); const a = [...r.g.ai.agents.values()][0]; hit(a.id); assert.deepEqual(seen, []);
  (r.g as unknown as { combatObj: unknown }).combatObj = null; hit(a.id); assert.deepEqual(seen, ['assault'], 'no story fight, and he has not swung');
  M.emit('windup', { id: a.id, kind: 'light' }); hit(a.id); assert.equal(seen.length, 2, 'he swings back at who struck him first');
});
test('somebody who swings at him first may be hit back', () => {
  const r = rig(); const seen: string[] = [], M = r.g.melee as unknown as { emit(k: string, e: object): void }; r.g.crime = ((k: string) => { seen.push(k); return null; }) as never;
  r.g.beginCombatObjective({ id: 'o1', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [0, 0, 3], 0); const a = [...r.g.ai.agents.values()][0]; (r.g as unknown as { combatObj: unknown }).combatObj = null;
  M.emit('windup', { id: a.id, kind: 'light' }); M.emit('hit', { attacker: r.g.suspect()!.id, target: a.id, damage: 1, region: 'torso', kind: 'light', blocked: false, counter: false, push: [0, 1] }); assert.deepEqual(seen, []);
});
test('a razor puts Lonnie out and does not kill him, nor does he bleed to death after it (M8 o3b: a homicide on the radio, with his third act to come); a hired hand may die', () => {
  for (const [target, lives] of [[{ character: 'char.lonnie_gage' }, true], [{ archetype: 'npc.carrier_muscle', count: 1 }, false]] as const) {
    const r = rig(); r.g.beginCombatObjective({ id: 'o3b', mode: 'melee', targets: [target] } as never, [0, 0, 3], 0); const a = [...r.g.ai.agents.values()][0], cut = () => (r.g as unknown as { applyDamage(id: string, d: object): unknown }).applyDamage(a.id, { amount: 30, region: 'torso', type: 'melee', source: r.g.suspect()!.id, bleed: 2 });
    for (let i = 0; i < 12; i++) cut(); r.step(130); assert.equal(a.alive, lives, a.id); if (lives) { assert.equal(a.knockedOut, true); assert.equal(r.g.combatObjectiveState()?.done, true); }
  }
});
test('no car is offered with a man at his throat; a few steps off it is (M10: the second press of F put him back at the wheel)', () => {
  const r = rig(); assert.equal(r.g.atGrips, false); r.g.beginCombatObjective({ id: 'o1', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [0, 0, 2], 0); const a = [...r.g.ai.agents.values()][0]; a.state = 'melee'; const p = [0, 0, 0];
  a.pos = [p[0], a.pos[1], p[2] + 1.5]; assert.equal(r.g.atGrips, true); a.pos = [p[0], a.pos[1], p[2] + 6]; assert.equal(r.g.atGrips, false); a.pos = [p[0], a.pos[1], p[2] + 1.5]; r.g.ai.knockOut(a.id); assert.equal(r.g.atGrips, false);
});
test('he who was talking turns fighter under his own name: letting go of the standing one leaves the fighter his body (M8, Lonnie)', () => {
  const r = rig(), id = 'char.lonnie_gage', gone = r.g.bindCast(id, { pos: () => [0, 0, 2], yaw: () => 0 }); r.g.beginCombatObjective({ id: 'o3b', mode: 'melee', targets: [{ character: id }], spots: [[0, 0, 2]] } as never, [0, 0, 2], 0); gone(); r.step(0.2);
  const g = r.g as unknown as { actors: Map<string, unknown>; melee: { fighters: Map<string, unknown> }; healthSys: { state(i: string): unknown } }; assert.ok(r.g.ai.agents.has(id)); assert.ok(g.actors.has(id) && g.melee.fighters.has(id) && g.healthSys.state(id));
});
