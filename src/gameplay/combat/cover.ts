import type { V3 } from '../core/vec';

/**
 * Contextual cover. Cover objects (cars, stoops, newsstands, mailboxes, planters, curbs) generate cover
 * points along their faces, each with an outward normal (the side you crouch on) and an edge flag
 * for peeking round high cover. A point protects against a threat when the threat is on the far side
 * (dot(normal, toThreat) < -0.35). Cars are layered: a thin-metal body you can be shot through and a
 * solid engine block — the classic "get behind the engine" choice comes out of the ballistics, not a flag.
 * Curbs (0.15 m) only protect someone who is down.
 */
export type CoverHeight = 'curb' | 'low' | 'high';
export interface CoverObject { id: string; c: V3; half: [number, number, number]; yaw: number; height: CoverHeight; vehicle?: boolean }
export interface CoverPoint { id: string; obj: string; x: number; y: number; z: number; nx: number; nz: number; height: CoverHeight; edge: -1 | 0 | 1; occupant: string | null }

const SPACING = 0.9, OFFSET = 0.5;
/** snap reach (m), cover-to-cover reach (m) and the cone (cos) around the stick a swap looks in */
export const SNAP_REACH = 3.2, SWAP_REACH = 10, SWAP_CONE = 0.7, CORNER_REACH = 2.2;
export const PROTECT_DOT = -0.35;

/** Cover candidates checked for a clear walk, best first (each is one world ray). */
export const REACH_CHECKS = 6;

export class CoverSystem {
  readonly objects = new Map<string, CoverObject>();
  points: CoverPoint[] = [];
  private dirty = true;

  add(o: CoverObject) { this.objects.set(o.id, o); this.dirty = true; }
  remove(id: string) { this.objects.delete(id); this.dirty = true; }
  move(id: string, c: V3, yaw: number) { const o = this.objects.get(id); if (o) { o.c = c; o.yaw = yaw; this.dirty = true; } }

