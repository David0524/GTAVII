/**
 * The Hotel McAlpin (1912) from the photograph taken as it opened: Library of Congress, Detroit Publishing Co., det 4a24486, in which every storey
 * can be counted on the north-west corner. Heights read off that corner's edge (upright in the plate) and scaled to the surveyed 87 m.
 * 25 storeys: shops, arches, balconies, a plain attic; thirteen of brick; a white frieze with shells; three behind colonnettes and arches; one of
 * scale-patterned terracotta; one between the consoles; over the cornice an attic with round windows on the middle wing, and tiled pavilions.
 * In the plate the north front is about 41 m long (its windows are as wide as Broadway's only at that length); today's 61 m include the later
 * extension to the east, whose four window columns here follow the old rhythm by guess.
 * The shaft's iron and stone balconies are left out: ppmsca 70777 (1949-67) shows them gone. The south side and the back are not in either
 * picture and repeat the north's rhythm.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import { facesFromRing } from '../facade';
import type { Kit, MatKey } from '../kit';
import { earclip } from '../mass';
import { letters } from '../props';
import { farFlat, farTri } from './farFlat';
import { archRing, begin, paint, rnd, storey, type Group } from './mercys';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
export const outward = (r: P2[]): P2[] => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? [...r].reverse() : r; };
const STONE: MatKey = 'limestone_smooth', TERRA: MatKey = 'terracotta_buff';
const FAR_STONE: V3 = [0.4, 0.37, 0.31], FAR_BRICK: V3 = [0.15, 0.108, 0.082], TILE: V3 = [0.2, 0.085, 0.05];
/** the shaft's brick, the tint square.ts gives it: a paint color replaces the tint, so lighter courses are multiplied out here */
export const BRICK: V3 = [0.53, 0.64, 0.72];
const lighter = (v: number): V3 => [BRICK[0] * v, BRICK[1] * v, BRICK[2] * v];
/** the podium's cornice and the shaft's foot (m over the walk) */
export const PODIUM = 17.4;

/** the glass shader draws a room from its seed: hotel rooms take the seeds with cream side drapes or nets and, when lit, a bulb of some strength
 *  (nodes.ts: ck, fab, kind, bright), the windows of the 1949 photograph */
const fr1 = (v: number) => v - Math.floor(v);
const SEEDS = (() => { const dark: number[] = [], bulb: number[] = [], dim: number[] = [], tube: number[] = [], tv: number[] = [];
  for (let i = 1; i < 4000; i++) { const s = i / 4000, ck = fr1(s * 7.3) * 0.75 + 0.25, fab = fr1(s * 13.7), kind = fr1(s * 37.13), b = fr1(s * 91.7), drapes = ck > 0.47 && ck < 0.63 && fab > 0.62 && fab < 0.83, net = ck > 0.8 && ck < 0.88;
    if (drapes || net) dark.push(s); if (kind < 0.62) { if (b > 0.5) bulb.push(s); else if (b > 0.12) dim.push(s); } else if (kind > 0.66 && kind < 0.85) { if (b > 0.3 && b < 0.85) tube.push(s); } else if (kind > 0.88) tv.push(s); }
  return { dark, bulb, dim, tube, tv }; })();
/** of the lit rooms half have every lamp on, more than a third one weak bulb somewhere, one in fifteen a cool tube, one in thirty only the television */
const seed = (on: boolean) => { const q = on ? rnd() : 0, p = !on ? SEEDS.dark : q < 0.5 ? SEEDS.bulb : q < 0.9 ? SEEDS.dim : q < 0.967 ? SEEDS.tube : SEEDS.tv; return p[Math.floor(rnd() * p.length)]; };
/** the big rooms behind the arches (lobby, lounge, dining room): bulbs, never tubes, a shaded lamp somewhere; two in three with only a few lamps on */
const HALL = (() => { const fr = (v: number) => v - Math.floor(v), all = Array.from({ length: 3999 }, (_, i) => (i + 1) / 4000).filter((s) => fr(s * 37.13) < 0.6 && fr(s * 5.9) > 0.45 && s < 0.8), of = (a: number, b: number) => all.filter((s) => fr(s * 91.7) > a && fr(s * 91.7) < b); return { low: of(0.3, 0.52), high: of(0.64, 0.9) }; })();
const hall = () => { const p = rnd() < 0.68 ? HALL.low : HALL.high; return p[Math.floor(rnd() * p.length)]; };
/** drapes at an arch, seen dark against the room, no two windows alike: tied back high or low, drawn halfway, one side only, hanging straight; sun-faded cloth, now and then a
 *  shade pulled down behind them */
const CLOTH: V3[] = [[0.2, 0.15, 0.085], [0.17, 0.125, 0.085], [0.145, 0.135, 0.1], [0.23, 0.195, 0.14], [0.12, 0.09, 0.07]];
function drapes(k: Kit, c: number, y0: number, y1: number, d: number) {
  const h = y1 - y0, col = CLOTH[Math.floor(rnd() * CLOTH.length)], f = 0.8 + rnd() * 0.45, deep: V3 = [col[0] * f, col[1] * f, col[2] * f], style = rnd(), only = rnd() < 0.18 ? (rnd() < 0.5 ? -1 : 1) : 0, tie = 0.3 + rnd() * 0.22, full = 0.3 + rnd() * 0.28;
  if (rnd() < 0.42) { const b = y1 - h * (0.12 + rnd() * 0.48); paint([0.4, 0.36, 0.27], 0.9); k.wall('roofkit', c - 1.06, c + 1.06, b, y1, d - 0.004); }
  for (const e of [-1, 1]) { if (only && e !== only) continue; const w = full * (0.8 + rnd() * 0.45), drop = rnd() < 0.15 ? 0.12 + rnd() * 0.2 : 0, t = tie + (rnd() - 0.5) * 0.06;
    const P: [number, number][] = style < 0.45 ? [[drop, w * 0.75], [t * 0.7, w * 0.55], [t, w * 0.36], [t + 0.14, w * 0.62], [0.86, w * 0.92], [1, w]] /* tied */ : style < 0.8 ? [[drop, w * 0.62], [0.35, w * 0.66], [0.7, w * 0.74], [1, w * 0.8]] /* straight */ : [[drop, 0.62 + w * 0.5], [0.5, 0.66 + w * 0.5], [1, 0.7 + w * 0.5]]; // drawn nearly shut
    const x = c + e * 1.06, n = 5; for (let i = 0; i + 1 < P.length; i++) for (let q = 0; q < n; q++) { const [t0, w0] = P[i], [t1, w1] = P[i + 1], v = [1, 0.62, 0.9, 0.55, 0.8][q], at = (r: number, tt: number, ww: number): V3 => [x - e * ww * (r / n), y0 + tt * h, d + 0.002]; // (the cloth's folds)
      const z: V3[] = [at(q, t0, w0), at(q + 1, t0, w0), at(q + 1, t1, w1), at(q, t1, w1)]; paint(deep, v); k.poly('roofkit', e < 0 ? z : [...z].reverse(), [0, 0, 1]); } }
}
/** (the sashes stand 11 cm in: at 22 cm the flat view along W 34th lost every window behind its own jamb) */
/** cloth with a lamp behind it: parchment, cream, a red-shaded lamp's orange, tobacco, pale straw, faded peach */
const BACKLIT: V3[] = [[1.0, 0.66, 0.31], [1.05, 0.84, 0.55], [1.0, 0.47, 0.15], [0.62, 0.36, 0.13], [0.8, 0.76, 0.5], [0.95, 0.6, 0.38]];
/** what hangs behind a lit pane, a hand behind the glass and between the sash's own bars: a shade pulled down to any height, brightest where the lamp stands behind it, or drapes in folds
 *  with a bright gap; half the panes keep the shader's bare room (critics' first giveaway: every window one cream card) */
let K0: Kit | null = null;
/** a lit room with nothing drawn: a lamp as the brightest spot with its shine on the wall behind it, and something dark before it: a wardrobe's side, a bed's headboard, a chair's back,
 *  a picture, a bottle on the sill */
