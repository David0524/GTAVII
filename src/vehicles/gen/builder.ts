import * as THREE from 'three/webgpu';

/**
 * Material slots used by every generated vehicle. A body is ONE indexed BufferGeometry with
 * a group per slot (ordered as below), so a car costs one draw per slot it actually uses.
 */
export const SLOTS = [
  'paint', 'paint2', 'roof', 'vinyl', 'chrome', 'trim', 'rubber', 'glass', 'glassF', 'glassB', 'glassL', 'glassR', 'under',
  'wood', 'white', 'headlamp', 'taillamp', 'indicator', 'reverse', 'grille', 'interior', 'seat',
  // door / deck-lid shut faces: the body colour in shadow (the panel edge seen in the gap)
  'shut',
  // instrument dial faces and needles (lit with the headlamps), the dome lamp lens (door open)
  'gauge', 'needle', 'dome',
  // a cab's fare meter window (segment digits, lit while the engine runs)
  'meter',
  // satin (brushed, dull) metal: belt tongue plates, small hardware that shouldn't mirror the sky
  'satin',
  // woven belt webbing (lap belts): twill weave in uv, colour from the seat toward a period tan
  'webbing',
] as const;
export type Slot = (typeof SLOTS)[number];

export type V3 = [number, number, number];

/**
 * Accumulates indexed triangles per material slot. Vertices are shared inside a grid (smooth
 * shading along it); separate grids/parts get their own vertices (hard creases between them).
 */
export class GeoBuilder {
  readonly pos: number[] = [];
  readonly uv: number[] = [];
  readonly idx = new Map<Slot, number[]>();
  /**
   * Hero detail: points inserted per span when a grid is smoothed (0 = off). Grids are refined
   * with a chord-scaled Catmull-Rom (Hermite) spline in both directions; short spans (crisp
   * character lines, chamfers) get short tangents, so they stay crisp and nothing overshoots.
   */
  sub = 0;
  /** Segment count multiplier for round trims (tubes) at hero detail. */
  tubeSegs = 5;
  /**
   * Crease angle (degrees) for welding normals across separate grids at build: coincident vertices
   * of the same slot whose normals differ by less than this share one normal (the shoulder, the end
   * rolls and the caps read as one panel); sharper joins stay hard. 0 = off.
   */
  crease = 0;

  get vcount() { return this.pos.length / 3; }

  v(p: V3, u = 0, w = 0): number {
    this.pos.push(p[0], p[1], p[2]); this.uv.push(u, w);
    return this.vcount - 1;
  }
  private list(s: Slot) { let l = this.idx.get(s); if (!l) this.idx.set(s, (l = [])); return l; }
  tri(s: Slot, a: number, b: number, c: number) { this.list(s).push(a, b, c); }
  quad(s: Slot, a: number, b: number, c: number, d: number) { this.list(s).push(a, b, c, a, c, d); }

