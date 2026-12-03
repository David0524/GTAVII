import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gameplay } from '../index';
import { startHerd, stepHerd, HERD } from '../missions/horse';

/** A stand-in for sim's loose horse: walks to a lure at 1.5 m/s, follows its leader, emits honks on demand. */
class HorseSim {
  peds: any[] = []; police: any[] = []; vehicles: any[] = [];
  horses = new Map<number, { id: number; x: number; z: number; state: string; calm: number; lure: { x: number; z: number } | null; leader: string | null }>();
  private hs = new Map<string, ((e: any) => void)[]>(); private n = 1;
  player: [number, number, number] = [0, 0, 0];
  setGoal() { return true; }
  on(t: string, cb: (e: any) => void) { this.hs.set(t, [...(this.hs.get(t) ?? []), cb]); }
  fire(t: string, e: any) { for (const cb of this.hs.get(t) ?? []) cb(e); }
  emit() {}
  spawnHorse(x: number, z: number) { const id = this.n++; this.horses.set(id, { id, x, z, state: 'stand', calm: 0.5, lure: null, leader: null }); return id; }
  horseLure(id: number, at: { x: number; z: number } | null) { const h = this.horses.get(id); if (!h) return false; h.lure = at; return true; }
  horseLead(id: number, who: string | null) { const h = this.horses.get(id); if (!h) return false; h.leader = who; h.state = who ? 'led' : 'stand'; return true; }
  get horseStates() { return [...this.horses.values()].map((h) => ({ id: h.id, x: h.x, z: h.z, state: h.state, calm: h.calm })); }
  update(dt: number) {
    for (const h of this.horses.values()) {
      const goal = h.leader ? { x: this.player[0], z: this.player[2] + 2 } : h.lure;
      if (!goal) continue;
      const dx = goal.x - h.x, dz = goal.z - h.z, d = Math.hypot(dx, dz); if (d < 0.5) continue;
      const step = Math.min(d, 1.5 * dt); h.x += dx / d * step; h.z += dz / d * step; h.state = h.leader ? 'led' : 'walk';
    }
  }
}
function horseRig() {
  const sim = new HorseSim();
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } });
  const pos = sim.player;
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir: [0, 0, -1] }) });
  g.bindSim(sim as any);
  const step = (secs: number, each?: () => void) => { for (let t = 0; t < secs; t += 0.1) { sim.update(0.1); g.update(0.1); each?.(); } };
  return { sim, g, pos, step };
}

test('herding (pure): she walks away from the player, pauses at each cross street, and is done at the far corner', () => {
  const st = startHerd({ from: [0, 0], to: [0, -320] });
  const horse = { x: 0, z: -2, bolting: false }; const events: string[] = [];
  for (let t = 0; t < 600 && !st.done; t += 0.5) {
    const player = { x: horse.x, z: horse.z + 4 }; // always on her north side (behind her, +z)
    const r = stepHerd(st, horse, player, 0.5); events.push(...st.events);
    if (r.lure) { const dx = r.lure.x - horse.x, dz = r.lure.z - horse.z, d = Math.hypot(dx, dz); horse.x += dx / d * 0.75; horse.z += dz / d * 0.75; }
  }
  assert.ok(st.done, 'reached 33rd');
  assert.equal(events.filter((e) => e === 'corner').length, 3, 'three cross streets on the way');
  assert.deepEqual([events[0], events.at(-1)], ['start', 'done']);
  // a push from the side keeps her in the lane box
  const s2 = startHerd({ from: [0, 0], to: [0, -320] });
  const r2 = stepHerd(s2, { x: HERD.laneHalf - 1, z: -50, bolting: false }, { x: HERD.laneHalf - 5, z: -50 }, 0.5);
  assert.ok(r2.lure && Math.abs(r2.lure.x) <= HERD.laneHalf + 1e-9, 'soft wall: not past the lane edge');
  assert.equal(stepHerd(s2, { x: 0, z: -50, bolting: false }, { x: 0, z: -30 }, 0.5).lure, null, 'nobody near her: she idles');
});

test('the quest through the facade: herd her down Seventh, soothe her (with sugar 12 s, without 24 s), lead her home', () => {
  const { sim, g, pos, step } = horseRig();
  const id = g.bindHorse([0, -2])!;
  const lines: string[] = []; g.on('bark', (e: any) => { if (e.pool === 'horse') lines.push(e.line); });
  g.beginHerd({ from: [0, 0], to: [0, -160] });
  step(400, () => { const h = sim.horses.get(id)!; pos[0] = h.x; pos[2] = h.z + 4; });
  assert.equal(g.herdState()!.done, true);
  assert.ok(lines.includes('start') && lines.includes('corner') && lines.includes('done'), lines.join());

  // soothe without sugar: 24 s; a horn halves it
  g.beginSoothe();
  const h = sim.horses.get(id)!; pos[0] = h.x + 1; pos[2] = h.z;
  assert.equal(g.contextAction()!.kind, 'sootheHorse'); g.doContextAction();
  step(10);
  const before = g.sootheState()!.progress;
  sim.fire('honk', { x: h.x + 3, z: h.z });
  step(0.2);
  assert.ok(g.sootheState()!.progress < before * 0.6, 'a horn close by halves it');
  assert.equal(g.sootheState()!.seconds, 24, 'no sugar: twice as long');
  const s = horseRig(); s.g.inv.give('char.teddy_arce', 'item.sugar_cubes', 1); s.g.bindHorse([0, 0]); s.g.beginSoothe();
  assert.equal(s.g.sootheState()!.seconds, 12, 'with sugar');

  // lead: on the halter she follows; a sprint drops it; the context button takes it back
  g.leadHorse(true); step(5);
  const notes: string[] = []; g.on('notice', (e: any) => notes.push(e.kind));
  g.setContext({ sprinting: true, speed: 6 }); step(0.2); g.setContext({ sprinting: false, speed: 1 });
  assert.ok(notes.includes('leadDropped'));
  const hh = sim.horses.get(id)!; pos[0] = hh.x + 1; pos[2] = hh.z;
  assert.equal(g.contextAction()!.kind, 'takeHalter'); g.doContextAction();
  assert.equal(sim.horses.get(id)!.leader, 'player');
});

test("the pushboy's 'rack' line: the first time she passes within 4 m of a rack (before the 6 s fallback)", () => {
  const { sim, g, pos, step } = horseRig();
  const id = g.bindHorse([0, -2])!;
  g.setHorseRacks([[0, -6]]);
  const lines: { line: string; t: number }[] = []; let t = 0;
  g.on('bark', (e: any) => { if (e.pool === 'horse') lines.push({ line: e.line, t }); });
  g.beginHerd({ from: [0, 0], to: [0, -160] });
  step(5, () => { t += 0.1; const h = sim.horses.get(id)!; pos[0] = h.x; pos[2] = h.z + 4; });
  const rack = lines.find((l) => l.line === 'rack');
  assert.ok(rack && rack.t < 6, `rack at ${rack?.t}`);
});
