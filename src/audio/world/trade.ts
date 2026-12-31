/**
 * The street at work, each sound from the thing one sees:
 *  - racks and hand trucks (sim `racks()`, sim/freight.ts): casters rolling, louder with speed, a clack from each axle at every
 *    joint of the sidewalk, wire hangers shivering on a clothes rack; a hand truck let go stands silent;
 *  - theatre fronts (`setMarquees`, exteriors' marquees): the transformers' buzz and the flasher drum that makes the bulbs chase;
 *  - the flower market (`setMarket`, streets' flowerKit): pails set down, water, stems cut, paper, and buyers' talk while
 *    people stand there. Only while it is open.
 * One rolling voice for each of the two nearest racks within 28 m, two marquees within 30 m, one crowd voice.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { Voice } from '../core/voices';
import { driftSource, workletSource } from '../synth/live';
import { hyp } from '../core/hyp';
import { heightAt } from '../../shared/terrain';
import { Rng } from '../worklets/dsp';

export interface RackLike { id: number; kind: string; x: number; z: number; yaw: number; ped: number }
export interface TradeSim { racks?(): readonly RackLike[]; peds?: readonly { x: number; z: number }[] }
export interface MarqueeSpot { x: number; y: number; z: number; /** bulbs that chase */ chase?: boolean }
export interface MarketPlace { /** the rows of stalls, x1, z1, x2, z2 */ rows: readonly [number, number, number, number][]; open: (minutes: number) => boolean }

/** m between the joints of a sidewalk; between a rack's axles; what rolls */
const JOINT = 1.52, WHEELBASE: Record<string, number> = { garment_rack: 1.4, hand_truck_loaded: 0, hand_truck: 0 };
const NEAR = 28, MARQUEE_R = 30, MARKET_R = 32;
interface Rolling { v: Voice | null; x: number; z: number; sp: number; gone: number; way: number; seen: number; kind: string; at: Vec3 }

export class Trade {
  private sim: TradeSim | null = null; private rolling = new Map<number, Rolling>(); private rng = new Rng(9091); private frame = 0;
  private marquees: readonly MarqueeSpot[] = []; private lit: (minutes: number) => boolean = () => true; private buzz = new Map<MarqueeSpot, Voice>(); private slow = 0;
  private market: MarketPlace | null = null; private talk: { v: Voice; node: AudioWorkletNode | null; at: Vec3 } | null = null; private stall: Vec3 = [0, 0, 0]; private crowd = 0; private inMarket = false;
  stats = { racks: 0, joints: 0, marquees: 0, market: 0 };
  constructor(private env: Env) {}
  bindSim(sim: TradeSim) { this.sim = sim; }
  setMarquees(list: readonly MarqueeSpot[], lit: (minutes: number) => boolean) { for (const v of this.buzz.values()) v.stop(0.3); this.buzz.clear(); this.marquees = list; this.lit = lit; }
  setMarket(m: MarketPlace | null) { this.market = m; }

  private wantedAt = -1e9;
  /** One of them is close (or was, half a minute ago): the bank keeps their sounds. */
  get near() { return this.env.ctx.currentTime - this.wantedAt < 30; }
  private want(): boolean { this.wantedAt = this.env.ctx.currentTime; if (this.env.bank.groupsLoaded.has('trade')) return true; void this.env.bank.loadGroup('trade'); return false; }

  update(dt: number) {
    const env = this.env, L = env.vm.listener.position; this.frame++;
    this.rackSounds(dt, L);
    if ((this.slow -= dt) <= 0) { this.slow = 0.25; this.marqueeSounds(L); this.findStall(L); }
    if (this.inMarket) this.marketSounds(dt);
  }

