/**
 * Procedural interior kit: emits tessellated geometry, colliders, lights, portals, doors, slots and
 * markers in the interior's local frame (x along frontage, z inward, y up). Runs in a worker; no
 * three.js. Everything is generated, nothing is shipped.
 */
import { ART_ASPECT } from '../artAspect';
import { type Mat, M, tint } from './materials';
import propManifest from '../props/manifest.json';
import type { ArtSlotOut, TraversalMark, ModelOut, CellOut, ColliderOut, DoorOut, LightOut, MarkerOut, MarkerType, MeshArrays, MoverOut, PortalOut, SlotOut, SlotOpts, StealthOut, VariantWhen, BelowOut, ShaftOut } from '../spec';

export type V3 = [number, number, number];

// ---------------------------------------------------------------- RNG (deterministic per seed)
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = (seed >>> 0) || 0x9e3779b9; }
  next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length) % a.length]; }
  shuffle<T>(a: T[]): T[] { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(this.next() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
}

// ---------------------------------------------------------------- mesh builder
/**
 * Condition grade recipes (shared scale, src/shared/condition.ts: 0 derelict .. 4 pristine). One building reads the
 * same inside and out. Applied at vertex emit (colour), to lights (output, failing tubes) and as stain decals in rooms.
 */
export const GRADE = [
  { name: 'derelict', wear: 2.4, nicotine: 0.42, value: 0.74, sat: 0.72, lamp: 0.55, dying: 0.45, stains: 6 },
  { name: 'worn', wear: 1.7, nicotine: 0.28, value: 0.87, sat: 0.84, lamp: 0.82, dying: 0.14, stains: 3 },
  { name: 'lived_in', wear: 1.0, nicotine: 0.08, value: 1.0, sat: 1.0, lamp: 1.0, dying: 0.03, stains: 0.6 },
  { name: 'kept', wear: 0.55, nicotine: 0, value: 1.03, sat: 1.05, lamp: 1.1, dying: 0, stains: 0 },
  { name: 'pristine', wear: 0.2, nicotine: 0, value: 1.06, sat: 1.1, lamp: 1.25, dying: 0, stains: 0 },
] as const;
const NICOTINE_RGB = [0.72, 0.6, 0.36];
/** Patterns that take nicotine/smoke yellowing (painted and papered surfaces, ceilings). */
const YELLOWS = new Set([0, 6, 8, 9, 10, 12]);
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
export class MeshB {
  p: number[] = []; n: number[] = []; c: number[] = []; uv: number[] = []; pat: number[] = []; idx: number[] = [];
  grade = 2;
  get vcount() { return this.p.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, m: Mat, shade = 1) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w);
    // albedo authored in sRGB; stored linear (emissive colours too)
    const g = GRADE[this.grade];
    let r = m.c[0], gg = m.c[1], b = m.c[2];
    if ((m.e ?? 0) === 0) {
      if (YELLOWS.has(m.pat) && g.nicotine > 0) { r += (NICOTINE_RGB[0] * (r + gg + b) / 1.68 - r) * g.nicotine; gg += (NICOTINE_RGB[1] * (r + gg + b) / 1.68 - gg) * g.nicotine; b += (NICOTINE_RGB[2] * (r + gg + b) / 1.68 - b) * g.nicotine; }
      const l = 0.3 * r + 0.59 * gg + 0.11 * b;
      r = (l + (r - l) * g.sat) * g.value; gg = (l + (gg - l) * g.sat) * g.value; b = (l + (b - l) * g.sat) * g.value;
    }
    this.c.push(lin(Math.max(0, r)) * shade, lin(Math.max(0, gg)) * shade, lin(Math.max(0, b)) * shade);
    this.pat.push(m.pat, m.p ?? 0, Math.min(1, (m.wear ?? 0.35) * g.wear), m.e ?? 0);
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** Ultra: record every planar quad as a lightmap chart (set to [] to enable) */
  charts: number[] | null = null;
  /**
   * Tessellated parallelogram p + a*s + b*t (s,t in 0..1), facing n. UVs in metres (u along a, v along b),
   * offset by uv0. Winding is fixed so the face is front-facing from n.
   */
  quad(p: V3, a: V3, b: V3, n: V3, m: Mat, tess: number, uv0: [number, number] = [0, 0], shade = 1) {
    const la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]);
    if (la < 1e-4 || lb < 1e-4) return;
    const na = Math.max(1, Math.ceil(la / tess)), nb = Math.max(1, Math.ceil(lb / tess));
    const cx = a[1] * b[2] - a[2] * b[1], cy = a[2] * b[0] - a[0] * b[2], cz = a[0] * b[1] - a[1] * b[0];
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const v0 = this.vcount;
    if (this.charts) this.charts.push(p[0], p[1], p[2], a[0], a[1], a[2], b[0], b[1], b[2], n[0], n[1], n[2], v0, na, nb);
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
      const s = i / na, t = j / nb;
      this.v(p[0] + a[0] * s + b[0] * t, p[1] + a[1] * s + b[1] * t, p[2] + a[2] * s + b[2] * t, n[0], n[1], n[2], uv0[0] + s * la, uv0[1] + t * lb, m, shade);
    }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const k = v0 + j * (na + 1) + i, k1 = k + 1, k2 = k + na + 1, k3 = k2 + 1;
      if (flip) { this.tri(k, k2, k3); this.tri(k, k3, k1); } else { this.tri(k, k1, k3); this.tri(k, k3, k2); }
    }
  }
  /** one flat four-cornered face with the given normal */
  strip(c: V3[], n: V3, m: Mat) {
    const v0 = this.vcount, u = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], v = [c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]], L = Math.hypot(...u), W = Math.hypot(...v), f = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0;
    c.forEach((p, i) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], i === 1 || i === 2 ? L : 0, i > 1 ? W : 0, m)); if (f) { this.tri(v0, v0 + 2, v0 + 1); this.tri(v0, v0 + 3, v0 + 2); } else { this.tri(v0, v0 + 1, v0 + 2); this.tri(v0, v0 + 2, v0 + 3); }
  }
  /** a turned piece about the z axis: [radius, distance out] from o toward s */
  lathe(o: V3, s: number, prof: [number, number][], m: Mat, S = 14) {
    const v0 = this.vcount; prof.forEach(([r, d], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dr = b[0] - a[0], dd = b[1] - a[1], l = Math.hypot(dr, dd) || 1; for (let j = 0; j <= S; j++) { const t = (j / S) * Math.PI * 2; this.v(o[0] + Math.cos(t) * r, o[1] + Math.sin(t) * r, o[2] + s * d, Math.cos(t) * dd / l, Math.sin(t) * dd / l, -s * dr / l, t * 0.03, d, m); } });
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < S; j++) { const a = v0 + i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; if (s > 0) { this.tri(a, b, c); this.tri(b, d, c); } else { this.tri(a, c, b); this.tri(b, c, d); } }
  }
  finish(): MeshArrays {
    const nv = this.vcount;
    return {
      position: new Float32Array(this.p), normal: new Float32Array(this.n), color: new Float32Array(this.c), uv: new Float32Array(this.uv),
      pat: new Float32Array(this.pat), light: new Float32Array(nv * 4), index: new Uint32Array(this.idx),
      ...(this.charts ? { charts: this.charts } : {}),
    };
  }
}

export interface Opening { s0: number; s1: number; y0: number; y1: number; /** depth of the reveal (wall thickness) */ depth?: number; revealMat?: Mat }
export interface BoxOpts { collide?: boolean | 'cover'; occlude?: boolean; glass?: boolean; faces?: number; breakable?: ColliderOut['breakable']; shade?: number }
/** face bits for box(): skip faces nobody can see */
export const F = { NX: 1, PX: 2, NY: 4, PY: 8, NZ: 16, PZ: 32, ALL: 63, NO_BOTTOM: 59 } as const;

interface CellBuild { id: number; name: string; level: number; box: CellOut['box']; opaque: MeshB; glass: MeshB; outdoor?: boolean; screenLit?: boolean; darkWhen?: CellOut['darkWhen']; lampShut?: number; variant?: CellOut['variant']; unit?: string; sun?: MeshB; fill?: number; win?: number; lampDay?: number; winTint?: [number, number, number]; dayAmb?: number }

