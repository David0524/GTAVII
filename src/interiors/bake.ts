/**
 * Per-vertex light baking for interiors (worker). Two channels:
 *   rgb = lamp irradiance (scaled at runtime by the interior's power state: on / dim / off),
 *   a   = window light (sky by day, street light by night; scaled by a runtime uniform).
 * Lights reach their own cell, and neighbouring cells only through a portal the light ray passes.
 * Shadows from props come from an occupancy grid (medium+), and corner AO from the cell box.
 * One bounce is approximated per cell as a fill proportional to the cell's average direct light.
 */
import { balanced } from './roomLight';
import type { CellOut, LightOut, PortalOut, MeshArrays } from './spec';

type Box = [number, number, number, number, number, number];

class Occupancy {
  readonly vs: number;
  private nx: number; private ny: number; private nz: number; private bits: Uint8Array; private o: [number, number, number];
  constructor(bounds: Box, boxes: Box[], vs = 0.2, private keyScale = 8) {
    this.vs = vs; this.o = [bounds[0] - vs, bounds[1] - vs, bounds[2] - vs];
    this.nx = Math.ceil((bounds[3] - bounds[0]) / vs) + 2; this.ny = Math.ceil((bounds[4] - bounds[1]) / vs) + 2; this.nz = Math.ceil((bounds[5] - bounds[2]) / vs) + 2;
    this.bits = new Uint8Array(this.nx * this.ny * this.nz);
    for (const b of boxes) {
      // shrink by half a voxel so surfaces don't self-occlude
      const i0 = Math.ceil((b[0] - this.o[0]) / vs), i1 = Math.floor((b[3] - this.o[0]) / vs) - 1;
      const j0 = Math.ceil((b[1] - this.o[1]) / vs), j1 = Math.floor((b[4] - this.o[1]) / vs) - 1;
      const k0 = Math.ceil((b[2] - this.o[2]) / vs), k1 = Math.floor((b[5] - this.o[2]) / vs) - 1;
      for (let k = Math.max(0, k0); k <= Math.min(this.nz - 1, k1); k++) for (let j = Math.max(0, j0); j <= Math.min(this.ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.nx - 1, i1); i++) this.bits[(k * this.ny + j) * this.nx + i] = 1;
    }
  }
  at(x: number, y: number, z: number) {
    const i = Math.floor((x - this.o[0]) / this.vs), j = Math.floor((y - this.o[1]) / this.vs), k = Math.floor((z - this.o[2]) / this.vs);
    if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return 0;
    return this.bits[(k * this.ny + j) * this.nx + i];
  }
  private cache = new Map<number, Map<number, number>>();
  /** Drop the memo (per cell on Ultra: 5 cm keys over a whole building grew to millions of entries, perf 10 Dec). */
  clearCache() { this.cache.clear(); }
  /** trace() memoised on a 0.25 m grid per source id: dense small props share one visibility sample. */
  traceCached(src: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, nb = 0) {
    // key: source, a 0.125 m cell of the start point and the surface's dominant normal direction (0..5). Without the
    // normal, faces on opposite sides of a thin wall or jamb shared one result and baked a blocky dark grid
    // (engine board storefronts_cut_noon: door surrounds and jambs). Numeric keys per source (x/y/z 14 bits each, offset
    // 8192: +-409 m at 5 cm; normal 3 bits), not strings: the Ultra bake built millions of them
    const ks = this.keyScale, key = ((((Math.floor(x0 * ks) + 8192) & 16383) * 16384 + ((Math.floor(y0 * ks) + 8192) & 16383)) * 16384 + ((Math.floor(z0 * ks) + 8192) & 16383)) * 8 + nb;
    let m = this.cache.get(src); if (!m) this.cache.set(src, (m = new Map()));
    let v = m.get(key);
    if (v === undefined) { v = this.trace(x0, y0, z0, x1, y1, z1); m.set(key, v); }
    return v;
  }
  /** Fraction of light transmitted along a segment (0 blocked .. 1 clear), soft near the ends. */
  trace(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const n = Math.min(this.vs < 0.2 ? 120 : 60, Math.floor(L / (this.vs * 0.9)));
    // the fine (Ultra) grid resolves a lamp's own fixture around it: stop 35 cm short of the source so a lamp never shadows itself
    const end = this.vs < 0.2 ? n - Math.ceil(0.35 / (this.vs * 0.9)) : n - 1;
    for (let s = 2; s < end; s++) { const t = s / n; if (this.at(x0 + dx * t, y0 + dy * t, z0 + dz * t)) return 0.12; }
    return 1;
  }
}

/** Does the segment p->q pass through the (planar, convex quad) portal? */
function throughPortal(p: number[], q: number[], pt: PortalOut['pts']) {
  const [a, b, , d] = pt;
  const ex = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ey = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
  const dir = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const den = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]; if (Math.abs(den) < 1e-9) return false;
  const t = (n[0] * (a[0] - p[0]) + n[1] * (a[1] - p[1]) + n[2] * (a[2] - p[2])) / den; if (t < 0 || t > 1) return false;
  const h = [p[0] + dir[0] * t - a[0], p[1] + dir[1] * t - a[1], p[2] + dir[2] * t - a[2]];
  const u = (h[0] * ex[0] + h[1] * ex[1] + h[2] * ex[2]) / (ex[0] ** 2 + ex[1] ** 2 + ex[2] ** 2);
  const v = (h[0] * ey[0] + h[1] * ey[1] + h[2] * ey[2]) / (ey[0] ** 2 + ey[1] ** 2 + ey[2] ** 2);
  return u >= -0.02 && u <= 1.02 && v >= -0.02 && v <= 1.02;
}

