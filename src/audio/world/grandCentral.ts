/**
 * Grand Central Terminal, 1974 (interiors' Phase 1 + 2: content/interiors.json interior.grand_central_concourse, the
 * main waiting room cell interior.grand_central_waiting_room). What the generic room-tone recipe can't do in a 38 m vault:
 *  - the crowd follows the terminal's day: the morning and evening rushes, thin by eleven, closed 1:30 to 5:30 a.m.
 *    (a walla sized to the room: 12 talkers in the concourse, 5 in the waiting room);
 *  - footsteps on marble from all around the hall (3-30 m in the concourse, 2-12 m in the waiting room), heels and
 *    soles, at a rate that follows the crowd: in a 5.5 s room they blur into the concourse's signature wash;
 *  - the split-flap departures board over the passage: a cascade when the board turns over (every 45-120 s, more at
 *    the rush), single rows between, from one place in the hall (anchored when you walk in, high over the passage);
 *  - the PA: the chime, then an announcement through horn loudspeakers high in the vault, into the room: narrative's
 *    copy (content/barks/pa_grand_central.json: invented train names; boarding, late, night by the hour), rendered like
 *    every bark. Never subtitled, never information.
 * In the waiting room the concourse comes through the passage: its PA and board are there, low-passed and quieter.
 * Room acoustics: canyon.ts 'gc_concourse' / 'gc_waiting' (reverb profiles), chosen by the hero recipes.
 */
import type { Env } from '../env';
import type { Voice } from '../core/voices';
import { workletSource } from '../synth/live';
import { Rng } from '../worklets/dsp';
import type { Vec3 } from '../config';
import { setTimeoutAudio } from './ambience';

export const GC_CONCOURSE = 'interior.grand_central_concourse', GC_WAITING = 'interior.grand_central_waiting_room';
type Room = 'concourse' | 'waiting';

/** The terminal's crowd by the hour (0 closed .. 1 the evening rush). */
export function gcCrowd(hour: number): number {
  const pts: [number, number][] = [[0, 0.12], [1.5, 0.05], [1.51, 0], [5.49, 0], [5.5, 0.15], [7, 0.6], [8.2, 1], [9.5, 0.45], [12, 0.5], [14, 0.4], [16.5, 0.75], [17.5, 1], [18.7, 0.85], [20, 0.4], [22, 0.25], [24, 0.12]];
  for (let i = 1; i < pts.length; i++) if (hour <= pts[i][0]) { const P = pts[i - 1], Q = pts[i], a = P[0], va = P[1], b = Q[0], vb = Q[1]; return va + (vb - va) * (hour - a) / Math.max(1e-6, b - a); }
  return 0.12;
}

export class GrandCentral {
  room: Room | null = null;
  stats = { steps: 0, boardCascades: 0, boardRows: 0, announcements: 0 };
  private crowd: Voice | null = null; private rng = new Rng(1913);
  private stepT = 0; private boardT = 0; private rowT = 0; private paT = 0; private anchor: Vec3 = [0, 0, 0];
  /** `announce`: a line from narrative's PA pool by context (false if the pool isn't there); `say`: speak given text;
   *  `preload`: load the PA voice's bank (entering the station, so the first announcement isn't late). */
  constructor(private env: Env, private announce: (context: string, at: Vec3, far: boolean) => Promise<boolean>, private say: (text: string, at: Vec3, far: boolean) => void, private preload: () => void) {}

  set(id: string | null) {
    const room: Room | null = id === GC_CONCOURSE ? 'concourse' : id === GC_WAITING ? 'waiting' : null;
    if (room === this.room) return;
    this.crowd?.stop(0.6); this.crowd = null; this.room = room; if (!room) return; this.preload();
    // The board hangs over the passage: anchored where you came in, ahead and high.
    const l = this.env.vm.listener.position, f = this.env.vm.listener.forward;
    this.anchor = [l[0] + f[0] * 22, l[1] + 9, l[2] + f[2] * 22];
    this.boardT = this.rng.range(4, 20); this.rowT = this.rng.range(3, 10); this.paT = this.rng.range(8, 30);
    const talkers = room === 'concourse' ? 12 : 5;
    this.crowd = this.env.vm.play({ name: `gc.crowd`, bus: 'ambience', category: 'bed', priority: 5, loop: true, gain: 0, room: true,
      build: (ctx) => { const w = workletSource(ctx, 't74-walla', 2, { seed: 1913 + talkers, talkers }); w.node.parameters.get('excite')!.value = 0.3; w.node.parameters.get('gain')!.value = 1; (this as unknown as { wn: AudioWorkletNode }).wn = w.node; return w.graph; } });
  }

