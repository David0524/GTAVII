/**
 * Department-store show windows, 1974: a small stage behind clear plate glass (platform, backdrop, spotlights, a card) with two or three
 * mannequins, all adult figures, in summer clothes. Five sets, their colors shifted window by window.
 *
 * All of it is drawn with the 'globe' set: a plain vertex color that glows a little after dusk, so the spotlights are baked into the vertex
 * colors and a window costs no light, texture or program of its own.
 */
import type { Kit } from '../kit';

type V3 = [number, number, number];
/** a ring of a loft: height, half width, half depth, offset sideways and toward the glass */
type Ring = [number, number, number, number?, number?];
const M = 'globe' as const;
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** cloth: cream, tomato, avocado, harvest gold, sky, chocolate, white, navy, coral, sand */
const CLOTH: V3[] = [[0.62, 0.55, 0.42], [0.5, 0.09, 0.05], [0.2, 0.24, 0.07], [0.55, 0.33, 0.06], [0.2, 0.36, 0.52], [0.16, 0.085, 0.05], [0.7, 0.68, 0.62], [0.04, 0.06, 0.16], [0.6, 0.22, 0.14], [0.45, 0.34, 0.2]];
/** fibreglass mannequin skin: ivory, tan, dark brown */
const SKIN: V3[] = [[0.6, 0.45, 0.35], [0.42, 0.27, 0.17], [0.15, 0.085, 0.055]];

export interface Stage { k: Kit; /** half width, back wall depth (negative) and the floor and ceiling heights of the window */ s0: number; s1: number; y0: number; y1: number; d0: number; d1: number; lod: 0 | 1 | 2; pick: number }

/** the spotlight, baked: from above and in front, brighter near the middle of the stage */
const lit = (n: V3, y: number) => Math.min(1.25, 0.16 + 0.8 * Math.max(0, n[1] * 0.55 + n[2] * 0.62 + n[0] * 0.42) + 0.14 * y);

/** a lofted tube with smooth baked shading, open at the ends unless they pinch shut */
function loft(k: Kit, at: V3, turn: number, rings: Ring[], col: V3, seg: number, base: number) {
  const c = Math.cos(turn), sn = Math.sin(turn);
  const pt = (r: Ring, a: number): V3 => { const x = Math.cos(a) * r[1] + (r[3] ?? 0), z = Math.sin(a) * r[2] + (r[4] ?? 0); return [at[0] + x * c + z * sn, at[1] + r[0], at[2] - x * sn + z * c]; };
  const nr = (a: number, up: number): V3 => { const x = Math.cos(a), z = Math.sin(a), l = Math.hypot(1, up); return [(x * c + z * sn) / l, up / l, (-x * sn + z * c) / l]; };
  k.col = col;
  for (let i = 0; i + 1 < rings.length; i++) {
    const p = rings[i], q = rings[i + 1], up = (p[1] - q[1]) / Math.max(0.02, q[0] - p[0]);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2, m = (a + b) / 2, n = nr(m, up), g = (w: number, y: number) => lit(nr(w, up), (y + at[1] - base) / 2);
      if (q[1] < 0.004) k.poly(M, [pt(p, b), pt(p, a), pt(q, a)], n, [g(b, p[0]), g(a, p[0]), g(a, q[0])]);
      else if (p[1] < 0.004) k.poly(M, [pt(p, a), pt(q, a), pt(q, b)], n, [g(a, p[0]), g(a, q[0]), g(b, q[0])]);
      else k.poly(M, [pt(p, b), pt(p, a), pt(q, a), pt(q, b)], n, [g(b, p[0]), g(a, p[0]), g(a, q[0]), g(b, q[0])]);
    }
  }
  k.col = null;
}
/** a limb between joints, tapering */
function limb(k: Kit, pts: V3[], r: number[], col: V3, seg: number, base: number) {
  k.col = col;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u: V3 = [d[0] / l, d[1] / l, d[2] / l];
    const ref: V3 = Math.abs(u[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0]; let e: V3 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]]; const le = Math.hypot(...e); e = [e[0] / le, e[1] / le, e[2] / le];
    const f: V3 = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], P = (o: V3, q: number, w: number): [V3, V3] => { const c = Math.cos(w), s = Math.sin(w), n: V3 = [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s]; return [[o[0] + n[0] * q, o[1] + n[1] * q, o[2] + n[2] * q], n]; };
    for (let j = 0; j < seg; j++) { const w = (j / seg) * Math.PI * 2, v = ((j + 1) / seg) * Math.PI * 2, [p0, n0] = P(a, r[i], w), [p1, n1] = P(a, r[i], v), [p2] = P(b, r[i + 1], v), [p3] = P(b, r[i + 1], w), h = (y: number) => (y - base) / 2; k.poly(M, [p0, p1, p2, p3], [(n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2, (n0[2] + n1[2]) / 2], [lit(n0, h(p0[1])), lit(n1, h(p1[1])), lit(n1, h(p2[1])), lit(n0, h(p3[1]))]); }
  }
  k.col = null;
}

