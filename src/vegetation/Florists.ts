/**
 * Plants for sale on W 28th Street (vegetation stream, 2026-12-25): palms, ferns, rubber plants, corn plants, small evergreens and flats
 * of geraniums in clay pots, pails of cut flowers, cans and tubs before the florists' windows by day, after the early flower market (streets, 4:00 to 9:30) has
 * gone. The shops come from exteriors 3's list, content/exteriors/florists_w28.json (house line, direction to the street, width). Research
 * 2 saw plants all along this sidewalk in photographs of the 1980s; which kinds stood there in 1974 is a guess.
 *
 * Leaves are geometry, no textures. One draw for the plants (TreeBatch), one for the water under them: 10 kinds at two details, the near one within 14 m. ?vegnoflorists.
 */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, mx_noise_float, positionLocal, positionWorld, sin, smoothstep, uv, varying, vec3 } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import { worldClock } from '../world/Clock';
import type { QualityName } from '../render/textureTiers';
import { TreeBatch } from './TreeBatch';
import { vegUniforms } from './TreeKit';
import type { ViewSet } from './view';
import { soak } from './wet';

export interface Shop { x: number; z: number; /** toward the street */ n: [number, number]; w: number; door?: boolean }
export interface Pot { kind: number; x: number; z: number; yaw: number; s: number }
export const KINDS = ['palm', 'fern', 'rubber', 'corn', 'evergreen', 'geraniums', 'ferntable', 'carnations', 'daisies', 'gladioli'] as const;
const NEAR_M = 14, REACH: Record<QualityName, number> = { ultra: 120, high: 90, medium: 65, low: 40 }, OPEN = [9.5 * 60, 18.5 * 60];
type V3 = [number, number, number];
const rng = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** what stands before each shop: tall ones against the glass, low ones in front; some shops put out little or nothing */
export function floristPlan(shops: Shop[]): Pot[] {
  const out: Pot[] = [];
  shops.forEach((s, i) => {
    const r = rng(Math.round(s.x * 7.3) * 31 + Math.round(s.z) + i); if (s.door || r() < 0.16) return;
    const tx = -s.n[1], tz = s.n[0], half = s.w / 2 - 0.3, yaw = Math.atan2(s.n[0], s.n[1]), put = (kind: number, a: number, d: number, sc: number) => out.push({ kind, x: s.x + tx * a + s.n[0] * d, z: s.z + tz * a + s.n[1] * d, yaw: kind === 5 || kind === 6 ? yaw + (r() - 0.5) * 0.12 : r() * 6.28, s: sc });
    for (let a = -half + r() * 0.3; a < half; a += 0.55 + r() * 0.45) { const u = r(); if (u < 0.12) continue; put(u < 0.42 ? 0 : u < 0.6 ? 2 : u < 0.78 ? 3 : 4, a, 0.32 + r() * 0.1, 0.8 + r() * 0.4); }
    // cut flowers were the street's trade: most shops keep pails of them in front, in twos and threes; others flats and ferns
    if (r() < 0.8) for (let a = -half + r() * 0.4; a < half; a += 0.44 + r() * 0.42) { const u = r(); if (u < 0.13) continue; put(u < 0.38 ? 7 : u < 0.56 ? 8 : u < 0.68 ? 9 : u < 0.84 ? 5 : u < 0.95 ? 1 : 4, a, 0.8 + r() * 0.2, u < 0.95 ? 0.85 + r() * 0.3 : 0.5 + r() * 0.2); }
    else if (s.w > 3) put(6, (r() - 0.5) * (s.w - 2.4), 0.85, 1);
  });
  return out;
}

