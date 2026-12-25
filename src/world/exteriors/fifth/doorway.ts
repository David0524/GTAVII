/**
 * The Empire State's main doorway: polished marble at the sides, the bronze panels over the doors with their three medallions, the light in the
 * ceiling. The city's report on the interior (LP-2001) names zig-zag metal panels and round medallions for the building trades (Electricity,
 * Masonry, Heating are three of them); how the figures look is our own modeling. Shapes are real relief: each vertex has its own normal, and a
 * part of the light from the street and from the lamp above is in the vertex colors, for in this deep shade nothing else would show them.
 */
import type { Kit, MatKey } from '../kit';
import { EXT_MATS } from '../materials';

type V3 = [number, number, number]; type P2 = [number, number];
/** polished metal, from docs/patches/kit_bronze.patch; plain color until the kit has it */
export const METAL: MatKey = 'bronze' in EXT_MATS ? ('bronze' as MatKey) : 'roofkit'; const REAL = METAL !== 'roofkit';
/** statuary bronze: as a metal it is its reflection, as paint it has to be darker */
export const BRONZE: V3 = REAL ? [0.62, 0.42, 0.22] : [0.22, 0.145, 0.07], BRIGHT: V3 = REAL ? [0.85, 0.62, 0.33] : [0.46, 0.33, 0.15];
/** the relief over the doors stands in the deepest shade, where metal has nothing to mirror: there the light is in the colors, on the polished lamp glass, which the lamp also lights after dusk */
const RELIEF: MatKey = 'globe', FIELD: V3 = [0.27, 0.178, 0.085], EDGE: V3 = [0.62, 0.44, 0.22];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

/** a side of the recess in slabs of red marble flashed with gray, polished: at s, looking q (1 to the right), from the street (0) back to d, up to y1 */
export function marbleSide(k: Kit, s: number, q: number, d: number, y1: number, seed: number) {
  const RED: V3 = [0.2, 0.062, 0.05], DEEP: V3 = [0.085, 0.032, 0.03], GRAY: V3 = [0.34, 0.27, 0.25], n: V3 = [q, 0, 0], rows = [-0.1, 0.32, 1.72, 3.1, y1], face = (P: V3[], c: (p: V3) => V3) => { const f = q > 0 ? P : [...P].reverse(); k.lit('globe', f, f.map(() => n), f.map(c)); };
  const light = (p: V3) => (0.72 + 0.4 * Math.max(0, 1 - p[2] / d)) * (0.86 + 0.2 * (p[1] / y1)); // the street in front, the lamp above
  for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c < 2; c++) {
    const a = (d * c) / 2, b = (d * (c + 1)) / 2, m = Math.max(2, Math.round((rows[r + 1] - rows[r]) / 0.09)), w = 9, flip = c ? -1 : 1, foot = r === 0; // (two halves of one block, opened like a book)
    const col = (p: V3): V3 => { const u = Math.abs(p[2] - d / 2) * flip * flip, x = u * 3.4 + r * 7 + seed, y = p[1] * 2.4 + u * 2.6, v = noise(x * 1.3, y * 1.2) * 0.55 + noise(x * 3.1, y * 2.6) * 0.45; return mul(foot ? mul(DEEP, 0.7) : v > 0.5 ? mix(RED, GRAY, Math.min(0.55, (v - 0.5) * 2.2)) : mix(RED, DEEP, Math.min(1, (0.5 - v) * 3)), light(p)); };
    for (let i = 0; i < w; i++) for (let j = 0; j < m; j++) { const d0 = a + ((b - a) * i) / w, d1 = a + ((b - a) * (i + 1)) / w, v0 = rows[r] + ((rows[r + 1] - rows[r]) * j) / m, v1 = rows[r] + ((rows[r + 1] - rows[r]) * (j + 1)) / m; face([[s, v0, d0], [s, v0, d1], [s, v1, d1], [s, v1, d0]], col); }
    if (foot) continue; for (let i = 0; i < 8; i++) { // gray-white veins, mirrored over the middle joint
      const h = (j: number) => hash(i * 3.7 + r * 17 + seed, j * 5.3); let u = h(1) * 0.7, y = rows[r] + 0.05 + h(2) * (rows[r + 1] - rows[r] - 0.1), t = 0.7 + h(3) * 0.9; for (let j = 0; j < 7; j++) { const l = 0.07 + h(j + 4) * 0.13, u1 = u + Math.cos(t) * l, w1 = y + Math.sin(t) * l, g = 0.0045 * Math.sin(((j + 0.5) / 7.5) * 3.1416) + 0.0012; if (u1 < 0.01 || u1 > Math.abs(d) / 2 - 0.01 || w1 > rows[r + 1] - 0.02) break; const z0 = d / 2 + (c ? -u : u), z1 = d / 2 + (c ? -u1 : u1), P: V3[] = [[s + q * 0.002, y, z0 - g], [s + q * 0.002, w1, z1 - g], [s + q * 0.002, w1, z1 + g], [s + q * 0.002, y, z0 + g]]; for (const W of [P, [...P].reverse()]) face(W, (p) => mul(h(20) > 0.4 ? [0.3, 0.19, 0.17] : [0.085, 0.034, 0.03], light(p))); u = u1; y = w1; t += (h(j + 12) - 0.5) * 1.1; } }
  }
  const joint: V3 = [0.035, 0.022, 0.02], e = s + q * 0.003; for (const y of rows.slice(1, -1)) face([[e, y - 0.004, 0], [e, y - 0.004, d], [e, y + 0.004, d], [e, y + 0.004, 0]], () => joint); face([[e, rows[1], d / 2 + 0.004], [e, rows[1], d / 2 - 0.004], [e, y1, d / 2 - 0.004], [e, y1, d / 2 + 0.004]], () => joint);
}