function furnish(k: Kit, s0: number, s1: number, y0: number, y1: number, d: number, r: number, q: number) {
  const a = s0 + 0.08, b = s1 - 0.08, W = b - a, H = y1 - y0, rail = y0 + 0.52 * H, x = a + W * (0.22 + 0.56 * fr1(r * 7.7)), y = y0 + H * (0.16 + 0.16 * q), um = k.uvMap;
  const dark = (P: [number, number][], c: V3, z = 0.003) => { k.uvMap = um; paint(c, 1); k.poly('roofkit', P.map(([s, v]): V3 => [Math.min(b, Math.max(a, s)), v, d + z]), [0, 0, 1]); }, box = (p: number, e: number, v0: number, v1: number, c: V3, z = 0.003) => { if (Math.min(b, e) - Math.max(a, p) > 0.03) dark([[p, v0], [e, v0], [e, v1], [p, v1]], c, z); };
  const WOOD: V3 = [0.075, 0.042, 0.024], foot = y0 + 0.06; if (r < 0.34) { const w = W * (0.2 + 0.2 * q); if (fr1(r * 31) < 0.5) box(a, a + w, foot, rail - 0.04, WOOD); else box(b - w, b, foot, rail - 0.04, WOOD); } else if (r < 0.6) box(x - 0.42, x + 0.42, foot, foot + H * 0.13, WOOD); else if (r < 0.78) { const c = a + W * (1 - fr1(r * 7.7)); box(c - 0.2, c + 0.2, foot, foot + H * 0.2, [0.1, 0.05, 0.035]); }
  if (fr1(r * 17) < 0.4) { const c = a + W * (0.25 + 0.5 * q), v = rail + H * 0.1; box(c - 0.15, c + 0.15, v, v + 0.2, [0.06, 0.05, 0.04]); box(c - 0.12, c + 0.12, v + 0.03, v + 0.17, [0.3, 0.27, 0.2], 0.008); }
  if (fr1(r * 23) < 0.2) { const c = a + W * q; box(c - 0.03, c + 0.03, foot, foot + 0.2, [0.03, 0.06, 0.03]); box(c - 0.012, c + 0.012, foot + 0.2, foot + 0.28, [0.03, 0.06, 0.03]); }
  if (q < 0.72) { const cl = (s: number) => Math.min(b, Math.max(a, s)); k.uvMap = () => [0, 2500]; const g = 0.75 + 0.5 * fr1(r * 41), P: V3[] = [[cl(x - 0.15), y, d + 0.004], [cl(x + 0.15), y, d + 0.004], [cl(x + 0.09), y + 0.2, d + 0.004], [cl(x - 0.09), y + 0.2, d + 0.004]]; k.lit('globe', P, P.map((): V3 => [0, 0, 1]), [[1.5 * g, 1.1 * g, 0.6 * g], [1.5 * g, 1.1 * g, 0.6 * g], [1.15 * g, 0.74 * g, 0.34 * g], [1.15 * g, 0.74 * g, 0.34 * g]]); box(x - 0.014, x + 0.014, foot, y, WOOD); }
  k.uvMap = um;
}
const hang = (s0: number, s1: number, y0: number, y1: number, d: number, lit: boolean, sd: number, l: Lod) => {
  const kind = fr1(sd * 37.13), q = rnd(), r2 = rnd(), r3 = rnd(); if (lit && K0 && l === 0 && kind <= 0.62 && q > 0.6 && s1 - s0 > 0.6 && y1 - y0 < 2.7) furnish(K0, s0, s1, y0, y1, d, r2, r3); if (!lit || kind > 0.62 || q > 0.6 || fr1(sd * 61.7) >= 0.75 /* (its sash is pushed up) */ || s1 - s0 < 0.6 || y1 - y0 > 2.7 || !K0) return;
  const k = K0, H = y1 - y0, e = 0.075, a = s0 + e, b = s1 - e, rail = y0 + 0.52 * H, halves: [number, number][] = l === 2 ? [[y0 + 0.05, y1 - 0.05]] : [[y0 + 0.055, rail - 0.04], [rail + 0.04, y1 - 0.075]];
  const c = BACKLIT[Math.floor(rnd() ** 1.35 * BACKLIT.length)], f = 0.3 + rnd() ** 1.5 * 0.85, lx = a + (b - a) * (0.1 + rnd() * 0.8), ly = y0 + H * (0.12 + rnd() * 0.3), hot = rnd() < 0.7 ? 0.5 + rnd() * 0.9 : 0.12, wide = 0.26 + rnd() * 0.22;
  const at = (s: number, y: number, v = 1): V3 => { const g = v * f * (0.5 + 0.18 * ((y0 + H - y) / H) + hot * Math.exp(-((s - lx) ** 2 + (y - ly) ** 2) / (wide * wide))); return [Math.min(1.5, c[0] * g), Math.min(1.35, c[1] * g * (1 + 0.12 * g)), Math.min(1.2, c[2] * g * (1 + 0.3 * g))]; };
  const sheet = (p0: number, p1: number, lo: [number, number], hi: [number, number], nx: number, ny: number, v: (n: number) => number) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u0 = i / nx, u1 = (i + 1) / nx, y = (u: number, w: number) => { const g = lo[0] + (lo[1] - lo[0]) * u, h = hi[0] + (hi[1] - hi[0]) * u; return g + (h - g) * w; }, x0 = p0 + (p1 - p0) * u0, x1 = p0 + (p1 - p0) * u1, P: V3[] = [[x0, y(u0, j / ny), d], [x1, y(u1, j / ny), d], [x1, y(u1, (j + 1) / ny), d], [x0, y(u0, (j + 1) / ny), d]];
    k.lit('globe', P, P.map((): V3 => [0, 0, 1]), P.map((z, n) => at(z[0], z[1], v(i + (n === 1 || n === 2 ? 1 : 0))))); } };
  const um = k.uvMap; k.uvMap = () => [0, 2500]; // (marked as a tube: by day the lamp is off and the cloth plain gray)
  if (q < 0.36) { // a shade: to the sill, or to anywhere; hung crooked, now and then torn along its foot
    const drop = rnd() < 0.27 ? 1 : 0.22 + rnd() * 0.66, foot = y1 - H * drop, tilt = drop === 1 ? 0 : (rnd() - 0.5) * (rnd() < 0.2 ? 0.26 : 0.05); for (const [lo, hi] of halves) { const f0 = Math.max(lo, foot - tilt), f1 = Math.max(lo, foot + tilt); if (Math.min(hi - f0, hi - f1) > 0.03) sheet(a, b, [f0, f1], [hi, hi], l === 2 ? 1 : 3, l === 2 ? 1 : 3, () => 1); }
  } else { // drapes, thicker than a shade: the lamp shows as a glow in the folds
    const w = 0.2 + rnd() * 0.26, only = rnd() < 0.2 ? (rnd() < 0.5 ? 0 : 1) : 2; for (const [lo, hi] of halves) for (const z of [0, 1]) { if (only !== 2 && only !== z) continue; const v = w * (0.85 + rnd() * 0.3) * (b - a); sheet(z ? b - v : a, z ? b : a + v, [lo, lo], [hi, hi], l === 2 ? 1 : 4, l === 2 ? 1 : 2, (n) => (n % 2 ? 0.34 : 0.62)); }
  }
  k.uvMap = um;
};
const ROOMS = { lit: 0.42, blinds: 0.3, seed, glow: 2.6, hang }, SASH = 0.11;

/** window columns along a front, P for a pair. North: metres from the Broadway corner, off the plate with its perspective taken out; the last four are the extension's */
type Col = { c: number; pair: boolean };
const NORTH: [number, string][] = [[3.3, 'S'], [7.4, 'P'], [11.5, 'S'], [15.8, 'P'], [20.5, 'P'], [25.2, 'P'], [29.5, 'S'], [33.6, 'P'], [37.7, 'S'], [43.6, 'S'], [47.9, 'P'], [52.4, 'P'], [56.9, 'S']];
const WING: [number, string][] = [[0.21, 'S'], [0.5, 'P'], [0.79, 'S']];
const rhythm = (len: number): [number, string][] => (len > 55 ? NORTH.map(([d, k]): [number, string] => [(len - d) / len, k]).reverse() : len > 30 ? NORTH.slice(0, 9).map(([d, k]): [number, string] => [d / 41, k]) : WING);
const colsFor = (len: number, front: boolean): Col[] => {
  if (front) return rhythm(len).map(([t, k]) => ({ c: t * len, pair: k === 'P' }));
  const n = len < 3 ? 0 : Math.max(1, Math.round((len - 1) / 5)); return Array.from({ length: n }, (_, i) => ({ c: ((i + 0.5) * len) / n, pair: false }));
};
/** the windows of a storey: a pair stands `gap` either side of its middle */
const row = (cols: Col[], y0: number, y1: number, w: number, gap: number): Group[] => cols.flatMap((q) => (q.pair ? [-gap, gap] : [0]).map((e): Group => ({ c: q.c + e, w, n: 1, y0, y1 })));

