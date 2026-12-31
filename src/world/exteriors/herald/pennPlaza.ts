/**
 * Two Penn Plaza's forecourt on Seventh Avenue as it was built (1968), after the city's tax photograph of block 781 lot 2 (1983 to 1988): from the sidewalk three broad low steps,
 * a landing, three more steps, then the platform the slab stands on; between the flights big planters of tan pebble-surfaced concrete, stepped, with a dark
 * recessed band and dense shrubs; square lanterns on dark posts on the sidewalk. Step and planter heights are read off the man in the picture; how many flights there were and
 * how wide is a GUESS (the picture shows one). Whether 1974 looked the same is not proven, only by its style.
 */
import { FORECOURT } from '../../frontSolids';
import type { FacadeTools } from '../facade';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
/** true in the merge in which engine has raised the walkable ground (docs/exteriors/raised_ground.json): without that the player and everybody else would wade through the platform */
export const PLAZA_LIVE = FORECOURT.live;

export const RISE = 0.15, TREAD = 0.36, LINE = 18.15 /* the sidewalk's inner edge, m from the slab's face */, LAND = 3.3 /* the landing's depth */, UP = 6 * RISE;
const D1 = LINE - 3 * TREAD, D2 = D1 - LAND, D3 = D2 - 3 * TREAD;
/** the flights along the front (m from the south end of the slab's 111 m); the middle one leads to the revolving doors */
export const FLIGHTS: P2[] = [[14.5, 30.5], [46.5, 64.5], [80.5, 96.5]];
/** how high the ground stands over the sidewalk, `s` along the front and `d` from the slab (null: a planter, not to be walked on) */
export function lift(s: number, d: number): number | null {
  if (d >= LINE) return 0; if (d <= D3) return UP; if (!FLIGHTS.some(([a, b]) => s >= a && s <= b)) return null;
  if (d > D1) return (Math.floor((LINE - d) / TREAD) + 1) * RISE; if (d > D2) return 3 * RISE; return (3 + Math.floor((D2 - d) / TREAD) + 1) * RISE;
}
const PEBBLE: V3 = [0.4, 0.31, 0.2], EDGE: V3 = [0.46, 0.44, 0.4], PAVE: V3 = [0.36, 0.355, 0.34], BAND: V3 = [0.045, 0.036, 0.028];

