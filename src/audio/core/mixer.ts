/**
 * Mix graph.
 *
 *   voices -> busIn[b] -> busVol[b] -> (duck: radio, ambience) -> (exterior filter: ambience) -> masterSum
 *   voices -> sendIn[b] -> sendVol[b] -> reverbIn -> early (canyon) + FDN (late) -> reverbOut -> masterSum
 *   dialogue busVol --key--> duckers          masterSum -> masterVol -> loudness trim -> TP limiter -> out
 *
 * User volumes act on both the dry bus and its reverb send, so a bus at 0 has no tail either.
 * Overheard/ambient speech enters a second dialogue input that does not key the duckers.
 */
import { BUSES, LOUDNESS, type BusId, type LoudnessProfile, type AudioQuality } from '../config';

type Ctx = BaseAudioContext;
type Bus = Exclude<BusId, 'master'>;

export interface ReverbParams {
  early: { dL: number; dR: number; gL: number; gR: number; dF: number; gF: number; dB: number; gB: number; flutter: number; gain: number };
  late: { rt60: number; damp: number; size: number; predelay: number; gain: number };
}

export class Mixer {
  readonly busIn = {} as Record<Bus, GainNode>;
  readonly sendIn = {} as Record<Bus, GainNode>;
  private busVol = {} as Record<Bus, GainNode>;
  private sendVol = {} as Record<Bus, GainNode>;
  readonly dialogueUnkeyed: GainNode;
  private dialogueUnkeyedVol: GainNode;
  private masterSum: GainNode; private masterVol: GainNode; private trim: GainNode; private comp: DynamicsCompressorNode;
  readonly limiter: AudioWorkletNode;
  private duckRadio: AudioWorkletNode; private duckAmb: AudioWorkletNode;
  /** The street (horns, sirens, AI traffic): ducked under any line, keyed or overheard, so dialogue stays intelligible
   *  (user playtest: "car horns are very loud, especially while there is dialogue"). Dry path and reverb send. */
  /** Tests: a muted dialogue voice still keys the duckers through here (it reaches no output). */
  readonly keyOnly: GainNode;
  private streetLine!: GainNode; private streetLineSend!: GainNode; private lineOn = false;
  readonly streetIn: GainNode; readonly streetSendIn: GainNode; private duckStreet: AudioWorkletNode; private duckStreetSend: AudioWorkletNode;
  private extFilter: BiquadFilterNode; private extGain: GainNode;
  /** HDR window: world bed and radio dip after loud events (gunfire) so they stay loud without raising the integrated level. */
  private hdrAmb: GainNode; private hdrRadio: GainNode;
  /** Room tone input: joins the ambience after the exterior filter (the room you're in isn't 'outside'). */
  readonly roomIn: GainNode; private roomVol: GainNode; private hdrUntil = 0; private hdrDepth = 0;
  private reverbIn: GainNode; private early: AudioWorkletNode; private fdn: AudioWorkletNode; private reverbOut: GainNode;
  readonly output: AudioNode;
  private nodes: AudioNode[] = [];
  readonly stats = { lineDucks: 0, duckStreetDb: 0, limiterGrDb: 0, nans: 0, /** freezes longer than 1 s the output faded out for */ stalls: 0, clips: 0, peakIn: 0, duckRadioDb: 0, over1dB: 0, over3dB: 0, maxGrDb: 0, hdrDb: 0, hdrEvents: 0 };
  meters: Partial<Record<BusId | 'reverb', AnalyserNode>> = {};

