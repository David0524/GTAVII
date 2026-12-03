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
 */
export interface AutoQualityHooks {
  cadence(slow: boolean): void;
  shadowDistance(fraction: number, crowdShadows: boolean): void;
  glow(on: boolean): void;
  resolution(scale: number): void;
}

interface Level { name: string; slowCadence: boolean; shadow: number; crowdShadows: boolean; glow: boolean; res: number }

const BASE: Level = { name: 'preset', slowCadence: false, shadow: 1, crowdShadows: true, glow: true, res: 1 };
function ladder(withResolution: boolean): Level[] {
  const L: Level[] = [BASE];
  const push = (name: string, p: Partial<Level>) => L.push({ ...L[L.length - 1], ...p, name });
  push('effects cadence', { slowCadence: true });
  push('shadows 60%, no crowd shadows', { shadow: 0.6, crowdShadows: false });
  push('shadows 40%', { shadow: 0.4 });
  push('no bloom', { glow: false });
  if (withResolution) for (const r of [0.9, 0.8, 0.7, 0.6]) push(`resolution ${Math.round(r * 100)}%`, { res: r });
  return L;
}

const STORE = 't74.autoq.v1';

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

  constructor(private hooks: AutoQualityHooks, opts: { touch: boolean; key: string; pinned?: number | null }) {
    this.levels = ladder(!opts.touch);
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
      this.apply(this.level + 1, `p50 ${p50.toFixed(1)} p90 ${p90.toFixed(1)} ms`);
    } else if (this.good >= 5 && this.level > 0 && this.clock - (this.leftAt.get(this.level - 1) ?? -1e9) > 30) {
      this.apply(this.level - 1, `p90 ${p90.toFixed(1)} ms`);
    }
  }

  private apply(n: number, why: string) {
    this.level = n; this.slow = 0; this.good = 0;
    const L = this.levels[n];
    this.hooks.cadence(L.slowCadence);
    this.hooks.shadowDistance(L.shadow, L.crowdShadows);
    this.hooks.glow(L.glow);
    this.hooks.resolution(L.res);
    this.log.push(`${n} ${L.name} (${why})`); if (this.log.length > 6) this.log.shift();
    if (!this.pinned) try {
      const all = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, number>;
      all[this.key] = n; localStorage.setItem(STORE, JSON.stringify(all));
    } catch { /* storage blocked */ }
  }

  describe() {
    return `auto-quality level ${this.level}/${this.levels.length - 1} "${this.levels[this.level].name}" · target ${Math.round(1000 / this.targetMs)} Hz${this.pinned ? ' (pinned)' : ''} · ${this.log.slice(-3).join(' → ')}`;
  }
}
