/**
 * Department-store show windows, 1974: a small stage behind clear plate glass (platform, backdrop, spotlights, a card) with two or three
 * mannequins, all adult figures, in summer clothes. Five sets for Mercy's and three for Krumpette's, their colors shifted window by window; the
 * card's words are narrative's (content/window_displays.json).
 *
 * All of it is drawn with the 'globe' set: a plain vertex color that glows a little after dusk, so the spotlights are baked into the vertex
 * colors and a window costs no light, texture or program of its own.
 */
import type { Kit } from '../kit';
import { strokes, strokeWidth } from './strokes';

type V3 = [number, number, number];
/** a ring of a loft: height, half width, half depth, offset sideways and toward the glass */
type Ring = [number, number, number, number?, number?];
const M = 'globe' as const;
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** cloth: cream, tomato, avocado, harvest gold, sky, chocolate, white, navy, coral, sand */
const CLOTH: V3[] = [[0.62, 0.55, 0.42], [0.5, 0.09, 0.05], [0.2, 0.24, 0.07], [0.55, 0.33, 0.06], [0.2, 0.36, 0.52], [0.16, 0.085, 0.05], [0.7, 0.68, 0.62], [0.04, 0.06, 0.16], [0.6, 0.22, 0.14], [0.45, 0.34, 0.2]];
/** fibreglass mannequin skin: ivory, tan, dark brown */
const SKIN: V3[] = [[0.6, 0.45, 0.35], [0.42, 0.27, 0.17], [0.15, 0.085, 0.055]];

