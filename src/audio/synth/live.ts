/**
 * Live sources built from native Web Audio nodes (cheap, run on the audio thread) and the
 * worklet processors. Each builder returns a SourceGraph the VoiceManager can start, stop,
 * Doppler-shift and dispose; live parameters are pushed through the returned handle.
 */
import type { SourceGraph } from '../core/voices';
import { ENGINE_PROFILES } from '../worklets/engineProfile';
import { Rng } from '../worklets/dsp';
import { Branch, kRate } from '../core/perf';

export interface Noise { white: AudioBuffer; pink: AudioBuffer; brown: AudioBuffer; white2: AudioBuffer; brown2: AudioBuffer }

/** Shared looping noise tables (2.5 s each, decorrelated pairs for stereo beds). */
export function makeNoise(ctx: BaseAudioContext): Noise {
  const mk = (kind: 'white' | 'pink' | 'brown', seed: number) => {
    const n = Math.round(ctx.sampleRate * 2.5); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); const r = new Rng(seed);
    let b0 = 0, b1 = 0, b2 = 0, y = 0;
    for (let i = 0; i < n; i++) {
      const w = r.bi();
      if (kind === 'white') d[i] = w * 0.5;
      else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.1; }
      else { y = 0.997 * y + 0.04 * w; d[i] = y * 1.4; }
    }
    // Crossfade the loop seam.
    const f = Math.round(ctx.sampleRate * 0.05); for (let i = 0; i < f; i++) { const a = i / f; d[n - f + i] = d[n - f + i] * (1 - a) + d[i] * a; }
    return b;
  };
  return { white: mk('white', 11), pink: mk('pink', 12), brown: mk('brown', 13), white2: mk('white', 14), brown2: mk('brown', 15) };
}
export const noiseBytes = (n: Noise) => Object.values(n).reduce((s, b: AudioBuffer) => s + b.length * 4, 0);

/**
 * A bed that never comes round again: pieces of one buffer from random points, each crossfaded into the next, each at a slightly
 * different speed (8% for noise, 1.5% for recordings), in place of a plain loop (the noise tables are 2.5 s long and the recorded beds 5 to 9 s: on a 3 a.m. street the ear finds the
 * pattern; tools/audio/mix-check.ts C). Pieces are scheduled LOOK_S ahead by tickDrifts(), from AudioSystem.update.
 */
const LOOK_S = 3, FADE_IN = new Float32Array(33), FADE_OUT = new Float32Array(33);
for (let i = 0; i < 33; i++) { FADE_IN[i] = Math.sin(i / 32 * Math.PI / 2); FADE_OUT[i] = Math.cos(i / 32 * Math.PI / 2); }
const drifts = new Set<Drift>(); let driftSeed = 1;
class Drift {
  out: GainNode; private next = -1; private end = Infinity; private live: { s: AudioBufferSourceNode; g: GainNode; until: number }[] = []; private rng = new Rng(7919 * driftSeed++);
  constructor(readonly ctx: BaseAudioContext, private buf: AudioBuffer, private rate: number, private vary = 0.08) { this.out = ctx.createGain(); }
  start(when: number) { this.next = Math.max(when, this.ctx.currentTime); drifts.add(this); this.tick(); }
  tick(look = LOOK_S) {
    const now = this.ctx.currentTime, D = this.buf.duration / this.rate, fade = Math.min(0.4, D * 0.12);
    while (this.live.length && this.live[0].until < now) { const o = this.live.shift()!; o.s.disconnect(); o.g.disconnect(); }
    if (this.next < 0) return; if (this.next < now) this.next = now; // (a stall longer than LOOK_S)
    while (this.next < now + look && this.next < this.end) {
      const len = D * this.rng.range(0.55, 0.92), v = 1 + this.vary * this.rng.bi(), s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.next;
      s.buffer = this.buf; s.loop = true; s.playbackRate.value = this.rate * v; g.gain.value = 0; g.gain.setValueCurveAtTime(FADE_IN, t, fade); g.gain.setValueCurveAtTime(FADE_OUT, t + len - fade, fade);
      s.connect(g).connect(this.out); s.start(t, this.rng.next() * this.buf.duration); s.stop(t + len); this.live.push({ s, g, until: t + len + 0.1 }); this.next = t + len - fade;
    }
  }
  stop(when: number) { this.end = when; for (const o of this.live) try { o.s.stop(when); } catch { /* */ } }
  dispose() { drifts.delete(this); for (const o of this.live) { try { o.s.stop(); } catch { /* */ } o.s.disconnect(); o.g.disconnect(); } this.live = []; this.out.disconnect(); }
}
/** Keep every drifting bed scheduled ahead (call each update). */
export function tickDrifts(ctx: BaseAudioContext, look?: number) { for (const d of drifts) if (d.ctx === ctx) d.tick(look); }
/** A recorded bed, drifting (see Drift). */
export function driftSource(ctx: BaseAudioContext, buf: AudioBuffer, rate = 1): SourceGraph { const g = new Graph(ctx); g.drift(buf, rate, 0.015).connect(g.output); return g; }

