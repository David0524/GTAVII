/**
 * Small wonders that are only heard (narrative/WONDERS.md, content/wonders.json; oversight 24 Dec). Never marked, never explained, nobody waits
 * for the player. Hours are the game's, which run thirty times as fast: they say when one may start; the sound then plays at a natural speed.
 *  - clocks: 16 the bronze smiths' bell at Herald Square (every hour, 8 to 22), 36 the insurance tower over Madison Square (every quarter, 21 to 2,
 *    clear nights: one stroke a second, 1 to 4, then on the hour 1.5 s of quiet and the hour, a stroke every 1.3 s; exteriors' lantern flashes with it);
 *  - places: 11 buttons poured into a tin scale, 13 sewing machines under W 35th St, silent from 12:00 to 12:45;
 *  - moments, 20 minutes of play apart: 10 the grinder's hand bell, far off first; 32 a saxophone in a third-floor window, eight bars, wrong in the
 *    same place every time (right once, on August 28; after that evening the window is dark);
 *  - 26 the shop fans dying one after another when the power fails; 20 a pay phone rings eight times (`payPhone`, for whoever stages the stranger).
 * A mission line, a chase, gunfire: a moment does not start, and one under way fades out.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { Voice } from '../core/voices';
import { bufferSource, driftSource } from '../synth/live';
import { hyp } from '../core/hyp';
import { heightAt } from '../../shared/terrain';
import { Rng } from '../worklets/dsp';
import { setTimeoutAudio } from './ambience';

/** Days since 1970 of 'YYYY-MM-DD': wonders come every so many days, by the date, so a saved game hears the same ones. */
export const dayOf = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
export const hasDay = (date: string, every: number, seed: number) => (dayOf(date) + seed) % every === 0;
/** Strokes at a quarter: seconds from the quarter, and which of the four bells (0 low .. 3 high; 4: the hour bell). */
export function quarterStrokes(minutes: number): { t: number; bell: number }[] {
  const q = Math.round((((minutes % 1440) + 1440) % 1440) / 15) % 96, n = q % 4 || 4, TUNE = [[2], [2, 1], [3, 1, 2], [1, 3, 2, 0]][n - 1], out = TUNE.map((bell, i) => ({ t: i, bell }));
  if (n === 4) { const h = (q / 4) % 12 || 12; for (let k = 0; k < h; k++) out.push({ t: 4 + 1.5 + k * 1.3, bell: 4 }); }
  return out;
}
export function saxOn(date: string): 'wrong' | 'right' | null { return date < '1974-08-28' ? 'wrong' : date === '1974-08-28' ? 'right' : null; }

const GAP = 20 * 60; // seconds of play between two moments
export class Wonders {
  private rng = new Rng(1974); private at: Record<string, Vec3 | null> = {}; private last = -1; private lastMoment = -1e9; private slow = 0; private playing: Voice[] = []; private done = new Set<string>();
  private sewing: Voice | null = null; private nextButtons = 0; private wantedAt = -1e9;
  stats = { bells: 0, quarters: 0, fans: 0, moments: [] as string[], phone: 0, buttons: 0 };
  /** Something else has the player: no moment starts, one under way fades. */
  busy: () => boolean = () => false;
  constructor(private env: Env) {
    const P = env.geo.intersections, corner = (a: RegExp, b: RegExp, dx = 0, dz = 0, y = 2): Vec3 | null => { const q = P.find((c) => (a.test(c.a) && b.test(c.b)) || (a.test(c.b) && b.test(c.a))); return q ? [q.x + dx, heightAt(q.x + dx, q.z + dz) + y, q.z + dz] : null; };
    this.at = {
      smiths: corner(/^Broadway/, /^West 3[45]th/, 12, 10, 9), tower: corner(/^Madison Avenue/, /24th/, 25, 5, 160), buttons: corner(/^(6th Avenue|Avenue of the)/, /^West 38th/, -22, -9, 1.6),
      grinder: corner(/^8th Avenue/, /^West 38th/, 14, 6, 1.4), sax: corner(/^Broadway/, /^West 28th/, 16, -12, 10), sew: null,
    };
    const a = corner(/^7th Avenue/, /^West 35th/), b = corner(/^8th Avenue/, /^West 35th/); if (a && b) { const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2 - 7; this.at.sew = [x, heightAt(x, z) - 0.6, z]; }
  }
  get near() { return this.env.ctx.currentTime - this.wantedAt < 60; }
  private want(): boolean { this.wantedAt = this.env.ctx.currentTime; if (this.env.bank.groupsLoaded.has('wonders')) return true; void this.env.bank.loadGroup('wonders'); return false; }
  private d(p: Vec3 | null) { const l = this.env.vm.listener.position; return p ? hyp(p[0] - l[0], p[2] - l[2]) : Infinity; }

