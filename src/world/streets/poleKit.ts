/**
 * Street poles as pure geometry: the street lamp, the vehicle signal, the pedestrian signal and the street-name sign
 * pole, each in three distance steps. A step is one indexed, vertex-colored BufferGeometry (position, normal, color), so
 * one shared material and one draw per step (streets/poleSet.ts refills the instances around the camera).
 *
 * Every model stands on y = 0 in the pole's own frame: the lamp's arm runs along -z, signal faces look along -z.
 * The light itself is not here: the lamp's refractor bowl (StreetLights) and the signal lenses (SignalHeads) are separate
 * draws, and the housings below are built around where those already sit.
 *
 * What the models follow:
 *  - lamp: the steel "octapole" the city put up from 1950 on, flanged and bolted down, with an access door in its base; by
 *    the 1960s with a plain mast (no support strut) and a cobra head (forgotten-ny.com, "Octapoles and Bells"). The cast-iron
 *    bishop's crook is left out on purpose: it is a much lower post with about a meter of reach and a hanging pendant, so
 *    it cannot hold a bowl 8.4 m up and 2.45 m out.
 *  - vehicle signal: post-mounted three-section 8 inch head. YELLOW housings, brackets and visors with black insides on a
 *    dark olive pole: that is the head in Documerica 554308 (Sixth Avenue and 47th Street, August 1973; in references/),
 *    (at Fifth, Broadway and 23rd olive ones: `darkHeads`), and yellow had been replacing the older olive heads since about 1965 (forgotten-ny.com, "Stoplight Classics").
 *  - pedestrian signal: a two-panel box, DONT WALK over WALK, behind an egg-crate visor, in the olive it was delivered in.
 *  - sign pole: a round post that ends under the two crossed name blades, with their frames.
 * Rust, chipped paint, grime at the foot and scraps of old paper are vertex color (no words, no brands).
 */
import * as THREE from 'three/webgpu';

type V3 = [number, number, number];
type RGB = [number, number, number];
type Paint = (p: V3) => RGB;
export type PoleStep = 'near' | 'mid' | 'far';
export type PoleSteps = Record<PoleStep, THREE.BufferGeometry>;

/** the lamp's bowl: height above the pole base and reach out over the road (StreetLights places the light there) */
export const HEAD_Y = 8.38, HEAD_OUT = 2.45;
/** lens heights and lens plane of the vehicle signal, panel heights and plane of the pedestrian signal (SignalHeads) */
export const LENS_Y = [4.17, 3.85, 3.53] as const, LENS_Z = -0.255, LENS_R = 0.1;
export const PANEL_Y = [2.8, 2.5] as const, PANEL_Z = -0.175, PANEL_W = 0.32, PANEL_H = 0.24;
/** the two name blades on a sign pole: center heights (upper along z, lower along x) and size (StreetFurniture) */
export const BLADE_Y = [3.25, 3.03] as const, BLADE_W = 0.95, BLADE_H = 0.21;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function hash3(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** smooth value noise, 0..1 */
function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const l = (j: number, k: number) => mix(hash3(xi, yi + j, zi + k), hash3(xi + 1, yi + j, zi + k), u);
  return mix(mix(l(0, 0), l(1, 0), v), mix(l(0, 1), l(1, 1), v), w);
}

const RUST: RGB = [0.098, 0.052, 0.032], PRIMER: RGB = [0.3, 0.28, 0.23], BLACK: RGB = [0.012, 0.012, 0.011];
const STEEL: RGB = [0.2, 0.21, 0.195], OLIVE: RGB = [0.085, 0.105, 0.075], YELLOW: RGB = [0.6, 0.33, 0.035], ZINC: RGB = [0.24, 0.24, 0.23];
const PAPER: RGB[] = [[0.46, 0.42, 0.33], [0.36, 0.33, 0.27], [0.4, 0.23, 0.14], [0.2, 0.25, 0.28]];

/** weathered paint: soot low down, runs down the height, chips showing primer, rust that gathers near the foot.
 *  `wear` 0 gives the plain mean color (the far step, whose few vertices would smear a detail over the whole pole). */
function weathered(base: RGB, wear: number, foot = 0.9): Paint {
  const mean: RGB = [base[0] * 0.9, base[1] * 0.885, base[2] * 0.87];
  return ([x, y, z]) => {
    if (wear <= 0) return mean;
    const low = 1 - smooth(0, foot, y);
    let c = mix3(base, [base[0] * 0.72, base[1] * 0.7, base[2] * 0.68], wear * noise(x * 14 + 3, y * 0.9, z * 14 + 7)); // runs
    c = mix3(c, PRIMER, 0.6 * wear * smooth(0.64, 0.74, noise(x * 21 + 40, y * 7, z * 21)));
    c = mix3(c, RUST, wear * 0.85 * smooth(0.7 - low * 0.2, 0.8 - low * 0.14, noise(x * 17, y * 5 + 11, z * 17 + 23)));
    const soot = 1 - 0.5 * low * wear; // street spray and dogs
    return [c[0] * soot, c[1] * soot, c[2] * soot * 0.98];
  };
}
const flat = (c: RGB): Paint => () => c;

class Mesher {
  p: number[] = []; n: number[] = []; c: number[] = []; idx: number[] = [];
  paint: Paint = flat([0.5, 0.5, 0.5]);
  get tris() { return this.idx.length / 3; }
  private vert(p: V3, n: V3) { this.p.push(...p); this.n.push(...n); this.c.push(...this.paint(p)); return this.p.length / 3 - 1; }