class Graph implements SourceGraph {
  output: GainNode;
  srcs: AudioScheduledSourceNode[] = []; nodes: AudioNode[] = []; worklets: AudioWorkletNode[] = [];
  pitchFn: ((p: number) => void) | null = null;
  /** The source is rendering nothing right now: the voice's chain may leave the graph until this clears. */
  idle = false;
  constructor(private ctx: BaseAudioContext) { this.output = ctx.createGain(); this.nodes.push(this.output); }
  gain(v = 1) { const g = this.ctx.createGain(); g.gain.value = v; this.nodes.push(g); return g; }
  filter(type: BiquadFilterType, f: number, q = 0.7, gainDb = 0) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gainDb; kRate(b); this.nodes.push(b); return b; }
  loop(buf: AudioBuffer, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; this.srcs.push(s); return s; }
  /** Like loop(), but the pattern never repeats. */
  drift(buf: AudioBuffer, rate = 1, vary?: number) { const d = new Drift(this.ctx, buf, rate, vary); this.drifts.push(d); return d.out; }
  private drifts: Drift[] = [];
  osc(type: OscillatorType | PeriodicWave, f: number) { const o = this.ctx.createOscillator(); if (type instanceof PeriodicWave) o.setPeriodicWave(type); else o.type = type; o.frequency.value = f; this.srcs.push(o); return o; }
  shaper(k: number) { const w = this.ctx.createWaveShaper(); const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * k; c[i] = Math.tanh(x) / Math.tanh(k); } w.curve = c; this.nodes.push(w); return w; }
  worklet(name: string, opts: AudioWorkletNodeOptions) { const w = new AudioWorkletNode(this.ctx, name, opts); this.worklets.push(w); return w; }
  start(when: number, offset: number) { for (const d of this.drifts) d.start(when); for (const s of this.srcs) { if (s instanceof AudioBufferSourceNode && s.buffer) s.start(when, s.loop ? offset % s.buffer.duration : offset); else s.start(when); } }
  stop(when: number) { for (const d of this.drifts) d.stop(when); for (const s of this.srcs) try { s.stop(when); } catch { /* */ } for (const w of this.worklets) w.port.postMessage('stop'); }
  dispose() {
    for (const d of this.drifts) d.dispose(); this.drifts = [];
    for (const s of this.srcs) { try { s.stop(); } catch { /* not started */ } try { s.disconnect(); } catch { /* */ } }
    for (const n of this.nodes) try { n.disconnect(); } catch { /* */ }
    for (const w of this.worklets) { try { w.port.postMessage('stop'); w.disconnect(); } catch { /* */ } w.port.onmessage = null; }
    this.srcs = []; this.nodes = []; this.worklets = [];
  }
  setPitch(p: number) { this.pitchFn?.(p); }
}

/** One-shot (or looping) buffer playback. */
export function bufferSource(ctx: BaseAudioContext, buf: AudioBuffer, opts: { rate?: number; loop?: boolean; gain?: number; lp?: number } = {}) {
  const g = new Graph(ctx); const s = ctx.createBufferSource(); s.buffer = buf; s.loop = !!opts.loop; const r = opts.rate ?? 1; s.playbackRate.value = r; g.srcs.push(s);
  g.output.gain.value = opts.gain ?? 1;
  if (opts.lp) s.connect(g.filter('lowpass', opts.lp, 0.6)).connect(g.output); else s.connect(g.output);
  g.pitchFn = (p) => { s.playbackRate.value = r * p; };
  return g;
}

// ------------------------------------------------------------------------------------ vehicles
export interface EngineHandle extends SourceGraph {
  set(rpm: number, load: number, speed: number, wet: number): void;
  /** 0 = heard from outside, 1 = from the driver's seat: through the firewall (low, boomy) and the floor (road boom). */
  setCabin(a: number): void;
  /** Belgian block under the tyres, 0 asphalt .. 1 all block: a drumming that rises in pitch with speed. */
  setBlocks(k: number): void;
  /** Hybrid: add the class's recorded engine (CC0 grains) under the synthesis; null = procedural only. */
  setGrains(src: { data: Float32Array; marks: Float32Array; f0: number; cyl: number; strokes: number } | null, trim?: number): void;
  readonly hybrid: boolean;
}
/** Tests only: hear one layer of the hybrid engine ('synth' | 'grains'), or both. */
export const ENGINE_DEBUG = { layer: 'both' as 'both' | 'synth' | 'grains' };
/** Recorded layer's muffler and level per class (level-matched to the synthesis by vehicle-check L). */
/** `fk`: the recording's own rise toward full load, taken back (gain x 1 - fk * load^2): the worn six's recording
 *  grows much more with load than its synthesis does (vehicle-check L: +3.3 dB at 3,500 rpm full load; the check's "full load" reaches the layer as ~0.6). */
/** `cut`: how much of the synthesis gives way to the recording (0.5 unless set). `lump`: the idle's unevenness from cycle
 *  to cycle (0.25 unless set; the worn six's recording is uneven enough by itself). */
