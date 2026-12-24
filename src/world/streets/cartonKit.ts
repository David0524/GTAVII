/**
 * Shipping cartons as the street treats them: sound, crushed, sprung open, tied with string, wet from the sidewalk up, printed. One function
 * draws a carton; the piles at the curb (exteriors' `cartons`, replaced here) and the stacks by the shop doors (workKit) are made of it.
 * Prints are bars, arrows and bands: nothing to read, no maker. Plain vertex colors, so no texture and one draw.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
/** new brown, old brown, gray chipboard, bleached produce box, dark kraft */
const BOARD: V3[] = [[0.4, 0.28, 0.16], [0.3, 0.205, 0.115], [0.34, 0.31, 0.26], [0.56, 0.52, 0.44], [0.24, 0.155, 0.085]], INK: V3[] = [[0.05, 0.05, 0.055], [0.3, 0.05, 0.045], [0.06, 0.1, 0.25], [0.07, 0.2, 0.1]];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
export interface Carton { x: number; y: number; z: number; w: number; d: number; t: number; turn: number; seed: number; crush?: number; open?: boolean; tie?: boolean; wet?: number; /** longest flap, m */ flap?: number; print?: 0 | 1 | 2 | 3; board?: number }

export function carton(k: Kit, c: Carton, lod: 0 | 1 | 2) {
  const cs = Math.cos(c.turn), sn = Math.sin(c.turn), q = c.crush ?? 0, r = (i: number) => rnd(c.seed, i), w = c.w / 2, d = c.d / 2, col = BOARD[c.board ?? 0], shade = 0.86 + r(1) * 0.28;
  const W = (a: number, y: number, b: number): V3 => [c.x + a * cs - b * sn, c.y + y, c.z + a * sn + b * cs];
  // corners of the lid: dropped and pushed aside where it is crushed; the waist folds in
  const sx = [-1, 1, 1, -1], sz = [1, 1, -1, -1], lean = [(r(2) - 0.5) * q * 0.5 * c.w, (r(3) - 0.5) * q * 0.5 * c.d];
  const foot = sx.map((s, i): V3 => [s * w * (1 + q * 0.06 * r(i + 4)), 0, sz[i] * d * (1 + q * 0.06 * r(i + 8))]), top = sx.map((s, i): V3 => [s * w * (1 - q * 0.1 * r(i + 12)) + lean[0], c.t * (1 - q * (0.12 + 0.5 * r(i + 16))), sz[i] * d * (1 - q * 0.1 * r(i + 20)) + lean[1]]);
  const mid = sx.map((s, i): V3 => { const h = 0.45 + 0.2 * r(24), inn = q * 0.16; return [foot[i][0] * (1 - h) + top[i][0] * h - s * w * inn * (r(i + 28) - 0.2), top[i][1] * h, foot[i][2] * (1 - h) + top[i][2] * h - sz[i] * d * inn * (r(i + 32) - 0.2)]; });
  const wet = c.wet ?? 0, foul = 0.72 - wet * 0.32, half = 0.94 - wet * 0.3;
  const face = (p: V3[], g: number[], tone = 1, C = col) => { const P = p.map((v) => W(v[0], v[1], v[2])), u = [0, 1, 2].map((i) => P[1][i] - P[0][i]), v = [0, 1, 2].map((i) => P[P.length - 1][i] - P[0][i]), n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; k.col = [C[0] * shade * tone, C[1] * shade * tone, C[2] * shade * tone]; k.poly('roofkit', P, [n[0] / l, n[1] / l, n[2] / l], g); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (q > 0.05 && lod < 2) { face([foot[i], foot[j], mid[j], mid[i]], [foul, foul, half, half], 1 - q * 0.12); face([mid[i], mid[j], top[j], top[i]], [half, half, 1, 1]); } else face([foot[i], foot[j], top[j], top[i]], [foul, foul, 1, 1]); }
  if (c.open && lod < 2) {
    face(top.map((v): V3 => [v[0] * 0.98, v[1] - 0.07, v[2] * 0.98]), [1, 1, 1, 1], 0.16); // the dark inside
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = top[i], b = top[j], long = i % 2 === 0 ? c.d : c.w, L = Math.min(long * 0.48, c.flap ?? 0.22), g = r(i + 40) < 0.3 ? 2.5 + r(i + 44) * 0.3 : 0.5 + r(i + 44) * 1.3; // some hang down outside, some stand
      const nx = i === 1 ? 1 : i === 3 ? -1 : 0, nz = i === 0 ? 1 : i === 2 ? -1 : 0, o = Math.sin(g) * L, h = Math.cos(g) * L, tw = (r(i + 48) - 0.5) * 0.05, A: V3 = [b[0] + nx * o, b[1] + h + tw, b[2] + nz * o], B: V3 = [a[0] + nx * o, a[1] + h - tw, a[2] + nz * o]; face([a, b, A, B], [0.95, 0.95, 1, 1], 1.05); face([B, A, b, a], [1, 1, 0.9, 0.9], 0.82); } // both sides
  } else {
    face([top[0], top[1], top[2], top[3]], [1, 1, 1, 1], 1.04);
    if (lod < 2 && q < 0.4) { const m = (a: V3, b: V3, f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.002, a[2] + (b[2] - a[2]) * f], s0 = 0.5 - 0.028 / c.d, s1 = 0.5 + 0.028 / c.d; face([m(top[0], top[3], s0), m(top[1], top[2], s0), m(top[1], top[2], s1), m(top[0], top[3], s1)], [1, 1, 1, 1], 1, r(50) < 0.5 ? [0.46, 0.37, 0.21] : [0.2, 0.13, 0.07]); } // paper tape, or the bare seam
  }
  if (lod < 2 && c.tie) { k.col = [0.36, 0.3, 0.19]; const s = 0.0045, H = Math.max(...top.map((v) => v[1])) + 0.004; // hairy string both ways round
    for (const [ax, bx, az, bz] of [[-w - s, w + s, -s, s], [-s, s, -d - s, d + s]]) { const across = bx - ax > bz - az, P = (a: number, y: number, b: number) => W(a + (y / c.t) * lean[0], y, b + (y / c.t) * lean[1]); const E = across ? [[ax, 0], [bx, 0]] : [[0, az], [0, bz]];
      for (const [a, b] of E) k.bar('roofkit', P(a, 0.01, b), P(a, H, b), 0.008); k.bar('roofkit', P(E[0][0], H, E[0][1]), P(E[1][0], H, E[1][1]), 0.008); } k.col = null; }
  if (lod < 2 && (c.print ?? 0) && q < 0.35) { const ink = INK[Math.floor(r(60) * 4)]; // on the two long sides, a hair off the board
    for (const s of [1, -1]) { const at = (u0: number, u1: number, v0: number, v1: number) => { const e = d * (1 + 0.006 + q * 0.05) + 0.002, P = (u: number, v: number): V3 => [u * w * s + (v * lean[0]), v * c.t * 0.94, s * e + v * lean[1]]; face([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], [1, 1, 1, 1], 1, ink); };
      if (c.print === 1) { at(-0.55, 0.35, 0.52, 0.64); at(-0.55, 0.1, 0.36, 0.42); at(-0.55, -0.12, 0.26, 0.31); } // a stenciled name and two lines, as bars
      else if (c.print === 2) at(-0.99, 0.99, 0.34, 0.62); // a produce box's color band
      else { for (const u of [0.45, 0.7]) { at(u - 0.025, u + 0.025, 0.35, 0.62); const e = d * (1 + 0.006 + q * 0.05) + 0.002, P = (a: number, v: number): V3 => [a * w * s + v * lean[0], v * c.t * 0.94, s * e + v * lean[1]]; face([P(u - 0.085, 0.6), P(u + 0.085, 0.6), P(u, 0.76)], [1, 1, 1], 1, ink); } at(-0.8, 0.1, 0.44, 0.58); } } } // two arrows up, a bar
  k.col = null;
}

