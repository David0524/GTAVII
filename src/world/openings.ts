/**
 * Facade openings for the chunk builder (interiors request 1; docs/HANDOFF_WIRING.md, "Interiors hookup design").
 * Loads interiors' unit index once (in the chunk worker) and answers, per building edge, the wall spans to
 * remove: doors, recessed alcoves, display windows and transoms. Interiors' `facadeOpenings` is the single
 * source of truth, so the hole in the shell always matches the reveals inside.
 */
import { GONE, decodeIndex, type BuildingIdx, type WireIndex } from '../interiors/indexFormat';
import { facadeOpenings } from '../interiors/facade';
import { loadWallCuts, wallCuts } from '../interiors/wallCuts';
import type { GroundOpening, UnitFloor } from './groundSink';

export interface Span { s0: number; s1: number; y0: number; y1: number; /** 'through': a story room runs through this wall (interiors' cuts.json); unit '' when nothing outdoors can see the hole */ kind: 'door' | 'alcove' | 'window' | 'transom' | 'through'; unit: string }
export type OpeningsFn = (buildingId: number, x0: number, z0: number, x1: number, z1: number) => Span[];

let byId: Map<number, BuildingIdx> | null = null;
let below: GroundOpening[] = [];
/** frontages of the units a story room replaced (building -> x, z of both ends, world): plain wall now, no awning over them */
const gone = new Map<number, number[][]>();
let loading: Promise<void> | null = null;

export function loadOpenings(url: string): Promise<void> {
  // the stairs that go down from the street (interiors' bakeBelow.ts, beside the index); a build without the file has none
  const stairs = () => fetch(url.replace(/index\.json/, 'below.json')).then((r) => (r.ok ? r.json() : null)).then((d: { cutouts?: GroundOpening[] } | null) => { below = d?.cutouts ?? []; }).catch(() => { below = []; });
  return (loading ??= Promise.all([stairs(), loadWallCuts(url.replace('index.json', 'cuts.json')).then(() => fetch(url)).then((r) => (r.ok ? r.json() : null)).then((w: WireIndex | null) => {
    byId = new Map();
    if (!w) return;
    for (const b of decodeIndex(w, () => undefined).buildings) byId.set(b.id, b);
    readGone(w);
  }).catch(() => { byId = new Map(); })]).then(() => undefined));
}

/**
 * True when building `id` has an interiors unit door within `r` m of (x, z) (world). The chunk builder drops the
 * pipeline's decorative door there: with facade cuts the real opening is interiors' to draw, and the decorative
 * leaf and jambs sat across it (gameplay's M1 Corwin blocker: a brass_double 0.92 m off the hero door).
 */
export function unitDoorNear(id: number, x: number, z: number, r: number): boolean {
  const b = byId?.get(id); if (!b) return false;
  return b.units.some((u) => Math.hypot(u.ox + u.ux * u.door.t - x, u.oz + u.uz * u.door.t - z) < r);
}

/** Ground-floor rectangles of the units that touch a box (world): the ground mesh is kept below their floors. */
export function unitFloorsIn(x0: number, z0: number, x1: number, z1: number): UnitFloor[] {
  const out: UnitFloor[] = [];
  for (const b of byId?.values() ?? []) for (const u of b.units) {
    const ax = u.ux * u.w, az = u.uz * u.w, bx = u.nx * u.d, bz = u.nz * u.d;
    const loX = u.ox + Math.min(0, ax) + Math.min(0, bx), hiX = u.ox + Math.max(0, ax) + Math.max(0, bx);
    const loZ = u.oz + Math.min(0, az) + Math.min(0, bz), hiZ = u.oz + Math.max(0, az) + Math.max(0, bz);
    if (hiX > x0 && loX < x1 && hiZ > z0 && loZ < z1) out.push(u);
  }
  return out;
}

/** Openings in the ground that touch a box (world), or a ground floor that does: a block builds the whole panel under each of its units, also the part
 *  over the next block. Grand Central lies across a border, and the block to the south covered its hall's floor, 1.3 m down, with an uncut one. */
export function groundOpeningsIn(x0: number, z0: number, x1: number, z1: number): GroundOpening[] {
  const boxes = [[x0, z0, x1, z1], ...unitFloorsIn(x0, z0, x1, z1).map((u) => { const xs = [0, u.ux * u.w].flatMap((a) => [u.ox + a, u.ox + a + u.nx * u.d]), zs = [0, u.uz * u.w].flatMap((a) => [u.oz + a, u.oz + a + u.nz * u.d]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; })];
  return below.filter((o) => { const xs = o.poly.map((p) => p[0]), zs = o.poly.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs); return boxes.some((q) => b > q[0] && a < q[2] && d > q[1] && c < q[3]); });
}

export function readGone(w: WireIndex) {
  gone.clear();
  for (const b of w.b as unknown[][]) for (const u of b[14] as number[][]) if (u[11] & GONE) { const f = [u[1], u[2], u[1] + Math.cos(u[3]) * u[4], u[2] + Math.sin(u[3]) * u[4]], l = gone.get(b[0] as number); if (l) l.push(f); else gone.set(b[0] as number, [f]); }
}
/** True when the stretch (x0,z0)->(x1,z1) of building `id`'s wall (world) runs over the front of a removed unit. */
export function overGone(id: number, x0: number, z0: number, x1: number, z1: number): boolean {
  const l = gone.get(id); if (!l) return false;
  const L = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  return l.some((f) => { const at = (x: number, z: number) => (x - x0) * ux + (z - z0) * uz, off = (x: number, z: number) => Math.abs((x - x0) * uz - (z - z0) * ux), a = at(f[0], f[1]), b = at(f[2], f[3]); return off(f[0], f[1]) < 0.3 && off(f[2], f[3]) < 0.3 && Math.min(a, b) < L && Math.max(a, b) > 0; });
}

/** Test hook: install an index directly. */
export function setOpeningsIndex(buildings: BuildingIdx[]) { byId = new Map(buildings.map((b) => [b.id, b])); }

/** Spans along the edge (x0,z0)->(x1,z1), world coordinates; s in metres from (x0,z0), y absolute. */
export const edgeOpenings: OpeningsFn = (id, x0, z0, x1, z1) => {
  const through = byId ? wallCuts(id, x0, z0, x1, z1) : [];
  const b = byId?.get(id); if (!b || !b.units.length) return through;
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.5) return through;
  const out: Span[] = [...through];
  for (const u of b.units) {
    const ax = u.ox - x0, az = u.oz - z0;
    const along = (ax * dx + az * dz) / L, off = Math.abs(ax * dz - az * dx) / L;
    const cos = (u.ux * dx + u.uz * dz) / L;
    if (off > 0.08 || Math.abs(cos) < 0.999) continue; // the unit's frontage is not on this edge
    const dir = Math.sign(cos);
    for (const q of facadeOpenings(u, b.year, b.fh)) {
      const sa = along + dir * q.s0, sb = along + dir * q.s1;
      const s0 = Math.max(0.05, Math.min(sa, sb)), s1 = Math.min(L - 0.05, Math.max(sa, sb));
      if (s1 - s0 > 0.2) out.push({ s0, s1, y0: u.y + q.y0, y1: u.y + q.y1, kind: q.kind, unit: u.id });
    }
  }
  return out;
};
