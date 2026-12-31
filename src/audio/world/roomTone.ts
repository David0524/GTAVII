/**
 * Room tone by interior kind, faded in by the doorway blend (0 = street, 1 = deep inside).
 * diner: ceiling fans and the griddle; bar: jukebox (a radio feed through a jukebox speaker) and
 * low talk; precinct: fluorescent hum and typewriters; sro: fan and hum; loft: sewing machines;
 * cinema: projector and a muffled soundtrack; shop: fan; subway: train rumble; stairwell: nothing
 * (the city through the door does it); rooftop: wind and the city below, unmuffled.
 */
import type { Env } from '../env';
import type { Voice, SourceGraph } from '../core/voices';
import { driftSource, acUnitSource, humSource, windSource, gratingSource, workletSource, type GratingHandle } from '../synth/live';
import type { RadioSystem } from '../radio/radio';
import { Rng } from '../worklets/dsp';
import { hyp } from '../core/hyp';
import { recipeFor, type Recipe, type Layer, type Season } from './roomRecipes';

/** Sizzle/rattle/needle textures: amplitude-modulated band-limited noise. */
function textured(ctx: BaseAudioContext, buf: AudioBuffer, f: number, q: number, am: number, depth: number, gain: number): SourceGraph {
  const n = driftSource(ctx, buf), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; // (a room is quiet: a 2.5 s noise loop shows)
  const g = ctx.createGain(); g.gain.value = gain * (1 - depth); const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = am; const lg = ctx.createGain(); lg.gain.value = gain * depth;
  lfo.connect(lg).connect(g.gain); n.output.connect(bp).connect(g);
  const nodes: AudioNode[] = [bp, g, lfo, lg];
  return { output: g, start: (w, o) => { n.start(w, o); lfo.start(w); }, stop: (w) => { try { n.stop(w); lfo.stop(w); } catch { /* */ } }, dispose: () => { n.dispose(); for (const x of nodes) { try { (x as AudioScheduledSourceNode).stop?.(); } catch { /* */ } x.disconnect(); } } };
}
function lowpassed(ctx: BaseAudioContext, g: SourceGraph, f: number): SourceGraph {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.6; g.output.connect(lp);
  return { output: lp, start: (w, o) => g.start(w, o), stop: (w) => g.stop(w), dispose: () => { g.dispose(); lp.disconnect(); }, setPitch: () => {} };
}
function mix(ctx: BaseAudioContext, parts: SourceGraph[]): SourceGraph {
  const out = ctx.createGain(); for (const p of parts) p.output.connect(out);
  return { output: out, start: (w, o) => parts.forEach((p) => p.start(w, o)), stop: (w) => parts.forEach((p) => p.stop(w)), dispose: () => { parts.forEach((p) => p.dispose()); out.disconnect(); }, setPitch: () => {} };
}

/** Interiors without the recorded room air (open to the sky, or full of trains). */
const NO_AIR = new Set(['rooftop', 'subway']);
/** Recorded room air: dB under the room tone as measured while it plays (RMS), and a ceiling on its gain. */
const AIR_UNDER = 12, ROOM_AIR_MAX = 0.3;
/**
 * Recorded beds per room type (CC0, docs/licenses/ASSETS.md) in place of the generic air, by hero id or kind. They carry
 * the room's own character, so they sit closer: BED_UNDER dB under the recipe, measured the same way as the air.
 */
const BED_BY: Record<string, string> = {
  'interior.pennington_er': 'rec.room.hospital', hospital: 'rec.room.hospital',
  'interior.velvet_moon_auditorium': 'rec.room.cinema_house', cinema: 'rec.room.cinema_house',
  'interior.velvet_moon_lobby': 'rec.room.cinema_lobby', cinema_lobby: 'rec.room.cinema_lobby',
  'interior.station_house_desk': 'rec.room.precinct', precinct: 'rec.room.precinct',
};
const BED_UNDER = 8;

/** Kinds with hand-built graphs below (cinema film, subway trains, rooftop wind, the original bar/diner...). */
const LEGACY = new Set(['cinema', 'subway', 'rooftop', 'stairwell']);