const WS = [[0.25, 0.3], [0.75, 0.3], [0.25, 0.8], [0.75, 0.8], [0.5, 0.55], [0.5, 0.95]];
export interface BakeOpts { quality: 'low' | 'medium' | 'high' | 'ultra'; occluders: Box[]; bounds: Box; contacts?: Box[];
  /** false: build the per-cell samplers only (the deferred Ultra lightmap pass; the meshes were baked and sent already), with
   *  the one-bounce fills from the first pass */
  meshes?: boolean; fills?: Map<number, [number, number, number]>; tints?: BakeState['tints'] }

/**
 * Contact shadows (art pass v3, oversight: "everything floats"): every prop's AABB darkens the up-facing surfaces under
 * and around it, crisp where it touches and softer the higher it stands (a desk top shades the floor broadly, a chair leg
 * leaves a small dark ring). Independent of the occupancy grid, so thin props count too. Bucketed on a 0.5 m grid.
 */
class Contacts {
  private grid = new Map<number, number[]>();
  constructor(private boxes: Box[]) {
    boxes = this.boxes = boxes.filter((b) => !(b[4] - b[1] < 0.03 && Math.max(b[3] - b[0], b[5] - b[2]) > 0.3));   // rugs, runners, decals: no contact shadow
    boxes.forEach((b, i) => {
      const m = 0.6;
      for (let gx = Math.floor((b[0] - m) * 2); gx <= Math.floor((b[3] + m) * 2); gx++) for (let gz = Math.floor((b[2] - m) * 2); gz <= Math.floor((b[5] + m) * 2); gz++) {
        const key = gx * 100003 + gz; (this.grid.get(key) ?? this.grid.set(key, []).get(key)!).push(i);
      }
    });
  }
  /** multiplier in [0.3, 1] for a surface point with an upward normal */
  at(x: number, y: number, z: number) {
    const list = this.grid.get(Math.floor(x * 2) * 100003 + Math.floor(z * 2)); if (!list) return 1;
    let f = 1;
    for (const i of list) {
      const b = this.boxes[i], h = b[1] - y;
      if (h < -0.02 || h > 1.6) continue;
      const dx = Math.max(b[0] - x, 0, x - b[3]), dz = Math.max(b[2] - z, 0, z - b[5]), d = Math.hypot(dx, dz);
      const hh = Math.max(0, h), spread = 0.2 + 0.4 * hh, size = Math.min(1, ((b[3] - b[0]) + (b[5] - b[2])) / 0.5);
      const s = (0.62 / (1 + 1.2 * hh)) * size * Math.exp(-d / spread);
      if (s > 0.01) f *= 1 - s;
    }
    return Math.max(0.3, f);
  }
  /** Ultra lightmap only (oversight mad_v5: "show what Ultra buys: contact shadows under the counters and desks"): the
   *  tight dark rim where a footprint meets the floor, a few cm wide, that the vertex bake's soft term can't resolve. */
  tight(x: number, y: number, z: number) {
    const list = this.grid.get(Math.floor(x * 2) * 100003 + Math.floor(z * 2)); if (!list) return 1;
    let f = 1;
    for (const i of list) {
      const b = this.boxes[i], h = b[1] - y;
      if (h < -0.02 || h > 0.95 || Math.min(b[3] - b[0], b[5] - b[2]) < 0.08) continue;
      const d = Math.max(b[0] - x, x - b[3], b[2] - z, z - b[5]);   // signed distance to the footprint edge (negative inside)
      const w = 0.05 + 0.09 * Math.max(0, h), t = Math.min(1, Math.max(0, (d + 0.01) / w)), k = h < 0.12 ? 0.55 : 0.32 / (1 + 2 * h);
      f *= 1 - k * (1 - t * t * (3 - 2 * t));
    }
    return Math.max(0.25, f);
  }
}

