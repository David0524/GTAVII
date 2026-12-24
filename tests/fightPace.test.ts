/** How a fight goes (oversight, 24 Dec): one of them strikes at a time and the others go round; a man who does nothing has time to see that; a Retry starts fair. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from '../src/gameplay/tests/harness';

type G = { beginCombatObjective(o: object, a: number[], y?: number): unknown; healthSys: { state(id: string): { hp: number; maxHp: number; bleeds: unknown[] } }; ai: { agents: Map<string, { id: string; pos: number[]; alive: boolean; knockedOut: boolean; level?: string; state: string }> }; melee: { on(k: string, f: (e: { id?: string; attacker?: string; target?: string; duration?: number }) => void): void }; rng: { next(): number }; stepCheckpoint(k: string): void; retryStep(k: string): boolean; meleeAttack(k: string): void; combatObjectiveState(): { done: boolean } | null };
/** seconds a player who does nothing lasts */
function idle(arch: string, count: number, level: string, k: number, mode = 'melee') {
  const r = rig('char.teddy_arce', { armed: false }), g = r.g as unknown as G; for (let i = 0; i < k * 5; i++) g.rng.next(); let down = false; r.g.on('wasted', () => { down = true; });
  const swings: { t: number; id: string }[] = []; let t = 0; g.melee.on('windup', (e) => { if (e.id !== 'player') swings.push({ t, id: e.id! }); });
  g.beginCombatObjective({ id: 'o', mode, targets: [{ archetype: arch, count }], level }, [0, 0, 4]); for (; t < 60 && !down; t += 1 / 30) r.step(1 / 30, 1 / 30); return { t, swings };
}
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], K = [0, 1, 2, 3, 4, 5, 6, 7, 8];

test('two men with bare fists need 10 to 13 s for a man who does nothing; in the first act longer; with knives about half', () => {
  const n = med(K.map((k) => idle('npc.prentiss_mover', 2, 'normal', k).t)), e = med(K.map((k) => idle('npc.prentiss_mover', 2, 'easy', k).t)), kn = med(K.map((k) => idle('npc.lonnie_crew', 2, 'normal', k).t));
  console.log(`two men, idle player: normal ${n.toFixed(1)} s, easy ${e.toFixed(1)} s; knives ${kn.toFixed(1)} s`); assert.ok(n >= 10 && n <= 14, `normal ${n}`); assert.ok(e > n); assert.ok(kn > n * 0.4 && kn < n * 0.9, `knives ${kn}`);
});
test('one blow at a time, whatever their number: four are hardly quicker than two', () => {
  const two = med(K.map((k) => idle('npc.prentiss_mover', 2, 'normal', k).t)), four = med(K.map((k) => idle('npc.prentiss_mover', 4, 'normal', k).t)); assert.ok(four > two * 0.7, `${four} against ${two}`);
  for (const k of K) { const s = idle('npc.prentiss_mover', 4, 'normal', k).swings; for (let i = 1; i < s.length; i++) assert.ok(s[i].t - s[i - 1].t > 0.9, `two blows ${(s[i].t - s[i - 1].t).toFixed(2)} s apart`); assert.ok(new Set(s.map((q) => q.id)).size >= 3, 'they take turns'); }
});
test('the rest keep their distance and move', () => {
  const r = rig('char.teddy_arce', { armed: false }), g = r.g as unknown as G; g.beginCombatObjective({ id: 'o', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 3 }], level: 'easy' }, [0, 0, 4]); r.step(4); let near = 0, n = 0; const was = new Map([...g.ai.agents.values()].map((a) => [a.id, [...a.pos]]));
  for (let i = 0; i < 40; i++) { r.step(0.1); near += [...g.ai.agents.values()].filter((a) => Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2]) < 1.6).length; n++; } assert.ok(near / n < 1.7, `${(near / n).toFixed(1)} of 3 within reach`);
  assert.ok([...g.ai.agents.values()].every((a) => Math.hypot(a.pos[0] - was.get(a.id)![0], a.pos[2] - was.get(a.id)![2]) > 0.2), 'nobody stands like a post');
});
test('five or so clean blows put a man down; and nobody is hurt in the first second, also after a Retry, which finds him whole', () => {
  const r = rig('char.teddy_arce', { armed: false }), g = r.g as unknown as G, h = () => g.healthSys.state('player'); g.stepCheckpoint('k'); g.beginCombatObjective({ id: 'o', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }], level: 'easy' }, [0, 0, 3]); const a = [...g.ai.agents.values()][0]; let n = 0;
  while (!a.knockedOut && a.alive && n < 30) { (g.melee as unknown as { emit(k: string, e: object): void }).emit('hit', { attacker: 'player', target: a.id, damage: 9, region: 'torso', kind: 'light', blocked: false, counter: false, push: [0, 1] }); n++; } assert.ok(n >= 4 && n <= 8, `${n} blows`);
  h().hp = 7; h().bleeds.push({ rate: 1, age: 0, minor: false }); assert.ok(g.retryStep('k')); assert.equal(h().hp, h().maxHp); assert.equal(h().bleeds.length, 0);
  g.beginCombatObjective({ id: 'o', mode: 'firefight', targets: [{ archetype: 'npc.plainclothes', count: 4 }], level: 'hard' }, [0, 0, 5]); r.step(1.1); assert.equal(h().hp, h().maxHp);
});

test('no two of them stand inside each other: a second after the start there is a body between any two, all through the fight', () => {
  const r = rig('char.teddy_arce', { armed: false }); let near = 9, bad = 0, n = 0; r.g.beginCombatObjective({ id: 'x', mode: 'melee', level: 'normal', targets: [{ archetype: 'npc.carrier_muscle', count: 3 }] } as never, [0, 0, 0]);
  for (let i = 0; i < 400; i++) { r.step(1 / 30); r.g.healthSys.heal('player', 100); const a = [...r.g.ai.agents.values()].filter((q) => q.alive && !q.knockedOut); if (i > 30) for (let j = 0; j < a.length; j++) for (let k = j + 1; k < a.length; k++) { const d = Math.hypot(a[j].pos[0] - a[k].pos[0], a[j].pos[2] - a[k].pos[2]); n++; if (d < 0.6) bad++; near = Math.min(near, d); } }
  assert.ok(bad / n < 0.02, `${bad} of ${n}, nearest ${near.toFixed(2)} m`);
});