/** the band over the doors: zig-zag ridges with an upper side that takes the light and a lower side in shade, on fluted metal */
export function frieze(k: Kit, a: number, b: number, y0: number, y1: number, d: number) {
  const n = Math.round((b - a) / 0.09), w = (b - a) / n, flat = (p: V3) => 0.62 + 0.3 * ((p[1] - y0) / (y1 - y0));
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const m = a + (i + 0.5) * w, e = m + (q * w) / 2, P: V3[] = q < 0 ? [[e, y0, d + 0.012], [m, y0, d], [m, y1, d], [e, y1, d + 0.012]] : [[m, y0, d], [e, y0, d + 0.012], [e, y1, d + 0.012], [m, y1, d]]; k.lit(RELIEF, P, P.map((p) => (Math.abs(p[0] - m) < 1e-6 ? [0, 0, 1] : [-q * 0.6, 0, 0.8]) as V3), P.map((p) => mul(FIELD, flat(p) * (Math.abs(p[0] - m) < 1e-6 ? 0.6 : 1)))); } // (flutes)
  const step = (b - a) / 22, R = 5, g = (y1 - y0) / R; for (let r = 0; r < R; r++) for (let i = 0; i < 22; i++) { const x0 = a + i * step, x1 = x0 + step, up = i % 2 === 0, lo = y0 + r * g + g * 0.2, hi = lo + g * 0.5, u = up ? lo : hi, v = up ? hi : lo, t = 0.024, z = d + 0.034, sl = (v - u) / step, l = Math.hypot(sl, 1);
    for (const q of [1, -1]) { const P: V3[] = q > 0 ? [[x0, u, z], [x1, v, z], [x1, v + t, d + 0.004], [x0, u + t, d + 0.004]] : [[x0, u - t, d + 0.004], [x1, v - t, d + 0.004], [x1, v, z], [x0, u, z]], nn: V3 = [(-sl / l) * q * 0.72, (q / l) * 0.72, 0.69]; k.lit(RELIEF, P, P.map(() => nn), P.map((p) => mul(q > 0 ? EDGE : FIELD, flat(p) * (q > 0 ? 1 : 0.5)))); } }
}

