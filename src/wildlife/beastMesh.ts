/**
 * Four-legged animals of the street and park (vegetation stream, 2026-12-30): gray squirrel, brown rat, alley cat, mixed-breed dog, built at three
 * levels. Model space: meters, y up, facing -z, feet at 0, standing. The shader (Beasts.ts) moves it by these:
 *   aLeg   x: place in the trot, 0 or 0.5 (0 for all else) · y, z: the hip it swings from · w: how far down the leg (0 body .. 1 paw)
 *   aFur   x: which shell of fur, 0 skin .. 1 tips · y: length of the hair here (m)
 *   aPart  x: neck (0 trunk .. 1 head) · y: along the tail (0 .. 1) · z: skin, 0 coat 1 pale underside 2 nose, eye and claw 3 bare skin 4 cat's eye 5 hound's ear 6 whisker · w: side, -1 .. 1
 */
import * as THREE from 'three/webgpu';

export type Species = 'squirrel' | 'rat' | 'cat' | 'dog';
type P3 = [number, number, number];
interface Leg { x: number; pts: [y: number, z: number, side: number, deep: number][] }
interface Plan {
  /** rump to nose: height, place, half width, half height, neck */
  body: [y: number, z: number, rx: number, ry: number, neck: number][];
  front: Leg; back: Leg; paw: number;
  /** tail: height, place, half width, half height */
  tail: [y: number, z: number, rx: number, ry: number][]; bareTail?: boolean;
  /** hair: body, tail (m) */
  fur: [number, number];
  /** ears: foot (side, height, place), length, width, how far out they lean, droop */
  ear: { at: P3; h: number; w: number; out: number; droop?: boolean }; eye: { y: number; z: number; r: number }; nose: { y: number; z: number; r: number };
}
export const PLANS: Record<Species, Plan> = {
  squirrel: {
    body: [[0.05, 0.1, 0.004, 0.006, 0], [0.056, 0.09, 0.026, 0.03, 0], [0.07, 0.058, 0.042, 0.052, 0], [0.076, 0.02, 0.04, 0.05, 0], [0.076, -0.014, 0.034, 0.042, 0], [0.082, -0.04, 0.029, 0.036, 0.25], [0.093, -0.06, 0.0255, 0.03, 0.7], [0.101, -0.08, 0.0255, 0.0275, 1], [0.098, -0.099, 0.021, 0.022, 1], [0.091, -0.114, 0.0135, 0.0145, 1], [0.087, -0.124, 0.0075, 0.008, 1], [0.086, -0.128, 0.002, 0.002, 1]],
    front: { x: 0.021, pts: [[0.062, -0.036, 0.009, 0.014], [0.036, -0.026, 0.0065, 0.008], [0.016, -0.036, 0.0048, 0.005], [0.005, -0.044, 0.0048, 0.005]] }, back: { x: 0.03, pts: [[0.062, 0.056, 0.014, 0.031], [0.036, 0.034, 0.011, 0.018], [0.017, 0.06, 0.006, 0.007], [0.005, 0.046, 0.0055, 0.0065]] }, paw: 0.0068, fur: [0.006, 0.024],
    tail: [[0.056, 0.092, 0.008, 0.008], [0.07, 0.122, 0.014, 0.01], [0.112, 0.142, 0.02, 0.011], [0.16, 0.136, 0.022, 0.011], [0.202, 0.14, 0.021, 0.011], [0.232, 0.166, 0.016, 0.009], [0.232, 0.194, 0.007, 0.005]],
    ear: { at: [0.0155, 0.12, -0.073], h: 0.018, w: 0.015, out: 0.35 }, eye: { y: 0.104, z: -0.094, r: 0.0056 }, nose: { y: 0.0875, z: -0.127, r: 0.003 },
  },
  rat: {
    body: [[0.032, 0.102, 0.004, 0.005, 0], [0.037, 0.09, 0.021, 0.023, 0], [0.044, 0.05, 0.034, 0.037, 0], [0.043, 0.01, 0.031, 0.034, 0], [0.04, -0.03, 0.026, 0.028, 0.1], [0.041, -0.058, 0.021, 0.023, 0.6], [0.041, -0.082, 0.018, 0.0185, 1], [0.037, -0.104, 0.012, 0.0125, 1], [0.033, -0.122, 0.0065, 0.007, 1], [0.032, -0.13, 0.002, 0.002, 1]],
    front: { x: 0.019, pts: [[0.036, -0.045, 0.007, 0.011], [0.022, -0.038, 0.0045, 0.006], [0.011, -0.045, 0.0032, 0.0035], [0.004, -0.052, 0.003, 0.0035]] }, back: { x: 0.025, pts: [[0.04, 0.055, 0.011, 0.024], [0.024, 0.036, 0.0075, 0.012], [0.012, 0.06, 0.004, 0.005], [0.004, 0.047, 0.0035, 0.0045]] }, paw: 0.005, fur: [0.004, 0],
    tail: [[0.033, 0.098, 0.0055, 0.0055], [0.022, 0.135, 0.0045, 0.0045], [0.012, 0.185, 0.0035, 0.0035], [0.008, 0.24, 0.0025, 0.0025], [0.007, 0.285, 0.0012, 0.0012]], bareTail: true,
    ear: { at: [0.0125, 0.054, -0.076], h: 0.015, w: 0.016, out: 0.8 }, eye: { y: 0.044, z: -0.1, r: 0.0028 }, nose: { y: 0.0325, z: -0.129, r: 0.0025 },
  },
  cat: {
    body: [[0.222, 0.2, 0.008, 0.012, 0], [0.224, 0.187, 0.036, 0.044, 0], [0.222, 0.135, 0.05, 0.064, 0], [0.212, 0.05, 0.05, 0.061, 0], [0.208, -0.04, 0.05, 0.064, 0], [0.216, -0.115, 0.046, 0.063, 0.05], [0.244, -0.158, 0.04, 0.053, 0.4], [0.27, -0.188, 0.042, 0.047, 0.9], [0.284, -0.219, 0.051, 0.048, 1], [0.279, -0.25, 0.047, 0.042, 1], [0.266, -0.274, 0.03, 0.027, 1], [0.261, -0.288, 0.0185, 0.017, 1], [0.26, -0.294, 0.006, 0.006, 1]],
    front: { x: 0.035, pts: [[0.215, -0.11, 0.02, 0.034], [0.13, -0.095, 0.0145, 0.018], [0.05, -0.11, 0.011, 0.012], [0.01, -0.116, 0.011, 0.012]] }, back: { x: 0.036, pts: [[0.215, 0.13, 0.024, 0.052], [0.135, 0.1, 0.018, 0.031], [0.068, 0.155, 0.011, 0.0125], [0.01, 0.14, 0.011, 0.012]] }, paw: 0.0145, fur: [0.009, 0.009],
    tail: [[0.238, 0.192, 0.013, 0.013], [0.222, 0.25, 0.011, 0.011], [0.18, 0.305, 0.01, 0.01], [0.15, 0.36, 0.0095, 0.0095], [0.158, 0.415, 0.008, 0.008], [0.175, 0.44, 0.004, 0.004]],
    ear: { at: [0.029, 0.318, -0.212], h: 0.045, w: 0.042, out: 0.32 }, eye: { y: 0.285, z: -0.262, r: 0.0088 }, nose: { y: 0.266, z: -0.2925, r: 0.0046 },
  },
  dog: {
    body: [[0.468, 0.345, 0.012, 0.018, 0], [0.466, 0.32, 0.058, 0.07, 0], [0.464, 0.22, 0.078, 0.097, 0], [0.468, 0.1, 0.076, 0.09, 0], [0.446, -0.04, 0.09, 0.122, 0], [0.44, -0.15, 0.092, 0.134, 0], [0.476, -0.238, 0.08, 0.118, 0.1], [0.545, -0.3, 0.064, 0.088, 0.45], [0.612, -0.342, 0.057, 0.071, 0.85], [0.652, -0.38, 0.064, 0.063, 1], [0.655, -0.425, 0.062, 0.057, 1], [0.637, -0.463, 0.045, 0.046, 1], [0.623, -0.505, 0.034, 0.037, 1], [0.618, -0.55, 0.028, 0.031, 1], [0.619, -0.57, 0.018, 0.02, 1], [0.62, -0.577, 0.005, 0.006, 1]],
    front: { x: 0.066, pts: [[0.45, -0.17, 0.034, 0.068], [0.3, -0.145, 0.025, 0.035], [0.12, -0.165, 0.0185, 0.021], [0.016, -0.175, 0.0185, 0.021]] }, back: { x: 0.062, pts: [[0.45, 0.24, 0.04, 0.098], [0.3, 0.19, 0.031, 0.058], [0.155, 0.285, 0.0175, 0.023], [0.016, 0.26, 0.0185, 0.021]] }, paw: 0.027, fur: [0.012, 0.02],
    tail: [[0.5, 0.325, 0.024, 0.024], [0.52, 0.395, 0.021, 0.021], [0.53, 0.47, 0.019, 0.019], [0.555, 0.54, 0.014, 0.014], [0.59, 0.585, 0.005, 0.005]],
    ear: { at: [0.045, 0.7, -0.375], h: 0.115, w: 0.08, out: 0.4, droop: true }, eye: { y: 0.672, z: -0.45, r: 0.0082 }, nose: { y: 0.63, z: -0.571, r: 0.0125 },
  },
};
/** rings between rings, on a smooth curve through them */
const smooth = (R: number[][], n: number): number[][] => {
  const o: number[][] = []; for (let i = 0; i < R.length - 1; i++) { const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((v, j) => { const x = 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3); return j > 1 ? Math.max(Math.min(v, c[j]) * 0.9, x) : x; })); } }
  o.push(R[R.length - 1]); return o;
};

