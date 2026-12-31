/**
 * The sound of the menus: seven small sounds (synth/bake.ts, 'ui.menu.*') and, behind a held game, the city going on softly.
 *
 * They have an audio clock of their own. A menu stops the game's clock, so that every line, engine and siren goes on exactly where it stood; what is
 * heard meanwhile must therefore run beside it. It also works on the title, before the game's sound has loaded, and costs nothing in play: the clock
 * is stopped three seconds after the last menu sound.
 */
import { BAKERS } from '../synth/bake';
import { LOUDNESS, type LoudnessProfile } from '../config';

export const MENU_SOUNDS = ['move', 'choose', 'back', 'refuse', 'open', 'close', 'settle'] as const;
export type MenuSoundName = (typeof MENU_SOUNDS)[number];

/** What is played when several arrive together: opening a page also moves the choice, a choice also closes a list. The stronger one speaks. */
const RANK: Record<MenuSoundName, number> = { settle: 0, move: 1, close: 2, open: 3, back: 4, choose: 5, refuse: 6 };
/** Seconds during which a weaker sound keeps quiet after a stronger one. */
const COVER = 0.12;
/** The city behind a held game: this much of its level in play, and only its low half, so that it lies under the menu sounds and not over them. */
const CITY = 0.32, CITY_HZ = 1000, CITY_INSIDE_HZ = 350;
/** All seven together, against the city and the voices (tools/audio/menu-check.ts). */
const LEVEL = 2;

/** The rules without the sound, so they can be tested: what is played, how loud, which take. */
export class MenuRules {
  private last = { rank: -1, t: -9, name: '' as string }; private lastMove = -9; private run = 0; private take = new Map<string, number>();
  constructor(private rnd: () => number = Math.random) {}
  /** Null: say nothing. `takes`: how many variations there are. */
  ask(name: MenuSoundName, t: number, takes: number): { take: number; gain: number; rate: number } | null {
    const rank = RANK[name], gap = t - this.last.t; if (gap < COVER && (rank < this.last.rank || name === this.last.name && name !== 'move')) return null;
    let gain = 1;
    if (name === 'move') {
      const g = t - this.lastMove; if (g < 0.045) return null; // a mouse drawn across a list
      this.run = g < 0.2 ? this.run + 1 : 0; this.lastMove = t; gain = Math.max(0.5, 1 - 0.12 * this.run); // held down: it runs away under the finger
    }
    const old = this.take.get(name) ?? -1; let k = Math.floor(this.rnd() * (old < 0 || takes < 2 ? takes : takes - 1)); if (old >= 0 && takes > 1 && k >= old) k++; // never the same take twice
    this.take.set(name, k); this.last = { rank, t, name }; return { take: k, gain, rate: name === 'move' ? 0.985 + 0.03 * this.rnd() : 1 };
  }
}

export class MenuSound {
  private ctx: AudioContext | null = null; private out!: GainNode; private master!: GainNode; private ui!: GainNode; private city!: GainNode; private bufs = new Map<string, AudioBuffer[]>();
  private rules = new MenuRules(); private vol = { master: 1, ui: 1, ambience: 1 }; private trim = LOUDNESS.mobile.trimDb as number; private held = false; private sleepT: ReturnType<typeof setTimeout> | null = null;
  private bed: { src: AudioBufferSourceNode; g: GainNode } | null = null;
  readonly stats = { played: {} as Record<string, number>, kept: 0, bakeMs: 0, bakeMaxMs: 0 };
  private onHide = () => { if (!this.ctx) return; if (document.hidden) void this.ctx.suspend(); else if (this.held) void this.ctx.resume(); };
  /** `context`: tests, or an offline render. */
  constructor(private given?: BaseAudioContext) {}