/** Sounds a member of staff makes, and sounds anyone in the room makes; the rest belong to the building. */
const BY_STAFF = /^food\.(egg|scrape|passbell|pour)|^(register\.ring|vendor\.(change|bell|steam)|ui\.move|impact\.(light|metal)|glass|keycut|clipper\.buzz|cart\.rattle|air\.ratchet)$/, BY_ANYONE = /^food\.(plate|spoon)|^(paper\.crumple|foley\.cloth|billiard\.click|fence\.rattle)$/;
/** Who is at work, as sim decides it (sim/occupancy.ts isStaff): `staff_*`, and the older plain names (counterman, cook, barber) that aren't the public's. */
const PUBLIC = /customer|patron|diner|commuter|browser|buyer|visitor|traveler|sleeper|parishioner|moviegoer|pool_player|member|guest_lounge|boxer|lobby_wait|bettor|resident_stoop|waiting|messenger|pigeon_keeper|sunbather|garment_worker/;
export const worksHere = (role: string) => /^staff_|^garment_worker$/.test(role) || (!/^(public_|resident)/.test(role) && !PUBLIC.test(role));
interface Person { id: number; x: number; y: number; z: number; role?: string; speed: number }

export class RoomTone {
  private kind: string | null = null; private voice: Voice | null = null; private rng = new Rng(808); private typeT = 0;
  private grating: GratingHandle | null = null;
  constructor(private env: Env, private radio: RadioSystem) {}