  /** flat polygon (convex, or star-shaped round its first point) facing `dir` (its winding is turned to match) */
  poly(pts: V3[], dir: V3) {
    let n: V3 = [0, 0, 0];
    for (let i = 1; i + 1 < pts.length; i++) { const k = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); n = [n[0] + k[0], n[1] + k[1], n[2] + k[2]]; }
    const l = Math.hypot(...n); if (l < 1e-12) return;
    const s = dot(n, dir) < 0 ? -1 : 1; n = [n[0] / l * s, n[1] / l * s, n[2] / l * s];
    const v = (s < 0 ? [pts[0], ...pts.slice(1).reverse()] : pts).map((q) => this.vert(q, n));
    for (let i = 1; i + 1 < v.length; i++) this.idx.push(v[0], v[i], v[i + 1]);
  }
  /** both sides of a thin sheet, each in its own paint */
  sheet(pts: V3[], dir: V3, front: Paint, back: Paint) {
    this.paint = front; this.poly(pts, dir); this.paint = back; this.poly(pts, [-dir[0], -dir[1], -dir[2]]);
  }
  /** a skin over rings of equal point count. `hard`: one flat face per quad (an octagonal pole, boxes); else smooth
   *  normals (bends, castings). `open`: the ring does not close; `inside`: facing the axis (a visor's inner face). */
  loft(rings: V3[][], o: { hard?: boolean; open?: boolean; inside?: boolean } = {}) {
    const m = rings[0].length, seg = o.open ? m - 1 : m, mid = rings.map((r) => r.reduce<V3>((a, q) => [a[0] + q[0] / m, a[1] + q[1] / m, a[2] + q[2] / m], [0, 0, 0]));
    // which way the winding faces, summed over the skin
    let out = 0;
    const quad = (k: number, i: number) => { const j = (i + 1) % m; return [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]] as [V3, V3, V3, V3]; };
    const normal = (q: V3[]) => cross(sub(q[2], q[0]), sub(q[3], q[1]));
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) {
      const q = quad(k, i), c: V3 = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, (q[0][2] + q[2][2]) / 2];
      const a: V3 = [(mid[k][0] + mid[k + 1][0]) / 2, (mid[k][1] + mid[k + 1][1]) / 2, (mid[k][2] + mid[k + 1][2]) / 2];
      out += dot(normal(q), sub(c, a));
    }
    const s = (out < 0) !== !!o.inside ? -1 : 1;
    if (o.hard) {
      for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) { const q = quad(k, i), n = normal(q); this.poly(q, [n[0] * s, n[1] * s, n[2] * s]); }
      return;
    }
    const N = rings.map((r) => r.map((): V3 => [0, 0, 0]));
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) {
      const j = (i + 1) % m, n = normal(quad(k, i));
      for (const [a, b] of [[k, i], [k, j], [k + 1, j], [k + 1, i]]) { const t = N[a][b]; t[0] += n[0] * s; t[1] += n[1] * s; t[2] += n[2] * s; }
    }
    const v = rings.map((r, k) => r.map((q, i) => { const l = Math.hypot(...N[k][i]) || 1; return this.vert(q, [N[k][i][0] / l, N[k][i][1] / l, N[k][i][2] / l]); }));
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) {
      const j = (i + 1) % m, [a, b, c, d] = [v[k][i], v[k][j], v[k + 1][j], v[k + 1][i]];
      if (s > 0) this.idx.push(a, b, c, a, c, d); else this.idx.push(a, c, b, a, d, c);
    }
  }
  /** closes a loft with a smooth cone to `tip` */
  tip(ring: V3[], tip: V3) { this.loft([ring, ring.map(() => tip)]); this.dropEmpty(ring.length); }
  /** a cone's quads each hold one empty triangle: take them out of the last `quads` */
  private dropEmpty(quads: number) {
    const from = this.idx.length - quads * 6, keep: number[] = [];
    const at = (i: number): V3 => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]];
    for (let i = from; i < this.idx.length; i += 3) { const [a, b, c] = [this.idx[i], this.idx[i + 1], this.idx[i + 2]]; if (Math.hypot(...cross(sub(at(b), at(a)), sub(at(c), at(a)))) > 1e-10) keep.push(a, b, c); }
    this.idx.length = from; this.idx.push(...keep);
  }
  /** axis-aligned box; `skip` names faces nobody can see */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = '') {
    const f = (k: string, pts: V3[], d: V3) => { if (!skip.includes(k)) this.poly(pts, d); };
    f('b', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]); f('t', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
    f('l', [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]); f('r', [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
    f('f', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]); f('k', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  }
  finish(name: string): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.name = name;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/** horizontal ring; corners sit half a step off the axes, so an octagon shows a flat to the road and to the sidewalk */
const ringY = (y: number, r: number, seg: number, cx = 0, cz = 0): V3[] => Array.from({ length: seg }, (_, i): V3 => { const a = ((i + 0.5) / seg) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
const disc = (m: Mesher, y: number, r: number, seg: number, cx = 0, cz = 0) => m.poly(ringY(y, r, seg, cx, cz), [0, 1, 0]);
/** the same ring with every flat split in `cols`, for paint detail on flat faces */
function splitRing(y: number, r: number, seg: number, cols: number): V3[] {
  const c = ringY(y, r, seg), out: V3[] = [];
  c.forEach((a, i) => { const b = c[(i + 1) % seg]; for (let k = 0; k < cols; k++) out.push([mix(a[0], b[0], k / cols), y, mix(a[2], b[2], k / cols)]); });
  return out;
}
/** a point on flat `k` (its normal at angle k/seg of a turn from +x toward +z), `u` across it, `off` in front of it */
function onFlat(k: number, seg: number, u: number, y: number, r: number, off: number): V3 {
  const a = (k / seg) * Math.PI * 2, d = r * Math.cos(Math.PI / seg) + off;
  return [Math.cos(a) * d - Math.sin(a) * u, y, Math.sin(a) * d + Math.cos(a) * u];
}
const flatDir = (k: number, seg: number): V3 => [Math.cos((k / seg) * Math.PI * 2), 0, Math.sin((k / seg) * Math.PI * 2)];
/** a torn scrap of old paper on a flat; mid distance: its plain rectangle */
function scrap(m: Mesher, k: number, seg: number, r: (y: number) => number, y0: number, y1: number, w: number, color: RGB, torn: boolean, seed: number) {
  const h = (i: number) => hash3(seed, i, 77), off = torn ? 0.0025 : 0.006, pts: V3[] = [];
  const at = (u: number, y: number) => pts.push(onFlat(k, seg, u, y, r(y), off));
  if (!torn) { at(-w * 0.45, y0); at(w * 0.45, y0); at(w * 0.45, y1); at(-w * 0.45, y1); } else {
    const n = 16, cy = (y0 + y1) / 2; at(0, cy);
    for (let j = 0; j <= n; j++) { // a fan round the middle, a squarish outline with bitten edges
      const i = j % n;
      const a = ((i + 0.3 * h(i)) / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (i % 4 === 2 ? 0.95 : 0.5 + 0.5 * Math.sqrt(h(i + 20))) / Math.max(Math.abs(c), Math.abs(s));
      at((c * q * w) / 2, cy + (s * q * (y1 - y0)) / 2);
    }
  }
  m.paint = ([x, y, z]) => { const t = 0.75 + 0.35 * noise(x * 40, y * 25, z * 40); return [color[0] * t, color[1] * t, color[2] * t]; };
  m.poly(pts, flatDir(k, seg));
}
function boltNut(m: Mesher, x: number, z: number, y: number, r = 0.022) {
  m.paint = flat([0.12, 0.075, 0.05]);
  m.loft([ringY(y, r, 6, x, z), ringY(y + 0.03, r, 6, x, z)], { hard: true }); disc(m, y + 0.03, r, 6, x, z);
  m.loft([ringY(y + 0.03, r * 0.45, 5, x, z), ringY(y + 0.06, r * 0.45, 5, x, z)]); disc(m, y + 0.06, r * 0.45, 5, x, z);
}

// ------------------------------------------------------------------------------------------------- street lamp

const POLE_TOP = 8.08, lampR = (y: number) => mix(0.122, 0.075, y / POLE_TOP);
/** the mast's center line, from the pole top to the back of the head (a cubic curve in the y-z plane) */
function mast(t: number): V3 {
  const B = [[8.0, 0], [8.48, -0.1], [8.69, -0.95], [8.575, -2.06]], s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  return [0, w.reduce((a, k, i) => a + k * B[i][0], 0), w.reduce((a, k, i) => a + k * B[i][1], 0)];
}
function mastRings(n: number, seg: number, from = 0): V3[][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = mix(from, 1, i / n), c = mast(t), a = mast(Math.max(0, t - 0.01)), b = mast(Math.min(1, t + 0.01)), l = Math.hypot(b[1] - a[1], b[2] - a[2]), ty = (b[1] - a[1]) / l, tz = (b[2] - a[2]) / l, r = mix(0.062, 0.046, t);
    return Array.from({ length: seg }, (_, k): V3 => { const q = ((k + 0.5) / seg) * Math.PI * 2, x = Math.cos(q) * r, s = Math.sin(q) * r; return [x, c[1] - tz * s, c[2] + ty * s]; });
  });
}
/** the cobra head's cross-sections, back to front: [z, half width, bottom, top]. The underside is flat at the bowl's rim */
const HEAD: [number, number, number, number][] = [
  [-1.97, 0.05, 8.53, 8.632], [-2.05, 0.066, 8.512, 8.64], [-2.12, 0.108, 8.49, 8.642], [-2.2, 0.15, 8.478, 8.64], [-2.32, 0.182, 8.474, 8.632], [-2.45, 0.198, 8.473, 8.618],
  [-2.58, 0.198, 8.473, 8.602], [-2.7, 0.182, 8.473, 8.58], [-2.79, 0.148, 8.474, 8.556], [-2.85, 0.1, 8.477, 8.532], [-2.882, 0.05, 8.483, 8.512]];
const headRing = ([z, w, yb, yt]: [number, number, number, number], seg: number): V3[] => {
  const ys = mix(yb, yt, 0.34);
  return Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return s >= 0 ? [w * c, ys + (yt - ys) * s, z] : [w * Math.sign(c) * Math.pow(Math.abs(c), 0.7), ys - (ys - yb) * Math.pow(-s, 0.6), z]; });
};
const HEAD_TIP: V3 = [0, 8.497, -2.892];
const ellipse = (y: number, a: number, b: number, seg: number): V3[] => Array.from({ length: seg }, (_, i): V3 => { const t = (i / seg) * Math.PI * 2; return [Math.cos(t) * a, y, -HEAD_OUT + Math.sin(t) * b]; });
const SCRAPS: [number, number, number, number, number][] = [[1, 1.28, 1.56, 0.08, 0], [2, 1.42, 1.7, 0.085, 1], [6, 1.5, 1.66, 0.07, 2], [4, 1.12, 1.24, 0.06, 3]]; // flat, y0, y1, width, paper
/** paint on the head: the same steel, sooty on top, no foot grime up there */
const headPaint = (wear: number): Paint => { const w = weathered(ZINC, wear * 0.7, 0.01); return (p) => { const c = w(p), k = 1 - 0.25 * wear * smooth(8.55, 8.64, p[1]); return [c[0] * k, c[1] * k, c[2] * k]; }; };

function lampNear() {
  const m = new Mesher(), S = 8;
  const paint = weathered(STEEL, 1);
  // anchor plate, bolted down
  m.paint = weathered([0.12, 0.12, 0.11], 1); m.box(-0.19, 0.19, 0, 0.028, -0.19, 0.19, 'b');
  for (const x of [-0.158, 0.158]) for (const z of [-0.158, 0.158]) boltNut(m, x, z, 0.028);
  // the tapered base casting with its shoulder
  m.paint = paint;
  m.loft([0.028, 0.09, 0.2, 0.32, 0.44, 0.52].map((y) => splitRing(y, mix(0.192, 0.158, y / 0.52), S, 2)), { hard: true });
  m.loft([ringY(0.52, 0.158, S), ringY(0.555, 0.15, S), ringY(0.585, 0.128, S)], { hard: true });
  m.loft([ringY(0.585, 0.128, S), ringY(0.63, 0.128, S)], { hard: true }); m.poly(ringY(0.63, 0.128, S), [0, 1, 0]);
  // access door on the sidewalk side: a dark joint, the plate, two screws
  const baseR = (y: number) => mix(0.192, 0.158, y / 0.52), door = (u: number, a: number, b: number, off: number) => [onFlat(2, S, -u, a, baseR(a), off), onFlat(2, S, u, a, baseR(a), off), onFlat(2, S, u, b, baseR(b), off), onFlat(2, S, -u, b, baseR(b), off)];
  m.paint = flat(BLACK); m.poly(door(0.056, 0.13, 0.43, 0.0015), flatDir(2, S));
  m.paint = weathered([0.15, 0.155, 0.14], 1); m.loft([door(0.05, 0.137, 0.423, 0.0015), door(0.047, 0.14, 0.42, 0.009)], { hard: true }); m.poly(door(0.047, 0.14, 0.42, 0.009), flatDir(2, S));
  m.paint = flat([0.1, 0.06, 0.04]);
  for (const y of [0.165, 0.395]) m.poly(Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return onFlat(2, S, Math.cos(a) * 0.009, y + Math.sin(a) * 0.009, baseR(y), 0.011); }), flatDir(2, S));
  // the octagonal shaft: close rings where people see the paint, wide ones above
  m.paint = paint;
  const low: number[] = []; for (let y = 0.6; y < 2.45; y += 0.115) low.push(y);
  m.loft(low.map((y) => splitRing(y, lampR(y), S, 2)), { hard: true });
  const up = [low[low.length - 1], 2.9, 3.5, 4.2, 4.9, 5.6, 6.3, 7, 7.6, POLE_TOP - 0.06];
  m.loft(up.map((y) => ringY(y, lampR(y), S)), { hard: true });
  SCRAPS.forEach(([k, a, b, w, c], i) => scrap(m, k, S, lampR, a, b, w, PAPER[c], true, i + 5));
  // a banding strap at sign height, the clamp under the mast
  m.paint = flat([0.2, 0.2, 0.19]); m.loft([2.62, 2.64].map((y) => ringY(y, lampR(y) + 0.003, S)), { hard: true });
  m.paint = weathered(ZINC, 0.8, 0.01);
  for (const y of [7.62, 7.86]) { const r = lampR(y) + 0.011; m.loft([ringY(y, r - 0.01, S), ringY(y + 0.006, r, S), ringY(y + 0.05, r, S), ringY(y + 0.056, r - 0.01, S)], { hard: true }); }
  m.loft([ringY(POLE_TOP - 0.06, 0.075, S), ringY(POLE_TOP, 0.077, S), ringY(POLE_TOP + 0.05, 0.058, S)]);
  // the mast
  m.paint = weathered(STEEL, 0.8, 0.01); m.loft(mastRings(18, 10, 0.04));
  // the head: slip fitter, housing, the door frame round the bowl, a latch, the photocell on its socket
  m.paint = headPaint(1);
  const SEG = 22, rings = HEAD.map((h) => headRing(h, SEG));
  m.loft(rings); m.tip(rings[rings.length - 1], HEAD_TIP); m.poly(rings[0], [0, 0, 1]);
  m.paint = flat([0.2, 0.2, 0.19]);
  const outer = ellipse(8.476, 0.182, 0.38, 28), inner = ellipse(8.462, 0.166, 0.361, 28), lip = ellipse(8.462, 0.18, 0.378, 28);
  m.loft([outer, lip], { hard: false });
  for (let i = 0; i < 28; i++) { const j = (i + 1) % 28; m.poly([lip[i], lip[j], inner[j], inner[i]], [0, -1, 0]); }
  m.box(-0.018, 0.018, 8.455, 8.485, -2.85, -2.822);
  m.paint = flat([0.045, 0.05, 0.055]); m.loft([ringY(8.62, 0.036, 10, 0, -2.3), ringY(8.69, 0.034, 10, 0, -2.3), ringY(8.7, 0.026, 10, 0, -2.3)]); disc(m, 8.7, 0.026, 10, 0, -2.3);
  return m.finish('lamp:near');
}
function lampMid() {
  const m = new Mesher(), S = 8;
  m.paint = weathered(STEEL, 0.7);
  m.box(-0.19, 0.19, 0, 0.028, -0.19, 0.19, 'b');
  m.loft([ringY(0.028, 0.19, S), ringY(0.52, 0.158, S), ringY(0.585, 0.12, S)], { hard: true });
  m.loft([0.585, 1.6, 4.2, POLE_TOP].map((y) => ringY(y, lampR(y), S)), { hard: true }); disc(m, POLE_TOP, 0.075, S);
  SCRAPS.slice(0, 3).forEach(([k, a, b, w, c]) => scrap(m, k, S, lampR, a, b, w, PAPER[c], false, 0));
  m.paint = weathered(STEEL, 0.6, 0.01); m.loft(mastRings(7, 5, 0.04));
  m.paint = headPaint(0.7);
  const rings = [0, 2, 4, 6, 8, 9].map((i) => headRing(HEAD[i], 8)); m.loft(rings); m.tip(rings[rings.length - 1], HEAD_TIP);
  m.paint = flat([0.045, 0.05, 0.055]); m.loft([ringY(8.62, 0.036, 4, 0, -2.3), ringY(8.7, 0.034, 4, 0, -2.3)], { hard: true }); disc(m, 8.7, 0.034, 4, 0, -2.3);
  return m.finish('lamp:mid');
}
function lampFar() {
  const m = new Mesher();
  m.paint = weathered(STEEL, 0); m.loft([ringY(0, 0.135, 5), ringY(POLE_TOP, 0.075, 5)]);
  m.loft(mastRings(3, 3, 0.04));
  m.paint = weathered(ZINC, 0);
  const mid: V3[] = [[0.2, 8.53, -2.42], [0, 8.635, -2.32], [-0.2, 8.53, -2.42], [0, 8.473, -2.45]];
  m.tip(mid, [0, 8.575, -1.97]); m.tip(mid, HEAD_TIP);
  return m.finish('lamp:far');
}

