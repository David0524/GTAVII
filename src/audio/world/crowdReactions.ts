/**
 * Sidewalk reactions from the sim (sim 66e9453, src/sim/bump.ts and peds.ts):
 *  - `pedBumped {kind: brush|stumble|knockdown, response: angry|frightened|annoyed|none, x, z, dirX, dirZ, archetype}`:
 *    body foley by kind (a coat brush, a stumble's scuffs, a fall onto the pavement), and a line from the
 *    pedestrian's own bark pool (archetype -> `barks` in content/npc_archetypes), context `collision`, picked by
 *    response (angry -> angry; annoyed -> annoyed/brisk; frightened -> startled/hurt/worried/scared).
 *  - `pedGotUp {x, z}`: cloth and two scuffs.
 *  - `litter {x, z}`: a wrapper crumpled and dropped.
 *  - `monteScatter {x, z}`: after the lookout's shout (vendors.ts), the crew's running feet fanning out.
 * Everything is within earshot only (bumps 25 m, litter 12 m) and throttled so a crowd crush isn't a chorus.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { Footsteps } from './footsteps';
import { setTimeoutAudio } from './ambience';
import { hyp } from '../core/hyp';
import { dayPart } from './dayPart';
import type { ShotStreet } from './shotStreet';

type BarkFn = (pool: string, context: string, at: () => Vec3, emotions?: readonly string[], who?: string) => Promise<boolean>;
const BY_RESPONSE: Record<string, readonly string[]> = { angry: ['angry'], annoyed: ['annoyed', 'brisk'], frightened: ['startled', 'hurt', 'worried', 'scared'] };
/** Seconds between bump lines, city-wide. */
const LINE_GAP = 3;

export class CrowdReactions {
  private poolOf = new Map<string, Promise<string | null>>();
  private shouts: number[] = []; private lastLine = -1e9; private lastAmbient = -1e9; private lastDoor = -1e9;
  contentEnabled = true;
  ground: (x: number, z: number) => number = () => 0;
  stats = { bumps: 0, lines: 0, gotUp: 0, litter: 0, scatters: 0, greets: 0, ambient: 0, daily: 0, reacts: 0, screams: 0, gasps: 0, indoors: 0, doors: 0 };
  /** true a woman, false a man, null: not known (AudioSystem.womanOf). */
  womanOf: (id: number) => boolean | null = () => null;
  street: ShotStreet | null = null;

  constructor(private env: Env, private steps: () => Footsteps | null, private bark: BarkFn, private baseUrl: string) {}