/** ground the pots take, one rectangle a shop: middle, half length along the wall, half depth, and the way the wall runs (for walkers) */
export function floristFootprints(shops: Shop[]): { x: number; z: number; along: number; out: number; yaw: number }[] {
  return shops.flatMap((s) => {
    const mine = floristPlan(shops).filter((p) => { const dx = p.x - s.x, dz = p.z - s.z, o = dx * s.n[0] + dz * s.n[1], a = dz * s.n[0] - dx * s.n[1]; return o > 0 && o < 1.3 && Math.abs(a) < s.w / 2; }); if (!mine.length) return [];
    const A = mine.map((p) => (p.z - s.z) * s.n[0] - (p.x - s.x) * s.n[1]), O = mine.map((p) => (p.x - s.x) * s.n[0] + (p.z - s.z) * s.n[1]), wide = mine.some((p) => p.kind === 6) ? 1 : 0.25, a0 = Math.min(...A) - wide, a1 = Math.max(...A) + wide, o1 = Math.max(...O) + 0.25, m = (a0 + a1) / 2;
    return [{ x: +(s.x - s.n[1] * m + (s.n[0] * o1) / 2).toFixed(2), z: +(s.z + s.n[0] * m + (s.n[1] * o1) / 2).toFixed(2), along: +((a1 - a0) / 2).toFixed(2), out: +(o1 / 2).toFixed(2), yaw: +Math.atan2(s.n[0], s.n[1]).toFixed(3) }];
  });
}

/** builds one plant: position, normal, color, and how freely each corner moves (0 the pot .. 1 a leaf's tip) */
class Plant {
  p: number[] = []; n: number[] = []; c: number[] = []; m: number[] = []; i: number[] = [];
  v(p: V3, n: V3, c: V3, m: number) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.m.push(m); return this.p.length / 3 - 1; }
  /** a blade from a along dir d (length l, half width w), folded on its midrib and bending down by `sag`; light falls on it from above, so its normal leans up */
  blade(a: V3, d: V3, l: number, w: number, sag: number, c: V3, m: number, cuts = 3) {
    const L = Math.hypot(...d) || 1, D: V3 = [d[0] / L, d[1] / L, d[2] / L], S: V3 = [D[2], 0, -D[0]], sl = Math.hypot(...S) || 1, sx = S[0] / sl, sz = S[2] / sl; let prev: number[] | null = null;
    for (let k = 0; k <= cuts; k++) {
      const t = k / cuts, wd = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.8, y = a[1] + D[1] * l * t - sag * l * t * t, x = a[0] + D[0] * l * t, z = a[2] + D[2] * l * t, sh = 0.86 + 0.28 * t, C: V3 = [c[0] * sh, c[1] * sh, c[2] * sh], N = (s: number): V3 => { const q: V3 = [D[0] * 0.25 * (sag * t * 2 - D[1]) + sx * s * 0.45, 1, D[2] * 0.25 * (sag * t * 2 - D[1]) + sz * s * 0.45], e = Math.hypot(...q); return [q[0] / e, q[1] / e, q[2] / e]; };
      const row = [this.v([x - sx * wd, y + wd * 0.3, z - sz * wd], N(-1), C, m * t), this.v([x, y, z], N(0), [C[0] * 1.25, C[1] * 1.2, C[2] * 1.2], m * t), this.v([x + sx * wd, y + wd * 0.3, z + sz * wd], N(1), C, m * t)];
      if (prev) this.i.push(prev[0], row[0], prev[1], prev[1], row[0], row[1], prev[1], row[1], prev[2], prev[2], row[1], row[2]); prev = row;
    }
  }
  /** a turned form about the upright: [radius, height] rings */
  lathe(rings: [number, number][], c: V3, seg: number, x = 0, z = 0) {
    let prev = -1; rings.forEach(([r, y], k) => { const q = rings[Math.min(rings.length - 1, k + 1)], o = rings[Math.max(0, k - 1)], dr = q[0] - o[0], dy = q[1] - o[1], e = Math.hypot(dr, dy) || 1, start = this.p.length / 3; for (let s = 0; s <= seg; s++) { const a = (s / seg) * 6.2832; this.v([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [(Math.cos(a) * dy) / e, -dr / e, (Math.sin(a) * dy) / e], c, 0); } if (prev >= 0) for (let s = 0; s < seg; s++) this.i.push(prev + s, start + s, prev + s + 1, prev + s + 1, start + s, start + s + 1); prev = start; });
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: V3) {
    for (const [a, b, d, e, n] of [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]]] as V3[][]) { const k = [a, b, d, e].map((q) => this.v(q, n, c, 0)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  }
  /** a flower head: a lumpy little dome, darker in its folds, facing along d */
  head(c0: V3, d: V3, R: number, H: number, c: V3, r: () => number, seg: number, eye?: V3) {
    const L = Math.hypot(...d) || 1, N: V3 = [d[0] / L, d[1] / L, d[2] / L], q = Math.hypot(N[2], N[0]) < 0.05 ? 1 : Math.hypot(N[2], N[0]), A: V3 = Math.hypot(N[2], N[0]) < 0.05 ? [1, 0, 0] : [N[2] / q, 0, -N[0] / q], B: V3 = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]];
    const at = (a: number, w: number, h: number): V3 => [0, 1, 2].map((k) => c0[k] + (A[k] * Math.cos(a) + B[k] * Math.sin(a)) * w + N[k] * h) as V3, top = this.v(at(0, 0, H), N, eye ?? [c[0] * 0.85, c[1] * 0.85, c[2] * 0.85], 0.5), rows = eye ? [[0.3, 0.9], [1, 0.72]] : [[0.62, 0.8], [1, 0.12]]; let prev: number[] = [];
    rows.forEach(([w, h], k) => { const row: number[] = []; for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.2832 + k * 0.4, f = 0.8 + r() * 0.42, sh = (j % 2 ? 1.12 : 0.66) * (0.85 + r() * 0.3), P = at(a, R * w * f, H * h * (0.85 + r() * 0.3)), n: V3 = [N[0] + (P[0] - c0[0]) / R * 0.8, N[1] + (P[1] - c0[1]) / R * 0.8, N[2] + (P[2] - c0[2]) / R * 0.8], e = Math.hypot(...n); row.push(this.v(P, [n[0] / e, n[1] / e, n[2] / e], k === 0 && eye ? eye : [c[0] * sh, c[1] * sh, c[2] * sh], 0.5)); } for (let j = 0; j < seg; j++) { const m = (j + 1) % seg; if (k === 0) this.i.push(top, row[j], row[m]); else this.i.push(prev[j], row[j], prev[m], prev[m], row[j], row[m]); } prev = row; });
  }
  /** a stem between two points */
  stem(a: V3, b: V3, r: number, c: V3, m: number) { const A = [0, 1, 2].map((k) => (k / 3) * 6.283), s = this.p.length / 3; for (const [q, w] of [[a, 0], [b, m]] as [V3, number][]) for (const t of A) this.v([q[0] + Math.cos(t) * r, q[1], q[2] + Math.sin(t) * r], [Math.cos(t), 0, Math.sin(t)], c, w); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; this.i.push(s + k, s + 3 + k, s + j, s + j, s + 3 + k, s + 3 + j); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.m, 1)); g.setIndex(this.i); return g; }
}
const CLAY: V3 = [0.36, 0.15, 0.075], CAN: V3 = [0.05, 0.075, 0.05], TIN: V3 = [0.3, 0.3, 0.29], WOOD: V3 = [0.19, 0.125, 0.07], EARTH: V3 = [0.05, 0.036, 0.025];