// ---------------------------------------------------------------------------------------------- vehicle signal

const vehR = (y: number) => mix(0.105, 0.08, y / 4.4);
const HX = 0.17, SEC = 0.158, BODY_F = -0.235, DOOR_F = -0.25, BODY_K = -0.09;
/** a rectangle with cut corners in the x-y plane */
const chamfered = (hx: number, y0: number, y1: number, z: number, c: number): V3[] => [[hx - c, y0, z], [hx, y0 + c, z], [hx, y1 - c, z], [hx - c, y1, z], [-hx + c, y1, z], [-hx, y1 - c, z], [-hx, y0 + c, z], [-hx + c, y0, z]];
/** the cap over a lens: open below, longer at the top. `t` 0..1 round the arc */
function visorRings(y: number, seg: number, r = 0.113): V3[][] {
  const at = (z: (t: number) => number) => Array.from({ length: seg + 1 }, (_, i): V3 => { const t = i / seg, a = mix(-0.62, Math.PI + 0.62, t); return [Math.cos(a) * r, y + Math.sin(a) * r - (z(t) < DOOR_F - 0.01 ? 0.012 : 0), z(t)]; });
  return [at(() => DOOR_F), at((t) => DOOR_F - mix(0.09, 0.205, Math.pow(Math.sin(Math.PI * t), 0.8)))];
}
/** the heads' paint while a signal is being built */
let HEAD_PAINT = YELLOW;
const housing = (wear: number) => weathered(HEAD_PAINT, wear * 0.55, 0.01);