export class Kit {
  readonly rng: Rng;
  /** wear/dressing stream, independent of layout: the same interior keeps its layout at every condition grade */
  readonly wr: Rng;
  readonly cells: CellBuild[] = [];
  readonly colliders: ColliderOut[] = [];
  readonly portals: PortalOut[] = [];
  readonly lights: LightOut[] = [];
  readonly slots: SlotOut[] = [];
  /** the raised beds behind a shop's show windows (gen/tradeWindows.ts dresses them) */
  readonly beds: { x0: number; x1: number; y: number; z0: number; z1: number; top: number }[] = [];
  /** counter stools as placed, first to last: x, z, yaw toward the counter, seat height (scenes that need a certain stool) */
  readonly stools: [number, number, number, number][] = [];
  /** where a cash register stands on the counter: nobody is served at the stool before it */
  readonly tills: [number, number][] = [];
  readonly markers: MarkerOut[] = [];
  readonly doors: DoorOut[] = [];
  readonly movers: MoverOut[] = [];
  readonly art: ArtSlotOut[] = [];
  readonly traversal: TraversalMark[] = [];
  readonly below: BelowOut[] = [];
  readonly shafts: ShaftOut[] = [];
  /** prop primitives per cell (box/cyl/tube/loft/obox/model outside room/wall/trim): the density metric (art pass) */
  readonly props: number[] = [];
  private arch = 0;
  /** Build architecture (shells, walls drawn as boxes): no prop count, no contact (contact shadows, the validator). */
  /** Roof footprints the roof dressing must keep clear (x0, z0, x1, z1): penthouses, machine rooms. */
  readonly roofKeepOut: [number, number, number, number][] = [];
  /**
   * Bake plain geometry (positions, normals, per-vertex colours, indices; local frame, +x forward) at (x, y, z), turned by
   * yaw (local +x -> (cos yaw, -sin yaw)) and scaled by s. Used for the shared pigeon (src/shared/pigeon.ts).
   */
  rawMesh(g: { positions: number[]; normals: number[]; colors: number[]; indices: number[] }, x: number, y: number, z: number, yaw: number, s = 1, pat: Mat['pat'] = 0 as Mat['pat'], glass = false) {
    this.countProp();
    const mb = glass ? this.g : this.m;
    const c = Math.cos(yaw), sn = Math.sin(yaw), base = mb.vcount, n = g.positions.length / 3;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const lx = g.positions[3 * i] * s, ly = g.positions[3 * i + 1] * s, lz = g.positions[3 * i + 2] * s;
      const wx = x + lx * c + lz * sn, wy = y + ly + this.oy, wz = z - lx * sn + lz * c;
      const nx = g.normals[3 * i], ny = g.normals[3 * i + 1], nz = g.normals[3 * i + 2];
      mb.v(wx, wy, wz, nx * c + nz * sn, ny, -nx * sn + nz * c, 0, 0, { c: [g.colors[3 * i], g.colors[3 * i + 1], g.colors[3 * i + 2]], pat, p: 0, wear: 0.2 });
      x0 = Math.min(x0, wx); y0 = Math.min(y0, wy); z0 = Math.min(z0, wz); x1 = Math.max(x1, wx); y1 = Math.max(y1, wy); z1 = Math.max(z1, wz);
    }
    for (let i = 0; i < g.indices.length; i += 3) mb.tri(base + g.indices[i], base + g.indices[i + 1], base + g.indices[i + 2]);
    if (!glass) this.contact(x0, y0, z0, x1, y1, z1);
  }
  /** A flat polygon at height y (x/z ring, either winding), ear-clipped, facing up: roof membranes over a footprint. */
  polyFloor(ring: ArrayLike<number>, y: number, mat: Mat) {
    const raw: [number, number][] = []; for (let i = 0; i < ring.length; i += 2) raw.push([ring[i], ring[i + 1]]);
    // drop duplicate and collinear points (they stalled the ear clipper and left holes)
    const pts = raw.filter((p, i) => { const a = raw[(i + raw.length - 1) % raw.length], b = raw[(i + 1) % raw.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-6 && Math.hypot(p[0] - a[0], p[1] - a[1]) > 1e-4; });
    if (pts.length < 3) return;
    let area = 0; for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
    const ord = pts.map((_, i) => i); if (area < 0) ord.reverse();
    const base = this.m.vcount; for (const [px, pz] of pts) this.m.v(px, y + this.oy, pz, 0, 1, 0, px, pz, mat);
    const cr = (a: number, b: number, c2: number) => (pts[b][0] - pts[a][0]) * (pts[c2][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c2][0] - pts[a][0]);
    const inside = (p: number, a: number, b: number, c2: number) => cr(a, b, p) >= 0 && cr(b, c2, p) >= 0 && cr(c2, a, p) >= 0;
    let guard = 0;
    while (ord.length > 3 && guard++ < 5000) {
      let cut = false;
      for (let i = 0; i < ord.length; i++) {
        const a = ord[(i + ord.length - 1) % ord.length], b = ord[i], c2 = ord[(i + 1) % ord.length];
        if (cr(a, b, c2) <= 1e-9) continue;
        if (ord.some((p) => p !== a && p !== b && p !== c2 && inside(p, a, b, c2))) continue;
        this.m.tri(base + a, base + c2, base + b); ord.splice(i, 1); cut = true; break;   // CCW in x/z faces -y: swap for +y
      }
      if (!cut) { for (let i = 1; i < ord.length - 1; i++) this.m.tri(base + ord[0], base + ord[i + 1], base + ord[i]); ord.length = 0; break; }   // fallback: a fan
    }
    if (ord.length === 3) this.m.tri(base + ord[0], base + ord[2], base + ord[1]);
    this.glassContacts.push([Math.min(...pts.map((p) => p[0])), y + this.oy - 0.02, Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), y + this.oy, Math.max(...pts.map((p) => p[1]))]);
  }
  asArch<T>(fn: () => T): T { this.arch++; try { return fn(); } finally { this.arch--; } }
  private countProp() { if (!this.arch) this.props[this.cur] = (this.props[this.cur] ?? 0) + 1; }
  readonly stealth: StealthOut = { posts: [], patrols: [], zones: [] };
  /** haze density for BuiltInterior.haze (bars, boiler rooms, lofts with lint) */
  haze = 0;
  /** a television that is on: its screen's middle and where it faces (local x, y, z, nx, nz) */
  tv: [number, number, number, number, number] | null = null;
  /** record lightmap charts on every tier (BuildRequest.charts) */
  charts = false;
  readonly models: ModelOut[] = [];
  /**
   * Working elevator (engine src/engine/Elevators.ts, request 5): a mover with its cab mesh (local to the shaft centre,
   * doors toward local -z rotated by yaw). Callers place an elevatorDoors prop at every stop and keep d/2 + 0.7 m in
   * front of the shaft walkable (the arrival point).
   */
  elevator(id: string, x: number, z: number, stops: number[], o: { w?: number; d?: number; yaw?: number; labels?: string[]; panel?: Mat; deadWhen?: { all: string[]; none?: string[] }; deadStop?: number; deadY?: number } = {}) {
    const w = o.w ?? 1.5, d = o.d ?? 1.4, mb = new MeshB(), wall = o.panel ?? ({ c: [0.45, 0.32, 0.2], pat: 11, p: 0, wear: 0.3 } as Mat);
    const h = 2.3;
    mb.quad([-w / 2, 0, -d / 2], [w, 0, 0], [0, 0, d], [0, 1, 0], { c: [0.35, 0.3, 0.25], pat: 22, p: 0, wear: 0.4 } as Mat, 99);
    mb.quad([-w / 2, h, d / 2], [w, 0, 0], [0, 0, -d], [0, -1, 0], { c: [0.8, 0.75, 0.6], pat: 0, p: 0, wear: 0.2 } as Mat, 99);
    mb.quad([-w / 2, 0, d / 2], [w, 0, 0], [0, h, 0], [0, 0, -1], wall, 99);
    mb.quad([-w / 2, 0, -d / 2], [0, 0, d], [0, h, 0], [1, 0, 0], wall, 99);
    mb.quad([w / 2, 0, d / 2], [0, 0, -d], [0, h, 0], [-1, 0, 0], wall, 99);
    mb.quad([w / 2 - 0.02, 1.0, -d / 2 + 0.15], [0, 0, 0.25], [0, 0.45, 0], [-1, 0, 0], { c: [0.7, 0.58, 0.32], pat: 13, p: 1, wear: 0.2 } as Mat, 99); // brass button panel
    const mesh = mb.finish();
    this.movers.push({ id: `${this.id}:${id}`, x, z, stops: stops.map((s) => s + this.oy), w, d, yaw: o.yaw ?? 0, labels: o.labels, deadWhen: o.deadWhen, deadStop: o.deadStop, ...(o.deadY !== undefined ? { deadY: o.deadY + this.oy } : {}), mesh });
  }
  /** Place a free prop model (CC0 GLB). Callers keep emitting the box version as the fallback/collision unless `replace`. */
  model(key: string, x: number, y: number, z: number, yaw: number, s?: number) {
    this.countProp(); this.models.push({ key, x, y: y + this.oy, z, yaw, s, cell: this.cur });
    // the model's footprint joins the bake's contact shadows and lamp occlusion (oversight mad_v2: model desks cast nothing)
    const bb = (propManifest as Record<string, { bounds?: number[] }>)[key]?.bounds; if (!bb) return;
    const sc = s ?? 1, c = Math.cos(yaw), sn = Math.sin(yaw), xs: number[] = [], zs: number[] = [];
    for (const lx of [bb[0], bb[3]]) for (const lz of [bb[2], bb[5]]) { xs.push(x + (lx * c + lz * sn) * sc); zs.push(z + (-lx * sn + lz * c) * sc); }
    const box: [number, number, number, number, number, number] = [Math.min(...xs), y + this.oy + bb[1] * sc, Math.min(...zs), Math.max(...xs), y + this.oy + bb[4] * sc, Math.max(...zs)];
    if (box[4] - box[1] > 0.04 && Math.max(box[3] - box[0], box[5] - box[2]) > 0.08) this.modelBoxes.push(box);
  }
  /** model footprints for the bake only (contact shadows, lamp occlusion): not validated as props */
  readonly modelBoxes: [number, number, number, number, number, number][] = [];
  /** occluder boxes for baking shadows/AO (local AABBs) */
  readonly occluders: [number, number, number, number, number, number][] = [];
  /** v4: chair rails, stepped cornices, outlets, vents and riser pipes on every room() wall (heroes) */
  rich = false;
  private riserDone = false;
  /** a room kept too well to show its steam pipe */
  noRiser = false;
  /** prop AABBs for baked contact shadows (art pass v3): every non-architectural, non-glass solid that is not a flat floor decal */
  readonly contacts: [number, number, number, number, number, number][] = [];
  /** validator-only supports: glass boxes (shelves, case tops) and dropped ceilings (k.ceiling): not contact shadows */
  readonly glassContacts: [number, number, number, number, number, number][] = [];
  /** typed scale records for the validator (validate.ts SCALE): lamp_shade, bed, nightstand, towel, door, chair, sofa ... */
  readonly records: { type: string; box: [number, number, number, number, number, number]; cell: number }[] = [];
  /** stair handrails for the validator: the rail's underside line from the bottom to the top of the flight */
  readonly rails: { a: V3; b: V3; cell: number }[] = [];
  /** furniture AABBs the window sun patches test for shadow (kit/sun.ts), min xyz then max xyz */
  sunBoxes: number[] = [];
  record(type: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) { this.records.push({ type, box: [Math.min(x0, x1), Math.min(y0, y1) + this.oy, Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1) + this.oy, Math.max(z0, z1)], cell: this.cur }); }
  private contact(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, glass?: boolean) {
    if (this.arch || Math.max(x1 - x0, y1 - y0, z1 - z0) < 0.012 || [x1 - x0, y1 - y0, z1 - z0].filter((d) => d < 0.006).length >= 2) return;   // cords and poles count; hairline wires (mesh guards) do not
    if (glass) { this.glassContacts.push([x0, y0, z0, x1, y1, z1]); return; }   // thin wide boards stay (shelves, tabletops): the bake skips them, the validator needs them
    this.contacts.push([x0, y0, z0, x1, y1, z1]);
  }
  cur = 0;
  /** floor offset added to every primitive's y while inside at(): lets frame-based props (built from y = 0) sit on upper floors */
  oy = 0;
  at<T>(y: number, fn: () => T): T { const prev = this.oy; this.oy = prev + y; try { return fn(); } finally { this.oy = prev; } }
  /** condition grade 0..4 for everything emitted after setCondition */
  grade = 2;
  setCondition(g: number) { this.grade = Math.max(0, Math.min(4, Math.round(g))); for (const c of this.cells) c.opaque.grade = c.glass.grade = this.grade; }
  /** tessellation edge (m) for large surfaces */
  tess: number;
  /** mobile Low: props simplify (fewer cylinder segments, goods as blocks) */
  readonly low: boolean;
  /** Ultra (photoreal slice): small boxes get chamfered edges (bevelBox) */
  readonly ultra: boolean;
  constructor(seed: number, public readonly id: string, quality: 'low' | 'medium' | 'high' | 'ultra') {
    this.rng = new Rng(seed);
    this.wr = new Rng((seed ^ 0x5bd1e995) >>> 0);
    this.tess = quality === 'low' ? 1.1 : quality === 'medium' ? 0.8 : 0.6;
    this.low = quality === 'low'; this.ultra = quality === 'ultra';
  }

  // ------------------------------------------------------------ cells
  cell(name: string, box: CellOut['box'], level = 0, outdoor = false): number {
    const id = this.cells.length;
    const opaque = new MeshB(), glass = new MeshB(); opaque.grade = glass.grade = this.grade; if (this.ultra || this.charts) opaque.charts = [];
    this.cells.push({ id, name, level, box, opaque, glass, outdoor });
    this.cur = id; return id;
  }
  use(c: number) { this.cur = c; return this; }
  /** tag a cell as belonging to a child unit (content/interiors.json `parent`), so inside() can report the child's id */
  unitOf(c: number, id: string) { if (this.cells[c]) this.cells[c].unit = id; return this; }
  /** An irregular decal on an x-facing wall plane (x, facing nx): a jagged blob of n points around (zc, yc), radii rw x rh,
   *  wobbled by `jag` (0..1) from the dressing stream; `shape` reuses a previous blob's radii (a lip behind a patch). */
  wallBlob(x: number, nx: number, zc: number, yc: number, rw: number, rh: number, mat: Mat, jag = 0.45, n = 14, shape?: number[], axis: 'x' | 'z' = 'x'): number[] {
    // axis 'z': the wall is the plane z = x facing nx along z, and zc runs along world x
    const mb = this.m, rs = shape ?? Array.from({ length: n }, () => 1 - this.wr.next() * jag), N = rs.length, v0 = mb.vcount;
    const V = (a: number, y: number) => (axis === 'x' ? mb.v(x, y + this.oy, a, nx, 0, 0, a, y, mat) : mb.v(a, y + this.oy, x, 0, 0, nx, a, y, mat));
    V(zc, yc);
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; V(zc + Math.cos(a) * rw * rs[i], yc + Math.sin(a) * rh * rs[i]); }
    // (c, a, b) faces -x on an x wall; on a z wall the same order faces +z
    const flip = axis === 'x' ? nx > 0 : nx < 0;
    for (let i = 0; i < N; i++) { const a = v0 + 1 + i, b = v0 + 1 + ((i + 1) % N); if (flip) mb.tri(v0, b, a); else mb.tri(v0, a, b); }
    return rs;
  }
  /** Bake: scale this cell's bounce fill and warm floor (below 1 = darker between practicals). */
  /** lamps of cell c at full daylight = v x their night level (see CellOut.lampDay) */
  lampDayOf(c: number, v: number, day?: { tint?: [number, number, number]; amb?: number }) { const q = this.cells[c]; if (q) { q.lampDay = v; if (day?.tint) q.winTint = day.tint; if (day?.amb !== undefined) q.dayAmb = day.amb; } return this; }
  /** lamps left on when the shop is shut at night (CellOut.lampShut) */
  lampShutOf(c: number, v: number) { if (this.cells[c]) this.cells[c].lampShut = v; return this; }
  fillOf(c: number, v: number, win?: number) { if (this.cells[c]) { this.cells[c].fill = v; if (win !== undefined) this.cells[c].win = win; } return this; }
  private noCollide = false;
  /**
   * Story-state decor: geometry built in fn goes into a variant cell of the current cell, shown by the runtime only while
   * `when` holds (content/foreshadow.json before/after props). Decor only: colliders inside fn are dropped.
   */
  variant(id: string, when: VariantWhen, fn: () => void) {
    const parent = this.cur, pc = this.cells[parent];
    const same = when.lod ? this.cells.findIndex((c) => c.variant?.of === parent && c.variant.when.lod === when.lod) : -1;   // one mesh per distance level, however many props use it
    if (same >= 0) { this.cur = same; const nc = this.noCollide; this.noCollide = true; try { fn(); } finally { this.cur = parent; this.noCollide = nc; } return; }
    const vid = this.cells.length, opaque = new MeshB(), glass = new MeshB(); opaque.grade = glass.grade = this.grade; if (this.ultra || this.charts) opaque.charts = [];
    this.cells.push({ id: vid, name: `variant:${id}`, level: pc.level, box: pc.box, opaque, glass, variant: { id, of: parent, when } });
    this.cur = vid; this.noCollide = true;
    try { fn(); } finally { this.cur = parent; this.noCollide = false; }
  }
  private get m() { return this.cells[this.cur].opaque; }
  private get g() { return this.cells[this.cur].glass; }
  portal(a: number, b: number, pts: V3[]) { this.portals.push({ a, b, pts }); }
  /** Portal for a vertical rectangular opening in a wall from (ax,az) to (bx,bz) between y0..y1. */
  portalRect(a: number, b: number, ax: number, az: number, bx: number, bz: number, y0: number, y1: number) {
    this.portal(a, b, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]]);
  }
  /** Horizontal portal (stair well opening) at height y. */
  portalFloor(a: number, b: number, x0: number, z0: number, x1: number, z1: number, y: number) {
    this.portal(a, b, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  }

  // ------------------------------------------------------------ primitives
  quad(p: V3, a: V3, b: V3, n: V3, mat: Mat, opts?: { glass?: boolean; tess?: number; uv0?: [number, number]; shade?: number }) {
    if (this.oy) p = [p[0], p[1] + this.oy, p[2]];
    (opts?.glass ? this.g : this.m).quad(p, a, b, n, mat, opts?.tess ?? this.tess, opts?.uv0, opts?.shade);
  }
  /** a gridded surface: at(i, j) -> position; smooth normals turned toward `toward`; uv = distance along each direction from
   *  the middle row and column, so tiles keep their size as the surface curves */
  surface(nu: number, nv: number, at: (i: number, j: number) => V3, toward: V3, mat: Mat, shade?: (i: number, j: number) => number) {
    this.countProp(); if (this.oy) toward = [toward[0], toward[1] + this.oy, toward[2]];
    const p: V3[][] = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => { const q = at(i, j); return this.oy ? [q[0], q[1] + this.oy, q[2]] as V3 : q; }));
    const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mu = nu >> 1, mv = nv >> 1;
    const U = p.map((r) => r.map(() => 0)), W = p.map((r) => r.map(() => 0));
    for (let j = 0; j <= nv; j++) { for (let i = mu + 1; i <= nu; i++) U[i][j] = U[i - 1][j] + d(p[i][j], p[i - 1][j]); for (let i = mu - 1; i >= 0; i--) U[i][j] = U[i + 1][j] - d(p[i][j], p[i + 1][j]); }
    for (let i = 0; i <= nu; i++) { for (let j = mv + 1; j <= nv; j++) W[i][j] = W[i][j - 1] + d(p[i][j], p[i][j - 1]); for (let j = mv - 1; j >= 0; j--) W[i][j] = W[i][j + 1] - d(p[i][j], p[i][j + 1]); }
    const base = this.m.vcount, nrm = (i: number, j: number): V3 => {
      const a = p[Math.min(nu, i + 1)][j], b = p[Math.max(0, i - 1)][j], c = p[i][Math.min(nv, j + 1)], e = p[i][Math.max(0, j - 1)];
      let n: V3 = [(a[1] - b[1]) * (c[2] - e[2]) - (a[2] - b[2]) * (c[1] - e[1]), (a[2] - b[2]) * (c[0] - e[0]) - (a[0] - b[0]) * (c[2] - e[2]), (a[0] - b[0]) * (c[1] - e[1]) - (a[1] - b[1]) * (c[0] - e[0])];
      const q = p[i][j], to: V3 = [toward[0] - q[0], toward[1] - q[1], toward[2] - q[2]], l = Math.hypot(...n);
      if (l < 1e-9) { n = to; } else if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0) n = [-n[0], -n[1], -n[2]];
      const m = Math.hypot(...n) || 1; return [n[0] / m, n[1] / m, n[2] / m];
    };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = p[i][j], n = nrm(i, j); this.m.v(q[0], q[1], q[2], n[0], n[1], n[2], U[i][j], W[i][j], mat, shade ? shade(i, j) : 1); }
    const vid = (i: number, j: number) => base + i * (nv + 1) + j;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = p[i][j], b = p[i + 1][j], c = p[i][j + 1], n = nrm(i, j), f: V3 = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] >= 0) { this.m.tri(vid(i, j), vid(i + 1, j), vid(i, j + 1)); this.m.tri(vid(i + 1, j), vid(i + 1, j + 1), vid(i, j + 1)); }
      else { this.m.tri(vid(i, j), vid(i, j + 1), vid(i + 1, j)); this.m.tri(vid(i + 1, j), vid(i, j + 1), vid(i + 1, j + 1)); }
    }
  }
  floor(x0: number, z0: number, x1: number, z1: number, y: number, mat: Mat) {
    this.glassContacts.push([Math.min(x0, x1), y - 0.02, Math.min(z0, z1), Math.max(x0, x1), y, Math.max(z0, z1)]);   // a slab props stand on (validator)
    // gameplay P0 (10 Dec, Teddy fell 36 m through the 9th floor): every drawn floor is also a physics slab, 0.2 m thick under
    // its face (y is absolute here, as for the quad: floor() ignores k.at offsets). At grade it doubles the world's ground
    this.addCol({ c: [(x0 + x1) / 2, y - 0.1, (z0 + z1) / 2], h: [Math.abs(x1 - x0) / 2, 0.1, Math.abs(z1 - z0) / 2], yaw: 0 });
    this.m.quad([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], mat, this.low ? this.tess : this.tess * 0.42, [x0, z0]);
  }
  ceiling(x0: number, z0: number, x1: number, z1: number, y: number, mat: Mat) {
    this.glassContacts.push([Math.min(x0, x1), y, Math.min(z0, z1), Math.max(x0, x1), y + 0.02, Math.max(z0, z1)]);   // fixtures hang from it (validator)
    this.m.quad([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], mat, this.tess, [x0, z0]);
  }

  /** Axis-aligned box. Large faces are tessellated so baked light reads across them. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: Mat, o: BoxOpts = {}) {
    this.countProp();
    y0 += this.oy; y1 += this.oy;
    if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0];
    const mb = o.glass ? this.g : this.m, f = o.faces ?? F.ALL, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    if (o.glass && Math.min(dx, dy, dz) < 0.05) {
      // one pane on the box's mid-plane across its thinnest axis: the glass material is double-sided and transparent,
      // so a thin box's six faces (or front/back faces a centimetre apart) mixed into a stable speckle (engine report)
      const sh = o.shade ?? 1;
      if (dz <= dx && dz <= dy) mb.quad([x0, y0, (z0 + z1) / 2], [dx, 0, 0], [0, dy, 0], [0, 0, 1], mat, 99, [x0, y0], sh);
      else if (dx <= dy) mb.quad([(x0 + x1) / 2, y0, z0], [0, 0, dz], [0, dy, 0], [1, 0, 0], mat, 99, [z0, y0], sh);
      else mb.quad([x0, (y0 + y1) / 2, z0], [dx, 0, 0], [0, 0, dz], [0, 1, 0], mat, 99, [x0, z0], sh);
      if (o.collide) this.addCol({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [dx / 2, dy / 2, dz / 2], yaw: 0, cover: o.collide === 'cover', breakable: o.breakable });
      this.contact(x0, y0, z0, x1, y1, z1, true);   // a support for the validator (glass shelves, case tops)
      return;
    }
    const big = Math.max(dx, dy, dz) > this.tess * 1.5;
    const t = big ? this.tess : 99, sh = o.shade ?? 1;
    // Ultra: no razor edges (oversight 10 Dec). Every opaque box under 12 m is chamfered: 12 mm on furniture-sized boxes,
    // down to 3 mm on trim, never more than 12% of the thinnest side; big ones keep their bake tessellation
    if (this.ultra && !o.glass && Math.min(dx, dy, dz) >= 0.025 && Math.max(dx, dy, dz) < 12) this.bevelBox(mb, [x0, y0, z0], [x1, y1, z1], Math.max(0.003, Math.min(0.012, Math.min(dx, dy, dz) * 0.12)), f, mat, sh, t);
    else {
    if (f & F.NX) mb.quad([x0, y0, z1], [0, 0, -dz], [0, dy, 0], [-1, 0, 0], mat, t, [z0, y0], sh);
    if (f & F.PX) mb.quad([x1, y0, z0], [0, 0, dz], [0, dy, 0], [1, 0, 0], mat, t, [z0, y0], sh);
    if (f & F.NY) mb.quad([x0, y0, z0], [dx, 0, 0], [0, 0, dz], [0, -1, 0], mat, t, [x0, z0], sh);
    if (f & F.PY) mb.quad([x0, y1, z0], [dx, 0, 0], [0, 0, dz], [0, 1, 0], mat, t, [x0, z0], sh);
    if (f & F.NZ) mb.quad([x0, y0, z0], [dx, 0, 0], [0, dy, 0], [0, 0, -1], mat, t, [x0, y0], sh);
    if (f & F.PZ) mb.quad([x1, y0, z1], [-dx, 0, 0], [0, dy, 0], [0, 0, 1], mat, t, [x0, y0], sh);
    }
    if (o.collide) this.addCol({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [dx / 2, dy / 2, dz / 2], yaw: 0, cover: o.collide === 'cover', breakable: o.breakable });
    if (o.occlude ?? (Math.min(dx, dz) > 0.25 && dy > 0.3 && !o.glass)) this.occluders.push([x0, y0, z0, x1, y1, z1]);
    this.contact(x0, y0, z0, x1, y1, z1, o.glass);
  }
  /** Sweep a 2D profile along a straight run (trim mouldings: base, crown, chair rail, counter bullnose). The profile is a
   *  polyline of [out, y] points: `out` metres from the run along (nx, nz), `y` absolute height; each segment becomes one
   *  quad facing away from the run's wall. Real-scale trim for Ultra (oversight 10 Dec: no box-stack trims). */
  sweep(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, prof: [number, number][], mat: Mat, raw = false) {
    const dx = bx - ax, dz = bz - az; if (Math.hypot(dx, dz) < 0.02) return;
    for (let i = 0; i + 1 < prof.length; i++) {
      const [o0, y0] = prof[i], [o1, y1] = prof[i + 1], so = o1 - o0, sy = y1 - y0, sl = Math.hypot(so, sy); if (sl < 1e-4) continue;
      // the segment's normal in the (out, up) plane, turned to face away from the wall (positive out) or up
      let qo = sy / sl, qy = -so / sl; if (qo < 0 || (Math.abs(qo) < 1e-6 && qy < 0)) { qo = -qo; qy = -qy; }
      if (raw) this.m.quad([ax + nx * o0, y0, az + nz * o0], [dx, 0, dz], [nx * so, sy, nz * so], [nx * qo, qy, nz * qo], mat, this.tess);   // absolute y (trimEdge)
      else this.quad([ax + nx * o0, y0, az + nz * o0], [dx, 0, dz], [nx * so, sy, nz * so], [nx * qo, qy, nz * qo], mat);
    }
  }
  /** A chamfered box (Ultra): each present face inset by b toward every present neighbour, a 45-degree strip on every edge
   *  between two present faces, a triangle at every corner of three. Face UV orientation matches box(). */
  private bevelBox(mb: MeshB, lo: V3, hi: V3, b: number, f: number, mat: Mat, sh: number, t = 99) {
    const has = (ax: number, sg: number) => (f & (1 << (ax * 2 + (sg > 0 ? 1 : 0)))) !== 0;
    const UV: [number, number][] = [[2, 1], [0, 2], [0, 1]];   // per face axis: the axes box() runs its quad's a and b along
    const pt = (c: number[]): V3 => [c[0], c[1], c[2]];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (!has(ax, sg)) continue;
      const [ua, va] = UV[ax];
      const u0 = lo[ua] + (has(ua, -1) ? b : 0), u1 = hi[ua] - (has(ua, 1) ? b : 0), v0 = lo[va] + (has(va, -1) ? b : 0), v1 = hi[va] - (has(va, 1) ? b : 0);
      const p = [0, 0, 0]; p[ax] = sg > 0 ? hi[ax] : lo[ax]; p[ua] = u0; p[va] = v0;
      const A = [0, 0, 0]; A[ua] = u1 - u0; const B = [0, 0, 0]; B[va] = v1 - v0; const n = [0, 0, 0]; n[ax] = sg;
      mb.quad(pt(p), pt(A), pt(B), pt(n), mat, t, [u0, v0], sh);
    }
    for (let e = 0; e < 3; e++) {
      const pa = (e + 1) % 3, qa = (e + 2) % 3;
      for (const sp of [-1, 1]) for (const sq of [-1, 1]) {
        if (!has(pa, sp) || !has(qa, sq)) continue;
        const e0 = lo[e] + (has(e, -1) ? b : 0), e1 = hi[e] - (has(e, 1) ? b : 0);
        const pc = sp > 0 ? hi[pa] : lo[pa], qc = sq > 0 ? hi[qa] : lo[qa];
        const P0 = [0, 0, 0]; P0[e] = e0; P0[pa] = pc; P0[qa] = qc - sq * b;   // on the pa face's edge
        const A = [0, 0, 0]; A[e] = e1 - e0;
        const B = [0, 0, 0]; B[pa] = -sp * b; B[qa] = sq * b;                  // across to the qa face's edge
        const n = [0, 0, 0]; n[pa] = sp * Math.SQRT1_2; n[qa] = sq * Math.SQRT1_2;
        mb.quad(pt(P0), pt(A), pt(B), pt(n), mat, t, [e0, 0], sh);
      }
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      if (!has(0, sx) || !has(1, sy) || !has(2, sz)) continue;
      const cx = sx > 0 ? hi[0] : lo[0], cy = sy > 0 ? hi[1] : lo[1], cz = sz > 0 ? hi[2] : lo[2], k3 = 1 / Math.sqrt(3);
      const a: V3 = [cx, cy - sy * b, cz - sz * b], bb: V3 = [cx - sx * b, cy, cz - sz * b], cc: V3 = [cx - sx * b, cy - sy * b, cz];
      const n: V3 = [sx * k3, sy * k3, sz * k3];
      const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2], vx = cc[0] - a[0], vy = cc[1] - a[1], vz = cc[2] - a[2];
      const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
      const i0 = mb.vcount; for (const q of [a, bb, cc]) mb.v(q[0], q[1], q[2], n[0], n[1], n[2], 0, 0, mat, sh);
      if (flip) mb.tri(i0, i0 + 2, i0 + 1); else mb.tri(i0, i0 + 1, i0 + 2);
    }
  }
  /** Box rotated by yaw about its centre (props). Not tessellated. */
  obox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw: number, mat: Mat, o: BoxOpts = {}) {
    this.countProp();
    cy += this.oy;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const R = (x: number, z: number): [number, number] => [cx + x * c + z * s, cz - x * s + z * c];
    const mb = o.glass ? this.g : this.m, sh = o.shade ?? 1;
    let f = o.faces ?? F.ALL;
    // thin glass: keep one face of the thinnest pair (the glass material is double-sided; twin faces speckle)
    if (o.glass && Math.min(hx, hy, hz) < 0.025) f = hz <= hx && hz <= hy ? F.NZ : hx <= hy ? F.NX : F.NY;
    const ax: V3 = [c * 2 * hx, 0, -s * 2 * hx], az: V3 = [s * 2 * hz, 0, c * 2 * hz], ay: V3 = [0, 2 * hy, 0];
    const p000 = R(-hx, -hz), p100 = R(hx, -hz), p001 = R(-hx, hz);
    const y0 = cy - hy, y1 = cy + hy;
    const nX: V3 = [c, 0, -s], nZ: V3 = [s, 0, c];
    if (f & F.NX) mb.quad([p000[0], y0, p000[1]], az, ay, [-nX[0], 0, -nX[2]], mat, 99, [0, 0], sh);
    if (f & F.PX) mb.quad([p100[0], y0, p100[1]], az, ay, nX, mat, 99, [0, 0], sh);
    if (f & F.NY) mb.quad([p000[0], y0, p000[1]], ax, az, [0, -1, 0], mat, 99, [0, 0], sh);
    if (f & F.PY) mb.quad([p000[0], y1, p000[1]], ax, az, [0, 1, 0], mat, 99, [0, 0], sh);
    if (f & F.NZ) mb.quad([p000[0], y0, p000[1]], ax, ay, [-nZ[0], 0, -nZ[2]], mat, 99, [0, 0], sh);
    if (f & F.PZ) mb.quad([p001[0], y0, p001[1]], ax, ay, nZ, mat, 99, [0, 0], sh);
    if (o.collide) this.addCol({ c: [cx, cy, cz], h: [hx, hy, hz], yaw, cover: o.collide === 'cover', breakable: o.breakable });
    if (o.occlude) { const r = Math.abs(hx * c) + Math.abs(hz * s), q = Math.abs(hx * s) + Math.abs(hz * c); this.occluders.push([cx - r, y0, cz - q, cx + r, y1, cz + q]); }
    { const r = Math.abs(hx * c) + Math.abs(hz * s), q = Math.abs(hx * s) + Math.abs(hz * c); this.contact(cx - r, y0, cz - q, cx + r, y1, cz + q, o.glass); }
  }
  /**
   * Bevelled box rotated by yaw about its centre: six inset faces, twelve 45-degree edge chamfers and eight corner
   * triangles, so edges catch light like a real manufactured piece instead of a knife-edge primitive.
   * r = chamfer size (clamped to a third of the smallest half-extent).
   */
  bbox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw: number, mat: Mat, r = 0.012, o: BoxOpts = {}) {
    if (this.low && Math.min(r, hx / 3, hy / 3, hz / 3) < 0.008) return this.obox(cx, cy, cz, hx, hy, hz, yaw, mat, o);   // Low: a sub-centimetre bevel is invisible; 12 tris instead of the bevelled box
    this.countProp();
    cy += this.oy;
    r = Math.min(r, hx / 3, hy / 3, hz / 3);
    const c = Math.cos(yaw), s = Math.sin(yaw), mb = o.glass ? this.g : this.m, sh = o.shade ?? 1;
    const W = (x: number, y: number, z: number): V3 => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const N = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z); return [(x * c + z * s) / l, y / l, (-x * s + z * c) / l]; };
    const tri = (a: [number, number, number], b: [number, number, number], d: [number, number, number], n: V3) => {
      const v0 = mb.vcount;
      for (const p of [a, b, d]) { const w = W(p[0], p[1], p[2]); mb.v(w[0], w[1], w[2], n[0], n[1], n[2], p[0] + p[2], p[1], mat, sh); }
      // wind to face n
      const pa = W(...a), pb = W(...b), pd = W(...d);
      const ux = pb[0] - pa[0], uy = pb[1] - pa[1], uz = pb[2] - pa[2], vx = pd[0] - pa[0], vy = pd[1] - pa[1], vz = pd[2] - pa[2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      if (fx * n[0] + fy * n[1] + fz * n[2] >= 0) mb.tri(v0, v0 + 1, v0 + 2); else mb.tri(v0, v0 + 2, v0 + 1);
    };
    const quad = (a: [number, number, number], b: [number, number, number], d: [number, number, number], e: [number, number, number], n: V3) => { tri(a, b, d, n); tri(a, d, e, n); };
    const X = hx, Y = hy, Z = hz, x = hx - r, y = hy - r, z = hz - r;
    const f = o.faces ?? F.ALL;
    // faces
    if (f & F.PX) quad([X, -y, -z], [X, y, -z], [X, y, z], [X, -y, z], N(1, 0, 0));
    if (f & F.NX) quad([-X, -y, -z], [-X, -y, z], [-X, y, z], [-X, y, -z], N(-1, 0, 0));
    if (f & F.PY) quad([-x, Y, -z], [-x, Y, z], [x, Y, z], [x, Y, -z], N(0, 1, 0));
    if (f & F.NY) quad([-x, -Y, -z], [x, -Y, -z], [x, -Y, z], [-x, -Y, z], N(0, -1, 0));
    if (f & F.PZ) quad([-x, -y, Z], [x, -y, Z], [x, y, Z], [-x, y, Z], N(0, 0, 1));
    if (f & F.NZ) quad([-x, -y, -Z], [-x, y, -Z], [x, y, -Z], [x, -y, -Z], N(0, 0, -1));
    // edge chamfers (x-parallel, y-parallel, z-parallel)
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) quad([-x, sy * Y, sz * z], [x, sy * Y, sz * z], [x, sy * y, sz * Z], [-x, sy * y, sz * Z], N(0, sy, sz));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) quad([sx * X, -y, sz * z], [sx * X, y, sz * z], [sx * x, y, sz * Z], [sx * x, -y, sz * Z], N(sx, 0, sz));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) quad([sx * X, sy * y, -z], [sx * X, sy * y, z], [sx * x, sy * Y, z], [sx * x, sy * Y, -z], N(sx, sy, 0));
    // corners
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri([sx * X, sy * y, sz * z], [sx * x, sy * Y, sz * z], [sx * x, sy * y, sz * Z], N(sx, sy, sz));
    if (o.collide) this.addCol({ c: [cx, cy, cz], h: [hx, hy, hz], yaw, cover: o.collide === 'cover', breakable: o.breakable });
    if (o.occlude) { const rr = Math.abs(hx * c) + Math.abs(hz * s), q = Math.abs(hx * s) + Math.abs(hz * c); this.occluders.push([cx - rr, cy - hy, cz - q, cx + rr, cy + hy, cz + q]); }
    { const rr = Math.abs(hx * c) + Math.abs(hz * s), q = Math.abs(hx * s) + Math.abs(hz * c); this.contact(cx - rr, cy - hy, cz - q, cx + rr, cy + hy, cz + q, o.glass); }
  }
  /** A paper label hugging a round of `seg` sides (radius r, axis at x,z): sides i0 to i0 + n, uv 0..1 across and up. */
  wrapLabel(x: number, y0: number, y1: number, z: number, r: number, seg: number, i0: number, n: number, mat: Mat) {
    const mb = this.m, v0 = mb.vcount; y0 += this.oy; y1 += this.oy;
    for (let i = 0; i <= n; i++) { const a = ((i0 + i) / seg) * Math.PI * 2, c = Math.cos(a), s = -Math.sin(a); for (const [y, v] of [[y0, 0], [y1, 1]]) mb.v(x + c * r, y, z + s * r, c, 0, s, i / n, v, mat); }
    for (let i = 0; i < n; i++) { const a = v0 + i * 2; mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); }
  }
  /**
   * Smooth loft through closed rings of equal length (each ring a loop of points, rings stacked in order). Normals are
   * averaged per vertex from the neighbouring faces, so turned and moulded shapes (tub, bowl, globe) shade smoothly.
   * capEnd closes the last ring with a fan (flat). Winding: rings counter-clockwise seen from +y give outward faces.
   */
  loft(rings: V3[][], mat: Mat, o: { capEnd?: boolean; capStart?: boolean; flip?: boolean; glass?: boolean; /** uv in metres round and along, so leather and weave keep their size */ metres?: boolean } = {}) {
    this.countProp();
    if (this.oy) rings = rings.map((rg) => rg.map((p) => [p[0], p[1] + this.oy, p[2]] as V3));
    { const f = rings.flat(); this.contact(Math.min(...f.map((p) => p[0])), Math.min(...f.map((p) => p[1])), Math.min(...f.map((p) => p[2])), Math.max(...f.map((p) => p[0])), Math.max(...f.map((p) => p[1])), Math.max(...f.map((p) => p[2]))); }
    const mb = o.glass ? this.g : this.m, R = rings.length, S = rings[0].length;
    const nrm: V3[][] = rings.map((ring) => ring.map(() => [0, 0, 0] as V3));
    const add = (i: number, j: number, n: V3) => { const q = nrm[i][j]; q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) {
      const a = rings[i][j], b = rings[i][(j + 1) % S], c2 = rings[i + 1][j];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
      let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (o.flip) n = [-n[0], -n[1], -n[2]];
      add(i, j, n); add(i, (j + 1) % S, n); add(i + 1, j, n); add(i + 1, (j + 1) % S, n);
    }
    const v0 = mb.vcount, D = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), us = [0], ws = [0]; if (o.metres) { const w = rings.reduce((p, q) => (D(q[0], q[S >> 1]) > D(p[0], p[S >> 1]) ? q : p)); for (let j = 1; j <= S; j++) us[j] = us[j - 1] + D(w[j - 1], w[j % S]); for (let i = 1; i < R; i++) ws[i] = ws[i - 1] + D(rings[i - 1][0], rings[i][0]); }
    for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) {
      const p = rings[i][j % S], n = nrm[i][j % S], l = Math.hypot(n[0], n[1], n[2]) || 1;
      mb.v(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, o.metres ? us[j] : j / S, o.metres ? ws[i] : i / R, mat);
    }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) {
      const a = v0 + i * (S + 1) + j, b = a + 1, c2 = a + S + 1, d = c2 + 1;
      if (o.flip) { mb.tri(a, c2, b); mb.tri(b, c2, d); } else { mb.tri(a, b, c2); mb.tri(b, d, c2); }
    }
    const cap = (ring: V3[], up: boolean) => {
      let cx = 0, cy = 0, cz = 0; for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= S; cy /= S; cz /= S;
      const ny = up ? 1 : -1, c0 = mb.vcount; mb.v(cx, cy, cz, 0, ny, 0, 0, 0, mat);
      for (const p of ring) mb.v(p[0], p[1], p[2], 0, ny, 0, p[0], p[2], mat);
      for (let j = 0; j < S; j++) { const a = c0 + 1 + j, b = c0 + 1 + ((j + 1) % S); if (up !== !!o.flip) mb.tri(c0, b, a); else mb.tri(c0, a, b); }
    };
    if (o.capEnd) cap(rings[R - 1], true);
    if (o.capStart) cap(rings[0], false);
  }
  /** Cylinder between two points (rolled sofa arms, piping, rails, pipes), capped. */
  /** a rod bent along points: the ends inside a soft bend are left open, nobody sees them (they were half of a chair's triangles) */
  rod(pts: V3[], r: number, mat: Mat, seg = 10, closed = false) {
    const N = pts.length - 1, dir = (q: number): V3 => { const a = pts[q], b = pts[q + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };
    // how far two pieces run into each other at a point, so that no slit opens on the outside of the bend; -1: a sharp corner or an end, capped
    const over = (q: number) => { if (!closed && (q === 0 || q === N)) return -1; const u = dir((q - 1 + N) % N), v = dir(q % N), c = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; return c > 0.8 ? r * Math.sqrt(Math.max(0, (1 - c) / (1 + c))) * 1.05 : -1; };
    for (let q = 0; q < N; q++) { const d = dir(q), a = over(q), b = over(q + 1), A = Math.max(0, a), B = Math.max(0, b), p = pts[q], e = pts[q + 1]; this.tube([p[0] - d[0] * A, p[1] - d[1] * A, p[2] - d[2] * A], [e[0] + d[0] * B, e[1] + d[1] * B, e[2] + d[2] * B], r, mat, seg, a < 0, b < 0); }
  }
  tube(a: V3, b: V3, r: number, mat: Mat, seg = 10, capA = true, capB = true) {
    this.countProp();
    if (this.oy) { a = [a[0], a[1] + this.oy, a[2]]; b = [b[0], b[1] + this.oy, b[2]]; }
    if (this.low && seg > 4) seg = Math.max(5, Math.round(seg * 0.6));   // 3- and 4-sided tubes (fronds, wire) stay as asked
    this.contact(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.min(a[2], b[2]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, Math.max(a[2], b[2]) + r);
    const mb = this.m, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-4) return;
    const w = [d[0] / L, d[1] / L, d[2] / L], up = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let u = [up[1] * w[2] - up[2] * w[1], up[2] * w[0] - up[0] * w[2], up[0] * w[1] - up[1] * w[0]]; const ul = Math.hypot(u[0], u[1], u[2]); u = u.map((x) => x / ul);
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const v0 = mb.vcount;
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const n = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
      mb.v(a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r, n[0], n[1], n[2], (k / seg) * 6.28 * r, 0, mat);
      mb.v(b[0] + n[0] * r, b[1] + n[1] * r, b[2] + n[2] * r, n[0], n[1], n[2], (k / seg) * 6.28 * r, L, mat);
    }
    for (let k = 0; k < seg; k++) { const q = v0 + k * 2; mb.tri(q, q + 3, q + 1); mb.tri(q, q + 2, q + 3); }
    for (const [p, sgn] of [[a, -1], [b, 1]] as [V3, number][]) {
      if (!(sgn < 0 ? capA : capB)) continue; const c0 = mb.vcount; mb.v(p[0], p[1], p[2], w[0] * sgn, w[1] * sgn, w[2] * sgn, 0, 0, mat);
      for (let k = 0; k <= seg; k++) { const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); mb.v(p[0] + (u[0] * c + v[0] * s) * r, p[1] + (u[1] * c + v[1] * s) * r, p[2] + (u[2] * c + v[2] * s) * r, w[0] * sgn, w[1] * sgn, w[2] * sgn, c * r, s * r, mat); }
      for (let k = 0; k < seg; k++) { if (sgn > 0) mb.tri(c0, c0 + 1 + k, c0 + 2 + k); else mb.tri(c0, c0 + 2 + k, c0 + 1 + k); }
    }
  }
  /** A light shaft (projector beam, v3) from a (half-size r0) to b (half-sizes hx across, hy up), four faces in the
   *  transparent glass mesh with uv.x 0..1 along the shaft and uv.y -1..1 across each face (material Pat.Beam). */
  beam(a: V3, b: V3, r0: number, hx: number, hy: number, mat: Mat) {
    a = [a[0], a[1] + this.oy, a[2]]; b = [b[0], b[1] + this.oy, b[2]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, f = [d[0] / L, d[1] / L, d[2] / L];
    let h = [-f[2], 0, f[0]]; const hl = Math.hypot(h[0], h[2]) || 1; h = [h[0] / hl, 0, h[2] / hl];
    const v = [h[1] * f[2] - h[2] * f[1], h[2] * f[0] - h[0] * f[2], h[0] * f[1] - h[1] * f[0]];
    const g = this.g;
    const P = (o: V3, ax: number[], sx: number, ay: number[], sy: number): V3 => [o[0] + ax[0] * sx + ay[0] * sy, o[1] + ax[1] * sx + ay[1] * sy, o[2] + ax[2] * sx + ay[2] * sy];
    for (const [O, oa, ob, E, ea, eb] of [[v, r0, hy, h, r0, hx], [h, r0, hx, v, r0, hy]] as [number[], number, number, number[], number, number][]) for (const sg of [1, -1]) {
      const v0 = g.vcount, n = [O[0] * sg, O[1] * sg, O[2] * sg];
      for (const [t, o, oo, ee] of [[0, a, oa, ea], [1, b, ob, eb]] as [number, V3, number, number][]) for (const e of [-1, 1]) {
        const p = P(o, O, oo * sg, E, ee * e); g.v(p[0], p[1], p[2], n[0], n[1], n[2], t, e, mat, 1);
      }
      g.tri(v0, v0 + 2, v0 + 3); g.tri(v0, v0 + 3, v0 + 1);
    }
  }
  /** Vertical cylinder (stools, poles, columns, bottles). */
  cyl(cx: number, y0: number, cz: number, r: number, h: number, mat: Mat, seg = 10, o: BoxOpts & { top?: boolean; r1?: number } = {}) {
    this.countProp();
    y0 += this.oy;
    if (this.low) seg = Math.max(4, Math.round(seg * 0.5)); else if (this.ultra && r > 0.02) seg = Math.min(48, Math.max(seg * 2, Math.round(r * 120)));   // Ultra: round things read round (stools, urns, posts)
    const mb = o.glass ? this.g : this.m, r1 = o.r1 ?? r, v0 = mb.vcount, sh = o.shade ?? 1;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      mb.v(cx + ca * r, y0, cz + sa * r, ca, 0, sa, (k / seg) * 6.283 * r, 0, mat, sh);
      mb.v(cx + ca * r1, y0 + h, cz + sa * r1, ca, 0, sa, (k / seg) * 6.283 * r, h, mat, sh);
    }
    for (let k = 0; k < seg; k++) { const a = v0 + k * 2; mb.tri(a, a + 1, a + 3); mb.tri(a, a + 3, a + 2); }
    if (o.top !== false) {
      const c0 = mb.vcount; mb.v(cx, y0 + h, cz, 0, 1, 0, 0, 0, mat, sh);
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; mb.v(cx + Math.cos(a) * r1, y0 + h, cz + Math.sin(a) * r1, 0, 1, 0, Math.cos(a) * r1, Math.sin(a) * r1, mat, sh); }
      for (let k = 0; k < seg; k++) mb.tri(c0, c0 + 2 + k, c0 + 1 + k);
    }
    if (o.collide) this.addCol({ c: [cx, y0 + h / 2, cz], h: [Math.max(r, r1), h / 2, Math.max(r, r1)], yaw: 0, cover: o.collide === 'cover', breakable: o.breakable });
    { const R = Math.max(r, r1); this.contact(cx - R, y0, cz - R, cx + R, y0 + h, cz + R, o.glass); }
  }

  /**
   * Wall face from (ax,az) to (bx,bz), y0..y1, visible from side `side` (+1 = left of a->b, i.e.
   * normal (-dz,dx)). Openings are in wall coordinates (s along a->b from a, y). Each opening gets
   * reveals of `depth` going away from the visible side (into the wall).
   */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mat: Mat, side: 1 | -1, openings: Opening[] = [], o: { collide?: boolean; thick?: number } = {}) { this.arch++; try { return this._wall(ax, az, bx, bz, y0, y1, mat, side, openings, o); } finally { this.arch--; } }
  private _wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mat: Mat, side: 1 | -1, openings: Opening[] = [], o: { collide?: boolean; thick?: number } = {}) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * side, nz = dx * side;
    if (Math.abs(dx) < 1e-6 || Math.abs(dz) < 1e-6) this.glassContacts.push([Math.min(ax, bx) - 0.012, y0 + this.oy, Math.min(az, bz) - 0.012, Math.max(ax, bx) + 0.012, y1 + this.oy, Math.max(az, bz) + 0.012]);   // a wall plane props hang on (validator support; axis-aligned walls)
    const ops = openings.map((q) => ({ ...q, s0: Math.max(0, q.s0), s1: Math.min(L, q.s1), y0: Math.max(y0, q.y0), y1: Math.min(y1, q.y1) })).filter((q) => q.s1 - q.s0 > 0.01 && q.y1 - q.y0 > 0.01);
    const ss = [0, L, ...ops.flatMap((q) => [q.s0, q.s1])].sort((p, q) => p - q).filter((v, k, a) => k === 0 || v - a[k - 1] > 1e-3);
    const ys = [y0, y1, ...ops.flatMap((q) => [q.y0, q.y1])].sort((p, q) => p - q).filter((v, k, a) => k === 0 || v - a[k - 1] > 1e-3);
    for (let i = 0; i + 1 < ss.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const sm = (ss[i] + ss[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
      if (ops.some((q) => sm > q.s0 && sm < q.s1 && ym > q.y0 && ym < q.y1)) continue;
      this.m.quad([ax + dx * ss[i], ys[j], az + dz * ss[i]], [dx * (ss[i + 1] - ss[i]), 0, dz * (ss[i + 1] - ss[i])], [0, ys[j + 1] - ys[j], 0], [nx, 0, nz], mat, this.tess, [ss[i], ys[j] - y0]);
    }
    for (const q of ops) {
      const d = q.depth ?? 0; if (d <= 0) continue;
      const rm = q.revealMat ?? mat, bx0 = -nx * d, bz0 = -nz * d;
      const pA: V3 = [ax + dx * q.s0, 0, az + dz * q.s0], pB: V3 = [ax + dx * q.s1, 0, az + dz * q.s1];
      // jambs (normals face into the opening), head, sill
      this.m.quad([pA[0], q.y0, pA[2]], [bx0, 0, bz0], [0, q.y1 - q.y0, 0], [dx, 0, dz], rm, this.tess);
      this.m.quad([pB[0], q.y0, pB[2]], [bx0, 0, bz0], [0, q.y1 - q.y0, 0], [-dx, 0, -dz], rm, this.tess);
      this.m.quad([pA[0], q.y1, pA[2]], [dx * (q.s1 - q.s0), 0, dz * (q.s1 - q.s0)], [bx0, 0, bz0], [0, -1, 0], rm, this.tess);
      if (q.y0 > y0 + 0.01) this.m.quad([pA[0], q.y0, pA[2]], [dx * (q.s1 - q.s0), 0, dz * (q.s1 - q.s0)], [bx0, 0, bz0], [0, 1, 0], rm, this.tess);
    }
    if (o.collide !== false) {
      // collider slabs around openings (doors leave a gap); thickness behind the visible face
      const th = o.thick ?? 0.2, cx = -nx * th / 2, cz = -nz * th / 2, yaw = Math.atan2(dx, dz) - Math.PI / 2;
      const solid: [number, number, number, number][] = [];
      const cutS = [0, L, ...ops.flatMap((q) => [q.s0, q.s1])].sort((p, q) => p - q);
      for (let i = 0; i + 1 < cutS.length; i++) {
        const s0 = cutS[i], s1 = cutS[i + 1]; if (s1 - s0 < 0.02) continue; const sm = (s0 + s1) / 2;
        const over = ops.filter((q) => sm > q.s0 && sm < q.s1);
        if (!over.length) { solid.push([s0, s1, y0, y1]); continue; }
        // above/below openings
        let yl = y0; for (const q of over.sort((p, r) => p.y0 - r.y0)) { if (q.y0 - yl > 0.05) solid.push([s0, s1, yl, q.y0]); yl = Math.max(yl, q.y1); }
        if (y1 - yl > 0.05) solid.push([s0, s1, yl, y1]);
      }
      for (const [s0, s1, ya, yb] of solid) {
        const sm = (s0 + s1) / 2;
        this.addCol({ c: [ax + dx * sm + cx, (ya + yb) / 2, az + dz * sm + cz], h: [(s1 - s0) / 2, (yb - ya) / 2, th / 2], yaw });
      }
    }
  }

  /** Rectangular room shell with inward-facing walls. `ops` per side: z0 (facade side), x1, z1, x0. */
  room(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, m: { floor?: Mat | null; wall: Mat; ceiling?: Mat | null; wallZ0?: Mat; wallX1?: Mat; wallZ1?: Mat; wallX0?: Mat },
    ops: { z0?: Opening[]; x1?: Opening[]; z1?: Opening[]; x0?: Opening[] } = {}, o: { collide?: boolean; skip?: ('z0' | 'x1' | 'z1' | 'x0')[]; trim?: boolean; dado?: Mat } = {}) { this.arch++; try { return this._room(x0, z0, x1, z1, y0, y1, m, ops, o); } finally { this.arch--; } }
  private _room(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, m: { floor?: Mat | null; wall: Mat; ceiling?: Mat | null; wallZ0?: Mat; wallX1?: Mat; wallZ1?: Mat; wallX0?: Mat },
    ops: { z0?: Opening[]; x1?: Opening[]; z1?: Opening[]; x0?: Opening[] } = {}, o: { collide?: boolean; skip?: ('z0' | 'x1' | 'z1' | 'x0')[]; trim?: boolean; dado?: Mat } = {}) {
    // floors and ceilings run 6 cm under the walls so wall/floor edges never open a hairline to the sky (light-leak seams)
    const e = 0.06;
    if (m.floor) this.floor(x0 - e, z0 - e, x1 + e, z1 + e, y0, m.floor);
    if (m.ceiling) this.ceiling(x0 - e, z0 - e, x1 + e, z1 + e, y1, m.ceiling);
    // structural cues per grade: derelict debris and fallen plaster; kept/pristine crown moulding + picture rail
    if (this.grade === 0) {
      const n = Math.round(((x1 - x0) * (z1 - z0)) / 6);
      for (let q = 0; q < n; q++) { const w = this.wr, x = w.range(x0 + 0.3, x1 - 0.3), z = w.range(z0 + 0.3, z1 - 0.3), sz = w.range(0.1, 0.45); this.box(x - sz, y0, z - sz * 0.7, x + sz, y0 + w.range(0.006, 0.03), z + sz * 0.7, { c: [0.5, 0.46, 0.4], pat: 23, p: 0, wear: 1 } as Mat, { occlude: false }); }
      // fallen-plaster patches on the ceiling are procedural too (material.ts, ceilings at high wear)
    } else if (this.grade >= 3 && y1 - y0 > 2.6) {
      const mould = this.grade >= 4 ? ({ c: [0.86, 0.8, 0.66], pat: 0, p: 0, wear: 0.1 } as Mat) : ({ c: [0.78, 0.73, 0.62], pat: 0, p: 0, wear: 0.2 } as Mat);
      const t = this.grade >= 4 ? 0.14 : 0.08;
      for (const [ax, az, bx, bz, nx, nz] of [[x0, z0, x1, z0, 0, 1], [x1, z0, x1, z1, -1, 0], [x1, z1, x0, z1, 0, -1], [x0, z1, x0, z0, 1, 0]] as number[][]) {
        const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
        this.m.quad([ax + nx * t, y1 - t * 1.6, az + nz * t], [dx * L, 0, dz * L], [0, t * 1.6, 0], [nx, 0, nz], mould, 99);
        this.m.quad([ax, y1 - t * 1.6, az], [dx * L, 0, dz * L], [nx * t, 0, nz * t], [0, -1, 0], mould, 99);
        if (this.grade >= 4) this.m.quad([ax + nx * 0.015, y1 - 0.75, az + nz * 0.015], [dx * L, 0, dz * L], [0, 0.04, 0], [nx, 0, nz], { c: [0.7, 0.55, 0.3], pat: 13, p: 1, wear: 0.1 } as Mat, 99);
      }
    }
    // water stains are procedural in the material (runtime/material.ts), scaled by grade wear: no decal quads
    const sk = o.skip ?? [], col = o.collide;
    // Walls run counter-clockwise in x/z (z0: +x, x1: +z, z1: -x, x0: -z), so side = 1 faces inward on every edge.
    // Openings are measured from each edge's start: z0 from x0, x1 from z0, z1 from x1, x0 from z1.
    if (!sk.includes('z0')) this.wall(x0, z0, x1, z0, y0, y1, m.wallZ0 ?? m.wall, 1, ops.z0, { collide: col });
    if (!sk.includes('x1')) this.wall(x1, z0, x1, z1, y0, y1, m.wallX1 ?? m.wall, 1, ops.x1, { collide: col });
    if (!sk.includes('z1')) this.wall(x1, z1, x0, z1, y0, y1, m.wallZ1 ?? m.wall, 1, ops.z1, { collide: col });
    if (!sk.includes('x0')) this.wall(x0, z1, x0, z0, y0, y1, m.wallX0 ?? m.wall, 1, ops.x0, { collide: col });
    // architecture layer (oversight: the rooms read as boxes because of the architecture): baseboards that stop at
    // doorways, a grime band above them, door casings, a crown cove at every grade, a switch plate by the first door,
    // an optional wainscot or tile dado with a chair rail. Off with o.trim = false (tiled transit rooms, roofs).
    if (o.trim !== false && y1 - y0 > 2.2) {
      const edges: [string, number, number, number, number, Opening[] | undefined, Mat][] = [
        ['z0', x0, z0, x1, z0, ops.z0, m.wallZ0 ?? m.wall], ['x1', x1, z0, x1, z1, ops.x1, m.wallX1 ?? m.wall],
        ['z1', x1, z1, x0, z1, ops.z1, m.wallZ1 ?? m.wall], ['x0', x0, z1, x0, z0, ops.x0, m.wallX0 ?? m.wall]];
      let switched = false;
      this.riserDone = false;
      for (const [name, ax, az, bx, bz, op, wm] of edges) if (!sk.includes(name as 'z0')) switched = this.trimEdge(ax, az, bx, bz, y0, y1, op ?? [], wm, o.dado, !switched) || switched;
    }
  }
  /** Trim one room edge (see room()). Returns true if it placed the switch plate. */
  /** height of a wall's tile or wainscot; shopShell raises it for a tiled diner and puts it back */
  dadoTop = 1.05;
  trimEdge(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, op: Opening[], wm: Mat, dado: Mat | undefined, wantSwitch: boolean): boolean { this.arch++; try { return this._trimEdge(ax, az, bx, bz, y0, y1, op, wm, dado, wantSwitch); } finally { this.arch--; } }
  private _trimEdge(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, op: Opening[], wm: Mat, dado: Mat | undefined, wantSwitch: boolean): boolean {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.4) return false;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;              // inward normal (walls run counter-clockwise)
    const g = this.grade, wood: Mat = g <= 1 ? tint(M.paintBrown, '#4a3a2a', { wear: 0.6 }) : g >= 3 ? M.woodDark : tint(M.woodDark, '#5a4230', { wear: 0.35 });
    const P = (s: number, y: number, off: number): V3 => [ax + dx * s + nx * off, y, az + dz * s + nz * off];
    // openings carry absolute heights (room()/wall() callers pass y0 + ...): compare against this wall's floor
    const doors = op.filter((q) => q.y0 - y0 < 0.15).map((q) => [q.s0, q.s1, q.y1 - y0] as [number, number, number]).sort((a, b) => a[0] - b[0]);
    // floor-level runs between doorways
    const runs: [number, number][] = []; let s = 0;
    for (const [d0, d1] of doors) { if (d0 - 0.08 > s) runs.push([s, d0 - 0.08]); s = Math.max(s, d1 + 0.08); }
    if (L > s) runs.push([s, L]);
    const dTop = dado ? this.dadoTop : 0;
    const grime: Mat = { ...wm, c: [wm.c[0] * 0.8, wm.c[1] * 0.78, wm.c[2] * 0.74], wear: Math.min(1, (wm.wear ?? 0.3) + 0.4) } as Mat;   // scuffed lower band, darker (reads as the period two-tone)
    for (const [r0, r1] of runs) {
      const len = r1 - r0; if (len < 0.05) continue;
      const bh = g >= 3 ? 0.18 : 0.13, t = 0.022;
      this.m.quad(P(r0, y0, 0.006), [dx * len, 0, dz * len], [0, dado ? 0 : Math.min(0.5, y1 - y0 - 0.5), 0], [nx, 0, nz], grime, 99);   // scuffed band: the wall's own pattern at high wear
      if (dado) {                                                                  // wainscot or tile dado, under any window sill
        let w0 = r0; const cut = op.filter((q) => q.y0 - y0 >= 0.15 && q.y0 - y0 < dTop).map((q) => [q.s0, q.s1]).sort((a, b) => a[0] - b[0]);
        const segs: [number, number][] = []; for (const [c0, c1] of cut) { if (c1 < r0 || c0 > r1) continue; if (c0 > w0) segs.push([w0, Math.min(c0, r1)]); w0 = Math.max(w0, c1); } if (r1 > w0) segs.push([w0, r1]);
        for (const [q0, q1] of segs) { this.m.quad(P(q0, y0, 0.012), [dx * (q1 - q0), 0, dz * (q1 - q0)], [0, dTop, 0], [nx, 0, nz], dado, 99); this.m.quad(P(q0, y0 + dTop, 0.03), [dx * (q1 - q0), 0, dz * (q1 - q0)], [0, 0.045, 0], [nx, 0, nz], wood, 99); this.m.quad(P(q0, y0 + dTop + 0.045, 0.03), [dx * (q1 - q0), 0, dz * (q1 - q0)], [-nx * 0.018, 0, -nz * 0.018], [0, 1, 0], wood, 99); }
      }
      if (this.ultra) {   // Ultra: a real ogee base with a quarter-round shoe at the floor (oversight: no box-stack trims)
        const a = P(r0, 0, 0), b = P(r1, 0, 0), Y = (v: number) => y0 + v;
        this.sweep(a[0], a[2], b[0], b[2], nx, nz, [[0.034, Y(0)], [0.031, Y(0.008)], [0.025, Y(0.014)], [t, Y(0.017)], [t, Y(bh - 0.045)], [0.017, Y(bh - 0.035)], [0.019, Y(bh - 0.022)], [0.012, Y(bh - 0.01)], [0.005, Y(bh - 0.003)], [0, Y(bh)]], wood, true);
      } else {
      this.m.quad(P(r0, y0, t), [dx * len, 0, dz * len], [0, bh, 0], [nx, 0, nz], wood, 99);
      this.m.quad(P(r0, y0 + bh, t), [dx * len, 0, dz * len], [-nx * t, 0, -nz * t], [0, 1, 0], wood, 99);
      }
    }
    // door casings: two jambs and a head, 9 cm wide, proud of the wall
    for (const [d0, d1, dh] of doors) {
      const c = 0.09, t = 0.025, h = Math.min(dh, y1 - y0 - 0.05) - 0;
      for (const [cs, cw] of [[d0 - c, c], [d1, c]] as [number, number][]) { if (cs < 0 || cs + cw > L) continue; this.m.quad(P(cs, y0, t), [dx * cw, 0, dz * cw], [0, h + c, 0], [nx, 0, nz], wood, 99); }
      if (h + c < y1 - y0) this.m.quad(P(Math.max(0, d0 - c), y0 + h, t), [dx * (Math.min(L, d1 + c) - Math.max(0, d0 - c)), 0, dz * (Math.min(L, d1 + c) - Math.max(0, d0 - c))], [0, c, 0], [nx, 0, nz], wood, 99);
    }
    // crown cove at every grade (the kept/pristine moulding above stays for grade >= 3)
    if (g < 3) { const cv = 0.07, cm: Mat = { ...wm, wear: Math.max(0, (wm.wear ?? 0.3) - 0.1) } as Mat; this.m.quad(P(0, y1 - cv, 0.004), [dx * L, 0, dz * L], [nx * cv, cv, nz * cv], [nx * 0.7, -0.7, nz * 0.7], cm, 99); }
    if (this.rich) {
      const run = (y: number) => { const out: [number, number][] = []; let w0 = 0; const cut = op.filter((q) => q.y0 - y0 < y + 0.06 && q.y1 - y0 > y - 0.02).map((q) => [q.s0 - 0.1, q.s1 + 0.1]).sort((a, b) => a[0] - b[0]); for (const [c0, c1] of cut) { if (c0 > w0) out.push([w0, c0]); w0 = Math.max(w0, c1); } if (L > w0) out.push([w0, L]); return out.filter(([a, b]) => b - a > 0.15); };
      // chair rail at 0.9 m (skipped where a dado already carries one), broken at doors and low windows
      if (!dado && this.ultra) for (const [q0, q1] of run(0.9)) { const a = P(q0, 0, 0), b = P(q1, 0, 0), Y = (v: number) => y0 + v; this.sweep(a[0], a[2], b[0], b[2], nx, nz, [[0, Y(0.875)], [0.012, Y(0.88)], [0.022, Y(0.892)], [0.026, Y(0.905)], [0.022, Y(0.918)], [0.012, Y(0.93)], [0, Y(0.937)]], wood, true); }
      else if (!dado) for (const [q0, q1] of run(0.9)) { const ln = q1 - q0; this.m.quad(P(q0, y0 + 0.88, 0.026), [dx * ln, 0, dz * ln], [0, 0.055, 0], [nx, 0, nz], wood, 99); this.m.quad(P(q0, y0 + 0.935, 0.026), [dx * ln, 0, dz * ln], [-nx * 0.026, 0, -nz * 0.026], [0, 1, 0], wood, 99); this.m.quad(P(q0, y0 + 0.88, 0.026), [dx * ln, 0, dz * ln], [-nx * 0.026, 0, -nz * 0.026], [0, -1, 0], wood, 99); }
      // stepped cornice: a frieze band, a projecting moulding and a top fillet (in the wall's colour, lighter)
      const cm: Mat = { ...wm, c: [Math.min(1, wm.c[0] * 1.12), Math.min(1, wm.c[1] * 1.12), Math.min(1, wm.c[2] * 1.1)], wear: 0.2 } as Mat;
      if (this.ultra) for (const [q0, q1] of run(y1 - y0 - 0.12)) { const a = P(q0, 0, 0), b = P(q1, 0, 0);   // a stepped crown: frieze fillet, bed moulding, cove, crown fillet
        this.sweep(a[0], a[2], b[0], b[2], nx, nz, [[0, y1 - 0.2], [0.012, y1 - 0.196], [0.015, y1 - 0.11], [0.03, y1 - 0.102], [0.046, y1 - 0.088], [0.06, y1 - 0.065], [0.07, y1 - 0.038], [0.078, y1 - 0.02], [0.084, y1 - 0.008], [0.086, y1]], cm, true); }
      else for (const [q0, q1] of run(y1 - y0 - 0.12)) { const ln = q1 - q0;
        this.m.quad(P(q0, y1 - 0.2, 0.015), [dx * ln, 0, dz * ln], [0, 0.1, 0], [nx, 0, nz], cm, 99);
        this.m.quad(P(q0, y1 - 0.2, 0.015), [dx * ln, 0, dz * ln], [-nx * 0.015, 0, -nz * 0.015], [0, -1, 0], cm, 99);
        this.m.quad(P(q0, y1 - 0.1, 0.06), [dx * ln, 0, dz * ln], [0, 0.1, 0], [nx, 0, nz], cm, 99);
        this.m.quad(P(q0, y1 - 0.1, 0.06), [dx * ln, 0, dz * ln], [-nx * 0.045, 0, -nz * 0.045], [0, -1, 0], cm, 99);
      }
      // outlet plates at 0.3 m along the floor runs, a vent grille high on long walls, a riser pipe in worn rooms
      for (const [r0, r1] of runs) for (let sp = r0 + 1.2; sp < r1 - 0.4; sp += 3.2) { this.m.quad(P(sp, y0 + 0.28, 0.024), [dx * 0.07, 0, dz * 0.07], [0, 0.11, 0], [nx, 0, nz], M.enamelCream, 99); for (const oy of [0.31, 0.35]) this.m.quad(P(sp + 0.025, y0 + oy, 0.026), [dx * 0.02, 0, dz * 0.02], [0, 0.02, 0], [nx, 0, nz], M.black, 99); }
      if (L > 2.8) { const vs = L * 0.62, vy = y1 - 0.62; if (!op.some((q) => vs + 0.3 > q.s0 && vs - 0.3 < q.s1 && q.y1 > vy - 0.05)) { const vm = tint(M.steel, '#8a8a82'); this.m.quad(P(vs - 0.25, vy, 0.02), [dx * 0.5, 0, dz * 0.5], [0, 0.22, 0], [nx, 0, nz], vm, 99); for (let q = 0; q < 5; q++) this.m.quad(P(vs - 0.22, vy + 0.03 + q * 0.035, 0.03), [dx * 0.44, 0, dz * 0.44], [-nx * 0.012, 0.012, -nz * 0.012], [nx * 0.7, 0.7, nz * 0.7], tint(M.steel, '#4a4a46'), 99); } }
      if (g <= 2 && L > 2 && !this.noRiser && !this.riserDone && !op.some((q) => q.s0 < 0.35)) {   // one riser per room, tight in the corner, bracketed to the wall
        this.riserDone = true;
        const pm = tint(M.paintGrey, '#9a9a8a', { wear: 0.6 }), px = ax + dx * 0.07 + nx * 0.045, pz = az + dz * 0.07 + nz * 0.045, hh = y1 - y0, r = 0.022;
        this.m.quad([px - r, y0, pz + r], [2 * r, 0, 0], [0, hh, 0], [0, 0, 1], pm, 99); this.m.quad([px - r, y0, pz - r], [2 * r, 0, 0], [0, hh, 0], [0, 0, -1], pm, 99);
        this.m.quad([px + r, y0, pz - r], [0, 0, 2 * r], [0, hh, 0], [1, 0, 0], pm, 99); this.m.quad([px - r, y0, pz - r], [0, 0, 2 * r], [0, hh, 0], [-1, 0, 0], pm, 99);
        for (let by = 0.4; by < hh - 0.2; by += 1.1) { const bm = tint(M.steel, '#5a5a54'); this.m.quad(P(0.02, y0 + by, 0.075), [dx * 0.1, 0, dz * 0.1], [0, 0.035, 0], [nx, 0, nz], bm, 99); this.m.quad(P(0.02, y0 + by + 0.035, 0.075), [dx * 0.1, 0, dz * 0.1], [-nx * 0.07, 0, -nz * 0.07], [0, 1, 0], bm, 99); }
      }
    }
    // switch plate beside the first doorway (latch side), 1.2 m up
    if (wantSwitch && doors.length) {
      const [d0, d1] = doors[0], sp = d1 + 0.28 < L ? d1 + 0.22 : d0 - 0.3; if (sp < 0.05) return false;
      this.m.quad(P(sp, y0 + 1.15, 0.03), [dx * 0.075, 0, dz * 0.075], [0, 0.12, 0], [nx, 0, nz], M.enamelCream, 99);
      this.m.quad(P(sp + 0.03, y0 + 1.2, 0.034), [dx * 0.015, 0, dz * 0.015], [0, 0.025, 0], [nx, 0, nz], M.black, 99);
      return true;
    }
    return false;
  }

  /** Baseboard strip along a wall (cheap detail that sells a room). */
  baseboard(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, mat: Mat = M.woodDark, h = 0.14, y = 0) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, t = 0.02;
    this.m.quad([ax + nx * t, y, az + nz * t], [dx * L, 0, dz * L], [0, h, 0], [nx, 0, nz], mat, 99);
    this.m.quad([ax + nx * t, y + h, az + nz * t], [dx * L, 0, dz * L], [-nx * t, 0, -nz * t], [0, 1, 0], mat, 99);
  }

  /**
   * Straight stair flight. Starts at (x,z) bottom-front-left, climbs along direction (dx,dz) (axis aligned),
   * width w across. Renders treads/risers/stringer and adds one smooth ramp collider.
   */
  stair(x: number, z: number, dirX: number, dirZ: number, w: number, y0: number, y1: number, mat: Mat, o: { run?: number; stringer?: Mat; nosing?: Mat; rail?: 'left' | 'right' | 'both' | 'none'; railMat?: Mat; soffit?: Mat | null } = {}) {
    if (y1 < y0) {   // a descending flight (rise < 0 collapsed to two giant steps): build it ascending from the far end, same footprint
      const nd = Math.max(2, Math.round((y0 - y1) / 0.19)), Ld = (o.run ?? 0.26) * nd;
      const rail = o.rail === 'left' ? 'right' : o.rail === 'right' ? 'left' : o.rail;
      this.stair(x + dirX * Ld - dirZ * w, z + dirZ * Ld + dirX * w, -dirX, -dirZ, w, y1, y0, mat, { ...o, rail }); return;
    }
    const rise = y1 - y0, n = Math.max(2, Math.round(rise / 0.19)), rh = rise / n, run = o.run ?? 0.26, L = run * n;
    const px = -dirZ, pz = dirX; // across, to the left of travel
    { const ex = x + dirX * L + px * w, ez = z + dirZ * L + pz * w; this.glassContacts.push([Math.min(x, ex), Math.min(y0, y1) + this.oy, Math.min(z, ez), Math.max(x, ex), Math.max(y0, y1) + this.oy, Math.max(z, ez)]); }   // the flight's volume: rail posts stand on it (validator)
    for (let k = 0; k < n; k++) {
      const s0 = k * run, ya = y0 + k * rh, yb = ya + rh;
      const ax = x + dirX * s0, az = z + dirZ * s0;
      // riser
      this.m.quad([ax, ya, az], [px * w, 0, pz * w], [0, rh, 0], [-dirX, 0, -dirZ], mat, 99, [0, ya]);
      // tread
      this.m.quad([ax, yb, az], [px * w, 0, pz * w], [dirX * run, 0, dirZ * run], [0, 1, 0], o.nosing ?? mat, 99, [0, s0]);
    }
    // stringers (side faces) as stepped profile approximated by a sloped quad + triangle fill
    const sm = o.stringer ?? mat;
    for (const side of [0, 1]) {
      const sx = x + px * w * side, sz = z + pz * w * side, nxs = side ? px : -px, nzs = side ? pz : -pz;
      // sloped band
      this.m.quad([sx, y0 - 0.25, sz], [dirX * L, rise, dirZ * L], [0, 0.25 + rh, 0], [nxs, 0, nzs], sm, this.tess);
    }
    if (o.soffit !== null) this.m.quad([x, y0 - 0.25, z], [px * w, 0, pz * w], [dirX * L, rise, dirZ * L], [0, -1, 0], o.soffit ?? sm, this.tess);
    // ramp collider: a thin slab along the slope
    const len = Math.hypot(L, rise), pitch = Math.atan2(rise, L);
    const cxm = x + dirX * L / 2 + px * w / 2, czm = z + dirZ * L / 2 + pz * w / 2;
    const yaw = Math.atan2(dirX, dirZ); // local +z of the box points along travel
    this.addCol({ c: [cxm, y0 + rise / 2 - 0.1 * Math.cos(pitch), czm], h: [w / 2, 0.1, len / 2 + 0.05], yaw, pitch });
    if (o.rail && o.rail !== 'none') {
      const rm = o.railMat ?? M.woodDark;
      const sides = o.rail === 'both' ? [0, 1] : o.rail === 'left' ? [1] : [0];
      for (const side of sides) {
        const rx = x + px * (side ? w - 0.05 : 0.05), rz = z + pz * (side ? w - 0.05 : 0.05);
        this.rails.push({ a: [rx, y0 + 0.84 + this.oy, rz], b: [rx + dirX * L, y0 + rise + 0.84 + this.oy, rz + dirZ * L], cell: this.cur });
        // handrail as a thin sloped box made of a quad pair; balusters every other step
        this.m.quad([rx - px * 0.03, y0 + 0.9, rz - pz * 0.03], [dirX * L, rise, dirZ * L], [px * 0.06, 0, pz * 0.06], [0, 1, 0], rm, 99);
        this.m.quad([rx - px * 0.03, y0 + 0.84, rz - pz * 0.03], [dirX * L, rise, dirZ * L], [0, 0.06, 0], [-px, 0, -pz], rm, 99);
        this.m.quad([rx + px * 0.03, y0 + 0.84, rz + pz * 0.03], [dirX * L, rise, dirZ * L], [0, 0.06, 0], [px, 0, pz], rm, 99);
        // balusters every other step; Low (phone budget): the end posts plus one every 4th tread (closer on long treads: <= 1.1 m apart), so the rail never floats
        const posts: number[] = [];
        if (this.low) { const every = Math.max(1, Math.min(4, Math.floor(1.1 / run))); for (let k = 0; k < n; k += every) posts.push(k); if (n > 1 && posts[posts.length - 1] !== n - 1) posts.push(n - 1); }
        else for (let k = 0; k < n; k += 2) posts.push(k);
        for (const k of posts) {
          const s = (k + 0.5) * run, yy = y0 + (k + 1) * rh;
          this.box(rx + dirX * s - 0.015, yy, rz + dirZ * s - 0.015, rx + dirX * s + 0.015, yy + 0.86 - 0.5 * rh, rz + dirZ * s + 0.015, M.paintDarkGreen, { occlude: false, ...(this.low ? { faces: F.ALL & ~(F.PY | F.NY) } : {}) });   // Low: ends hidden by tread and rail
        }
        // the rail ends upright where the flight does. (One tilted box stood 0.3 m out over the landing at both ends: with landings of 0.7 to 1 m
        // nobody could turn there. M7, Ma's fire stairs; M8, the stair down from the roof.) So it is tilted between, and an upright post at each end
        const e = Math.min(0.5 * rise / len, L * 0.3), rail = (t: number, half: number, tilt: number) => this.addCol({ c: [x + dirX * L * t + px * (side ? w : 0), y0 + rise * t + 0.5, z + dirZ * L * t + pz * (side ? w : 0)], h: [0.03, 0.5, half], yaw, pitch: tilt });
        rail(0.5, len * (0.5 - e / L), pitch); rail(e / L / 2, e / 2, 0); rail(1 - e / L / 2, e / 2, 0);
      }
    }
    return { L, n, rh };
  }

  /** Colliders only (invisible blockers, e.g. behind counters). */
  collider(c: ColliderOut) { this.addCol(this.oy ? { ...c, c: [c.c[0], c.c[1] + this.oy, c.c[2]] } : c); }
  private addCol(c: ColliderOut) { if (!this.noCollide) this.colliders.push(c); }

  light(x: number, y: number, z: number, color: [number, number, number], intensity: number, kind: LightOut['kind'] = 'bulb', flicker?: number, priority?: number, /** no dying roll: adds a light without moving the shared random stream (later props stay put) */ stable = false) {
    const g = GRADE[this.grade]; y += this.oy;
    const dying = kind !== 'neon' && kind !== 'window' && !stable && this.wr.chance(g.dying);
    this.lights.push({ x, y, z, color, intensity: intensity * g.lamp * (dying ? 0.35 : 1), kind, cell: this.cur, flicker: dying ? 1 : flicker, ...(priority !== undefined ? { priority } : {}) });
  }
  artSlot(use: ArtSlotOut['use'], x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, mover?: string, brand?: string, art?: string, flat?: { yaw: number }) {
    // ingested art narrower than its slot (artAspect.ts): keep the height, narrow to the image, centred (the board pads it)
    if (art && ART_ASPECT[art] && ART_ASPECT[art] < (w / h) * 0.97) w = h * ART_ASPECT[art];
    this.art.push({ id: `${this.id}:art:${use}:${this.art.filter((a) => a.use === use).length}`, use, w, h, x, y: y + this.oy, z, nx, nz, ...(flat ? { ny: 1 as const, yaw: flat.yaw } : {}), ...(mover ? { mover: `${this.id}:${mover}` } : {}), ...(brand ? { brand } : {}), ...(art ? { art } : {}), ...(this.cells[this.cur]?.variant ? { when: this.cells[this.cur].variant!.when } : {}) });
  }
  /** An NPC role slot (SlotOut). The last argument is either opening hours (legacy) or SlotOpts. Returns the slot id. */
  slot(role: string, x: number, y: number, z: number, yaw: number, o?: [string, string] | SlotOpts): string {
    const id = `${this.id}:${role}:${this.slots.filter((s) => s.role === role).length}`;
    const opts: SlotOpts = Array.isArray(o) ? { hours: o } : (o ?? {});
    // occupant contract (oversight P0): a seated occupant's root is the FLOOR at the seat, with the seat height in `seat`;
    // a lying occupant's root is the mattress top (validate.ts checks both)
    this.slots.push({ id, role, x, y: y + this.oy, z, yaw, ...Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)) });
    return id;
  }
  /** Sit slots along a bench built with props.bench at the same frame and length (sitters face the frame's +z, or -z
   *  with flip: a bench with its back on the +z side). */
  benchSlots(role: string, f: { x: number; z: number; yaw: number }, len: number, o: SlotOpts = {}, seatY = 0.47, pitch = 0.62, flip = false): string[] {
    const ids: string[] = [], n = Math.max(1, Math.floor(len / pitch)), c = Math.cos(f.yaw), s = Math.sin(f.yaw);
    for (let i = 0; i < n; i++) { const lx = (len - (n - 1) * pitch) / 2 + i * pitch; ids.push(this.slot(role, f.x + lx * c, 0, f.z - lx * s, f.yaw + (flip ? Math.PI : 0), { pose: 'sit', seat: seatY, ...o })); }
    return ids;
  }
  /** A queue line of n places from the head (x, z) back along (dx, dz), 0.7 m apart, everyone facing the server. */
  queueSlots(role: string, line: string, x: number, z: number, dx: number, dz: number, n: number, o: SlotOpts = {}): string[] {
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, yaw = Math.atan2(-ux, -uz);
    return Array.from({ length: n }, (_, i) => this.slot(role, x + ux * 0.7 * i, 0, z + uz * 0.7 * i, yaw, { pose: 'queue', line, order: i, ...o }));
  }
  /** Stealth post: a watcher stands at (x, z) facing heading yaw (0 = -z). Floor offset from at(). */
  post(name: string, x: number, z: number, yaw: number, props?: string[]) { this.stealth.posts.push({ name, x, y: this.oy, z, yaw, props }); }
  /** Stealth patrol: ordered named points (loop = walk back to the first). */
  patrol(name: string, points: [string, number, number][], loop = true) { this.stealth.patrols.push({ name, loop, points: points.map(([n, x, z]) => ({ name: n, x, y: this.oy, z })) }); }
  /** Stealth zone: a circle; restricted = being seen inside it raises suspicion. */
  zone(name: string, x: number, z: number, r: number, restricted = true) { this.stealth.zones.push({ name, x, y: this.oy, z, r, restricted }); }
  /** A public payphone: the stand point and facing, the handset (sound source) and its ring window. */
  payphoneMarker(x: number, z: number, yaw: number, src: [number, number, number], name = 'payphone', ring: [string, string] | null = ['08:00', '02:00']) {
    this.markers.push({ id: `${this.id}:payphone:${this.markers.filter((s) => s.type === 'payphone').length}`, type: 'payphone', x, y: this.oy, z, name, yaw, src: [src[0], src[1] + this.oy, src[2]], ...(ring ? { ring } : {}) });
  }
  /** A camera mark for cutscenes: eye position, facing (local slot convention: facing = (sin yaw, cos yaw)), pitch in degrees. */
  camMark(name: string, x: number, y: number, z: number, yaw: number, pitch: number) {
    this.markers.push({ id: `${this.id}:camera:${this.markers.filter((s) => s.type === 'camera').length}`, type: 'camera', x, y: y + this.oy, z, name, yaw, pitch });
  }
  marker(type: MarkerType, x: number, y: number, z: number, name?: string, o: { yaw?: number; shop?: string } = {}) {
    this.markers.push({ id: `${this.id}:${type}:${this.markers.filter((s) => s.type === type).length}`, type, x, y: y + this.oy, z, name, ...(o.yaw !== undefined ? { yaw: o.yaw } : {}), ...(o.shop ? { shop: o.shop } : {}) });
  }
  /** the shop id this whole interior is (BuiltInterior.shop) */
  shop?: string;

  /**
   * Hinged door leaf. Hinge at (hx, y, hz); closed leaf runs along local direction `yaw` (0 = +x).
   * swing +1 opens toward the left of the leaf direction.
   */
  door(id: string, hx: number, y: number, hz: number, w: number, h: number, yaw: number, swing: 1 | -1, o: { locked?: boolean; cellA?: number; cellB?: number; street?: boolean; glazed?: boolean; /** glazed nearly full height in a narrow metal frame: a kick plate at the foot, a push bar at 1 m, no knob (theaters, stations) */ push?: boolean; mat?: Mat; key?: string; hw?: { kick?: Mat; peep?: boolean; locks?: number } } = {}) {
    const mb = new MeshB(), mat = o.mat ?? M.woodDark, t = 0.045;
    const glazed = o.glazed ?? false, gy = o.push ? 0.25 : h * 0.42, gs = o.push ? 0.065 : 0.1, gt = o.push ? 0.075 : 0.12;
    this.record('door', hx, y - this.oy, hz, hx + Math.cos(yaw) * w, y - this.oy + h, hz - Math.sin(yaw) * w);
    const panel = (x0: number, x1: number, y0: number, y1: number) => {
      // both faces + edges, leaf frame: x along leaf, y up, z thickness
      mb.quad([x0, y0, t], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, 1], mat, 99, [x0, y0]);
      mb.quad([x1, y0, -t], [x0 - x1, 0, 0], [0, y1 - y0, 0], [0, 0, -1], mat, 99, [x0, y0]);
    };
    if (glazed) {
      panel(0, w, 0, gy); panel(0, w, h - gt, h); panel(0, gs, gy, h - gt); panel(w - gs, w, gy, h - gt);
      if (o.push) for (const zs of [1, -1]) {   // the bar on its two brackets
        const z = zs * (t + 0.05), n = this.low ? 5 : 8, Y = 1.0, R = 0.014, P = (a: number) => [Math.cos(a) * R, Math.sin(a) * R];
        for (let q = 0; q < n; q++) { const [a0, b0] = P((q / n) * Math.PI * 2), [a1, b1] = P(((q + 1) / n) * Math.PI * 2), am = ((q + 0.5) / n) * Math.PI * 2; mb.quad([gs * 0.5, Y + a0, z + b0], [w - gs, 0, 0], [0, a1 - a0, b1 - b0], [0, Math.cos(am), Math.sin(am)], mat, 99); }
        for (const x of [gs * 0.5 - 0.012, w - gs * 0.5 - 0.012]) mb.quad([zs > 0 ? x : x + 0.024, Y - 0.03, zs * (t + 0.052)], [zs * 0.024, 0, 0], [0, 0.06, 0], [0, 0, zs], mat, 99);
      }
    } else {
      panel(0, w, 0, h);
      // raised panels: thin boxes on both faces
      for (const [py0, py1] of [[0.15, h * 0.45], [h * 0.52, h - 0.15]]) for (const zs of [1, -1]) {
        if (this.low) { mb.quad([0.12, py0, zs * (t + 0.008)], [w - 0.24, 0, 0], [0, py1 - py0, 0], [0, 0, zs], mat, 99, [0, 0], 0.92); continue; }
        // a planted molding round each panel (up, over, down) and the panel's raised field inside it
        const X0 = 0.12, X1 = w - 0.12, m1 = 0.012, m2 = 0.034, hi = t + 0.014, fl = t + 0.001, slope = (a0: number, b0: number, d0: number, d1: number) => {   // frame ring from inset a to inset b
          const r0 = [X0 + a0, py0 + a0, X1 - a0, py1 - a0], r1 = [X0 + b0, py0 + b0, X1 - b0, py1 - b0], s = Math.hypot(b0 - a0, d1 - d0), nz = (b0 - a0) / s, nn = (d0 - d1) / s;
          mb.strip([[r0[0], r0[1], zs * d0], [r0[2], r0[1], zs * d0], [r1[2], r1[1], zs * d1], [r1[0], r1[1], zs * d1]], [0, nn, zs * nz], mat); mb.strip([[r0[0], r0[3], zs * d0], [r0[2], r0[3], zs * d0], [r1[2], r1[3], zs * d1], [r1[0], r1[3], zs * d1]], [0, -nn, zs * nz], mat);
          mb.strip([[r0[0], r0[1], zs * d0], [r0[0], r0[3], zs * d0], [r1[0], r1[3], zs * d1], [r1[0], r1[1], zs * d1]], [nn, 0, zs * nz], mat); mb.strip([[r0[2], r0[1], zs * d0], [r0[2], r0[3], zs * d0], [r1[2], r1[3], zs * d1], [r1[2], r1[1], zs * d1]], [-nn, 0, zs * nz], mat); };
        slope(0, m1, t, hi); slope(m1, m2, hi, fl); slope(m2 + 0.02, m2 + 0.05, fl, t + 0.009);
        mb.quad([X0 + m2 + 0.05, py0 + m2 + 0.05, zs * (t + 0.009)], [X1 - X0 - 2 * m2 - 0.1, 0, 0], [0, py1 - py0 - 2 * m2 - 0.1, 0], [0, 0, zs], mat, 99);
      }
    }
    // edges
    mb.quad([0, 0, -t], [0, 0, 2 * t], [0, h, 0], [-1, 0, 0], mat, 99); mb.quad([w, 0, t], [0, 0, -2 * t], [0, h, 0], [1, 0, 0], mat, 99);
    mb.quad([0, h, -t], [w, 0, 0], [0, 0, 2 * t], [0, 1, 0], mat, 99);
    // knob both sides
    if (!o.push) for (const zs of [1, -1]) { if (this.low) mb.quad([w - 0.12, 0.98, zs * (t + 0.04)], [0.05, 0, 0], [0, 0.05, 0], [0, 0, zs], M.chrome, 99); else { const br = tint(M.chrome, '#a08450'); mb.quad([w - 0.12, 0.86, zs * (t + 0.004)], [0.05, 0, 0], [0, 0.22, 0], [0, 0, zs], tint(br, '#7c6640'), 99); mb.lathe([w - 0.095, 1.005, zs * t], zs, [[0.017, 0.004], [0.011, 0.02], [0.013, 0.034], [0.026, 0.042], [0.029, 0.054], [0.022, 0.066], [0.002, 0.07]], br); } }
    // apartment hardware (walk-up halls): a scuffed kick plate, a peephole, extra lock cylinders above the knob, both faces
    if (o.hw) for (const zs of [1, -1]) {
      if (o.hw.kick) mb.quad([zs > 0 ? 0.04 : w - 0.04, 0.02, zs * (t + 0.004)], [zs * (w - 0.08), 0, 0], [0, 0.24, 0], [0, 0, zs], o.hw.kick, 99);
      if (o.hw.peep) mb.quad([w / 2 - (zs > 0 ? 0.012 : -0.012), 1.5, zs * (t + 0.003)], [zs * 0.024, 0, 0], [0, 0.024, 0], [0, 0, zs], tint(M.chrome, '#4a4438'), 99);
      for (let q = 0; q < (o.hw.locks ?? 0); q++) mb.quad([w - (zs > 0 ? 0.115 : 0.085), 1.12 + q * 0.13, zs * (t + 0.003)], [zs * 0.03, 0, 0], [0, 0.045, 0], [0, 0, zs], tint(M.chrome, q % 2 ? '#5a4a32' : '#6a6458'), 99);   // small, dull: they read as lock plates, not stickers
    }
    const out = mb.finish();
    if (glazed) {
      const gb = new MeshB();
      gb.quad([gs, gy, 0], [w - 2 * gs, 0, 0], [0, h - gt - gy, 0], [0, 0, 1], M.glass, 99);
      // one pane only: the glass material is double-sided (a back-facing twin at the same depth speckled)
      // merge glass into door mesh with emissive=-1 tag (runtime renders door glass with the glass material)
      const g = gb.finish(); for (let k = 0; k < g.pat.length; k += 4) g.pat[k] = -1;
      merge(out, g);
    }
    this.doors.push({ id, hinge: [hx, y, hz], w, h, yaw, swing, locked: o.locked ?? false, cellA: o.cellA ?? this.cur, cellB: o.cellB ?? -1, street: o.street ?? false, glazed, mesh: out, key: o.key });
  }

  finishCells(): CellOut[] {
    return this.cells.map((c) => ({ id: c.id, name: c.name, level: c.level, box: c.box, opaque: c.opaque.finish(), glass: c.glass.vcount ? c.glass.finish() : null, outdoor: c.outdoor, ...(c.darkWhen ? { darkWhen: c.darkWhen } : {}), ...(c.screenLit ? { screenLit: true } : {}), ...(c.variant ? { variant: c.variant } : {}), ...(c.unit ? { unit: c.unit } : {}), ...(c.fill !== undefined ? { fill: c.fill } : {}), ...(c.win !== undefined ? { win: c.win } : {}), ...(c.lampDay !== undefined ? { lampDay: c.lampDay } : {}), ...(c.lampShut !== undefined ? { lampShut: c.lampShut } : {}), ...(c.winTint ? { winTint: c.winTint } : {}), ...(c.dayAmb !== undefined ? { dayAmb: c.dayAmb } : {}), ...(c.sun?.vcount ? { sun: c.sun.finish() } : {}) }));
  }
}

/** Append mesh b into a (in place, returns a new arrays object). */
export function merge(a: MeshArrays, b: MeshArrays): MeshArrays {
  const cat = (x: Float32Array, y: Float32Array) => { const r = new Float32Array(x.length + y.length); r.set(x); r.set(y, x.length); return r; };
  const nv = a.position.length / 3;
  const idx = new Uint32Array(a.index.length + b.index.length); idx.set(a.index); for (let k = 0; k < b.index.length; k++) idx[a.index.length + k] = b.index[k] + nv;
  a.position = cat(a.position, b.position); a.normal = cat(a.normal, b.normal); a.color = cat(a.color, b.color); a.uv = cat(a.uv, b.uv); a.pat = cat(a.pat, b.pat); a.light = cat(a.light, b.light); a.index = idx;
  return a;
}