export function bake(cells: CellOut[], lights: LightOut[], portals: PortalOut[], o: BakeOpts): BakeState {
  const state: BakeState = { samplers: new Map(), fills: o.fills ?? new Map(), occ: null, tints: o.tints ?? new Map(), con: null };
  // v4 (oversight: "props throw real shadows, not only contact shadows"): solid props of at least 25 cm in plan and
  // 10 cm tall also block lamp light in the occupancy grid, so desks, counters, gurneys and seat rows cast shadows
  const solid = (o.contacts ?? []).filter((b) => Math.min(b[3] - b[0], b[5] - b[2]) >= 0.25 && b[4] - b[1] >= 0.1);
  const occ = o.quality === 'low' ? null : o.quality === 'ultra' ? new Occupancy(o.bounds, o.occluders.concat(solid), 0.1, 20) : new Occupancy(o.bounds, o.occluders.concat(solid));
  state.occ = occ;
  const con = o.contacts && o.contacts.length ? new Contacts(o.contacts) : null; state.con = con;
  const aoRays = o.quality === 'high' || o.quality === 'ultra' ? 6 : o.quality === 'medium' ? 3 : 0;
  // expand tube lights into 3 point samples
  const pl: LightOut[] = [];
  for (const l0 of lights) { const l = { ...l0, color: balanced(l0.color) };   // the room's white, not the bulb's raw orange
    if (l.kind === 'tube') for (const f of [-0.45, 0, 0.45]) pl.push({ ...l, x: l.x + f, intensity: l.intensity / 3 });
    else pl.push(l);
  }
  const windows = portals.filter((p) => p.b === -1);
  const neigh = new Map<number, { cell: number; portal: PortalOut }[]>();
  for (const p of portals) {
    if (p.b < 0) continue;
    (neigh.get(p.a) ?? neigh.set(p.a, []).get(p.a)!).push({ cell: p.b, portal: p });
    (neigh.get(p.b) ?? neigh.set(p.b, []).get(p.b)!).push({ cell: p.a, portal: p });
  }
  const hemi = [[0.5, 0.7, 0.5], [-0.5, 0.7, 0.5], [0.5, 0.7, -0.5], [-0.5, 0.7, -0.5], [0, 1, 0], [0.8, 0.4, 0]];
  for (const c of cells) {
    const lc = c.variant ? c.variant.of : c.id;   // variant decor is lit as its parent cell
    const sources: { l: LightOut; via: PortalOut | null; via2?: PortalOut; id: number }[] = pl.filter((l) => l.cell === lc || l.cell === c.id).map((l) => ({ l, via: null, id: pl.indexOf(l) }));
    for (const nb of neigh.get(lc) ?? []) {
      for (const l of pl) if (l.cell === nb.cell) sources.push({ l, via: nb.portal, id: pl.indexOf(l) });
      // two hops (e.g. stair landing -> hall -> apartment) through both portals
      for (const nb2 of neigh.get(nb.cell) ?? []) if (nb2.cell !== lc) for (const l of pl) if (l.cell === nb2.cell) sources.push({ l, via: nb.portal, via2: nb2.portal, id: pl.indexOf(l) });
    }
    const myWindows = windows.filter((w) => w.a === lc);
    if (c.outdoor && o.meshes === false) continue;
    if (c.outdoor) {
      // roof dressing: lit by the sky (window-light channel = 1, scaled at runtime by daylight/street light) and by the bulbs that stand out there with it
      const own = sources.filter((q) => !q.via), near = own.length ? sampler(c, own, [], null, 0, hemi, null) : null, at = new Float64Array(5);
      for (const mesh of [c.opaque, c.glass]) if (mesh) for (let v = 0; v < mesh.light.length / 4; v++) { const N = mesh.normal, P = mesh.position, ny = N[3 * v + 1]; mesh.light[4 * v + 3] = 0.55 + 0.45 * Math.max(0, ny);
        if (near) { near(P[3 * v], P[3 * v + 1], P[3 * v + 2], N[3 * v], ny, N[3 * v + 2], at, 1); for (let q = 0; q < 3; q++) mesh.light[4 * v + q] = at[q]; } }
      continue;
    }
    const smp = sampler(c, sources, myWindows, occ, aoRays, hemi, con);
    state.samplers.set(c.id, smp);
    if (o.meshes === false) continue;
    for (const mesh of [c.opaque, c.glass]) if (mesh) { const f = bakeMesh(mesh, c, smp); if (mesh === c.opaque) { state.fills.set(c.id, f); state.tints.set(c.id, albedoTints(mesh)); } }
    if (!c.variant) c.irradiance = probeVolume(c, smp, state.fills.get(c.id) ?? [0, 0, 0], o.quality === 'low', lights.some((l) => l.kind === 'shade' && l.cell === c.id));
  }
  return state;
}

/** Probe cap per cell (engine request 9): past it the spacing doubles (0.25 -> 0.5 -> 1 m) */
export const IRR_MAX = 65536;
/**
 * Irradiance volume per cell (engine request 9: glTF props inside an interior get no city sun, hemi or env, so they
 * light themselves from this): probes on a regular grid over the cell box, local interior coordinates (the cell box's
 * frame), RGBA linear = lamp RGB (one-bounce fill included, as on the walls) + window light in A, the same channels and
 * units as the vertex bake and the lightmap. Edge probes sit 5 cm inside the box so they never sample through a wall.
 */
