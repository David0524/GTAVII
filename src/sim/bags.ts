/**
 * What someone drops when they go down. The renderer knows who carries a bag and where it comes to rest
 * (`Simulation.bagDropped(pedId, x, z)`); from there on it's theirs to see to: back on their feet they step over to it
 * and pick it up (act `pickUp`, then `pedPickedUp {id}`). Someone running away, on a job, or in the roadway leaves it
 * (`pedLeftBag {id}`). PedView.dropped is true while it lies there and they still mean to have it.
 */
import { hyp } from './geom';
import { goFree } from './peds';
import type { Ped, SimCore } from './state';

const REACH = 0.45, FAR = 5, PICK_S = 1.6, GIVE_UP = 40;
interface Bag { x: number; z: number; t: number; /** 0 lying there, 1 on their way to it, 2 bending down */ stage: 0 | 1 | 2 }

export class Bags {
  private list = new Map<number, Bag>();
  constructor(private S: SimCore) {}
  has(id: number): boolean { return this.list.size > 0 && this.list.has(id); }
  drop(id: number, x: number, z: number) { const p = this.S.pedById.get(id); if (p && p.alive && Number.isFinite(x + z)) this.list.set(id, { x, z, t: this.S.t, stage: 0 }); }
  private leave(id: number) { this.list.delete(id); this.S.emit('pedLeftBag', { id }); }
  step() {
    if (!this.list.size) return;
    const S = this.S;
    for (const [id, b] of this.list) {
      const p = S.pedById.get(id);
      if (!p || !p.alive) { this.list.delete(id); continue; }
      const d = hyp(b.x - p.x, b.z - p.z);
      if (p.state === 'flee' || p.scriptId || p.castId || p.cop2 || d > FAR || S.t - b.t > GIVE_UP) { this.leave(id); continue; }
      if (b.stage === 2) { if (p.state !== 'act' || p.actName !== 'pickUp') { this.list.delete(id); S.emit('pedPickedUp', { id, x: b.x, z: b.z }); } continue; }
      if (b.stage === 0) {
        if (p.state !== 'walk') continue; // (still down, or having words)
        if (p.onRoad || p.goal) { this.leave(id); continue; }
        b.stage = 1; if (d > REACH + 0.15) { const k = (d - REACH) / d; goFree(p, p.x + (b.x - p.x) * k, p.z + (b.z - p.z) * k, 'bag'); continue; }
        this.bend(p, b); continue;
      }
      if (p.state === 'free' && p.then === 'bag') continue;
      if (p.state === 'free' && p.then === '') this.bend(p, b); else b.stage = 0; // (arrived; or something came between)
    }
  }
  private bend(p: Ped, b: Bag) { b.stage = 2; p.state = 'act'; p.actName = 'pickUp'; p.actPrev = 'walk'; p.timer = PICK_S; p.v = 0; p.faceYaw = Math.atan2(-(b.x - p.x), -(b.z - p.z)); }
}