export const GRAIN_MIX: Record<string, { lp: number; trim: number; k: number; tilt: number; fk?: number; cut?: number; lump?: number }> = { v8_big: { lp: 3200, trim: 0.77, k: 0.35, tilt: 9 }, v8_small: { lp: 3000, trim: 0.52, k: 0.5, tilt: 9, cut: 0.1 }, i6_worn: { lp: 1500, trim: 0.3, k: 0.35, tilt: 6, fk: 0.7, lump: 0.12 } };
/** Belgian block: metres between joints along the road, and the drumming's level. */
const BLOCK = 0.13, BLOCK_GAIN = 1.75;
export function engineSource(ctx: BaseAudioContext, noise: Noise, profileId: string, seed: number, gain = 1): EngineHandle {
  // (seed also seeds the grain player)
  const g = new Graph(ctx);
  const profile = ENGINE_PROFILES[profileId] ?? ENGINE_PROFILES.v8_small;
  const w = g.worklet('t74-engine', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { profile, seed } });
  // Synthesis (and, in the hybrid, the recorded layer) sum here, then go out directly or through the cabin.
  const sum = g.gain(1), wsyn = g.gain(1); w.connect(wsyn).connect(sum);
  const eg = g.gain(gain * 0.9); sum.connect(eg);
  let cab = 0, sp = 0, wt = 0, blk = 0, on = 1; // on: 0 once the revs are gone (switched off, stalled): the synthesis never idles below half its idle speed
  // Tyre/road roar and wet spray: dominate above ~40 km/h.
  const road = g.loop(noise.pink, 1); const rlp = g.filter('lowpass', 500, 0.5); const rg = g.gain(0); road.connect(rlp).connect(rg);
  const spray = g.loop(noise.white, 1); const sbp = g.filter('bandpass', 4500, 0.6); const sg = g.gain(0); spray.connect(sbp).connect(sg);
  // Cabin path: the firewall passes the low end and the body booms; the floor carries road boom, not tyre hiss.
  const fw = g.filter('lowpass', 380, 0.7), fw2 = g.filter('lowpass', 650, 0.6), boom = g.filter('peaking', 95, 1.4, 6), cg = g.gain(0); sum.connect(fw).connect(fw2).connect(boom).connect(cg);
  const rb = g.filter('lowpass', 140, 0.9), rbp = g.filter('peaking', 45, 1.5, 6), rbg = g.gain(0); road.connect(rb).connect(rbp).connect(rbg);
  // Belgian block: the tyre drops into a joint every BLOCK metres, so the road drums at speed / BLOCK (77 Hz at 10 m/s), with
  // the harder slap an octave and a half up. Outside it is the loudest thing a car does at 30 km/h; inside it comes through the floor.
  const kb = g.filter('bandpass', 60, 2.2), kh = g.filter('bandpass', 170, 0.8), khg = g.gain(0.4), ks = g.gain(1), kg = g.gain(0), kc = g.filter('lowpass', 160, 0.7), kcg = g.gain(0);
  road.connect(kb).connect(ks); road.connect(kh).connect(khg).connect(ks); ks.connect(kg); ks.connect(kc).connect(kcg);
  // Each path joins the output only while it's heard: an AI car never uses the cabin paths, a dry road has no spray.
  const bEng = new Branch(ctx, eg, g.output), bRoad = new Branch(ctx, rg, g.output), bSpray = new Branch(ctx, sg, g.output), bCab = new Branch(ctx, cg, g.output), bBoom = new Branch(ctx, rbg, g.output), bBlk = new Branch(ctx, kg, g.output), bBlkIn = new Branch(ctx, kcg, g.output);
  const hook = () => { const v = Math.min(sp / 25, 1.4); bEng.want(cab < 1 && on > 0); bRoad.want(v > 0.02); bSpray.want(wt * v > 1e-3); bCab.want(cab > 0 && on > 0); bBoom.want(cab > 0 && v > 0.02); bBlk.want(blk > 0 && v > 0.02 && cab < 1); bBlkIn.want(blk > 0 && v > 0.02 && cab > 0); };
  const rpm = w.parameters.get('rpm')!, load = w.parameters.get('load')!, pitch = w.parameters.get('pitch')!;
  w.parameters.get('gain')!.value = 1;
  g.pitchFn = (p) => { pitch.value = p; road.playbackRate.value = p; };
  const h = g as unknown as EngineHandle;
  const mix = () => {
    const t = ctx.currentTime, v = Math.min(sp / 25, 1.4);
    eg.gain.setTargetAtTime(gain * 0.9 * (1 - cab) * on, t, 0.08); cg.gain.setTargetAtTime(gain * 1.25 * cab * on, t, 0.08);
    rg.gain.setTargetAtTime(v * v * 0.35 * (1 - 0.85 * cab), t, 0.1); rbg.gain.setTargetAtTime(v * v * 0.6 * cab, t, 0.1);
    sg.gain.setTargetAtTime(wt * v * 0.09 * (1 - 0.7 * cab), t, 0.1);
    { const b = blk * v ** 0.85; kg.gain.setTargetAtTime(b * BLOCK_GAIN * (1 - cab), t, 0.06); kcg.gain.setTargetAtTime(b * BLOCK_GAIN * 0.9 * cab, t, 0.06); if (blk > 0) { const f = Math.max(18, sp / BLOCK); kb.frequency.setTargetAtTime(f, t, 0.1); kh.frequency.setTargetAtTime(f * 2.8, t, 0.1); } }
  };
  // Hybrid: recorded pulses re-timed to the rpm, brighter and louder with load (the recording is a free-revving
  // engine), fading back toward the synthesis far above the recording's own rpm where re-timing stops sounding real.
  // The recording owns the firing note: a dip that follows the rpm takes it out of the synthesis. With both playing it at
  // a phase that differs from car to car, it cancelled in some cars and doubled in others (11 dB apart, same class).
  let grains: { node: AudioWorkletNode; tilt: BiquadFilterNode; dip: BiquadFilterNode; gg: GainNode; f0: number; order: number; trim: number; k: number; span: number; fk: number; cut: number } | null = null;
  (h as { hybrid: boolean }).hybrid = false;
  h.setGrains = (src, trim = 1) => {
    if (grains || !src) return;
    const node = g.worklet('t74-grains', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { data: src.data, marks: src.marks, seed, lump: GRAIN_MIX[profileId]?.lump } });
    const mix = GRAIN_MIX[profileId] ?? { lp: 3000, trim: 1, k: 0.6, tilt: 9 };
    const tilt = g.filter('highshelf', 900, 0.7, 0), mlp = g.filter('lowpass', mix.lp, 0.7), gg = g.gain(0);
    node.connect(tilt).connect(mlp).connect(gg).connect(sum);
    node.parameters.get('gain')!.value = 1;
    const dip = g.filter('peaking', 100, 1, 0); w.disconnect(wsyn); w.connect(dip).connect(wsyn);
    grains = { node, tilt, dip, gg, f0: src.f0, order: src.strokes === 4 ? src.cyl / 2 : src.cyl, trim: trim * mix.trim, k: mix.k, span: mix.tilt, fk: mix.fk ?? 0, cut: mix.cut ?? 0.5 };
    (h as { hybrid: boolean }).hybrid = true;
    wsyn.gain.setTargetAtTime(0.5, ctx.currentTime, 0.05);
    lastR = -1; h.set(rpm.value, load.value, sp, wt);
  };
  let lastR = -1, lastL = -1;
  h.set = (r, l, speed, wet) => {
    // A car backing up has a negative speed, a braking one can have a negative load: both go through broken powers here (NaN, and the frame's sound broke off; missions 2, M15).
    speed = Number.isFinite(speed) ? Math.abs(speed) : 0; l = Number.isFinite(l) ? Math.max(0, Math.min(1, l)) : 0; r = Number.isFinite(r) ? Math.max(0, r) : 0;
    rpm.value = r; load.value = l; rlp.frequency.setTargetAtTime(250 + speed * 35, ctx.currentTime, 0.1);
    if (grains && (Math.abs(r - lastR) > 2 || Math.abs(l - lastL) > 0.01)) {
      lastR = r; lastL = l; const t = ctx.currentTime, rate = r / 60 * grains.order, ratio = rate / grains.f0;
      grains.node.parameters.get('rate')!.setTargetAtTime(Math.max(1, rate), t, 0.01);
      const w = ratio <= 2.4 ? 1 : Math.max(0.35, 1 - (ratio - 2.4) / 1.6 * 0.65);
      const solo = ENGINE_DEBUG.layer;
      grains.dip.frequency.setTargetAtTime(rate, t, 0.01); grains.dip.gain.setTargetAtTime(-16 * w * w, t, 0.03);
      // Pulse strength follows the synthesis's own model (load^0.8, rpm/redline), normalised at 2,000 rpm half load;
      // the pulse count per second already follows the rpm.
      const amp = (x: number, y: number) => (0.22 + 0.78 * Math.pow(y, 0.8)) * (0.45 + 0.55 * x / profile.redline);
      // Re-timed grains gain less level with rpm than a real engine does (measured, vehicle-check L): ratio^k restores
      // the synthesis's rpm curve; normalised at 2,000 rpm.
      const rr = Math.pow(ratio / (2000 / 60 * grains.order / grains.f0), grains.k);
      grains.gg.gain.setTargetAtTime(solo === 'synth' ? 0 : grains.trim * w * rr * amp(r, l) / amp(2000, 0.5) * (1 - grains.fk * l * l), t, 0.03); grains.tilt.gain.setTargetAtTime(-6 + grains.span * l, t, 0.03);
      wsyn.gain.setTargetAtTime(solo === 'grains' ? 0 : 1 - grains.cut * w, t, 0.05);
    }
    const run = Math.max(0, Math.min(1, (r - 120) / 280));
    if (Math.abs(speed - sp) > 0.2 || wet !== wt || Math.abs(run - on) > 0.02 || (run !== on && (run === 0 || run === 1))) { sp = speed; wt = wet; on = run; mix(); }
    hook();
  };
  h.setBlocks = (k) => { k = k > 0.02 ? Math.min(1, k) : 0; if (Math.abs(k - blk) > 0.05 || (k === 0 && blk > 0)) { blk = k; mix(); hook(); } };
  h.setCabin = (a) => { a = Math.max(0, Math.min(1, a)); if (a !== cab) { cab = a; mix(); hook(); } };
  hook();
  return h;
}