type Look = 'sundress' | 'maxi' | 'flares' | 'leisure' | 'sportshirt';
/** an adult mannequin, 1.76 m (women's looks) or 1.86 m (men's); no face, as store figures of the day had */
function mannequin(k: Kit, s: number, y: number, d: number, turn: number, look: Look, a: V3, b: V3, skin: V3, lod: 0 | 1) {
  const n = lod ? 6 : 10, m = lod ? 4 : 7, man = look === 'leisure' || look === 'sportshirt', H = man ? 1.86 : 1.76, q = H / 1.8, c = Math.cos(turn), sn = Math.sin(turn);
  const P = (x: number, h: number, z: number): V3 => [s + x * q * c + z * q * sn, y + h * q, d - x * q * sn + z * q * c], R = (rs: Ring[]): Ring[] => rs.map(([h, w, e, u, v]) => [h * q, w * q, e * q, (u ?? 0) * q, (v ?? 0) * q]);
  const at: V3 = [s, y, d], L = (rs: Ring[], col: V3, seg = n) => loft(k, at, turn, R(rs), col, seg, y);
  // neck and head: an egg, tilted a little back
  L([[1.46, 0.06, 0.06], [1.56, 0.052, 0.055], [1.6, 0.066, 0.08, 0, 0.01], [1.69, 0.08, 0.1, 0, 0.015], [1.77, 0.066, 0.085, 0, 0.005], [1.81, 0, 0]], skin);
  const shoe = man ? CLOTH[5] : mul(a, 0.6);
  if (look === 'sundress' || look === 'maxi') {
    const hem = look === 'maxi' ? 0.12 : 0.56, w = look === 'maxi' ? 0.36 : 0.33;
    if (look === 'sundress') for (const x of [-0.08, 0.08]) limb(k, [P(x, 0.62, 0), P(x * 0.95, 0.4, 0.01), P(x * 0.9, 0.09, -0.01)], [0.062 * q, 0.056 * q, 0.034 * q], skin, m, y);
    L([[hem, w, w * 0.85], [0.8, 0.24, 0.19], [0.98, 0.178, 0.135], [1.1, 0.128, 0.1], [1.27, 0.165, 0.14, 0, 0.022], [1.38, 0.15, 0.1]], a); L([[1.38, 0.15, 0.1], [1.45, 0.15, 0.07], [1.47, 0.05, 0.05]], skin); L([[1.075, 0.137, 0.108], [1.125, 0.134, 0.106]], b);
  } else {
    // flared trousers, knee to hem
    for (const x of [-0.09, 0.09]) { limb(k, [P(x, 0.92, 0), P(x * 1.05, 0.5, 0.012), P(x * 1.2, 0.05, 0)], [0.1 * q, 0.072 * q, 0.125 * q], b, lod ? 5 : 8, y); }
    if (look === 'flares') { L([[0.76, 0.2, 0.15], [0.96, 0.172, 0.13], [1.1, 0.135, 0.1], [1.27, 0.165, 0.14, 0, 0.022], [1.4, 0.13, 0.09]], a); L([[1.4, 0.13, 0.09], [1.45, 0.14, 0.07], [1.47, 0.05, 0.05]], skin); }
    else { L([[look === 'leisure' ? 0.74 : 0.88, 0.19, 0.14], [1.05, 0.165, 0.125], [1.27, 0.2, 0.145, 0, 0.01], [1.42, 0.2, 0.1], [1.5, 0.06, 0.06]], a);
      // the open collar: long 1974 points over a paler shirt front
      k.col = look === 'leisure' ? CLOTH[6] : mul(a, 1.3); const f = 0.158; k.poly(M, [P(-0.02, 1.2, f), P(0.02, 1.2, f), P(0.055, 1.47, 0.085)], [sn, 0, c], 0.95); k.poly(M, [P(-0.02, 1.2, f), P(0.055, 1.47, 0.085), P(-0.055, 1.47, 0.085)], [sn, 0, c], 0.95);
      if (!lod) for (const x of [-1, 1]) { const tri: V3[] = [P(x * 0.03, 1.47, 0.09), P(x * 0.13, 1.41, 0.125), P(x * 0.1, 1.31, 0.155)]; k.poly(M, x > 0 ? tri.reverse() : tri, [sn, 0, c], 1); } k.col = null; }
  }
  for (const x of [-0.1, 0.1]) { const p = P(x, 0, 0.05); k.col = shoe; k.box(M, p[0] - 0.045, p[0] + 0.045, y, y + 0.07, p[2] - 0.1, p[2] + 0.11, ['bottom', 'back'], 0.8, 0.5); k.col = null; }
  // arms: one hangs, the other bent at the hip
  const sh = man ? 0.215 : 0.17, sleeve = look === 'leisure' ? a : skin, up = look === 'sportshirt' || look === 'flares' ? a : sleeve;
  const hang = [P(-sh, 1.41, 0), P(-sh - 0.05, 1.12, 0.0), P(-sh - 0.06, 0.84, 0.06)], bent = [P(sh, 1.41, 0), P(sh + 0.13, 1.14, -0.03), P(sh - 0.02, 0.99, 0.13)], r = man ? [0.06, 0.05, 0.036] : [0.045, 0.036, 0.026];
  for (const g of [hang, bent]) { limb(k, [g[0], g[1]], [r[0] * q, r[1] * q], up, m, y); limb(k, [g[1], g[2]], [r[1] * q, r[2] * q], sleeve, m, y); }
  // a straw hat, a headscarf or short hair
  if (look === 'sundress') L([[1.735, 0.21, 0.23], [1.755, 0.09, 0.105], [1.85, 0.07, 0.085], [1.86, 0, 0]], CLOTH[9]); else if (look === 'maxi' || look === 'flares') L([[1.6, 0.088, 0.06, 0, -0.045], [1.7, 0.094, 0.098, 0, -0.012], [1.79, 0.075, 0.09], [1.83, 0, 0]], look === 'maxi' ? CLOTH[5] : b); else L([[1.64, 0.082, 0.06, 0, -0.04], [1.72, 0.09, 0.1, 0, -0.012], [1.8, 0.07, 0.09], [1.835, 0, 0]], CLOTH[5]);
}

