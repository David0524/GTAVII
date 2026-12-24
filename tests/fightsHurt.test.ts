/**
 * Whoever does nothing in a fight goes down (oversight, 24 Dec; playtest B24: two muggers backed away for three minutes, the stick-up man aimed for two and a half
 * and gave up after a slap). Every fight of M1 to M4 and of the side pieces and small jobs, with the content's own men, among parked cars, at 60, 20, 10 and 5
 * frames a second: standing there, and walking up to them without a blow. The times do not hang on the frames.
 */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { Gameplay } from '../src/gameplay'; import { StandInSim } from '../src/gameplay/testing/StandInSim'; import { Rng } from '../src/gameplay/core/rng'; import { adaptNarrative } from '../src/gameplay/data/narrativeAdapter';
const J = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8')), I = (n: string) => J(`content/items/${n}.json`);
const content = adaptNarrative({ ammo: I('ammo'), consumables: I('consumables'), keys: I('keys'), evidence: I('evidence'), weapons: I('weapons'), quest: I('quest'), shops: J('content/shops.json'), vendors: J('content/vendors.json'), luxury: J('content/luxury.json'), precincts: J('content/police/precincts.json') } as never, () => undefined) as unknown as { archetypes: unknown };
content.archetypes = Object.fromEntries(fs.readdirSync('content/npc_archetypes').filter((f) => f.endsWith('.json')).map((f) => J(`content/npc_archetypes/${f}`)).filter((d) => d?.id && d.combat).map((d) => [d.id, d.combat]));
interface O { id: string; type: string; mode?: string; character?: string; targets?: { count?: number }[] }
const FIGHTS: { name: string; o: O; lead: string; level: string }[] = [];
for (const dir of ['content/missions', 'content/side', 'content/activities']) if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const m = J(path.join(dir, f)) as { number?: number; playAs?: string; acts?: number[]; objectives?: O[] }; if (!m.objectives || (dir.endsWith('missions') && m.number! > 4)) continue; let lead = m.playAs ?? '';
  for (const o of m.objectives) { if (o.type === 'switch_to' && o.character) lead = o.character; if (o.type === 'combat') FIGHTS.push({ name: `${m.number ? `M${m.number}` : f.slice(0, -5)} ${o.id}`, o, lead: /teddy|delphine|nick/.test(lead) ? lead : 'char.teddy_arce', level: m.number || m.acts?.includes(1) ? 'easy' : 'normal' }); }
}
function idle(F: (typeof FIGHTS)[number], dt: number, seed: number, walk: number): number {
  const g = new Gameplay({ quality: 'high', content: content as never }) as unknown as Record<string, any>, sim = new StandInSim(new Rng(99)), pos = [0, 0, 0] as [number, number, number], dir = [0, 0, -1] as [number, number, number]; let down = false, t = 0;
  g.bindPlayer({ id: 'player', lead: F.lead, position: () => pos, aim: () => ({ origin: [pos[0], 1.55, pos[2]], dir }) }); g.bindSim(sim); for (let i = 0; i < seed * 7; i++) g.rng.next(); for (let q = 0; q < 6; q++) g.addCar(`parked:${q}`, -14 + q * 5.5, 0, 4.5, Math.PI / 2); g.on('wasted', () => { down = true; });
  assert.ok(g.beginCombatObjective({ ...F.o, protect: undefined, level: F.level }, [0, 0, 0]), F.name);
  while (t < 75 && !down) {
    sim.update(dt); g.update(dt); t += dt; if (g.combatObjectiveState()?.done) return -t; if (!walk) continue;
    const foe = ([...g.ai.agents.values()] as { alive: boolean; pos: number[] }[]).filter((a) => a.alive).sort((a, b) => Math.hypot(a.pos[0] - pos[0], a.pos[2] - pos[2]) - Math.hypot(b.pos[0] - pos[0], b.pos[2] - pos[2]))[0]; if (!foe) continue;
    const dx = foe.pos[0] - pos[0], dz = foe.pos[2] - pos[2], L = Math.hypot(dx, dz) || 1; dir[0] = dx / L; dir[2] = dz / L; if (L > 0.9) { pos[0] += (dx / L) * walk * dt; pos[2] += (dz / L) * walk * dt; }
  }
  return down ? t : Infinity;
}
test('fights are found, the first missions\' and the small jobs\'', () => assert.ok(FIGHTS.length >= 10, `${FIGHTS.length}`));
for (const F of FIGHTS) test(`${F.name}: who does nothing goes down, at any frame rate`, () => {
  const warn = console.warn; console.warn = () => {};
  try {
    const most = F.name.startsWith('M1 ') ? 65 : F.o.mode === 'takedown' ? 50 : 40, mean: number[] = [];
    for (const dt of [1 / 60, 1 / 20, 0.1, 0.2]) { const T: number[] = []; for (const walk of [0, 1.5]) for (const seed of [0, 1, 2]) { const s = idle(F, dt, seed, walk); assert.ok(s > 4 && s < most, `${(1 / dt).toFixed(0)} frames, ${walk ? 'walking up' : 'standing'}, seed ${seed}: ${s < 0 ? `over by itself after ${-s | 0} s` : `${s.toFixed(0)} s`}`); T.push(s); } mean.push(T.reduce((a, b) => a + b) / T.length); }
    assert.ok(Math.max(...mean) < Math.min(...mean) * 1.8, `the same at every frame rate: ${mean.map((q) => q.toFixed(0))}`);
  } finally { console.warn = warn; }
});