const disc = (k: Kit, m: MatKey, s: number, y: number, d: number, rx: number, ry: number, n: number) => k.poly(m, Array.from({ length: n }, (_, i): V3 => [s + rx * Math.cos((i * 2 * Math.PI) / n), y + ry * Math.sin((i * 2 * Math.PI) / n), d]), [0, 0, 1]);
/** a balustrade: slab, rail, end blocks, turned balusters (drawn as slim posts) */
function balcony(k: Kit, m: MatKey, a: number, b: number, y0: number, h: number, out: number, lod: Lod, corbels: number[] = []) {
  k.grime = 0.95; k.box(m, a - 0.06, b + 0.06, y0, y0 + 0.2, 0, out + 0.05, ['back'], 1, 0.4); k.box(m, a, b, y0 + h - 0.15, y0 + h, out - 0.24, out, [], 1, 0.6);
  for (const s of [a, b - 0.24]) { k.box(m, s, s + 0.24, y0 + 0.2, y0 + h - 0.15, out - 0.24, out - 0.01, ['top', 'bottom'], 0.95, 0.8); k.box(m, s, s + 0.2, y0 + h - 0.13, y0 + h - 0.02, 0, out - 0.24, ['back', 'front'], 0.95, 0.6); }
  const n = Math.max(2, Math.round((b - a - 0.6) / (lod ? 0.27 : 0.2))), st = (b - a - 0.6) / n; for (let i = 0; i < n; i++) { const s = a + 0.3 + (i + 0.5) * st; k.box(m, s - 0.05, s + 0.05, y0 + 0.2, y0 + h - 0.15, out - 0.17, out - 0.07, ['top', 'bottom', 'back'], 0.85, 0.7); }
  for (const s of corbels) { k.box(m, s - 0.13, s + 0.13, y0 - 0.3, y0, 0, out * 0.75, ['back', 'top'], 0.9, 0.5); k.box(m, s - 0.11, s + 0.11, y0 - 0.55, y0 - 0.3, 0, out * 0.4, ['back', 'top'], 0.85, 0.5); }
}

// ---------------------------------------------------------------- the podium over the shops: 4.7 to 17.6 m
/** cut joints in a smooth ashlar wall from y0 to y1: per joint a dark line between its two worn arrises, whose tilted faces take a raking sun or the shade (no
 *  relief in the texture: it read as plaster). `free` gives the stretches of wall clear of openings at a height */