function probeVolume(c: CellOut, smp: Sampler, fill: [number, number, number], /** Low: 1.5 m apart, for people only (no props there) */ coarse = false, /** a lamp with a cone hangs here */ cone = false): NonNullable<CellOut['irradiance']> {
  const b = c.box, ext = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
  let cell = coarse ? 1.5 : 0.25, dims: [number, number, number] = [0, 0, 0];
  for (;;) { dims = ext.map((e) => Math.max(2, Math.ceil(e / cell) + 1)) as [number, number, number]; if (dims[0] * dims[1] * dims[2] <= IRR_MAX || cell >= 4) break; cell *= 2; }
  const [nx, ny, nz] = dims, data = new Float32Array(nx * ny * nz * 4), o = new Float64Array(5);
  const at = (i: number, a: number, n: number) => Math.min(b[a + 3] - 0.05, Math.max(b[a] + 0.05, b[a] + Math.min(i, n - 1) * cell));
  // direct light on every fourth probe (bake cost: the traced lights dominate; perf 10 Dec), trilinear in between
  // (a cone lamp's pool is narrower than a meter: food and faces over Ma's table missed it, so small rooms with one take every second probe)
  const F = coarse ? 1 : cone && nx * ny * nz < 24000 ? 2 : 4, cx = Math.ceil((nx - 1) / F) + 1, cy = Math.ceil((ny - 1) / F) + 1, cz = Math.ceil((nz - 1) / F) + 1, D = new Float32Array(cx * cy * cz * 11), dirs = new Int8Array(nx * ny * nz * 8);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const px = at(F * i, 0, nx), py = at(F * j, 1, ny), pz = at(F * k, 2, nz);
    smp(px, py, pz, 0, 0, 0, o, 5); const r0 = o[0], g0 = o[1], b0 = o[2], w0 = o[3], n = ((k * cy + j) * cx + i) * 11; D.set(AIM, n + 5);
    // AO (engine 10 Dec, request 9 option b): the surface AO with an up normal, so a probe by a wall, on the floor or under
    // a desk darkens as the walls and props round it do (box-face distances, occupancy rays, contact shadows)
    smp(px, py, pz, 0, 1, 0, o, 2);
    D.set([r0, g0, b0, w0, o[4]], n);
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const fi = Math.min(cx - 1, i / F), fj = Math.min(cy - 1, j / F), fk = Math.min(cz - 1, k / F);
    const i0 = Math.floor(fi), j0 = Math.floor(fj), k0 = Math.floor(fk), i1 = Math.min(cx - 1, i0 + 1), j1 = Math.min(cy - 1, j0 + 1), k1 = Math.min(cz - 1, k0 + 1), u = fi - i0, v = fj - j0, w = fk - k0;
    const y = at(j, 1, ny), fa = 0.6 + 0.4 * Math.min(1, (y - b[1]) / 1.2), q = ((k * ny + j) * nx + i) * 4;
    const lerp5 = (c5: number) => { const g = (ii: number, jj: number, kk: number) => D[((kk * cy + jj) * cx + ii) * 11 + c5];
      return ((g(i0, j0, k0) * (1 - u) + g(i1, j0, k0) * u) * (1 - v) + (g(i0, j1, k0) * (1 - u) + g(i1, j1, k0) * u) * v) * (1 - w)
        + ((g(i0, j0, k1) * (1 - u) + g(i1, j0, k1) * u) * (1 - v) + (g(i0, j1, k1) * (1 - u) + g(i1, j1, k1) * u) * v) * w; };
    const ao = lerp5(4), fao = fa * (0.35 + 0.65 * ao);   // as the walls: direct x AO, the bounce fill x height and AO
    for (let c4 = 0; c4 < 4; c4++) data[q + c4] = lerp5(c4) * ao + (c4 < 3 ? fill[c4] * fao : 0);
    // which way the direct part comes from, as a share of all the light here (as the traced rooms have it: people get a lit side)
    const all = [0.3 * data[q] + 0.59 * data[q + 1] + 0.11 * data[q + 2] + 1e-5, data[q + 3] + 1e-5];
    for (let s = 0; s < 2; s++) { let l2 = 0; const v3 = [0, 1, 2].map((a) => { const e = (lerp5(5 + 3 * s + a) * ao) / all[s]; l2 += e * e; return e; }), len = Math.sqrt(l2), m = len > 1 ? 1 / len : 1; for (let a = 0; a < 3; a++) dirs[2 * q + 3 * s + a] = Math.round(127 * v3[a] * m); dirs[2 * q + 6 + s] = Math.round(19 * (1 - Math.min(1, len))); }   // the rest: 15% more from above
  }
  return { origin: [b[0], b[1], b[2]], cell, dims, data, dirs };
}
/** The mean albedo of a cell's floor (up-facing) and walls (vertical), clamped to a plausible range. */
function albedoTints(m: MeshArrays): { floor: [number, number, number]; wall: [number, number, number] } {
  const C = m.color, N = m.normal, f = [0, 0, 0, 0], w = [0, 0, 0, 0];
  for (let v = 0; v < N.length / 3; v++) { const ny = N[3 * v + 1], t = ny > 0.7 ? f : Math.abs(ny) < 0.3 ? w : null; if (!t) continue; t[0] += C[3 * v]; t[1] += C[3 * v + 1]; t[2] += C[3 * v + 2]; t[3]++; }
  const mean = (t: number[]): [number, number, number] => t[3] ? [0, 1, 2].map((i) => Math.min(0.85, Math.max(0.08, t[i] / t[3]))) as [number, number, number] : [0.4, 0.38, 0.35];
  return { floor: mean(f), wall: mean(w) };
}
/** Per-cell light functions and one-bounce fills from the vertex bake, reused by the Ultra lightmap (bakeLightmap). */
export interface BakeState { samplers: Map<number, Sampler>; fills: Map<number, [number, number, number]>; occ: Occupancy | null; con?: Contacts | null;
  /** per cell: the mean albedo of its floor and of its walls (the Ultra lightmap's colour bleed) */
  tints: Map<number, { floor: [number, number, number]; wall: [number, number, number] }> }