  /**
   * Grid of rows[i][j]. Material per cell from `slot` (constant or fn of cell indices).
   * Winding is fixed automatically so faces point away from `inside` (a point inside the solid),
   * or along `facing` when given (for open, flat-ish patches).
   */
  grid(rows: V3[][], slot: Slot | ((i: number, j: number) => Slot | null), opt: { closeJ?: boolean; inside?: V3; facing?: V3; smooth?: false | 'i' | 'j' | 'ij' } = {}): number[][] {
    const sm = opt.smooth === undefined ? 'ij' : opt.smooth;
    if (this.sub > 0 && sm && rows.length >= 2 && rows[0].length >= 2) {
      const kI = sm.includes('i') ? this.sub : 0, kJ = sm.includes('j') ? this.sub : 0;
      let r2 = rows.map((r) => (kJ ? densify(r, kJ, !!opt.closeJ) : r));
      if (kI) {
        const nj2 = r2[0].length;
        const cols: V3[][] = [];
        for (let j = 0; j < nj2; j++) cols.push(densify(r2.map((r) => r[j]), kI, false));
        r2 = cols[0].map((_, i) => cols.map((c) => c[i]));
      }
      const fi = kI + 1, fj = kJ + 1;
      const sl = typeof slot === 'function' ? (i: number, j: number) => slot(Math.floor(i / fi), Math.floor(j / fj)) : slot;
      return this.grid(r2, sl, { ...opt, smooth: false });
    }
    const ni = rows.length, nj = rows[0].length;
    const ids: number[][] = rows.map((r, i) => r.map((p, j) => this.v(p, i / Math.max(1, ni - 1), j / Math.max(1, nj - 1))));
    const jm = opt.closeJ ? nj : nj - 1;
    // decide winding from the aggregate orientation of all quads
    let score = 0;
    const c = opt.inside ?? centroid(rows);
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < jm; j++) {
      const a = rows[i][j], b = rows[i + 1][j], d = rows[i][(j + 1) % nj];
      const n = cross(sub(b, a), sub(d, a));
      score += opt.facing ? dot(n, opt.facing) : dot(n, sub(a, c));
    }
    const flip = score < 0;
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < jm; j++) {
      const s = typeof slot === 'function' ? slot(i, j) : slot;
      if (!s) continue;
      const a = ids[i][j], b = ids[i + 1][j], cc = ids[i + 1][(j + 1) % nj], d = ids[i][(j + 1) % nj];
      if (flip) this.quad(s, a, d, cc, b); else this.quad(s, a, b, cc, d);
    }
    return ids;
  }

  /** Planar polygon cap (convex-ish, fan from centroid), facing along `facing`. */
  cap(poly: V3[], slot: Slot, facing: V3) {
    const c = centroid([poly]);
    const ci = this.v(c);
    const ids = poly.map((p) => this.v(p));
    let score = 0;
    for (let k = 0; k < poly.length; k++) score += dot(cross(sub(poly[k], c), sub(poly[(k + 1) % poly.length], c)), facing);
    for (let k = 0; k < poly.length; k++) {
      const a = ids[k], b = ids[(k + 1) % poly.length];
      if (score >= 0) this.tri(slot, ci, a, b); else this.tri(slot, ci, b, a);
    }
  }

  /** Merge an existing (three.js primitive) geometry, transformed. */
  add(slot: Slot, g: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const gg = g.index ? g : g;
    if (m) gg.applyMatrix4(m);
    const p = gg.getAttribute('position');
    const uv = gg.getAttribute('uv');
    const base = this.vcount;
    for (let k = 0; k < p.count; k++) { this.pos.push(p.getX(k), p.getY(k), p.getZ(k)); this.uv.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0); }
    const l = this.list(slot);
    if (gg.index) { const ix = gg.index; for (let k = 0; k < ix.count; k++) l.push(base + ix.getX(k)); }
    else for (let k = 0; k < p.count; k++) l.push(base + k);
    g.dispose();
  }

  box(slot: Slot, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, rotY = 0, rotX = 0, rotZ = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ)), new THREE.Vector3(1, 1, 1));
    this.add(slot, new THREE.BoxGeometry(sx, sy, sz), m);
  }

  /**
   * Sweep a closed 2D profile along a polyline in the XZ plane at height y (or per-point y).
   * Profile coords: [outward (perpendicular to path, +right of travel), up].
   */
  sweep(slot: Slot, path: V3[], profile: [number, number][], closed = true) {
    const rows: V3[][] = [];
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[2] - a[2];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = tz, nz = -tx; // right of travel
      rows.push(profile.map(([o, u]) => [path[i][0] + nx * o, path[i][1] + u, path[i][2] + nz * o] as V3));
    }
    const ids = this.grid(rows, slot, { closeJ: closed });
    // end caps
    if (closed) for (const i of [0, rows.length - 1]) {
      const ring = rows[i];
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const t: V3 = norm(sub(b, a));
      this.cap(ring, slot, i === 0 ? scale(t, -1) : t);
    }
    return ids;
  }

  /** Thin round trim along a 3D polyline (window surrounds, wheel lips, shut lines). */
  tubePath(slot: Slot, pts: V3[], r: number, segs = 5) {
    for (let i = 1; i < pts.length; i++) {
      const a = new THREE.Vector3(...pts[i - 1]), c = new THREE.Vector3(...pts[i]);
      const len = a.distanceTo(c);
      if (len < 1e-4) continue;
      const g = new THREE.CylinderGeometry(r, r, len + r * 1.5, Math.max(segs, this.tubeSegs), 1, true);
      const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1));
      this.add(slot, g, m);
    }
  }

  /** Lathe around the local X axis (wheels): profile [radius, x]. */
  latheX(slot: Slot, profile: [number, number][], segs: number, center: V3, mirror = false, insideX?: number) {
    const rows: V3[][] = profile.map(([r, x]) => {
      const row: V3[] = [];
      for (let k = 0; k < segs; k++) {
        const t = (k / segs) * Math.PI * 2;
        row.push([center[0] + (mirror ? -x : x), center[1] + Math.cos(t) * r, center[2] + Math.sin(t) * r]);
      }
      return row;
    });
    // Winding: faces point away from a point just inboard of the profile's mid-plane on the axis.
    const xs = profile.map((p) => p[1]);
    const xin = insideX ?? (Math.min(...xs) + Math.max(...xs)) / 2;
    this.grid(rows, slot, { closeJ: true, inside: [center[0] + (mirror ? -xin : xin), center[1], center[2]] });
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const all: number[] = [];
    for (const s of SLOTS) {
      const l = this.idx.get(s);
      if (!l || !l.length) continue;
      g.addGroup(all.length, l.length, SLOTS.indexOf(s));
      for (const i of l) all.push(i);
    }
    g.setIndex(all);
    angleWeightedNormals(g);
    if (this.crease > 0) weldNormals(g, this.crease);
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  /**
   * Box with rolled edges: a rounded-rectangle section (corner radius r) extruded along z, its front
   * and back edges rolled with the same radius, so every edge catches a highlight instead of a
   * razor line. Axis-aligned; `rotY` turns it about its centre.
   */
  rbox(slot: Slot, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, r: number, rotY = 0) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    r = Math.max(0.0005, Math.min(r, hx * 0.95, hy * 0.95, hz * 0.95));
    const cs = 3, roll = 3;
    const cy0 = Math.cos(rotY), sy0 = Math.sin(rotY);
    const P = (x: number, y: number, z: number): V3 => [cx + x * cy0 + z * sy0, cy + y, cz - x * sy0 + z * cy0];
    const ring = (inset: number, z: number): V3[] => {
      const out: V3[] = [];
      const rr = Math.max(0.0002, r - inset), ax = hx - r, ay = hy - r;
      for (const [qx, qy, a0] of [[1, 1, 0], [-1, 1, 0.5], [-1, -1, 1], [1, -1, 1.5]] as const)
        for (let k = 0; k <= cs; k++) { const t = (a0 + (0.5 * k) / cs) * Math.PI; out.push(P(qx * ax + Math.cos(t) * rr, qy * ay + Math.sin(t) * rr, z)); }
      return out;
    };
    const rows: V3[][] = [];
    for (let k = roll; k >= 0; k--) { const a = (k / roll) * Math.PI / 2; rows.push(ring(r * (1 - Math.cos(a)), -hz + r * (1 - Math.sin(a)))); }
    for (let k = 0; k <= roll; k++) { const a = (k / roll) * Math.PI / 2; rows.push(ring(r * (1 - Math.cos(a)), hz - r * (1 - Math.sin(a)))); }
    this.grid(rows, slot, { closeJ: true, inside: [cx, cy, cz], smooth: false });
    const f = rows[0], bk = rows[rows.length - 1];
    this.cap(f, slot, P(0, 0, -1).map((v, i) => v - [cx, cy, cz][i]) as V3);
    this.cap(bk, slot, P(0, 0, 1).map((v, i) => v - [cx, cy, cz][i]) as V3);
  }
}

