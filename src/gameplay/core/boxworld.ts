import type { BoxShape, RayHit, WorldQuery } from './world';
import { DEFAULT_THICKNESS } from './world';
import type { V3 } from './vec';

/**
 * Analytic oriented-box world: headless tests, the flat shooting lot and the dynamic layer in game
 * (cars, props and cover pieces that are not part of the static city). Solid boxes report their full
 * thickness along the ray; `hollow` boxes (vehicle bodies) report thin-skin panels on entry AND exit,
 * so a round can pass a near door, the cabin (and whoever sits in it), then the far door.
 */
export interface Box extends BoxShape { hollow?: boolean; enabled?: boolean }

export class BoxWorld implements WorldQuery {
  boxes: Box[] = [];
  groundY = 0;
  constructor(boxes: Box[] = [], public fallback?: WorldQuery) { this.boxes = boxes; }
  add(b: Box) { this.boxes.push(b); return b; }
  remove(id: string) { this.boxes = this.boxes.filter((b) => b.id !== id); }
  get(id: string) { return this.boxes.find((b) => b.id === id); }

  ray(o: V3, d: V3, max: number, ignore?: string): RayHit | null {
    // allocation-free scan (perf 28faa4c: slabs allocated 2.57 GB over the Low route): scalars and one scratch
    // record per box; the RayHit (and its normal) is built once, for the winner
    let bestT = Infinity, bestB: Box | null = null, bestThick = 0, bestAxis = 0, bestSign = 1, bestBack = false;
    const o0 = o[0], o1 = o[1], o2 = o[2], d0 = d[0], d1 = d[1], d2 = d[2];
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.enabled === false || b.id === ignore) continue;
      // bounding-sphere reject (perf 679474e): skip the slab test for every box the segment [0, max] cannot reach
      const r2 = b.h[0] * b.h[0] + b.h[1] * b.h[1] + b.h[2] * b.h[2], cx = b.c[0] - o0, cy = b.c[1] - o1, cz = b.c[2] - o2;
      const tc = Math.max(0, Math.min(max, cx * d0 + cy * d1 + cz * d2)), ex = cx - d0 * tc, ey = cy - d1 * tc, ez = cz - d2 * tc;
      if (ex * ex + ey * ey + ez * ez > r2) continue;
      if (!slabsInto(o0, o1, o2, d0, d1, d2, b)) continue;
      const tin = S.tmin, tout = S.tmax;
      if (tout < 0) continue;
      let t: number, thick: number, axis: number, sign: number, back = false;
      if (tin >= 0) { t = tin; axis = S.amin; sign = S.smin; thick = b.hollow ? b.thickness ?? DEFAULT_THICKNESS[b.material] : tout - tin; }
      else if (b.hollow) { t = tout; axis = S.amax; sign = S.smax; thick = b.thickness ?? DEFAULT_THICKNESS[b.material]; } // inside the cabin: far panel
      else { t = 0; axis = 0; sign = 1; back = true; thick = tout; }
      if (t > max || t >= bestT) continue;
      bestT = t; bestB = b; bestThick = thick; bestAxis = axis; bestSign = sign; bestBack = back;
    }
    let best: RayHit | null = bestB ? { t: bestT, material: bestB.material, id: bestB.id, thickness: bestThick, normal: bestBack ? [-d0, -d1, -d2] : axisNormal(bestB, bestAxis, bestSign) } : null;
    // ground plane
    if (d1 < -1e-6) {
      const tg = (this.ground(o0, o2) - o1) / d1;
      if (tg >= 0 && tg <= max && (!best || tg < best.t)) best = { t: tg, material: 'asphalt', id: 'ground', thickness: 1, normal: [0, 1, 0] };
    }
    if (this.fallback) {
      const f = this.fallback.ray(o, d, best ? best.t : max, ignore);
      if (f && (!best || f.t < best.t)) best = f;
    }
    return best;
  }
  ground(x: number, z: number) { return this.fallback ? this.fallback.ground(x, z) : this.groundY; }

  /** 2D: is the segment blocked by any solid box taller than minH (for AI line-of-sight on the plane)? */
  blocked(ax: number, az: number, bx: number, bz: number, y: number) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const h = this.ray([ax, y, az], [dx / L, 0, dz / L], L);
    return !!h && h.material !== 'glass';
  }
}

/** scratch for slabsInto: entry/exit distance, and the local axis and side of each */
const S = { tmin: 0, tmax: 0, amin: 0, smin: 1, amax: 0, smax: 1 };
/** Ray (origin, unit dir as scalars) against an oriented box, into S; false on a miss. No allocation. */
function slabsInto(o0: number, o1: number, o2: number, d0: number, d1: number, d2: number, b: Box): boolean {
  const cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
  const px = o0 - b.c[0], py = o1 - b.c[1], pz = o2 - b.c[2];
  const lp0 = px * cs - pz * sn, lp1 = py, lp2 = px * sn + pz * cs;
  const ld0 = d0 * cs - d2 * sn, ld1 = d1, ld2 = d0 * sn + d2 * cs;
  let tmin = -Infinity, tmax = Infinity, amin = 0, amax = 0, smin = 1, smax = 1;
  for (let a = 0; a < 3; a++) {
    const h = b.h[a], lp = a === 0 ? lp0 : a === 1 ? lp1 : lp2, ld = a === 0 ? ld0 : a === 1 ? ld1 : ld2;
    if (Math.abs(ld) < 1e-9) { if (Math.abs(lp) > h) return false; continue; }
    let t1 = (-h - lp) / ld, t2 = (h - lp) / ld, s1 = -1, s2 = 1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s1 = 1; s2 = -1; }
    if (t1 > tmin) { tmin = t1; amin = a; smin = s1; }
    if (t2 < tmax) { tmax = t2; amax = a; smax = s2; }
    if (tmin > tmax) return false;
  }
  S.tmin = tmin; S.tmax = tmax; S.amin = amin; S.smin = smin; S.amax = amax; S.smax = smax;
  return true;
}
/** The world normal of a box face (local axis a, side s): allocated once, for the winning hit. */
function axisNormal(b: Box, a: number, s: number): V3 {
  const cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
  const l0 = a === 0 ? s : 0, l1 = a === 1 ? s : 0, l2 = a === 2 ? s : 0;
  return [l0 * cs + l2 * sn, l1, -l0 * sn + l2 * cs];
}
/** The old allocating form, kept for the reject test's reference: [tin, tout, normal in, normal out]. */
export function slabs(o: V3, d: V3, b: Box): [number, number, V3, V3] | null {
  if (!slabsInto(o[0], o[1], o[2], d[0], d[1], d[2], b)) return null;
  return [S.tmin, S.tmax, axisNormal(b, S.amin, S.smin), axisNormal(b, S.amax, S.smax)];
}