/** cardboard folded flat and tied for the carter: two bundles on the ground, one leaning on them */
export function cardboard(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const g0 = k.grime; k.grime = 1; const S = seed * 5 + 200, flat = (y: number, x: number, z: number, i: number, w: number, d: number, t: number) => { const n = lod === 0 ? 7 : lod === 1 ? 5 : 1, h = t / n; for (let j = 0; j < n; j++) carton(k, { x: x + (rnd(S, i + j) - 0.5) * 0.06, y: y + j * h, z: z + (rnd(S, i + j + 9) - 0.5) * 0.05, w: w * (0.86 + rnd(S, i + j + 3) * 0.14), d: d * (0.86 + rnd(S, i + j + 6) * 0.14), t: h * 0.9, turn: (rnd(S, i + j + 15) - 0.5) * 0.12, seed: S + i + j, board: Math.floor(rnd(S, i + j + 20) * 5), wet: j ? 0 : 0.8 }, lod === 0 ? 1 : 2);
    if (lod < 2) { k.col = [0.36, 0.3, 0.19]; for (const s of [-0.22, 0.2]) { k.bar('roofkit', [x + s * w * 1.6, y + 0.005, z + d / 2 + 0.006], [x + s * w * 1.6, y + t + 0.004, z + d / 2 + 0.006], 0.01); k.bar('roofkit', [x + s * w * 1.6, y + t + 0.004, z + d / 2], [x + s * w * 1.6, y + t + 0.004, z - d / 2], 0.01); } k.col = null; } };
  flat(0, -0.12, 0.02, 1, 0.92, 0.5, 0.2 + rnd(S, 0) * 0.08); if (seed % 2 === 0) flat(0.29, -0.08, 0, 31, 0.8, 0.44, 0.15);
  k.grime = g0; k.col = null;
}
/** put out at the curb: three or four ways a morning's cartons end up there */
export function cartons(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const g0 = k.grime; k.grime = 1; const S = seed * 7, B = (o: Partial<Carton> & { x: number }, i: number) => carton(k, { y: 0, z: (rnd(S, i) - 0.5) * 0.14, w: 0.46 + rnd(S, i + 5) * 0.12, d: 0.34 + rnd(S, i + 9) * 0.08, t: 0.28 + rnd(S, i + 13) * 0.14, turn: (rnd(S, i + 17) - 0.5) * 0.7, seed: S + i, ...o }, lod);
  if (seed % 4 === 0) { B({ x: -0.3, open: true, wet: 0.7, crush: 0.25, board: 1 }, 1); B({ x: 0.28, crush: 0.75, wet: 1, board: 0 }, 2); }
  else if (seed % 4 === 1) { B({ x: -0.32, tie: true, print: 1, board: 0, crush: 0.08 }, 1); B({ x: 0.27, open: true, print: 3, wet: 0.3, crush: 0.12, board: 4 }, 2); B({ x: -0.28, y: 0.36, w: 0.36, t: 0.2, crush: 0.3, board: 2, turn: 0.5 }, 3); }
  else if (seed % 4 === 2) { B({ x: -0.28, print: 2, board: 3, open: true, crush: 0.15, t: 0.24 }, 1); B({ x: 0.3, print: 2, board: 3, t: 0.24, crush: 0.45, wet: 0.8 }, 2); }
  else { B({ x: 0, w: 0.74, d: 0.44, t: 0.42, crush: 0.5, open: true, wet: 1, board: 1 }, 1); }
  // flat ones tied in a sheaf, leaning on the rest
  if (seed % 2) { const n = lod === 0 ? 6 : lod === 1 ? 4 : 1, th = 0.075 / n; for (let i = 0; i < n; i++) carton(k, { x: 0.05 + i * 0.012, y: 0, z: -0.24 + i * (th + 0.004), w: 0.7 - i * 0.03, d: th, t: 0.62 - rnd(S, i + 70) * 0.09, turn: 0.03 * (i % 2), seed: S + 80 + i, board: (seed + i) % 5, wet: 0.8 }, lod === 0 ? 1 : 2); }
  k.grime = g0; k.col = null;
}