/** Period horns: dual-tone vibrating-disc car horn, nasal single-tone, and air horns. */
const HORNS: Record<string, { f: number[]; q: number; drive: number; bp: number; breath: number; /** the resonance's height (dB, 9) and a level trim (1) */ pk?: number; g?: number }> = {
  // Pitches from CC0 recordings of American horns (USC library, Freesound 438609, 438616, 438617, 675207, 675263): singles
  // near 278 and 378 Hz, pairs about a minor third apart (334+405, 344+419), a triple (292+346+453). They differ more in
  // tone than in pitch: a 1941 Buick's sound sits at 1-1.4 kHz, a beeping one's near 2 kHz, the 378 Hz one's in its note.
  car: { f: [340, 412], q: 2, drive: 3, bp: 1230, breath: 0, pk: 17, g: 0.62 },
  taxi: { f: [366, 446], q: 2, drive: 5, bp: 1650, breath: 0, pk: 14, g: 0.8 },
  compact: { f: [440], q: 3, drive: 0.7, bp: 900, breath: 0, pk: 5 }, // a small import's thin single note
  bus: { f: [212, 267], q: 1.8, drive: 2.5, bp: 900, breath: 0.08 },
  truck: { f: [156, 196, 248], q: 1.6, drive: 2.2, bp: 800, breath: 0.1 },
  // More 1970s variety (vehicles pick by id): a big sedan's low pair, a single note, a tired one with most of its sound in
  // the rattle around 2 kHz, a buzzy pair on a small import, a police car's triple.
  car_low: { f: [292, 346], q: 1.6, drive: 2, bp: 850, breath: 0 },
  car_single: { f: [378], q: 1, drive: 1.6, bp: 760, breath: 0, pk: 3 },
  car_worn: { f: [278], q: 3, drive: 9, bp: 2000, breath: 0.04, pk: 19, g: 0.6 },
  compact_dual: { f: [405, 492], q: 2, drive: 6.5, bp: 2600, breath: 0, pk: 15, g: 0.85 },
  police: { f: [292, 346, 453], q: 2, drive: 7, bp: 2600, breath: 0 },
};
/** Horn kinds per vehicle class; a vehicle keeps one (picked by its id). */
export const HORN_KINDS: Record<string, string[]> = {
  sedan: ['car', 'car_low', 'car_single', 'car_worn'], hardtop: ['car_low', 'car'], wagon: ['car', 'car_worn', 'car_single'], compact: ['compact', 'compact_dual'],
  taxi: ['taxi', 'car_worn'], police: ['police'], bus: ['bus'], box_truck: ['truck'], step_van: ['car_single', 'car_worn'], garbage: ['truck'],
};
export function hornSource(ctx: BaseAudioContext, noise: Noise, kind: string, seed: number, dur: number) {
  const g = new Graph(ctx); const h = HORNS[kind] ?? HORNS.car; const r = new Rng(seed);
  const real = new Float32Array(16), imag = new Float32Array(16); for (let k = 1; k < 16; k++) imag[k] = (k % 2 ? 1 : 0.45) / k;
  const wave = ctx.createPeriodicWave(real, imag);
  const bp = g.filter('peaking', h.bp, h.q, h.pk ?? 9); const lp = g.filter('lowpass', 5000, 0.7);
  const sum = g.gain((h.g ?? 1) / h.f.length);
  const oscs = h.f.map((f) => { const o = g.osc(wave, f * (1 + r.bi() * 0.015)); o.connect(g.shaper(h.drive)).connect(sum); return o; }); // each horn of a pair is its own diaphragm
  sum.connect(bp).connect(lp).connect(g.output);
  if (h.breath > 0) { const n = g.loop(noise.white); const nf = g.filter('bandpass', 1200, 1); const ng = g.gain(h.breath); n.connect(nf).connect(ng).connect(g.output); }
  // Attack/release envelope over the honk length.
  const env = g.output.gain; const base = g.output;
  const origStart = g.start.bind(g);
  g.start = (when, offset) => { env.setValueAtTime(0, when); env.linearRampToValueAtTime(0.5, when + 0.03); env.setValueAtTime(0.5, when + Math.max(0.02, dur - 0.05)); env.linearRampToValueAtTime(0, when + dur); origStart(when, offset); for (const o of g.srcs) try { o.stop(when + dur + 0.05); } catch { /* */ } };
  g.pitchFn = (p) => { for (const o of oscs) o.detune.value = 1200 * Math.log2(p); };
  void base;
  return g;
}

