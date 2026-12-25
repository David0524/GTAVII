/**
 * The street behind New Game's black card (loading, 24 Dec): on a slow machine the page is blocked for a second or more at a time, for up to 90 s.
 * Everything is handed to the audio clock at the start: the beds run by themselves, and what happens on the street (far horns, a bus at the curb,
 * brakes, a cover under a wheel) is scheduled ahead. Nothing here needs the main thread again until the fade to the live street.
 */
import type { Env } from '../env';
import { hornSource } from '../synth/live';
import { Rng } from '../worklets/dsp';

export const CARD_S = 95, FADE_IN = 2, FADE_OUT = 1.5;
export interface CardCue { t: number; kind: string; pan: number; gain: number; lp: number; rate: number }
/** What happens on the street in those 95 s: irregular, never two alike in a row, thin at first. Pure. */
export function cardPlan(seed: number): CardCue[] {
  const r = new Rng(seed), out: CardCue[] = [], kinds = ['horn.car', 'horn.taxi', 'brake.squeal', 'horn.car_worn', 'bus.door', 'manhole.clank', 'horn.car_single', 'horn.taxi', 'air.hiss']; let t = 3 + r.range(0, 1.5), last = '', was = '';
  while (t < CARD_S - 3) {
    let k = kinds[(r.next() * kinds.length) | 0]; while (k === last || k === was) k = kinds[(r.next() * kinds.length) | 0]; was = last; last = k; const far = r.next(); // 0 near .. 1 a block off
    out.push({ t, kind: k, pan: r.range(-0.8, 0.8), gain: (k.startsWith('horn') ? 0.1 : 0.16) * (1 - 0.7 * far), lp: 6500 - 4800 * far, rate: r.range(0.94, 1.06) });
    if (k.startsWith('horn') && r.next() < 0.35) out.push({ ...out[out.length - 1], t: t + r.range(0.45, 0.7) }); // a second toot
    t += 1.6 - Math.log(1 - r.next() * 0.98) * 3.4;
  }
  return out;
}

export class CardSound {
  private nodes: AudioNode[] = []; private srcs: AudioBufferSourceNode[] = []; private out: GainNode | null = null; private horns = new Map<string, AudioBuffer>(); private until = Infinity; private seed = 0; cues = 0;
  constructor(private env: Env, private bus: AudioNode) {}
  /** Render the horns this needs once, off the live graph; then hand every cue to the clock. */
  async start(seed: number) {
    const ctx = this.env.ctx; this.seed = seed; const out = (this.out = ctx.createGain()); out.connect(this.bus);
    for (const k of ['horn.car', 'horn.taxi', 'horn.car_worn', 'horn.car_single']) { const oc = new OfflineAudioContext(1, Math.round(0.9 * ctx.sampleRate), ctx.sampleRate), h = hornSource(oc, this.env.noise, k.slice(5), seed, 0.45); h.output.connect(oc.destination); h.start(0, 0); h.stop(0.45); this.horns.set(k, await oc.startRendering()); }
    if (this.out === out) this.lay(ctx.currentTime + 0.05);
  }
  /** Another ninety seconds when fewer than that many are left (a card that stays up for minutes). */
  top() { if (this.out && this.env.ctx.currentTime > this.until - CARD_S) this.lay(this.until); }
  private lay(t0: number) {
    const ctx = this.env.ctx, out = this.out!; this.until = Math.max(t0, ctx.currentTime) + CARD_S;
    for (const c of cardPlan(this.seed++)) {
      const buf = this.horns.get(c.kind) ?? this.env.bank.get(c.kind); if (!buf || t0 + c.t < ctx.currentTime) continue; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; s.playbackRate.value = c.rate; f.type = 'lowpass'; f.frequency.value = c.lp; g.gain.value = c.gain; p.pan.value = c.pan;
      s.connect(f).connect(g).connect(p).connect(out); s.start(t0 + c.t); this.srcs.push(s); this.nodes.push(f, g, p); this.cues++;
    }
  }
  stop() {
    const o = this.out, ctx = this.env.ctx; if (!o) return; this.out = null; const t = ctx.currentTime, S = this.srcs, N = this.nodes; this.srcs = []; this.nodes = []; o.gain.setValueAtTime(1, t); o.gain.linearRampToValueAtTime(0, t + FADE_OUT);
    for (const s of S) try { s.stop(t + FADE_OUT + 0.05); } catch { /* done already */ } setTimeout(() => { for (const x of [...S, ...N, o]) x.disconnect(); }, (FADE_OUT + 0.3) * 1000);
  }
}