  private id: string | null = null; private recipe: Recipe | null = null; private evT: number[] = [];
  /** Interior kind (and the hero id, when the engine passes it: see ENGINE_REQUESTS 16) and the doorway blend. */
  set(kind: string | null, blend: number, id: string | null = null) {
    if (kind !== this.kind || id !== this.id) {
      this.spots.clear(); this.entry = null; this.talk.length = 0; this.work.length = 0; this.peopleT = 0;
      this.voice?.stop(0.4); this.voice = null; this.grating = null; this.kind = kind; this.id = id; this.air?.stop(0.4); this.air = null;
      this.recipe = LEGACY.has(kind ?? '') && !(id && recipeFor(null, id)) ? null : recipeFor(kind, id);
      this.evT = (this.recipe?.events ?? []).map((e) => this.rng.range(0.3, 1) * e[1]);
      if (kind) this.voice = this.start(kind);
    }
    this.blend = Math.max(0, Math.min(1, blend)); this.voice?.setGain(this.blend); this.air?.setGain(this.blend * this.airK);
  }
  private blend = 0;
  /**
   * Who is in the room (the game's sim: its occupants, with their roles and places). Talk is as thick as the people
   * there, machines run only with someone at them, a register or a typewriter sounds where a member of staff is, and
   * paper or a coat where anyone is. Without a sim that knows (tests, the title), a full room at fixed places.
   */
  bindSim(sim: { occupants?: readonly Person[] }) { this.sim = sim; }
  private sim: { occupants?: readonly Person[] } | null = null; private staff: Person[] = []; private folk: Person[] = []; private known = false; private peopleT = 0;
  private talk: { g: GainNode; talkers: number }[] = []; private work: GainNode[] = [];
  private people(dt: number) {
    if ((this.peopleT -= dt) > 0) return; this.peopleT = 0.5; const occ = this.sim?.occupants, l = this.env.vm.listener.position, t = this.env.ctx.currentTime;
    // Only the furnished main rooms are peopled by the sim; elsewhere (a small shop) nobody is known either way.
    this.known = !!occ && !!this.id?.startsWith('interior.'); this.staff.length = this.folk.length = 0;
    if (this.known) for (const p of occ!) if (hyp(p.x - l[0], p.z - l[2]) < 30 && Math.abs(p.y - l[1] + 1.6) < 3) { this.folk.push(p); if (p.role && worksHere(p.role)) this.staff.push(p); }
    const n = this.folk.length;
    for (const w of this.talk) w.g.gain.setTargetAtTime(this.known ? Math.min(1, Math.sqrt(Math.max(0, n - 1) / (w.talkers * 1.5))) : 1, t, 0.8); // (one person alone doesn't talk)
    for (const g of this.work) g.gain.setTargetAtTime(this.known ? Math.min(1, Math.sqrt(this.staff.length / 6)) : 1, t, 0.8);
  }
  /** Where a room sound comes from: its maker, else one fixed place in the room for as long as the player stays; null: nobody to make it. */
  private spots = new Map<string, [number, number, number]>(); private entry: [number, number, number, number, number] | null = null;
  private place(fam: string): [number, number, number] | null {
    const l = this.env.vm.listener, L = l.position, by = BY_STAFF.test(fam) ? this.staff : BY_ANYONE.test(fam) ? this.folk : null;
    if (this.known && fam.startsWith('step.')) return null; // people's own steps are heard where they walk
    if (this.known && by) { if (!by.length) return null; const p = by[Math.min(by.length - 1, this.rng.next() * by.length | 0)]; return [p.x, p.y + 1, p.z]; }
    this.entry ??= [L[0], L[1], L[2], l.forward[0], l.forward[2]]; const [ex, ey, ez, fx, fz] = this.entry;
    if (fam === 'door.slam') return this.known ? null : [ex - fx * 5, ey - 0.6, ez - fz * 5]; // the way in, behind you (a room whose people are known has doors that open for them)
    let q = this.spots.get(fam); if (!q) { const a = Math.atan2(fz, fx) + (by ? this.rng.range(-0.35, 0.35) : this.rng.range(-1.3, 1.3)), d = by ? this.rng.range(3, 5) : this.rng.range(3, 7); this.spots.set(fam, (q = [ex + Math.cos(a) * d, ey - 0.6, ez + Math.sin(a) * d])); }
    return q;
  }
  /** New York's heating season: October through May (steam heat on). */
  private inSeason(s?: Season) { if (!s) return true; const mo = +this.env.clock.date.slice(5, 7); const heat = mo >= 10 || mo <= 5; return s === 'heat' ? heat : !heat; }
  /**
   * The room's air: a CC0 recording of a city apartment's room tone (traffic through the walls, the building's own
   * low hum) under the synthesized recipe, in every interior but the open or train-filled ones. Starts once resident;
   * without it the recipe plays alone, as before.
   * Level: AIR_UNDER dB under the room's own tone, measured as it plays (an analyser on the recipe's output, read four
   * times a second, mean square smoothed over ~3 s). A fixed level sat only ~4 dB under the quiet rooms and made them
   * sound alike (tools/audio/rooms-check.ts B); a room's noise floor follows the room.
   */
  private tap: AnalyserNode | null = null; private recipeMs = 0; private airMs = 0; private airK = 0; private tapT = 0; private tapBuf = new Float32Array(2048); private airUnder = AIR_UNDER;
  private air: Voice | null = null;
  private airUpdate(dt: number) {
    if (this.air && this.tap && (this.tapT += dt) >= 0.25) {
      this.tapT = 0; this.tap.getFloatTimeDomainData(this.tapBuf); let e = 0; for (const v of this.tapBuf) e += v * v; e /= this.tapBuf.length;
      this.recipeMs = this.recipeMs ? this.recipeMs + (e - this.recipeMs) * 0.08 : e;
      this.airK = this.airMs > 0 ? Math.min(ROOM_AIR_MAX, Math.sqrt(this.recipeMs / this.airMs) * 10 ** (-this.airUnder / 20)) : 0; this.air.setGain(this.blend * this.airK);
    }
    if (this.air || !this.kind || NO_AIR.has(this.kind) || !this.env.recordings) { if (this.air && !this.env.recordings) { this.air.stop(0.3); this.air = null; } return; }
    const fam = (this.id && BED_BY[this.id]) || BED_BY[this.kind] || 'rec.room', buf = this.env.bank.get(fam, 0) ?? this.env.bank.get('rec.room', 0); if (!buf) return;
    this.airUnder = fam !== 'rec.room' && this.env.bank.has(fam) ? BED_UNDER : AIR_UNDER;
    { const x = buf.getChannelData(0); let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; this.airMs = e / x.length; } this.airK = 0;
    this.air = this.env.vm.play({ name: `room.air`, bus: 'ambience', category: 'bed', priority: 5, loop: true, gain: 0, room: true, build: (ctx) => driftSource(ctx, buf) });
  }

