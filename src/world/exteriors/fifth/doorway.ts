/**
 * The Empire State's main doorway after a present-day photograph (Wikimedia Commons, "EmpireStateBuilding20205thAvenueEntrance.jpg") and the city's
 * reports LP-2000 and LP-2001: reeded piers, black polished granite up to the tall window's foot, a ribbed aluminum band over the doors with the house
 * number, three tall lights of sea-green glass behind an aluminum lattice of diamonds. The zig-zag panels and trade medallions that LP-2001 names are
 * inside, over the doors as one leaves: `frieze` and `medal` below model them for whoever builds that room. Sizes are measured on the photograph.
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

/** polished black granite: a stone that mirrors the street (kit material 'polish', uv.x from 1000 on) */
const GRAN: MatKey = 'polish', shine = (P: V3[]): P2[] => P.map((p) => [1000 + p[0] + p[2], p[1]]);
const INK: V3 = [0.017, 0.017, 0.019], PALE: V3 = REAL ? [0.78, 0.79, 0.8] : [0.42, 0.42, 0.41];
/** polished black granite in slabs with hairline joints: flat between a and b, from y0 to y1 at depth d */
export function granite(k: Kit, a: number, b: number, y0: number, y1: number, d: number, slabs = 1, n: V3 = [0, 0, 1]) {
  const w = (b - a) / slabs; for (let i = 0; i < slabs; i++) { const t = 0.85 + hash(i, a) * 0.4, P: V3[] = [[a + i * w, y0, d], [a + (i + 1) * w, y0, d], [a + (i + 1) * w, y1, d], [a + i * w, y1, d]]; k.lit(GRAN, P, P.map(() => n), P.map(() => mul(INK, t)), shine(P)); if (i) { const x = a + i * w, J: V3[] = [[x - 0.004, y0, d + 0.002], [x + 0.004, y0, d + 0.002], [x + 0.004, y1, d + 0.002], [x - 0.004, y1, d + 0.002]]; k.lit(GRAN, J, J.map(() => n), J.map(() => [0.05, 0.05, 0.053] as V3), shine(J)); } }
}
/** a side of the recess, looking q */
export function graniteSide(k: Kit, s: number, q: number, d: number, y1: number, y0 = -1.2) { const f = 0.142, P: V3[] = q > 0 ? [[s + 0.004, y0, f], [s + 0.004, y0, d], [s + 0.004, y1, d], [s + 0.004, y1, f]] : [[s - 0.004, y0, d], [s - 0.004, y0, f], [s - 0.004, y1, f], [s - 0.004, y1, d]]; k.lit(GRAN, P, P.map(() => [q, 0, 0] as V3), P.map(() => INK), shine(P)); }
/** a giant pier, bulging, cut into broad reeds with grooves between: granite to y = foot, limestone above */
export function reeded(k: Kit, c: number, w: number, foot: number, top: number, out: number, fine: boolean) {
  const R = 7, m = fine ? 5 : 3, prof: { s: number; d: number; nx: number; nd: number; g: number }[] = []; const bulge = (t: number) => out * Math.sqrt(Math.max(0, 1 - (0.93 * t) ** 2)); for (let r = 0; r < R; r++) for (let i = 0; i <= m; i++) { const u = i / m, t = ((r + 0.04 + u * 0.92) / R) * 2 - 1, reed = 0.055 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)), base = bulge(t), dn = (bulge(t + 0.01) - bulge(t - 0.01)) / 0.02 / (w / 2), a = -dn * 0.9 + (u * 2 - 1) * 0.75, l = Math.hypot(a, 1); prof.push({ s: c + (t * w) / 2, d: base + reed, nx: a / l, nd: 1 / l, g: 0.62 + 0.42 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) }); }
  for (const [mat, y0, y1, col, o] of [[GRAN, -1.2, foot, INK, 0.05], ['esbstone', foot, top, [0.98, 0.98, 0.98], 0]] as [MatKey, number, number, V3, number][]) { const uvs = (P: V3[]): P2[] => (mat === GRAN ? shine(P) : P.map((p) => [p[0], p[1]])); const cut = mat === GRAN ? [y0, 2.0, y1] : [y0, 9.4, 12.9, y1]; for (let j = 0; j + 1 < cut.length; j++) for (let i = 0; i + 1 < prof.length; i++) { const A = prof[i], B = prof[i + 1], P: V3[] = [[A.s, cut[j], A.d + o], [B.s, cut[j], B.d + o], [B.s, cut[j + 1], B.d + o], [A.s, cut[j + 1], A.d + o]]; k.lit(mat, P, [[A.nx, 0, A.nd], [B.nx, 0, B.nd], [B.nx, 0, B.nd], [A.nx, 0, A.nd]], [A, B, B, A].map((e) => mul(col, e.g * (mat === GRAN ? 1 : 0.94 + hash(j, c) * 0.08))), uvs(P)); }
    const cap = [prof[0], ...prof, prof[prof.length - 1]].map((e, i, L): V3 => [e.s, y1, i === 0 || i === L.length - 1 ? 0 : e.d + o]); k.lit(mat, [...cap].reverse(), cap.map((): V3 => [0, 1, 0]), cap.map(() => mul(col, 0.8)), uvs(cap).reverse());
    for (const [e, q] of [[prof[0], -1], [prof[prof.length - 1], 1]] as [typeof prof[0], number][]) { const P: V3[] = [[e.s, y0, 0], [e.s, y0, e.d + o], [e.s, y1, e.d + o], [e.s, y1, 0]]; k.lit(mat, q > 0 ? P.reverse() : P, P.map((): V3 => [q, 0, 0]), P.map(() => mul(col, 0.7)), uvs(P)); } }
}
/** the ribbed aluminum band over the doors: five long ribs, a flat field for the number, short upright bars at the ends */
export function band(k: Kit, a: number, b: number, y0: number, y1: number, d: number) {
  const n = 6, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const u = y0 + i * h; for (const [p, q, z0, z1, ny, g] of [[u, u + h * 0.5, 0.02, 0.06, -0.5, 0.75], [u + h * 0.5, u + h, 0.06, 0.02, 0.6, 1.05]]) { const P: V3[] = [[a, p, d + z0], [b, p, d + z0], [b, q, d + z1], [a, q, d + z1]]; k.lit(METAL, P, P.map((): V3 => [0, ny, 0.8]), P.map(() => mul(PALE, g))); } }
  k.col = PALE; k.grime = 0.7; k.box(METAL, a, b, y0, y0 + 0.012, 0, d + 0.02, ['back']); k.box(METAL, a, b, y1 - 0.012, y1 + 0.02, 0, d + 0.05, ['back']); for (const x of [a, b]) { const P: V3[] = [[x, y0, 0], [x, y0, d + 0.02], [x, y1, d + 0.02], [x, y1, 0]]; k.lit(METAL, x === b ? [...P].reverse() : P, P.map((): V3 => [x === a ? -1 : 1, 0, 0]), P.map(() => mul(PALE, 0.7))); } for (const s of [a + 0.1, a + 0.2, b - 0.23, b - 0.13]) k.box(METAL, s, s + 0.035, y0 - 0.08, y1 + 0.06, d, d + 0.1, ['back']); k.col = null;
}
/** the tall window: three lights of sea-green glass between black mullions, each behind an aluminum lattice; clear at the top, behind upright bars */
/** (matt aluminum: in the piers' shade polished metal would have nothing bright to show) */
const BAR: MatKey = 'roofkit', ALUM: V3 = [0.56, 0.565, 0.56];
export function lattice(k: Kit, a: number, b: number, y0: number, y1: number, d: number, pane: (p: number, q: number, u: number, v: number, d: number) => void) {
  k.col = ALUM; const mw = 0.34, w = (b - a - 2 * mw) / 3, CLEAR0 = y1 - 1.55, bar = (p: P2, q: P2, t: number) => k.bar(BAR, [p[0], p[1], d + 0.1], [q[0], q[1], d + 0.1], t);
  for (const x of [a + w, a + 2 * w + mw]) { granite(k, x, x + mw, y0, y1, d + 0.2); for (const [e, q] of [[x, -1], [x + mw, 1]]) { const P: V3[] = [[e, y0, d], [e, y0, d + 0.2], [e, y1, d + 0.2], [e, y1, d]]; const Q = q > 0 ? [...P].reverse() : P; k.lit(GRAN, Q, P.map((): V3 => [q, 0, 0]), P.map(() => INK), shine(Q)); } }
  for (let i = 0; i < 3; i++) { const p = a + i * (w + mw), q = p + w, c = (p + q) / 2, e = 0.16; pane(p, q, CLEAR0, y1, d);
    const G: V3[] = [[p, y0, d], [q, y0, d], [q, CLEAR0, d], [p, CLEAR0, d]]; k.lit(GRAN, G, G.map((): V3 => [0, 0, 1]), [[0.03, 0.056, 0.052], [0.03, 0.056, 0.052], [0.042, 0.074, 0.068], [0.042, 0.074, 0.068]], shine(G)); // (sea-green glass, as glossy as the granite)
    k.col = ALUM; k.grime = 1; for (const x of [p + 0.03, q - 0.03]) k.box(BAR, x - 0.03, x + 0.03, y0, y1, d, d + 0.12, ['back', 'top', 'bottom']); for (const y of [y0, y0 + 0.36, CLEAR0]) k.box(BAR, p, q, y, y + 0.05, d + 0.06, d + 0.12, ['back']); for (const x of [p + e, p + e + 0.09, q - e, q - e - 0.09]) bar([x, y0], [x, CLEAR0], 0.026); for (let j = 1; j < 5; j++) bar([p + (w * j) / 5, CLEAR0], [p + (w * j) / 5, y1 - 0.05], 0.035);
    // five diamonds, point over point, joined by short uprights
    const lo = y0 + 0.38, H = (CLEAR0 + 0.3 - lo) / 5; for (let j = 0; j < 5; j++) { const u = lo + j * H, h = 0.55, x0 = p + 0.06, x1 = q - 0.06; for (const [v, s] of [[u + h, -1], [u + H - h, 1]]) { bar([x0, v], [c, v + s * h], 0.045); bar([x1, v], [c, v + s * h], 0.045); } } k.col = null; }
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
