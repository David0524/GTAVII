/**
 * The street behind New Game's black card (loading, 24 Dec): on a slow machine the page is blocked for a second or more at a time, for up to 90 s.
 * Everything is handed to the audio clock at the start: the beds run by themselves, and what happens on the street (far horns, a bus at the curb,
 * brakes, a cover under a wheel) is scheduled ahead. Nothing here needs the main thread again until the fade to the live street.
 * On a slow machine the city's own sounds are not even loaded when the card comes up (33 s late, loading's measurement of 25 Dec): then the card
 * brings its own street, made on the spot from the noise tables and the traffic worklet, and nothing has to have arrived first.
 */
import type { Env } from '../env';
import type { SourceGraph } from '../core/voices';
import { hornSource, roarSource, tickDrifts, windSource, workletSource } from '../synth/live';
import { Rng } from '../worklets/dsp';

export const CARD_S = 95, FADE_IN = 2, OVER_OUT = 1.5, OWN_OUT = 3;
const OWN = { all: 0.7 /* in the game the opening lies 5 dB under the card at 1 */, roar: 0.8, wind: 0.35, traffic: 0.5, walla: 0.25 };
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
  /** `own`: bring the street too (nothing else is loaded yet), instead of lying over the beds that already run. */
  constructor(private env: Env, private bus: AudioNode, readonly own = false) {}
  private beds: SourceGraph[] = []; private timer: ReturnType<typeof setInterval> | null = null; private waiting: { c: CardCue; at: number }[] = [];
  /** 23rd St and Broadway at dusk, as the live beds make it there (tools/audio/card-check.ts D holds the two together). */
  private street(out: AudioNode) {
    const ctx = this.env.ctx, t = ctx.currentTime, put = (g: SourceGraph, level: number, pan: number) => { const v = ctx.createGain(), p = ctx.createStereoPanner(); v.gain.value = level; p.pan.value = pan; g.output.connect(v).connect(p).connect(out); g.start(t, 0); this.beds.push(g); this.nodes.push(v, p); return v; };
    // slow swells on the audio clock: the lights change, a gust comes round the corner; periods that never meet again
    const swell = (v: GainNode, k: number, ...hz: number[]) => { for (const f of hz) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = v.gain.value * k; o.connect(g).connect(v.gain); o.start(t); this.nodes.push(g); this.oscs.push(o); } };
    const roar = roarSource(ctx, this.env.noise); put(roar, OWN.roar, 0); roar.set(0.17, 0.75); const wind = windSource(ctx, this.env.noise, 5); swell(put(wind, OWN.wind, 0), 0.35, 0.083, 0.137); wind.set(1.1, 0, 0.3);
    [-0.7, 0.7].forEach((pan, i) => { const s = workletSource(ctx, 't74-traffic', 1, { seed: 910 + i }), P = s.node.parameters; P.get('density')!.value = 2.4; P.get('speed')!.value = 7; P.get('heavy')!.value = 0.15; swell(put(s.graph, OWN.traffic, pan), 0.22, i ? 0.031 : 0.023, i ? 0.057 : 0.071); });
    const w = workletSource(ctx, 't74-walla', 2, { seed: 27, talkers: Math.min(6, this.env.q.wallaTalkers) }); w.node.parameters.get('density')!.value = 0.5; put(w.graph, OWN.walla, 0);
    tickDrifts(ctx, CARD_S + 30); void this.env.bank.first(['brake.squeal', 'bus.door', 'manhole.clank', 'air.hiss']); this.timer = setInterval(() => this.top(), 1500); // (whenever the page gets a turn)
  }
  private oscs: OscillatorNode[] = [];
  /** Render the horns this needs once, off the live graph; then hand every cue to the clock. */
  async start(seed: number) {
    const ctx = this.env.ctx; this.seed = seed; const out = (this.out = ctx.createGain()); out.connect(this.bus);
    if (this.own) { this.street(out); const t = ctx.currentTime; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(OWN.all, t + FADE_IN); }
    for (const k of ['horn.car', 'horn.taxi', 'horn.car_worn', 'horn.car_single']) { const oc = new OfflineAudioContext(1, Math.round(0.9 * ctx.sampleRate), ctx.sampleRate), h = hornSource(oc, this.env.noise, k.slice(5), seed, 0.45); h.output.connect(oc.destination); h.start(0, 0); h.stop(0.45); this.horns.set(k, await oc.startRendering()); }
    if (this.out === out) this.lay(ctx.currentTime + 0.05);
  }
  /** Another ninety seconds when fewer than that many are left (a card that stays up for minutes). */
  top() {
    if (!this.out) return; if (this.own) tickDrifts(this.env.ctx, CARD_S + 30); const t = this.env.ctx.currentTime; if (t > this.until - CARD_S) this.lay(this.until);
    this.waiting = this.waiting.filter((w) => w.at > t && !this.cue(w.c, w.at)); // what has been made in the meantime
  }
  private lay(t0: number) {
    const ctx = this.env.ctx; this.until = Math.max(t0, ctx.currentTime) + CARD_S;
    for (const c of cardPlan(this.seed++)) if (t0 + c.t > ctx.currentTime && !this.cue(c, t0 + c.t)) this.waiting.push({ c, at: t0 + c.t });
  }
  /** One sound on the clock; false: it isn't made yet. */
  private cue(c: CardCue, at: number): boolean {
      const ctx = this.env.ctx, out = this.out!, buf = this.horns.get(c.kind) ?? this.env.bank.get(c.kind); if (!buf) return false; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; s.playbackRate.value = c.rate; f.type = 'lowpass'; f.frequency.value = c.lp; g.gain.value = c.gain; p.pan.value = c.pan;
      s.connect(f).connect(g).connect(p).connect(out); s.start(at); this.srcs.push(s); this.nodes.push(f, g, p); this.cues++; return true;
  }
  /** Fade out; the street of its own takes twice as long, the live one has to come up under it. */
  stop() {
    if (this.timer) clearInterval(this.timer); const o = this.out, ctx = this.env.ctx, FADE_OUT = this.own ? OWN_OUT : OVER_OUT; if (!o) return; this.out = null; const B = [...this.beds], O = this.oscs; this.beds = []; this.oscs = []; const t = ctx.currentTime, S = this.srcs, N = this.nodes; this.srcs = []; this.nodes = []; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(this.own ? o.gain.value : 1, t); o.gain.linearRampToValueAtTime(0, t + FADE_OUT);
    for (const s of S) try { s.stop(t + FADE_OUT + 0.05); } catch { /* done already */ } setTimeout(() => { for (const g of B) g.dispose(); for (const x of O) { x.stop(); x.disconnect(); } for (const x of [...S, ...N, o]) x.disconnect(); }, (FADE_OUT + 0.3) * 1000);
  }
}