/**
 * Weld normals across coincident vertices of the same group (material slot) when they differ by
 * less than `deg`: separate grids that meet at a shallow angle shade as one surface.
 */
export function weldNormals(g: THREE.BufferGeometry, deg: number) {
  const pos = g.getAttribute('position') as THREE.BufferAttribute, nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  const P = pos.array as ArrayLike<number>, N = nrm.array as Float32Array;
  const slotOf = new Int16Array(pos.count).fill(-1);
  const I = g.index!.array as ArrayLike<number>;
  for (const grp of g.groups) for (let k = grp.start; k < grp.start + grp.count; k++) slotOf[I[k]] = grp.materialIndex ?? 0;
  const q = 1e4, buckets = new Map<string, number[]>();
  for (let i = 0; i < pos.count; i++) {
    if (slotOf[i] < 0) continue;
    const key = `${Math.round(P[i * 3] * q)},${Math.round(P[i * 3 + 1] * q)},${Math.round(P[i * 3 + 2] * q)},${slotOf[i]}`;
    let l = buckets.get(key); if (!l) buckets.set(key, (l = [])); l.push(i);
  }
  const cosT = Math.cos((deg * Math.PI) / 180);
  const src = Float32Array.from(N);
  for (const l of buckets.values()) {
    if (l.length < 2) continue;
    for (const i of l) {
      let x = 0, y = 0, z = 0;
      for (const j of l) {
        const d = src[i * 3] * src[j * 3] + src[i * 3 + 1] * src[j * 3 + 1] + src[i * 3 + 2] * src[j * 3 + 2];
        if (d >= cosT) { x += src[j * 3]; y += src[j * 3 + 1]; z += src[j * 3 + 2]; }
      }
      const len = Math.hypot(x, y, z) || 1;
      N[i * 3] = x / len; N[i * 3 + 1] = y / len; N[i * 3 + 2] = z / len;
    }
  }
  nrm.needsUpdate = true;
}

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function centroid(rows: V3[][]): V3 {
  let x = 0, y = 0, z = 0, n = 0;
  for (const r of rows) for (const p of r) { x += p[0]; y += p[1]; z += p[2]; n++; }
  return [x / n, y / n, z / n];
}
/** Piecewise-linear lookup in [[t, value], ...] (sorted by t). */
export function pw(pts: [number, number][], t: number): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
    const [t0, v0] = pts[i - 1], [t1, v1] = pts[i];
    return lerp(v0, v1, (t - t0) / (t1 - t0 || 1));
  }
  return pts[pts.length - 1][1];
}
export { rng } from './rng';