/** near: every leaf · far: a third of them, wider, for the same cover */
export function plantGeometry(kind: number, near: boolean): THREE.BufferGeometry {
  const P = new Plant(), r = rng(kind * 97 + 11), seg = near ? 14 : 7, few = near ? 1 : 0.4, wide = near ? 1 : 1.8;
  const pot = (R: number, H: number, c: V3, x = 0, z = 0) => { P.lathe(c === CLAY ? [[R * 0.7, 0], [R * 0.93, H * 0.8], [R * 1.06, H * 0.8], [R * 1.08, H], [R * 0.95, H], [R * 0.9, H * 0.88]] : [[R * 0.94, 0], [R, H * 0.96], [R * 1.03, H], [R * 0.95, H], [R * 0.93, H * 0.88]], c, seg, x, z); P.lathe([[R * 0.93, H * 0.88], [0, H * 0.9]], EARTH, seg, x, z); return H * 0.88; };
  const green = (a: V3, v: number): V3 => { const k = 1 - v / 2 + r() * v; return [a[0] * k * (0.92 + r() * 0.16), a[1] * k, a[2] * k]; };
  const fern = (x: number, y: number, z: number, R: number, dens = 1) => { const n = Math.round(26 * few * dens); for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 * 2.4 + r() * 0.5, up = 0.5 + r() * 1.2, L = R * (0.75 + r() * 0.5), c = green([0.075, 0.155, 0.035], 0.5), q = near ? 11 : 4; let px = x, py = y, pz = z; const dx = Math.cos(a), dz = Math.sin(a); for (let j = 1; j <= q; j++) { const t = j / q, w = R * 0.19 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.76)) * (near ? 1 : 1.3) + 0.006; px = x + dx * L * t; pz = z + dz * L * t; py = y + L * (up * t - (0.32 + up * 0.55) * t * t); for (const s of [-1, 1]) P.blade([px, py, pz], [-dz * s + dx * 0.35, 0.1, dx * s + dz * 0.35], w, R * 0.034 * (near ? 1 : 2.4), 0.3, c, 0.5 * t, 1); } } };
  if (kind === 0) { // a palm, 1.6 m: arching fronds of narrow leaflets
    const y0 = pot(0.17, 0.3, r() < 0.5 ? CAN : WOOD), n = 9;
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r() * 0.4, H = 0.75 + r() * 0.55, L = 0.62 + r() * 0.25, dx = Math.cos(a), dz = Math.sin(a), old = k < 2 ? 1 : 0, c = old ? green([0.17, 0.15, 0.05], 0.3) : green(k % 3 ? [0.05, 0.1, 0.03] : [0.085, 0.145, 0.035], 0.5), q = near ? 17 : 6, twist = (r() - 0.5) * 0.7; let o: V3 = [dx * 0.03, y0, dz * 0.03]; for (let j = 1; j <= q; j++) { const t = j / q, b: V3 = [dx * (0.05 + L * t ** 1.5), y0 + H * (1.55 * t - 0.62 * t * t), dz * (0.05 + L * t ** 1.5)]; if (j % 3 === 0 || j === q) { P.stem(o, b, 0.006, [0.12, 0.16, 0.05], t * 0.6); o = b; } if (t > 0.3) { const l = 0.34 * Math.sin(Math.PI * Math.min(1, 0.28 + (t - 0.3) * 0.95)); for (const s of [-1, 1]) { if (near && r() < 0.07) continue; const j2 = 0.5 + r() * 0.5, dead = r() < 0.1; P.blade(b, [-dz * s + dx * j2, 0.1 + r() * 0.4 + twist * s, dx * s + dz * j2], l * (0.72 + r() * 0.45), 0.012 * wide * (0.8 + r() * 0.4) * (near ? 1 : 1.3), 0.45 + r() * 0.5 + old * 0.4, dead ? [0.2, 0.15, 0.07] : green(c, 0.35), t, near ? 2 : 1); } } } }
  } else if (kind === 1) fern(0, pot(0.13, 0.2, CLAY), 0, 0.42);
  else if (kind === 2) { // a rubber plant, 1.2 m: thick, dark, shining ovals up two or three canes
    const y0 = pot(0.16, 0.27, CLAY); for (let s = 0; s < 3; s++) { const a = s * 2.1 + r(), H = 0.6 + r() * 0.4, bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05; P.stem([bx, y0, bz], [bx * 2.2, y0 + H, bz * 2.2], 0.009, [0.13, 0.1, 0.05], 0.3); const n = near ? 11 : 5; for (let k = 0; k < n; k++) { const t = 0.15 + (0.85 * k) / (n - 1), w = k * 2.4 + a, u = 1 + t * 0.4; P.blade([bx * (1 + 1.2 * t), y0 + H * t, bz * (1 + 1.2 * t)], [Math.cos(w), 0.5 + t * 0.6, Math.sin(w)], 0.21 * u * (near ? 1 : 1.25), 0.052 * u * (near ? 1 : 1.4), 0.35, green([0.032, 0.07, 0.024], 0.4), 0.25 + t * 0.3, near ? 3 : 2); } }
  } else if (kind === 3) { // a corn plant: bare canes with fountains of straps
    const y0 = pot(0.16, 0.28, TIN); for (let s = 0; s < 3; s++) { const a = s * 2.1 + 0.5, H = [0.85, 0.55, 0.3][s], x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05; P.stem([x, y0, z], [x, y0 + H, z], 0.02, [0.21, 0.17, 0.11], 0.1); const n = near ? 20 : 8; for (let k = 0; k < n; k++) { const w = k * 2.4, t = k / n; P.blade([x, y0 + H - 0.08 + t * 0.14, z], [Math.cos(w) * (1.1 - t * 0.8), 0.45 + t * 1.2, Math.sin(w) * (1.1 - t * 0.8)], 0.42 + r() * 0.1, 0.024 * wide, 0.75 - t * 0.3, green([0.085, 0.16, 0.04], 0.4), 0.7, near ? 4 : 2); } }
  } else if (kind === 4) { // a small evergreen, 1 m, in a can
    const y0 = pot(0.15, 0.24, CAN); P.lathe([[0.15, y0 + 0.03], [0.13, y0 + 0.3], [0.06, y0 + 0.62], [0, y0 + 0.76]], [0.014, 0.024, 0.01], seg); const n = near ? 560 : 150; for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) ** 1.25, w = k * 2.4, v = w + (r() - 0.5) * 0.9, R = 0.23 * (1 - t) ** 0.8 * (0.8 + r() * 0.35); P.blade([Math.cos(w) * R * 0.6, y0 + 0.02 + t * 0.8, Math.sin(w) * R * 0.6], [Math.cos(v), 0.35 + r() * 0.7 + t, Math.sin(v)], (0.08 + r() * 0.05) * (near ? 1 : 1.4), 0.02 * (near ? 1 : 1.9), 0.25, green([0.042, 0.085, 0.03], 0.8), 0.12, 1); }
  } else if (kind === 5) { // a flat of geraniums: a wooden tray of little plants, red heads over round leaves
    P.box(-0.27, 0, -0.17, 0.27, 0.07, 0.17, WOOD); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.2 + i * 0.133 + (r() - 0.5) * 0.03, z = -0.115 + j * 0.115 + (r() - 0.5) * 0.03, n = near ? 9 : 4; for (let k = 0; k < n; k++) { const w = k * 2.4 + r(), e = 0.015 + r() * 0.03; P.blade([x + Math.cos(w) * e, 0.1 + r() * 0.07, z + Math.sin(w) * e], [Math.cos(w), 0.5, Math.sin(w)], 0.06 * (near ? 1 : 1.5), 0.03 * (near ? 1 : 1.5), 0.3, green([0.07, 0.145, 0.04], 0.5), 0.15, 2); } if (r() < 0.72) { const H = 0.2 + r() * 0.06, c: V3 = r() < 0.75 ? [0.42, 0.022, 0.018] : r() < 0.5 ? [0.45, 0.13, 0.16] : [0.55, 0.5, 0.44], hx = x + (r() - 0.5) * 0.05, hz = z + (r() - 0.5) * 0.05; P.stem([x, 0.1, z], [hx, H, hz], 0.003, [0.1, 0.14, 0.05], 0.3); P.head([hx, H, hz], [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], 0.026 + r() * 0.013, 0.026, green(c, 0.4), r, near ? 8 : 5); } }
  } else if (kind >= 7) { // a florist's pail of cut flowers
    const y0 = pot(0.125, 0.27, kind === 8 ? CAN : TIN), n = kind === 9 ? (near ? 11 : 6) : near ? 34 : 13, C: V3[] = kind === 7 ? [[0.42, 0.03, 0.03], [0.5, 0.2, 0.24], [0.6, 0.55, 0.5], [0.45, 0.06, 0.09]] : kind === 8 ? [[0.62, 0.6, 0.54], [0.6, 0.42, 0.06], [0.62, 0.6, 0.54]] : [[0.5, 0.12, 0.1], [0.58, 0.33, 0.22], [0.55, 0.5, 0.36], [0.4, 0.08, 0.2]];
    const g = near ? 14 : 6; for (let k = 0; k < g; k++) { const w = k * 2.4 + r(), u = 0.8 + r() * 0.9; P.blade([Math.cos(w) * 0.05, y0 - 0.02, Math.sin(w) * 0.05], [Math.cos(w) * 0.75, u, Math.sin(w) * 0.75], 0.2 + r() * 0.14, 0.02 * (near ? 1 : 1.7), 0.35, green([0.06, 0.12, 0.04], 0.6), 0.4, 2); }
    const bunch = r() * 6.28; for (let k = 0; k < n; k++) {
      const e = Math.sqrt((k + 0.5) / n), w = k * 2.4 + r() * 0.8, c = green(C[Math.floor((((w + bunch) % 6.283) / 6.283) * C.length * 0.999)] ?? C[0], 0.35), lean = e * (0.42 + r() * 0.25), dx = Math.cos(w) * lean, dz = Math.sin(w) * lean;
      if (kind === 9) { const H = 0.62 + r() * 0.3, a: V3 = [dx * 0.12, y0, dz * 0.12], b: V3 = [dx * H * 0.75, y0 + H, dz * H * 0.75], q = near ? 8 : 4; P.stem(a, b, 0.004, [0.1, 0.15, 0.05], 0.5); for (let j = 0; j < q; j++) { const t = 0.42 + (0.55 * j) / q, z = 0.034 * (1.15 - t * 0.8) * (near ? 1 : 1.5); P.head([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], [Math.cos(j * 2.6 + w), 0.55, Math.sin(j * 2.6 + w)], z, z * 0.9, green(c, 0.3), r, near ? 6 : 4); } }
      else { const H = (0.24 + r() * 0.13) * (1.12 - e * 0.45), R = kind === 7 ? 0.029 + r() * 0.009 : 0.025 + r() * 0.008, b: V3 = [dx * (0.09 + H * 0.75), y0 + H, dz * (0.09 + H * 0.75)]; if (near) P.stem([dx * 0.1, y0, dz * 0.1], b, 0.0025, [0.08, 0.13, 0.05], 0.4); P.head(b, [dx * 1.3 + (r() - 0.5) * 0.4, 1, dz * 1.3 + (r() - 0.5) * 0.4], R * (near ? 1 : 1.5), R * (kind === 7 ? 0.9 : 0.35), c, r, near ? 8 : 5, kind === 8 ? [0.5, 0.3, 0.03] : undefined); }
    }
  } else { // a plank bench of ferns and small foliage pots
    P.box(-1, 0.42, -0.17, 1, 0.45, 0.17, WOOD); for (const x of [-0.85, 0.85]) P.box(x - 0.03, 0, -0.14, x + 0.03, 0.42, 0.14, [0.14, 0.095, 0.055]); for (let k = 0; k < 6; k++) { const x = -0.82 + k * 0.33, z = (r() - 0.5) * 0.08, first = P.p.length / 3, y = pot(0.085, 0.13, CLAY, x, z); for (let q = first; q < P.p.length / 3; q++) P.p[q * 3 + 1] += 0.45; fern(x, 0.45 + y, z, 0.24, 0.34); }
  }
  return P.geometry();
}