/** a height over the medal's field at (u, v), the medal's radius being 1 */
type Relief = (u: number, v: number) => number;
/** a round limb from a to b, thinner at its end */
const limb = (a: P2, b: P2, r0: number, r1 = r0, h = 1): Relief => (u, v) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * x + (v - a[1]) * y) / (x * x + y * y || 1))), r = r0 + (r1 - r0) * t, q = Math.hypot(u - a[0] - x * t, v - a[1] - y * t) / r; return q >= 1 ? 0 : h * Math.sqrt(1 - q * q) * Math.min(1, r / 0.1); };
const block = (x0: number, y0: number, x1: number, y1: number, h: number): Relief => (u, v) => { const e = Math.min(u - x0, x1 - u, v - y0, y1 - v); return e <= 0 ? 0 : h * Math.min(1, e / 0.022); };
const path = (P: P2[], r: number, h: number): Relief[] => P.slice(1).map((p, i) => limb(P[i], p, r, r, h));
const FIGURES: Record<'electricity' | 'masonry' | 'heating', Relief[]> = {
  // a man with a flash in his raised hand, the other on a coil
  electricity: [limb([0, 0.45], [0.01, 0.5], 0.095), limb([0, 0.3], [-0.01, 0.02], 0.15, 0.115), limb([-0.05, -0.02], [-0.12, -0.32], 0.09, 0.07), limb([-0.12, -0.32], [-0.13, -0.64], 0.07, 0.05), limb([0.05, -0.02], [0.15, -0.3], 0.09, 0.07), limb([0.15, -0.3], [0.2, -0.64], 0.07, 0.05), limb([0.12, 0.31], [0.29, 0.4], 0.06, 0.05), limb([0.29, 0.4], [0.31, 0.64], 0.05, 0.042), limb([-0.12, 0.3], [-0.3, 0.12], 0.06, 0.05), limb([-0.3, 0.12], [-0.44, 0.02], 0.05, 0.042), ...path([[0.31, 0.7], [0.5, 0.5], [0.42, 0.44], [0.62, 0.14]], 0.028, 1.5), ...[0, 1, 2, 3, 4].map((i) => limb([-0.6, -0.06 - i * 0.075], [-0.34, -0.06 - i * 0.075], 0.036, 0.036, 1.7)), block(-0.64, -0.66, -0.3, -0.42, 0.45), block(-0.6, -0.72, 0.6, -0.66, 0.35), ...[0.3, 0.7, 1.1, 2.0, 2.4, 2.8].map((t) => limb([Math.cos(t) * 0.62, Math.sin(t) * 0.62], [Math.cos(t) * 0.8, Math.sin(t) * 0.8], 0.016, 0.008, 1.5))],
  // a mason on one knee, setting a stone on his wall
  masonry: [limb([-0.13, 0.4], [-0.11, 0.45], 0.095), limb([-0.17, 0.26], [-0.31, -0.02], 0.145, 0.12), limb([-0.3, -0.08], [-0.02, -0.12], 0.095, 0.075), limb([-0.02, -0.12], [-0.03, -0.46], 0.072, 0.05), limb([-0.33, -0.08], [-0.3, -0.44], 0.092, 0.07), limb([-0.3, -0.45], [-0.6, -0.47], 0.066, 0.045), limb([-0.09, 0.27], [0.06, 0.08], 0.06, 0.05), limb([0.06, 0.08], [0.24, 0.14], 0.05, 0.042), limb([-0.2, 0.28], [-0.02, 0.32], 0.055, 0.045), limb([-0.02, 0.32], [0.14, 0.36], 0.045, 0.04), block(0.2, 0.05, 0.46, 0.19, 0.75), ...[[0.1, -0.46, 0.36, -0.32], [0.38, -0.46, 0.66, -0.32], [0.18, -0.3, 0.48, -0.16], [0.5, -0.3, 0.7, -0.16], [0.14, -0.14, 0.4, 0], [0.42, -0.14, 0.72, 0]].map((b) => block(b[0], b[1], b[2], b[3], 0.55)), block(-0.66, -0.56, 0.68, -0.48, 0.35)],
  // a stoker with his shovel before an open fire door
  heating: [limb([-0.17, 0.44], [-0.15, 0.49], 0.095), limb([-0.18, 0.3], [-0.27, 0.0], 0.145, 0.115), limb([-0.23, -0.03], [-0.06, -0.28], 0.09, 0.07), limb([-0.06, -0.28], [-0.1, -0.62], 0.07, 0.05), limb([-0.31, -0.03], [-0.42, -0.32], 0.09, 0.07), limb([-0.42, -0.32], [-0.56, -0.58], 0.07, 0.05), limb([-0.09, 0.3], [0.03, 0.09], 0.06, 0.05), limb([0.03, 0.09], [0.13, 0.0], 0.05, 0.042), limb([-0.27, 0.28], [-0.36, 0.08], 0.06, 0.05), limb([-0.36, 0.08], [-0.24, -0.1], 0.05, 0.042), limb([-0.42, -0.16], [0.24, 0.05], 0.02, 0.02, 2.2), block(0.42, -0.62, 0.76, 0.5, 0.42), limb([0.24, 0.05], [0.33, 0.08], 0.06, 0.05), ...[[0.46, -0.1, 0.4, 0.2], [0.5, -0.02, 0.52, 0.34], [0.58, -0.08, 0.62, 0.22], [0.42, -0.14, 0.3, 0.02]].map((f) => limb([f[0], f[1]], [f[2], f[3]], 0.07, 0.015, 0.95)), block(0.5, 0.5, 0.62, 0.74, 0.4), block(-0.66, -0.7, 0.72, -0.63, 0.35)],
};
/** a round bronze medal of radius R in low relief; `fine`: the close-up version */
export function medal(k: Kit, x: number, y: number, d: number, R: number, what: keyof typeof FIGURES, fine: boolean) {
  const F = FIGURES[what], H = 0.12; const at = (u: number, v: number) => { const r = Math.hypot(u, v), t = Math.atan2(v, u); if (r > 0.86) { const q = (r - 0.93) / 0.07; return H * 0.95 * Math.sqrt(Math.max(0, 1 - q * q)) + 0.02; } const flute = r > 0.77 ? 0.022 * Math.abs(Math.sin(t * 30)) : 0; let s = 0; for (const f of F) { const h = f(u, v); if (h > 0) s = Math.max(s, h) + Math.min(s, h) * 0.15; } return s * H * 0.62 + flute + 0.05 * r * r; };
  const nr = fine ? 40 : 30, nt = fine ? 96 : 72, e = 0.012, V: { p: V3; n: V3; c: V3 }[][] = [];
  for (let i = 0; i <= nr; i++) V.push(Array.from({ length: nt }, (_, j) => { const r = i / nr, t = (j / nt) * 6.28319, u = Math.cos(t) * r, v = Math.sin(t) * r, h = at(u, v), nx = -(at(u + e, v) - at(u - e, v)) / (2 * e), ny = -(at(u, v + e) - at(u, v - e)) / (2 * e), l = Math.hypot(nx, ny, 1), n: V3 = [nx / l, ny / l, 1 / l], s = 0.42 + 0.5 * Math.min(1, h / (H * 0.6)) + 0.55 * n[1] - 0.18 * n[0]; return { p: [x + u * R, y + v * R, d + h * R * 1.2 * (r < 0.999 ? 1 : 0)], n, c: mul(mix(FIELD, EDGE, Math.min(1, h / (H * 0.7)) * 0.7), Math.max(0.16, s)) }; }));
  for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const q = (j + 1) % nt, P = i ? [V[i][j], V[i + 1][j], V[i + 1][q], V[i][q]] : [V[0][0], V[1][j], V[1][q]]; k.lit(RELIEF, P.map((p) => p.p), P.map((p) => p.n), P.map((p) => p.c)); }
}