function headNear(m: Mesher) {
  // three sections: body, door, hinge lugs, the dark dish round the lens, the visor
  for (const y of LENS_Y) {
    m.paint = housing(1);
    const back = chamfered(HX, y - SEC, y + SEC, BODY_K, 0.025), front = chamfered(HX, y - SEC, y + SEC, BODY_F, 0.018);
    m.loft([back, front], { hard: true }); m.poly(back, [0, 0, 1]); m.poly(front, [0, 0, -1]);
    const d0 = chamfered(HX - 0.01, y - SEC + 0.008, y + SEC - 0.008, BODY_F, 0.018), d1 = chamfered(HX - 0.016, y - SEC + 0.013, y + SEC - 0.013, DOOR_F, 0.018);
    m.loft([d0, d1], { hard: true }); m.poly(d1, [0, 0, -1]);
    for (const s of [-1, 1]) for (const h of [-0.1, 0.1]) m.box(s < 0 ? -HX - 0.014 : HX - 0.002, s < 0 ? -HX + 0.002 : HX + 0.014, y + h - 0.014, y + h + 0.014, -0.246, -0.215, s < 0 ? 'r' : 'l');
    m.paint = flat(BLACK);
    const circ = (r: number) => Array.from({ length: 16 }, (_, i): V3 => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * r, y + Math.sin(a) * r, DOOR_F - 0.002]; }), a = circ(0.092), b = circ(0.113);
    for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; m.poly([a[i], a[j], b[j], b[i]], [0, 0, -1]); }
    const v = visorRings(y, 12); m.paint = housing(1); m.loft(v, { open: true }); m.paint = flat(BLACK); m.loft(v.map((r) => r.map(([x, q, z]): V3 => [x * 0.985, y + (q - y) * 0.985, z])), { open: true, inside: true });
  }
}
function headMid(m: Mesher) {
  for (const y of LENS_Y) {
    m.paint = housing(0.6); m.box(-HX, HX, y - 0.16, y + 0.16, DOOR_F, BODY_K, y === LENS_Y[0] ? 'b' : y === LENS_Y[2] ? 't' : 'bt');
    const v = visorRings(y, 6); m.loft(v, { open: true }); m.paint = flat(BLACK); m.loft(v, { open: true, inside: true });
  }
}
function headFar(m: Mesher) {
  m.paint = weathered(HEAD_PAINT, 0); m.box(-HX, HX, LENS_Y[2] - SEC, LENS_Y[0] + SEC, DOOR_F, BODY_K, 'bt');
  // one gabled hood per lens, dark underneath
  for (const y of LENS_Y) {
    const top: V3[] = [[0, y + 0.12, DOOR_F], [0, y + 0.11, DOOR_F - 0.2]];
    for (const s of [-1, 1]) m.sheet([top[0], top[1], [s * 0.12, y - 0.03, DOOR_F - 0.08], [s * 0.12, y - 0.03, DOOR_F]], [s, 0.8, 0], weathered(HEAD_PAINT, 0), flat(BLACK));
  }
}
function vehicleNear() {
  const m = new Mesher(), S = 10, olive = weathered(OLIVE, 1);
  // cast foot, bolted
  m.paint = olive;
  m.loft([ringY(0, 0.17, S), ringY(0.035, 0.17, S)]); m.loft([ringY(0.035, 0.17, S), ringY(0.05, 0.158, S), ringY(0.1, 0.13, S), ringY(0.26, 0.113, S), ringY(0.28, 0.104, S)]);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; m.paint = flat([0.1, 0.06, 0.04]); m.loft([ringY(0.03, 0.016, 5, Math.cos(a) * 0.145, Math.sin(a) * 0.145), ringY(0.075, 0.016, 5, Math.cos(a) * 0.145, Math.sin(a) * 0.145)], { hard: true }); disc(m, 0.075, 0.016, 5, Math.cos(a) * 0.145, Math.sin(a) * 0.145); }
  m.paint = olive; m.loft([0.26, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.4, 3.2, 4.4].map((y) => ringY(y, vehR(y), S)));
  m.loft([ringY(4.4, 0.08, S), ringY(4.43, 0.07, S)]); m.tip(ringY(4.43, 0.07, S), [0, 4.455, 0]);
  // hand hole on the back, two scraps of paper
  const cover = (u: number, a: number, b: number, off: number) => [onFlat(2, 8, -u, a, vehR(a) * 1.05, off), onFlat(2, 8, u, a, vehR(a) * 1.05, off), onFlat(2, 8, u, b, vehR(b) * 1.05, off), onFlat(2, 8, -u, b, vehR(b) * 1.05, off)];
  m.loft([cover(0.036, 0.42, 0.6, -0.012), cover(0.033, 0.425, 0.595, 0.012)], { hard: true }); m.poly(cover(0.033, 0.425, 0.595, 0.012), flatDir(2, 8));
  scrap(m, 0, S, vehR, 1.42, 1.6, 0.062, PAPER[0], true, 31); scrap(m, 4, S, vehR, 1.3, 1.42, 0.056, PAPER[2], true, 32);
  headNear(m);
  // brackets: pipe elbows from the head back to clamps on the pole
  m.paint = housing(1);
  for (const [y0, y1] of [[4.325, 4.372], [3.375, 3.322]]) {
    const el: V3[] = [[0, y0, -0.165], [0, mix(y0, y1, 0.7), -0.165], [0, y1, -0.145], [0, y1, -0.07]];
    m.loft(el.map((c, i) => Array.from({ length: 7 }, (_, k): V3 => { const a = (k / 7) * Math.PI * 2, up = i < 2 ? 0 : 1, s = Math.sin(a) * 0.024; return [Math.cos(a) * 0.024, c[1] + (up ? s : 0), c[2] + (up ? 0 : s * Math.sign(y1 - y0))]; })));
    const r = vehR(y1) + 0.012; m.loft([ringY(y1 - 0.03, r - 0.012, S), ringY(y1 - 0.028, r, S), ringY(y1 + 0.028, r, S), ringY(y1 + 0.03, r - 0.012, S)], { hard: true });
  }
  return m.finish('signal:near');
}
function vehicleMid() {
  const m = new Mesher(), S = 7;
  m.paint = weathered(OLIVE, 0.7);
  m.loft([ringY(0, 0.17, S), ringY(0.05, 0.16, S), ringY(0.26, 0.11, S)]); m.loft([0.26, 1.3, 4.4].map((y) => ringY(y, vehR(y), S))); m.tip(ringY(4.4, 0.08, S), [0, 4.45, 0]);
  scrap(m, 0, S, vehR, 1.42, 1.6, 0.062, PAPER[0], false, 0);
  headMid(m);
  m.paint = housing(0.6); m.box(-0.024, 0.024, 4.328, 4.396, -0.18, -0.07); m.box(-0.024, 0.024, 3.298, 3.372, -0.18, -0.07);
  return m.finish('signal:mid');
}
function vehicleFar() {
  const m = new Mesher();
  m.paint = weathered(OLIVE, 0); m.loft([ringY(0, 0.12, 4), ringY(4.43, 0.08, 4)]);
  headFar(m);
  return m.finish('signal:far');
}