/**
 * Insert k points per span along a polyline with a chord-scaled Catmull-Rom (Hermite) curve.
 * Tangents are scaled by the span length relative to its neighbours, so a short span next to a
 * long one (a crease, a chamfer) neither bulges nor overshoots. Zero-length spans stay put.
 */
export function densify(p: V3[], k: number, closed: boolean): V3[] {
  const n = p.length;
  if (k <= 0 || n < 2) return p;
  const at = (i: number): V3 => {
    if (closed) return p[((i % n) + n) % n];
    if (i < 0) return sub(scale(p[0], 2), p[1]) as V3;
    if (i >= n) return sub(scale(p[n - 1], 2), p[n - 2]) as V3;
    return p[i];
  };
  const out: V3[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    out.push(p1);
    const d01 = dist(p0, p1), d12 = dist(p1, p2), d23 = dist(p2, p3);
    if (d12 < 1e-6) { for (let t = 1; t <= k; t++) out.push(p1); continue; }
    const m1 = scale(sub(p2, p0), d12 / Math.max(1e-6, d01 + d12));
    const m2 = scale(sub(p3, p1), d12 / Math.max(1e-6, d12 + d23));
    for (let t = 1; t <= k; t++) {
      const u = t / (k + 1), u2 = u * u, u3 = u2 * u;
      const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
      out.push([
        h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0],
        h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1],
        h00 * p1[2] + h10 * m1[2] + h01 * p2[2] + h11 * m2[2],
      ]);
    }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
}
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Vertex normals weighted by each triangle's corner angle (not its area). Loft stations are
 * unevenly spaced (1 cm next to 40 cm), and area weighting made a vertex's normal depend on its
 * neighbours' widths: alternating normals along the belt line read as vertical shading bands.
 * Angle weighting is independent of spacing and of the quad diagonal.
 */
/** Corner angle between two edges (module level: a closure per triangle was ~28 MB of churn per street fill). */
const ang = (dx: number, dy: number, dz: number, ex: number, ey: number, ez: number, la: number, lb: number) =>
  Math.acos(Math.max(-1, Math.min(1, (dx * ex + dy * ey + dz * ez) / (la * lb || 1))));
export function angleWeightedNormals(g: THREE.BufferGeometry) {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const idx = g.index;
  const n = new Float32Array(pos.count * 3);
  const P = pos.array as ArrayLike<number>;
  const tri = (ia: number, ib: number, ic: number) => {
    const ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2];
    const bx = P[ib * 3], by = P[ib * 3 + 1], bz = P[ib * 3 + 2];
    const cx = P[ic * 3], cy = P[ic * 3 + 1], cz = P[ic * 3 + 2];
    const e0x = bx - ax, e0y = by - ay, e0z = bz - az, e1x = cx - ax, e1y = cy - ay, e1z = cz - az, e2x = cx - bx, e2y = cy - by, e2z = cz - bz;
    let fx = e0y * e1z - e0z * e1y, fy = e0z * e1x - e0x * e1z, fz = e0x * e1y - e0y * e1x;
    const fl = Math.hypot(fx, fy, fz);
    if (fl < 1e-12) return;
    fx /= fl; fy /= fl; fz /= fl;
    const l0 = Math.hypot(e0x, e0y, e0z), l1 = Math.hypot(e1x, e1y, e1z), l2 = Math.hypot(e2x, e2y, e2z);
    const wa = ang(e0x, e0y, e0z, e1x, e1y, e1z, l0, l1);
    const wb = ang(-e0x, -e0y, -e0z, e2x, e2y, e2z, l0, l2);
    const wc = Math.PI - wa - wb;
    n[ia * 3] += fx * wa; n[ia * 3 + 1] += fy * wa; n[ia * 3 + 2] += fz * wa;
    n[ib * 3] += fx * wb; n[ib * 3 + 1] += fy * wb; n[ib * 3 + 2] += fz * wb;
    n[ic * 3] += fx * wc; n[ic * 3 + 1] += fy * wc; n[ic * 3 + 2] += fz * wc;
  };
  if (idx) { const I = idx.array as ArrayLike<number>; for (let k = 0; k < idx.count; k += 3) tri(I[k], I[k + 1], I[k + 2]); }
  else for (let k = 0; k < pos.count; k += 3) tri(k, k + 1, k + 2);
  for (let i = 0; i < pos.count; i++) {
    const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
    if (l > 1e-12) { n[i * 3] /= l; n[i * 3 + 1] /= l; n[i * 3 + 2] /= l; } else n[i * 3 + 1] = 1;
  }
  const attr = g.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (attr && attr.count === pos.count) { (attr.array as Float32Array).set(n); attr.needsUpdate = true; }
  else g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}