export function joints(k: Kit, y0: number, y1: number, d: number, free: (y: number) => [number, number][], lod: Lod, course = 0.62, block = 1.36, tones = true, /** how dark the soot lies at a place (0 clean, 1 black) */ soot: (s: number, y: number) => number = () => 0) {
  if (lod === 2) return; const g = 0.016, r = 0.013, n = Math.floor((y1 - y0) / course); k.resetState(); const N = 0.62, C = Math.sqrt(1 - N * N);
  const q = (a: number, b: number, c: number, e: number, nl: V3, v: number) => { const m = (s: number, y: number) => v * (1 - soot(s, y)); k.poly(STONE, [[a, c, d], [b, c, d], [b, e, d], [a, e, d]], nl, [m(a, c), m(b, c), m(b, e), m(a, e)]); };
  // tall and low courses in turn; blocks of any length from 0.9 to 1.9 m, no joint over the one below; the mortar mostly black, here and there gone pale or pointed anew
  const at = (i: number) => (i >= n ? y0 + n * course : y0 + i * course + (i % 2 ? 0.06 : 0)), hs = (i: number, j: number) => Math.abs(Math.sin(i * 12.9898 + j * 78.233 + y0 * 3.7) * 43758.5453) % 1, mortar = (i: number, j: number) => { const h = hs(i + 31, j); return h > 0.86 ? 0.62 : 0.17 + h * 0.3; };
  let below: number[] = []; const seams = (i: number) => { const o: number[] = []; if (block > 5) return o; for (let s = -1.2 + hs(i, 0), j = 1; s < 70; j++) { s += block * (0.66 + hs(i, j) * 0.72); if (below.some((x) => Math.abs(x - s) < 0.22)) s += 0.3; o.push(s); } below = o; return o; };
  for (let i = 0; i <= n; i++) { const y = at(i), up = at(i + 1);
    if (i) for (const [a, b] of free(y)) if (b - a > 0.05) { for (let s = a, j = 0; s < b - 1e-4; j++) { const e = b - s < 2.4 ? b : s + 1.2 + hs(i, j + 200) * 1.2; q(s, e, y - g / 2, y + g / 2, [0, 0, 1], mortar(i, j + Math.round(a * 7))); s = e; } q(a, b, y + g / 2, y + g / 2 + r, [0, -N, C], 0.95); q(a, b, y - g / 2 - r, y - g / 2, [0, N, C], 1.05); }
    if (i === n) break; // every block a little lighter, darker, warmer or grayer than its neighbor, as they came from the quarry and took the soot
    const S = seams(i), mid = (y + up) / 2;
    if (tones) for (const [a, b] of free(mid)) { const cut = [a, ...S.filter((s) => s > a + 0.12 && s < b - 0.12), b]; for (let j = 0; j + 1 < cut.length; j++) { const s0 = cut[j], s1 = cut[j + 1], v = 0.88 + rnd() * 0.2 - (rnd() < 0.07 ? 0.09 : 0), w = (rnd() - 0.5) * 0.06, c = y + g / 2, e = Math.min(y1, up - g / 2); k.col = [0.92 * v * (1 + w), 0.92 * v, 0.95 * v * (1 - w)]; k.wall(STONE, s0, s1, c, e, d - 0.003, [1 - soot(s0, c), 1 - soot(s1, c), 1 - soot(s1, e), 1 - soot(s0, e)]); } }
    k.col = null; for (const [a, b] of free(mid)) S.forEach((s, j) => { if (s < a + 0.12 || s > b - 0.12) return; const c = y + g / 2 + r, e = up - g / 2 - r; q(s - g / 2, s + g / 2, c, e, [0, 0, 1], mortar(i, j + 90)); q(s - g / 2 - r, s - g / 2, c, e, [N, 0, C], 1); q(s + g / 2, s + g / 2 + r, c, e, [-N, 0, C], 1); }); }
}
/** a banquet in one hall on W 34th tonight, every lamp on behind four neighboring arches. GUESS: that the hotel let function rooms is known, not which arches were theirs */
const PARTY = HALL.high[Math.floor(HALL.high.length * 0.5)];
/** the hall seen through its net curtains: brightest round a chandelier, darker toward the floor and the far side; tied drapes at the edges */
function banquet(k: Kit, c: number, y0: number, y1: number, d: number, q: number) {
  const um = k.uvMap, cx = c + ((q * 0.618) % 1 - 0.5) * 0.9, cy = 4.15 + ((q * 0.37) % 1) * 0.35; k.uvMap = () => [0, 2500]; // (a lamp's mark: by day the nets are plain gray)
  const at = (s: number, y: number): V3 => { const g = 0.3 + 0.95 * Math.exp(-((s - cx) ** 2 / 1.1 + (y - cy) ** 2 / 1.5)) + 0.1 * Math.max(0, (y - 3) / 3); return [1.3 * g, 0.92 * g * (0.94 + 0.1 * g), 0.5 * g * (0.8 + 0.3 * g)]; };
  const P = (z: [number, number][]) => { const v = z.map(([s, y]): V3 => [s, y, d]); k.lit('globe', v, v.map((): V3 => [0, 0, 1]), z.map(([s, y]) => at(s, y))); };
  for (const [a, b] of [[c - 1.06, c - 0.1], [c + 0.1, c + 1.06]]) for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const s = (n: number) => a + ((b - a) * n) / 4, y = (n: number) => y0 + ((y1 - y0) * n) / 7; P([[s(i), y(j)], [s(i + 1), y(j)], [s(i + 1), y(j + 1)], [s(i), y(j + 1)]]); }
  for (let i = 0; i < 8; i++) { const g = (n: number): [number, number] => [c + 1.06 * Math.cos((Math.PI * n) / 8), y1 + 0.02 + 1.06 * Math.sin((Math.PI * n) / 8)]; P([[c, y1 + 0.02], g(i), g(i + 1)]); }
  k.uvMap = um; for (const e of [-1, 1]) { const x = c + e * 1.06, w = [0.5, 0.36, 0.2, 0.44], h = [y1, 3.9, 2.9, y0]; for (let i = 0; i < 3; i++) for (let n = 0; n < 4; n++) { const z: V3[] = [[x - (e * w[i + 1] * n) / 4, h[i + 1], d + 0.004], [x - (e * w[i + 1] * (n + 1)) / 4, h[i + 1], d + 0.004], [x - (e * w[i] * (n + 1)) / 4, h[i], d + 0.004], [x - (e * w[i] * n) / 4, h[i], d + 0.004]]; paint([0.2, 0.07, 0.05], [1, 0.6, 0.9, 0.55][n]); k.poly('roofkit', e < 0 ? z : [...z].reverse(), [0, 0, 1]); } }
}
const wingArches = (from: number, len: number) => [0.21, 0.5, 0.79].map((t) => from + t * len);
/** each front of the podium: where its arches stand, and the recess with two columns at a light court */
const PODIUM_FRONTS: { arches: (L: number) => number[]; court?: number }[] = [
  { arches: (L) => rhythm(L).map(([t]) => t * L) }, { arches: () => wingArches(0, 16.4), court: 19.4 }, { arches: () => wingArches(1, 16.2), court: 20.6 }, { arches: (L) => wingArches(0, L) }, { arches: (L) => rhythm(L).map(([t]) => t * L) },
];
export const podiumBuild = (base: P2[]): BuildingSpec['build'] => (k, oy, lod, t, part) => {
  const lift = 4.7, H = PODIUM + 0.2 - lift, BELT = 1.35;
  for (let i = 0; i + 1 < base.length; i++) {
    begin(k, lod, t, 5652 + i * 17); K0 = k; const { fr, L } = t.frameFor(base[i], base[i + 1], oy); k.f = fr; const F = PODIUM_FRONTS[i], court = F.court, arches = [...F.arches(L), ...(court ? [court] : [])], flat = F.arches(L);
    if (part === 'distant') { k.col = FAR_STONE; k.uvMap = (s, y) => [64 * (i + 1) + (s / L) * arches.length, 400 + (y / H) * 2]; k.wall('farwall', 0, L, -0.1, H); k.uvMap = null; k.col = null; continue; }
    // the belt under the arches, a balustrade let into it below each
    paint(null, 0.95); if (lod === 2) k.box(STONE, -0.05, L + 0.05, 0, BELT, 0, 0.24, ['back'], 1, 0.4); else { // a niche behind the balusters, 21 cm deep, its back in their shade
      const N0 = 0.32, N1 = BELT - 0.24, W = 0.95, e = [-0.05, ...arches.flatMap((c) => [c - W, c + W]), L + 0.05]; k.box(STONE, -0.05, L + 0.05, 0, N0, 0, 0.24, ['back', 'top'], 0.75, 0.4); k.box(STONE, -0.05, L + 0.05, N1, BELT, 0, 0.24, ['back'], 1, 0.6);
      for (let q = 0; q < e.length; q += 2) k.box(STONE, e[q], e[q + 1], N0 - 0.002, N1 + 0.002, 0, 0.24, ['back', 'top', 'bottom'], 1, 0.6); for (const c of arches) { k.wall(STONE, c - W, c + W, N0 - 0.002, N1 + 0.002, 0.03, [0.3, 0.3, 0.42, 0.42]); k.poly(STONE, [[c - W, N0, 0.24], [c + W, N0, 0.24], [c + W, N0, 0.03], [c - W, N0, 0.03]], [0, 1, 0], [0.42, 0.42, 0.24, 0.24]); /* pigeons and forty years of dust */ } }
    if (lod < 2) { k.box(STONE, -0.1, L + 0.1, BELT - 0.2, BELT, 0.24, 0.36, ['back'], 1, 0.5); k.box(STONE, -0.1, L + 0.1, 0, 0.22, 0.24, 0.34, ['back'], 1, 0.4); }
    if (lod < 2) for (const c of arches) { const n = 9; for (let q = 0; q < n; q++) { const v = 0.6 + ((q * 0.618 + c) % 1) * 0.12; paint([0.92 * v, 0.9 * v, 0.88 * v], 0.95); /* round posts catch the whole sky: sooted darker than the flat wall, or they stand out as white stripes */  const s = c - 0.84 + (q * 1.68) / (n - 1); k.lathe(STONE, [s, 0.32, 0.145], [0, 1, 0], lod ? [[0.07, 0], [0.09, 0.3], [0.07, BELT - 0.56]] : [[0.075, 0], [0.045, 0.1], [0.085, 0.32], [0.045, 0.6], [0.075, BELT - 0.56]], lod ? 5 : 8, [false, false]); } /* turned balusters, let into the belt */ }
    // the arches, then the windows with their balconies
    paint(null, 0.97); storey(STONE, L, BELT, 7.3, arches.map((c, q): Group => ({ c, w: 2.15, n: 2, y0: BELT + 0.08, y1: 6.45, arch: true, on: i === 0 && q >= 6 && q <= 9 ? PARTY : undefined })), 0.6, { lit: 0.46 /* at half past nine half the lounges and meeting rooms are dark */, blinds: 0.05, whole: true, seed: hall }); if (lod < 2) arches.forEach((c, q) => { if (i === 0 && q >= 6 && q <= 9) banquet(k, c, BELT + 0.1, 5.375, -0.588, q); else if (rnd() < 0.82) drapes(k, c, BELT + 0.1, 5.4, -0.585); });
    const over = flat.map((c): Group => ({ c, w: 1.35, n: 1, y0: 9.2, y1: 10.95 })); paint(null, 0.97); storey(STONE, L, 7.3, H - 0.95, over, 0.34, { ...ROOMS, lit: 0.45 });
    if (lod < 2) {
      for (const c of arches) { paint(null, 1); archRing({ c, w: 2.15, n: 1, y0: BELT, y1: 6.45, arch: true }, STONE, 0.42, 0.09); k.box(STONE, c - 0.26, c + 0.26, 6.35, 7.15, 0, 0.3, ['back'], 1, 0.5); }
      for (const c of flat) balcony(k, STONE, c - 1.1, c + 1.1, 7.95, 1.18, 0.62, lod, [c - 0.85, c + 0.85]);
      if (court) { // the light court's front: two columns before the arch under their own entablature, a plain panel over it
        paint(null, 0.95); for (const e of [-1.75, 1.75]) { k.box(STONE, court + e - 0.42, court + e + 0.42, BELT, BELT + 0.3, 0, 0.72, ['back', 'bottom']); k.lathe(STONE, [court + e, BELT + 0.3, 0.36], [0, 1, 0], [[0.36, 0], [0.31, 0.12], [0.31, 1.6], [0.26, 4.5], [0.36, 4.7]], lod ? 10 : 18, [false, false]); }
        k.box(STONE, court - 2.35, court + 2.35, 6.4, 6.95, 0, 0.66, ['back'], 1, 0.45); k.box(STONE, court - 2.55, court + 2.55, 6.95, 7.25, 0, 0.95, ['back'], 1, 0.4); k.box(STONE, court - 1.6, court + 1.6, 8.3, 10.9, 0, 0.05, ['back']); disc(k, STONE, court, 11.3, 0.14, 0.5, 0.36, 10);
      }
    }
    paint(null, 1); k.box(STONE, -0.1, L + 0.1, H - 0.95, H - 0.6, 0, 0.2, ['back'], 0.95, 0.6); k.box(STONE, -0.45, L + 0.45, H - 0.6, H, 0, 0.62, ['back'], 1, 0.35);
    { const shut = (y: number): [number, number][] => [...(y < 7.35 ? arches.map((c): [number, number] => [c - 1.56, c + 1.56]) : []), ...(y > 7.3 && y < 9.25 ? flat.map((c): [number, number] => [c - 1.22, c + 1.22]) : []), ...(y >= 9.1 && y < 11.1 ? flat.map((c): [number, number] => [c - 0.8, c + 0.8]) : []), ...(court ? [[court - 2.6, court + 2.6] as [number, number]] : [])].sort((a, b) => a[0] - b[0]);
      joints(k, BELT, H - 0.95, 0.0065, (y) => { const o: [number, number][] = []; let s = 0; for (const [a, b] of shut(y)) { if (a > s) o.push([s, a]); s = Math.max(s, b); } if (s < L) o.push([s, L]); return o; }, lod, 0.62, 1.36, true, (s, y) => { // thickest under the balconies and the cornice, thin where rain washes the wall between them, in broad clouds
        let v = 0.05 + 0.05 * Math.sin(s * 0.41 + y * 0.63 + i * 2) + 0.04 * Math.sin(s * 1.13 - y * 0.87) + 0.3 * Math.exp((y - (H - 0.95)) / 0.7) + 0.13 * Math.exp((BELT - y) / 0.55); if (y < 7.97) for (const c of flat) { const x = Math.max(0, Math.abs(s - c) - 1); v += 0.36 * Math.exp((y - 7.95) / 1.1 - (x / 0.45) ** 2); } return Math.min(0.62, Math.max(0, v)); }); }
    if (lod < 2) { // rain carries the soot down from the balconies' brackets and floors, the arches' sills and keystones
      const run = (a: number, b: number, y: number, h: number, e: number, d = 0.006) => { k.rgb = [e, b - a, rnd()]; k.uvMap = (s, v) => [(s - a) / (b - a), (y - v) / h]; k.wall('streak', a, b, y - h, y, d); k.rgb = null; k.uvMap = null; };
      for (const c of flat) { const wet = rnd() ** 1.6; // one balcony drips from one side only, the next hardly at all, a third has a broad old stain down past the arch
        for (const e of [-0.85, 0.85]) { if (rnd() < 0.3 + wet * 0.6) { const w = 0.12 + rnd() * 0.5, x = c + e + (rnd() - 0.5) * 0.35; run(x - w / 2, x + w / 2, 7.95, 0.5 + wet * 5 * rnd() + rnd() * 1.2, 0.3 + wet * 0.7 + rnd() * 0.3, 0.0085); } if (rnd() < wet) { const w = 0.3 + rnd() * 0.9, x = c + e * (1.3 + rnd() * 0.5); run(x - w / 2, x + w / 2, 7.95 + (rnd() < 0.4 ? 0.9 : 0), 1.5 + rnd() * 5, 0.3 + rnd() * 0.55, 0.009); } }
        if (rnd() < 0.65) { const a = c - 1.15 + rnd() * 0.8, b = c + 1.15 - rnd() * 0.8; run(a, b, 7.95, 0.3 + rnd() * 1.2, 0.45 + rnd() * 0.6, 0.0095); } if (rnd() < 0.4) run(c - 0.9, c + 0.9, 9.05, 0.35, 0.6, 0.0085); }
      for (const c of arches) for (const e of [-1, 1]) { const w = 0.2 + rnd() * 0.35, a = c + e * 0.97; run(Math.min(a, a + e * w), Math.max(a, a + e * w), BELT - 0.2, 0.5 + rnd() * 0.4, 0.55 + rnd() * 0.3, 0.246); } // (beside the niches: across them it hung as a veil before the balusters)
      for (let s = 0.2; s < L - 2; s += 3.6) run(s, Math.min(L, s + 3.6), BELT, 0.23, 0.5, 0.244);
      // soot below the cornice, on the piers
      const xs = [0, ...over.flatMap((g) => [g.c - 0.8, g.c + 0.8]), L]; for (let q = 0; q < xs.length; q += 2) { const a = xs[q], b = xs[q + 1]; if (b - a < 0.3) continue; const h = 1 + rnd() * 1.5; k.rgb = [0.4 + rnd() * 0.4, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), (H - 0.95 - y) / h]; k.wall('streak', a, b, H - 0.95 - h, H - 0.95, 0.006); k.rgb = null; k.uvMap = null; }
    }
  }
  k.resetState(); if (part === 'distant') farFlat(k, outward(base), oy + H - 0.2); else for (const tr of earclip(base)) k.worldPoly('roof', tr.map((i): V3 => [base[i][0], oy + H - 0.2, base[i][1]]), [0, 1, 0]);
};
export const podiumShadow = (base: P2[]): BuildingSpec['proxy'] => (k, oy, t) => { const H = PODIUM + 0.2 - 4.7; for (let i = 0; i + 1 < base.length; i++) { const { fr, L } = t.frameFor(base[i], base[i + 1], oy); k.f = fr; k.wall('shadow', 0, L, -0.4, H - 0.1, -0.5); k.box('shadow', 0, L, H - 0.55, H - 0.05, -0.55, 0.58, ['back']); } };