  update(dt: number) {
    if (!this.env.live || (this.slow -= dt) > 0) return; this.slow = 0.1; const env = this.env, m = env.clock.minutes, dry = env.weather.rain < 0.05, was = this.last; this.last = m;
    // a clock that passed the quarter since the last look (not a jump: loading a save or a wait strikes nothing)
    const crossed = (step: number) => was >= 0 && (m - was + 1440) % 1440 < 10 && Math.floor(m / step) !== Math.floor(was / step);
    if (this.d(this.at.smiths) < 220) { const ready = this.want(); if (ready && crossed(60) && m >= 8 * 60 && m < 22 * 60 + 10) this.hour(this.at.smiths!, Math.floor(m / 60) % 12 || 12); }
    if (this.d(this.at.tower) < 320 && dry && (m >= 21 * 60 - 5 || m < 2 * 60 + 5)) { const ready = this.want(); if (ready && crossed(15)) { this.stats.quarters++; for (const s of quarterStrokes(Math.floor(m / 15) * 15)) env.oneShot('wonder.bell', { category: 'siren', gain: s.bell === 4 ? 14 : 10, rate: [0.94, 1.12, 1.26, 1.5, 0.63][s.bell], at: this.at.tower!, delay: 0.05 + s.t, priority: 6, occlude: false, wet: 1.6 }); } }
    this.buttons(m); this.sew(m);
    if (this.playing.length && this.busy()) { for (const v of this.playing) v.stop(1.5); this.playing = []; }
    const now = env.ctx.currentTime; if (now - this.lastMoment < GAP || this.busy() || env.interior) return;
    if (dry && this.d(this.at.sax) < 90 && m >= 20 * 60 && m < 20 * 60 + 40) this.sax(now); else if (!this.scenes && dry && this.d(this.at.grinder) < 120 && m >= 10 * 60 + 50 && m < 11.5 * 60 && hasDay(env.clock.date, 7, 3) && env.clock.weekday !== 0) this.grinder(now);
  }

