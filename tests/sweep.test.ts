// M8, the sweep: npx tsx --test tests/sweep.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSweep, LINE } from '../src/engine/sweep';

test('six women and four officers walk to three patrol cars, two women to each; the women get in, the officers stay, and all of it goes when it is over', () => {
  const S = new Map<string, { id: string; agentId: number; x: number; z: number; state: string; to?: { x: number; z: number } }>(), specs: { archetype: string; role: string }[] = []; let cars = 0, n = 0; const acts: string[] = [];
  const sim = { startAgent: (s: { id: string; x: number; z: number; archetype: string; role: string; route: { x: number; z: number }[] }) => { specs.push(s); S.set(s.id, { id: s.id, agentId: n++, x: s.x, z: s.z, state: 'walk', to: s.route[0] }); }, stopAgent: (id: string) => { S.delete(id); },
    setGoal: (p: number, g: { x: number; z: number; act?: string }) => { if (g.act) { acts.push(g.act); for (const v of S.values()) if (v.agentId === p) v.to = { x: v.x, z: v.z }; return; } for (const v of S.values()) if (v.agentId === p) v.to = { x: g.x, z: g.z }; }, get agentStates() { return [...S.values()]; } };
  let loaded = false; const sweep = createSweep({ sim: sim as never, cars: () => (loaded ? (cars = 3, [{ x: 0, z: 0 }, { x: 0, z: -7.5 }, { x: 0, z: -15 }]) : null), carsGone: () => { cars = 0; } });
  const run = (s: number) => { for (let t = 0; t < s; t += 0.5) { sweep.update(0.5, true); for (const v of S.values()) { const dx = v.to!.x - v.x, dz = v.to!.z - v.z, L = Math.hypot(dx, dz); if (L > 0.7) { v.x += dx / L * 0.7; v.z += dz / L * 0.7; } } } };
  sweep.update(0.5, false); run(2); assert.equal(S.size, 0, 'its street is not there yet'); loaded = true; run(1);
  assert.deepEqual([S.size, specs.filter((s) => s.archetype === 'npc.police_officer').length, cars], [10, 4, 3]); assert.ok(specs.every((s) => s.role === 'tail'), 'nobody runs');
  run(25); assert.equal(S.size, 8, 'the first two are in'); run(35); assert.ok(S.size >= 6, `a minute later there is still somebody to be seen from the roof: ${S.size}`); run(80); assert.equal(S.size, LINE.filter((w) => w.who === 'officer').length); assert.equal(cars, 3); assert.deepEqual(acts, ['argue', 'stand'], 'one of them has it out with her officer, once');
  sweep.update(0.5, false); assert.deepEqual([S.size, cars, sweep.walking], [0, 0, 0]);
});