// ---------------------------------------------------------------- the shaft and the crown: local heights over PODIUM
const Y = { brick: 3.6, white: 47.6, belt: 50.5, arcade: 52.1, garland: 61.4, scales: 62.7, consoles: 64.9, cornice: 66.8, tiles: 68.2, top: 69.6 };
const FL = (Y.white - Y.brick) / 13;
export const shaftFaces = (ring: P2[]): FaceSpec[] => facesFromRing(outward(ring), { minStreet: 2, bay: 4.1, margin: 0.7 });
export const isFront = (f: FaceSpec) => { const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2; return mz < -892 || mz > -832.5 || (mx < -302 && Math.abs(f.b[1] - f.a[1]) > 8); };
export const shaftBuild = (ring: P2[]): BuildingSpec['build'] => (k, oy, lod, t, part) => {
  shaftFaces(ring).forEach((f, i) => {
    const front = isFront(f), l: Lod = part === 'distant' || !front ? 2 : lod; begin(k, l, t, 5656 + i * 13); K0 = k; const { fr, L: len } = t.frameFor(f.a, f.b, oy); k.f = fr; if (len < 0.05) return;
    const cols = colsFor(len, front);
    if (part === 'distant') { // the drawn-window material past 260 m
      const nb = Math.max(1, cols.reduce((a, q) => a + (q.pair ? 2 : 1), 0)), run = (y0: number, y1: number, n: number, c: V3) => { k.col = c; k.grime = 1; k.uvMap = (s, y) => [64 * (i + 1) + (s / len) * nb, 400 + ((y - y0) / (y1 - y0)) * n]; k.wall('farwall', 0, len, y0, y1); k.uvMap = null; };
      run(-0.3, Y.brick, 1, FAR_STONE); run(Y.brick, Y.white, 13, FAR_BRICK); run(Y.white, Y.arcade, 1, FAR_STONE); run(Y.arcade, Y.garland, 3, [0.28, 0.21, 0.16]); run(Y.garland, Y.cornice, 2, FAR_STONE); k.uvMap = () => [0, -5]; k.col = FAR_STONE; k.box('farwall', 0, len, Y.cornice, Y.top, 0, front ? 1.3 : 0.2, ['back'], 1, 0.5); k.uvMap = null; k.col = null; return;
    }
    const soot = (s0: number, s1: number, y: number, h: number, e: number) => { k.rgb = [e, s1 - s0, rnd()]; k.uvMap = (s, v) => [(s - s0) / (s1 - s0), (y - v) / h]; k.wall('streak', s0, s1, y - h, y, 0.026); k.rgb = null; k.uvMap = null; };
    // the attic of the stone base, sunk panels between its windows
    paint(null, 0.95); let gs = row(cols, 0.9, 2.9, 1.12, 0.78); storey(STONE, len, -0.3, Y.brick, gs, 0.24, { ...ROOMS, lit: 0.4 });
    if (front) { paint(null, 1); k.box(STONE, -0.14, len + 0.14, Y.brick - 0.3, Y.brick, 0, 0.24, ['back'], 1, 0.4); if (l < 2) for (let q = 0; q <= cols.length; q++) { const a = q ? cols[q - 1].c + (cols[q - 1].pair ? 1.9 : 1.1) : 0.5, b = q < cols.length ? cols[q].c - (cols[q].pair ? 1.9 : 1.1) : len - 0.5; if (b - a > 0.7) { paint(null, 0.8); for (const [s0, s1, y0, y1] of [[a, b, 0.8, 0.86], [a, b, 2.84, 2.9], [a, a + 0.06, 0.86, 2.84], [b - 0.06, b, 0.86, 2.84]]) k.wall(STONE, s0, s1, y0, y1, 0.012); } } }
    // thirteen storeys of brick: a white sill with an ear at each end, a frame of raised brick round every opening
    for (let q = 0; q < 13; q++) {
      const y0 = Y.brick + q * FL, high = PODIUM + y0 > 30; k.resetState(); gs = row(cols, y0 + 0.7, y0 + 2.82, 1.16, 0.78); paint(lighter(0.9 + Math.abs(Math.sin((q + 1) * 4.7 + i * 2.3)) * 0.15 + (q > 9 ? 0.03 : 0)), 0.95); /* no two floors of brick quite alike: laid in lots, pointed at different times */ storey('brick', len, y0, y0 + FL, gs, SASH, ROOMS); if (l === 2) continue;
      for (const g of gs) { k.grime = 0.95; const a = g.c - g.w / 2 - 0.12, b = g.c + g.w / 2 + 0.12; k.box(STONE, a, b, g.y0 - 0.15, g.y0, 0, 0.1, high ? ['back', 'top', 'left', 'right'] : ['back'], 1, 0.8); if (!high) for (const s of [a, b - 0.18]) k.wall(STONE, s, s + 0.18, g.y0 - 0.26, g.y0 - 0.13, 0.05); if (rnd() < (high ? 0.6 : 0.75)) soot(a, b, g.y0 - 0.14, 0.5 + rnd() * 1.3, 0.4 + rnd() * 0.55);
        if (rnd() < 0.09 && PODIUM + y0 < 55) { const s = g.c; paint(null, 0.8); k.box('acunit', s - 0.33, s + 0.33, g.y0 + 0.03, g.y0 + 0.45, -0.16, 0.3, ['back', 'top'], 0.9, 0.6); k.grime = 0.35; k.wall('acunit', s - 0.28, s + 0.28, g.y0 + 0.08, g.y0 + 0.4, 0.302); } }
      if (l === 0 || PODIUM + y0 < 46) for (const q2 of cols) { const hw = (q2.pair ? 0.78 : 0) + 0.58 + 0.3, a = q2.c - hw, b = q2.c + hw, c = y0 + 0.38, d = y0 + 3.08; paint(lighter(1.18), 0.95); k.wall('brick', a, b, d - 0.2, d, 0.022); k.wall('brick', a, a + 0.2, c, d - 0.2, 0.022); k.wall('brick', b - 0.2, b, c, d - 0.2, 0.022); paint(null, 0.5); k.wall('brick', a, b, d - 0.25, d - 0.2, 0.01); if (rnd() < 0.06) { paint(lighter(1.1 + rnd() * 0.14), 0.95); k.wall('brick', a - 0.4, b + 0.3, d, d + 0.35, 0.008); } }
    }
    // the white frieze: windows between shells on brick panels, a running wave below, a corbelled balustrade over it
    k.resetState(); paint(null, 0.97); storey(TERRA, len, Y.white, Y.belt, row(cols, Y.white + 0.65, Y.white + 2.5, 1.05, 0.74), 0.14, ROOMS);
    if (l < 2) { k.box(TERRA, -0.08, len + 0.08, Y.white, Y.white + 0.32, 0, 0.1, ['back'], 1, 0.5); for (let q = 0; q <= cols.length; q++) { const a = q ? cols[q - 1].c + (cols[q - 1].pair ? 1.45 : 0.72) : 0.3, b = q < cols.length ? cols[q].c - (cols[q].pair ? 1.45 : 0.72) : len - 0.3, c = (a + b) / 2, w = Math.min(1.1, (b - a) / 2 - 0.08); if (w < 0.35) continue; paint(null, 0.8); k.wall('brick', c - w, c + w, Y.white + 0.75, Y.white + 2.4, 0.012); paint(null, 1); k.poly(TERRA, Array.from({ length: 9 }, (_, e): V3 => { const g = Math.PI * (1 + e / 8); return [c + Math.min(0.62, w - 0.1) * Math.cos(g), Y.white + 1.95 + 0.72 * Math.sin(g), 0.07]; }), [0, 0, 1]); disc(k, TERRA, c, Y.white + 2.05, 0.075, Math.min(0.5, w - 0.12), 0.17, 8); } }
    if (front) { paint(null, 1); k.box(TERRA, -0.55, len + 0.55, Y.belt + 0.2, Y.belt + 0.5, 0, 0.75, ['back'], 1, 0.35); if (l < 2) { const n = Math.round(len / 0.95); for (let q = 0; q < n; q++) { const s = ((q + 0.5) * len) / n; k.box(TERRA, s - 0.14, s + 0.14, Y.belt, Y.belt + 0.2, 0, 0.62, ['back', 'top'], 0.85, 0.5); } } k.box(TERRA, -0.2, len + 0.2, Y.belt + 0.5, Y.arcade, 0, 0.4, ['back'], 1, 0.7); } 
    k.wall(TERRA, 0, len, Y.belt, Y.arcade);
    if (l < 2) for (const g of row(cols, 0, 1, 1, 0.74)) { paint([0.16, 0.13, 0.1], 0.8); k.wall('roofkit', g.c - 0.55, g.c + 0.55, Y.belt + 0.68, Y.arcade - 0.22, 0.406); paint(null, 1); for (let e = 0; e < 5; e++) k.wall(TERRA, g.c - 0.48 + e * 0.22, g.c - 0.4 + e * 0.22, Y.belt + 0.68, Y.arcade - 0.22, 0.42); }
    arcade(k, t, len, cols, l, front);
    // the garland band with its bosses, the storey of white scales, the storey between the consoles
    k.resetState(); paint(null, 0.95); k.wall(TERRA, 0, len, Y.garland, Y.scales); if (front) { paint(null, 1); k.box(TERRA, -0.1, len + 0.1, Y.garland, Y.garland + 0.16, 0, 0.12, ['back'], 1, 0.5); k.box(TERRA, -0.22, len + 0.22, Y.scales - 0.28, Y.scales, 0, 0.24, ['back'], 1, 0.45); }
    if (l < 2) { const n = Math.max(2, Math.round(len / 2.9)); for (let q = 0; q < n; q++) disc(k, TERRA, ((q + 0.5) * len) / n, Y.garland + 0.62, 0.09, 0.27, 0.38, l ? 8 : 14); paint(null, 0.72); for (let q = 0; q < n; q++) k.wall(TERRA, ((q + 0.18) * len) / n + 0.35, ((q + 0.82) * len) / n - 0.35 + 0.35, Y.garland + 0.34, Y.garland + 0.86, 0.008); }
    const wg = row(cols, Y.scales + 0.45, Y.scales + 1.85, 0.98, 0.74); paint(null, 0.95); storey(TERRA, len, Y.scales, Y.consoles, wg, 0.14, ROOMS);
    if (l < 2) { const xs = [0.15, ...wg.flatMap((g) => [g.c - 0.68, g.c + 0.68]), len - 0.15]; for (let q = 0; q < xs.length; q += 2) { const a = xs[q], b = xs[q + 1]; if (b - a < 0.4) continue; paint(null, 0.8); k.wall(TERRA, a, b, Y.scales + 0.25, Y.consoles - 0.25, 0.008); if (l === 0) { paint(null, 0.42); const n = Math.floor((b - a) / 0.4); for (let r = 0; r < 5; r++) for (let e = 0; e < n - (r % 2); e++) { const s = a + (b - a - n * 0.4) / 2 + (e + 0.5 + (r % 2) * 0.5) * 0.4, y = Y.scales + 0.42 + r * 0.33; k.poly(TERRA, [[s - 0.13, y + 0.1, 0.014], [s - 0.09, y, 0.014], [s + 0.09, y, 0.014], [s + 0.13, y + 0.1, 0.014]], [0, 0, 1]); } } } }
    paint(null, 0.85); k.wall(TERRA, 0, len, Y.consoles, Y.cornice);
    if (!front) { paint(null, 1); k.wall(TERRA, 0, len, Y.cornice, Y.top); return; }
    paint(null, 1); k.box(TERRA, -0.2, len + 0.2, Y.consoles, Y.consoles + 0.18, 0, 0.22, ['back'], 1, 0.45);
    k.wall(TERRA, 0, len, Y.cornice, Y.cornice + 0.36); const n = Math.round(len / 0.8), st = len / n;
    if (l < 2) for (let q = 0; q <= n; q++) { const s = Math.min(len - 0.16, Math.max(0.16, q * st)); paint(null, 1); // the scrolled consoles, a bracket over each under the cornice; between them panels, and by turns a small window
      k.box(TERRA, s - 0.12, s + 0.12, Y.consoles + 0.18, Y.consoles + 0.75, 0, 0.24, ['back', 'bottom'], 1, 0.7); k.box(TERRA, s - 0.12, s + 0.12, Y.consoles + 0.75, Y.cornice - 0.12, 0, 0.42, ['back'], 1, 0.6); k.box(TERRA, s - 0.13, s + 0.13, Y.cornice - 0.12, Y.cornice + 0.34, 0, 1.25, ['back', 'top'], 0.9, 0.4);
      if (q < n) { const c = s + st / 2; if (q % 3 === 1) { k.rgb = t.glassRGB(rnd() < 0.4, seed(false), 0.2, 99, 0.95); k.uvMap = (a, y) => [a - c, y - Y.consoles - 0.45]; k.wall('glass', c - 0.2, c + 0.2, Y.consoles + 0.45, Y.consoles + 1.4, 0.01); k.rgb = null; k.uvMap = null; } else { paint(null, 0.6); disc(k, TERRA, c, Y.consoles + 0.95, 0.012, 0.16, 0.4, 6); } } }
    paint(null, 1); k.box(TERRA, -1.5, len + 1.5, Y.cornice + 0.34, Y.cornice + 0.72, 0, 1.5, ['back'], 1, 0.3); k.box(TERRA, -1.72, len + 1.72, Y.cornice + 0.72, Y.tiles, 0, 1.72, ['back'], 1, 0.45);
    // the tiled slope over it
    paint(TILE, 0.95); k.poly('roofkit', [[-1.6, Y.tiles, 1.6], [len + 1.6, Y.tiles, 1.6], [len - 0.3, Y.top, -0.3], [0.3, Y.top, -0.3]], [0, 0.8, 0.6]);
    for (const e of [0, 1]) { const x = (v: number) => (e ? len - v : v), tri: V3[] = [[x(-1.6), Y.tiles, 1.6], [x(0.3), Y.top, -0.3], [x(0.3), Y.tiles, -0.3]]; k.poly('roofkit', tri, [e ? 0.7 : -0.7, 0, -0.7]); k.poly('roofkit', [...tri].reverse(), [e ? 0.7 : -0.7, 0, -0.7]); } // the hip's end, seen where the slope stops at a light court
    if (l < 2) { paint([TILE[0] * 0.6, TILE[1] * 0.6, TILE[2] * 0.6], 1); for (let q = 1; q < 6; q++) { const u = q / 6, y = Y.tiles + u * (Y.top - Y.tiles), d = 1.6 - u * 1.9; k.poly('roofkit', [[-1.6 + u * 1.9, y + 0.008, d + 0.006], [len + 1.6 - u * 1.9, y + 0.008, d + 0.006], [len + 1.6 - u * 1.9, y + 0.045, d - 0.04], [-1.6 + u * 1.9, y + 0.045, d - 0.04]], [0, 0.8, 0.6]); } }
    if (l < 2) for (const [y, h, e, d] of [[Y.cornice + 0.3, 1.7, 0.9, 0.03], [Y.scales - 0.3, 0.9, 0.7, 0.03], [Y.garland - 0.02, 2.2, 0.8, 0.035], [Y.belt + 0.02, 1.8, 0.85, 0.03]]) for (let q = 0; q < Math.round(len / 3.4); q++) { const w = 3.4, a = q * w + 0.05; if (rnd() < 0.85 && a + w < len) { k.rgb = [e * (0.6 + rnd() * 0.4), w, rnd()]; k.uvMap = (s, v) => [(s - a) / w, (y - v) / h]; k.wall('streak', a, a + w, y - h, y, d); k.rgb = null; k.uvMap = null; } }
    k.resetState();
  });
  if (part === 'distant') farFlat(k, outward(ring), oy + Y.top);
};
/** the three storeys of the crown: brick set with white studs, and at every window column a tall bay of white terracotta: two storeys between
 *  medallioned strips, a balcony on brackets, the third storey under an arch */
