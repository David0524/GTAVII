/**
 * The street after a shot (narrative's barks.shot_street): people shout as they run, whisper behind a mailbox, come back and ask. sim says who and when
 * (`pedGreets` with pool barks.shot_street, context run | hide | return); narrative's limits are kept here however many it sends. A witness on a pay
 * phone (gameplay's `witness` calling) says four lines in order, one voice, until the call is over or somebody stops it.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import { hyp } from '../core/hyp';
import { shotSpeaker } from '../dialogue/voiceKey';
import { setTimeoutAudio } from './ambience';

/** context: heard to (m), seconds between two, how many until it is quiet again */
const LIMIT: Record<string, [number, number, number]> = { run: [25, 0.6, 3], hide: [7, 5, 99], return: [20, 4, 4] };
export class ShotStreet {
  private last: Record<string, number> = {}; private n: Record<string, number> = {}; private calls = new Map<string, () => void>(); private peds: (() => readonly { id: number; x: number; z: number }[]) = () => [];
  womanOf: (id: number) => boolean | null | undefined = () => undefined; ground: (x: number, z: number) => number = () => 0;
  stats = { run: 0, hide: 0, return: 0, calls: 0 };
  /** `bark` answers with the line's length in seconds, 0 if there was none. */
  constructor(private env: Env, private bark: (context: string, at: () => Vec3, speaker: string) => Promise<number>) {}
  /** undefined: the game has not said how to ask; null: this person isn't drawn, so nobody sees who would be speaking. */
  private sex(id: number): boolean | null { const w = this.womanOf(id); return w === undefined ? id % 2 === 0 : w; }
  private far(x: number, z: number) { const l = this.env.vm.listener.position; return hyp(x - l[0], z - l[2]); }

  say(e: { id?: number; context?: string; x: number; z: number }) {
    const c = e.context ?? '', L = LIMIT[c]; if (!L || this.far(e.x, e.z) > L[0]) return; const t = this.env.ctx.currentTime, was = this.last[c] ?? -1e9;
    if (t - was > (c === 'run' ? 8 : 40)) this.n[c] = 0; if (t - was < L[1] || (this.n[c] ?? 0) >= L[2]) return; const w = this.sex(e.id ?? 0); if (w === null) return;
    this.last[c] = t; this.n[c] = (this.n[c] ?? 0) + 1; const h = c === 'hide' ? 0.8 : 1.6, at = (): Vec3 => { const p = this.peds().find((q) => q.id === e.id) ?? e; return [p.x, this.ground(p.x, p.z) + h, p.z]; };
    void this.bark(c, at, shotSpeaker(c, w)).then((ok) => { if (ok) this.stats[c as 'run']++; });
  }
  bindSim(sim: { readonly peds?: readonly unknown[] }) { this.peds = () => (sim.peds ?? []) as readonly { id: number; x: number; z: number }[]; }
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void }) {
    gp.on('witness', (e: { kind?: string; ped?: string | number; via?: string; duration?: number }) => {
      const key = String(e?.ped ?? ''), id = Number(key.replace(/^ped:/, '')); if (e.kind === 'silenced' || e.kind === 'panicked') { this.calls.get(key)?.(); return; } if (e.kind !== 'calling' || e.via !== 'payphone' || !(e.duration! > 1)) return;
      const p = this.peds().find((q) => q.id === id), w = p ? this.sex(id) : null; if (!p || w === null || this.calls.size) return;
      let live = true; const stop = () => { live = false; this.calls.delete(key); }; this.calls.set(key, stop); this.stats.calls++; const end = this.env.ctx.currentTime + e.duration!, steps = e.duration! < 18 ? ['phone.ask', this.env.rng.next() < 0.5 ? 'phone.what' : 'phone.who', 'phone.end'] : ['phone.ask', 'phone.what', 'phone.who', 'phone.end']; // (twelve seconds hold three)
      const next = (k: number) => { if (!live || k >= steps.length || this.env.ctx.currentTime > end + 1) return stop(); const q = this.peds().find((x) => x.id === id); if (!q) return stop(); if (this.far(q.x, q.z) > 12) { setTimeoutAudio(this.env, 1, () => next(k)); return; } // (nobody near enough to hear: the call goes on without us)
        void this.bark(steps[k], () => [q.x, this.ground(q.x, q.z) + 1.5, q.z], shotSpeaker(steps[k], w)).then((s) => setTimeoutAudio(this.env, s + 1.2, () => next(k + 1))); };
      next(0);
    });
  }
}
