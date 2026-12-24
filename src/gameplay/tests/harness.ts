import { Gameplay } from '../index';
import { StandInSim } from '../testing/StandInSim';
import { Rng } from '../core/rng';
import type { V3 } from '../core/vec';

/** Headless rig: Gameplay + stand-in sim + a movable player. */
export function rig(lead = 'char.teddy_arce', opts: { quality?: 'low' | 'high'; armed?: boolean } = {}) {
  const g = new Gameplay({ quality: opts.quality ?? 'high', strict: true, content: { items: null, shops: null, weapons: null } });
  const sim = new StandInSim(new Rng(99));
  const pos: V3 = [0, 0, 0];
  const dir: V3 = [0, 0, -1];
  g.bindPlayer({ id: 'player', lead, position: () => pos, aim: () => ({ origin: [pos[0], pos[1] + 1.55, pos[2]], dir }) });
  g.bindSim(sim);
  // Teddy starts a new game unarmed (narrative canon: his revolver comes back in M7); the combat tests arm him as
  // the old default did: the service revolver and 24 rounds
  if (lead === 'char.teddy_arce' && opts.armed !== false && g.reg.items.has('item.service')) { g.inv.give(lead, 'item.service', 1); if (g.reg.items.has('item.ammo_38')) g.inv.give(lead, 'item.ammo_38', 24); const w = g.reg.weapon('weapon.service'); g.inv.ensure(lead).loaded.set(w.id, w.magazine ?? 6); }
  const events: { t: number; type: string; e: any }[] = [];
  for (const k of ['wasted', 'arrested', 'crimeWitnessed', 'reportFiled', 'shot', 'hit', 'propBroken', 'witness', 'police', 'radio', 'bark', 'notice', 'melee'] as const) g.on(k, (e) => events.push({ t: g.now, type: k, e }));
  const step = (secs: number, dt = 1 / 30, each?: () => void) => { for (let t = 0; t < secs - 1e-9; t += dt) { sim.update(dt); g.update(dt); each?.(); } };
  const until = (pred: () => boolean, max = 600, dt = 1 / 30) => { for (let t = 0; t < max; t += dt) { sim.update(dt); g.update(dt); if (pred()) return t; } return -1; };
  const has = (type: string, kind?: string) => events.some((x) => x.type === type && (!kind || x.e.kind === kind));
  return { g, sim, pos, dir, events, step, until, has };
}