export interface Stage { k: Kit; /** half width, back wall depth (negative) and the floor and ceiling heights of the window */ s0: number; s1: number; y0: number; y1: number; d0: number; d1: number; lod: 0 | 1 | 2; pick: number; store?: 'mercys' | 'krumpettes' }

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
interface Card { title: string; prices: string[]; copy: string }
type Prop = 'panel' | 'roofs' | 'trunks' | 'arch' | 'screen' | 'tables' | 'fans' | 'records';
interface Set { back: V3; floor: V3; cast: [number, number, number, Look, number, number][]; prop: Prop; card: Card }
/** an adult mannequin, 1.76 m (women's looks) or 1.86 m (men's); no face, as store figures of the day had */
function mannequin(k: Kit, s: number, y: number, d: number, turn: number, look: Look, a: V3, b: V3, skin: V3, lod: 0 | 1, odd = false) {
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
    for (const x of [-0.09, 0.09]) { limb(k, [P(x, 0.92, 0), P(x * 1.05, 0.5, 0.012), P(x * 1.2, odd && x > 0 ? 0.27 : 0.05, 0)], [0.1 * q, 0.072 * q, 0.125 * q], b, lod ? 5 : 8, y); }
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
const SETS: Record<'mercys' | 'krumpettes', Set[]> = {
  mercys: [
    { back: [0.5, 0.36, 0.12], floor: [0.36, 0.32, 0.26], cast: [[0.24, 0.5, 0.35, 'sundress', 0, 1], [0.48, 0.62, -0.1, 'maxi', 8, 6], [0.72, 0.46, -0.4, 'sundress', 4, 6]], prop: 'roofs', card: { title: 'SUMMER DRESSES', prices: ['COTTON SUNDRESS $18', 'MAXI DRESS $26', 'STRAW HAT $6'], copy: '96 DEGREES. DRESS LIKE YOU KNEW.' } },
    { back: [0.12, 0.17, 0.2], floor: [0.24, 0.17, 0.11], cast: [[0.33, 0.5, 0.3, 'leisure', 9, 9], [0.66, 0.56, -0.3, 'sportshirt', 1, 0]], prop: 'panel', card: { title: 'THE LEISURE SUIT', prices: ['LEISURE SUIT $55', 'SPORT SHIRT $8', 'SLACKS $14'], copy: 'NO TIE. NO VEST. NO COTTON.' } },
    { back: [0.2, 0.33, 0.42], floor: [0.42, 0.34, 0.22], cast: [[0.26, 0.52, 0.3, 'flares', 6, 7], [0.5, 0.6, 0, 'sportshirt', 3, 5]], prop: 'trunks', card: { title: 'GOING AWAY', prices: ['3-PIECE LUGGAGE $59', 'TRAVEL SLACKS $14', 'KNIT TOP $9'], copy: 'HOLDS A WEEK. OR A GRUDGE.' } },
    { back: [0.17, 0.05, 0.09], floor: [0.1, 0.09, 0.09], cast: [[0.3, 0.55, 0.25, 'maxi', 6, 3], [0.64, 0.5, -0.3, 'leisure', 7, 7]], prop: 'arch', card: { title: 'EVENING', prices: ['LONG DRESS $68', 'DINNER JACKET $85'], copy: 'FOR ONE NIGHT. OR 12 PAYMENTS.' } },
    { back: [0.27, 0.26, 0.23], floor: [0.2, 0.25, 0.11], cast: [[0.24, 0.48, 0.4, 'flares', 1, 6], [0.49, 0.62, 0.05, 'sportshirt', 4, 6], [0.73, 0.5, -0.35, 'flares', 3, 5]], prop: 'screen', card: { title: 'SPORTSWEAR', prices: ['KNIT TOP $9', 'FLARES $14', 'TENNIS SWEATER $16'], copy: 'MADE FOR TENNIS. WORN TO LUNCH.' } },
  ],
  krumpettes: [
    { back: [0.4, 0.38, 0.32], floor: [0.3, 0.29, 0.26], cast: [[0.3, 0.45, 0.3, 'flares', 2, 5], [0.58, 0.5, -0.2, 'sportshirt', 3, 7]], prop: 'tables', card: { title: 'IRREGULARS', prices: ['FLARES $5.97', 'SPORT SHIRT $3.97', 'SOCKS 3 PAIR $1'], copy: 'TWO SLEEVES. WE COUNTED.' } },
    { back: [0.2, 0.34, 0.36], floor: [0.34, 0.33, 0.3], cast: [[0.4, 0.45, 0.25, 'sundress', 8, 6]], prop: 'fans', card: { title: 'BEAT THE HEAT', prices: ['WINDOW FAN $16.88', 'FOLDING CHAIR $4.44', 'ICE TRAY 59¢'], copy: 'COOLER THAN THE SUBWAY. BARELY.' } },
    { back: [0.3, 0.24, 0.17], floor: [0.24, 0.18, 0.12], cast: [[0.36, 0.45, 0.3, 'leisure', 4, 4]], prop: 'records', card: { title: 'RECORDS & HI-FI', prices: ['LP ALBUMS $4.44', '45S 79¢', 'STEREO SET $89.95'], copy: 'LOUD ENOUGH FOR THE WHOLE FLOOR.' } },
  ],
};

/** dress one window. The glass is the caller's */
export function windowSet(g: Stage) {
  const { k, s0, s1, y0, y1, d0, d1, lod, pick } = g, store = g.store ?? 'mercys', L = SETS[store], S = L[pick % L.length], w = s1 - s0, hue = Math.floor(pick / L.length), f0 = y0 + 0.16, top = y1, back = d1;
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
  const flat = (a: number, b: number, u: number, v: number, c: V3, e = z, gr = [0.7, 0.7, 0.95, 0.95]) => q([[a, u, e], [b, u, e], [b, v, e], [a, v, e]], [0, 0, 1], c, gr);
  if (S.prop === 'roofs') { // a painted skyline: flat roofs, a water tank, a chimney
    const c = mul(S.back, 0.42), H = [1.5, 2.1, 1.75, 2.35, 1.6, 2.0]; H.forEach((h, i) => flat(s0 + (w * i) / 6, s0 + (w * (i + 1)) / 6, f0, y0 + h, mul(c, 0.85 + (i % 3) * 0.2)));
    const t = s0 + w * 0.57; flat(t - 0.2, t + 0.2, y0 + 2.5, y0 + 2.78, mul(c, 0.7)); for (const x of [-0.16, 0.12]) flat(t + x, t + x + 0.04, y0 + 2.35, y0 + 2.5, mul(c, 0.7)); q([[t - 0.24, y0 + 2.78, z], [t + 0.24, y0 + 2.78, z], [t, y0 + 2.9, z]], [0, 0, 1], mul(c, 0.7), [1, 1, 1]);
  } else if (S.prop === 'tables') { // plain tables heaped with clothes, a sagging paper banner
    for (const [a, i] of [[0.06, 0], [0.7, 1]] as const) { const x = s0 + w * a, e = back + 0.15; k.col = [0.42, 0.36, 0.26]; k.box(M, x, x + 1.15, f0 + 0.7, f0 + 0.76, e, e + 0.5, ['back'], 1, 0.5); for (const l of [0.04, 1.05]) k.box(M, x + l, x + l + 0.05, f0, f0 + 0.7, e + 0.42, e + 0.47, ['back', 'top', 'bottom'], 0.7, 0.5); for (let n = 0; n < 4; n++) { k.col = CLOTH[(n * 3 + i + hue) % 10]; const h = 0.12 + ((n * 7 + i) % 3) * 0.07; k.box(M, x + 0.05 + n * 0.27, x + 0.29 + n * 0.27, f0 + 0.76, f0 + 0.76 + h, e + 0.06, e + 0.44, ['back', 'bottom'], 1, 0.65); } k.col = null; }
    const b0 = s0 + w * 0.12, bw = w * 0.76, on = (u: number, v: number, o: number): V3 => [b0 + u, y0 + 2.28 - 0.3 * (u / bw) + v, z + o]; // orange on white, down at one end
    q([on(0, 0, 0), on(bw, 0, 0), on(bw, 0.58, 0), on(0, 0.58, 0)], [0, 0, 1], CLOTH[6], [0.9, 0.9, 1.05, 1.05]);
    for (const [t, v] of [['A LITTLE STALE.', 0.33], ['HALF THE PRICE.', 0.07]] as const) { const h = Math.min(0.18, (0.18 * (bw - 0.2)) / strokeWidth(t, 0.18)), u0 = (bw - strokeWidth(t, h)) / 2; k.col = [0.62, 0.2, 0.03]; strokes(t, h, h * 0.2, (p) => k.poly(M, p.map(([x, y]) => on(u0 + x, v + y, 0.006)), [0, 0, 1], 1)); k.col = null; }
  } else if (S.prop === 'fans') { // a wall of the same window fan, and the empty folding chair
    const n = Math.max(3, Math.round(w / 0.75)), r = 0.24, N = lod ? 6 : 12; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const x = s0 + ((i + 0.5) * w) / n, y = f0 + 0.95 + j * 0.62; flat(x - 0.28, x + 0.28, y - 0.28, y + 0.28, [0.5, 0.5, 0.46]); k.col = [0.1, 0.13, 0.15]; k.poly(M, Array.from({ length: N }, (_, a) => [x + Math.cos((a / N) * 6.2832) * r, y + Math.sin((a / N) * 6.2832) * r, z + 0.01] as V3), [0, 0, 1], 0.8); k.col = null; flat(x - 0.045, x + 0.045, y - 0.045, y + 0.045, [0.55, 0.3, 0.06], z + 0.02); }
    const x = s0 + w * 0.62, e = d0 - 0.75, C: V3 = [0.3, 0.33, 0.34]; k.col = CLOTH[(1 + hue) % 10]; k.box(M, x, x + 0.46, f0 + 0.43, f0 + 0.47, e - 0.22, e + 0.2, ['bottom'], 1, 0.6); k.box(M, x, x + 0.46, f0 + 0.6, f0 + 0.86, e - 0.27, e - 0.24, ['bottom'], 1, 0.7); k.col = null; for (const a of [0.01, 0.43]) { limb(k, [[x + a, f0, e + 0.2], [x + a, f0 + 0.86, e - 0.26]], [0.013, 0.013], C, 4, f0); limb(k, [[x + a, f0, e - 0.24], [x + a, f0 + 0.45, e + 0.17]], [0.013, 0.013], C, 4, f0); }
  } else if (S.prop === 'records') { // sleeves in a grid, plain blocks of color; a stereo and its speakers
    const n = Math.max(4, Math.round((w * 0.8) / 0.42)); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x = s0 + w * 0.1 + i * 0.42, y = f0 + 1.0 + j * 0.42; flat(x, x + 0.34, y, y + 0.34, CLOTH[(i * 7 + j * 3 + hue) % 10]); }
    const x = s0 + w * 0.56, e = back + 0.2; k.col = [0.14, 0.075, 0.035]; for (const [a, b, h] of [[0, 0.32, 0.6], [0.42, 1.02, 0.24], [1.12, 1.44, 0.6]]) k.box(M, x + a, x + b, f0, f0 + h, e, e + 0.36, ['back', 'bottom'], 1, 0.6); k.col = null; for (const a of [0.03, 1.15]) flat(x + a, x + a + 0.26, f0 + 0.04, f0 + 0.55, [0.05, 0.045, 0.04], e + 0.365); flat(x + 0.46, x + 0.98, f0 + 0.05, f0 + 0.18, [0.45, 0.45, 0.42], e + 0.365);
  }
  else if (S.prop === 'panel' || S.prop === 'screen') for (let i = 0; i < 3; i++) { const a = s0 + w * (0.14 + i * 0.26), b = a + w * 0.2, h = y0 + (S.prop === 'panel' ? 2.5 : 2.1 + (i % 2) * 0.3); q([[a, f0, z], [b, f0, z], [b, h, z], [a, h, z]], [0, 0, 1], i % 2 ? pc : mul(S.back, 1.9), [0.5, 0.5, 0.95, 0.95]); }
  else if (S.prop === 'arch') { const a = half - w * 0.2, b = half + w * 0.2; q([[a, f0, z], [b, f0, z], [b, y0 + 2.5, z], [a, y0 + 2.5, z]], [0, 0, 1], [0.45, 0.33, 0.13], [0.4, 0.4, 0.9, 0.9]); q([[a + 0.12, f0, z + 0.01], [b - 0.12, f0, z + 0.01], [b - 0.12, y0 + 2.38, z + 0.01], [a + 0.12, y0 + 2.38, z + 0.01]], [0, 0, 1], S.back, [0.35, 0.35, 0.6, 0.6]); }
  else { k.col = CLOTH[(5 + hue) % 10]; const a = s0 + w * 0.74, e = back + 0.35; k.box(M, a, a + 0.75, f0, f0 + 0.5, e, e + 0.4, ['bottom', 'back'], 0.95, 0.6); k.col = CLOTH[(3 + hue) % 10]; k.box(M, a + 0.08, a + 0.66, f0 + 0.5, f0 + 0.86, e + 0.03, e + 0.33, ['bottom', 'back'], 1, 0.75); k.col = CLOTH[1]; k.box(M, a - 0.34, a - 0.06, f0, f0 + 0.42, e + 0.12, e + 0.34, ['bottom', 'back'], 0.95, 0.6); k.col = null; }
  // the cast
  S.cast.forEach(([u, v, turn, look, a, b], i) => mannequin(k, s0 + w * u, f0, d0 + (back - d0) * v, turn, look, CLOTH[(a + hue * 3) % 10], CLOTH[(b + hue) % 10], SKIN[(i + pick) % 3], lod as 0 | 1, S.prop === 'tables' && look === 'flares'));
  if (S.prop === 'records') { const x = s0 + w * 0.36, y = f0 + 1.74, e = d0 + (back - d0) * 0.45; k.col = [0.05, 0.05, 0.055]; for (const sd of [-1, 1]) k.box(M, x + sd * 0.1 - 0.025, x + sd * 0.1 + 0.025, y - 0.05, y + 0.05, e - 0.05, e + 0.05, ['back'], 1, 0.7); k.box(M, x - 0.1, x + 0.1, y + 0.14, y + 0.165, e - 0.02, e + 0.02, ['back'], 1, 0.7); k.col = null; } // headphones, plugged into nothing
  // the card: title, the lead price, one line of copy broken in two; the other prices only up close on Ultra
  const kr = store === 'krumpettes', cw = 0.74, ch = 1.0, cs = s0 + (pick % 2 ? 0.12 : w - cw - 0.12), cd = d0 - 0.16, cy = f0 + 0.04, lean = 0.14, up: V3 = [0, 0.14, 0.99];
  const at = (u: number, v: number, o = 0): V3 => [cs + u, cy + v, cd - lean * (v / ch) + o], INK: V3 = kr ? [0.022, 0.035, 0.11] : [0.05, 0.05, 0.055], HEAD: V3 = kr ? INK : [0.45, 0.03, 0.02];
  q([at(0, 0), at(cw, 0), at(cw, ch), at(0, ch)], up, kr ? [0.62, 0.22, 0.03] : [0.66, 0.64, 0.58], [0.8, 0.8, 1.05, 1.05]);
  const line = (text: string, v: number, h: number, c: V3) => { const h1 = Math.min(h, (h * (cw - 0.1)) / strokeWidth(text, h)), u0 = (cw - strokeWidth(text, h1)) / 2; k.col = c; strokes(text, h1, h1 * 0.17, (p) => k.poly(M, p.map(([a, b]) => at(u0 + a, v + b, 0.004)), up, 1)); k.col = null; };
  const words = S.card.copy.split(' '); let cut = 1; for (let i = 1; i < words.length; i++) if (words.slice(0, i).join(' ').length <= S.card.copy.length / 2 + 2) cut = i;
  line(S.card.title, 0.8, 0.1, HEAD); const lead = S.card.prices[0]; if (kr) { const m = lead.lastIndexOf(' '); line(lead.slice(0, m), 0.66, 0.06, INK); line(lead.slice(m + 1), 0.42, 0.18, INK); } else line(lead, 0.6, 0.06, INK);
  if (!lod && !kr) S.card.prices.slice(1).forEach((t, i) => line(t, 0.48 - i * 0.11, 0.06, INK));
  line(words.slice(0, cut).join(' '), kr ? 0.24 : 0.2, 0.055, INK); line(words.slice(cut).join(' '), kr ? 0.13 : 0.09, 0.055, INK);
  if (!kr) { k.col = [0.45, 0.03, 0.02]; k.poly(M, [at(cw - 0.16, 0.92, 0.004), at(cw - 0.06, 0.92, 0.004), at(cw - 0.03, 0.945, 0.004), at(cw - 0.06, 0.97, 0.004), at(cw - 0.16, 0.97, 0.004)], up, 1); k.col = null; } // the little price ticket
  // spotlight cans along the head of the glass, their lenses lit
  const ns = Math.max(2, Math.round(w / 1.2)); for (let i = 0; i < ns; i++) { const c = s0 + ((i + 0.5) * w) / ns, e = d0 - 0.28; k.col = [0.05, 0.05, 0.05]; k.box(M, c - 0.06, c + 0.06, top - 0.2, top, e - 0.06, e + 0.06, ['top', 'bottom'], 0.9, 0.6); q([[c - 0.05, top - 0.2, e - 0.05], [c + 0.05, top - 0.2, e - 0.05], [c + 0.05, top - 0.2, e + 0.05], [c - 0.05, top - 0.2, e + 0.05]], [0, -1, 0], [1.3, 1.15, 0.85], [1, 1, 1, 1]); }
}