/** Electronic wail/yelp siren of the era (generic), through a horn-speaker band-pass. */
export function sirenSource(ctx: BaseAudioContext, mode: 'wail' | 'yelp' | 'hilo', seed: number) {
  const g = new Graph(ctx); const r = new Rng(seed);
  const o = g.osc('sawtooth', mode === 'hilo' ? 740 : 950);
  const lfo = g.osc(mode === 'hilo' ? 'square' : 'triangle', mode === 'wail' ? 0.17 + r.next() * 0.05 : mode === 'yelp' ? 3.2 : 0.9);
  const depth = g.gain(mode === 'hilo' ? 150 : 380); lfo.connect(depth).connect(o.frequency);
  const sh = g.shaper(2.5); const bp = g.filter('bandpass', 1300, 0.9); const lp = g.filter('lowpass', 3800, 0.7); const out = g.gain(0.5);
  o.connect(sh).connect(bp).connect(lp).connect(out).connect(g.output);
  g.pitchFn = (p) => { o.detune.value = 1200 * Math.log2(p); };
  return g;
}

export interface SkidHandle extends SourceGraph { setIntensity(x: number, speed: number): void; setSurface(s: SkidSurface): void }
/**
 * Tyre skid by surface: dry asphalt squeals (a pitched, jittering band + scrub); wet asphalt hisses and barely squeals;
 * steel (subway gratings, plates, the trolley rails) screeches higher and thinner; Belgian block / brick patches chatter.
 */
export type SkidSurface = 'asphalt' | 'wet' | 'steel' | 'cobble';
export function skidSource(ctx: BaseAudioContext, noise: Noise, seed: number): SkidHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const n = g.loop(noise.white); const bp = g.filter('bandpass', 1800, 7); const bp2 = g.filter('bandpass', 3100, 9);
  const o = g.osc('sawtooth', 800 + r.next() * 300); const ob = g.filter('bandpass', 900, 4); const og = g.gain(0.4);
  const jitter = g.osc('sine', 13); const jg = g.gain(35); jitter.connect(jg).connect(o.frequency);
  const mix = g.gain(0); n.connect(bp).connect(mix); n.connect(bp2).connect(mix); o.connect(ob).connect(og).connect(mix); mix.connect(g.output);
  const h = g as unknown as SkidHandle;
  const chatter = g.osc('square', 38); const cg = g.gain(0); chatter.connect(cg).connect(mix.gain);
  let surf: SkidSurface = 'asphalt';
  const S: Record<SkidSurface, { squeal: number; f0: number; band: number; q: number; chat: number }> = {
    asphalt: { squeal: 0.4, f0: 650, band: 1400, q: 7, chat: 0 }, wet: { squeal: 0.06, f0: 500, band: 2600, q: 1.2, chat: 0 },
    steel: { squeal: 0.6, f0: 1500, band: 3600, q: 10, chat: 0 }, cobble: { squeal: 0.15, f0: 550, band: 900, q: 2, chat: 0.5 },
  };
  h.setSurface = (x: SkidSurface) => { surf = x; const p = S[x], t = ctx.currentTime; og.gain.setTargetAtTime(p.squeal, t, 0.05); bp.Q.setTargetAtTime(p.q, t, 0.05); cg.gain.setTargetAtTime(p.chat, t, 0.05); };
  h.setIntensity = (x, speed) => { const t = ctx.currentTime, p = S[surf]; mix.gain.setTargetAtTime(Math.min(1, x) * 1.2, t, 0.04); o.frequency.setTargetAtTime(p.f0 + speed * 18, t, 0.1); bp.frequency.setTargetAtTime(p.band + speed * 25, t, 0.1); };
  g.pitchFn = (p) => { o.detune.value = 1200 * Math.log2(p); };
  return h;
}

export interface CabinHandle extends SourceGraph { set(o: { pinionHz: number; pinion: number; planetHz: number; planet: number; speedoHz: number; speedo: number }): void }
/**
 * Driver's-seat drivetrain tones: the rear axle's pinion whine (pinion revs x teeth, so it tracks road speed, louder on
 * drive and on the overrun than at a steady cruise), the automatic's planetary whine in the low gears, and the speedo
 * cable's whir behind the dash.
 */
