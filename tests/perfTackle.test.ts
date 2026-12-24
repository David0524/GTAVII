/**
 * tackleTarget tests distance before health, and position-only ped reads skip the snapshot (AgentPort.at / countNear).
 * Both must answer exactly as the original code did.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../src/gameplay/index';
import { Rng } from '../src/gameplay/core/rng';
import { simAgentPort } from '../src/gameplay/integration/simAdapter';
import { TACKLE } from '../src/gameplay/player/movement';

const yawOf = (d: number[]) => Math.atan2(-d[0], -d[2]);

/** the original loop, verbatim */
function reference(g: any) {
  const p = g.player.position(), yaw = yawOf(g.player.aim().dir), touch = g.pc.device === 'touch';
  const reach = touch ? TACKLE.touchReach : TACKLE.reach, cone = ((touch ? TACKLE.touchConeDeg : TACKLE.coneDeg) / 2) * Math.PI / 180;
  let best: { id: string; dist: number; quarry: boolean } | null = null;
  for (const a of g.actors.values()) {
    if (a.id === g.player.id || a.kind === 'player') continue;
    const h = g.healthSys.state(a.id); if (!h || h.dead) continue;
    if (g.ai.agents.get(a.id)?.knockedOut || g.restrained.has(a.id)) continue;
    const q = a.pos(), dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
    const ct = g.chaseTargets.get(a.id);
    if (d > (ct ? Math.max(reach, ct.catchDistanceM) : reach)) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.max(1e-6, d))));
    if (ang > cone && d > 0.8) continue;
    const cand = { id: a.id, dist: d, quarry: !!ct };
    if (!best || (cand.quarry && !best.quarry) || (cand.quarry === best.quarry && d < best.dist)) best = cand;
  }
  return best;
}
const simOf = (peds: any[]) => ({ peds, on() {}, emit() {}, setGoal() { return true; } });
const ped = (id: number, rng: Rng, r: number) => ({ id, archetype: 'npc.commuter', x: rng.range(-r, r), y: rng.range(0, 3), z: rng.range(-r, r), yaw: rng.range(-3, 3), speed: 0, state: rng.chance(0.1) ? 'dead' : 'walk', variant: id, nerve: 0.5 });

test('tackleTarget picks the same target as the original on random crowds', () => {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } }) as any;
  const pos = [0, 0, 0], dir = [0, 0, -1], rng = new Rng(5);
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [0, 1.5, 0], dir }) });
  const sim = simOf([]); g.bindSim(sim);
  let hits = 0, quarries = 0;
  for (let k = 0; k < 3000; k++) {
    for (const id of [...g.actors.keys()]) if (id !== 'player') { g.actors.delete(id); g.healthSys.remove(id); g.melee.remove(id); }
    g.restrained.clear(); g.ai.agents.clear(); g.chaseTargets.clear();
    sim.peds = Array.from({ length: Math.floor(rng.range(0, 30)) }, (_, i) => ped(i, rng, 4));
    for (const q of g.port.peds()) g.ensurePed(q);
    for (const q of sim.peds) {
      const id = `ped:${q.id}`;
      if (rng.chance(0.1)) g.healthSys.damage(id, { amount: 500, type: 'melee' });
      if (rng.chance(0.05)) g.healthSys.remove(id);
      if (rng.chance(0.05)) g.restrained.set(id, { car: null });
      if (rng.chance(0.15)) g.ai.agents.set(id, { id, knockedOut: rng.chance(0.5), pos: [q.x, q.y, q.z] });
      if (rng.chance(0.1)) g.setChaseTarget(id, { catchDistanceM: rng.range(0.5, 6) });
    }
    if (rng.chance(0.3)) sim.peds = sim.peds.slice(0, -3); // actors whose ped has gone: the last known spot
    g.pc.device = rng.chance(0.5) ? 'touch' : 'mouse';
    const a = rng.range(-Math.PI, Math.PI); dir[0] = Math.sin(a); dir[2] = Math.cos(a); pos[0] = rng.range(-1, 1); pos[2] = rng.range(-1, 1);
    const want = reference(g); assert.deepStrictEqual(g.tackleTarget(), want, `crowd ${k}`);
    if (want) { hits++; if (want.quarry) quarries++; }
  }
  assert.ok(hits > 500 && quarries > 100, `targets found (${hits}, ${quarries} quarries)`);
});

test('AgentPort.at and countNear answer as the snapshots do', () => {
  const rng = new Rng(8), sim = simOf([]) as any, port = simAgentPort(sim);
  for (let k = 0; k < 500; k++) {
    sim.peds = Array.from({ length: Math.floor(rng.range(0, 60)) }, (_, i) => ped(i * 3, rng, 30));
    for (let n = 0; n < 60; n++) for (const id of [`ped:${n}`, `${n}`]) {
      const s = port.ped(id), v = port.at!(id);
      assert.deepStrictEqual(v && [v.x, v.y, v.z, v.yaw], s && [s.x, s.y, s.z, s.yaw]);
    }
    assert.equal(port.at!('mira'), port.ped('mira'));
    for (const r of [6, 25]) {
      const x = rng.range(-20, 20), z = rng.range(-20, 20);
      let n = 0; for (const q of port.peds()) if (q.alive && Math.hypot(q.x - x, q.z - z) < r) n++;
      assert.equal(port.countNear!(x, z, r), n);
    }
  }
});
