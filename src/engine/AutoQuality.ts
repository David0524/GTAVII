/**
 * Ordered auto-quality (playtest perf pass, 2026-12-03; RENDER_TARGET_GTA6 step 7, after Spawn 7's "effects cadence →
 * shadow distance → bloom → resolution, remembering where it landed").
 *
 * One ladder of levels; each level is a complete setting, so stepping either way is just applying a level:
 *   0  the preset as chosen
 *   1  effects cadence: far shadow cascades refresh a third as often, the sky probe re-captures less often
 *   2  shadow distance 60%, and crowd bodies stop casting shadows (the crowd is ~0.5M shadow triangles in a street)
 *   3  shadow distance 40%
 *   4  bloom and halation off
 *   5+ render resolution 90, 80, 70, 60% (desktop only; touch devices keep AdaptiveResolution, tuned on the iPhone)
 * Frame intervals are judged in 2 s windows against the target (60 Hz desktop, 30 Hz phone):
 *   - down one level after two consecutive slow windows (p50 > 1.12x target or p90 > 1.4x), so a one-off streaming hitch
 *     doesn't count;
 *   - up one level after five consecutive comfortable windows (p90 <= 1.05x), but never back to a level it left within 30 s.
 * The level it lands on is remembered per preset, backend and screen size (localStorage), and the next session starts there.
 * ?autoq=0 turns it off; ?autoq=<n> pins a level.
 *
 * Ultra (docs/plans/ultra_tier.md section 6) puts its own rungs in front, the ones we have passes for so far:
 *   u1 GTAO lite (12 -> 6 samples; it is already half resolution)
 *   u2 shadow maps 4096 -> 2048 (rung 6; the cascade count is in the lit shaders, so 4 -> 3 waits for the next start,
 *      which reads the remembered level through rememberedLevel())
 *   u3 High passes: GTAO off, TRAA -> FXAA ("-> High tier"; the next start is High only if the benchmark said so)
 * then the ladder above. Render scale, volumetrics, night shadow lights and SSR rungs join when those passes exist.
 */
export interface AutoQualityHooks {
  cadence(slow: boolean): void;
  shadowDistance(fraction: number, crowdShadows: boolean): void;
  glow(on: boolean): void;
  resolution(scale: number): void;
  /** Ultra only: GTAO full/lite/off, TRAA on/off, shadow map size as a fraction of the preset's */
  ultra?(p: { ao: 'full' | 'lite' | 'off'; traa: boolean; shadowMap: number }): void;
}

interface Level { name: string; slowCadence: boolean; shadow: number; crowdShadows: boolean; glow: boolean; res: number; ao: 'full' | 'lite' | 'off'; traa: boolean; shadowMap: number }

const BASE: Level = { name: 'preset', slowCadence: false, shadow: 1, crowdShadows: true, glow: true, res: 1, ao: 'full', traa: true, shadowMap: 1 };
/** Ultra rung names (rememberedLevel() callers match on these) */
export const ULTRA_RUNGS = { aoLite: 'GTAO lite', maps: 'shadow maps 2048', high: 'High passes (no GTAO, FXAA)' } as const;
export function ladder(withResolution: boolean, ultra = false): Level[] {
  const L: Level[] = [BASE];
  const push = (name: string, p: Partial<Level>) => L.push({ ...L[L.length - 1], ...p, name });
  if (ultra) {
    push(ULTRA_RUNGS.aoLite, { ao: 'lite' });
    push(ULTRA_RUNGS.maps, { shadowMap: 0.5 });
    push(ULTRA_RUNGS.high, { ao: 'off', traa: false });
  }
  push('effects cadence', { slowCadence: true });
  push('shadows 60%, no crowd shadows', { shadow: 0.6, crowdShadows: false });
  push('shadows 40%', { shadow: 0.4 });
  push('no bloom', { glow: false });
  if (withResolution) for (const r of [0.9, 0.8, 0.7, 0.6]) push(`resolution ${Math.round(r * 100)}%`, { res: r });
  return L;
}

const STORE = 't74.autoq.v1';
/** The level a key last landed on, read before the renderer is set up (Ultra's cascade count is fixed at start). */
export function rememberedLevel(key: string): number {
  try { return (JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, number>)[key] ?? 0; } catch { return 0; }
}

export class AutoQuality {
  readonly levels: Level[];
  level = 0;
  private samples: number[] = [];
  private t = 0;
  private slow = 0;
  private good = 0;
  private leftAt = new Map<number, number>(); // level -> time (s) we dropped out of it
  private clock = 0;
  readonly targetMs: number;
  /** last few decisions, for the perf report */
  readonly log: string[] = [];