/**
 * Split an indexed, grouped geometry by triangle centroid: each triangle goes to the first region
 * whose test passes (cx, cy, cz, material index), else stays in `rest`. Outputs are compact
 * geometries with their own vertices, the same groups (material slots) and attributes.
 */
/** Moves the triangles `pick` chooses to another slot, in place (new index and groups; the vertices stay). */
export function reslot(g: THREE.BufferGeometry, to: Slot, pick: (cx: number, cy: number, cz: number, slot: number) => boolean) {
  const pos = g.getAttribute('position'), idx = g.index!, by = new Map<number, number[]>(), t = SLOTS.indexOf(to);
  for (const grp of g.groups) for (let k = grp.start; k < grp.start + grp.count; k += 3) {
    const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2), s = grp.materialIndex ?? 0;
    const o = pick((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3, s) ? t : s;
    let l = by.get(o); if (!l) by.set(o, (l = [])); l.push(a, b, c);
  }
  const ix: number[] = []; g.clearGroups();
  for (const s of [...by.keys()].sort((x, y) => x - y)) { const l = by.get(s)!; g.addGroup(ix.length, l.length, s); for (const v of l) ix.push(v); }
  g.setIndex(ix);
}

export function extractRegions(g: THREE.BufferGeometry, tests: ((cx: number, cy: number, cz: number, slot: number) => boolean)[]): { rest: THREE.BufferGeometry; parts: THREE.BufferGeometry[] } {
  const pos = g.getAttribute('position'), idx = g.index!;
  const buckets: Map<number, number[]>[] = [new Map(), ...tests.map(() => new Map<number, number[]>())]; // per output: slot -> indices
  for (const grp of g.groups) {
    const slot = grp.materialIndex ?? 0;
    for (let k = grp.start; k < grp.start + grp.count; k += 3) {
      const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2);
      const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      let out = 0;
      for (let t = 0; t < tests.length; t++) if (tests[t](cx, cy, cz, slot)) { out = t + 1; break; }
      let l = buckets[out].get(slot); if (!l) buckets[out].set(slot, (l = []));
      l.push(a, b, c);
    }
  }
  const make = (bk: Map<number, number[]>) => {
    const remap = new Int32Array(pos.count).fill(-1); // typed remap: a Map here was ~18 MB of churn per street fill
    const order: number[] = [];
    const ix: number[] = [];
    const ng = new THREE.BufferGeometry();
    for (const slot of [...bk.keys()].sort((x, y) => x - y)) {
      const start = ix.length;
      for (const v of bk.get(slot)!) { let r = remap[v]; if (r < 0) { r = order.length; remap[v] = r; order.push(v); } ix.push(r); }
      ng.addGroup(start, ix.length - start, slot);
    }
    for (const [name, attr] of Object.entries(g.attributes)) {
      const a = attr as THREE.BufferAttribute, n = a.itemSize, src = a.array as ArrayLike<number>;
      const arr = new Float32Array(order.length * n);
      order.forEach((v, i) => { for (let c = 0; c < n; c++) arr[i * n + c] = src[v * n + c]; });
      ng.setAttribute(name, new THREE.BufferAttribute(arr, n));
    }
    ng.setIndex(ix);
    ng.computeBoundingBox(); ng.computeBoundingSphere();
    return ng;
  };
  return { rest: make(buckets[0]), parts: buckets.slice(1).map(make) };
}

