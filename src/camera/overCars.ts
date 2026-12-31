/**
 * Traffic has no colliders, so the lens stood in or behind passing cars and he was not in the picture (M5: he photographs from between two lanes).
 * Here: how far up and how near the lens goes for a clear look at him. Over a car, before a truck. Pure.
 */
export interface CarBox { x: number; y: number; z: number; yaw: number; /** half length, half width, height (m) */ hl: number; hw: number; h: number }
type P = { x: number; y: number; z: number };
const TALL: Record<string, number> = { bus: 3.1, box_truck: 3.3, step_van: 2.8, garbage: 3.3, ambulance: 2.5, fire_engine: 3, ladder_truck: 3.3, mail_truck: 2.6, ice_cream: 2.8, tow_truck: 2.2, street_sweeper: 2.8, pickup: 1.75, panel_van: 2.1, motorcycle: 0, police_motorcycle: 0, bicycle: 0 };
/** how high it stands (0: nothing to look over) */
export const carHeight = (vclass: string) => TALL[vclass] ?? 1.5;
const PAD = 0.25;

/** does the line from a to b pass through the box, `PAD` m around it? */
export function through(a: P, b: P, c: CarBox): boolean {
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw); let t0 = 0, t1 = 1;
  const slab = (p: number, d: number, lo: number, hi: number) => { if (Math.abs(d) < 1e-6) return p > lo && p < hi; const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); return t0 < t1; };
  const ax = a.x - c.x, az = a.z - c.z, dx = b.x - a.x, dz = b.z - a.z;
  return slab(ax * k - az * s, dx * k - dz * s, -c.hw - PAD, c.hw + PAD) && slab(ax * s + az * k, dx * s + dz * k, -c.hl - PAD, c.hl + PAD) && slab(a.y - c.y, b.y - a.y, -1, c.h + PAD);
}
/** he stands in its outline (getting in, or on its roof): it hides nothing one could look past */
const holds = (c: CarBox, p: P) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = p.x - c.x, z = p.z - c.z; return Math.abs(x * k - z * s) < c.hw && Math.abs(x * s + z * k) < c.hl; };
const LIFT = [0, 0.4, 0.8, 1.3, 1.9], REACH = [1, 0.8, 0.62, 0.45, 0.3];
/** The lens at `lens`, he at `head` (his eyes): the least change that shows him from the chest up. `open`: no wall between him and there. Null: nothing helps */
export function overCars(head: P, lens: P, cars: readonly CarBox[], open: (q: P) => boolean = () => true): { lift: number; reach: number } | null {
  const chest = { x: head.x, y: head.y - 0.35, z: head.z }, L = Math.hypot(lens.x - head.x, lens.y - head.y, lens.z - head.z), near = cars.filter((c) => c.h > 0.9 && Math.hypot(c.x - head.x, c.z - head.z) < L + c.hl + 1 && !holds(c, head));
  if (!near.length) return { lift: 0, reach: 1 }; let best: { lift: number; reach: number } | null = null, least = Infinity;
  for (const lift of LIFT) for (const reach of REACH) {
    const cost = lift * 0.9 + (1 - reach) * L * 0.7; if (cost >= least) continue;
    const q = { x: head.x + (lens.x - head.x) * reach, y: head.y + (lens.y - head.y) * reach + lift, z: head.z + (lens.z - head.z) * reach };
    if (near.some((c) => through(head, q, c) || through(chest, q, c)) || (lift > 0 && !open(q))) continue; least = cost; best = { lift, reach };
  }
  return best;
}
