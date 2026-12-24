/** nearestGreetable tests distance before eligibility: the pick must be the ped the original order of tests picked. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../src/gameplay/index';
import { Rng } from '../src/gameplay/core/rng';

const STATES = ['walk', 'walk', 'idle', 'talk', 'dead', 'flee', 'down', 'cower', 'angry', 'fight', 'act:watch'];

/** the original loop, verbatim */
function reference(g: any, r = 2.5) {
  const p = g.player.position(), peds = g.simLike?.peds ?? g.sim?.peds ?? [];
  let best: any = null, bd = r;
  for (const q of peds) {
    if (g.childPeds.has(`ped:${q.id}`) || g.brawls.has(`brawl:${q.id}`) || ['dead', 'flee', 'down', 'cower', 'angry', 'fight'].includes(q.state)) continue;
    const d = Math.hypot(q.x - p[0], q.z - p[2]); if (d < bd) { bd = d; best = q; }
  }
  return best;
}

test('nearestGreetable picks the same ped as the original on random streets', () => {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } }) as any;
  const pos: [number, number, number] = [0, 0, 0], rng = new Rng(11);
  assert.equal(g.nearestGreetable(), null, 'no player');
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [0, 1.5, 0], dir: [0, 0, -1] }) });
  assert.equal(g.nearestGreetable(), null, 'no sim');
  const sim = { peds: [] as any[], on() {}, emit() {}, setGoal() { return true; } };
  g.bindSim(sim);
  let hits = 0, skippedCloser = 0;
  for (let k = 0; k < 4000; k++) {
    pos[0] = rng.range(-3, 3); pos[2] = rng.range(-3, 3);
    // some on a coarse grid (exact ties), some with a broken position
    const grid = k % 3 === 0;
    sim.peds = Array.from({ length: Math.floor(rng.range(0, 40)) }, (_, i) => ({ id: i, x: grid ? Math.round(rng.range(-3, 3)) : rng.range(-6, 6), y: 0, z: rng.chance(0.01) ? NaN : grid ? Math.round(rng.range(-3, 3)) : rng.range(-6, 6), state: STATES[Math.floor(rng.range(0, STATES.length))] }));
    if (grid) { pos[0] = Math.round(pos[0]); pos[2] = Math.round(pos[2]); }
    g.childPeds.clear(); g.brawls.clear();
    for (const q of sim.peds) { if (rng.chance(0.08)) g.childPeds.add(`ped:${q.id}`); if (rng.chance(0.08)) g.brawls.set(`brawl:${q.id}`, {}); }
    const r = k % 5 === 0 ? rng.range(0, 8) : undefined;
    const want = reference(g, r), got = g.nearestGreetable(r);
    assert.ok(got === want, `street ${k}: ped ${got?.id} for ${want?.id}`);
    if (want) { hits++; const d = Math.hypot(want.x - pos[0], want.z - pos[2]); if (sim.peds.some((q) => Math.hypot(q.x - pos[0], q.z - pos[2]) < d)) skippedCloser++; }
  }
  assert.ok(hits > 1000 && skippedCloser > 200, `the streets exercised the filters (${hits}, ${skippedCloser})`);
});