/** three panes of opal glass let into the ceiling at y in a thin metal frame; w, l: half sizes */
export function ceilingLight(k: Kit, c: number, y: number, d: number, w: number, l: number) {
  k.col = BRONZE; k.grime = 1.1; for (const [a, b, u, v] of [[-w - 0.05, w + 0.05, -l - 0.05, -l], [-w - 0.05, w + 0.05, l, l + 0.05], [-w - 0.05, -w, -l, l], [w, w + 0.05, -l, l], [-w / 3 - 0.012, -w / 3 + 0.012, -l, l], [w / 3 - 0.012, w / 3 + 0.012, -l, l]]) k.box(METAL, c + a, c + b, y - 0.022, y, d + u, d + v, ['top']); k.col = null;
  const n: V3 = [0, -1, 0], N = 6; for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = -w + (2 * w * i) / N, b = a + (2 * w) / N, u = -l + l * j, v = u + l, P: V3[] = [[c + a, y - 0.006, d + v], [c + a, y - 0.006, d + u], [c + b, y - 0.006, d + u], [c + b, y - 0.006, d + v]]; k.lit('globe', P, P.map(() => n), P.map((p) => { const e = 0.7 + 0.3 * (1 - (Math.abs(p[0] - c) / w) ** 2) * (1 - (Math.abs(p[2] - d) / l) ** 2); return [0.95 * e, 0.84 * e, 0.63 * e] as V3; })); }
}