  private ready(): AudioContext {
    if (this.ctx) return this.ctx;
    const c = this.ctx = (this.given as AudioContext | undefined) ?? new AudioContext({ latencyHint: 'interactive' }), g = () => c.createGain();
    this.out = g(); this.master = g(); this.ui = g(); this.city = g(); this.ui.connect(this.master); this.city.connect(this.master); this.master.connect(this.out).connect(c.destination); this.levels(true);
    if (!this.given) document.addEventListener('visibilitychange', this.onHide);
    return c;
  }
  private bake(n: MenuSoundName) {
    if (this.bufs.has(n)) return; const c = this.ready(), t0 = performance.now(), B = BAKERS[`ui.menu.${n}`];
    this.bufs.set(n, Array.from({ length: B.variants ?? 1 }, (_, k) => { const d = B.bake(1974 + k * 7919, c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d as Float32Array<ArrayBuffer>, 0); return b; }));
    const ms = performance.now() - t0; this.stats.bakeMs += ms; this.stats.bakeMaxMs = Math.max(this.stats.bakeMaxMs, ms);
  }
  /** Makes the sounds one by one while the game loads, so that the first menu does not wait for them. */
  prepare() { const next = MENU_SOUNDS.find((n) => !this.bufs.has(n)); if (!next) return; setTimeout(() => { this.bake(next); this.prepare(); }, 30); }
  private levels(now = false) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p: AudioParam, v: number) => { if (now) p.value = v; else p.setTargetAtTime(v, t, 0.03); };
    set(this.out.gain, Math.pow(10, this.trim / 20)); set(this.master.gain, this.vol.master ** 2); set(this.ui.gain, this.vol.ui ** 2); set(this.city.gain, this.vol.ambience ** 2);
  }
  setVolume(bus: string, v: number) { if (bus === 'master' || bus === 'ui' || bus === 'ambience') { this.vol[bus] = Math.max(0, Math.min(1, v)); this.levels(); } }
  setLoudness(p: LoudnessProfile) { this.trim = LOUDNESS[p].trimDb; this.levels(); }

  play(name: MenuSoundName, delay = 0): boolean {
    this.bake(name); const c = this.ready(); this.wake(); const B = this.bufs.get(name)!, a = this.rules.ask(name, performance.now() / 1000 + delay, B.length); if (!a) { this.stats.kept++; return false; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = B[a.take]; s.playbackRate.value = a.rate; g.gain.value = a.gain * (BAKERS[`ui.menu.${name}`].gain ?? 1) * LEVEL; s.connect(g).connect(this.ui); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(delay ? c.currentTime + delay : 0);
    this.stats.played[name] = (this.stats.played[name] ?? 0) + 1; return true;
  }

  /** The game is held behind a menu: `city` is the recorded street (or rain), `gain` how loud it was; indoors it comes through the wall. */
  hold(on: boolean, city?: { buffer: AudioBuffer; gain: number; inside: boolean } | null) {
    if (on === this.held) return; this.held = on;
    if (on) {
      if (!city) return; const c = this.ready(); this.wake(); const src = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); src.buffer = city.buffer; src.loop = true; lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = city.inside ? CITY_INSIDE_HZ : CITY_HZ;
      g.gain.setValueAtTime(0, c.currentTime); g.gain.setTargetAtTime(city.gain * CITY, c.currentTime + 0.05, 0.35); src.connect(lp).connect(g).connect(this.city); src.start(0, Math.random() * city.buffer.duration); this.bed = { src, g };
    } else { this.dropBed(); this.sleep(); }
  }
  private dropBed() { const b = this.bed; if (!b || !this.ctx) return; this.bed = null; const t = this.ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, 0.08); b.src.stop(t + 0.6); b.src.onended = () => { b.src.disconnect(); b.g.disconnect(); }; }
  private wake() { if (!this.ctx || this.given) return; if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume().catch(() => {}); this.sleep(); }
  private sleep() { if (this.sleepT) clearTimeout(this.sleepT); if (this.given) return; this.sleepT = setTimeout(() => { this.sleepT = null; if (!this.held) void this.ctx?.suspend(); }, 3000); }
  dispose() { if (this.sleepT) clearTimeout(this.sleepT); document.removeEventListener('visibilitychange', this.onHide); if (!this.given) void this.ctx?.close(); this.ctx = null; }
}