// ------------------------------------------------------------------------------------------- pedestrian signal

const pedR = (y: number) => mix(0.068, 0.052, y / 2.34);
const PB = { x: 0.2, y0: 2.345, y1: 2.955, z0: -0.17, z1: 0.05 };
/** the egg crate in front of one panel: a frame and thin black slats, open to the viewer straight ahead */
function crate(m: Mesher, y: number, cols: number, rows: number, outside: Paint) {
  const w = PANEL_W / 2 + 0.008, h = PANEL_H / 2 + 0.008, z0 = PB.z0, z1 = -0.212, dark = flat([0.02, 0.021, 0.019]);
  for (const s of [-1, 1]) {
    m.sheet([[s * w, y - h, z0], [s * w, y + h, z0], [s * w, y + h, z1], [s * w, y - h, z1]], [s, 0, 0], outside, dark);
    m.sheet([[-w, y + s * h, z0], [w, y + s * h, z0], [w, y + s * h, z1], [-w, y + s * h, z1]], [0, s, 0], outside, dark);
  }
  const za = PANEL_Z - 0.006, zb = z1 + 0.004;
  for (let i = 1; i < cols; i++) { const x = mix(-w, w, i / cols); m.sheet([[x, y - h, za], [x, y + h, za], [x, y + h, zb], [x, y - h, zb]], [1, 0, 0], dark, dark); }
  for (let i = 1; i < rows; i++) { const q = mix(y - h, y + h, i / rows); m.sheet([[-w, q, za], [w, q, za], [w, q, zb], [-w, q, zb]], [0, 1, 0], dark, dark); }
}
function pedNear() {
  const m = new Mesher(), S = 8, olive = weathered(OLIVE, 1);
  m.paint = olive;
  m.loft([ringY(0, 0.125, S), ringY(0.025, 0.125, S)], { hard: true }); m.loft([ringY(0.025, 0.125, S), ringY(0.045, 0.1, S), ringY(0.14, 0.078, S), ringY(0.16, 0.067, S)]);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, x = Math.cos(a) * 0.106, z = Math.sin(a) * 0.106; m.paint = flat([0.1, 0.06, 0.04]); m.loft([ringY(0.02, 0.011, 5, x, z), ringY(0.05, 0.011, 5, x, z)], { hard: true }); disc(m, 0.05, 0.011, 5, x, z); }
  m.paint = olive; m.loft([0.14, 0.35, 0.6, 0.9, 1.2, 1.5, 1.9, 2.3].map((y) => ringY(y, pedR(y), S)));
  scrap(m, 2, S, pedR, 1.25, 1.4, 0.038, PAPER[1], true, 41);
  m.paint = weathered(OLIVE, 0.6, 0.01);
  m.loft([ringY(2.26, 0.062, S), ringY(2.265, 0.072, S), ringY(2.32, 0.072, S), ringY(PB.y0, 0.09, S)]);
  const back = chamfered(PB.x, PB.y0, PB.y1, PB.z1, 0.03), front = chamfered(PB.x, PB.y0, PB.y1, PB.z0, 0.02);
  m.loft([back, front], { hard: true }); m.poly(back, [0, 0, 1]); m.poly(front, [0, 0, -1]);
  m.box(-0.012, 0.012, 2.64, 2.66, PB.z0 - 0.012, PB.z0, 'k'); for (const y of [2.45, 2.85]) m.box(PB.x - 0.002, PB.x + 0.012, y - 0.03, y + 0.03, -0.15, -0.11, 'l');
  for (const y of PANEL_Y) crate(m, y, 7, 5, weathered(OLIVE, 0.6, 0.01));
  return m.finish('ped:near');
}
function pedMid() {
  const m = new Mesher(), S = 6;
  m.paint = weathered(OLIVE, 0.7); m.loft([ringY(0, 0.125, S), ringY(0.04, 0.105, S), ringY(0.15, 0.068, S)]); m.loft([0.15, 0.9, PB.y0].map((y) => ringY(y, pedR(y), S)));
  scrap(m, 2, 8, pedR, 1.25, 1.4, 0.038, PAPER[1], false, 0);
  m.paint = weathered(OLIVE, 0.5, 0.01); m.box(-PB.x, PB.x, PB.y0, PB.y1, PB.z0, PB.z1);
  for (const y of PANEL_Y) crate(m, y, 4, 4, weathered(OLIVE, 0.5, 0.01));
  return m.finish('ped:mid');
}
function pedFar() {
  const m = new Mesher(); m.paint = weathered(OLIVE, 0);
  m.loft([ringY(0, 0.075, 4), ringY(PB.y0, 0.055, 4)]); m.box(-PB.x, PB.x, PB.y0, PB.y1, PB.z0, PB.z1);
  return m.finish('ped:far');
}