/** who stands where: share of the width, depth share, turn, look, cloth shifts */
const SETS: { name: string; back: V3; floor: V3; cast: [number, number, number, Look, number, number][]; prop: 'panel' | 'sun' | 'trunks' | 'arch' | 'screen' }[] = [
  { name: 'SUMMER DRESSES', back: [0.5, 0.36, 0.12], floor: [0.36, 0.32, 0.26], cast: [[0.24, 0.5, 0.35, 'sundress', 0, 1], [0.5, 0.62, -0.1, 'maxi', 8, 6], [0.77, 0.46, -0.4, 'sundress', 4, 6]], prop: 'sun' },
  { name: "MEN'S LEISURE SUITS", back: [0.12, 0.17, 0.2], floor: [0.24, 0.17, 0.11], cast: [[0.33, 0.5, 0.3, 'leisure', 9, 9], [0.68, 0.56, -0.3, 'sportshirt', 1, 0]], prop: 'panel' },
  { name: 'GOING AWAY', back: [0.2, 0.33, 0.42], floor: [0.42, 0.34, 0.22], cast: [[0.26, 0.52, 0.3, 'flares', 6, 7], [0.55, 0.6, 0, 'sportshirt', 3, 5]], prop: 'trunks' },
  { name: 'EVENING', back: [0.17, 0.05, 0.09], floor: [0.1, 0.09, 0.09], cast: [[0.3, 0.55, 0.25, 'maxi', 6, 3], [0.66, 0.5, -0.3, 'leisure', 7, 7]], prop: 'arch' },
  { name: 'SPORTSWEAR', back: [0.42, 0.41, 0.37], floor: [0.2, 0.25, 0.11], cast: [[0.22, 0.48, 0.4, 'flares', 1, 6], [0.5, 0.62, 0.05, 'sportshirt', 4, 6], [0.78, 0.5, -0.35, 'flares', 3, 5]], prop: 'screen' },
];

