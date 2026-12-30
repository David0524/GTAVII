/**
 * The stagecraft behind the show windows: spotlights baked into the vertex colors (cone, distance, and the shadows the figures throw),
 * one curved-surface primitive for everything soft, and fibreglass store mannequins as they were made in 1974: one glossy color from head
 * to toe, molded hair, a seam at the neck and wrists, a chrome rod into the calf and a round steel base. Adult figures only.
 */
import type { Kit } from './kit';

export type V3 = [number, number, number];
export const M = 'globe' as const;
/** Show windows burn all day: uv.y of 10000 and up on 'globe' (exteriors 1's nodes.ts from 833f3064c on). Off until that file is in: the older one takes
 *  such a uv for a light box and shows it dull. */
export const SHOW_LIT: boolean = false;
export const MARK: number = SHOW_LIT ? 10000.5 : 0;
export const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1);
const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** a can: where it hangs, where it points, and how strong */
export interface Spot { p: V3; to: V3; e: number }
/** something that throws a shadow: an upright post with a radius */
export interface Post { x: number; z: number; r: number; y0: number; y1: number }

const WARM: V3 = [1, 0.88, 0.7], FILL: V3 = [0.8, 0.9, 1.05];

export class Stagecraft {
  spots: Spot[] = []; posts: Post[] = []; fill = 0.1;
  /** the box, for the dark that gathers in its corners */
  constructor(readonly k: Kit, readonly box: { s0: number; s1: number; y0: number; y1: number; d0: number; d1: number }) {}