// ---------------------------------------------------------------------------------------------- name-sign pole

const signR = (y: number) => mix(0.05, 0.041, y / 2.9), SIGN_TOP = 2.9;
function signNear() {
  const m = new Mesher(), S = 8;
  m.paint = weathered([0.2, 0.19, 0.17], 0.8, 0.05); m.loft([ringY(0, 0.105, S), ringY(0.012, 0.098, S)]); disc(m, 0.012, 0.098, S); // the mortar it was set in
  m.paint = weathered(OLIVE, 1); m.loft([0.01, 0.12, 0.3, 0.5, 0.75, 1, 1.25, 1.5, 1.8, 2.3, SIGN_TOP].map((y) => ringY(y, signR(y), S)));
  scrap(m, 1, S, signR, 1.36, 1.52, 0.03, PAPER[0], true, 51); scrap(m, 5, S, signR, 1.2, 1.28, 0.028, PAPER[2], true, 52);
  // cast cap and saddles; the extruded frame round each blade
  m.paint = weathered(ZINC, 0.8, 0.01);
  m.loft([ringY(2.8, 0.044, S), ringY(2.805, 0.054, S), ringY(2.88, 0.054, S), ringY(2.905, 0.034, S)]); disc(m, 2.905, 0.034, S);
  m.box(-0.07, 0.07, 2.9, 2.934, -0.012, 0.012); m.box(-0.02, 0.02, 3.126, 3.154, -0.02, 0.02);
  const t = 0.005, w = BLADE_W / 2, h = BLADE_H / 2, e = 0.009;
  BLADE_Y.forEach((y, k) => {
    const bar = (s0: number, s1: number, y0: number, y1: number) => (k === 0 ? m.box(-t, t, y0, y1, s0, s1) : m.box(s0, s1, y0, y1, -t, t));
    bar(-w - e / 2, w + e / 2, y + h - e / 2, y + h + e / 2); bar(-w - e / 2, w + e / 2, y - h - e / 2, y - h + e / 2);
    bar(-w - e / 2, -w + e / 2, y - h, y + h); bar(w - e / 2, w + e / 2, y - h, y + h);
  });
  return m.finish('sign:near');
}
function signMid() {
  const m = new Mesher(), S = 6;
  m.paint = weathered(OLIVE, 0.7); m.loft([0, 0.4, 1.4, SIGN_TOP].map((y) => ringY(y, signR(y), S)));
  scrap(m, 1, 8, signR, 1.36, 1.52, 0.03, PAPER[0], false, 0);
  m.paint = weathered(ZINC, 0.5, 0.01); m.loft([ringY(2.8, 0.054, S), ringY(2.905, 0.05, S)]); disc(m, 2.905, 0.05, S); m.box(-0.02, 0.02, 3.126, 3.154, -0.02, 0.02); m.box(-0.07, 0.07, 2.9, 2.934, -0.012, 0.012);
  return m.finish('sign:mid');
}
function signFar() {
  const m = new Mesher(); m.paint = weathered(OLIVE, 0); m.loft([ringY(0, 0.052, 4), ringY(2.93, 0.043, 4)]); m.box(-0.02, 0.02, 3.126, 3.154, -0.02, 0.02);
  return m.finish('sign:far');
}

