/**
 * Facade openings for the chunk builder (interiors request 1; docs/HANDOFF_WIRING.md, "Interiors hookup design").
 * Loads interiors' unit index once (in the chunk worker) and answers, per building edge, the wall spans to
 * remove: doors, recessed alcoves, display windows and transoms. Interiors' `facadeOpenings` is the single
 * source of truth, so the hole in the shell always matches the reveals inside.
 */
import { decodeIndex, type BuildingIdx, type WireIndex } from '../interiors/indexFormat';
import { facadeOpenings } from '../interiors/facade';
import { loadWallCuts, wallCuts } from '../interiors/wallCuts';
import type { GroundHole, UnitFloor } from './groundSink';

export interface Span { s0: number; s1: number; y0: number; y1: number; /** 'through': a story room runs through this wall (interiors' cuts.json); unit '' when nothing outdoors can see the hole */ kind: 'door' | 'alcove' | 'window' | 'transom' | 'through'; unit: string }
export type OpeningsFn = (buildingId: number, x0: number, z0: number, x1: number, z1: number) => Span[];

let byId: Map<number, BuildingIdx> | null = null;
let loading: Promise<void> | null = null;

export function loadOpenings(url: string): Promise<void> {
  return (loading ??= Promise.all([loadWallCuts(url.replace('index.json', 'cuts.json')), fetch(url.replace('index.json', 'below.json')).then((r) => (r.ok ? r.json() : null)).then(setGroundHoles).catch(() => undefined)]).then(() => fetch(url)).then((r) => (r.ok ? r.json() : null)).then((w: WireIndex | null) => {
    byId = new Map();
    if (!w) return;
    for (const b of decodeIndex(w, () => undefined).buildings) byId.set(b.id, b);
  }).catch(() => { byId = new Map(); }));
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

let holes: GroundHole[] = [];
/** interiors' openings down inside buildings. The one in the open pavement (Penn Station's 7th Ave stair, kind subway_stair) stays shut until
 *  it has its kiosk and railings: nobody is to fall into it from the street. */
export function setGroundHoles(w: { cutouts: { kind: string; poly: [number, number][] }[] } | null) { holes = (w?.cutouts ?? []).filter((c) => c.kind === 'interior' && c.poly.length === 4).map((c) => c.poly.flat()); }
export function groundHolesIn(x0: number, z0: number, x1: number, z1: number): GroundHole[] {
  return holes.filter((h) => Math.max(h[0], h[2], h[4], h[6]) > x0 && Math.min(h[0], h[2], h[4], h[6]) < x1 && Math.max(h[1], h[3], h[5], h[7]) > z0 && Math.min(h[1], h[3], h[5], h[7]) < z1);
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
