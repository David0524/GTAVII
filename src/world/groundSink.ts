/**
 * Keeps the pavement under shop floors (interiors and oversight, 23 Dec). The pavement polygon runs under whole blocks
 * and follows the terrain; a shop floor is flat, at the pavement's height by its door. Wherever the ground rises behind
 * the door the pavement came up through the floor: 7,452 of 9,227 units, by up to 2.2 m.
 *
 * Inside a unit the ground is cut away along the unit's rectangle and a flat panel goes in just below the floor, rather
 * than nothing: physics builds its ground from the same mesh, so a unit whose interior has not streamed in still has
 * something to stand on. The front strip, as deep as the facade wall, is level with the floor instead, because at a
 * flush door the pavement is the threshold.
 *
 * Where a stair goes down from the street (Penn Station's two, ENGINE_REQUESTS 12) interiors publish the opening and the
 * ground is simply gone, collider included: interiors own the stair, its walls and its railing.
 */
import { WALL_T } from '../interiors/layout';

/** The parts of interiors' UnitRec used here: a rectangle [0,w] along u, [0,d] along n (into the building), floor at y. */
export interface UnitFloor { ox: number; oz: number; ux: number; uz: number; nx: number; nz: number; w: number; d: number; y: number }
/** An opening in the ground over a stair down: a convex polygon in world x, z (public/data/interiors/below.json). */
export interface GroundOpening { poly: [number, number][] }
/** A convex polygon (chunk-local x, z) and the height of the ground inside it; -Infinity: none. */
export interface SinkQuad { q: number[]; top: number; minX: number; maxX: number; minZ: number; maxZ: number }

/** How far below the floor the ground sits inside a unit (m). */
export const SINK = 0.12;

export function sinkQuads(units: UnitFloor[], ox: number, oz: number, openings: GroundOpening[] = []): SinkQuad[] {
  const out: SinkQuad[] = [];
  for (const o of openings) {
    let p = o.poly.flatMap(([x, z]) => [x - ox, z - oz]); if (p.length < 6) continue;
    if (area2(p) < 0) p = o.poly.slice().reverse().flatMap(([x, z]) => [x - ox, z - oz]);
    const xs = p.filter((_, k) => k % 2 === 0), zs = p.filter((_, k) => k % 2 === 1);
    out.push({ q: p, top: -Infinity, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) });
  }
  for (const u of units) {
    const add = (n0: number, n1: number, top: number) => {
      if (n1 - n0 < 1e-3) return;
      const q = [[0, n0], [u.w, n0], [u.w, n1], [0, n1]].flatMap(([s, n]) => [u.ox - ox + u.ux * s + u.nx * n, u.oz - oz + u.uz * s + u.nz * n]);
      const xs = [q[0], q[2], q[4], q[6]], zs = [q[1], q[3], q[5], q[7]];
      out.push({ q: area2(q) < 0 ? [q[0], q[1], q[6], q[7], q[4], q[5], q[2], q[3]] : q, top, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) });
    };
    const t = Math.min(WALL_T, u.d);
    add(0, t, u.y); add(t, u.d, u.y - SINK);
  }
  return out.sort((a, b) => a.top - b.top); // where two overlap the lower wins, an opening over everything
}

const area2 = (p: number[]) => { let a = 0; for (let k = 0, n = p.length; k < n; k += 2) { const j = (k + 2) % n; a += p[k] * p[j + 1] - p[j] * p[k + 1]; } return a; };

/** The part of a convex polygon on one side of the line a->b (side 1: left, where cross >= 0). */
function half(p: number[], ax: number, az: number, bx: number, bz: number, side: 1 | -1): number[] {
  const out: number[] = [], n = p.length / 2, L = Math.hypot(bx - ax, bz - az) || 1;
  const d = (k: number) => (side * ((bx - ax) * (p[2 * k + 1] - az) - (bz - az) * (p[2 * k] - ax))) / L;
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, dk = d(k), dj = d(j);
    if (dk >= 0) out.push(p[2 * k], p[2 * k + 1]);
    if ((dk > 0 && dj < 0) || (dk < 0 && dj > 0)) { const t = dk / (dk - dj); out.push(p[2 * k] + (p[2 * j] - p[2 * k]) * t, p[2 * k + 1] + (p[2 * j + 1] - p[2 * k + 1]) * t); }
  }
  return out;
}

/** The parts of a triangle (x, z pairs) outside every quad, each keeping the triangle's winding. */
export function outsideSinks(tri: number[], sinks: SinkQuad[]): number[][] {
  let rest: number[][] = [tri];
  const loX = Math.min(tri[0], tri[2], tri[4]), hiX = Math.max(tri[0], tri[2], tri[4]), loZ = Math.min(tri[1], tri[3], tri[5]), hiZ = Math.max(tri[1], tri[3], tri[5]);
  for (const s of sinks) {
    if (s.maxX <= loX || s.minX >= hiX || s.maxZ <= loZ || s.minZ >= hiZ) continue;
    const next: number[][] = [];
    for (const poly of rest) {
      let inside = poly; const cut: number[][] = [];
      for (let e = 0, n = s.q.length / 2; e < n && inside.length; e++) {
        const f = (e + 1) % n, ax = s.q[2 * e], az = s.q[2 * e + 1], bx = s.q[2 * f], bz = s.q[2 * f + 1];
        const o = half(inside, ax, az, bx, bz, -1); if (Math.abs(area2(o)) > 1e-5) cut.push(o);
        inside = half(inside, ax, az, bx, bz, 1); if (Math.abs(area2(inside)) <= 1e-5) inside = [];
      }
      if (inside.length) next.push(...cut); else next.push(poly); // no overlap: leave it whole
    }
    rest = next; if (!rest.length) break;
  }
  return rest;
}

/** The flat panels that take the ground's place inside the units, facing up. sinks are sorted lowest first, so where two
 *  units overlap each panel gives way to the lower ones. */
export function sinkPanels(sinks: SinkQuad[]): { poly: number[]; top: number }[] {
  return sinks.flatMap((s, k) => s.top === -Infinity ? [] : [[0, 2, 1], [0, 3, 2]].flatMap((t) => outsideSinks(t.flatMap((v) => [s.q[2 * v], s.q[2 * v + 1]]), sinks.slice(0, k)).map((poly) => ({ poly, top: s.top }))));
}