  /** render scale ceiling (the benchmark's 11–14 ms band runs Ultra at 0.77); the resolution rungs scale below it */
  resBase = 1;
  constructor(private hooks: AutoQualityHooks, opts: { touch: boolean; key: string; pinned?: number | null; ultra?: boolean }) {
    this.levels = ladder(!opts.touch, !!opts.ultra);
    this.targetMs = opts.touch ? 1000 / 30 : 1000 / 60;
    this.key = opts.key;
    let start = 0;
    if (opts.pinned != null) start = opts.pinned;
    else try { start = (JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, number>)[this.key] ?? 0; } catch { /* storage blocked */ }
    this.pinned = opts.pinned != null;
    this.apply(Math.max(0, Math.min(this.levels.length - 1, start | 0)), 'start');
  }
  private key: string;
  private pinned: boolean;

  /** Call once per frame while playing with the world settled: the real frame interval (ms) and dt (s). */
  update(intervalMs: number, dt: number) {
    this.clock += dt;
    if (this.pinned) return;
    this.samples.push(intervalMs); this.t += dt;
    // a window is 2 s with 20+ frames, or 6 s with 3+ (a very slow machine must still be able to step down)
    if (this.t < 2 || (this.samples.length < 20 && (this.t < 6 || this.samples.length < 3))) return;
    const a = this.samples.sort((x, y) => x - y), p50 = a[a.length >> 1], p90 = a[Math.floor(a.length * 0.9)];
    this.samples = []; this.t = 0;
    const T = this.targetMs;
    if (p50 > T * 1.12 || p90 > T * 1.4) { this.slow++; this.good = 0; }
    else if (p90 <= T * 1.05) { this.good++; this.slow = 0; }
    else { this.slow = 0; this.good = 0; }
    if (this.slow >= 2 && this.level < this.levels.length - 1) {
      this.leftAt.set(this.level, this.clock);
      this.apply(this.level + 1, `p50 ${p50.toFixed(1)} p90 ${p90.toFixed(1)} ms`, true);
    } else if (this.good >= 5 && this.level > 0 && this.clock - (this.leftAt.get(this.level - 1) ?? -1e9) > 30) {
      this.apply(this.level - 1, `p90 ${p90.toFixed(1)} ms`, true);
    }
  }

  /** 9.3 (oversight): a step taken in play never changes the render resolution; a resolution rung reached in play is
   *  remembered and takes effect on the next load or the next Graphics-page change (setResBase). The scale in force. */
  appliedRes = 1;
  private apply(n: number, why: string, live = false) {
    this.level = n; this.slow = 0; this.good = 0;
    const L = this.levels[n];
    this.hooks.cadence(L.slowCadence);
    this.hooks.shadowDistance(L.shadow, L.crowdShadows);
    this.hooks.glow(L.glow);
    if (!live) { this.appliedRes = L.res * this.resBase; this.hooks.resolution(this.appliedRes); }
    else if (L.res * this.resBase !== this.appliedRes) why += `; resolution ${Math.round(L.res * this.resBase * 100)}% waits for reload`;
    this.hooks.ultra?.({ ao: L.ao, traa: L.traa, shadowMap: L.shadowMap });
    this.log.push(`${n} ${L.name} (${why})`); if (this.log.length > 6) this.log.shift();
    if (!this.pinned) try {
      const all = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, number>;
      all[this.key] = n; localStorage.setItem(STORE, JSON.stringify(all));
    } catch { /* storage blocked */ }
  }

  /** Benchmark verdict / tier change: the render-scale ceiling (re-applies the current level). */
  setResBase(r: number) { this.resBase = r; this.apply(this.level, `render scale ${r}`); }
  /** Benchmark verdict: start no higher than the rung named (e.g. Ultra's High passes); no-op when already below. */
  atLeast(name: string, why: string) {
    const i = this.levels.findIndex((l) => l.name === name);
    if (i > this.level) this.apply(i, why);
  }

  describe() {
    return `auto-quality level ${this.level}/${this.levels.length - 1} "${this.levels[this.level].name}" · render scale ${Math.round(this.appliedRes * 100)}% · target ${Math.round(1000 / this.targetMs)} Hz${this.pinned ? ' (pinned)' : ''} · ${this.log.slice(-3).join(' → ')}`;
  }
}