  /** light arriving at a point: warm from the cans, a little cool fill, less of it in the corners */
  at(p: V3, n: V3, gloss = 0, skip: Post | null = null): [number, number, number, number] {
    let key = 0, shine = 0; const [px, py, pz] = p, [nx, ny, nz] = n;
    for (const s of this.spots) {
      const vx = s.p[0] - px, vy = s.p[1] - py, vz = s.p[2] - pz, nr = nx * vx + ny * vy + nz * vz; if (nr <= 0) continue;
      const r = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1, ax = s.to[0] - s.p[0], ay = s.to[1] - s.p[1], az = s.to[2] - s.p[2], cone = step(0.8, 0.965, -(vx * ax + vy * ay + vz * az) / (r * Math.sqrt(ax * ax + ay * ay + az * az))); if (cone <= 0) continue;
      let open = 1; const dd = vx * vx + vz * vz || 1;
      for (const q of this.posts) {
        if (q === skip) continue;
        const qx = q.x - px, qz = q.z - pz, t = Math.min(1, Math.max(0, (qx * vx + qz * vz) / dd)); if (t < 0.02) continue; const y = py + vy * t; if (y > q.y1 || y < q.y0) continue;
        const ex = vx * t - qx, ez = vz * t - qz, m = Math.sqrt(ex * ex + ez * ez); if (m < q.r * 1.45) open *= 0.12 + 0.88 * step(q.r * 0.55, q.r * 1.45, m);
      }
      const e = (s.e * cone * open) / (0.7 + r * r); key += (e * nr) / r;
      if (gloss) { const hx = vx / r, hy = vy / r + 0.05, hz = vz / r + 1, d = (nx * hx + ny * hy + nz * hz) / Math.sqrt(hx * hx + hy * hy + hz * hz); if (d > 0.7) shine += e * gloss * Math.pow(d, 26); }
    }
    const b = this.box, ao = 0.35 + 0.65 * step(0, 0.7, Math.min(p[0] - b.s0, b.s1 - p[0]) + 0.12) * step(0, 0.9, p[2] - b.d1 + 0.25), f = this.fill * ao * (0.75 + 0.25 * n[1]);
    return [WARM[0] * key + FILL[0] * f, WARM[1] * key + FILL[1] * f, WARM[2] * key + FILL[2] * f, shine];
  }
  /** one flat piece, each corner lit where it stands; left out when it faces away from the glass. `n` is the way it faces */
  face(pts: V3[], n: V3, c: V3, gloss = 0, skip: Post | null = null, ns?: V3[], ls?: [number, number, number, number][]) {
    const u = unit(n); if (u[2] < -0.3) return; // turned to the back wall: nobody on the sidewalk can see it
    // the stored normals look out through the glass: the light is baked, and real ones would catch the noon sun in white rims
    const k = this.k, L = ls ?? pts.map((p, i) => this.at(p, ns ? ns[i] : u, gloss, skip));
    k.lit(M, pts, pts.map((_, i) => { const m = ns ? ns[i] : u; return unit([m[0] * 0.25, m[1] * 0.12, 1]); }), L.map((l): V3 => [Math.min(1.35, c[0] * l[0] + l[3]), Math.min(1.35, c[1] * l[1] + l[3] * 0.93), Math.min(1.35, c[2] * l[2] + l[3] * 0.82)]), MARK);
  }
  /** a wall, floor or panel in a grid, so the pools of light and the shadows show on it */
  sheet(o: V3, a: V3, b: V3, na: number, nb: number, c: V3 | ((u: number, v: number) => V3)) {
    const n = unit(cross(a, b)), P = (u: number, v: number) => add(add(o, a, u), b, v);
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const u = i / na, v = j / nb, U = (i + 1) / na, V = (j + 1) / nb; this.face([P(u, v), P(U, v), P(U, V), P(u, V)], n, typeof c === 'function' ? c((u + U) / 2, (v + V) / 2) : c); }
  }
  /** a curved surface f(u, v), u and v from 0 to 1; it faces du x dv. `c` may color it patch by patch (stripes, prints) */
  surf(nu: number, nv: number, f: (u: number, v: number) => V3, c: V3 | ((i: number, j: number) => V3), o: { closed?: boolean; gloss?: number; skip?: Post | null; both?: boolean } = {}) {
    const P = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => f(i / nu, j / nv)));
    const N = P.map((row, i) => row.map((_, j) => {
      const a = i > 0 ? i - 1 : o.closed ? nu - 1 : 0, b = i < nu ? i + 1 : o.closed ? 1 : nu, n = cross(sub(P[b][j], P[a][j]), sub(row[Math.min(nv, j + 1)], row[Math.max(0, j - 1)]));
      if (Math.hypot(...n) > 1e-7) return unit(n); const m = j === 0 ? 1 : nv - 1; return unit(cross(sub(P[b][m], P[a][m]), sub(row[Math.min(nv, m + 1)], row[Math.max(0, m - 1)])));
    }));
    // every point is lit once, when the first patch that shows it asks
    const lamp: ([number, number, number, number] | undefined)[] = [], light = (a: number, b: number) => (lamp[a * (nv + 1) + b] ??= this.at(P[a][b], N[a][b], o.gloss ?? 0, o.skip ?? null));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const id: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], q = id.filter(([a, b], m) => { const [x, y] = id[(m + 3) % 4]; return Math.hypot(...sub(P[a][b], P[x][y])) > 1e-5; }); if (q.length < 3) continue;
      const pts = q.map(([a, b]) => P[a][b]), ns = q.map(([a, b]) => N[a][b]), n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), col = typeof c === 'function' ? c(i, j) : c;
      if (n[2] >= -0.3 * Math.hypot(...n)) this.face(pts, n, col, 0, null, ns, q.map(([a, b]) => light(a, b)));
      if (o.both) this.face([...pts].reverse(), mul(n, -1), mul(col, 0.7), 0, o.skip ?? null, [...ns].reverse().map((x) => mul(x, -1)));
    }
  }
  /** a tube through joints, its radius (and flatness) set at each; closed by pinching the end radii */
  tube(pts: V3[], r: (number | [number, number])[], c: V3 | ((i: number, j: number) => V3), seg: number, o: { gloss?: number; skip?: Post | null; side?: V3 } = {}) {
    const n = pts.length - 1, F = pts.map((_, i) => { const u = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), e = unit(cross(o.side ?? (Math.abs(u[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0]), u)); return [e, cross(u, e)] as const; });
    this.surf(seg, n, (a, v) => { const j = Math.round(v * n), w = a * Math.PI * 2, q = r[j], [x, y] = typeof q === 'number' ? [q, q] : q; return add(add(pts[j], F[j][0], Math.cos(w) * x), F[j][1], Math.sin(w) * y); }, c, { closed: true, ...o });
  }
  /** a plain box standing on y0: top, front and both ends */
  block(s0: number, s1: number, y0: number, y1: number, z0: number, z1: number, c: V3, gloss = 0) {
    this.face([[s0, y0, z1], [s1, y0, z1], [s1, y1, z1], [s0, y1, z1]], [0, 0, 1], c, gloss); this.face([[s0, y1, z1], [s1, y1, z1], [s1, y1, z0], [s0, y1, z0]], [0, 1, 0], c, gloss);
    this.face([[s0, y0, z0], [s0, y0, z1], [s0, y1, z1], [s0, y1, z0]], [-1, 0, 0], c, gloss); this.face([[s1, y0, z1], [s1, y0, z0], [s1, y1, z0], [s1, y1, z1]], [1, 0, 0], c, gloss);
  }
}