  constructor(private ctx: Ctx, q: AudioQuality, destination: AudioNode = ctx.destination) {
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; this.nodes.push(n); return n; };
    this.masterSum = g(); this.masterVol = g(); this.trim = g();
    this.limiter = new AudioWorkletNode(ctx, 't74-limiter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
    this.limiter.port.onmessage = (e) => { const d = e.data; this.stats.limiterGrDb = d.gr; this.stats.nans = d.nans; this.stats.stalls = d.stalls; this.stats.clips = d.clips; this.stats.peakIn = d.peakIn; this.stats.over1dB = d.over1dB; this.stats.over3dB = d.over3dB; this.stats.maxGrDb = d.maxGrDb; };
    this.nodes.push(this.limiter);
    this.comp = ctx.createDynamicsCompressor(); this.nodes.push(this.comp);
    this.masterSum.connect(this.masterVol).connect(this.trim).connect(this.comp).connect(this.limiter).connect(destination);
    this.output = this.limiter;

    const duck = (depth: number) => {
      const n = new AudioWorkletNode(ctx, 't74-duck', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2] });
      n.parameters.get('depth')!.value = depth; this.nodes.push(n); return n;
    };
    this.duckRadio = duck(-11); this.duckAmb = duck(-5);
    this.duckRadio.port.onmessage = (e) => { this.stats.duckRadioDb = e.data; };
    this.extFilter = ctx.createBiquadFilter(); this.extFilter.type = 'lowpass'; this.extFilter.frequency.value = 20000; this.extFilter.Q.value = 0.5; this.nodes.push(this.extFilter);
    this.extGain = g(); this.hdrAmb = g(); this.hdrRadio = g(); this.roomIn = g(); this.roomVol = g();

    for (const b of BUSES) {
      this.busIn[b] = g(); this.busVol[b] = g(); this.sendIn[b] = g(); this.sendVol[b] = g();
      this.busIn[b].connect(this.busVol[b]);
      if (b === 'radio') this.busVol[b].connect(this.duckRadio, 0, 0).connect(this.hdrRadio).connect(this.masterSum);
      else if (b === 'ambience') this.busVol[b].connect(this.duckAmb, 0, 0).connect(this.extFilter).connect(this.extGain).connect(this.hdrAmb).connect(this.masterSum);
      else this.busVol[b].connect(this.masterSum);
      this.sendIn[b].connect(this.sendVol[b]);
    }
    this.roomIn.connect(this.roomVol).connect(this.hdrAmb);
    this.busVol.dialogue.connect(this.duckRadio, 0, 1);
    this.busVol.dialogue.connect(this.duckAmb, 0, 1);
    this.dialogueUnkeyed = g(); this.dialogueUnkeyedVol = g();
    this.dialogueUnkeyed.connect(this.dialogueUnkeyedVol).connect(this.masterSum);
    // Street ducker: -10 dB, fast attack (20 ms), ~400 ms release, keyed by every line (keyed and overheard).
    const street = () => { const n = duck(-4); n.parameters.get('attack')!.value = 0.02; n.parameters.get('release')!.value = 0.4; this.busVol.dialogue.connect(n, 0, 1); this.dialogueUnkeyedVol.connect(n, 0, 1); return n; };
    this.duckStreet = street(); this.duckStreetSend = street(); this.duckStreet.port.onmessage = (e) => { this.stats.duckStreetDb = Math.min(this.stats.duckStreetDb, e.data); };
    this.keyOnly = g(); for (const d of [this.duckRadio, this.duckAmb, this.duckStreet, this.duckStreetSend]) this.keyOnly.connect(d, 0, 1);
    this.streetIn = g(); this.streetSendIn = g();
    // Line duck: while any line plays the street holds 12 dB down (fast attack, ~400 ms release after the line),
    // through the gaps between words; the signal ducker above adds a little on loud syllables.
    this.streetLine = g(); this.streetLineSend = g();
    this.streetIn.connect(this.streetLine).connect(this.duckStreet, 0, 0).connect(this.busIn.sfx); this.streetSendIn.connect(this.streetLineSend).connect(this.duckStreetSend, 0, 0).connect(this.sendIn.sfx);

    this.reverbIn = g(); this.reverbOut = g(1);
    for (const b of BUSES) if (b !== 'ui') this.sendVol[b].connect(this.reverbIn);
    this.early = new AudioWorkletNode(ctx, 't74-early', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
    this.fdn = new AudioWorkletNode(ctx, 't74-fdn', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { lines: q.fdnLines } });
    this.nodes.push(this.early, this.fdn);
    this.reverbIn.connect(this.early).connect(this.reverbOut);
    this.reverbIn.connect(this.fdn).connect(this.reverbOut);
    this.reverbOut.connect(this.masterSum);
    this.setLoudness('mobile');
  }

  get now() { return this.ctx.currentTime; }

  /**
   * HDR window: dip the ambience and radio buses by `db` (negative) right away, hold, then recover over
   * `release` s. A deeper event inside an active window deepens it; a shallower one only extends the hold.
   */
  hdr(db: number, hold = 0.25, release = 0.9) {
    const t = this.ctx.currentTime; const active = t < this.hdrUntil;
    const depth = active ? Math.min(this.hdrDepth, db) : db; this.hdrDepth = depth; this.hdrUntil = t + hold + release;
    const lin = Math.pow(10, depth / 20);
    for (const p of [this.hdrAmb.gain, this.hdrRadio.gain]) { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setTargetAtTime(lin, t, 0.008); p.setTargetAtTime(1, t + hold, release / 3); }
    this.stats.hdrDb = depth; this.stats.hdrEvents++;
  }

  setBusVolume(bus: BusId, v: number) {
    const lin = Math.max(0, Math.min(1, v)); const gv = lin * lin; // perceptual-ish (squared) taper for sliders
    const t = this.ctx.currentTime;
    // Before audio starts (settings applied at boot) jump straight there; afterwards glide (no zipper).
    const set = (p: AudioParam) => { if (t < 0.05) p.value = gv; else p.setTargetAtTime(gv, t, 0.03); };
    if (bus === 'master') { this.masterSet = gv; set(this.masterVol.gain); return; }
    set(this.busVol[bus].gain); set(this.sendVol[bus].gain);
    if (bus === 'ambience') set(this.roomVol.gain);
    if (bus === 'dialogue') set(this.dialogueUnkeyedVol.gain);
  }

  setLoudness(p: LoudnessProfile) {
    const L = LOUDNESS[p];
    this.trim.gain.setTargetAtTime(Math.pow(10, L.trimDb / 20), this.ctx.currentTime, 0.05);
    this.limiter.parameters.get('ceiling')!.value = L.ceilingDbtp;
    const c = this.comp, t = this.ctx.currentTime;
    c.threshold.setValueAtTime(L.comp.threshold, t); c.ratio.setValueAtTime(L.comp.ratio, t); c.knee.setValueAtTime(L.comp.knee, t);
    c.attack.setValueAtTime(L.comp.attack, t); c.release.setValueAtTime(L.comp.release, t);
  }

  /** A line is playing (keyed, phone or overheard): hold the street (horns, sirens, AI traffic) 12 dB down. */
  setLineActive(on: boolean) {
    if (on === this.lineOn) return; this.lineOn = on; const t = this.ctx.currentTime, g = on ? Math.pow(10, -12 / 20) : 1, tc = on ? 0.02 / 3 : 0.4 / 3; /* -12 dB reached well inside the 150 ms oversight asked for (horn-line-check D: ~55 ms from the voice starting), 400 ms release */
    for (const n of [this.streetLine, this.streetLineSend]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(g, t, tc); }
    if (on) this.stats.lineDucks++;
  }

  /** Inside a building: exterior ambience through walls and glass. amount 0 = street, 1 = deep inside. */
  /** `deep` (0..1): an interior deep inside its block (Grand Central's concourse): another 14 dB down, the low-pass halved. */
  /** Ramp the whole output between two shares of its set level, on the audio clock. */
  fadeMaster(from: number, to: number, s: number) { const g = this.masterVol.gain, v = this.masterSet, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(v * from, t); g.linearRampToValueAtTime(v * to, t + s); }
  private masterSet = 1;
  /** The game's heartbeat for the stall guard (limiter worklet): once per update. */
  heartbeat() { if (this.stallGuard) this.limiter.parameters.get('beat')!.value = (this.beatN = (this.beatN % 99999) + 1); }
  private beatN = 0; stallGuard = true;
  setStallGuard(on: boolean) { this.stallGuard = on; if (!on) this.limiter.parameters.get('beat')!.value = 0; }
  /** Fade the whole output out (15 ms) or in (30 ms) around a suspend, so neither end clicks. */
  setOpen(on: boolean) { this.limiter.parameters.get('open')!.value = on ? 1 : 0; }
  /** Tests: the reverb return's gain (1 = normal). */
  setReverbReturn(g: number) { this.reverbOut.gain.value = g; }
  setExterior(amount: number, deep = 0) {
    const t = this.ctx.currentTime, a = Math.max(0, Math.min(1, amount)), d = Math.max(0, Math.min(1, deep)) * a;
    this.extFilter.frequency.setTargetAtTime(20000 * Math.pow(650 / 20000, a) * (1 - 0.5 * d), t, 0.12);
    this.extGain.gain.setTargetAtTime((1 - 0.68 * a) * 10 ** (-14 * d / 20), t, 0.12);
  }

  setReverb(p: ReverbParams, tc = 0.4) {
    const t = this.ctx.currentTime;
    const set = (n: AudioWorkletNode, k: string, v: number) => n.parameters.get(k)!.setTargetAtTime(v, t, tc);
    for (const [k, v] of Object.entries(p.early)) set(this.early, k, v);
    // FDN coefficients are recomputed on change; step them rather than automating every block.
    for (const [k, v] of Object.entries(p.late)) {
      const prm = this.fdn.parameters.get(k)!;
      if (k === 'gain' || k === 'predelay') prm.setTargetAtTime(v, t, tc); else prm.value = v;
    }
  }

  enableMeters() {
    if (Object.keys(this.meters).length) return this.meters;
    const mk = (src: AudioNode, k: BusId | 'reverb') => { const a = this.ctx.createAnalyser(); a.fftSize = 1024; a.smoothingTimeConstant = 0; src.connect(a); this.meters[k] = a; this.nodes.push(a); };
    for (const b of BUSES) mk(this.busVol[b], b);
    mk(this.reverbOut, 'reverb'); mk(this.limiter, 'master');
    return this.meters;
  }

  dispose() {
    for (const n of this.nodes) { try { n.disconnect(); } catch { /* */ } if (n instanceof AudioWorkletNode) { n.port.onmessage = null; n.port.postMessage('dispose'); } }
    this.nodes = [];
  }
}
