/**
 * Keeps the pavement under shop floors (interiors and oversight, 23 Dec). The pavement polygon runs under whole blocks
 * and follows the terrain; a shop floor is flat, at the pavement's height by its door. Wherever the ground rises behind
 * the door the pavement came up through the floor: 7,452 of 9,227 units, by up to 2.2 m.
 *
 * Inside a unit the ground is cut away along the unit's rectangle and a flat panel goes in just below the floor, rather
 * than nothing: physics builds its ground from the same mesh, so a unit whose interior has not streamed in still has
 * something to stand on. The front strip, as deep as the facade wall, is level with the floor instead, because at a
 * flush door the pavement is the threshold.
 */
import { WALL_T } from '../interiors/layout';

/** The parts of interiors' UnitRec used here: a rectangle [0,w] along u, [0,d] along n (into the building), floor at y. */
export interface UnitFloor { ox: number; oz: number; ux: number; uz: number; nx: number; nz: number; w: number; d: number; y: number }
/** A convex quad (chunk-local x, z) and the height of the ground inside it. */
export interface SinkQuad { q: number[]; top: number; minX: number; maxX: number; minZ: number; maxZ: number }

/** How far below the floor the ground sits inside a unit (m). */
export const SINK = 0.12;

/** An opening down (interiors' below.json): four corners, world x and z in pairs. */
export type GroundHole = number[];
/** below.json's openings inside buildings (not the one in the open pavement: openings.ts) */
export const indoorHoles = (w: { cutouts: { kind: string; poly: [number, number][] }[] } | null): GroundHole[] => (w?.cutouts ?? []).filter((c) => c.kind === 'interior' && c.poly.length === 4).map((c) => c.poly.flat());

/** `holes`: stairs, ramps and sunken floors. The ground is cut there as in a unit, but no panel takes its place: with one, nobody
 *  could go down into Herald Square station or Grand Central's main hall (M23, M24; ENGINE_REQUESTS 12). */
export function sinkQuads(units: UnitFloor[], ox: number, oz: number, holes: GroundHole[] = []): SinkQuad[] {
  const out: SinkQuad[] = [];
  for (const h of holes) { const p = h.map((v, i) => v - (i % 2 ? oz : ox)), xs = [p[0], p[2], p[4], p[6]], zs = [p[1], p[3], p[5], p[7]]; out.push({ q: area2(p) < 0 ? [p[0], p[1], p[6], p[7], p[4], p[5], p[2], p[3]] : p, top: -Infinity, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }); }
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
  return out.sort((a, b) => (a.top === b.top ? 0 : a.top - b.top)); // (two holes: -Infinity less -Infinity is no number)  where two units overlap the lower floor wins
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
      for (let e = 0; e < 4 && inside.length; e++) {
        const f = (e + 1) % 4, ax = s.q[2 * e], az = s.q[2 * e + 1], bx = s.q[2 * f], bz = s.q[2 * f + 1];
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

/** A triangle sheet (positions x, y, z; index) with the holes cut out of it; heights stay on each triangle's own plane. The same arrays when no
 *  hole touches it. The dark terrain base under the city is such a sheet: it lay over the stairs of Herald Square station (M23). */
export function cutSheet(pos: ArrayLike<number>, index: ArrayLike<number>, holes: GroundHole[]): { position: Float32Array; index: Uint32Array } {
  const sinks = sinkQuads([], 0, 0, holes), P = Array.from(pos), I: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], ax = pos[a], ay = pos[a + 1], az = pos[a + 2], bx = pos[b], by = pos[b + 1], bz = pos[b + 2], cx = pos[c], cy = pos[c + 1], cz = pos[c + 2], tri = [ax, az, bx, bz, cx, cz];
    const parts = outsideSinks(tri, sinks); if (parts.length === 1 && parts[0] === tri) { I.push(index[t], index[t + 1], index[t + 2]); continue; }
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    for (const p of parts) { const v = P.length / 3, n = p.length / 2;
      for (let k = 0; k < n; k++) { const x = p[2 * k], z = p[2 * k + 1], u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / det, w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det; P.push(x, ay + (by - ay) * u + (cy - ay) * w, z); }
      for (let k = 2; k < n; k++) I.push(v, v + k - 1, v + k); }
  }
  return { position: new Float32Array(P), index: new Uint32Array(I) };
}