/** gloss fibreglass: eggshell white, ivory, bronze, near-black */
export const FINISH: V3[] = [[0.78, 0.76, 0.7], [0.68, 0.54, 0.4], [0.3, 0.16, 0.075], [0.09, 0.075, 0.07]];
const STEEL: V3 = [0.5, 0.52, 0.55];

export type Outfit = 'sundress' | 'maxi' | 'gown' | 'halter' | 'flares' | 'leisure' | 'dinner' | 'sportshirt';
export type Pose = 'hip' | 'stride' | 'turn' | 'lean';
export interface Figure { s: number; y: number; d: number; turn: number; outfit: Outfit; a: V3; b: V3; print?: V3; finish: V3; pose: Pose; fine: boolean; hat?: V3; /** one trouser leg cut short (Krumpette's irregulars) */ odd?: boolean }

/** height, half width, half depth, shift sideways, shift forward, sideways tilt */
type Ring = [number, number, number, number, number, number?];
type Arm = [V3, V3, V3];
/** how the figure stands: hip and chest shifted against each other, the head's turn, the feet, and both arms from the shoulder's own place */
const POSES: Record<Pose, { hip: number; tilt: number; chest: number; head: number; nod: number; feet: [V3, V3]; toes: [number, number]; arms: [Arm, Arm] }> = {
  hip: { hip: 0.055, tilt: -0.16, chest: -0.015, head: 0.55, nod: 0.02, feet: [[-0.15, 0, 0.13], [0.06, 0, -0.03]], toes: [-0.45, 0.15], arms: [[[0, 0, 0], [-0.09, -0.27, -0.03], [-0.15, -0.5, 0.1]], [[0, 0, 0], [0.19, -0.23, -0.07], [0.045, -0.4, 0.09]]] },
  stride: { hip: -0.03, tilt: 0.09, chest: 0.01, head: -0.6, nod: -0.01, feet: [[-0.07, 0, 0.2], [0.08, 0, -0.2]], toes: [-0.1, 0.25], arms: [[[0, 0, 0], [-0.07, -0.27, -0.11], [-0.09, -0.5, -0.07]], [[0, 0, 0], [0.07, -0.26, 0.08], [0.03, -0.41, 0.29]]] },
  turn: { hip: -0.05, tilt: 0.15, chest: 0.02, head: -0.75, nod: 0.03, feet: [[-0.06, 0, -0.02], [0.17, 0, 0.12]], toes: [-0.15, 0.6], arms: [[[0, 0, 0], [-0.2, -0.2, 0.0], [-0.23, -0.02, 0.19]], [[0, 0, 0], [0.08, -0.27, -0.04], [0.16, -0.49, 0.05]]] },
  lean: { hip: 0.04, tilt: -0.1, chest: -0.03, head: 0.35, nod: 0.05, feet: [[-0.17, 0, 0.05], [0.09, 0, -0.02]], toes: [-0.5, 0.25], arms: [[[0, 0, 0], [-0.17, -0.24, -0.08], [-0.04, -0.39, 0.1]], [[0, 0, 0], [0.17, -0.25, -0.05], [0.06, -0.41, 0.12]]] },
};