  private rackSounds(dt: number, L: Vec3) {
    const list = this.env.interior ? undefined : this.sim?.racks?.(); if (!list?.length && !this.rolling.size) return;
    const env = this.env; let a = Infinity, b = Infinity; // the two nearest distances
    for (const r of list ?? []) { if (!(r.kind in WHEELBASE)) continue; const d = hyp(r.x - L[0], r.z - L[2]); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    for (const r of list ?? []) {
      const base = WHEELBASE[r.kind]; if (base === undefined) continue; const d = hyp(r.x - L[0], r.z - L[2]); if (d > NEAR || d > b) continue;
      if (!this.want()) return;
      let q = this.rolling.get(r.id); if (!q) { q = { v: null, x: r.x, z: r.z, sp: 0, gone: 0, way: this.rng.range(0, JOINT), seen: 0, kind: r.kind, at: [r.x, 0, r.z] }; this.rolling.set(r.id, q); this.stats.racks++; }
      const step = hyp(r.x - q.x, r.z - q.z); q.x = r.x; q.z = r.z; q.seen = this.frame; q.kind = r.kind; q.at[0] = r.x; q.at[1] = heightAt(r.x, r.z) + 0.25; q.at[2] = r.z;
      if (step > 3 || dt <= 0) continue; q.sp += (step / dt - q.sp) * Math.min(1, dt * 8);
      const k = Math.min(1, q.sp / 1.4), at = q.at, clothes = r.kind === 'garment_rack', loaded = r.kind === 'hand_truck_loaded';
      if (k > 0.1 && !q.v) { const buf = env.bank.get('trade.roll'); if (buf) q.v = env.vm.play({ name: 'trade.roll', bus: 'sfx', category: 'emitter', priority: 4, loop: true, gain: 0, occlude: true, at: () => at, build: (ctx) => driftSource(ctx, buf, clothes ? 1.2 : 0.55) }); }
      q.v?.setGain((clothes ? 1.2 : 1.1) * k * env.bank.gainOf('trade.roll'));
      const was = q.way; q.way += step;
      for (const axle of base ? [0, base] : [0]) if (Math.floor((q.way + axle) / JOINT) > Math.floor((was + axle) / JOINT)) { this.stats.joints++; env.oneShot(clothes ? 'trade.rack' : 'trade.truck', { category: 'emitter', at: [at[0], at[1], at[2]], gain: (clothes ? 1.4 : loaded ? 1.6 : 1.2) * (0.4 + 0.6 * k) * this.rng.range(0.75, 1.1), rate: this.rng.range(0.93, 1.07) * (loaded ? 0.85 : 1), priority: 4 }); }
    }
    for (const [id, q] of this.rolling) if (q.seen !== this.frame) { q.v?.stop(0.25); this.rolling.delete(id); }
  }

  private marqueeSounds(L: Vec3) {
    const env = this.env, on = !env.interior && this.marquees.length > 0 && this.lit(env.clock.minutes); let best: MarqueeSpot | null = null, next: MarqueeSpot | null = null, bd = MARQUEE_R, nd = MARQUEE_R;
    if (on) for (const m of this.marquees) { const d = hyp(m.x - L[0], m.z - L[2]); if (d < bd) { next = best; nd = bd; best = m; bd = d; } else if (d < nd) { next = m; nd = d; } }
    if (best) this.want();
    for (const [m, v] of this.buzz) if ((m !== best && m !== next) || env.power(m.x, m.z) === 'off') { v.stop(0.4); this.buzz.delete(m); }
    for (const m of [best, next]) if (m && !this.buzz.has(m) && env.power(m.x, m.z) !== 'off') {
      if (!this.want()) return;
      const buf = env.bank.get(m.chase === false ? 'trade.neon' : 'trade.marquee'); if (!buf) return; this.stats.marquees++;
      this.buzz.set(m, env.vm.play({ name: 'trade.marquee', bus: 'ambience', category: 'emitter', priority: 3, loop: true, gain: 0.5, occlude: true, at: [m.x, heightAt(m.x, m.z) + m.y, m.z], build: (ctx) => driftSource(ctx, buf, 0.97 + ((m.x * 7.3 + m.z * 3.1) % 1 + 1) % 1 * 0.06) }));
    }
  }

  /** The stall nearest the listener, and how many people stand about it. */
  private findStall(L: Vec3) {
    const m = this.market, env = this.env; let d = MARKET_R; this.inMarket = false;
    if (m && !env.interior && m.open(env.clock.minutes)) for (const [x1, z1, x2, z2] of m.rows) { const l2 = (x2 - x1) ** 2 + (z2 - z1) ** 2 || 1, u = Math.max(0, Math.min(1, ((L[0] - x1) * (x2 - x1) + (L[2] - z1) * (z2 - z1)) / l2)), x = x1 + (x2 - x1) * u, z = z1 + (z2 - z1) * u, q = hyp(x - L[0], z - L[2]); if (q < d) { d = q; this.stall[0] = x; this.stall[2] = z; this.inMarket = true; } }
    if (this.inMarket) { this.stall[1] = heightAt(this.stall[0], this.stall[2]) + 1.5; this.crowd = 0; for (const p of this.sim?.peds ?? []) if (hyp(p.x - this.stall[0], p.z - this.stall[2]) < 16) this.crowd++; this.want(); }
    else if (this.talk) { this.talk.v.stop(1); this.talk = null; }
  }
  private marketSounds(dt: number) {
    const env = this.env, r = this.rng, s = this.stall, busy = Math.min(1, this.crowd / 6), chance = (perSecond: number) => r.next() < perSecond * dt; if (!this.crowd) { this.talk?.v.setGain(0); return; } // nobody there to handle anything
    const by = (h: number): Vec3 => [s[0] + r.range(-9, 9), s[1] - 1.5 + h, s[2] + r.range(-0.8, 0.8)], one = (fam: string, gain: number, h: number, lo = 0.92, hi = 1.08) => { env.oneShot(fam, { category: 'emitter', at: by(h), gain: gain * 5, rate: r.range(lo, hi), priority: 4 }); this.stats.market++; };
    if (chance(0.22 * (0.3 + busy))) one('trade.pail', 0.4, 0.2); if (chance(0.12 * (0.3 + busy))) one('trade.pour', 0.35, 0.4); if (chance(0.35 * (0.3 + busy))) one('trade.snip', 0.22, 1); if (chance(0.18 * (0.3 + busy))) one('paper.crumple', 0.25, 1, 0.8, 1.05);
    if (!this.talk && this.crowd >= 2) { const t = { v: null as unknown as Voice, node: null as AudioWorkletNode | null, at: [...s] as Vec3 }; t.v = env.vm.play({ name: 'trade.talk', bus: 'ambience', category: 'crowd', priority: 4, loop: true, gain: 0, at: () => t.at, occlude: true, wet: 1.1, build: (ctx) => { const w = workletSource(ctx, 't74-walla', 2, { seed: 77, talkers: 4 }); t.node = w.node; return w.graph; } }); this.talk = t; }
    if (this.talk) { const t = this.talk; for (let i = 0; i < 3; i++) t.at[i] += (s[i] - t.at[i]) * Math.min(1, dt); t.v.setGain(this.crowd >= 2 ? 1.6 + 1.2 * busy : 0); t.node?.parameters.get('density')?.setTargetAtTime(0.25 + 0.45 * busy, env.ctx.currentTime, 0.5); t.node?.parameters.get('excite')?.setTargetAtTime(0.35, env.ctx.currentTime, 0.5); }
  }
  dispose() { for (const v of this.buzz.values()) v.stop(0.1); this.buzz.clear(); for (const q of this.rolling.values()) q.v?.stop(0.1); this.rolling.clear(); this.talk?.v.stop(0.1); this.talk = null; }
}
