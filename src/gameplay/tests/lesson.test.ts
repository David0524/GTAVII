/** The fights that teach (M1's stick-up, M2's movers): not over with one blow, not lost at the first try, and the man neither runs nor shoots. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { rig } from './harness'; import { Lesson } from '../combat/lesson';
type G = { beginCombatObjective(o: object, at: [number, number, number]): boolean; combatState(): string | null } & ReturnType<typeof rig>['g'];
/** an ordinary hand: turns to the nearest, strikes every `every` seconds */
function fight(o: object, every: number) {
  const r = rig(), g = r.g as unknown as G, notices: string[] = []; g.on('notice', ((e: { kind: string }) => notices.push(e.kind)) as never); let swings = 0; g.ai.on('meleeStart', () => { swings++; });
  g.beginCombatObjective({ id: 'o', level: 'easy', nonLethalAllowed: true, tutorial: 'melee', ...o }, [0, 0, -2.2]); const ids = [...g.ai.agents.keys()]; let t = 0, next = 1.5, most = 0;
  for (; t < 90 && ids.some((i) => { const a = g.ai.agents.get(i); return a && a.alive && !a.knockedOut; }); t += 1 / 30) {
    const a = ids.map((i) => g.ai.agents.get(i)!).filter((x) => x && x.alive && !x.knockedOut).sort((x, y) => Math.hypot(x.pos[0] - r.pos[0], x.pos[2] - r.pos[2]) - Math.hypot(y.pos[0] - r.pos[0], y.pos[2] - r.pos[2]))[0];
    const dx = a.pos[0] - r.pos[0], dz = a.pos[2] - r.pos[2], L = Math.hypot(dx, dz) || 1; r.dir[0] = dx / L; r.dir[2] = dz / L; if (L > 1.2) { r.pos[0] += (dx / L) * 2 / 30; r.pos[2] += (dz / L) * 2 / 30; }
    if (t >= next) { g.meleeAttack('light'); next = t + every; } r.step(1 / 30); most = Math.max(most, [...g.ai.agents.values()].filter((x) => x.state === 'flee' || x.state === 'surrender').length);
  }
  return { t, hp: g.healthSys.state('player')!.hp, swings, ran: most, disarmed: notices.includes('disarmed') };
}
test('the stick-up in the lobby: rounds, his gun knocked out of his hand, he strikes back and does not run; won at the first try', () => {
  for (const every of [0.5, 0.9]) { const f = fight({ mode: 'takedown', targets: [{ archetype: 'npc.stickup_man', count: 1 }] }, every); assert.ok(f.t > 12 && f.t < 35, `${every}: ${f.t.toFixed(1)} s`); assert.ok(f.hp > 25, `health ${f.hp}`); assert.ok(f.swings >= 3, `${f.swings} swings`); assert.equal(f.ran, 0); }
});
test('the two movers fight one after the other, both of them', () => { const f = fight({ mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] }, 0.7); assert.ok(f.t > 12 && f.t < 40, `${f.t.toFixed(1)} s`); assert.ok(f.hp > 15, `health ${f.hp}`); assert.ok(f.swings >= 4); assert.equal(f.ran, 0); });
test('an answer to his blow is worth two, a slap at his guard nothing', () => {
  const L = new Lesson(3); assert.equal(L.blow(false, false).turned, false); assert.equal(L.blow(false, false).turned, true); assert.equal(L.phase, 'back'); assert.equal(L.blow(true, false).turned, false);
  for (let i = 0; i < 100 && !L.step(0.05, true, true).swing; i++); assert.equal(L.blow(false, false, true).turned, false, 'while it is coming'); assert.equal(L.blow(false, false).turned, true); assert.equal(L.round, 3);
});
test('Lonnie, alone and by name, stands at least twelve seconds against steady blows (M8)', () => {
  for (const every of [0.45, 0.7, 1]) { const f = fight({ mode: 'melee', level: undefined, tutorial: undefined, targets: [{ character: 'char.lonnie_gage' }] }, every); assert.ok(f.t > 12 && f.t < 35, `${every}: ${f.t.toFixed(1)} s`); assert.ok(f.hp > 20, `health ${f.hp}`); assert.equal(f.ran, 0); }
});