export function cabinSource(ctx: BaseAudioContext, noise: Noise, seed: number): CabinHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const real = new Float32Array(4), imag = new Float32Array(4); imag[1] = 1; imag[2] = 0.25; imag[3] = 0.08;
  const wave = ctx.createPeriodicWave(real, imag);
  const p = g.osc(wave, 300), pg = g.gain(0); const wob = g.osc('sine', 0.7 + r.next() * 0.5), wg = g.gain(3); wob.connect(wg).connect(p.detune); p.connect(pg).connect(g.output);
  const q = g.osc(wave, 900), qg = g.gain(0); q.connect(qg).connect(g.output);
  const n = g.loop(noise.white2, 1), nb = g.filter('bandpass', 600, 6), ng = g.gain(0); n.connect(nb).connect(ng).connect(g.output);
  const h = g as unknown as CabinHandle;
  h.set = (o) => {
    const t = ctx.currentTime;
    p.frequency.setTargetAtTime(Math.max(20, o.pinionHz), t, 0.05); pg.gain.setTargetAtTime(o.pinion, t, 0.08);
    q.frequency.setTargetAtTime(Math.max(20, o.planetHz), t, 0.05); qg.gain.setTargetAtTime(o.planet, t, 0.08);
    nb.frequency.setTargetAtTime(Math.max(60, o.speedoHz), t, 0.1); ng.gain.setTargetAtTime(o.speedo, t, 0.1);
  };
  return h;
}

export interface BrakeHandle extends SourceGraph { set(amount: number): void }
/**
 * Brake squeal: a pad exciting a disc or drum mode (one per vehicle, 2-7 kHz) by stick-slip, so it wavers and
 * chatters; a second, non-harmonic plate mode joins it. Worn 1970s brakes squeal on light, slow stops.
 */
export function brakeSource(ctx: BaseAudioContext, noise: Noise, seed: number): BrakeHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const f0 = 2200 + r.next() * 4500;
  const a = g.osc('sine', f0), b = g.osc('sine', f0 * (2.3 + r.next() * 0.5)), bg = g.gain(0.25);
  const vib = g.osc('sine', 5 + r.next() * 4), vg = g.gain(f0 * 0.004); vib.connect(vg).connect(a.frequency);
  const mix = g.gain(0), am = g.gain(0.6);
  // Stick-slip: slow random amplitude from low-passed noise riding on the level.
  const n = g.loop(noise.white, 0.5 + r.next() * 0.3), nl = g.filter('lowpass', 14, 0.7), ng = g.gain(2.2); n.connect(nl).connect(ng).connect(am.gain);
  a.connect(am); b.connect(bg).connect(am); am.connect(mix).connect(g.output);
  const h = g as unknown as BrakeHandle;
  h.set = (x) => mix.gain.setTargetAtTime(Math.max(0, Math.min(1, x)) * 0.5, ctx.currentTime, 0.06);
  return h;
}

// ------------------------------------------------------------------------------------ water
export interface FlowHandle extends SourceGraph { set(flow: number): void }
/**
 * A tin downspout in the rain: water falling inside a hollow pipe (its air column rings, ~300-700 Hz, and gulps as
 * slugs of water pass) and spilling out of the shoe onto the pavement. `flow` 0..1.
 */
export function downspoutSource(ctx: BaseAudioContext, noise: Noise, seed: number): FlowHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const n = g.loop(noise.white, 0.9 + r.next() * 0.2);
  // Modulation multiplies (a unity gain node with the noise added to its gain), then the flow scales the result.
  const p1 = g.filter('bandpass', 320 + r.next() * 300, 5), p2 = g.filter('bandpass', 900 + r.next() * 500, 4), pm = g.gain(1), pg = g.gain(0);
  n.connect(p1).connect(pm); n.connect(p2).connect(pm); pm.connect(pg);
  // Gulps: slow random amplitude (slugs of water) on the pipe.
  const am = g.loop(noise.brown, 3 + r.next() * 2), amg = g.gain(0.9); am.connect(amg).connect(pm.gain);
  const sp = g.loop(noise.white2, 1), shp = g.filter('highpass', 1800, 0.7), slp = g.filter('lowpass', 7000, 0.7), sm = g.gain(1), sg = g.gain(0);
  sp.connect(shp).connect(slp).connect(sm).connect(sg);
  const fl = g.loop(noise.brown2, 6), flg = g.gain(0.6); fl.connect(flg).connect(sm.gain);
  pg.connect(g.output); sg.connect(g.output);
  const h = g as unknown as FlowHandle;
  h.set = (f) => { const t = ctx.currentTime, x = Math.max(0, Math.min(1, f)); pg.gain.setTargetAtTime(0.9 * x, t, 0.5); sg.gain.setTargetAtTime(0.35 * Math.sqrt(x), t, 0.5); };
  return h;
}
/** Gutter water running along the curb and cascading through a storm-drain grate into the catch basin below. */
export function drainSource(ctx: BaseAudioContext, noise: Noise, seed: number): FlowHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const n = g.loop(noise.pink, 0.95 + r.next() * 0.1), bp = g.filter('bandpass', 1400 + r.next() * 400, 0.8), cm = g.gain(1), cg = g.gain(0);
  n.connect(bp).connect(cm).connect(cg).connect(g.output);
  const am = g.loop(noise.brown, 8 + r.next() * 4), amg = g.gain(0.7); am.connect(amg).connect(cm.gain); // trickle chatter
  const low = g.loop(noise.brown2, 1), lp = g.filter('lowpass', 260, 0.8), res = g.filter('peaking', 140 + r.next() * 40, 4, 8), lg = g.gain(0); // the hollow basin
  low.connect(lp).connect(res).connect(lg).connect(g.output);
  const h = g as unknown as FlowHandle;
  h.set = (f) => { const t = ctx.currentTime, x = Math.max(0, Math.min(1, f)); cg.gain.setTargetAtTime(0.6 * x, t, 0.5); lg.gain.setTargetAtTime(0.5 * x, t, 0.5); };
  return h;
}
/** An opened fire hydrant: a high-pressure jet hissing and a heavy sheet of water slapping the street. */
export function hydrantSource(ctx: BaseAudioContext, noise: Noise, seed: number): FlowHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const j = g.drift(noise.white, 1), jh = g.filter('highpass', 2500, 0.7), jg = g.gain(0); j.connect(jh).connect(jg).connect(g.output);
  const w = g.drift(noise.pink, 0.9 + r.next() * 0.2), wb = g.filter('bandpass', 700, 0.6), wm = g.gain(1), wg = g.gain(0); w.connect(wb).connect(wm).connect(wg).connect(g.output);
  const s = g.loop(noise.brown, 10 + r.next() * 4), sgn = g.gain(0.5); s.connect(sgn).connect(wm.gain); // the sheet breaking up
  const h = g as unknown as FlowHandle;
  h.set = (f) => { const t = ctx.currentTime, x = Math.max(0, Math.min(1, f)); jg.gain.setTargetAtTime(0.35 * x, t, 0.3); wg.gain.setTargetAtTime(0.8 * x, t, 0.3); };
  return h;
}