export function plaza(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, a: P2, b: P2) {
  const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.resetState();
  const walk = (s: number) => { const p = k.w(Math.min(L, Math.max(0, s)), 0, LINE + 1.2), g = t.groundAt(p[0], p[2]); return g === null ? 0 : g + 0.15 - oy; };
  const N = 12, cut = (s0: number, s1: number, step = L / N) => { const n = Math.max(1, Math.ceil((s1 - s0) / step - 0.01)); return Array.from({ length: n }, (_, i): P2 => [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n]); };
  const flat = (s0: number, s1: number, d0: number, d1: number, h: number, c: V3, g = 0.95) => { k.col = c; k.poly('stone', [[s0, walk(s0) + h, d1], [s1, walk(s1) + h, d1], [s1, walk(s1) + h, d0], [s0, walk(s0) + h, d0]], [0, 1, 0], g); };
  const front = (s0: number, s1: number, d: number, h0: number, h1: number, c: V3, g: number[] = [0.7, 0.7, 1, 1]) => { k.col = c; k.poly('stone', [[s0, walk(s0) + h0, d], [s1, walk(s1) + h0, d], [s1, walk(s1) + h1, d], [s0, walk(s0) + h1, d]], [0, 0, 1], g); };
  const side = (s: number, d0: number, d1: number, h0: number, h1: number, e: 1 | -1, c: V3) => { const w = walk(s), q: V3[] = [[s, w + h0, d0], [s, w + h0, d1], [s, w + h1, d1], [s, w + h1, d0]]; k.col = c; k.poly('stone', e < 0 ? q : [q[1], q[0], q[3], q[2]], [e, 0, 0], [0.75, 0.75, 1, 1]); };
  // the platform, in slabs of 1.5 m with open joints, a shade apart
  for (const [s0, s1] of cut(0, L)) { flat(s0, s1, -0.1, D3, UP, PAVE); if (lod < 2) for (let d = 1.55; d < D3; d += 1.55) flat(s0, s1, d - 0.008, d + 0.008, UP + 0.003, [0.13, 0.125, 0.12]); }
  if (lod < 2) for (let s = 1.55; s < L; s += 1.55) flat(s - 0.008, s + 0.008, 0, D3, UP + 0.003, [0.13, 0.125, 0.12]);
  if (lod < 2) for (let q = 0; q < 60; q++) { const i = Math.floor(((q * 0.618034) % 1) * Math.floor(L / 1.55)), j = Math.floor(((q * 0.754877) % 1) * Math.floor(D3 / 1.55)), v = 0.82 + ((q * 0.37) % 1) * 0.3; flat(i * 1.55 + 0.01, (i + 1) * 1.55 - 0.01, j * 1.55 + 0.01, (j + 1) * 1.55 - 0.01, UP + 0.002, [PAVE[0] * v, PAVE[1] * v, PAVE[2] * v]); }
  // the flights: pale treads with a dark line of dirt under each nose
  for (const [f0, f1] of FLIGHTS) for (const [s0, s1] of cut(f0, f1)) {
    for (const [base, h] of [[LINE, 0], [D2, 3]] as const) for (let i = 0; i < 3; i++) { const d = base - i * TREAD, h0 = (h + i) * RISE, h1 = h0 + RISE; front(s0, s1, d, h0 - 0.02, h1 - 0.035, EDGE, [0.42, 0.42, 0.7, 0.7]); if (lod < 2) { front(s0, s1, d + 0.025, h1 - 0.045, h1, EDGE, [0.8, 0.8, 1.05, 1.05]); } else front(s0, s1, d, h1 - 0.045, h1, EDGE); flat(s0, s1, d - TREAD, d + (lod < 2 ? 0.025 : 0), h1, EDGE, i % 2 ? 0.94 : 1); }
    flat(s0, s1, D2, D1, 3 * RISE, [0.5, 0.49, 0.46]); /* the landing about as pale as the sidewalk, unlike the platform */ }
  // the planters fill the front between the flights: a low box to the sidewalk, a higher one behind, shrubs on both
  const gaps: P2[] = []; { let s = 0; for (const [a0, b0] of FLIGHTS) { gaps.push([s, a0]); s = b0; } gaps.push([s, L]); }
  for (const [g0, g1] of gaps) {
    const m = (D1 + D2) / 2, H1 = 1.02, H2 = 1.72, ends = [g0, g1] as const;
    for (const [d0, d1, h, from] of [[m, LINE, H1, -0.3], [D3 - 0.4, m, H2, H1 - 0.1]] as const) {
      for (const [s0, s1] of cut(g0, g1)) { if (h === H1) { front(s0, s1, d1, from, 0.62, PEBBLE); front(s0, s1, d1 - 0.05, 0.62, 0.72, BAND, [0.8, 0.8, 0.6, 0.6]); k.col = PEBBLE; k.poly('stone', [[s0, walk(s0) + 0.72, d1], [s1, walk(s1) + 0.72, d1], [s1, walk(s1) + 0.72, d1 - 0.05], [s0, walk(s0) + 0.72, d1 - 0.05]], [0, -1, 0], 0.4); flat(s0, s1, d1 - 0.05, d1, 0.62, PEBBLE, 0.8); front(s0, s1, d1, 0.72, h, PEBBLE); } else front(s0, s1, d1, from, h, PEBBLE);
        flat(s0, s1, d1 - 0.3, d1, h, PEBBLE, 1.05); flat(s0, s1, d0, d1 - 0.3, h - 0.07, [0.045, 0.035, 0.026], 1); }
      ends.forEach((s, i) => side(s, d0, d1, -0.3, h, i ? 1 : -1, PEBBLE));
      if (h === H2) for (const [s0, s1] of cut(g0, g1)) { k.col = PEBBLE; k.poly('stone', [[s1, walk(s1) + UP - 0.05, d0], [s0, walk(s0) + UP - 0.05, d0], [s0, walk(s0) + h, d0], [s1, walk(s1) + h, d0]], [0, 0, -1], [0.7, 0.7, 1, 1]); flat(s0, s1, d0, d0 + 0.3, h, PEBBLE, 1.05); }
    }
    shrubs(k, lod, walk, g0 + 0.25, g1 - 0.25, m + 0.15, LINE - 0.35, H1 - 0.12, 0.62, g0); shrubs(k, lod, walk, g0 + 0.25, g1 - 0.25, D3 - 0.05, m - 0.35, H2 - 0.12, 0.85, g0 + 7);
  }
  // the platform's own ends on W 31st's side and W 33rd St
  side(0, -0.1, D3, -0.3, UP, -1, PEBBLE); side(L, -0.1, D3, -0.3, UP, 1, PEBBLE);
  // lanterns: on the sidewalk by each flight, a few on the platform
  k.resetState(); for (const [s, d, h] of [...FLIGHTS.flatMap(([p, q]): V3[] => [[p - 2.2, LINE + 1.1, 0], [q + 2.2, LINE + 1.1, 0]]), ...FLIGHTS.map(([p, q]): V3 => [(p + q) / 2 + 13, 5.5, UP])]) { if (s > L - 1) continue; const y = walk(s) + h; k.col = [0.045, 0.043, 0.04]; k.box('roofkit', s - 0.05, s + 0.05, y, y + 3.0, d - 0.05, d + 0.05, ['bottom'], 1, 0.8); k.box('roofkit', s - 0.34, s + 0.34, y + 3.56, y + 3.68, d - 0.34, d + 0.34, [], 1, 0.7); k.col = [1, 0.88, 0.66]; k.box('globe', s - 0.25, s + 0.25, y + 3.0, y + 3.56, d - 0.25, d + 0.25, ['top', 'bottom']); }
  k.resetState();
}