  update(dt: number) {
    if (!this.room || !this.env.live) return;
    const h = this.env.clock.hour, c = gcCrowd(h), conc = this.room === 'concourse';
    const wn = (this as unknown as { wn?: AudioWorkletNode }).wn; if (wn) { wn.parameters.get('density')!.value = Math.min(1, 0.15 + c); }
    this.crowd?.setGain((conc ? 0.75 : 0.22) * Math.sqrt(c)); // (walla output barely scales with talkers: set the level)
    const l = this.env.vm.listener.position;
    // Footsteps: a few a second at the rush in the concourse; in a long room each one rings.
    if (c > 0 && (this.stepT -= dt) <= 0) {
      const perS = conc ? 1 + 9 * c : 0.2 + 0.8 * c; this.stepT = -Math.log(1 - this.rng.next()) / perS;
      const a = this.rng.range(0, Math.PI * 2), d = conc ? this.rng.range(3, 30) : this.rng.range(3, 14), heel = this.rng.next() < 0.4;
      this.env.oneShot('step.granite', { category: 'emitter', bus: 'ambience', room: true, gain: (heel ? 0.22 : 0.16), at: [l[0] + Math.cos(a) * d, l[1] - 1.6, l[2] + Math.sin(a) * d], rate: heel ? this.rng.range(1.15, 1.35) : this.rng.range(0.85, 1.05) });
      this.stats.steps++;
    }
    const far = !conc, boardGain = far ? 0.12 : 0.4, at = this.anchor;
    // The board turning over: 2-4 s of cascading flaps; single rows between.
    if (c > 0 && (this.boardT -= dt) <= 0) {
      this.boardT = this.rng.range(45, 120) * (1.4 - 0.6 * c); const n = 2 + (this.rng.next() * 3 | 0); this.stats.boardCascades++;
      for (let k = 0; k < n; k++) this.env.oneShot('flap.clack', { category: 'emitter', bus: 'ambience', room: true, gain: boardGain, at: [at[0] + this.rng.range(-4, 4), at[1], at[2]], rate: this.rng.range(0.95, 1.06), delay: k * this.rng.range(0.5, 0.9) });
    }
    if (c > 0 && (this.rowT -= dt) <= 0) { this.rowT = this.rng.range(8, 25); this.stats.boardRows++; this.env.oneShot('flap.clack', { category: 'emitter', bus: 'ambience', room: true, gain: boardGain * 0.5, at: [at[0] + this.rng.range(-4, 4), at[1], at[2]], rate: this.rng.range(1.05, 1.15) }); }
    // The PA: chime, then the announcement from a horn high in the vault.
    if (c > 0 && (this.paT -= dt) <= 0) {
      this.paT = this.rng.range(70, 150); this.stats.announcements++;
      const a = this.rng.range(0, Math.PI * 2), p: Vec3 = [l[0] + Math.cos(a) * 14, l[1] + 10, l[2] + Math.sin(a) * 14];
      this.env.oneShot('pa.chime', { category: 'emitter', bus: 'ambience', room: true, gain: far ? 0.12 : 0.35, at: p });
      // narrative's copy (content/barks/pa_grand_central.json): boarding calls through the evening, a late train now and
      // then, the night trains and closing after eleven; the generic lines below only if the pool isn't there.
      const ctxt = h >= 23 || h < 1.5 ? 'night' : this.rng.next() < 0.3 ? 'late' : 'boarding';
      setTimeoutAudio(this.env, 2.6, () => { if (!this.room) return; void this.announce(ctxt, p, far).then((ok) => { if (!ok && this.room) this.say(PA_LINES[this.rng.next() * PA_LINES.length | 0], p, far); }); });
    }
  }
  dispose() { this.crowd?.stop(0.2); this.crowd = null; this.room = null; }
}

/** Fallback only (narrative's pool missing): generic, no train names, no real service claims. */
const PA_LINES = [
  'Now boarding on track twenty-seven, the six-ten, making all local stops.',
  'Your attention please. The five fifty-two is now departing from track thirty-four.',
  'Passengers for the seven-forty, please proceed to track nineteen.',
  'Track twenty-two. All aboard, please.',
  'May I have your attention please. The six-thirty-five will depart from track forty-one.',
];
