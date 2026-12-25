/**
 * The march up Broadway (M28; narrative's content/chants.json, sim's march.view()): somebody near the front calls, the street answers, hands clap on the
 * beat. The answer is eight recorded people, each heard twice from different places in the column at slightly different pitch and moment: a crowd, not a choir.
 * It hushes while a named character speaks, waits between chants, and is over when Nick walks into the crowd (dlg.m28_owner). No drums: nobody carries one.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { Voice } from '../core/voices';
import { bufferSource } from '../synth/live';
import { hyp } from '../core/hyp';
import { Rng } from '../worklets/dsp';
import { setTimeoutAudio } from './ambience';

export interface MarchView { phase: 'off' | 'column' | 'gather'; front: { x: number; z: number }; tail: { x: number; z: number }; count: number; speed: number }
export interface Chant { id: string; call: string; answer: string; times: number }
export const MARCH_VOICES = 8;
export const chantCaller = (id: string) => `npc.march_call_${id.replace(/^chant\./, '')}`, chantVoice = (i: number) => `npc.march_${i + 1}`;
/** One turn, in seconds: the call, a breath, the answer, a breath; the clap falls four, six or eight times into it, about twice a second. Pure. */
export function turn(call: number, answer: number): { answerAt: number; length: number; beat: number } {
  const length = call + 0.18 + answer + 0.32, n = Math.max(4, 2 * Math.round(length / 0.56 / 2)); return { answerAt: call + 0.18, length, beat: length / n };
}

export class March {
  private rng = new Rng(280); private chants: Chant[] = []; private next = 0; private k = 0; private live: Voice[] = []; private over = false; private busyLoad = false; private was: MarchView['phase'] = 'off'; private quiet = false;
  view: (() => MarchView | null | undefined) | null = null; hush: () => boolean = () => false; ground: (x: number, z: number) => number = () => 0;
  stats = { chants: 0, turns: 0, voices: 0, claps: 0, hushed: 0 };
  constructor(private env: Env, private get: (speaker: string, text: string) => Promise<AudioBuffer | null>) {}
  setChants(c: Chant[]) { this.chants = c; }
  /** Nick is among them: the street has heard enough, somebody else calls now. */
  end() { this.over = true; this.fade(1.2); }
  private fade(s: number) { for (const v of this.live) v.stop(s); this.live = []; }
  /** A place in the column: `u` 0 at the tail, 1 at the front; a few metres to either side. */
  private spot(v: MarchView, u: number, side: number): Vec3 {
    const dx = v.front.x - v.tail.x, dz = v.front.z - v.tail.z, L = hyp(dx, dz); if (L < 4) { const a = u * Math.PI * 2, r = 2 + Math.abs(side) * 7; const x = v.front.x + Math.cos(a) * r, z = v.front.z + Math.sin(a) * r; return [x, this.ground(x, z) + 1.6, z]; }
    const x = v.tail.x + dx * u - (dz / L) * side * 5, z = v.tail.z + dz * u + (dx / L) * side * 5; return [x, this.ground(x, z) + 1.6, z];
  }
  /** How far along the column the listener is. */
  private along(v: MarchView) { const l = this.env.vm.listener.position, dx = v.front.x - v.tail.x, dz = v.front.z - v.tail.z, L2 = dx * dx + dz * dz; return L2 < 16 ? 0.5 : Math.max(0, Math.min(1, ((l[0] - v.tail.x) * dx + (l[2] - v.tail.z) * dz) / L2)); }

  update() {
    const v = this.view?.(); if (!v || v.phase === 'off') { if (this.was !== 'off') { this.fade(1.5); this.was = 'off'; this.over = false; } return; }
    const t = this.env.ctx.currentTime; if (this.was === 'off') { this.next = t + 3; this.k = 0; } this.was = v.phase; if (this.over || !this.chants.length) return;
    const hush = this.hush(); if (hush && !this.quiet) { this.stats.hushed++; this.fade(0.35); this.next = Infinity; } if (!hush && this.quiet) this.next = t + 1.5; this.quiet = hush;
    this.live = this.live.filter((x) => !x.stopped); if (hush || t < this.next || this.busyLoad) return;
    const p = this.spot(v, this.along(v), 0), l = this.env.vm.listener.position; if (hyp(p[0] - l[0], p[2] - l[2]) > 110) { this.next = t + 2; return; }
    const c = this.chants[this.k++ % this.chants.length]; this.busyLoad = true; void this.chant(c).catch(() => { this.next = this.env.ctx.currentTime + 5; }).finally(() => { this.busyLoad = false; });
  }
  private async chant(c: Chant) {
    const [call, ...folk] = await Promise.all([this.get(chantCaller(c.id), c.call), ...Array.from({ length: MARCH_VOICES }, (_, i) => this.get(chantVoice(i), c.answer))]); const some = folk.filter((b): b is AudioBuffer => !!b); const t0 = this.env.ctx.currentTime + 0.1;
    if (!call || some.length < 4) { this.next = t0 + 10; return; } if (this.quiet || this.over || this.was === 'off') { this.next = Math.max(this.next, t0 + 2); return; }
    const mid = some.map((b) => b.duration).sort((a, b) => a - b)[some.length >> 1], T = turn(call.duration, mid); this.stats.chants++; this.next = t0 + T.length * c.times + this.rng.range(9, 17);
    for (let i = 0; i < c.times; i++) setTimeoutAudio(this.env, 0.1 + i * T.length, () => this.once(call, some, mid, T, i));
  }
  private once(call: AudioBuffer, folk: AudioBuffer[], mid: number, T: ReturnType<typeof turn>, i: number) {
    const v = this.view?.(); if (!v || v.phase === 'off' || this.over || this.quiet) return; this.stats.turns++; const r = this.rng, u = this.along(v);
    const play = (b: AudioBuffer, at: Vec3, delay: number, rate: number, gain: number, priority: number) => { this.stats.voices++; this.live.push(this.env.vm.play({ name: 'march.voice', bus: 'ambience', category: 'crowd', priority, gain, at, occlude: true, wet: 1.2, delay, duration: b.duration / rate, build: (ctx) => bufferSource(ctx, b, { rate }) })); };
    play(call, this.spot(v, Math.min(1, u + 0.12), 0.2), 0, 1, 1.1, 6);
    // the first answer is thinner: not everybody knows it yet
    const n = i ? folk.length * 2 : folk.length; for (let k = 0; k < n; k++) { const b = folk[k % folk.length], pull = Math.max(0.92, Math.min(1.08, b.duration / mid)), rate = pull * r.range(0.96, 1.04); play(b, this.spot(v, Math.max(0, Math.min(1, u + r.range(-0.3, 0.3))), r.range(-1, 1)), T.answerAt + Math.abs(r.bi()) * 0.09, rate, r.range(0.5, 0.85), 5); }
    if (i) for (let b = 0; b * T.beat < T.length - 0.05; b++) for (let h = 0; h < 3; h++) { this.stats.claps++; this.env.oneShot('clap.hands', { category: 'crowd', bus: 'ambience', at: this.spot(v, Math.max(0, Math.min(1, u + r.range(-0.25, 0.25))), r.range(-1, 1)), gain: r.range(0.25, 0.5), rate: r.range(0.88, 1.14), delay: b * T.beat + Math.abs(r.bi()) * 0.035, priority: 3 }); }
  }
}