  private scenes = false; private ringing: (() => void) | null = null; private sim: unknown = null;
  /**
   * sim stages narrative's small scenes (`scene` events). The bell at Herald Square and the tower are on their own clocks here, so those cues need nothing.
   * The pay phone rings until somebody lifts it or the scene ends; who answers says narrative's one line. The grinder's bell waits for his truck (sceneReady is its owner's).
   */
  bindSim(sim: { on(type: string, cb: (e: any) => void): void; sceneReady?(id: string, on?: boolean): void }, say: (text: string, at: Vec3, ped: number) => void) {
    if (this.sim === sim) return; this.sim = sim; if (!sim.sceneReady) return; this.scenes = true; sim.sceneReady('wonder.bronze_smiths');
    sim.on('scene', (e: { id: string; phase: string; cue?: string; ped?: number; line?: string; x: number; z: number }) => {
      const at: Vec3 = [e.x, heightAt(e.x, e.z) + 1.4, e.z], hush = () => { this.ringing?.(); this.ringing = null; }, click = (rate: number) => this.env.oneShot('phone.hook', { category: 'emitter', gain: 0.5, at, rate, priority: 5 });
      if (e.phase === 'end') { if (e.id === 'wonder.pay_phone') hush(); return; } if (e.phase !== 'cue') return;
      switch (e.cue) {
        case 'ring': { hush(); const p = this.payPhone(at, 40); this.ringing = p.answered; break; }
        case 'pickUp': hush(); click(1.1); break; case 'hangUp': click(0.9); break;
        case 'line': if (e.line) say(e.line, [e.x, at[1] + 0.2, e.z], e.ped ?? -1); break;
        case 'handBell': this.stats.moments.push('grinder'); if (this.want()) for (let k = 0; k < 5; k++) this.env.oneShot('wonder.handbell', { category: 'siren', gain: 2.2, rate: k % 2 ? 1.02 : 1, at, delay: k * 0.34, priority: 5, wet: 1.2 }); break;
      }
    });
  }
  private hour(at: Vec3, n: number) { this.stats.bells++; for (let k = 0; k < n; k++) this.env.oneShot('wonder.bell', { category: 'siren', gain: 1.1, rate: 0.5 * this.rng.range(0.998, 1.002), at, delay: 0.05 + k * 2.6, priority: 6, occlude: false, wet: 1.4 }); }
  private sax(now: number) {
    const which = saxOn(this.env.clock.date), key = `sax ${this.env.clock.date}`; if (!which || this.done.has(key) || !hasDay(this.env.clock.date, which === 'right' ? 1 : 2, dayOf('1974-08-28')) || this.env.power(this.at.sax![0], this.at.sax![2]) === 'off') return;
    if (!this.want()) return; const fam = `wonder.sax.${which}`, buf = this.env.bank.get(fam, 0); if (!buf) return;
    this.done.add(key); this.lastMoment = now; this.stats.moments.push(fam); const at = this.at.sax!; this.playing = [this.env.vm.play({ name: fam, bus: 'ambience', category: 'radio', priority: 6, gain: 1.5, at, occlude: true, wet: 1.6, duration: buf.duration, build: (ctx) => bufferSource(ctx, buf, { lp: 3200 }) })];
  }
  /** A hand bell somewhere past the corner, coming nearer: five rings each time, then it stops. The truck and the wheel come with vehicles and sim. */
  private grinder(now: number) {
    const key = `grinder ${this.env.clock.date}`; if (this.done.has(key) || !this.want()) return; this.done.add(key); this.lastMoment = now; this.stats.moments.push('grinder'); const g = this.at.grinder!;
    [140, 95, 55, 25, 0].forEach((off, pass) => setTimeoutAudio(this.env, pass * 11, () => { if (this.busy()) return; for (let k = 0; k < 5; k++) this.env.oneShot('wonder.handbell', { category: 'siren', gain: 2.2, rate: k % 2 ? 1.02 : 1, at: [g[0] - off, g[1], g[2]], delay: k * 0.34 + this.rng.range(0, 0.03), priority: 5, wet: 1.3 }); }));
  }
  private buttons(m: number) {
    const now = this.env.ctx.currentTime; if (now < this.nextButtons || m < 9.5 * 60 || m > 17 * 60 || this.env.clock.weekday === 0 || !hasDay(this.env.clock.date, 2, 0) || this.d(this.at.buttons) > 28 || !this.want()) return;
    this.nextButtons = now + this.rng.range(45, 110); this.stats.buttons++; this.env.oneShot('wonder.buttons', { category: 'emitter', gain: 0.8, at: this.at.buttons!, rate: this.rng.range(0.95, 1.05), priority: 4 });
  }
  /** Through a cellar grate. At noon it stops all at once. */
  private sew(m: number) {
    const on = m >= 8 * 60 && m < 17 * 60 && !(m >= 12 * 60 && m < 12 * 60 + 45) && this.env.clock.weekday % 6 !== 0 && this.d(this.at.sew) < 34 && !this.env.interior && this.env.power(this.at.sew![0], this.at.sew![2]) !== 'off';
    if (!on) { if (this.sewing) { this.sewing.stop(this.d(this.at.sew) < 34 ? 0.08 : 0.8); this.sewing = null; } return; }
    if (!this.sewing && this.want()) { const buf = this.env.bank.get('wonder.sewing', 0); if (buf) this.sewing = this.env.vm.play({ name: 'wonder.sewing', bus: 'ambience', category: 'emitter', priority: 4, loop: true, gain: 0.7, at: this.at.sew!, occlude: false, build: (ctx) => driftSource(ctx, buf) }); }
  }
  /** The power fails: up to eight shop fans along this street wind down, each on its own falling note. */
  powerFailed() {
    const env = this.env, L = env.vm.listener.position, c = env.canyon.state; if (env.interior || c.kind === 'open' || c.kind === 'park' || !this.want()) return; this.stats.fans++;
    for (let k = 0; k < 8; k++) { const along = (k % 2 ? 1 : -1) * (5 + k * 5.5), side = k % 4 < 2 ? 1 : -1, w = Math.max(5, Math.min(c.width / 2 - 1, 12)), x = L[0] + c.ax * along - c.az * w * side, z = L[2] + c.az * along + c.ax * w * side; env.oneShot('wonder.fan', { category: 'emitter', gain: 0.9, rate: [1, 0.84, 1.19, 0.94, 1.33, 0.75, 1.06, 1.26][k], at: [x, heightAt(x, z) + 2.6, z], delay: 0.2 + k * 0.75 + this.rng.range(0, 0.35), priority: 5 }); }
  }
  /** Pay phone: eight rings, two seconds each and four apart (the American pattern). `answered()` stops it at once. */
  private phoneT = -1e9; get phoneOn() { return this.env.ctx.currentTime - this.phoneT < 60; }
  payPhone(at: Vec3, rings = 8): { seconds: number; answered(): void } {
    this.stats.phone++; this.phoneT = this.env.ctx.currentTime + rings * 6 - 40; let live = true; const vs: (Voice | null)[] = []; for (let k = 0; k < rings; k++) setTimeoutAudio(this.env, k * 6, () => { if (live) vs.push(this.env.oneShot('phone.ring', { category: 'emitter', gain: 0.8, at, priority: 6 })); });
    if (!this.env.bank.groupsLoaded.has('interior')) void this.env.bank.loadGroup('interior'); return { seconds: rings * 6 - 4, answered: () => { live = false; for (const v of vs) v?.stop(0.03); } };
  }
  dispose() { this.ringing?.(); this.sewing?.stop(0.1); for (const v of this.playing) v.stop(0.1); }
}