/** dense dark yew over a planter's length: one lumpy body in tufts light and dark, leaves off its skin */
function shrubs(k: Kit, lod: 0 | 1 | 2, walk: (s: number) => number, a: number, b: number, d0: number, d1: number, y: number, H: number, seed: number) {
  const nu = Math.max(4, Math.round((b - a) * (lod === 2 ? 0.5 : lod ? 3.6 : 5))), nv = lod === 2 ? 4 : lod ? 10 : 14, dm = (d0 + d1) / 2, hd = (d1 - d0) / 2, hs = (i: number, j: number) => Math.abs(Math.sin(i * 12.9898 + j * 78.233 + seed) * 43758.5453) % 1;
  const P = (i: number, j: number, out = 0): V3 => { const s = a + ((b - a) * i) / nu, g = (Math.PI * j) / nv, e = Math.pow(Math.min(1, Math.min(i, nu - i) / 3 + 0.02), 0.5), h = H * (0.8 + 0.22 * Math.sin(s * 1.3 + seed) + 0.14 * Math.sin(s * 3.1 + seed * 2)) + (hs(i, j) - 0.5) * 0.12 + out, c = Math.cos(g); return [s, walk(s) + y + Math.pow(Math.sin(g), 0.5) * h * (0.3 + 0.7 * e), dm + Math.sign(c) * Math.pow(Math.abs(c), 0.5) * (hd + out * 0.4) * (0.8 + 0.2 * e) + (hs(j, i) - 0.5) * 0.08]; };
  const N = (j: number): V3 => { const g = (Math.PI * j) / nv; return [0, Math.sin(g), Math.cos(g)]; }, C = (i: number, j: number): V3 => { const v = (0.4 + hs(i + 40, j) * 1.05) * (0.42 + 0.58 * Math.sin((Math.PI * j) / nv)); return [0.03 * v, 0.045 * v, 0.019 * v]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) k.lit('roofkit', [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [N(j), N(j), N(j + 1), N(j + 1)], [C(i, j), C(i + 1, j), C(i + 1, j + 1), C(i, j + 1)]);
  const skin = (u: number, v: number): V3 => { const i = Math.min(nu - 1, Math.floor(u)), j = Math.min(nv - 1, Math.floor(v)), f = u - i, g = v - j, A = P(i, j), B = P(i + 1, j), D = P(i, j + 1), E = P(i + 1, j + 1); return [0, 1, 2].map((q) => (A[q] * (1 - f) + B[q] * f) * (1 - g) + (D[q] * (1 - f) + E[q] * f) * g) as V3; };
  // sprigs all over it, each a blade of needles standing off the skin at its own angle, the new growth of June paler at the top (the slab is so long that the street mostly sees the second tier)
  if (lod < 2) for (let q = 0, n = Math.round((b - a) * (lod ? 130 : 260)); q < n; q++) { const j = (0.06 + hs(q, 5) * 0.88) * nv, up = Math.sin((Math.PI * j) / nv), p = skin(hs(q, 3) * nu, j), w = (0.018 + hs(q, 7) * 0.024) * (lod ? 1.5 : 1), h = (0.08 + hs(q, 9) * 0.1) * (lod ? 1.25 : 1), r = (hs(q, 11) - 0.5) * 2.4, nn = N(j), g = (0.55 + hs(q, 13) * 0.9) * (0.6 + 0.4 * up), young = up > 0.6 && hs(q, 17) < 0.3 ? 1.7 : 1;
    const tip: V3 = [p[0] + Math.sin(r) * h * 0.7, p[1] + (0.25 + 0.75 * up) * h, p[2] + nn[2] * h * 0.8 + (hs(q, 19) - 0.5) * 0.04], x = Math.cos(r) * w; k.col = [0.036 * g * young, 0.056 * g * young, 0.02 * g]; k.poly('roofkit', [[p[0] - x, p[1], p[2] + w * 0.5], [p[0] + x, p[1], p[2] - w * 0.5], tip], [0, 0.35 + 0.4 * up, nn[2] * 0.8 || 0.5]); k.poly('roofkit', [[p[0] + x, p[1], p[2] - w * 0.5], [p[0] - x, p[1], p[2] + w * 0.5], tip], [0, 0.35 + 0.4 * up, nn[2] * 0.8 || 0.5]); }
  k.col = null;
}