/** mode bit 1: direct light (out[0..3]); bit 2: ao (out[4]); bit 4: omnidirectional probe (no surface normal: every
 *  light and window sample counts at 0.3 of its facing strength, near the mean over the faces of a prop: probe means
 *  come out 1.3-1.8x the mean vertex light of their cell before the probe AO; with it, 0.8-1.0x) */
/** Omnidirectional samples only: brightness of the lamps times the way to them (3), and the same for the windows (3), summed */
const AIM = new Float64Array(6);
type Sampler = (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: Float64Array, mode?: number) => void;

/** The light at a surface point: out = [lamp r, g, b, window, ao] (direct, before the cell's one-bounce fill). */
function sampler(c: CellOut, sources: { l: LightOut; via: PortalOut | null; via2?: PortalOut; id: number }[], wins: PortalOut[], occ: Occupancy | null, aoRays: number, hemi: number[][], con: Contacts | null): Sampler {
  const b = c.box;
  return (x, y, z, nx, ny, nz, out, mode = 3) => {
    const px = x + nx * 0.03, py = y + ny * 0.03, pz = z + nz * 0.03;
    const omni = mode & 4, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), nb = omni ? 6 : ax >= ay && ax >= az ? (nx > 0 ? 0 : 1) : ay >= az ? (ny > 0 ? 2 : 3) : (nz > 0 ? 4 : 5);
    let r = 0, g = 0, bl = 0, scr = 0, sky = 0;
    if (mode & 1) { if (omni) AIM.fill(0);
    for (const s of sources) {
      const l = s.l, lx = l.x - px, ly = l.y - py, lz = l.z - pz, d2 = lx * lx + ly * ly + lz * lz, d = Math.sqrt(d2);
      let cos = omni ? 0.3 : (lx * nx + ly * ny + lz * nz) / d;
      if (l.kind === 'neon' && !omni) cos = cos * 0.5 + 0.5; // neon tubes are omnidirectional and close
      if (cos <= 0) continue;
      if (s.via && !throughPortal([px, py, pz], [l.x, l.y, l.z], s.via.pts)) continue;
      if (s.via2 && !throughPortal([px, py, pz], [l.x, l.y, l.z], s.via2.pts)) continue;
      // bulbs in shades throw more down than up
      let down = l.kind === 'bulb' ? (ly > 0 ? 1 : 0.3) : 1; // shaded fixtures pool light below, ceilings stay darker
      if (l.kind === 'shade') { // enamel or steel shade: a hard cone pool below (cut-off ~45 deg, full ~23 deg), near-dark outside it
        const cc = ly / d; const t = Math.min(1, Math.max(0, (cc - 0.7) / 0.22)); down = ly > 0 ? 0.03 + 2.0 * t * t * (3 - 2 * t) : 0.02;
      }
      let e = (l.intensity * 1.25 * cos * down) / (d2 + 0.3); // near inverse-square: pools under fixtures, fall-off into corners
      if (occ && e > 0.004) e *= occ.traceCached(s.id, px, py, pz, l.x, l.y, l.z, nb);
      if (l.screen) { if (c.screenLit && !s.via) scr += e * (l.color[0] + l.color[1] + l.color[2]) / 3; continue; }   // switched screen spill: the window channel
      r += e * l.color[0]; g += e * l.color[1]; bl += e * l.color[2];
      if (omni) { const q = e * (0.3 * l.color[0] + 0.59 * l.color[1] + 0.11 * l.color[2]) / d; AIM[0] += lx * q; AIM[1] += ly * q; AIM[2] += lz * q; }
    }
    // window light: sample each glazed street opening at 6 points (rough form factor)
    for (let wi = 0; wi < wins.length; wi++) {
      const w = wins[wi];
      const [a, bb, , dd] = w.pts;
      const ex = [bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]], ey = [dd[0] - a[0], dd[1] - a[1], dd[2] - a[2]];
      const area = Math.hypot(ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]);
      let wn = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]]; const wl = Math.hypot(wn[0], wn[1], wn[2]) || 1; wn = wn.map((q) => q / wl);
      for (let si = 0; si < 6; si++) {
        const su = WS[si][0], sv = WS[si][1];
        const sx = a[0] + ex[0] * su + ey[0] * sv, sy = a[1] + ex[1] * su + ey[1] * sv, sz = a[2] + ex[2] * su + ey[2] * sv;
        const lx = sx - px, ly = sy - py, lz = sz - pz, d2 = lx * lx + ly * ly + lz * lz, d = Math.sqrt(d2);
        const cv = omni ? 0.3 : (lx * nx + ly * ny + lz * nz) / d; if (cv <= 0) continue;
        const cw = Math.abs((lx * wn[0] + ly * wn[1] + lz * wn[2]) / d);
        // light from a window comes in mostly downward: weight samples on the upper part
        let e = (area / 6) * cv * cw / (Math.PI * (d2 + 0.25)) * (0.6 + sv * 0.6);
        if (occ && e > 0.002) e *= occ.traceCached(5000 + wi * 8 + si, px, py, pz, sx, sy, sz, nb);
        sky += e; if (omni) { const q = (e * (c.win ?? 1)) / d; AIM[3] += lx * q; AIM[4] += ly * q; AIM[5] += lz * q; }
      }
    }
    out[0] = r; out[1] = g; out[2] = bl; out[3] = sky * (c.win ?? 1) + scr;
    }
    if (!(mode & 2)) return;
    // corner AO from the cell box (distance to faces the vertex is not on)
    let ao = 1;
    const dists = [x - b[0], b[3] - x, y - b[1], b[4] - y, z - b[2], b[5] - z];
    for (const dd of dists) if (dd > 0.03) ao *= 0.45 + 0.55 * Math.min(1, dd / 0.8);
    if (occ && aoRays) {
      let hit = 0;
      for (let k = 0; k < aoRays; k++) {
        const h = hemi[k];
        // orthonormal basis around the normal: t, n, bt ; direction = t*h0 + n*h1 + bt*h2
        const tx = Math.abs(ny) < 0.9 ? -nz : 1, ty = Math.abs(ny) < 0.9 ? 0 : 0, tz = Math.abs(ny) < 0.9 ? nx : 0;
        const tl = Math.hypot(tx, ty, tz) || 1, ux = tx / tl, uy = ty / tl, uz = tz / tl;
        const bx = ny * uz - nz * uy, by = nz * ux - nx * uz, bz = nx * uy - ny * ux;
        const dx = ux * h[0] + nx * h[1] + bx * h[2], dy = uy * h[0] + ny * h[1] + by * h[2], dz = uz * h[0] + nz * h[1] + bz * h[2];
        const dl = Math.hypot(dx, dy, dz) || 1;
        if (occ.at(px + (dx / dl) * 0.35, py + (dy / dl) * 0.35, pz + (dz / dl) * 0.35) || occ.at(px + (dx / dl) * 0.7, py + (dy / dl) * 0.7, pz + (dz / dl) * 0.7)) hit++;
      }
      ao *= 1 - 0.7 * (hit / aoRays); // contact shadows under furniture, at wall bases and around columns
    }
    if (con && ny > 0.5) ao *= con.at(x, y, z);
    out[4] = ao;
  };
}

