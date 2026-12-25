/**
 * The street's cars for the on-foot camera. Traffic and parked cars are drawn and have no collider, so the lens stood inside
 * buses and vans (mission play). Here they are boxes, collected once a frame around him: the arm stops
 * short of them, and the lens rises over one that stands between it and him (camera/overCars, mission play).
 */
import { DIMS } from '../sim/traffic';
import type { CarBox } from '../camera/overCars';

export interface LensCar { x: number; y: number; z: number; yaw: number; vclass: string; speed?: number }
interface Box extends CarBox { s: number; c: number; lead: number }
/** m: what stands lower than the lens anywhere it goes is left out: bicycles and motorcycles */
const LOW = /motorcycle|bicycle/;
const TOP: Record<string, number> = { bus: 3.1, box_truck: 3.2, step_van: 2.7, garbage: 3.2, ambulance: 2.7, fire_engine: 3, ladder_truck: 3.3, mail_truck: 2.5, ice_cream: 2.8, tow_truck: 2.4, street_sweeper: 2.6, pickup: 1.8, panel_van: 2.1 };
/** s: the arm begins to come in this long before a moving car is there, so it glides and does not jump; m: at most */
const LEAD = 0.7, LEAD_MAX = 8, NEAR = 18;

export class LensCars {
  private boxes: Box[] = []; private n = 0;
  readonly out = { hard: Infinity, soft: Infinity };
  begin() { this.n = 0; }
  add(cars: readonly LensCar[], x: number, z: number, skip?: (c: LensCar) => boolean) {
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i], dx = c.x - x, dz = c.z - z; if (dx > NEAR || dx < -NEAR || dz > NEAR || dz < -NEAR || LOW.test(c.vclass) || skip?.(c)) continue;
      const d = DIMS[c.vclass] ?? DIMS.sedan, b = (this.boxes[this.n++] ??= {} as Box);
      b.x = c.x; b.y = c.y; b.z = c.z; b.s = Math.sin(c.yaw); b.c = Math.cos(c.yaw); b.hw = d[1] / 2; b.hl = d[0] / 2; b.yaw = c.yaw; b.h = TOP[c.vclass] ?? 1.4; b.lead = Math.min(LEAD_MAX, Math.max(0, c.speed ?? 0) * LEAD);
    }
  }
  get count() { return this.n; }
  /** this frame's cars, for camera/overCars: the lens looks over one that hides him */
  list(): readonly CarBox[] { this.boxes.length = Math.max(this.n, 0); return this.boxes; }
  /** From `o` along `d`, how far a ball of radius `r` gets: `hard` to the cars as they stand, `soft` to where they will be in a moment. A car he
   *  stands in or against (its box holds `o`) does not count. */
  reach(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, max: number, r: number) {
    const out = this.out; out.hard = out.soft = Infinity;
    for (let i = 0; i < this.n; i++) {
      const b = this.boxes[i], hard = hit(b, 0, o, d, max, r); if (hard < 0) continue; // he is in it
      if (hard < out.hard) out.hard = hard;
      const soft = b.lead > 0.1 ? hit(b, b.lead, o, d, max, r) : hard; if (soft >= 0 && soft < out.soft) out.soft = soft;
    }
    if (out.hard < out.soft) out.soft = out.hard;
    return out;
  }
}

/** entry distance into the box drawn out `lead` m forward (-z) and `r` m to the sides (less above: the lens may skim a roof); -1: begins inside; Infinity: not met within `max` */
function hit(b: Box, lead: number, o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, max: number, r: number): number {
  const X = o.x - b.x, Z = o.z - b.z; let t0 = -Infinity, t1 = Infinity;
  for (let a = 0; a < 3; a++) {
    const p = a === 0 ? X * b.c - Z * b.s : a === 1 ? o.y - b.y : X * b.s + Z * b.c, v = a === 0 ? d.x * b.c - d.z * b.s : a === 1 ? d.y : d.x * b.s + d.z * b.c;
    const lo = a === 0 ? -b.hw - r : a === 1 ? -1 : -b.hl - lead - r, hi = a === 0 ? b.hw + r : a === 1 ? b.h + Math.min(r, 0.12) : b.hl + r;
    if (Math.abs(v) < 1e-7) { if (p < lo || p > hi) return Infinity; continue; }
    const u = (lo - p) / v, w = (hi - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
  }
  if (t0 > t1 || t1 < 0) return Infinity;
  return t0 < 0 ? -1 : t0 > max ? Infinity : t0;
}