/** One bowl position for every lamp model, so the light never moves with the model. */
export const buildLampPole = (): PoleSteps => ({ near: lampNear(), mid: lampMid(), far: lampFar() });
/** `dark`: the older olive heads, as they hang at Fifth, Broadway and 23rd in the photograph of 1974 (docs/research/buildings/LEAD_VIEW.md, section 1) */
export const buildVehicleSignal = (dark = false): PoleSteps => { HEAD_PAINT = dark ? OLIVE : YELLOW; try { return { near: vehicleNear(), mid: vehicleMid(), far: vehicleFar() }; } finally { HEAD_PAINT = YELLOW; } };
/** the long thin arm over the road with a second head at its end (the same photograph): from two thirds up a taller pole, bent out, held by two wires. `side` 1 toward +x. The head hangs `ARM_OUT` out and `ARM_UP` above the one on the pole */
export const ARM_OUT = 5, ARM_UP = 1.3;
export function buildSignalArm(side: 1 | -1): PoleSteps {
  const PATH: V3[] = [[0, 5.02, 0], [0.35, 5.3, 0], [0.95, 5.56, 0], [2, 5.75, 0], [3.4, 5.86, 0], [ARM_OUT + 0.12, 5.9, 0]], tube = (m: Mesher, pts: V3[], r0: number, r1: number, seg: number) => m.loft(pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = mix(r0, r1, i / (pts.length - 1)); return Array.from({ length: seg }, (_, k): V3 => { const g = (k / seg) * Math.PI * 2, u = Math.cos(g) * r; return [side * (p[0] - ((b[1] - a[1]) / l) * u), p[1] + ((b[0] - a[0]) / l) * u, p[2] + Math.sin(g) * r]; }); }));
  const step = (name: PoleStep, seg: number, wire: number, head: (m: Mesher) => void) => {
    const m = new Mesher(), olive = weathered(OLIVE, name === 'near' ? 1 : name === 'mid' ? 0.7 : 0); HEAD_PAINT = OLIVE;
    try { head(m); for (let i = 0; i < m.p.length; i += 3) { m.p[i] += side * ARM_OUT; m.p[i + 1] += ARM_UP; } } finally { HEAD_PAINT = YELLOW; }
    m.paint = olive; m.loft([4.38, 5.6, 6.75].map((y) => ringY(y, mix(0.08, 0.062, (y - 4.38) / 2.37), seg))); m.tip(ringY(6.75, 0.062, seg), [0, 6.82, 0]); tube(m, PATH, 0.046, 0.03, Math.max(4, seg - 2));
    const hx = side * ARM_OUT, z = (BODY_F + BODY_K) / 2; m.box(hx - 0.02, hx + 0.02, LENS_Y[0] + ARM_UP + SEC - 0.01, 5.93, z - 0.02, z + 0.02); m.box(hx - 0.02, hx + 0.02, 5.87, 5.92, z, 0.02);
    m.paint = flat([0.05, 0.05, 0.048]); if (wire) for (const [x, y] of [[2.3, 5.8], [4.6, 5.9]]) tube(m, [[0.05, 6.68, 0], [x, y, 0]], wire, wire, 3);
    return m.finish(`signalArm:${name}`);
  };
  return { near: step('near', 10, 0.0055, headNear), mid: step('mid', 7, 0 /* a wire a pixel thin breaks into dots */, headMid), far: step('far', 4, 0, headFar) };
}
export const darkHeads = (x: number, z: number) => Math.hypot(x + 3, z + 32) < 48;
export const buildPedSignal = (): PoleSteps => ({ near: pedNear(), mid: pedMid(), far: pedFar() });
export const buildSignPole = (): PoleSteps => ({ near: signNear(), mid: signMid(), far: signFar() });

let material: THREE.MeshStandardMaterial | null = null;
/** the one material of every pole and step (paint is vertex color) */
export function poleMaterial() { return (material ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.2 }), { name: 'streetPoles' })); }