  private start(kind: string): Voice | null {
    const env = this.env, noise = env.noise;
    const recipe = this.recipe;
    const build = (ctx: BaseAudioContext): SourceGraph => {
      if (recipe) return mix(ctx, recipe.layers.filter((l) => this.inSeason(l.season)).map((l) => this.layer(ctx, l)));
      switch (kind) {
        case 'diner': return mix(ctx, [acUnitSource(ctx, noise, 11), textured(ctx, noise.white, 5200, 0.8, 9, 0.6, 0.05)]);
        case 'bar': { const w = workletSource(ctx, 't74-walla', 2, { seed: 77, talkers: 4 }); w.node.parameters.get('density')!.value = 0.5; w.node.parameters.get('gain')!.value = 0.5; return this.radio.enabled ? mix(ctx, [this.radio.worldSpeaker(ctx, this.radio.stations[0].id, 'bar'), w.graph]) : w.graph; }
        case 'precinct': return mix(ctx, [humSource(ctx, noise), acUnitSource(ctx, noise, 12)]);
        case 'sro': return mix(ctx, [acUnitSource(ctx, noise, 13), humSource(ctx, noise)]);
        case 'loft': return mix(ctx, [textured(ctx, noise.white2, 2400, 2.5, 21, 0.85, 0.12), textured(ctx, noise.pink, 700, 1, 21, 0.7, 0.1)]);
        case 'cinema': { const m = workletSource(ctx, 't74-music', 2, {}); m.node.port.postMessage({ cmd: 'track', seed: 1959, bpm: 70, style: 1, offset: 0, gain: 0.5 }); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; m.graph.output.connect(lp); const film: SourceGraph = { output: lp, start: (w, o) => m.graph.start(w, o), stop: (w) => m.graph.stop(w), dispose: () => { m.node.port.postMessage({ cmd: 'dispose' }); m.graph.dispose(); lp.disconnect(); } };
          return mix(ctx, [textured(ctx, noise.white, 1800, 1.5, 24, 0.9, 0.04), film]); }
        case 'subway': { const g = gratingSource(ctx, noise, 5); this.grating = g; return g; }
        case 'rooftop': return mix(ctx, [windSource(ctx, noise, 9), windSource(ctx, noise, 10)]);
        default: return acUnitSource(ctx, noise, 14);
      }
    };
    const tapped = (ctx: BaseAudioContext): SourceGraph => { const g = build(ctx), an = ctx.createAnalyser(); an.fftSize = 2048; g.output.connect(an); this.tap = an; this.recipeMs = 0; const d = g.dispose; g.dispose = () => { an.disconnect(); if (this.tap === an) this.tap = null; d(); }; return g; };
    return env.vm.play({ name: `room.${kind}`, bus: 'ambience', category: 'bed', priority: 6, loop: true, gain: 0, room: true, build: tapped });
  }

  private layer(ctx: BaseAudioContext, l: Layer): SourceGraph {
    const noise = this.env.noise, scale = (g: SourceGraph, k = 1): SourceGraph => { const out = ctx.createGain(); out.gain.value = k; g.output.connect(out); return { output: out, start: (w, o) => g.start(w, o), stop: (w) => g.stop(w), dispose: () => { g.dispose(); out.disconnect(); } }; }; // Graph is a class: a spread would drop its methods
    switch (l.t) {
      case 'ac': return scale(acUnitSource(ctx, noise, l.seed), l.gain ?? 1);
      case 'hum': return scale(humSource(ctx, noise), l.gain ?? 1);
      case 'wind': return scale(windSource(ctx, noise, l.seed), l.gain ?? 1);
      case 'tex': { const x = textured(ctx, l.noise === 'white' ? noise.white : l.noise === 'pink' ? noise.pink : noise.brown, l.f, l.q, l.am, l.depth, l.gain); if (!l.work) return x; const g = scale(x); this.work.push(g.output as GainNode); return g; }
      case 'walla': { const w = workletSource(ctx, 't74-walla', 2, { seed: 70 + l.talkers, talkers: l.talkers }); w.node.parameters.get('density')!.value = l.density; w.node.parameters.get('excite')!.value = l.excite ?? 0.2; w.node.parameters.get('gain')!.value = l.gain; if (l.lp) return lowpassed(ctx, w.graph, l.lp); const g = scale(w.graph); this.talk.push({ g: g.output as GainNode, talkers: l.talkers }); return g; } // (behind a wall: not the room's own people)
      case 'film': { const m = workletSource(ctx, 't74-music', 2, {}); m.node.port.postMessage({ cmd: 'track', seed: 1959, bpm: 70, style: 1, offset: 0, gain: l.gain }); const g = lowpassed(ctx, m.graph, l.lp); const d = g.dispose; g.dispose = () => { m.node.port.postMessage({ cmd: 'dispose' }); d(); }; return g; }
    }
  }