function arcade(k: Kit, t: FacadeTools, len: number, cols: Col[], l: Lod, front: boolean) {
  const D = 0.42, W0 = Y.arcade + 0.25, SP = Y.arcade + 5.75; k.resetState(); paint(null, 0.95);
  const bay = (q: Col) => ({ c: q.c, r: q.pair ? 1.42 : 0.6, strip: q.pair ? 0.42 : 0.36, spring: q.pair ? SP + 1.75 : SP + 2.3 });
  t.wallWithHoles(k, 'brick', 0, len, Y.arcade, Y.garland, l === 2 ? [] : cols.map((q) => { const b = bay(q); return { s0: b.c - b.r, s1: b.c + b.r, y0: W0, y1: b.spring, arch: true }; }), 0);
  const N = 10, G = l === 2 ? 0.03 : -D + 0.012, glass = (c: number, w: number, y0: number, y1: number, arch = false) => { const on = rnd() < 0.55, h = y1 - y0; k.rgb = t.glassRGB(on, seed(on), w / 2, rnd() < 0.4 ? h * (0.4 + rnd() * 0.5) : 99, h); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', c - w / 2, c + w / 2, y0, y1, G); if (arch) { const a: V3[] = [], b: V3[] = []; for (let i = 0; i <= 6; i++) { const g = Math.PI * (1 - i / 6); a.push([c + (w / 2) * Math.cos(g), y1, G]); b.push([c + (w / 2) * Math.cos(g), y1 + (w / 2) * Math.sin(g), G]); } k.strip('glass', a, b); } k.rgb = null; k.uvMap = null; };
  for (const q of cols) {
    const { c, r, strip, spring } = bay(q), s0 = c - r, s1 = c + r, arc: V3[] = [], rear: V3[] = [], base: V3[] = [];
    for (let i = 0; i <= N; i++) { const g = Math.PI * (1 - i / N), x = c + r * Math.cos(g), y = spring + r * Math.sin(g); arc.push([x, y, 0]); rear.push([x, y, l === 2 ? 0.015 : -D]); base.push([x, spring, l === 2 ? 0.015 : -D]); }
    paint(null, 0.9);
    if (l < 2) { k.poly(TERRA, [[s0, W0, 0], [s0, W0, -D], [s0, spring, -D], [s0, spring, 0]], [1, 0, 0], [0.85, 0.5, 0.5, 0.85]); k.poly(TERRA, [[s1, W0, -D], [s1, W0, 0], [s1, spring, 0], [s1, spring, -D]], [-1, 0, 0], [0.5, 0.85, 0.85, 0.5]); k.poly(TERRA, [[s0, W0, -D], [s0, W0, 0], [s1, W0, 0], [s1, W0, -D]], [0, 1, 0], 0.8); k.grime = 0.6; k.strip(TERRA, arc, rear, true); k.grime = 0.82; }
    k.wall(TERRA, s0 - 0.005, s1 + 0.005, W0 - 0.005, spring + 0.005, l === 2 ? 0.015 : -D); k.strip(TERRA, base, rear);
    const at = q.pair ? [-0.78, 0.78] : [0], w = q.pair ? 0.94 : 1.04;
    for (const e of at) {
      glass(c + e, w, W0 + 0.12, W0 + 2.0); glass(c + e, w, W0 + 3.2, W0 + 5.05); glass(c + e * 0.8, q.pair ? 0.86 : 0.9, SP + 0.35, q.pair ? SP + 1.75 : spring - 0.02, true);
      if (l < 2) { paint([0.36, 0.25, 0.17], 1); k.wall('roofkit', c + e - 0.38, c + e + 0.38, W0 + 2.18, W0 + 3.02, G + 0.004); paint(null, 1); k.poly(TERRA, ([[-0.1, 2.24], [0.1, 2.24], [0.24, 2.62], [0.12, 2.96], [-0.12, 2.96], [-0.24, 2.62]] as P2[]).map(([a, b]): V3 => [c + e + a, W0 + b, G + 0.012]), [0, 0, 1]); }
    }
    if (l === 2) { if (front) { paint(null, 0.9); for (const e of [-1, 1]) k.wall(TERRA, e < 0 ? s0 - strip : s1, e < 0 ? s0 : s1 + strip, W0, spring, 0.02); k.wall(TERRA, s0 - strip, s1 + strip, SP - 0.35, SP + 0.75, 0.04); } continue; }
    // medallioned strips either side, a colonnette up the middle of a pair, capitals under the balcony
    for (const e of [-1, 1]) { const a = e < 0 ? s0 - strip : s1, b = a + strip, m = (a + b) / 2; paint(null, 1); k.box(TERRA, a, b, W0 - 0.25, spring, 0, 0.12, ['back', 'bottom'], 1, 0.8); paint(null, 0.62); k.wall(TERRA, a + 0.07, b - 0.07, W0, spring - 0.05, 0.126); paint(null, 1); for (let y = W0 + 0.3; y < spring - 0.1; y += l ? 0.86 : 0.62) disc(k, TERRA, m, y, 0.17, 0.15, 0.15, l ? 6 : 12); k.box(TERRA, a - 0.05, b + 0.05, SP - 0.62, SP - 0.25, 0, 0.3, ['back', 'top'], 0.95, 0.5); }
    paint(null, 1); if (q.pair) { k.lathe(TERRA, [c, W0, -0.12], [0, 1, 0], [[0.2, 0], [0.16, 0.15], [0.16, 4.7], [0.24, 5.05]], l ? 8 : 14, [false, false]); k.box(TERRA, c - 0.26, c + 0.26, W0 + 5.05, SP - 0.25, -D, 0.25, ['back', 'top'], 0.95, 0.5); k.box(TERRA, c - 0.13, c + 0.13, SP, SP + 1.75, -D, -D + 0.16, ['back', 'bottom']); }
    balcony(k, TERRA, s0 - strip - 0.12, s1 + strip + 0.12, SP - 0.25, 1.2, 0.82, l);
    archRing({ c, w: r * 2, n: 1, y0: SP, y1: spring + r, arch: true }, TERRA, strip, 0.12); paint(null, 1); const n = q.pair ? 9 : 5; for (let i = 0; i < n; i++) { const g = Math.PI * (1 - (i + 0.5) / n), R = r + strip / 2; disc(k, TERRA, c + R * Math.cos(g), spring + R * Math.sin(g), 0.165, 0.13, 0.13, l ? 6 : 12); }
    if (q.pair) { paint([0.36, 0.25, 0.17], 1); disc(k, 'roofkit', c, SP + 2.5, G + 0.006, 0.4, 0.42, 12); paint(null, 1); disc(k, TERRA, c, SP + 2.5, G + 0.014, 0.17, 0.33, 8); }
  }
  // the studs
  if (l < 2) { paint(null, 1); const st = 1.04; for (let r = 0; r < 17; r++) { const y = Y.arcade + 0.55 + r * 0.52; if (y > Y.garland - 0.2) break; for (let s = 0.4 + (r % 2) * (st / 2); s < len - 0.3; s += st) { if (cols.some((q) => { const b = bay(q); return Math.abs(s - b.c) < b.r + b.strip + 0.22; })) continue; k.wall(TERRA, s - 0.065, s + 0.065, y - 0.065, y + 0.065, 0.03); } } }
}
export const shaftShadow = (ring: P2[]): BuildingSpec['proxy'] => (k, oy, t) => { for (const f of shaftFaces(ring)) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.5, Y.tiles, -0.5); if (isFront(f)) { k.box('shadow', 0, L, Y.cornice + 0.4, Y.tiles - 0.05, -0.55, 1.65, ['back']); k.box('shadow', 0, L, Y.belt + 0.22, Y.arcade - 0.05, -0.55, 0.36, ['back']); } } };
export const SHAFT_H = Y.top;