/** dress one window. The glass is the caller's */
export function windowSet(g: Stage) {
  const { k, s0, s1, y0, y1, d0, d1, lod, pick } = g, S = SETS[pick % SETS.length], w = s1 - s0, hue = Math.floor(pick / SETS.length), f0 = y0 + 0.16, top = y1, back = d1;
  const q = (pts: V3[], n: V3, c: V3, gr: number[]) => { k.col = c; k.poly(M, pts, n, gr); k.col = null; };
  // the box: backdrop washed from above, darker at the foot and the corners; cheeks, stage, ceiling
  const mid = (y0 + top) / 2 + 0.2, half = (s0 + s1) / 2;
  for (const [a, b, ga, gb] of [[s0, half, 0.45, 0.95], [half, s1, 0.95, 0.45]] as const) { q([[a, y0, back], [b, y0, back], [b, mid, back], [a, mid, back]], [0, 0, 1], S.back, [ga * 0.5, gb * 0.6, gb, ga]); q([[a, mid, back], [b, mid, back], [b, top, back], [a, top, back]], [0, 0, 1], S.back, [ga, gb, gb * 0.75, ga * 0.7]); }
  q([[s0, y0, d0], [s0, y0, back], [s0, top, back], [s0, top, d0]], [1, 0, 0], S.back, [0.35, 0.4, 0.55, 0.4]); q([[s1, y0, back], [s1, y0, d0], [s1, top, d0], [s1, top, back]], [-1, 0, 0], S.back, [0.4, 0.35, 0.4, 0.55]);
  q([[s0, f0, back], [s0, f0, d0], [s1, f0, d0], [s1, f0, back]], [0, 1, 0], S.floor, [0.55, 0.8, 0.8, 0.55]); q([[s0, y0, d0 - 0.002], [s1, y0, d0 - 0.002], [s1, f0, d0 - 0.002], [s0, f0, d0 - 0.002]], [0, 0, 1], mul(S.floor, 0.5), [0.7, 0.7, 0.9, 0.9]);
  q([[s0, top, d0], [s0, top, back], [s1, top, back], [s1, top, d0]], [0, -1, 0], [0.2, 0.19, 0.17], [0.6, 0.6, 0.6, 0.6]);
  if (lod === 2) return;
  // something behind the figures
  const pc = CLOTH[(pick * 3 + 2) % CLOTH.length], z = back + 0.03;
  if (S.prop === 'sun') { k.col = CLOTH[(8 + hue) % 10]; const N = lod ? 12 : 20, c: V3 = [half + w * 0.18, y0 + 1.95, z], r = Math.min(0.8, w * 0.2); for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; k.poly(M, [c, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, z]], [0, 0, 1], 0.95); } k.col = null; }
  else if (S.prop === 'panel' || S.prop === 'screen') for (let i = 0; i < 3; i++) { const a = s0 + w * (0.14 + i * 0.26), b = a + w * 0.2, h = y0 + (S.prop === 'panel' ? 2.5 : 2.1 + (i % 2) * 0.3); q([[a, f0, z], [b, f0, z], [b, h, z], [a, h, z]], [0, 0, 1], i % 2 ? pc : mul(S.back, 1.9), [0.5, 0.5, 0.95, 0.95]); }
  else if (S.prop === 'arch') { const a = half - w * 0.2, b = half + w * 0.2; q([[a, f0, z], [b, f0, z], [b, y0 + 2.5, z], [a, y0 + 2.5, z]], [0, 0, 1], [0.45, 0.33, 0.13], [0.4, 0.4, 0.9, 0.9]); q([[a + 0.12, f0, z + 0.01], [b - 0.12, f0, z + 0.01], [b - 0.12, y0 + 2.38, z + 0.01], [a + 0.12, y0 + 2.38, z + 0.01]], [0, 0, 1], S.back, [0.35, 0.35, 0.6, 0.6]); }
  else { k.col = CLOTH[(5 + hue) % 10]; const a = s0 + w * 0.74, e = back + 0.35; k.box(M, a, a + 0.75, f0, f0 + 0.5, e, e + 0.4, ['bottom', 'back'], 0.95, 0.6); k.col = CLOTH[(3 + hue) % 10]; k.box(M, a + 0.08, a + 0.66, f0 + 0.5, f0 + 0.86, e + 0.03, e + 0.33, ['bottom', 'back'], 1, 0.75); k.col = CLOTH[1]; k.box(M, a - 0.34, a - 0.06, f0, f0 + 0.42, e + 0.12, e + 0.34, ['bottom', 'back'], 0.95, 0.6); k.col = null; }
  // the cast
  S.cast.forEach(([u, v, turn, look, a, b], i) => mannequin(k, s0 + w * u, f0, d0 + (back - d0) * v, turn, look, CLOTH[(a + hue * 3) % 10], CLOTH[(b + hue) % 10], SKIN[(i + pick) % 3], lod as 0 | 1));
  // the card on its easel, ruled lines standing for the copy; a big one now and then
  const cs = s0 + w * (pick % 2 ? 0.08 : 0.86), cw = 0.36, ch = 0.5, cd = d0 - 0.25; q([[cs, f0 + 0.05, cd], [cs + cw, f0 + 0.05, cd], [cs + cw, f0 + 0.05 + ch, cd - 0.12], [cs, f0 + 0.05 + ch, cd - 0.12]], [0, 0.2, 0.98], CLOTH[6], [0.85, 0.85, 1.05, 1.05]);
  for (const [t, h, l] of [[0.78, 0.1, 0.74], [0.6, 0.035, 0.6], [0.5, 0.035, 0.66], [0.2, 0.18, 0.34]]) { const ya = f0 + 0.05 + ch * t, da = cd - 0.12 * t + 0.006, m = cs + cw / 2, lw = (cw * l) / 2; q([[m - lw, ya, da], [m + lw, ya, da], [m + lw, ya + ch * h, da - 0.12 * h], [m - lw, ya + ch * h, da - 0.12 * h]], [0, 0.2, 0.98], h > 0.09 ? [0.45, 0.03, 0.02] : [0.05, 0.05, 0.06], [1, 1, 1, 1]); }
  // spotlight cans along the head of the glass, their lenses lit
  const ns = Math.max(2, Math.round(w / 1.2)); for (let i = 0; i < ns; i++) { const c = s0 + ((i + 0.5) * w) / ns, e = d0 - 0.28; k.col = [0.05, 0.05, 0.05]; k.box(M, c - 0.06, c + 0.06, top - 0.2, top, e - 0.06, e + 0.06, ['top', 'bottom'], 0.9, 0.6); q([[c - 0.05, top - 0.2, e - 0.05], [c + 0.05, top - 0.2, e - 0.05], [c + 0.05, top - 0.2, e + 0.05], [c - 0.05, top - 0.2, e + 0.05]], [0, -1, 0], [1.3, 1.15, 0.85], [1, 1, 1, 1]); }
}