export class Florists {
  readonly root = new THREE.Group(); private batch: TreeBatch | null = null; private stains: TreeBatch | null = null; private feet: { x: number; z: number }[] = []; private pots: Pot[] = []; private ys: number[] = []; private t = 0;
  constructor(private quality: QualityName, private view: ViewSet) { this.root.name = 'vegetation:florists'; }
  build(shops: Shop[]) {
    this.pots = floristPlan(shops); if (!this.pots.length) return; const N = this.pots.length, K = KINDS.length, slots = new Uint8Array(N * 2), mats = new Float32Array(N * 32), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    this.pots.sort((a, b) => a.kind - b.kind); // equal shapes side by side
    this.pots.forEach((o, i) => { const y = heightAt(o.x, o.z) + CURB_HEIGHT + 0.01; this.ys.push(y); m.compose(new THREE.Vector3(o.x, y, o.z), q.setFromAxisAngle(up, o.yaw), new THREE.Vector3(o.s, o.s, o.s)); slots[i] = o.kind; slots[N + i] = K + o.kind; m.toArray(mats, i * 16); m.toArray(mats, (N + i) * 16); });
    const mat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), c = attribute('color', 'vec3') as unknown as ReturnType<typeof vec3>, mv = attribute('sway', 'float') as unknown as ReturnType<typeof float>, leaf = varying(smoothstep(0, 0.02, mv));
    mat.colorNode = c.mul(mix(mx_noise_float(positionWorld.mul(23)).mul(0.22).add(1), float(1), leaf)).mul(soak(0.75));
    const T = vegUniforms.time as unknown as ReturnType<typeof float>, W = vegUniforms.wind as unknown as ReturnType<typeof float>;
    mat.positionNode = positionLocal.add(vec3(sin(T.mul(2.3).add(positionLocal.x.mul(3.1))), 0, sin(T.mul(1.9).add(positionLocal.z.mul(2.7)))).mul(mv.mul(mv).mul(W).mul(0.022)));
    // light through the leaves, and the shine of the thick ones
    mat.emissiveNode = c.mul(vec3(0.8, 1.06, 0.46)).mul(vegUniforms.sunColor as never).mul(leaf.mul(0.05));
    applyLampLight(mat as never);
    this.batch = new TreeBatch('vegetation:florists', [...KINDS.map((_, k) => plantGeometry(k, true)), ...KINDS.map((_, k) => plantGeometry(k, false))], slots, mats, mat, this.view);
    this.batch.castShadow = this.quality === 'ultra' || this.quality === 'high'; this.root.add(this.batch);
    // they are watered where they stand: the slabs under and before them stay dark, with runs to the curb
    const feet = floristFootprints(shops), S = feet.length, sm = new Float32Array(S * 16), stain = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), e = uv(), w2 = positionWorld.xz;
    feet.forEach((f, i) => m.compose(new THREE.Vector3(f.x + Math.sin(f.yaw) * 0.45, heightAt(f.x, f.z) + CURB_HEIGHT + 0.006, f.z + Math.cos(f.yaw) * 0.45), q.setFromAxisAngle(up, f.yaw), new THREE.Vector3(f.along * 2 + 0.5, 1, f.out * 2 + 1.1)).toArray(sm, i * 16));
    const nz = mx_noise_float(vec3(w2.x.mul(2.1), 7.7, w2.y.mul(1.3))).mul(0.34).add(mx_noise_float(vec3(w2.x.mul(7), 1.3, w2.y.mul(4))).mul(0.12)), rim = smoothstep(0, 0.3, e.x).mul(smoothstep(1, 0.7, e.x)).mul(smoothstep(0, 0.12, e.y)).mul(smoothstep(1, 0.35, e.y));
    stain.colorNode = vec3(0.012, 0.012, 0.013); stain.opacityNode = smoothstep(0.3, 0.52, rim.add(nz)).mul(soak(0.1)).mul(0.42); // (rain wets it all)
    this.stains = new TreeBatch('vegetation:florists:water', [new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)], new Uint8Array(S), sm, stain, this.view); this.stains.renderOrder = -1; this.stains.receiveShadow = false; this.root.add(this.stains); this.feet = feet;
  }
  update(dt: number, cam: THREE.Vector3, turned = false) {
    if (((this.t -= dt) > 0 && !turned) || !this.batch) return; this.t = 0.5;
    const main: number[] = [], all: number[] = [], N = this.pots.length, R = REACH[this.quality], near = this.quality === 'low' ? 5 : NEAR_M, open = worldClock.minutes >= OPEN[0] && worldClock.minutes < OPEN[1];
    if (open) for (const lod of [0, 1]) this.pots.forEach((o, i) => { const d = Math.hypot(o.x - cam.x, o.z - cam.z); if (d > R || (d < near ? 0 : 1) !== lod) return; const id = i + lod * N; all.push(id); if (this.view.sees(o.x, this.ys[i] + 0.6, o.z, 1.2)) main.push(id); });
    this.batch.setLists(main, all, this.batch.castShadow ? all : []);
    const wet = open ? this.feet.flatMap((f, i) => (Math.hypot(f.x - cam.x, f.z - cam.z) < 35 ? [i] : [])) : []; this.stains?.setLists(wet, wet);
  }
  get draws() { return this.batch?.visible ? 1 : 0; } get count() { return this.pots.length; }
}