class B {
  p: number[] = []; leg: number[] = []; part: number[] = []; i: number[] = [];
  v(p: P3, leg: number[], part: number[]) { this.p.push(...p); this.leg.push(...leg); this.part.push(...part); return this.p.length / 3 - 1; }
  /** a tube through rings (middle, half width, half height), square to its path; skin(turn 0 top .. 1 bottom, ring) */
  tube(R: { c: P3; rx: number; ry: number; leg: number[]; neck: number; tail: number }[], seg: number, skin: (under: number, k: number) => number) {
    let prev: number[] = [];
    R.forEach((r, k) => {
      const a = R[Math.max(0, k - 1)].c, b = R[Math.min(R.length - 1, k + 1)].c, t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), side = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(side, t).normalize(); // never flipped, so that every ring winds the same way
      const row: number[] = []; for (let j = 0; j < seg; j++) { const w = (j / seg) * Math.PI * 2, x = Math.sin(w) * r.rx, h = Math.cos(w) * r.ry; row.push(this.v([r.c[0] + x, r.c[1] + up.y * h, r.c[2] + up.z * h], r.leg, [r.neck, r.tail, skin((1 - Math.cos(w)) / 2, k), Math.sin(w)])); }
      if (prev.length) for (let j = 0; j < seg; j++) { const m = (j + 1) % seg; this.i.push(prev[j], prev[m], row[j], prev[m], row[m], row[j]); }
      prev = row;
    });
  }
  ball(c: P3, r: P3, seg: number, leg: number[], part: number[]) { const g = new THREE.SphereGeometry(1, seg, Math.max(3, seg - 2)), P = g.attributes.position, s = this.p.length / 3; for (let k = 0; k < P.count; k++) this.v([c[0] + P.getX(k) * r[0], c[1] + P.getY(k) * r[1], c[2] + P.getZ(k) * r[2]], leg, part); for (const k of g.index!.array) this.i.push(s + k); }
  /** shells: copies of the whole skin that the shader lifts off it by the length of the hair, thinning out toward the tips */
  done(len: (part: number[], down: number) => number, shells: number) {
    const one = new THREE.BufferGeometry(); one.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); one.setIndex(this.i); one.computeVertexNormals(); const N = one.attributes.normal.array as ArrayLike<number>, n = this.p.length / 3, hair: number[] = []; for (let k = 0; k < n; k++) hair.push(len(this.part.slice(k * 4, k * 4 + 4), this.leg[k * 4 + 3]));
    const p: number[] = [], nn: number[] = [], leg: number[] = [], part: number[] = [], fur: number[] = [], ix: number[] = [];
    for (let s = 0; s <= shells; s++) { for (let k = 0; k < n; k++) { p.push(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]); nn.push(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); for (let j = 0; j < 4; j++) { leg.push(this.leg[k * 4 + j]); part.push(this.part[k * 4 + j]); } fur.push(shells ? s / shells : 0, hair[k]); }
      for (let t = 0; t < this.i.length; t += 3) if (!s || (hair[this.i[t]] && hair[this.i[t + 1]] && hair[this.i[t + 2]])) ix.push(this.i[t] + s * n, this.i[t + 1] + s * n, this.i[t + 2] + s * n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('aLeg', new THREE.Float32BufferAttribute(leg, 4)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4)); g.setAttribute('aFur', new THREE.Float32BufferAttribute(fur, 2)); g.setIndex(ix); return g;
  }
}
/** level 0: within arm's reach, furred if shells are asked for · 1: across the lawn · 2: a shape */
export function beastGeometry(sp: Species, level: 0 | 1 | 2, shells = 0): THREE.BufferGeometry {
  const P = PLANS[sp], b = new B(), seg = [18, 9, 5][level], sub = [4, 2, 1][level], none = [0, 0, 0, 0], thin = <T,>(R: T[]) => (level === 2 ? R.filter((_, k) => k % 2 === 0 || k === R.length - 1) : R), body = smooth(thin(P.body), sub);
  b.tube(body.map(([y, z, rx, ry, neck]) => ({ c: [0, y, z] as P3, rx, ry, leg: none, neck: Math.min(1, Math.max(0, neck)), tail: 0 })), seg, (u) => (u > 0.74 ? 1 : 0));
  /** half width of the head at a height and place, so that eyes sit in it */
  const wide = (y: number, z: number) => { const k = Math.max(1, P.body.findIndex((r) => r[1] <= z)), a = P.body[k - 1], c = P.body[k], t = (a[1] - z) / (a[1] - c[1]), m = (j: number) => a[j] + (c[j] - a[j]) * t; return m(2) * Math.sqrt(Math.max(0.05, 1 - ((y - m(0)) / m(3)) ** 2)); };
  for (const s of [1, -1]) for (const [L, back] of [[P.front, 0], [P.back, 1]] as const) {
    const hip = L.pts[0], trot = (s > 0) === !back ? 0.0001 : 0.5, at = (w: number) => [trot, hip[0], hip[1], w], top: number[] = [hip[0] + hip[3] * 0.85, hip[1] + (back ? 0.1 : 0.2) * hip[3], hip[2] * 0.25, hip[3] * 0.35];
    const pts = smooth([top, ...(level === 2 ? [L.pts[0], L.pts[1], L.pts[3]] : L.pts)], sub), W = (y: number) => Math.min(1, Math.max(0, (hip[0] - y) / hip[0]));
    b.tube(pts.map(([y, z, side, deep]) => ({ c: [s * L.x * (0.86 + 0.14 * W(y) + (y > hip[0] ? -0.25 * (y - hip[0]) / hip[3] : 0)), y, z] as P3, rx: side, ry: deep, leg: at(W(y)), neck: 0, tail: 0 })), Math.max(4, seg - 6), (_, k) => (sp === 'rat' && k > sub * 2.5 ? 3 : 0));
    if (level < 2) { const f = L.pts[3], w = P.paw; b.ball([s * L.x, w * 0.62, f[1] - w * 0.6], [w * 0.82, w * 0.62, w * 1.3], level ? 5 : 10, at(1), [0, 0, sp === 'rat' ? 3 : 0, 0]); if (!level) for (const e of [-1, 0, 1]) b.ball([s * L.x + e * w * 0.48, w * 0.42, f[1] - w * 1.65 + Math.abs(e) * w * 0.22], [w * 0.3, w * 0.4, w * 0.5], 6, at(1), [0, 0, sp === 'rat' ? 3 : 0, 0]); }
  }
  const T = smooth(thin(P.tail as number[][]), sub);
  b.tube(T.map(([y, z, rx, ry], k) => ({ c: [0, y, z] as P3, rx, ry, leg: none, neck: 0, tail: 0.02 + (0.98 * k) / (T.length - 1) })), Math.max(4, seg - 6), () => (P.bareTail ? 3 : 0));
  if (level < 2) for (const s of [1, -1]) {
    // ear: a cupped leaf with a back and an inside; a hound's folds over and hangs
    const { at, h, w, out, droop } = P.ear, n = level ? 3 : 8, rows: number[][][] = [[], []], norm = Math.hypot(out, 1);
    for (const f of [0, 1]) for (let k = 0; k <= n; k++) {
      const t = k / n, half = w * 0.5 * (sp === 'rat' ? Math.sqrt(Math.max(0, 1 - (t * 1.7 - 0.7) ** 2)) : droop ? Math.sqrt(Math.max(0, 1 - Math.max(0, t * 2 - 1) ** 2)) : 1 - t ** 1.35 * 0.97), row: number[] = [];
      const a = droop ? t * 2.6 : 0, px = droop ? h * 0.36 * Math.sin(Math.min(a, 1.57)) + 0.006 * t : (h * t * out) / norm, py = droop ? h * (0.16 * Math.sin(Math.min(1, t * 3) * 1.57) - 0.85 * Math.max(0, t - 0.22)) : (h * t) / norm;
      for (const e of [-1, -0.5, 0, 0.5, 1]) { const cup = (1 - e * e) * w * 0.22 * (1 - t * 0.6), off = (f ? 1 : -1) * w * 0.02; row.push(b.v(droop ? [s * (at[0] + px + (1 - e * e) * 0.004 - off), at[1] + py, at[2] + e * half - t * 0.012] : [s * (at[0] + px) + e * half, at[1] + py, at[2] + cup + off + h * 0.12 * t], none, [1, 0, droop ? 5 : f ? 0 : 3, 0])); } rows[f].push(row); }
    for (const f of [0, 1]) for (let k = 0; k < n; k++) for (let e = 0; e < 4; e++) { const a = rows[f][k], c = rows[f][k + 1], q = [a[e], a[e + 1], c[e], a[e + 1], c[e + 1], c[e]], flip = droop ? (f === 1) !== (s > 0) : f === 1; if (!flip) q.reverse(); b.i.push(...q); }
    const E = P.eye; b.ball([s * wide(E.y, E.z) * 0.95, E.y, E.z], [E.r * 0.75, E.r, E.r], level ? 5 : 10, none, [1, 0, sp === 'cat' ? 4 : 2, s]);
  }
  if (!level && sp !== 'dog') for (const s of [1, -1]) for (const k of [-1, 0, 1]) { // whiskers: slivers, pale
    const l = { squirrel: 0.045, rat: 0.04, cat: 0.075 }[sp], y = P.nose.y + k * l * 0.05, z = P.nose.z + l * 0.13, w = l * 0.007, a = b.v([s * l * 0.1, y + w, z], none, [1, 0, 6, s]), c = b.v([s * l * 0.1, y - w, z], none, [1, 0, 6, s]), t = b.v([s * l, y + k * l * 0.2 - l * 0.08, z + l * 0.28], none, [1, 0, 6, s]); b.i.push(a, c, t, a, t, c); }
  b.ball([0, P.nose.y, P.nose.z], [P.nose.r, P.nose.r * 0.8, P.nose.r * 0.7], level ? 5 : 9, none, [1, 0, sp === 'rat' ? 3 : 2, 0]);
  return b.done(([neck, tail, skin], down) => (skin > 1 ? 0 : tail > 0 ? P.fur[1] * Math.min(1, 0.25 + tail * 4) * (tail > 0.98 ? 0.7 : 1) : P.fur[0] * (1 - 0.72 * neck) * (1 - 0.8 * Math.min(1, down * 1.4))), shells);
}