  rebuild() {
    if (!this.dirty) return;
    const occ = new Map(this.points.filter((p) => p.occupant).map((p) => [p.id, p.occupant]));
    this.points = [];
    for (const o of this.objects.values()) {
      const cs = Math.cos(o.yaw), sn = Math.sin(o.yaw);
      // local (lx, lz) -> world, matching BoxWorld's convention
      const W = (lx: number, lz: number): [number, number] => [o.c[0] + lx * cs + lz * sn, o.c[2] - lx * sn + lz * cs];
      const faces: { axis: 0 | 2; s: 1 | -1 }[] = [{ axis: 0, s: 1 }, { axis: 0, s: -1 }, { axis: 2, s: 1 }, { axis: 2, s: -1 }];
      let k = 0;
      for (const f of faces) {
        const along = f.axis === 0 ? o.half[2] : o.half[0];
        const n = Math.max(1, Math.floor((along * 2) / SPACING));
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : -along + (i + 0.5) * ((along * 2) / n);
          const lx = f.axis === 0 ? f.s * (o.half[0] + OFFSET) : u;
          const lz = f.axis === 0 ? u : f.s * (o.half[2] + OFFSET);
          const [x, z] = W(lx, lz);
          const nl: [number, number] = f.axis === 0 ? [f.s, 0] : [0, f.s];
          const nx = nl[0] * cs + nl[1] * sn, nz = -nl[0] * sn + nl[1] * cs;
          const edge: -1 | 0 | 1 = n > 1 && i === 0 ? -1 : n > 1 && i === n - 1 ? 1 : 0;
          const id = `${o.id}#${k++}`;
          this.points.push({ id, obj: o.id, x, y: o.c[1] - o.half[1], z, nx, nz, height: o.height, edge, occupant: occ.get(id) ?? null });
        }
      }
    }
    this.dirty = false;
  }

  /** 0..1 how well point p protects from a threat at (tx,tz). */
  protection(p: CoverPoint, tx: number, tz: number) {
    const dx = tx - p.x, dz = tz - p.z, L = Math.hypot(dx, dz) || 1;
    const d = (p.nx * dx + p.nz * dz) / L; // -1 = threat straight across the object
    return d < PROTECT_DOT ? Math.min(1, (-d - 0.2) / 0.6) * (p.height === 'high' ? 1 : p.height === 'low' ? 0.85 : 0.3) : 0;
  }

  /** Best free cover for an agent at (x,z) against threat (tx,tz). `prefer` biases: 'near' | 'toward' (advance) | 'away' (retreat) | flank angle. */
  best(x: number, z: number, tx: number, tz: number, o: { maxDist?: number; who?: string; prefer?: 'near' | 'toward' | 'away'; flankFrom?: [number, number]; minThreatDist?: number; reachable?: (ax: number, az: number, bx: number, bz: number) => boolean } = {}) {
    this.rebuild();
    const maxD = o.maxDist ?? 14;
    const scored: { p: CoverPoint; s: number }[] = [];
    const td0 = Math.hypot(tx - x, tz - z);
    for (const p of this.points) {
      if (p.occupant && p.occupant !== o.who) continue;
      if (p.height === 'curb') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d > maxD) continue;
      const prot = this.protection(p, tx, tz);
      if (prot <= 0) continue;
      const td = Math.hypot(tx - p.x, tz - p.z);
      if (td < (o.minThreatDist ?? 5)) continue;
      let s = prot * 3 - d * 0.18;
      if (o.prefer === 'toward') s += (td0 - td) * 0.25;
      if (o.prefer === 'away') s += (td - td0) * 0.25;
      if (o.flankFrom) {
        // angle around the target between the squad's current line and this point
        const a0 = Math.atan2(o.flankFrom[1] - tz, o.flankFrom[0] - tx), a1 = Math.atan2(p.z - tz, p.x - tx);
        const da = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
        s += da > 0.9 ? 2.5 + da : -2;
      }
      if (p.edge !== 0) s += 0.3; // edges let you peek
      scored.push({ p, s });
    }
    scored.sort((a, b) => b.s - a.s);
    if (!o.reachable) return scored[0]?.p ?? null;
    // only cover he can get to: a straight walk not through a wall (a stick-up man in a lobby doesn't pick the
    // parked car out on the street); the best few are checked, so a blocked room costs at most a handful of rays
    for (const c of scored.slice(0, REACH_CHECKS)) if (o.reachable(x, z, c.p.x, c.p.z)) return c.p;
    return null;
  }

  /** Player: nearest point within reach in roughly the direction of movement (or any if dir is 0); with a threat,
   *  the side of the object that shields you from it wins (GTA V's snap reads the threat as well as the stick). */
  near(x: number, z: number, dir: [number, number] | null, reach = SNAP_REACH, threat: [number, number] | null = null): CoverPoint | null {
    this.rebuild();
    let best: CoverPoint | null = null, bs = Infinity;
    for (const p of this.points) {
      if (p.occupant || p.height === 'curb') continue;
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d > reach) continue;
      let s = d;
      if (dir && (dir[0] || dir[1])) { const c = (dx * dir[0] + dz * dir[1]) / (d || 1); s -= c * 1.2; if (c < -0.3) continue; }
      if (threat) s -= this.protection(p, threat[0], threat[1]) * 2.5;
      // facing the cover means the normal points back at us
      if (s < bs) { bs = s; best = p; }
    }
    return best;
  }
  /** Slide along the same face: the next point to the left (-1) or right (+1) as you face the cover; at the end of the face,
   *  round the corner onto the adjoining face; null when there's nowhere left to go. */
  slide(p: CoverPoint, side: -1 | 1): CoverPoint | null {
    this.rebuild();
    // facing the cover means looking along -normal; right of that is (nz, -nx)
    const rx = p.nz, rz = -p.nx;
    let best: CoverPoint | null = null, bd = Infinity;
    for (const q of this.points) {
      if (q === p || q.obj !== p.obj || q.occupant || Math.abs(q.nx - p.nx) > 1e-3 || Math.abs(q.nz - p.nz) > 1e-3) continue;
      const along = (q.x - p.x) * rx + (q.z - p.z) * rz;
      if (Math.sign(along) !== side) continue;
      const d = Math.abs(along); if (d < bd && d <= SPACING * 1.6) { bd = d; best = q; }
    }
    if (best) return best;
    // the end of the face: round the corner onto the adjoining face of the same object (its normal is perpendicular)
    for (const q of this.points) {
      if (q.obj !== p.obj || q.occupant || Math.abs(q.nx * p.nx + q.nz * p.nz) > 0.1) continue;
      const along = (q.x - p.x) * rx + (q.z - p.z) * rz;
      if (Math.sign(along) !== side) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && d <= CORNER_REACH) { bd = d; best = q; }
    }
    return best;
  }
  /** Cover to cover: the best free point on ANOTHER object within reach, roughly where the stick points; shielded from the threat if there is one. */
  swapTarget(from: CoverPoint, dir: [number, number], reach = SWAP_REACH, threat: [number, number] | null = null): CoverPoint | null {
    this.rebuild();
    const L = Math.hypot(dir[0], dir[1]); if (L < 1e-3) return null;
    const ux = dir[0] / L, uz = dir[1] / L;
    let best: CoverPoint | null = null, bs = Infinity;
    for (const q of this.points) {
      if (q.obj === from.obj || q.occupant || q.height === 'curb') continue;
      const dx = q.x - from.x, dz = q.z - from.z, d = Math.hypot(dx, dz);
      if (d > reach || d < 0.5) continue;
      const c = (dx * ux + dz * uz) / d; if (c < SWAP_CONE) continue;
      const prot = threat ? this.protection(q, threat[0], threat[1]) : 1;
      if (threat && prot <= 0) continue; // never run into the open side
      const s = d * (1.6 - c) - prot * 2;
      if (s < bs) { bs = s; best = q; }
    }
    return best;
  }
  claim(p: CoverPoint, who: string) { this.release(who); p.occupant = who; }
  release(who: string) { for (const p of this.points) if (p.occupant === who) p.occupant = null; }
  pointOf(who: string) { return this.points.find((p) => p.occupant === who) ?? null; }
}