function bakeMesh(m: MeshArrays, c: CellOut, smp: Sampler): [number, number, number] {
  const P = m.position, N = m.normal, L = m.light, nv = P.length / 3, b = c.box;
  const AO = new Float32Array(nv), o = new Float64Array(5);
  let sumR = 0, sumG = 0, sumB = 0;
  for (let v = 0; v < nv; v++) {
    smp(P[3 * v], P[3 * v + 1], P[3 * v + 2], N[3 * v], N[3 * v + 1], N[3 * v + 2], o);
    const ao = o[4]; AO[v] = ao;
    L[4 * v] = o[0] * ao; L[4 * v + 1] = o[1] * ao; L[4 * v + 2] = o[2] * ao; L[4 * v + 3] = o[3] * ao;
    sumR += o[0]; sumG += o[1]; sumB += o[2];
  }
  // one-bounce fill: a fraction of the mean direct light, everywhere in the cell (AO-weighted)
  // art pass (oversight 3 Dec, GTA VI bar: nothing reads black in a screenshot): a stronger bounce plus an absolute warm
  // floor until the engine's GI and probes land; dead fixtures still leave visibly darker patches above the floor
  // v3 (oversight: "pool the light, not one flat fill"; "everything floats"): the fill now carries the vertex's AO and
  // contact term, and the absolute floor is lower, so pendants pool and furniture sits in its own shadow
  const fm = c.fill ?? 1, k = nv ? (0.2 * fm) / nv : 0;
  const FLOOR = [0.13 * fm, 0.12 * fm, 0.1 * fm];
  const fr = Math.max(sumR * k, FLOOR[0]), fg = Math.max(sumG * k, FLOOR[1]), fb = Math.max(sumB * k, FLOOR[2]);
  // colour bleed in the vertex bake (oversight mad_v6: "no bounce colour from the wood"): the fill takes the hue of the
  // cell's walls everywhere and of its floor on faces low down that look sideways or down (luminance kept, half strength),
  // so a warm terrazzo and oak room fills warm and a green institution fills green. Ultra's lightmap does the same per texel.
  const tn = albedoTints(m), hue = (t: [number, number, number]) => { const l = 0.3 * t[0] + 0.59 * t[1] + 0.11 * t[2]; return t.map((x) => 0.5 + 0.5 * x / Math.max(0.05, l)); };
  const hw = hue(tn.wall), hf = hue(tn.floor);
  for (let v = 0; v < nv; v++) {
    const y = P[3 * v + 1], ao = (0.6 + 0.4 * Math.min(1, (y - b[1]) / 1.2)) * (0.35 + 0.65 * AO[v]);
    const wf = Math.max(0, 0.5 - 0.5 * N[3 * v + 1]) * Math.exp(-(y - b[1]) / 1.4), t0 = hw[0] + (hf[0] - hw[0]) * wf, t1 = hw[1] + (hf[1] - hw[1]) * wf, t2 = hw[2] + (hf[2] - hw[2]) * wf;
    L[4 * v] += fr * ao * t0; L[4 * v + 1] += fg * ao * t1; L[4 * v + 2] += fb * ao * t2;
  }
  return [fr, fg, fb];
}

