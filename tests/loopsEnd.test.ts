/**
 * No loop of the rules goes on for ever, whatever number it is given. One did (learn(), with a share of a skill too small to add): the game froze while
 * the player sprinted. The numbers go in as a frame's length, a place, a direction, a clock, money and skills, in another process: a loop that does not
 * end cannot be stopped from inside. Sim's own loops are not in it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const BAD = [0, -0, 1e-300, -1e-300, 1e-17, 1e-9, NaN, Infinity, -Infinity, 1e9, -1e9, 1e17, 1e300, Number.MAX_SAFE_INTEGER];
const WHAT = ['dt', 'place', 'direction', 'clock', 'span', 'money', 'skill', 'bpm', 'health', 'rent'];

if (process.env.LOOP_CASE) {
  const { rig } = await import('../src/gameplay/tests/harness'), { learn } = await import('../src/gameplay/player/skills'), { chart } = await import('../src/gameplay/arcade/rhythm');
  for (const what of WHAT) for (const v of BAD) {
    process.stdout.write(`\n${what} ${Object.is(v, -0) ? '-0' : v}`); const r = rig(), g = r.g as unknown as { update(dt: number): void; crime(k: string, o?: object): unknown; clock: { advance(h: number, how: string): void; setClock(c: object): void }; setClock(c: object): void; inv: { ensure(l: string): { money: number; stamina: { value: number }; skills: Record<string, number> } }; player: { lead: string; id: string }; healthSys: { state(id: string): { hp: number } }; beginCombatObjective(o: object, a: number[], y: number): unknown; tenancy: Map<string, { paidThrough: number }> };
    const step = (n = 3, dt = 1 / 30) => { for (let i = 0; i < n; i++) g.update(dt); };
    try {
      g.beginCombatObjective({ id: 'x', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 2 }] }, [0, 0, 4], 0); g.crime('assault', { visible: true }); step();
      if (what === 'dt') step(2, v); if (what === 'place') { r.pos[0] = v; r.pos[2] = v; } if (what === 'direction') { r.dir[0] = v; r.dir[2] = v; }
      if (what === 'clock') { g.setClock({ minutes: v, day: v }); } if (what === 'span') { g.clock.advance(v, 'wait'); }
      const inv = g.inv.ensure(g.player.lead); if (what === 'money') inv.money = v; if (what === 'skill') { for (const k of Object.keys(inv.skills)) { inv.skills[k] = v; learn(inv.skills as never, 'sprint', v); learn(inv.skills as never, k, v); } learn({ ...inv.skills } as never, 'sprint_s', v); inv.stamina.value = v; }
      if (what === 'bpm') chart(v); if (what === 'health') g.healthSys.state(g.player.id).hp = v; if (what === 'rent') for (const t of g.tenancy.values()) t.paidThrough = v;
      step(4);
    } catch (e) { process.stdout.write(` threw ${String((e as Error).message).slice(0, 90)}`); } // (a throw is caught by the game's frame guard; a loop is not)
  }
  process.stdout.write('\nall done\n'); process.exit(0);
}

test('every number, however odd, comes back out of the rules', { timeout: 200_000 }, () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', path.join(import.meta.dirname, 'loopsEnd.test.ts')], { env: { ...process.env, LOOP_CASE: '1', NODE_TEST_CONTEXT: '' }, encoding: 'utf8', timeout: 120_000, maxBuffer: 1e8 });
  const lines = r.stdout.trim().split('\n'); assert.equal(lines.at(-1), 'all done', `it never came back from: ${lines.at(-1)} ${r.stderr.slice(0, 300)}`); assert.equal(lines.length, BAD.length * WHAT.length + 1);
  const threw = lines.filter((l) => l.includes(' threw ')); if (threw.length) console.log(`${threw.length} threw:\n${[...new Set(threw)].slice(0, 12).join('\n')}`);
});