// ---------------------------------------------------------------- over the cornice
const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => outward([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
/** a brick block with round windows in white frames, a white band and cornice; a balustrade, or a tiled hip, on top */
function pavilion(k: Kit, oy: number, lod: Lod, t: FacadeTools, ring: P2[], h: number, o: { rail?: boolean; hip?: number; eyes?: number; y0?: number }, far: boolean) {
  const y0 = o.y0 ?? 0; facesFromRing(ring, { minStreet: 1 }).forEach((f, i) => {
    begin(k, lod ? 2 : 0, t, 91 + i * 7 + ring.length); K0 = k; const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; if (L < 0.05) return;
    if (far) { k.col = FAR_BRICK; k.uvMap = () => [0, -5]; k.wall('farwall', 0, L, y0, h); k.uvMap = null; k.col = null; return; }
    paint(null, 0.9); k.wall('brick', 0, L, y0, h - 0.9); paint(null, 1); k.box(TERRA, -0.05, L + 0.05, h - 0.9, h - 0.4, 0, 0.1, ['back'], 1, 0.6); k.box(TERRA, -0.4, L + 0.4, h - 0.4, h, -0.3, 0.42, [], 1, 0.4);
    if (o.eyes) { const n = Math.max(1, Math.round(L / o.eyes)); for (let q = 0; q < n; q++) { const c = ((q + 0.5) * L) / n, y = y0 + (h - 0.9 - y0) * 0.58, r = 0.52; paint(null, 1); for (const [a, b] of [[r + 0.02, r + 0.26]]) { const A: V3[] = [], B: V3[] = []; for (let e = 0; e <= 16; e++) { const g = Math.PI - (e / 16) * Math.PI * 2; A.push([c + a * Math.cos(g), y + a * Math.sin(g), 0.07]); B.push([c + b * Math.cos(g), y + b * Math.sin(g), 0.07]); } k.strip(TERRA, A, B); } k.box(TERRA, c - 0.3, c + 0.3, y - r - 0.4, y - r - 0.12, 0, 0.12, ['back']); paint([0.03, 0.032, 0.036], 1); disc(k, 'roofkit', c, y, 0.03, r + 0.04, r + 0.04, 16); } }
    if (o.rail) { paint(null, 1); k.box(TERRA, 0, L, h + 0.92, h + 1.08, -0.2, 0.04, []); const n = Math.max(1, Math.round(L / 3.6)); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.25, Math.max(0.25, (q * L) / n)); k.box(TERRA, s - 0.25, s + 0.25, h, h + 1.12, -0.24, 0.07, ['bottom']); } if (!lod) for (let s = 0.7; s < L - 0.6; s += 0.32) k.box(TERRA, s - 0.06, s + 0.06, h, h + 0.92, -0.14, -0.02, ['top', 'bottom', 'back']); else for (let s = 0.7; s < L - 0.6; s += 0.55) k.wall(TERRA, s - 0.12, s + 0.12, h, h + 0.92, -0.06); }
  });
  k.resetState(); const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, z0 = Math.min(...zs) - 0.5, z1 = Math.max(...zs) + 0.5, Yh = oy + h;
  if (o.hip) { // four tiled slopes to a ridge along the longer side
    const wide = x1 - x0 > z1 - z0, r = (wide ? z1 - z0 : x1 - x0) / 2, a: V3 = wide ? [x0 + r, Yh + o.hip, (z0 + z1) / 2] : [(x0 + x1) / 2, Yh + o.hip, z0 + r], b: V3 = wide ? [x1 - r, Yh + o.hip, (z0 + z1) / 2] : [(x0 + x1) / 2, Yh + o.hip, z1 - r], q: V3[] = [[x0, Yh, z0], [x1, Yh, z0], [x1, Yh, z1], [x0, Yh, z1]];
    const sides: [V3[], V3][] = wide ? [[[q[1], q[0], a, b], [0, r, -o.hip]], [[q[3], q[2], b, a], [0, r, o.hip]], [[q[0], q[3], a], [-o.hip, r, 0]], [[q[2], q[1], b], [o.hip, r, 0]]] : [[[q[0], q[3], b, a], [-o.hip, r, 0]], [[q[2], q[1], a, b], [o.hip, r, 0]], [[q[1], q[0], a], [0, r, -o.hip]], [[q[3], q[2], b], [0, r, o.hip]]];
    for (const [p, n] of sides) { const m = Math.hypot(...n), nn = n.map((v) => v / m) as V3; if (far) { for (let e = 1; e + 1 < p.length; e++) farTri(k, [p[0], p[e], p[e + 1]]); } else { k.rgb = TILE; k.worldPoly('roofkit', p, nn); k.rgb = null; } }
  } else if (far) farFlat(k, ring, Yh); else for (const tr of earclip(ring)) k.worldPoly('roof', tr.map((i): V3 => [ring[i][0], Yh - 0.1, ring[i][1]]), [0, 1, 0]);
}
/** what stands on the roof, by the map record it replaces: the attic of the middle wing with the pavilions; two plain bulkheads; the south pavilion; a skylight */
const MIDDLE = outward([[-312.4, -868.2], [-279, -868.2], [-279, -856], [-307.6, -856]]);
const ROOF: Record<number, { ring: P2[]; h: number; parts: (k: Kit, oy: number, l: Lod, t: FacadeTools, far: boolean) => void }> = {
  5657: { ring: MIDDLE, h: 5.4, parts: (k, oy, l, t, far) => { pavilion(k, oy, l, t, MIDDLE, 5.4, { rail: true, eyes: 4.6 }, far); pavilion(k, oy, l, t, rect(-303, -279.6, -866.4, -857.8), 7.6, { hip: 2.3, y0: 5.2 }, far); pavilion(k, oy, l, t, rect(-272, -256.6, -890.4, -879), 6.2, { hip: 2.7, eyes: 5 }, far); } },
  5658: { ring: rect(-270.2, -263.2, -867.2, -862), h: 4.2, parts: (k, oy, l, t, far) => pavilion(k, oy, l, t, rect(-270.2, -263.2, -867.2, -862), 4.2, {}, far) },
  5659: { ring: rect(-261.6, -255.4, -860, -852.6), h: 3.6, parts: (k, oy, l, t, far) => pavilion(k, oy, l, t, rect(-261.6, -255.4, -860, -852.6), 3.6, {}, far) },
  5660: { ring: rect(-272, -256.6, -845.4, -834), h: 6.2, parts: (k, oy, l, t, far) => pavilion(k, oy, l, t, rect(-272, -256.6, -845.4, -834), 6.2, { hip: 2.7, eyes: 5 }, far) },
  5661: { ring: rect(-292, -284, -843, -838), h: 1.5, parts: (k, oy, l, t, far) => pavilion(k, oy, l, t, rect(-292, -284, -843, -838), 1.5, {}, far) },
};
export function roofSpec(o: { id: number; h: number; ring: P2[] }, tint: BuildingSpec['tint'], seat: P2[]): BuildingSpec {
  const R = ROOF[o.id], faces = facesFromRing(R.ring, { minStreet: 1 });
  return { id: `mcalpin_roof_${o.id}`, name: 'Hotel McAlpin, roof', address: '50 West 34th Street', gameId: o.id, bbox: bboxOf(outward(o.ring)), collapse: 'faces', seat, lift: 86.8, floors: [{ kind: 'single', h: R.h }], cornice: { h: 0, proj: 0 }, roofH: R.h, reveal: 0.2, tint, faces, blades: [], ownFar: true,
    cut: { ring: o.ring.flat(), h: o.h }, build: (k, oy, lod, t, part) => R.parts(k, oy, part === 'distant' ? 2 : lod, t, part === 'distant'), proxy: (k, oy, t) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.3, R.h - 0.1, -0.25); } } };
}
/** the letter band of the corner store on its white ground (ppmsca 70777 shows one there, and a color postcard of the 1950s a pale band with a clothier's letters round the W 33rd corner): the trade, no real name */
export function letterBand(k: Kit, len: number, a: number, b: number, text: string, lod: Lod, soot = 1) {
  const y0 = 4.78, y1 = 5.98; void len; k.resetState(); paint([0.4 * soot, 0.365 * soot, 0.295 * soot], 0.95); k.box('roofkit', a, b, y0, y1, 0.2, 0.44, ['back'], 0.8, 0.95); /* the stone's own tone, sooted from above */ paint([0.05, 0.04, 0.035], 1); letters(k, 'roofkit', text, (a + b) / 2, y0 + 0.22, 0.45, 0.76, 0.1, lod ? 2 : 0, 0.24); k.resetState();
}