  private sim: unknown = null;
  bindSim(sim: { on(type: string, cb: (e: any) => void): void }) {
    if (this.sim === sim) return; this.sim = sim;
    sim.on('pedBumped', (e) => this.bumped(e));
    // Pedestrians who remember the player (sim 39af2cb, memory.ts): a line from their own pool, by context.
    sim.on('pedReacts', (e: { id: number; act: string; x: number; z: number }) => this.cry(e));
    sim.on('pedGreets', (e: { pool?: string; context?: string; x: number; z: number; ambient?: boolean }) => this.greet(e));
    sim.on('pedGotUp', (e) => { if (!this.near(e, 25)) return; this.stats.gotUp++; const p = this.at(e, 0.6); this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.35, priority: 3 }); this.scuffs(p, 2, 0.5); });
    sim.on('litter', (e) => { if (!this.near(e, 12)) return; this.stats.litter++; this.env.oneShot('paper.crumple', { category: 'footstep', at: this.at(e, 0.3), gain: 0.3, rate: this.env.rng.range(0.9, 1.15), priority: 2 }); });
    sim.on('monteScatter', (e) => { if (!this.near(e, 40)) return; this.stats.scatters++; this.scatter(e.x, e.z); });
  }

  private near(e: { x?: number; z?: number }, r: number) {
    if (typeof e?.x !== 'number' || typeof e?.z !== 'number') return false;
    const l = this.env.vm.listener.position; return hyp(e.x - l[0], e.z - l[2]) < r;
  }
  private at(e: { x: number; z: number }, h: number): Vec3 { return [e.x, this.ground(e.x, e.z) + h, e.z]; }

  /**
   * `byPlayer` (sim 554d254: every pedBumped is player contact today and carries `byPlayer: true` and `by: 'player'`; ped-on-ped brushes, if added, will say false): lines aimed
   * at the player are never dropped for brushes, carry 35 m and only wait 1 s, not the 3 s ambient gap.
   */
  private bumped(e: { kind?: string; response?: string; x: number; z: number; archetype?: string; byPlayer?: boolean; by?: string }) {
    const player = e.byPlayer === true || e.by === 'player';
    if (!this.near(e, player ? 35 : 25)) return; this.stats.bumps++;
    const p = this.at(e, 1.0), r = this.env.rng;
    if (e.kind === 'knockdown') { this.env.oneShot('foley.land', { category: 'footstep', at: this.at(e, 0.2), gain: 0.55, rate: 0.95, priority: 5 }); this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.45, priority: 4 }); }
    else if (e.kind === 'stumble') { this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.35, priority: 4 }); this.scuffs(p, 3, 0.75); }
    else this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.22, rate: r.range(1.0, 1.2), priority: 3 });
    const emotions = BY_RESPONSE[e.response ?? 'none']; if (!emotions || !e.archetype) return;
    const now = this.env.ctx.currentTime; if (now - this.lastLine < (player ? 1 : LINE_GAP) || (!player && e.kind === 'brush' && r.next() < 0.5)) return;
    this.lastLine = now;
    const head: Vec3 = [e.x, this.ground(e.x, e.z) + (e.kind === 'knockdown' ? 0.5 : 1.6), e.z];
    void this.poolFor(e.archetype).then(async (pool) => {
      if (!pool) return;
      // Prefer a line that matches the response; any collision line from their pool beats silence.
      // Late at night a bump is another matter (narrative 6f210d808): that line first, whatever the mood.
      const h = this.env.clock.hour, night = h >= 22 || h < 5;
      const ok = (night && await this.bark(pool, 'collision_night', () => head)) || (await this.bark(pool, 'collision', () => head, emotions)) || (await this.bark(pool, 'collision', () => head));
      if (ok) this.stats.lines++;
    });
  }

  /**
   * `pedGreets {pool, context}`: greet, greet_known, antagonize, fear, complain, player_running. Within 20 m, one line
   * every 4 s at most (shares the bump gap). A missing context falls back (greet_known -> greet, antagonize -> complain).
   */
  private greet(e: { id?: number; pool?: string; context?: string; x: number; z: number; ambient?: boolean; react?: boolean; who?: string; house?: string }) {
    if (e?.id !== undefined && e.id === this.cried) { this.cried = null; return; } // the one who just screamed says no words as well
    // One person says one thing: sim may send its general `shot` line and narrative's `run` for the same one, moments apart.
    if ((e?.react || /shot_street$/.test(e?.pool ?? '')) && e.id !== undefined) { const t = this.env.ctx.currentTime; for (const [id, at] of this.spoke) if (t - at > 4) this.spoke.delete(id); if (this.spoke.has(e.id)) return; this.spoke.set(e.id, t); }
    if (/^(barks\.)?shot_street$/.test(e?.pool ?? '')) { this.street?.say(e); return; }
    // People in a room (sim decides who, how many and when; `who` staff or guest: a guest never says the desk man's line).
    if (/^(barks\.)?indoor_fear$/.test(e?.pool ?? '') && e.context) { if (!this.near(e, 25)) return; const head: Vec3 = [e.x, this.env.vm.listener.position[1], e.z]; void this.bark('indoor_fear', e.context, () => head, undefined, e.who ?? 'guest').then((ok) => { if (ok) this.stats.indoors++; }); return; }
    // A shot, a blow, a car on the sidewalk, someone down (sim/react.ts): up to three voices at once, then room for the next lot; heard farther
    // than talk.
    if (e?.react && e.pool && e.context) {
      const t = this.env.ctx.currentTime; this.shouts = this.shouts.filter((x) => t - x < 3); if (!this.near(e, 45) || this.shouts.length >= 3) return;
      const wait = this.shouts.length * this.env.rng.range(0.15, 0.45), pool = e.pool.replace(/^barks\./, ''), ctx = e.context, head: Vec3 = [e.x, this.ground(e.x, e.z) + 1.6, e.z]; this.shouts.push(t); this.lastLine = t;
      const next: Record<string, string[]> = { shot: ['fear'], gun: ['shot', 'fear'], punch: ['collision'], body: ['worried', 'fear'], bad_driving: ['fear'] };
      setTimeoutAudio(this.env, wait, () => void (async () => { for (const [p, c] of [[pool, ctx], ['passerby', ctx], ...(next[ctx] ?? []).map((x) => [pool, x])]) if (await this.bark(p, c, () => head)) { this.stats.reacts++; return; } })()); return;
    }
    // The one you play, bumped by a car in the road (`who`: teddy, delphine, nick; whoever decides it keeps the 20 s between them).
    if (/^(barks\.)?lead_traffic$/.test(e?.pool ?? '') && e.context && e.who) { void this.bark('lead_traffic', e.context, () => this.at(e, 1.6), undefined, e.who.replace(/^char\.(\w+?)_.*$/, '$1')); return; }
    // A doorman on 42nd St calls to whoever goes by (sim/strip.ts, every 12 to 20 s a door): the line fits his house, and he takes nobody's turn to speak.
    if (/^(barks\.)?door_calls$/.test(e?.pool ?? '') && e.context) {
      const t = this.env.ctx.currentTime; if (!this.near(e, 35) || t - this.lastDoor < 5) return; this.lastDoor = t; const head: Vec3 = [e.x, this.ground(e.x, e.z) + 1.65, e.z];
      void this.bark('door_calls', e.context, () => head, undefined, e.house || undefined).then((ok) => { if (ok) this.stats.doors++; }); return;
    }
    if (!e?.pool || !e.context || !this.near(e, e.ambient ? 25 : 20)) return;
    // Ambient lines (sim: idle, rain, heat, brownout, night; ~4-5 per 10 min, to no one in particular) keep their own
    // 20 s spacing, so they never take a greeting's slot and a greeting never swallows one.
    const now = this.env.ctx.currentTime;
    if (e.ambient) { if (now - this.lastAmbient < 20) return; this.lastAmbient = now; } else { if (now - this.lastLine < 4) return; this.lastLine = now; }
    const pool = e.pool.replace(/^barks\./, ''), head: Vec3 = [e.x, this.ground(e.x, e.z) + 1.6, e.z];
    const FALLBACK: Record<string, string> = { greet_known: 'greet', antagonize: 'complain', gun: 'fear', rain: 'idle', heat: 'idle', brownout: 'idle', night: 'idle' };
    void (async () => {
      // Shop people on the day (barks.daily_change): the lights out or the rain, about every other time.
      const [role, ev] = e.context!.split('.'), part = pool === 'shops' && (ev === 'idle' || ev === 'greet') ? dayPart({ power: this.env.power(e.x, e.z), rain: this.env.weather.rain, minutes: this.env.clock.minutes, openedAt: 8 * 60 }) : null;
      if (part && this.env.rng.next() < (part === 'blackout' ? 0.9 : 0.5) && await this.bark('daily_change', `${role}.${part}`, () => head)) { this.stats.greets++; this.stats.daily++; return; }
      const ok = (await this.bark(pool, e.context!, () => head)) || (FALLBACK[e.context!] ? await this.bark(pool, FALLBACK[e.context!], () => head) : false);
      if (ok) { this.stats.greets++; if (e.ambient) this.stats.ambient++; }
    })();
  }

  private spoke = new Map<number, number>();
  private cries: number[] = []; private cried: number | null = null;
  /** `pedReacts` scream or gasp: no words. One scream in three seconds, 60 m; gasps only close by. sim's words for the same person follow in the same call (greet): not both. */
  private cry(e: { id: number; act: string; x: number; z: number }) {
    this.cried = null; const loud = e?.act === 'scream'; if ((!loud && e?.act !== 'gasp') || !this.near(e, loud ? 60 : 12)) return;
    const t = this.env.ctx.currentTime; this.cries = this.cries.filter((x) => t - x < 3); if (this.cries.length >= (loud ? 1 : 2)) return; const w = this.womanOf(e.id); if (w === null) return;
    const v = this.env.oneShot(`voice.${e.act}.${w ? 'woman' : 'man'}`, { category: 'voice', at: [e.x, this.ground(e.x, e.z) + 1.6, e.z], gain: loud ? 0.8 : 0.35, rate: 0.94 + ((e.id * 7919) % 13) / 100, delay: this.env.rng.range(0.12, 0.35), priority: 6 }); if (!v) return;
    this.cries.push(t); this.cried = e.id; if (loud) this.stats.screams++; else this.stats.gasps++;
  }

  /** A few quick scuffing steps around p (a stumble or getting up). */
  private scuffs(p: Vec3, n: number, intensity: number) {
    const fs = this.steps(); if (!fs) return;
    for (let k = 0; k < n; k++) setTimeoutAudio(this.env, 0.12 + k * this.env.rng.range(0.13, 0.2), () => fs.footstep({ position: [p[0] + this.env.rng.range(-0.3, 0.3), p[1] - 0.9, p[2] + this.env.rng.range(-0.3, 0.3)], intensity }));
  }

  /** The monte crew (dealer, shills, lookout) bolts in different directions at a run for ~3 s. */
  private scatter(x: number, z: number) {
    const fs = this.steps(); if (!fs) return; const r = this.env.rng;
    for (let c = 0; c < 4; c++) {
      const a = r.range(0, Math.PI * 2), sp = r.range(3.6, 4.8), cad = 1.6 + sp * 0.25, t0 = 0.6 + r.range(0, 0.5);
      for (let k = 0; k < Math.round(3 * cad); k++) { const t = k / cad; setTimeoutAudio(this.env, t0 + t, () => { const d = sp * t; fs.footstep({ x: x + Math.cos(a) * d, y: this.ground(x, z), z: z + Math.sin(a) * d, run: true }); }); }
    }
  }

  /** Archetype id ('npc.garment_pushboy') -> its bark pool name ('garment'), from content/npc_archetypes. */
  private poolFor(arch: string): Promise<string | null> {
    let p = this.poolOf.get(arch);
    if (!p) {
      const name = arch.replace(/^npc\./, '');
      p = !this.contentEnabled || !/^[a-z0-9_]+$/.test(name) ? Promise.resolve(null)
        : fetch(`${this.baseUrl}content/npc_archetypes/${name}.json`).then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : null))
          .then((d: { barks?: string } | null) => (d?.barks ? d.barks.replace(/^barks\./, '') : null)).catch(() => null);
      this.poolOf.set(arch, p);
    }
    return p;
  }
}
