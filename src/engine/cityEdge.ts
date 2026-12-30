/**
 * The end of the walkable city. Past the line on the map (PLAYABLE, shared/bounds.ts) the streets go on for 200 m and then stop: until 9.4.5 a
 * car driven north fell for ever and a man on foot sank, was put back and sank again. Now the lead says so when he crosses the line, and
 * EDGE.RESET metres on the picture cuts (engine/jumpCover.ts: black, hour and corner) to a street just inside, facing back; a car comes along,
 * whole, its engine running. The things that close the streets where one can see them are exteriors' and streets'; this is what stands behind them.
 *
 * And the net, anywhere in the city: a car more than NET_M under its street goes back to the last place it stood well.
 */
import { EDGE, edgeDistance, inwardDirection } from '../shared/bounds';

export interface Spot { x: number; z: number; yaw: number }
export const NET_M = 5;
/** how far inside the line he is put, at least (m) */
export const INSIDE = 12;
/** what he says at the line, to himself */
export const EDGE_WORDS = ["That's not my part of town.", 'Nothing for me out this way.', 'Far enough. What I need is behind me.'];

export class CityEdge {
  /** the last places he stood well inside the line, a few metres apart */
  private trail: Spot[] = []; private out = false; private quiet = 0; private line = 0;
  stats = { turned: 0, caught: 0 };
  /** Once a frame of play on the street. `ground`: the street's height there; `ok`: standing or driving, not in the air or on its roof.
   *  'turn': too far out; 'fall': under the street; 'say': he has just crossed the line. */
  frame(p: { x: number; y: number; z: number; yaw: number }, ground: number, ok: boolean, car: boolean, dt: number): 'turn' | 'fall' | 'say' | null {
    const d = edgeDistance(p.x, p.z); this.quiet -= dt;
    if (d < EDGE.RESET) { this.stats.turned++; return 'turn'; }
    if (car && p.y < ground - NET_M) { this.stats.caught++; return 'fall'; } // (on foot: PlayerController's own)
    if (d >= INSIDE && ok && Math.abs(p.y - ground) < 1.5) {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 4) { this.trail.push({ x: p.x, z: p.z, yaw: p.yaw }); if (this.trail.length > 40) this.trail.shift(); }
    }
    const was = this.out; this.out = d < EDGE.FILM_OUT;
    if (this.out && !was && this.quiet <= 0) { this.quiet = 45; return 'say'; }
    return null;
  }
  words() { return EDGE_WORDS[this.line++ % EDGE_WORDS.length]; }
  /** The last good place that is free, facing back into the city at the edge (as he stood, for a fall); null when there is none near. */
  back(from: { x: number; z: number }, why: 'turn' | 'fall', free: (s: Spot) => boolean = () => true): Spot | null {
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const s = this.trail[i]; if (Math.hypot(s.x - from.x, s.z - from.z) > 250) break; // from before a ride or a load
      if (!free(s)) continue;
      if (why === 'fall') return s;
      const [nx, nz] = inwardDirection(from.x, from.z); return { x: s.x, z: s.z, yaw: Math.atan2(-nx, -nz) };
    }
    return null;
  }
  forget() { this.trail.length = 0; this.out = false; }
}

/** sim's network, as much of it as this needs */
export interface Lanes { lanesNear(x: number, z: number, r: number, out: Set<number>): Set<number>; g: { links: { pts: ArrayLike<number> }[] } }
/** The nearest free place on a lane well inside the line; `inward`: on one that leads back into the city, if there is any. */
export function laneSpot(net: Lanes, x: number, z: number, inward: boolean, free: (s: Spot) => boolean = () => true): Spot | null {
  const [nx, nz] = inwardDirection(x, z), d = edgeDistance(x, z), tx = x + nx * Math.max(0, INSIDE + 8 - d), tz = z + nz * Math.max(0, INSIDE + 8 - d);
  let best: Spot | null = null, bs = Infinity;
  for (const r of [120, 400]) {
    for (const l of net.lanesNear(tx, tz, r, new Set())) {
      const p = net.g.links[l].pts;
      for (let k = 2; k < p.length; k += 2) {
        const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, L = Math.hypot(dx, dz); if (L < 0.5) continue;
        const to = (dx * nx + dz * nz) / L, cost = !inward || to > 0.3 ? 0 : to > -0.3 ? 60 : 1000; // back into town at best, along the edge if that is much nearer, out again only for want of any other
        for (let s = 0; s <= L; s += 6) {
          const sx = ax + (dx * s) / L, sz = az + (dz * s) / L, score = Math.hypot(sx - tx, sz - tz) + cost;
          if (score >= bs || edgeDistance(sx, sz) < INSIDE) continue;
          const spot = { x: sx, z: sz, yaw: Math.atan2(-dx, -dz) }; if (free(spot)) { best = spot; bs = score; }
        }
      }
    }
    if (best && bs < 1000) break; // (120 m round are enough almost everywhere)
  }
  return best;
}
