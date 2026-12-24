/**
 * What happens to a car, from the vehicles stream's own events (src/vehicles/Vehicle.ts): crashes by the speed lost and
 * by what was hit, glass and lamps, tyres, parts coming off, scrapes, the starter and stalls, a smashed window.
 *
 * A crash is layers, each with its own slope against the speed change dv (m/s): a parking tap (1 m/s) is a bumper's
 * knock; at 5 m/s the shells thud and panels start to fold; past 10 the folding is most of it and pieces land after.
 * Broken glass and lamps come from the car's own component events, never guessed from the speed.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import { Rng } from '../worklets/dsp';

type P3 = { x: number; y: number; z: number } | Vec3 | undefined | null;
const vec = (p: P3, or: Vec3): Vec3 => !p ? or : Array.isArray(p) ? p : typeof p.x === 'number' ? [p.x, p.y, p.z] : or;
const ramp = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));

export class CarEvents {
  private rng = new Rng(4711); private last = new Map<string, number>();
  stats = { crashes: 0, glass: 0, lamps: 0, tyres: 0, parts: 0, scrapes: 0, cranks: 0, stalls: 0 };
  constructor(private env: Env) {}

  private one(fam: string, at: Vec3, gain: number, o: { rate?: number; delay?: number; priority?: number } = {}) { if (gain > 0.01) this.env.oneShot(fam, { category: 'impact', at, gain, priority: o.priority ?? 7, rate: (o.rate ?? 1) * this.rng.range(0.95, 1.05), delay: o.delay }); }
  /** At most one of `key` per `s` seconds (a crash's own burst of component events is one sound each, not twenty). */
  private once(key: string, s: number) { const t = this.env.ctx.currentTime; if (t - (this.last.get(key) ?? -99) < s) return false; if (this.last.size > 300) this.last.clear(); this.last.set(key, t); return true; }

  /** `dv`: speed change (m/s). `car`: another car was hit (else a wall, a pole, the ground). `ownGlass`: no component events will follow (the sim's traffic). */
  crash(at: Vec3, dv: number, car: boolean, ownGlass = false) {
    if (dv < 0.4) return; this.stats.crashes++;
    const soft = 1 - ramp(dv, 1.5, 5), body = ramp(dv, 1, 9) ** 0.6, fold = ramp(dv, 4, 13) ** 0.8, big = ramp(dv, 6, 16), K = 1 + 2 * ramp(dv, 2, 18); // a wreck stops the street
    this.one('impact.fender', at, 0.55 * ramp(dv, 0.2, 3) * (0.35 + 0.65 * soft), { rate: 1.12 - 0.2 * body });
    this.one('crash.thud', at, K * body * (car ? 1 : 0.75), { rate: (1.2 - 0.4 * ramp(dv, 1, 14)) * (car ? 1 : 0.82), priority: 8 });
    this.one('crash.crumple', at, K * 0.95 * fold * (car ? 1 : 0.7), { rate: (1.12 - 0.27 * fold) * (car ? 1 : 0.88), delay: 0.006, priority: 8 });
    if (!car && dv > 1.2) { this.one('impact.brick', at, K * (0.5 + 0.9 * ramp(dv, 1.2, 10)), { rate: 0.62 }); this.one('impact.dirt', at, K * 0.6 * ramp(dv, 1.2, 10), { rate: 0.8, delay: 0.05 }); } // masonry or a pole's footing gives a little
    if (dv > 5) this.one('crash.debris', at, K * (0.2 + 0.25 * big), { delay: 0.1 });
    if (ownGlass && dv > 7) this.one('glass', at, 0.35 + 0.35 * big, { delay: 0.03 });
  }
  impact(id: string, e: { speedChange?: number; impulse?: number; speed?: number; point?: P3; position?: P3; otherVehicleId?: string | null }, at: Vec3) {
    const dv = e?.speedChange ?? (e?.impulse !== undefined ? e.impulse / 1500 : (e?.speed ?? 3) * 0.6); void id; this.crash(vec(e?.point ?? e?.position, at), dv, !!e?.otherVehicleId);
  }
  component(id: string, e: { kind: string; detail: string; point?: P3 }, at: Vec3) {
    const p = vec(e.point, at);
    if (e.kind === 'glass') { this.stats.glass++; if (/shattered/.test(e.detail)) { if (this.once(id + 'glass', 0.12)) this.one('glass', p, 0.6, { delay: 0.02 }); } else if (this.once(id + 'crack', 0.15)) this.one('crash.crack', p, 0.5); }
    else if (e.kind === 'lamp') { this.stats.lamps++; if (this.once(id + 'lamp', 0.1)) this.one('crash.lamp', p, 0.45); }
    else if (e.kind === 'tyre') { this.stats.tyres++; if (/^wheelOff/.test(e.detail)) { this.one('impact.metal', p, 0.7, { rate: 0.7 }); this.one('crash.scrape', p, 0.6, { rate: 0.8, delay: 0.1 }); } else this.one('tyre.burst', p, 0.9, { priority: 8 }); }
    else if (e.kind === 'part') { if (/^scuff/.test(e.detail)) { this.stats.scrapes++; if (this.once(id + 'scuff', 0.35)) this.one('crash.scrape', p, 0.45); } else if (/^roofCrush/.test(e.detail)) { if (this.once(id + 'roof', 0.4)) this.one('crash.crumple', p, 0.8, { rate: 0.8 }); } else { this.stats.parts++; if (this.once(id + 'part', 0.12)) this.one('impact.metal', p, 0.5, { rate: 0.85, delay: this.rng.range(0.15, 0.45) }); } }
  }
  engine(e: { type: string }, at: Vec3) {
    if (e.type === 'crank') { this.stats.cranks++; this.env.oneShot('engine.crank', { category: 'vehicle', at, gain: 0.13, priority: 7, rate: this.rng.range(0.96, 1.04) }); }
    else if (e.type === 'stall' || e.type === 'vapourLock') { this.stats.stalls++; this.env.oneShot('engine.stall', { category: 'vehicle', at, gain: 0.5, priority: 7 }); }
    else if (e.type === 'backfire') this.env.oneShot('exhaust.pop', { category: 'vehicle', at, gain: 0.8, priority: 7, rate: 0.85 });
    else if (e.type === 'steam') this.env.oneShot('air.hiss', { category: 'vehicle', at, gain: 0.35, priority: 5, rate: 0.6 });
  }
  theft(e: { kind: string; position?: P3 }, at: Vec3) {
    const p = vec(e.position, at); if (e.kind === 'windowSmash') this.one('glass', p, 0.8, { priority: 8 }); else if (e.kind === 'lock' || e.kind === 'unlock') this.env.oneShot('flasher.on', { category: 'footstep', at: p, gain: 0.5, rate: 0.7 }); else if (e.kind === 'slimJim') this.one('crash.scrape', p, 0.08, { rate: 1.5 });
  }
}
