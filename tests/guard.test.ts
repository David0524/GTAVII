/** The aim button is the guard of a man without a gun: held, a club takes a fifth; let go, all of it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from '../src/gameplay/tests/harness';
import { aimOrGuard, dodgeDir } from '../src/engine/GameplayGlue';

const beaten = (guard: boolean) => {
  const r = rig('char.nick_varelas', { armed: false }), g = r.g; g.beginCombatObjective({ id: 'x', mode: 'melee', level: 'hard', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] } as never, [0, 0, 0]);
  let held = false, took = 0; g.on('hit', (e: { target: string; damage: number }) => { if (e.target === 'player') took += e.damage; });
  for (let t = 0; t < 9; t += 1 / 30) { const foe = [...g.ai.agents.values()][0]; if (foe) { const dx = foe.pos[0] - r.pos[0], dz = foe.pos[2] - r.pos[2], L = Math.hypot(dx, dz) || 1; r.dir[0] = dx / L; r.dir[1] = 0; r.dir[2] = dz / L; } held = aimOrGuard(g as never, guard, held); r.step(1 / 30); }
  return took;
};
test('fists: the button held is his guard, and most of a blow stays in it', () => { const open = beaten(false), shut = beaten(true); assert.ok(open > 30, `open ${open}`); assert.ok(shut < open * 0.6, `${shut} of ${open}`); });
test('with a gun it aims and is no guard; let go, both are down', () => {
  const log: string[] = [], g = (cls: string) => ({ pc: { weapon: 'w' }, reg: { weapon: () => ({ class: cls }) }, setAiming: (on: boolean) => log.push(`aim ${on}`), block: (on: boolean) => log.push(`guard ${on}`) });
  let h = aimOrGuard(g('handgun'), true, false); h = aimOrGuard(g('handgun'), true, h); assert.deepEqual([...new Set(log)], ['aim true', 'guard false']); log.length = 0; aimOrGuard(g('handgun'), false, h); assert.deepEqual(log, ['aim false', 'guard false']); log.length = 0;
  h = aimOrGuard(g('melee'), true, false); assert.deepEqual(log, ['guard true']); aimOrGuard(g('melee'), false, h); assert.deepEqual(log.slice(1), ['aim false', 'guard false']); log.length = 0; aimOrGuard(g('melee'), false, false); assert.deepEqual(log, []);
});
test('the step out of a blow\'s way goes where the stick points, seen from the camera; without a stick, back; and it is out of reach', () => {
  const near = (a: readonly number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9), s = Math.SQRT1_2;
  assert.ok(near(dodgeDir([0, 1], 0), [0, -1]), 'ahead is where the camera looks'); assert.ok(near(dodgeDir([1, 0], 0), [1, 0])); assert.ok(near(dodgeDir([0, 0], 0), [0, 1]), 'back, towards the lens'); assert.ok(near(dodgeDir([0, 1], Math.PI / 4), [-s, -s]));
  const r = rig('char.teddy_arce', { armed: false }), g = r.g; const got: { id: string; dir: number[] }[] = []; g.on('melee', (e: { kind: string; id: string; dir: number[] }) => { if (e.kind === 'dodge') got.push(e); });
  assert.ok(g.dodge(dodgeDir([1, 0], 0))); assert.equal(got[0].id, 'player'); assert.ok(got[0].dir[0] > 1.5 && Math.abs(got[0].dir[1]) < 1e-9);
});
test('two blows taken with his hands down ask for the card about the guard; one caught in it is the guard learnt', () => {
  const r = rig('char.nick_varelas', { armed: false }), g = r.g, asked: string[] = []; g.on('teach', (e: { verb: string }) => asked.push(e.verb)); g.beginCombatObjective({ id: 'x', mode: 'melee', level: 'normal', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] } as never, [0, 0, 0]);
  for (let t = 0; t < 25 && !asked.includes('guard'); t += 1 / 30) r.step(1 / 30); assert.ok(asked.includes('guard'));
  for (let t = 0; t < 25 && !g.teach.done.has('guard'); t += 1 / 30) { g.block(true); const foe = [...g.ai.agents.values()][0]; if (foe) { const dx = foe.pos[0] - r.pos[0], dz = foe.pos[2] - r.pos[2], L = Math.hypot(dx, dz) || 1; r.dir[0] = dx / L; r.dir[2] = dz / L; } r.step(1 / 30); } assert.ok(g.teach.done.has('guard'));
});