/**
 * Ultra lightmap atlas (oversight 10 Dec, photoreal slice): every planar quad the kit recorded (MeshB.charts) gets a
 * chart of texels at `texel` metres, shelf-packed into one atlas per interior; each texel is lit by its cell's sampler
 * (the same lights, portals, shadows, window light and AO as the vertex bake, on a finer occupancy grid) plus the cell's
 * one-bounce fill. Charts are padded by one texel of edge colour so bilinear sampling never bleeds. Writes mesh.uv2
 * (texel centres; -1 where a vertex is not on a chart and keeps its vertex light) and returns RGBA half floats.
 */
/** Lightmap layer size and encoding ranges (runtime/lightmaps.ts shares them): one interior's atlas fits a layer */
export const LM_W = 2048, LM_H = 1024, LM_RANGE = 8, LM_WIN = 4;
export type Lightmap = { w: number; h: number; rgbm: Uint8Array; win: Uint8Array; texel: number; /** rgbm and win hold compressed blocks (lightBlocks.ts) */ blocks?: boolean };
export function bakeLightmap(cells: CellOut[], st: BakeState, texel0 = 0.05, maxW = LM_W, maxH = LM_H): Lightmap | null {
  const g = lightmapSteps(cells, st, texel0, maxW, maxH); let r = g.next(); while (!r.done) r = g.next(); return r.value;
}
/** bakeLightmap as a generator: yields after every chart, so the worker can bake in slices between build requests. */
export function* lightmapSteps(cells: CellOut[], st: BakeState, texel0 = 0.05, maxW = LM_W, maxH = LM_H): Generator<void, Lightmap | null, void> {
  type Ch = { c: CellOut; m: MeshArrays; k: number; tw: number; th: number; x: number; y: number };
  const all: Omit<Ch, 'tw' | 'th' | 'x' | 'y'>[] = [];
  for (const c of cells) { const m = c.opaque; if (!m?.charts || c.outdoor || !st.samplers.has(c.id)) continue; for (let k = 0; k < m.charts.length; k += 15) all.push({ c, m, k }); }
  if (!all.length) return null;
  let texel = texel0, W = 0, H = 0, charts: Ch[] = [];
  for (let attempt = 0; attempt < 20; attempt++, texel *= 1.1) {
    charts = all.map((q) => {
      const ch = q.m.charts!, la = Math.hypot(ch[q.k + 3], ch[q.k + 4], ch[q.k + 5]), lb = Math.hypot(ch[q.k + 6], ch[q.k + 7], ch[q.k + 8]);
      return { ...q, tw: Math.min(512, Math.max(2, Math.ceil(la / texel) + 1)), th: Math.min(512, Math.max(2, Math.ceil(lb / texel) + 1)), x: 0, y: 0 };
    });
    const order = charts.slice().sort((p, q) => q.th - p.th);
    let x = 0, y = 0, row = 0; W = maxW;
    for (const q of order) { const pw = q.tw + 2, ph = q.th + 2; if (x + pw > W) { x = 0; y += row; row = 0; } q.x = x + 1; q.y = y + 1; x += pw; row = Math.max(row, ph); }
    H = y + row; if (H <= maxH) break;
  }
  if (H > maxH) return null;   // budget (engine, 10 Dec): at most 2048 x 1024 RGBA16F = 16 MB per interior; big ones coarsen the texel instead
  H = Math.ceil(H / 4) * 4;
  // shrink the width to what the shelves use (rounded to 4)
  const used = Math.ceil(Math.max(...charts.map((q) => q.x + q.tw + 1)) / 4) * 4; W = Math.min(W, used);
  const F = new Float32Array(W * H * 4), o = new Float64Array(5);
  for (const c of cells) if (c.opaque?.charts) { const uv2 = new Float32Array((c.opaque.position.length / 3) * 2).fill(-1); c.opaque.uv2 = uv2; }
  let lastCell = -1;
  for (const q of charts) {
    if (q.c.id !== lastCell) { if (lastCell >= 0) st.occ?.clearCache(); lastCell = q.c.id; }   // charts come grouped by cell
    yield;
    const ch = q.m.charts!, k = q.k, smp = st.samplers.get(q.c.id)!, fill0 = st.fills.get(q.c.id) ?? [0, 0, 0], b = q.c.box;
    // colour bleed (oversight mad_v2: "Ultra should show the bounce from the warm floor and walls"): the one-bounce fill,
    // stronger on Ultra, tinted by the floor's albedo on faces that look down or sideways near the floor and by the walls'
    // everywhere; so a terrazzo floor warms the lower walls and the counter fronts, a cream room lifts its ceiling
    const tn = st.tints.get(q.c.id), nq = [ch[k + 9], ch[k + 10], ch[k + 11]];
    const p = [ch[k], ch[k + 1], ch[k + 2]], a = [ch[k + 3], ch[k + 4], ch[k + 5]], bv = [ch[k + 6], ch[k + 7], ch[k + 8]], n = [ch[k + 9], ch[k + 10], ch[k + 11]];
    const v0 = ch[k + 12], na = ch[k + 13], nb = ch[k + 14];
    // direct light (traced lamps and windows) on a 2-texel stride, bilinear between; AO and contact per texel
    const gw = Math.ceil((q.tw - 1) / 2) + 1, gh = Math.ceil((q.th - 1) / 2) + 1, D = new Float64Array(gw * gh * 4);
    const pos = (s: number, t: number) => [p[0] + a[0] * s + bv[0] * t, p[1] + a[1] * s + bv[1] * t, p[2] + a[2] * s + bv[2] * t];
    for (let gj = 0; gj < gh; gj++) for (let gi = 0; gi < gw; gi++) {
      const [x, y, z] = pos(Math.min(1, (gi * 2) / (q.tw - 1)), Math.min(1, (gj * 2) / (q.th - 1)));
      smp(x, y, z, n[0], n[1], n[2], o, 1); D.set([o[0], o[1], o[2], o[3]], (gj * gw + gi) * 4);
    }
    for (let j = 0; j < q.th; j++) for (let i = 0; i < q.tw; i++) {
      const s = i / (q.tw - 1), t = j / (q.th - 1);
      const [x, y, z] = pos(s, t);
      smp(x, y, z, n[0], n[1], n[2], o, 2);
      const fi = Math.min(gw - 1, i / 2), fj = Math.min(gh - 1, j / 2), i0 = Math.floor(fi), j0 = Math.floor(fj), i1 = Math.min(gw - 1, i0 + 1), j1 = Math.min(gh - 1, j0 + 1), u = fi - i0, w = fj - j0;
      for (let ch4 = 0; ch4 < 4; ch4++) o[ch4] = (D[(j0 * gw + i0) * 4 + ch4] * (1 - u) + D[(j0 * gw + i1) * 4 + ch4] * u) * (1 - w) + (D[(j1 * gw + i0) * 4 + ch4] * (1 - u) + D[(j1 * gw + i1) * 4 + ch4] * u) * w;
      const wf = tn ? Math.max(0, 0.5 - 0.5 * nq[1]) * Math.exp(-(y - b[1]) / 1.6) : 0, fill = tn ? [0, 1, 2].map((c2) => fill0[c2] * 3.0 * (0.3 + 1.8 * (wf * tn.floor[c2] + 0.5 * tn.wall[c2]))) : fill0;
      // Ultra balance: direct a little lower, the bounce higher and AO deeper (contact shadows under desks and cases read)
      const ao = (o[4] * o[4] * (2 - o[4]) * 0.5 + o[4] * 0.5) * (st.con && n[1] > 0.5 ? st.con.tight(x, y, z) : 1), fa = (0.6 + 0.4 * Math.min(1, (y - b[1]) / 1.2)) * (0.2 + 0.8 * ao), dk = tn ? 0.82 : 1, idx = ((q.y + j) * W + q.x + i) * 4;
      F[idx] = o[0] * ao * dk + fill[0] * fa; F[idx + 1] = o[1] * ao * dk + fill[1] * fa; F[idx + 2] = o[2] * ao * dk + fill[2] * fa; F[idx + 3] = o[3] * ao;
    }
    // pad: copy the chart's edge texels one texel outward (rows, then columns incl. corners)
    for (let i = -1; i <= q.tw; i++) for (const [jd, js] of [[-1, 0], [q.th, q.th - 1]]) { const si = Math.min(q.tw - 1, Math.max(0, i)); for (let ch4 = 0; ch4 < 4; ch4++) F[((q.y + jd) * W + q.x + i) * 4 + ch4] = F[((q.y + js) * W + q.x + si) * 4 + ch4]; }
    for (let j = 0; j < q.th; j++) for (const [id, is] of [[-1, 0], [q.tw, q.tw - 1]]) for (let ch4 = 0; ch4 < 4; ch4++) F[((q.y + j) * W + q.x + id) * 4 + ch4] = F[((q.y + j) * W + q.x + is) * 4 + ch4];
    // uv2: the chart's vertex grid maps linearly onto its texel centres
    const uv2 = q.m.uv2!;
    for (let jj = 0; jj <= nb; jj++) for (let ii = 0; ii <= na; ii++) {
      const v = v0 + jj * (na + 1) + ii;
      uv2[2 * v] = (q.x + 0.5 + (ii / na) * (q.tw - 1)) / LM_W; uv2[2 * v + 1] = (q.y + 0.5 + (jj / nb) * (q.th - 1)) / LM_H;   // normalised to the shared layer
    }
  }
  for (const c of cells) if (c.opaque) delete c.opaque.charts;
  // RGBM8 lamp (m in alpha, range LM_RANGE) + R8 window (sqrt, range LM_WIN): 5 bytes a texel (engine, 10 Dec)
  const n = W * H, rgbm = new Uint8Array(n * 4), win = new Uint8Array(n * 4).fill(128);   // window light; light direction along the face (none here)
  for (let i = 0; i < n; i++) {
    const r = F[4 * i] / LM_RANGE, g = F[4 * i + 1] / LM_RANGE, bb = F[4 * i + 2] / LM_RANGE;
    let m = Math.min(1, Math.max(r, g, bb, 1e-6)); m = Math.ceil(m * 255) / 255;
    rgbm[4 * i] = Math.round(Math.min(1, r / m) * 255); rgbm[4 * i + 1] = Math.round(Math.min(1, g / m) * 255); rgbm[4 * i + 2] = Math.round(Math.min(1, bb / m) * 255); rgbm[4 * i + 3] = Math.round(m * 255);
    win[4 * i] = Math.round(Math.sqrt(Math.min(1, Math.max(0, F[4 * i + 3] / LM_WIN))) * 255);
  }
  return { w: W, h: H, rgbm, win, texel: +texel.toFixed(4) };
}