/** Append the reverse side of every triangle in the given slot (an inner skin, e.g. a lid's underside). */
export function withInnerSkin(g: THREE.BufferGeometry, slot: Slot, offset = 0.006, dir?: V3, opts: { skip?: Slot[]; rim?: Slot } = {}): THREE.BufferGeometry {
  const pos = g.getAttribute('position'), nrm = g.getAttribute('normal'), idx = g.index!;
  const n = pos.count;
  const P = new Float32Array(n * 6), N = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { P[i * 3 + c] = (pos.array as ArrayLike<number>)[i * 3 + c]; N[i * 3 + c] = (nrm.array as ArrayLike<number>)[i * 3 + c]; }
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
    // offset along a fixed direction when given: vertex normals tilt at creases and would push edges out
    const ox = dir ? -dir[0] : nx, oy = dir ? -dir[1] : ny, oz = dir ? -dir[2] : nz;
    P[(n + i) * 3] = pos.getX(i) - ox * offset; P[(n + i) * 3 + 1] = pos.getY(i) - oy * offset; P[(n + i) * 3 + 2] = pos.getZ(i) - oz * offset;
    if (dir) { N[(n + i) * 3] = -nx; N[(n + i) * 3 + 1] = -ny; N[(n + i) * 3 + 2] = -nz; continue; }
    P[(n + i) * 3] = pos.getX(i) - nx * offset; P[(n + i) * 3 + 1] = pos.getY(i) - ny * offset; P[(n + i) * 3 + 2] = pos.getZ(i) - nz * offset;
    N[(n + i) * 3] = -nx; N[(n + i) * 3 + 1] = -ny; N[(n + i) * 3 + 2] = -nz;
  }
  const ix: number[] = [], wallP: number[] = [], wallN: number[] = [], wallI: number[] = [];
  const out = new THREE.BufferGeometry();
  for (const grp of g.groups) { const start = ix.length; for (let k = grp.start; k < grp.start + grp.count; k++) ix.push(idx.getX(k)); out.addGroup(start, ix.length - start, grp.materialIndex); }
  // inner copy of every skinned triangle (reversed); glass etc. in opts.skip stays single-sided
  const skip = new Set((opts.skip ?? []).map((x) => SLOTS.indexOf(x)));
  const tris: number[] = [];
  for (const grp of g.groups) if (!skip.has(grp.materialIndex ?? 0)) for (let k = grp.start; k < grp.start + grp.count; k++) tris.push(idx.getX(k));
  const start = ix.length;
  for (let k = 0; k < tris.length; k += 3) ix.push(n + tris[k], n + tris[k + 2], n + tris[k + 1]);
  out.addGroup(start, ix.length - start, SLOTS.indexOf(slot));
  if (opts.rim) {
    // the panel's thickness: a wall along the boundary edges between the outer and inner skins.
    // Vertices are welded by position first (grids duplicate seams), so only true edges get a wall.
    const key = (i: number) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    const weld = new Map<string, number>(), wid = new Int32Array(n);
    for (let i = 0; i < n; i++) { const kk = key(i); let w = weld.get(kk); if (w === undefined) weld.set(kk, (w = i)); wid[i] = w; }
    const edges = new Map<string, { a: number; b: number; c: number }>();
    for (let k = 0; k < tris.length; k += 3) for (let e = 0; e < 3; e++) {
      const a = tris[k + e], b = tris[k + (e + 1) % 3], wa = wid[a], wb = wid[b];
      if (wa === wb) continue;
      const kk = wa < wb ? `${wa}_${wb}` : `${wb}_${wa}`;
      const ex = edges.get(kk);
      if (ex) ex.c++; else edges.set(kk, { a, b, c: 1 });
    }
    const rs = ix.length;
    // (corners of their own, facing off the edge: with the panel's normals the wall was lit like the panel's face)
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), at = (i: number, v: THREE.Vector3) => v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), o = new THREE.Vector3();
    for (const e of edges.values()) if (e.c === 1) {
      const q = [e.b, e.a, n + e.a, n + e.b], k = 2 * n + wallP.length / 3;
      at(q[0], o); at(q[1], ab).sub(o); at(q[2], ac).sub(o); ab.cross(ac).normalize();
      for (const i of q) { wallP.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); wallN.push(ab.x, ab.y, ab.z); wallI.push(i % n); }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    if (ix.length > rs) out.addGroup(rs, ix.length - rs, SLOTS.indexOf(opts.rim));
  }
  const W = wallI.length, join = (a: Float32Array, w: number[]) => { if (!W) return a; const r = new Float32Array(a.length + w.length); r.set(a); r.set(w, a.length); return r; };
  out.setAttribute('position', new THREE.BufferAttribute(join(P, wallP), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(join(N, wallN), 3));
  const uv = g.getAttribute('uv');
  if (uv) { const U = new Float32Array(n * 4); U.set(uv.array as ArrayLike<number>, 0); U.set(uv.array as ArrayLike<number>, n * 2); out.setAttribute('uv', new THREE.BufferAttribute(join(U, wallI.flatMap((i) => [uv.getX(i), uv.getY(i)])), 2)); }
  // one group per slot: the inner skin or the rim often shares a slot with the outer panel, and each group is a draw
  const bySlot = new Map<number, number[]>();
  for (const q of out.groups) { let l = bySlot.get(q.materialIndex ?? 0); if (!l) bySlot.set(q.materialIndex ?? 0, (l = [])); for (let k = q.start; k < q.start + q.count; k++) l.push(ix[k]); }
  out.clearGroups(); ix.length = 0;
  for (const [mi, l] of bySlot) { out.addGroup(ix.length, l.length, mi); for (const v of l) ix.push(v); }
  out.setIndex(ix);
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

/**
 * Split every triangle that crosses one of the given axis-aligned planes (axis 0 = x, 1 = y,
 * 2 = z, at value v), keeping both sides. Triangles that cross nothing keep their shared
 * vertices; cut pieces get new vertices with interpolated attributes. Used before extractRegions
 * so that a region boundary (a door seam) never drags a long triangle across it.
 */
/** An axis plane, or (`slant`) a plane along x through y * n[0] + z * n[1] = v, cutting only what lies past |x| > x and between z0 and z1. */
export type CutPlane = { axis: 0 | 1 | 2; v: number; slant?: { n: [number, number]; x: number; z0: number; z1: number } };
export function splitAtPlanes(g: THREE.BufferGeometry, planes: CutPlane[]): THREE.BufferGeometry {
  // typed, growable buffers and an allocation-free path for the triangles that cross no plane (nearly all): the old
  // version copied every attribute into plain arrays and built arrays per triangle (Low heap P0: 87 MB of churn)
  const names = Object.keys(g.attributes);
  const attrs = names.map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const sizes = attrs.map((a) => a.itemSize);
  const pk = names.indexOf('position');
  let count = (g.getAttribute('position') as THREE.BufferAttribute).count;
  let cap = Math.max(16, Math.ceil(count * 1.2));
  let data = attrs.map((a, k) => { const d = new Float64Array(cap * sizes[k]); d.set(a.array as ArrayLike<number>); return d; }); // doubles until the end, as before (same output bit for bit)
  const addLerp = (i: number, j: number, t: number) => {
    if (count >= cap) { cap *= 2; data = data.map((d, k) => { const n = new Float64Array(cap * sizes[k]); n.set(d); return n; }); }
    for (let k = 0; k < data.length; k++) {
      const D = data[k], sz = sizes[k];
      for (let c = 0; c < sz; c++) { const x = D[i * sz + c]; D[count * sz + c] = x + (D[j * sz + c] - x) * t; }
    }
    return count++;
  };
  const idx = g.index!;
  const I = idx.array as ArrayLike<number>;
  let ix = new Uint32Array(Math.max(16, Math.ceil(idx.count * 1.2))), n = 0;
  const push = (v: number) => { if (n >= ix.length) { const m = new Uint32Array(ix.length * 2); m.set(ix); ix = m; } ix[n++] = v; };
  const slanted = (pl: CutPlane, P: Float64Array, a: number, b: number, c: number) => {
    const S = pl.slant!, z = (i: number) => P[i * 3 + 2], x = (i: number) => Math.abs(P[i * 3]), D = (i: number) => P[i * 3 + 1] * S.n[0] + P[i * 3 + 2] * S.n[1] - pl.v;
    if (Math.max(z(a), z(b), z(c)) < S.z0 || Math.min(z(a), z(b), z(c)) > S.z1 || Math.max(x(a), x(b), x(c)) < S.x) return false;
    const d0 = D(a), d1 = D(b), d2 = D(c);
    return !((d0 >= -1e-6 && d1 >= -1e-6 && d2 >= -1e-6) || (d0 <= 1e-6 && d1 <= 1e-6 && d2 <= 1e-6));
  };
  const out = new THREE.BufferGeometry();
  for (const grp of g.groups) {
    const start = n;
    for (let k = grp.start; k < grp.start + grp.count; k += 3) {
      const i0 = I[k], i1 = I[k + 1], i2 = I[k + 2];
      let crosses = false;
      for (const pl of planes) {
        const P = data[pk], a0 = pl.axis;
        if (pl.slant) { if (slanted(pl, P, i0, i1, i2)) { crosses = true; break; } continue; }
        const d0 = P[i0 * 3 + a0] - pl.v, d1 = P[i1 * 3 + a0] - pl.v, d2 = P[i2 * 3 + a0] - pl.v;
        if (!((d0 >= -1e-6 && d1 >= -1e-6 && d2 >= -1e-6) || (d0 <= 1e-6 && d1 <= 1e-6 && d2 <= 1e-6))) { crosses = true; break; }
      }
      if (!crosses) { push(i0); push(i1); push(i2); continue; }
      let polys: number[][] = [[i0, i1, i2]];
      for (const pl of planes) {
        const next: number[][] = [], S = pl.slant;
        if (S && !slanted(pl, data[pk], i0, i1, i2)) continue;
        for (const poly of polys) {
          const d = poly.map((i) => (S ? data[pk][i * 3 + 1] * S.n[0] + data[pk][i * 3 + 2] * S.n[1] : data[pk][i * 3 + pl.axis]) - pl.v);
          if (d.every((x) => x >= -1e-6) || d.every((x) => x <= 1e-6)) { next.push(poly); continue; }
          const a: number[] = [], b: number[] = [];
          for (let e = 0; e < poly.length; e++) {
            const i = poly[e], j = poly[(e + 1) % poly.length], di = d[e], dj = d[(e + 1) % poly.length];
            if (di >= 0) a.push(i); if (di <= 0) b.push(i);
            if ((di > 0 && dj < 0) || (di < 0 && dj > 0)) { const v = addLerp(i, j, di / (di - dj)); a.push(v); b.push(v); }
          }
          if (a.length >= 3) next.push(a); if (b.length >= 3) next.push(b);
        }
        polys = next;
      }
      for (const p of polys) for (let t = 1; t + 1 < p.length; t++) { push(p[0]); push(p[t]); push(p[t + 1]); }
    }
    out.addGroup(start, n - start, grp.materialIndex);
  }
  names.forEach((nm, k) => out.setAttribute(nm, new THREE.BufferAttribute(new Float32Array(data[k].subarray(0, count * sizes[k])), sizes[k])));
  out.setIndex(new THREE.BufferAttribute(count > 65535 ? ix.slice(0, n) : new Uint16Array(ix.subarray(0, n)), 1));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

/** Vertex -> incident triangles (CSR), cached per geometry: for local normal updates after a dent. */
const adjacency = new WeakMap<THREE.BufferGeometry, { start: Uint32Array; tris: Uint32Array }>();
function vertexTriangles(g: THREE.BufferGeometry) {
  let a = adjacency.get(g);
  if (a) return a;
  const n = g.getAttribute('position').count, I = g.index!.array as ArrayLike<number>, nt = g.index!.count / 3;
  const count = new Uint32Array(n + 1);
  for (let k = 0; k < nt * 3; k++) count[I[k] + 1]++;
  for (let i = 0; i < n; i++) count[i + 1] += count[i];
  const fill = count.slice(0, n), tris = new Uint32Array(nt * 3);
  for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; tris[fill[v]++] = t; }
  a = { start: count, tris };
  adjacency.set(g, a);
  return a;
}

/**
 * Angle-weighted normals recomputed only where a dent moved vertices: the moved vertices and their
 * one-ring neighbours (whose incident faces changed). Same result as angleWeightedNormals on those
 * vertices, at a cost proportional to the dent, not the mesh. Indexed geometry only (else full).
 */
export function partialNormals(g: THREE.BufferGeometry, moved: ArrayLike<number>) {
  if (!g.index || moved.length === 0) { if (moved.length) angleWeightedNormals(g); return 0; }
  const P = g.getAttribute('position').array as ArrayLike<number>, I = g.index.array as ArrayLike<number>;
  const nAttr = g.getAttribute('normal') as THREE.BufferAttribute, N = nAttr.array as Float32Array;
  const { start, tris } = vertexTriangles(g);
  const affected = new Set<number>();
  for (let m = 0; m < moved.length; m++) {
    const v = moved[m]; affected.add(v);
    for (let k = start[v]; k < start[v + 1]; k++) { const t = tris[k]; affected.add(I[t * 3]); affected.add(I[t * 3 + 1]); affected.add(I[t * 3 + 2]); }
  }
  const ang = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz);
    return Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (la * lb || 1))));
  };
  for (const v of affected) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = start[v]; k < start[v + 1]; k++) {
      const t = tris[k], ia = I[t * 3], ib = I[t * 3 + 1], ic = I[t * 3 + 2];
      const e0x = P[ib * 3] - P[ia * 3], e0y = P[ib * 3 + 1] - P[ia * 3 + 1], e0z = P[ib * 3 + 2] - P[ia * 3 + 2];
      const e1x = P[ic * 3] - P[ia * 3], e1y = P[ic * 3 + 1] - P[ia * 3 + 1], e1z = P[ic * 3 + 2] - P[ia * 3 + 2];
      let fx = e0y * e1z - e0z * e1y, fy = e0z * e1x - e0x * e1z, fz = e0x * e1y - e0y * e1x;
      const fl = Math.hypot(fx, fy, fz); if (fl < 1e-12) continue;
      fx /= fl; fy /= fl; fz /= fl;
      // the corner angle at v
      const o = v === ia ? [ib, ic] : v === ib ? [ic, ia] : [ia, ib];
      const w = ang(P[o[0] * 3] - P[v * 3], P[o[0] * 3 + 1] - P[v * 3 + 1], P[o[0] * 3 + 2] - P[v * 3 + 2], P[o[1] * 3] - P[v * 3], P[o[1] * 3 + 1] - P[v * 3 + 1], P[o[1] * 3 + 2] - P[v * 3 + 2]);
      nx += fx * w; ny += fy * w; nz += fz * w;
    }
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-12) { N[v * 3] = nx / l; N[v * 3 + 1] = ny / l; N[v * 3 + 2] = nz / l; }
  }
  nAttr.needsUpdate = true;
  return affected.size;
}
