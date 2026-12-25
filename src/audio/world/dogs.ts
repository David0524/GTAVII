/**
 * Dogs on the leash (sim 4cf290e6: wildlife species 'dog', leashedTo its walker), oversight 2026-12-10: sparse and
 * distance-attenuated. CC0 recordings only (rec.dog.bark: four dogs; rec.dog.tags: a collar shaken), group 'dogs',
 * loaded when the first dog comes within 80 m.
 *  - Tags: a walking dog within 12 m jingles every 0.6-1.2 s (a trotting gait); standing still, it doesn't.
 *  - Barks: about one per dog per 90 s within 60 m, now and then a double; one bark at a time and at least 8 s between
 *    any two, so a park full of dogs is not a kennel. When the sim says a dog barked (`dogBark` {id, x, z}), that
 *    replaces the guess.
 *  - Outdoors only. Each dog keeps one voice (its bark variant by id).
 */
import type { Env } from '../env';
import { Rng } from '../worklets/dsp';
import { hyp } from '../core/hyp';

interface DogView { id: number; species: string; x: number; y?: number; z: number; speed?: number; leashedTo?: number }
export interface DogSim { on(type: string, cb: (e: any) => void): void; wildlife?: readonly unknown[] }

export class Dogs {
  stats = { dogs: 0, barks: 0, jingles: 0, simBarks: 0 };
  private rng = new Rng(4242); private jT = new Map<number, number>(); private lastBark = -1e9; private t = 0; private scanT = 0;
  private near: DogView[] = []; private simBarks = false; private loaded = false; private sim: DogSim | null = null;
  constructor(private env: Env, private inside: () => boolean) {}

  bindSim(sim: DogSim) {
    this.sim = sim;
    sim.on('dogBark', (e: { id: number; x: number; z: number }) => { this.simBarks = true; this.stats.simBarks++; this.bark(e.id, e.x, e.z, true); });
  }

  update(dt: number) {
    this.t += dt; const W = this.sim?.wildlife; if (!W || !this.env.live) return;
    const __p1 = this.env.vm.listener.position, lx = __p1[0], lz = __p1[2];
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 0.25; this.near.length = 0;
      for (const w of W as DogView[]) if (w && w.species === 'dog' && hyp(w.x - lx, w.z - lz) < 80) this.near.push(w);
      this.stats.dogs = this.near.length;
      if (this.near.length && !this.loaded) { this.loaded = true; void this.env.bank.loadGroup('dogs'); }
    }
    if (!this.near.length || this.inside()) return;
    for (const d of this.near) {
      const dist = hyp(d.x - lx, d.z - lz);
      // Tags: a moving dog close by.
      if (dist < 12 && (d.speed ?? 0) > 0.3) {
        const due = this.jT.get(d.id) ?? this.t + this.rng.range(0.2, 1); if (this.t >= due) { this.jT.set(d.id, this.t + this.rng.range(0.6, 1.2)); this.stats.jingles++;
          this.env.oneShot('rec.dog.tags', { category: 'emitter', gain: 0.16, at: [d.x, (d.y ?? 0) + 0.45, d.z], rate: this.rng.range(0.92, 1.1) }); }
        else if (!this.jT.has(d.id)) this.jT.set(d.id, due);
      }
      // Barks (a guess, until the sim says): ~1 per dog per 90 s, checked per frame.
      if (!this.simBarks && dist < 60 && this.rng.next() < dt / 90) this.bark(d.id, d.x, d.z, false, d.y);
    }
    if (this.jT.size > 200) this.jT.clear();
  }

  private bark(id: number, x: number, z: number, fromSim: boolean, y = 0) {
    if (this.inside() || this.t - this.lastBark < (fromSim ? 2 : 8)) return; this.lastBark = this.t; this.stats.barks++;
    const v = id % 5, at: [number, number, number] = [x, y + 0.5, z], rate = 0.96 + (id % 7) * 0.012; // one voice per dog
    this.env.oneShot('rec.dog.bark', { category: 'emitter', gain: 0.45, at, variant: v, rate });
    if (this.rng.next() < 0.3) this.env.oneShot('rec.dog.bark', { category: 'emitter', gain: 0.4, at, variant: v, rate, delay: this.rng.range(0.35, 0.6) }); // a double
  }
}
