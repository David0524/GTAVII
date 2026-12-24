/**
 * On-foot chase (gameplay's `tackle`, the player's running steps). Gameplay owns who chases whom; this is the body:
 *  - breath: after 4 s of running the player's lead breathes hard, in on one step pair and out on the next, deeper the
 *    longer the run (full after 15 s), and gets it back over ~6 s once stopped. Quiet, close, never over a scene line;
 *  - a tackle that lands (two bodies on the pavement) or misses (hands and knees, a skid).
 * Nothing here carries information: the HUD has stamina and the outcome.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import { Rng } from '../worklets/dsp';

export class FootChase {
  stats = { breaths: 0, tackles: 0, misses: 0, exertion: 0 };
  private ex = 0; private runUntil = -1; private steps = 0; private breathAt = 0; private inhale = true; private rng = new Rng(4477);
  constructor(private env: Env, private lineHold: () => boolean) {}
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void }) { gp.on('tackle', (e: { target: string | null; hit: boolean }) => this.tackle(!!e?.hit)); }
  tackle(hit: boolean, at?: Vec3) {
    if (!this.env.live) return; const p = at ?? this.ahead(1.1); this.stats[hit ? 'tackles' : 'misses']++;
    this.env.oneShot(hit ? 'foley.tackle' : 'foley.sprawl', { category: 'impact', at: p, gain: hit ? 0.22 : 0.12, priority: 8 });
  }
  /** The player's own footstep; `run` when sprinting. */
  step(run: boolean) { if (run) { this.runUntil = this.env.ctx.currentTime + 0.7; this.steps++; } }
  update(dt: number) {
    if (!this.env.live) return; const now = this.env.ctx.currentTime, running = now < this.runUntil;
    this.ex = Math.max(0, Math.min(1.25, this.ex + dt * (running ? 1 / 12 : -1 / 6))); this.stats.exertion = this.ex;
    const lvl = Math.min(1, (this.ex - 0.33) / 0.92); if (lvl <= 0) { this.inhale = true; return; }
    if (now < this.breathAt) return;
    // Two steps in, two out while running (a stride is ~0.33 s); slower and longer while getting it back.
    this.breathAt = now + (running ? 0.62 : 0.72 + 0.5 * (1 - lvl)) * this.rng.range(0.94, 1.06); const inh = this.inhale; this.inhale = !inh;
    if (this.lineHold()) return; this.stats.breaths++;
    this.env.oneShot(inh ? 'foley.breath.in' : 'foley.breath.out', { category: 'footstep', at: this.ahead(0.5), gain: (inh ? 0.2 : 0.28) * (0.35 + 0.65 * lvl), priority: 6, wet: 0.4 });
  }
  /** Just in front of the camera's lead: the listener is behind them. */
  private ahead(m: number): Vec3 { const l = this.env.vm.listener, p = l.position, f = l.forward; return [p[0] + f[0] * m, p[1] - 0.3, p[2] + f[2] * m]; }
}