// ------------------------------------------------------------------------------------ world emitters
export interface GratingHandle extends SourceGraph { set(rumble: number, air: number, screech: number): void }
/** Subway ventilation grating: rumble from below, the air push ahead of a train, flange squeal. */
export function gratingSource(ctx: BaseAudioContext, noise: Noise, seed: number): GratingHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const b = g.drift(noise.brown, 0.9 + r.next() * 0.2); const lp = g.filter('lowpass', 160, 0.9); const res = g.filter('peaking', 55 + r.next() * 15, 2, 8); const rg = g.gain(0);
  b.connect(lp).connect(res).connect(rg);
  // Rail joints: amplitude flutter on the rumble.
  const clack = g.osc('square', 4.5 + r.next()); const cg = g.gain(0); clack.connect(cg).connect(rg.gain);
  const p = g.drift(noise.pink, 1); const abp = g.filter('bandpass', 380, 0.6); const ag = g.gain(0); p.connect(abp).connect(ag);
  const w = g.drift(noise.white2); const sbp = g.filter('bandpass', 2900 + r.next() * 700, 14); const so = g.osc('sine', 3100 + r.next() * 500); const sg = g.gain(0);
  w.connect(sbp).connect(sg); so.connect(sg);
  const bR = new Branch(ctx, rg, g.output, 1.6), bA = new Branch(ctx, ag, g.output, 1.6), bS = new Branch(ctx, sg, g.output); // no train under the street: nothing to render
  const h = g as unknown as GratingHandle;
  h.set = (rumble, air, screech) => {
    const t = ctx.currentTime; rg.gain.setTargetAtTime(rumble * 1.6, t, 0.15); cg.gain.setTargetAtTime(rumble * 0.6, t, 0.15);
    ag.gain.setTargetAtTime(air * 0.9, t, 0.2); sg.gain.setTargetAtTime(screech * 0.08, t, 0.1);
    bR.want(rumble > 1e-4); bA.want(air > 1e-4); bS.want(screech > 1e-3);
    g.idle = bR.off && bA.off && bS.off;
  };
  return h;
}

/**
 * Con Ed steam: a soft hiss with a slow swell, over the low rumble of the leak in the vault. A stack (the orange and white
 * chimney) adds its own pipe note: an open tube 2.9 m long sounds near 59 Hz and its octaves.
 */
export function steamSource(ctx: BaseAudioContext, noise: Noise, seed: number, stack = false) {
  const g = new Graph(ctx); const r = new Rng(seed);
  const low = g.drift(noise.brown, 0.95 + r.next() * 0.1), llp = g.filter('lowpass', 170, 0.7), lp1 = g.filter('peaking', stack ? 118 : 90 + r.next() * 30, stack ? 5 : 1.5, stack ? 10 : 5), lg0 = g.gain(stack ? 0.45 : 0.6);
  low.connect(llp).connect(lp1).connect(lg0).connect(g.output);
  const n = g.drift(noise.pink, 0.95 + r.next() * 0.1); const hp = g.filter('highpass', 900, 0.7); const bp = g.filter('peaking', 2600 + r.next() * 800, 0.8, 4), soft = g.filter('lowpass', 6500, 0.5); const out = g.gain(0.6);
  const lfo = g.osc('sine', 0.21 + r.next() * 0.2); const lg = g.gain(0.18); lfo.connect(lg).connect(out.gain);
  n.connect(hp).connect(bp).connect(soft).connect(out).connect(g.output);
  return g;
}

/** Window AC unit: compressor hum, fan blade AM, and the loose-panel rattle. */
export function acUnitSource(ctx: BaseAudioContext, noise: Noise, seed: number, sag = 1) {
  const g = new Graph(ctx); const r = new Rng(seed);
  const real = new Float32Array(8), imag = new Float32Array(8); imag[1] = 1; imag[2] = 0.6; imag[3] = 0.25; imag[4] = 0.15;
  const hum = g.osc(ctx.createPeriodicWave(real, imag), 120 * sag * (1 + r.bi() * 0.003)); const hg = g.gain(0.05); hum.connect(hg).connect(g.output);
  const fan = g.loop(noise.pink, 0.9 + r.next() * 0.2); const fbp = g.filter('bandpass', 420 + r.next() * 300, 0.9); const fg = g.gain(0.45);
  const blade = g.osc('sine', (6 + r.next() * 4) * sag); const bg = g.gain(0.15); blade.connect(bg).connect(fg.gain);
  fan.connect(fbp).connect(fg).connect(g.output);
  const rat = g.loop(noise.white2); const rhp = g.filter('bandpass', 2400 + r.next() * 1500, 3); const rg = g.gain(0);
  const rl = g.osc('square', 2.5 + r.next() * 3); const rlg = g.gain(r.next() < 0.5 ? 0.12 : 0.03); rl.connect(rlg).connect(rg.gain);
  rat.connect(rhp).connect(rg).connect(g.output);
  return g;
}