  /** The reverb profile this room uses (a recipe can borrow another kind's, e.g. the concourse). */
  get reverbKind() { return this.recipe?.reverb ?? this.kind; }

  update(dt: number) {
    this.airUpdate(dt); if (this.kind) this.people(dt);
    if (!this.kind || !this.voice) return;
    // The room's signature one-shots, a few metres off in the room, scaled by the doorway blend.
    const ev = this.recipe?.events; if (ev && this.env.live) ev.forEach((e, i) => {
      if ((this.evT[i] -= dt) > 0) return; this.evT[i] = e[1] * this.rng.range(0.5, 1.5); if (!this.inSeason(e[5])) return;
      const at = this.place(e[0]); if (at) this.env.oneShot(e[0], { category: 'emitter', bus: 'ambience', room: true, gain: e[2] * this.voice!.gain, at, rate: this.rng.range(e[3], e[4]) });
    });
    if (this.kind === 'subway' && this.grating) { const t = (this.env.ctx.currentTime % 240) / 240; const r = Math.max(0, Math.sin(t * Math.PI * 2)) ** 3; this.grating.set(0.2 + r * 0.8, r * 0.6, r > 0.8 ? 0.3 : 0); }
    if (this.recipe?.machine === 'teleprinter' && this.env.live) this.teleprinter(dt);
    if (this.kind === 'precinct' && this.env.live && (this.typeT -= dt) <= 0) {
      // Typewriters: bursts of keys with the carriage bell now and then (baked UI tick doubles as a key).
      this.typeT = this.rng.range(0.08, 0.2) + (this.rng.next() < 0.08 ? this.rng.range(1, 4) : 0);
      const at = this.place('ui.move'); if (at) this.env.oneShot(this.rng.next() < 0.03 ? 'ui.select' : 'ui.move', { category: 'emitter', bus: 'ambience', gain: 0.25 * this.voice.gain, at, rate: this.rng.range(0.85, 1.1) });
    }
  }
  /** A teleprinter behind the counter: messages of 5-25 s at ~10 characters a second (a machine: steady, not a typist),
   *  a carriage return's thump every ~7 s of printing, the bell at a message's end, 4-30 s of quiet between messages. */
  private tpT = 0; private tpLeft = 0; private tpLine = 0;
  stats = { tpChars: 0, tpReturns: 0, tpMessages: 0 };
  private teleprinter(dt: number) {
    if ((this.tpT -= dt) > 0) return;
    const at = this.place('teleprinter')!, g = this.voice?.gain ?? 1;
    if (this.tpLeft <= 0) { this.tpLeft = this.rng.range(5, 25); this.tpLine = 0; this.tpT = this.rng.range(4, 30); this.stats.tpMessages++; this.env.oneShot('vendor.bell', { category: 'emitter', bus: 'ambience', room: true, gain: 0.07 * g, at, rate: 2.6 }); /* the machine's small bell */ return; }
    const step = 0.1 * this.rng.range(0.97, 1.03); this.tpT = step; this.tpLeft -= step; this.tpLine += step;
    if (this.tpLine > 7) { this.tpLine = 0; this.tpT = 0.35; this.stats.tpReturns++; this.env.oneShot('impact.light', { category: 'emitter', bus: 'ambience', room: true, gain: 0.12 * g, at, rate: 1.5 }); return; }
    this.stats.tpChars++; this.env.oneShot(this.rng.next() < 0.15 ? 'ui.select' : 'ui.move', { category: 'emitter', bus: 'ambience', room: true, gain: 0.16 * g, at, rate: this.rng.range(0.7, 0.8) });
  }
  dispose() { this.voice?.stop(0.05); this.voice = null; this.air?.stop(0.05); this.air = null; }
}