/** set a figure on the stage; its shadow post must already be in `st.posts` (pass it as `self`) */
export function mannequin(st: Stagecraft, m: Figure, self: Post | null) {
  const { outfit: o, fine, a, b, finish: skin } = m, P = POSES[m.pose], man = o === 'leisure' || o === 'dinner' || o === 'sportshirt', q = man ? 1.05 : 1.04 /* grown women, 1.77 m with the head: nobody on a stage may be taken for a child */, c = Math.cos(m.turn), sn = Math.sin(m.turn), N = fine ? 18 : 8, n = fine ? 9 : 4;
  /** plain windows: only the joints that shape the outline */
  const some = <T,>(a: T[], keep: number[]): T[] => (fine ? a : keep.map((i) => a[i]));
  const at = (x: number, h: number, z: number): V3 => [m.s + (x * c + z * sn) * q, m.y + h * q, m.d + (-x * sn + z * c) * q];
  const SK = { gloss: 0.9, skip: self }, CL = { gloss: 0, skip: self };
  /** a lathe-like body part, its section squarer than an ellipse when asked, with folds that deepen toward one end */
  const body = (rs: Ring[], col: V3 | ((i: number, j: number) => V3), seg = N, w: { gloss: number; skip: Post | null } = CL, fold?: { n: number; k: number; from: number; to: number }, twist = 0) => st.surf(seg, rs.length - 1, (u, v) => {
    const j = Math.round(v * (rs.length - 1)), [h, x, z, dx, dz, tl = 0] = rs[j], t = u * Math.PI * 2 + twist; let k = 1; if (fold) k += fold.k * Math.min(1, Math.max(0, (h - fold.from) / (fold.to - fold.from))) * Math.cos(fold.n * t + Math.sin(t * 2) * 0.6);
    const px = Math.sin(t) * x * k; return at(px + dx, h + px * tl, Math.cos(t) * z * k + dz);
  }, col, { closed: true, ...w });
  const hx = P.hip, cx = P.chest, T = P.tilt;
  // the stand: a steel base with a rolled edge and a rod up into the calf
  const bs = at(-0.02, 0, -0.02), rodTo = at(P.feet[1][0] * 0.9, 0.36, P.feet[1][2] - 0.05), base = fine ? 20 : 8;
  st.surf(base, 2, (u, v) => { const j = Math.round(v * 2), r = [0.2, 0.195, 0][j], h = [0, 0.014, 0.02][j]; return [bs[0] + Math.sin(u * 6.2832) * r, bs[1] + h, bs[2] + Math.cos(u * 6.2832) * r]; }, STEEL, { closed: true, gloss: 1.6, skip: self });
  st.tube([[rodTo[0], m.y, rodTo[2] - 0.06], rodTo], [0.009, 0.009], STEEL, fine ? 6 : 4, { gloss: 1.5, skip: self });

  // legs and feet
  const legs = ([-1, 1] as const).map((sd, i) => { const f = P.feet[i], hip: V3 = [hx + sd * 0.082, 0.9 + hx * sd * T, 0], ank: V3 = [f[0], 0.105, f[2]], kn: V3 = [(hip[0] * 0.48 + ank[0] * 0.52), 0.49, (hip[2] + ank[2]) / 2 + 0.035 + Math.max(0, f[2]) * 0.18]; return { hip, kn, ank, toe: P.toes[i] }; });
  const lerp = (p: V3, r: V3, t: number): V3 => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, p[2] + (r[2] - p[2]) * t], A = (p: V3) => at(...p), trousers = !['sundress', 'maxi', 'gown', 'halter'].includes(o);
  for (const g of legs) {
    if (trousers && m.odd && g === legs[1]) st.tube([g.kn, g.ank].map(A), [0.05, 0.031], skin, n, SK);
    if (trousers) { // cut close to the knee and flared over the shoe, a crease down the front
      const w = o === 'dinner' ? 0.085 : 0.128, x = lerp(g.kn, g.ank, 0.55), hem: V3 = m.odd && g === legs[1] ? lerp(g.kn, g.ank, 0.62) : [g.ank[0], 0.03, g.ank[2] + 0.012];
      const js: V3[] = some([g.hip, lerp(g.hip, g.kn, 0.5), g.kn, x, hem], [0, 2, 4]), rr: [number, number][] = some([[0.1, 0.112], [0.088, 0.095], [0.07, 0.076], [(w + 0.07) / 2, (w + 0.076) / 2], [w * 0.86, w * 1.12]] as [number, number][], [0, 2, 4]), nj = js.length - 1;
      st.surf(fine ? 14 : 7, nj, (u, v) => { const j = Math.round(v * nj), t = -u * Math.PI * 2, k = 1 + 0.09 * Math.pow(Math.max(0, Math.cos(t)), 8) + (fine && j > 1 ? 0.05 * Math.cos(t * 3 + j * 2) : 0); return at(js[j][0] + Math.sin(t) * rr[j][0] * k, js[j][1], js[j][2] + Math.cos(t) * rr[j][1] * k); }, b, { closed: true, ...CL });
    } else if (o !== 'maxi' && o !== 'gown') st.tube(some([g.hip, lerp(g.hip, g.kn, 0.55), g.kn, lerp(g.kn, g.ank, 0.32), g.ank], [1, 3, 4]).map(A), some([0.085, 0.072, 0.05, 0.053, 0.031], [1, 3, 4]), skin, n, SK);
    // the shoe: heel, ball, toe
    const tx = Math.sin(g.toe), tz = Math.cos(g.toe), F = (l: number, h: number): V3 => at(g.ank[0] + tx * l, h, g.ank[2] + tz * l), shoe: V3 = man ? (o === 'dinner' ? [0.03, 0.03, 0.035] : [0.2, 0.085, 0.035]) : mul(b, 0.8), hl = man ? 0.035 : 0.062;
    st.tube(some([F(-0.055, hl + 0.03), F(0.0, hl + 0.025), F(0.09, 0.04), F(0.16, 0.026), F(0.2, 0.022)], [1, 2, 4]), some<[number, number]>([[0.02, 0.03], [0.036, 0.04], [0.044, 0.028], [0.038, 0.02], [0.012, 0.01]], [1, 2, 4]), shoe, n, { gloss: 0.7, skip: self, side: [0, 1, 0] });
    if (fine) st.tube([F(-0.045, 0), F(-0.04, hl + 0.02)], [[0.024, 0.022], [0.028, 0.026]], mul(shoe, 0.7), 5, CL);
  }

  // the trunk, chest against hip
  if (trousers) body([[0.8, 0.09, 0.07, hx, 0, T], [0.86, 0.168, 0.12, hx, -0.002, T], [0.93, 0.168, 0.121, hx, -0.002, T], [0.99, 0.15, 0.112, hx * 0.8, 0, T * 0.7]], b);
  const sh = man ? 0.205 : 0.172, chest: Ring[] = man
    ? [[0.86, 0.168, 0.125, hx, 0, T], [1.0, 0.16, 0.118, hx * 0.6, 0.005, T * 0.6], [1.14, 0.172, 0.125, cx * 0.5, 0.008, 0], [1.28, 0.198, 0.138, cx, 0.012, -T * 0.4], [1.4, 0.192, 0.112, cx, 0, -T * 0.6], [1.46, 0.12, 0.075, cx, -0.008, -T * 0.4], [1.485, 0.058, 0.058, cx, -0.008]]
    : [[0.84, 0.17, 0.122, hx, -0.006, T], [0.94, 0.166, 0.12, hx, -0.004, T], [1.08, 0.112, 0.09, (hx + cx) / 2, 0.006, 0], [1.18, 0.128, 0.105, cx * 0.8, 0.02, -T * 0.3], [1.27, 0.148, 0.132, cx, 0.03, -T * 0.4], [1.36, 0.15, 0.1, cx, 0.012, -T * 0.6], [1.42, 0.135, 0.068, cx, 0, -T * 0.6], [1.455, 0.05, 0.05, cx, -0.005]];
  const grow = (rs: Ring[], g: number, from: number, to: number): Ring[] => rs.filter((r) => r[0] >= from && r[0] <= to).map(([h, x, z, ...r]) => [h, x + g, z + g, ...r]);
  const stripes = m.print, band = (_: number, j: number): V3 => (stripes && j % 2 ? stripes : a);
  if (!man) {
    const low = o === 'halter' || o === 'gown' ? 1.3 : o === 'flares' ? 1.43 : 1.37;
    body(grow(chest, 0, 1.17, 2), skin, N, SK);
    const top = grow(chest, 0.006, 0.8, low);
    if (o === 'flares') { // a knit top in stripes: the trunk cut into narrow hoops
      const rs: Ring[] = [], R = grow(chest, 0.016, 0.8, low), H = fine ? 13 : 5; for (let i = 0; i <= H; i++) { const h = 0.925 + ((low - 0.935) * i) / H, j = Math.max(0, R.findIndex((r) => r[0] >= h) - 1), p = R[j], z = R[Math.min(R.length - 1, j + 1)], t = Math.min(1, Math.max(0, (h - p[0]) / (z[0] - p[0] || 1))); rs.push([h, ...[1, 2, 3, 4, 5].map((e) => (p[e] ?? 0) + ((z[e] ?? 0) - (p[e] ?? 0)) * t)] as unknown as Ring); }
      body(rs, band);
    } else {
      body(top.filter((r) => r[0] > 1.05), a);
      // the skirt: gathered at the waist, folds deepening to the hem, swung toward the free leg
      const hem = o === 'sundress' || o === 'halter' ? 0.3 : 0.07 /* over the calf at least: a short flared skirt read as a girl's */, wide = o === 'gown' ? 0.23 : o === 'maxi' ? 0.3 : 0.215, sw = (P.feet[0][0] + P.feet[1][0]) / 2, rows = fine ? 6 : 2, rs: Ring[] = [];
      for (let i = 0; i <= rows; i++) { const t = i / rows, h = hem + (1.085 - hem) * t, w = 0.116 + (wide - 0.116) * Math.pow(1 - t, o === 'gown' ? 0.55 : 0.75); rs.push([h, w, w * (o === 'gown' ? 0.72 : 0.86), sw * 0.4 * (1 - t) + hx * (1 - Math.abs(2 * t - 1)) + ((hx + cx) / 2) * t, 0.03 * (1 - t), 0]); }
      const nf = o === 'gown' ? 7 : 9; body(rs, m.print ? (i, j) => (o === 'maxi' ? (j === 0 || (fine && j === 2) ? m.print! : a) : i % 4 < 2 ? a : m.print!) : a, fine ? nf * 4 : 12, CL, { n: fine ? nf : 4, k: o === 'gown' ? 0.09 : 0.13, from: 1.05, to: hem });
      if (hem > 0.2) body([[hem + 0.012, wide * 0.55, wide * 0.5, sw * 0.4, 0], [hem + 0.005, wide * 0.97, wide * 0.83, sw * 0.4, 0.03]], mul(a, 0.35), N);
      body([[1.066, 0.121, 0.1, (hx + cx) / 2, 0.006], [1.108, 0.119, 0.098, (hx + cx) / 2, 0.008]], b); // the sash
      if (o === 'halter' || o === 'gown') for (const x of [-1, 1]) st.tube([[x * 0.07 + cx, 1.29, 0.142], [x * 0.055 + cx, 1.4, 0.085], [x * 0.03 + cx, 1.47, -0.02]].map((p) => at(...(p as V3))), [[0.02, 0.008], [0.014, 0.007], [0.012, 0.006]], a, 5, CL);
      else for (const x of [-1, 1]) st.tube([[x * 0.09 + cx, 1.355, 0.105], [x * 0.095 + cx, 1.425, 0.05], [x * 0.09 + cx, 1.38, -0.06]].map((p) => at(...(p as V3))), [[0.012, 0.007], [0.012, 0.007], [0.012, 0.007]], a, 5, CL);
    }
  } else {
    const jacket = o !== 'sportshirt', g = jacket ? 0.017 : 0.008, lo = jacket ? 0.74 : 0.9; const rs = grow(chest, g, lo, 1.47); if (jacket) { rs.unshift([0.72, 0.236, 0.172, hx, 0.004, T]); rs[1] = [0.86, 0.212, 0.156, hx, 0, T]; } body(rs, a, N, CL, fine ? { n: 5, k: 0.02, from: 1.2, to: 0.7 } : undefined);
    if (o === 'sportshirt') body([[0.895, 0.171, 0.128, hx, 0, T], [0.935, 0.171, 0.128, hx, 0, T]], [0.12, 0.06, 0.03]); // the belt
    // what shows in the open front: shirt, long collar points, lapels, buttons, pocket flaps. Each rides just off the chest
    const F = (x: number, h: number, off: number): V3 => { let j = rs.findIndex((r) => r[0] >= h); if (j < 1) j = 1; const p = rs[j - 1], z = rs[j], t = Math.min(1, Math.max(0, (h - p[0]) / (z[0] - p[0]))), e = (i: number) => (p[i] ?? 0) + ((z[i] ?? 0) - (p[i] ?? 0)) * t; return at(x + e(3), h, e(4) + e(2) * Math.sqrt(Math.max(0.05, 1 - (x / e(1)) ** 2)) + off); };
    const flat = (pts: [number, number][], col: V3, off: number, gloss = 0) => { const p = pts.map(([x, h]) => F(x, h, off)), nn = cross(sub(p[1], p[0]), sub(p[2], p[0])); st.face(nn[0] * sn + nn[2] * c < 0 ? p.reverse() : p, [sn, 0.12, c], col, gloss, self); };
    const V0 = o === 'dinner' ? 1.08 : jacket ? 1.06 : 1.24, shirt: V3 = o === 'dinner' ? [0.76, 0.74, 0.7] : jacket ? (m.print ?? [0.62, 0.4, 0.2]) : mul(a, 0.55);
    for (const [h0, h1] of [[V0, (V0 + 1.44) / 2], [(V0 + 1.44) / 2, 1.44]]) { const w = (h: number) => 0.006 + ((h - V0) / (1.44 - V0)) * 0.075; flat([[-w(h0), h0], [w(h0), h0], [w(h1), h1], [-w(h1), h1]], shirt, 0.02); }
    if (jacket) {
      const lap = o === 'dinner' ? [0.025, 0.025, 0.03] as V3 : mul(a, 1.18), wl = 0.105;
      for (const x of [-1, 1]) {
        flat([[x * 0.004, V0], [x * (wl + 0.035), 1.315], [x * 0.066, 1.4]], lap, 0.034, o === 'dinner' ? 0.7 : 0); flat([[x * 0.06, 1.38], [x * (wl + 0.03), 1.33], [x * 0.118, 1.41], [x * 0.06, 1.455]], lap, 0.032, o === 'dinner' ? 0.7 : 0);
        if (o === 'leisure') { flat([[x * 0.012, 1.4], [x * 0.105, 1.34], [x * 0.07, 1.45]], shirt, 0.042); if (fine) for (const [h, w] of [[0.95, 0.055], [1.24, 0.045]]) flat([[x * 0.1 - w, h - 0.045], [x * 0.1 + w, h - 0.045], [x * 0.1 + w, h], [x * 0.1 - w, h]], mul(a, h > 1.1 ? 0.8 : 0.72), 0.012); }
      }
      for (const h of [V0 - 0.05, V0 - 0.15]) flat([[-0.011, h - 0.011], [0.011, h - 0.011], [0.011, h + 0.011], [-0.011, h + 0.011]], o === 'dinner' ? [0.03, 0.03, 0.03] : [0.62, 0.55, 0.42], 0.012, 1);
      flat([[-0.003, 0.75], [0.003, 0.75], [0.003, V0], [-0.003, V0]], mul(a, 0.4), 0.011);
      if (o === 'dinner') { for (const x of [-1, 1]) flat([[0, 1.425], [x * 0.062, 1.395], [x * 0.062, 1.465]], [0.03, 0.03, 0.035], 0.056, 0.6); flat([[0.09, 1.27], [0.14, 1.27], [0.13, 1.315], [0.1, 1.31]], [0.62, 0.05, 0.04], 0.045); }
    } else for (const x of [-1, 1]) { flat([[x * 0.01, 1.41], [x * 0.115, 1.33], [x * 0.075, 1.455]], mul(a, 1.25), 0.036); if (fine && x > 0) flat([[0.065, 1.2], [0.14, 1.2], [0.14, 1.29], [0.065, 1.29]], mul(a, 0.8), 0.01); }
  }

  // neck with its seam, head, molded hair
  const hd = P.head, hc = Math.cos(hd), hs = Math.sin(hd), nx = cx, H = (x: number, h: number, z: number): V3 => { const zz = z + (h - 1.6) * P.nod * 2; return at(nx + x * hc + zz * hs, h, -x * hs + zz * hc); };
  body([[1.43, 0.056, 0.056, nx, -0.006], [1.468, 0.05, 0.051, nx, -0.004], [1.472, 0.05, 0.051, nx, -0.004], [1.55, 0.046, 0.049, nx * 1, 0.002]], (_, j) => (j === 1 ? mul(skin, 0.18) : skin), n, SK);
  const HR: [number, number, number, number][] = [[1.525, 0.022, 0.026, 0.05], [1.545, 0.045, 0.058, 0.03], [1.585, 0.06, 0.078, 0.016], [1.63, 0.068, 0.088, 0.008], [1.67, 0.071, 0.093, 0.002], [1.715, 0.068, 0.09, -0.004], [1.755, 0.046, 0.062, -0.008], [1.772, 0, 0, -0.01]];
  const head = (rs: typeof HR, seg: number, col: V3, gl: number, face: boolean) => st.surf(seg, rs.length - 1, (u, v) => {
    const j = Math.round(v * (rs.length - 1)), [h, x, z, dz] = rs[j], t = (u * 2 - 1) * Math.PI, f = Math.max(0, Math.cos(t)); let k = 0;
    if (face) { k += 0.024 * Math.pow(f, 60) * (h > 1.6 && h < 1.65 ? 1 : h > 1.65 && h < 1.68 ? 0.45 : 0); k -= h > 1.65 && h < 1.68 ? 0.012 * Math.exp(-(((Math.abs(t) - 0.42) / 0.2) ** 2)) : 0; }
    return H(Math.sin(t) * x, h, Math.cos(t) * z + dz + k);
  }, col, { closed: true, gloss: gl, skip: self });
  head(some(HR, [0, 2, 4, 6, 7]), fine ? 20 : 8, skin, 1, fine);
  if (m.hat) { // a wide straw brim, dipped at the front
    const hat = m.hat; st.surf(fine ? 22 : 10, 1, (u, v) => { const t = u * Math.PI * 2, r = v < 0.5 ? 0.23 : 0.08; return H(Math.sin(t) * r, 1.725 - (v < 0.5 ? 0.03 + 0.018 * Math.cos(t * 2) : 0), Math.cos(t) * r * 1.08); }, hat, { closed: true, both: true, skip: self });
    head([[1.72, 0.082, 0.1, -0.004], [1.75, 0.08, 0.098, -0.004], [1.8, 0.072, 0.09, -0.004], [1.835, 0.045, 0.06, -0.004], [1.84, 0, 0, -0.004]], fine ? 16 : 8, hat, 0, false); head([[1.722, 0.085, 0.103, -0.004], [1.75, 0.083, 0.101, -0.004]], fine ? 16 : 8, b, 0, false);
  } else { // the molded hair is the figure's own color, a shade deeper, in long waves swept back from the brow
    const hair = mul(skin, man ? 0.62 : 0.72), low = man ? 1.6 : o === 'flares' ? 1.47 : 1.545, seg = fine ? 20 : 8, open = man ? 0.98 : 0.8;
    st.surf(seg, fine ? 5 : 3, (u, v) => { const j = fine ? Math.round(v * 5) : [0, 2, 4, 5][Math.round(v * 3)], t = open + u * (Math.PI * 2 - 2 * open), h = [low, 1.6, 1.665, 1.715, 1.765, 1.79][j] + (j < 2 && man ? 0.02 : 0), x = [0.066, 0.079, 0.083, 0.081, 0.056, 0][j], z = [0.07, 0.094, 0.104, 0.104, 0.075, 0][j], w = fine ? 0.004 * Math.cos(t * 9 + j) : 0; return H(Math.sin(t) * (x + w), h, Math.cos(t) * (z + w) - 0.008 - (j === 0 ? 0.012 : 0)); }, hair, { gloss: 0.6, skip: self });
    st.surf(fine ? 10 : 4, 2, (u, v) => { const j = Math.round(v * 2), t = -open + u * 2 * open, h = [1.708, 1.76, 1.79][j], x = [0.076, 0.056, 0][j], z = [0.1, 0.075, 0][j]; return H(Math.sin(t) * x, h + (j === 0 ? 0.012 * Math.sin(t * 1.4) : 0), Math.cos(t) * z - 0.004); }, hair, { gloss: 0.6, skip: self });
  }

  // arms and hands: sleeve, seam, a slim hand with the thumb apart
  ([-1, 1] as const).forEach((sd, i) => {
    const [, e, w] = P.arms[i], S0: V3 = [cx + sd * sh, 1.395 - sd * T * 0.1, 0], E = add(S0, e), W = add(S0, w), long = o === 'leisure' || o === 'dinner', short = o === 'sportshirt' || o === 'flares', r = man ? 1.18 : 1;
    const arm: V3[] = [add(S0, [-sd * 0.075, 0.012, 0]), add(S0, [-sd * 0.012, -0.012, 0]), lerp(S0, E, 0.24), lerp(S0, E, 0.6), E, lerp(E, W, 0.35), W], R = [0.03, 0.052, 0.05, 0.041, 0.036, 0.034, 0.023].map((x) => x * r), dir = unit(sub(W, E)), hand = (l: number): V3 => add(W, dir, l);
    if (long) { st.tube(some(arm, [0, 1, 4, 6]).map(A), some([0.04, 0.074, 0.07, 0.061, 0.056, 0.055, 0.048], [0, 1, 4, 6]), a, n, CL); st.tube([lerp(E, W, 0.93), hand(0.018)].map(A), [0.036, 0.034], o === 'dinner' ? [0.76, 0.74, 0.7] : m.print ?? a, n, CL); }
    else { st.tube(some(arm, [0, 1, 4, 6]).map(A), some(R, [0, 1, 4, 6]), skin, n, SK); if (short) st.tube(some([arm[0], arm[1], arm[2], lerp(S0, E, 0.68)], [0, 1, 3]).map(A), some([0.036 * r, 0.062 * r, 0.06 * r, 0.062 * r], [0, 1, 3]), a, n, CL); }
    if (fine) st.tube([hand(0.004), hand(0.012)].map(A), [0.0245 * r, 0.0245 * r], mul(skin, 0.2), n, CL);
    st.tube(some([hand(0.012), hand(0.055), hand(0.1), hand(0.15), hand(0.185)], [0, 2, 4]).map(A), some<[number, number]>([[0.016, 0.021], [0.015, 0.034], [0.013, 0.036], [0.009, 0.026], [0.003, 0.008]], [0, 2, 4]), skin, fine ? 8 : 4, SK);
    if (fine) st.tube([hand(0.035), add(hand(0.075), [-sd * 0.012, 0, 0.036]), add(hand(0.11), [-sd * 0.014, 0, 0.045])].map(A), [0.013, 0.01, 0.005], skin, 5, SK);
  });
}