/** Electrical hum of the city at night: transformers, ballasts and neon (60 Hz family). */
export function humSource(ctx: BaseAudioContext, noise: Noise) {
  const g = new Graph(ctx);
  const real = new Float32Array(32), imag = new Float32Array(32); for (let k = 1; k < 32; k++) imag[k] = (k % 2 === 0 ? 1 : 0.3) / Math.pow(k, 1.1);
  const o = g.osc(ctx.createPeriodicWave(real, imag), 60); const lp = g.filter('lowpass', 1800, 0.7); const og = g.gain(0.08);
  const n = g.loop(noise.white); const nb = g.filter('bandpass', 3200, 2); const ng = g.gain(0.015); const am = g.osc('sine', 120); const amg = g.gain(0.015); am.connect(amg).connect(ng.gain);
  o.connect(lp).connect(og).connect(g.output); n.connect(nb).connect(ng).connect(g.output);
  return g;
}

/** Whole-city roar: distant traffic, ventilation and harbour, two decorrelated channels. */
export interface RoarHandle extends SourceGraph { set(level: number, brightness: number): void }
export function roarSource(ctx: BaseAudioContext, noise: Noise): RoarHandle {
  const g = new Graph(ctx);
  const merger = ctx.createChannelMerger(2); g.nodes.push(merger);
  const chan = (buf: AudioBuffer, pbuf: AudioBuffer, ch: number, rate: number) => {
    const b = g.drift(buf, rate); const lp = g.filter('lowpass', 220, 0.6); const bg = g.gain(1.2);
    const p = g.drift(pbuf, rate * 1.01); const plp = g.filter('lowpass', 800, 0.5); const php = g.filter('highpass', 120, 0.5); const pg = g.gain(0.7);
    b.connect(lp).connect(bg).connect(merger, 0, ch); p.connect(plp).connect(php).connect(pg).connect(merger, 0, ch);
    return { plp, pg };
  };
  const a = chan(noise.brown, noise.pink, 0, 1), b = chan(noise.brown2, noise.white2, 1, 0.97);
  b.pg.gain.value = 0.18; b.plp.frequency.value = 600;
  merger.connect(g.output); g.output.gain.value = 0; // set() glides it up to level
  const h = g as unknown as RoarHandle;
  h.set = (level, bright) => { const t = ctx.currentTime; g.output.gain.setTargetAtTime(level, t, 0.8); a.plp.frequency.setTargetAtTime(500 + 900 * bright, t, 0.8); b.plp.frequency.setTargetAtTime(450 + 800 * bright, t, 0.8); };
  return h;
}

/** Light summer wind through the canyons: slow gusts of filtered noise. */
export interface WindHandle extends SourceGraph { set(gust: number, whistle: number, buffet?: number): void }
/**
 * Wind in the canyons: broadband rush whose level and brightness follow the gust (0..~2, driven by the ambience),
 * and a narrow whistle off building corners and window frames that sings only in strong gusts (pitch rises with speed).
 */
export function windSource(ctx: BaseAudioContext, noise: Noise, seed: number): WindHandle {
  const g = new Graph(ctx); const r = new Rng(seed);
  const n = g.drift(noise.pink, 0.8); const bp = g.filter('bandpass', 350, 0.5); const out = g.gain(0.25);
  n.connect(bp).connect(out).connect(g.output);
  const w = g.loop(noise.white2, 1), wb = g.filter('bandpass', 700 + r.next() * 300, 12), wg = g.gain(0); w.connect(wb).connect(wg).connect(g.output);
  const f0 = wb.frequency.value;
  const h = g as unknown as WindHandle;
  // Buffeting: the low, irregular pressure thump of a downdraft wrapping a corner (felt as much as heard); only where
  // the ambience says so (the Flatiron's prow). Pink noise under 140 Hz, gated by the gust.
  const bn = g.drift(noise.pink, 0.5), bl = g.filter('lowpass', 140, 0.7), bg = g.gain(0); bn.connect(bl).connect(bg).connect(g.output);
  h.set = (gust, whistle, buffet = 0) => { const t = ctx.currentTime, x = Math.max(0, gust); out.gain.setTargetAtTime(0.25 * x, t, 0.25); bg.gain.setTargetAtTime(0.45 * buffet * Math.max(0, x - 0.7) ** 1.5, t, 0.08); bp.frequency.setTargetAtTime(250 + 220 * x, t, 0.3); wg.gain.setTargetAtTime(0.5 * Math.max(0, whistle), t, 0.2); wb.frequency.setTargetAtTime(f0 * (0.85 + 0.25 * x), t, 0.3); };
  return h;
}

/** Generic worklet source (rain, walla, traffic sectors, voice, music, static). */
export function workletSource(ctx: BaseAudioContext, name: string, channels: number, processorOptions: Record<string, unknown> = {}) {
  const g = new Graph(ctx);
  const w = g.worklet(name, { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [channels], processorOptions });
  w.connect(g.output);
  return { graph: g as SourceGraph, node: w };
}

/** Low pass-by of a high airliner on approach (rumble with slow spectral sweep). */
export function aircraftSource(ctx: BaseAudioContext, noise: Noise, dur: number) {
  const g = new Graph(ctx);
  const b = g.loop(noise.brown); const lp = g.filter('lowpass', 300, 0.7); const p = g.loop(noise.pink); const bp = g.filter('bandpass', 700, 0.8); const pg = g.gain(0.3);
  const out = g.gain(0); b.connect(lp).connect(out); p.connect(bp).connect(pg).connect(out); out.connect(g.output);
  const s = g.start.bind(g);
  g.start = (when, off) => { const e = out.gain; e.setValueAtTime(0, when); e.linearRampToValueAtTime(0.8, when + dur * 0.45); e.linearRampToValueAtTime(0, when + dur); bp.frequency.setValueAtTime(900, when); bp.frequency.linearRampToValueAtTime(450, when + dur); s(when, off); };
  return g;
}
