/**
 * Shipping cartons as the street treats them: sound, crushed, sprung open, tied with string, wet from the sidewalk up, printed. One function
 * draws a carton; the piles at the curb (exteriors' `cartons`, replaced here) and the stacks by the shop doors (workKit) are made of it.
 * Prints are the plain shipping stencils of the time (USE NO HOOKS, THIS SIDE UP), arrows and bands, no maker. Vertex colors, so no texture and one draw.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
/** new brown, old brown, gray chipboard, bleached produce box, dark kraft */
const BOARD: V3[] = [[0.42, 0.32, 0.215], [0.33, 0.25, 0.165], [0.34, 0.315, 0.27], [0.56, 0.52, 0.45], [0.27, 0.2, 0.13]], INK: V3[] = [[0.05, 0.05, 0.055], [0.3, 0.05, 0.045], [0.06, 0.1, 0.25], [0.07, 0.2, 0.1]];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** stencil letters as strokes on a grid 4 wide, 6 high: x0 y0 x1 y1, one digit each */
export const ABC: Record<string, string> = { A: '0004 0426 2644 4440 0242', B: '0006 0636 3633 0333 3340 0040', C: '4606 0600 0040', D: '0006 0626 2644 4442 4220 2000', E: '0006 0646 0333 0040', F: '0006 0646 0333', G: '4606 0600 0040 4043 4323', H: '0006 4046 0343', I: '2026', K: '0006 0246 1340', L: '0600 0040', M: '0006 0623 2346 4640', N: '0006 0640 4046', O: '0006 0646 4640 4000', P: '0006 0646 4643 4303', R: '0006 0646 4643 4303 2340', S: '4606 0603 0343 4340 4000', T: '2026 0646', U: '0600 0040 4046', V: '0620 2046', W: '0610 1023 2330 3046', Y: '0623 2346 2320', '1': '2026', '2': '0646 4643 4303 0300 0040', '4': '0603 0343 4640', '6': '4606 0600 0040 4043 4303', '7': '0646 4610' };
const SAYS = ['USE NO/HOOKS', 'FRAGILE', 'KEEP/DRY', 'MADE IN/USA', 'NEW/YORK NY', 'STYLE/4172'], SUBS = ['NEW YORK NY', '24 PCS', 'MADE IN USA', 'LOT 1762', '12 DOZ', 'SIZE 14'], CROPS = ['LETTUCE', 'ORANGES', 'CELERY', 'APPLES'];
export interface Carton { x: number; y: number; z: number; w: number; d: number; t: number; turn: number; seed: number; crush?: number; open?: boolean; tie?: boolean; wet?: number; /** longest flap, m */ flap?: number; print?: 0 | 1 | 2 | 3; board?: number; /** folded flat: score lines, no tape */ flat?: boolean }

export function carton(k: Kit, c: Carton, lod: 0 | 1 | 2) {
  const cs = Math.cos(c.turn), sn = Math.sin(c.turn), q = c.crush ?? 0, r = (i: number) => rnd(c.seed, i), w = c.w / 2, d = c.d / 2, col = BOARD[c.board ?? 0], shade = 0.86 + r(1) * 0.28;
  const W = (a: number, y: number, b: number): V3 => [c.x + a * cs - b * sn, c.y + y, c.z + a * sn + b * cs];
  // corners of the lid: dropped and pushed aside where it is crushed; the waist folds in
  const sx = [-1, 1, 1, -1], sz = [1, 1, -1, -1], lean = [(r(2) - 0.5) * q * 0.5 * c.w, (r(3) - 0.5) * q * 0.5 * c.d];
  const foot = sx.map((s, i): V3 => [s * w * (1 + q * 0.06 * r(i + 4)), 0, sz[i] * d * (1 + q * 0.06 * r(i + 8))]), top = sx.map((s, i): V3 => [s * w * (1 - q * 0.1 * r(i + 12)) + lean[0], c.t * (1 - q * (0.12 + 0.5 * r(i + 16))), sz[i] * d * (1 - q * 0.1 * r(i + 20)) + lean[1]]);
  const mid = sx.map((s, i): V3 => { const h = 0.45 + 0.2 * r(24), inn = q * 0.16; return [foot[i][0] * (1 - h) + top[i][0] * h - s * w * inn * (r(i + 28) - 0.2), top[i][1] * h, foot[i][2] * (1 - h) + top[i][2] * h - sz[i] * d * inn * (r(i + 32) - 0.2)]; });
  const wet = c.wet ?? 0, foul = 0.72 - wet * 0.32, half = 0.94 - wet * 0.3;
  const face = (p: V3[], g: number[], tone = 1, C = col) => { const P = p.map((v) => W(v[0], v[1], v[2])), u = [0, 1, 2].map((i) => P[1][i] - P[0][i]), v = [0, 1, 2].map((i) => P[P.length - 1][i] - P[0][i]), n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; k.col = [C[0] * shade * tone, C[1] * shade * tone, C[2] * shade * tone]; k.poly('roofkit', P, [n[0] / l, n[1] / l, n[2] / l], g); };
  // a corner knocked in: the lid and the two sides end at a dented three-sided facet
  const hit = lod < 2 && !c.open && c.t > 0.12 && r(70) < 0.7 ? Math.floor(r(71) * 4) : -1, to = (a: V3, b: V3, m: number): V3 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, f = Math.min(0.42, m / l); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const K0 = hit < 0 ? top[0] : to(top[hit], top[(hit + 3) % 4], 0.05 + r(72) * 0.09), K1 = hit < 0 ? top[0] : to(top[hit], top[(hit + 1) % 4], 0.05 + r(73) * 0.09), K2 = hit < 0 ? top[0] : to(top[hit], mid[hit], 0.04 + r(74) * 0.08);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, split = q > 0.05 && lod < 2, lo = split ? mid : foot, g = split ? half : foul, head = i === hit ? [top[j], K1, K2] : j === hit ? [K2, K0, top[i]] : [top[j], top[i]]; if (split) face([foot[i], foot[j], mid[j], mid[i]], [foul, foul, half, half], 1 - q * 0.12); face([lo[i], lo[j], ...head], [g, g, ...head.map(() => 1)]); }
  if (hit >= 0) { const s = 0.025, E: V3 = [0, 1, 2].map((a) => (K0[a] + K1[a] + K2[a]) / 3) as V3; E[0] -= sx[hit] * s; E[2] -= sz[hit] * s; E[1] -= s * 0.6; face([K1, K0, E], [0.9, 0.9, 0.7], 0.9); face([K0, K2, E], [0.9, 0.8, 0.7], 0.8); face([K2, K1, E], [0.8, 0.9, 0.7], 1.05); }
  /** a point on side i as it is folded, u to the right and v up, a hair off the board */
  const nx4 = [0, 1, 0, -1], nz4 = [1, 0, -1, 0], on = (i: number, u: number, v: number, off = 0.004): V3 => { const j = (i + 1) % 4, h = 0.45 + 0.2 * r(24), up = v > h, [a, b, e, f] = up ? [mid[i], mid[j], top[j], top[i]] : [foot[i], foot[j], mid[j], mid[i]], t = up ? (v - h) / (1 - h) : v / h; const p = [0, 1, 2].map((n) => u >= t ? a[n] + u * (b[n] - a[n]) + t * (e[n] - b[n]) : a[n] + t * (f[n] - a[n]) + u * (e[n] - f[n])); return [p[0] + nx4[i] * off, p[1], p[2] + nz4[i] * off]; };
  if (c.open && lod < 2) {
    face(top.map((v): V3 => [v[0] * 0.98, v[1] - 0.07, v[2] * 0.98]), [1, 1, 1, 1], 0.16); // the dark inside
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = top[i], b = top[j], long = i % 2 === 0 ? c.d : c.w, L = Math.min(long * 0.48, c.flap ?? 0.22), g = r(i + 40) < 0.3 ? 2.5 + r(i + 44) * 0.3 : 0.5 + r(i + 44) * 1.3; // some hang down outside, some stand
      const nx = i === 1 ? 1 : i === 3 ? -1 : 0, nz = i === 0 ? 1 : i === 2 ? -1 : 0, tw = (r(i + 48) - 0.5) * 0.05, bend = (r(i + 52) - 0.35) * 0.9, cut = 0.45 + r(i + 56) * 0.2, fold = (f: number, up: number): V3[] => { const m = Math.min(f, cut) * L, e = Math.max(0, f - cut) * L, oo = Math.sin(g) * m + Math.sin(g + bend) * e, hh = Math.cos(g) * m + Math.cos(g + bend) * e, off = up * 0.0015; return [[a[0] + nx * oo, a[1] + hh - tw * f + off, a[2] + nz * oo], [b[0] + nx * oo, b[1] + hh + tw * f + off, b[2] + nz * oo]]; };
      // two leaves, bent across; the score at the hinge dark, the cut edge of the board pale
      const leaf = (f0: number, f1: number, t0: number, C = col, up = 0) => { const [p0, p1] = fold(f0, up), [p2, p3] = fold(f1, up), [q0, q1] = fold(f0, -up), [q2, q3] = fold(f1, -up); face([p0, p1, p3, p2], [0.95, 0.95, 1, 1], t0, C); face([q2, q3, q1, q0], [1, 1, 0.9, 0.9], t0 * 0.8, C); };
      leaf(0, cut, 1.03); leaf(cut, 1, 1.08); if (lod === 0) { leaf(0, 0.045, 0.62, col, 1); leaf(cut - 0.015, cut + 0.015, 0.75, col, 1); leaf(0.965, 1, 1, [0.52, 0.42, 0.3], 1); } } // both sides
  } else {
    if (hit < 0) face([top[0], top[1], top[2], top[3]], [1, 1, 1, 1], 1.04); else face([top[(hit + 2) % 4], top[(hit + 3) % 4], K0, K1, top[(hit + 1) % 4]], [1, 1, 0.92, 0.92, 1], 1.04);
    if (lod < 2 && c.t > 0.12 && !c.flat) { // gummed tape over the seam and down both ends, torn off uneven; or the bare seam
      const taped = r(50) < 0.8, C: V3 = taped ? (r(51) < 0.6 ? [0.5, 0.4, 0.24] : [0.24, 0.15, 0.08]) : [0.12, 0.08, 0.045], e = taped ? 0.032 : 0.004, D = hit % 2 === 1 ? [1, 3] : [0, 2], M = [0, 1, 2].map((i) => (top[D[0]][i] + top[D[1]][i]) / 2) as V3, up = 0.004;
      const L = [0, 1, 2].map((i) => (top[0][i] + top[3][i]) / 2) as V3, R = [0, 1, 2].map((i) => (top[1][i] + top[2][i]) / 2) as V3, s = (p: V3, z: number): V3 => [p[0], p[1] + up, p[2] + z];
      face([s(L, e), s(M, e), s(M, -e), s(L, -e)], [1, 1, 1, 1], 1, C); face([s(M, e), s(R, e), s(R, -e), s(M, -e)], [1, 1, 1, 1], 1, C);
      if (taped) for (const i of [1, 3]) { const u = e / c.d, len = Math.min(0.5, (0.06 + r(52 + i) * 0.07) / c.t); face([on(i, 0.5 - u, 1 - len), on(i, 0.5 + u, 1 - len * (0.8 + r(56 + i) * 0.35)), on(i, 0.5 + u, 1), on(i, 0.5 - u, 1)], [0.95, 0.95, 1, 1], 0.96, C); }
    }
  }
  if (lod < 2 && c.tie) { k.col = [0.36, 0.3, 0.19]; const s = 0.0045, H = Math.max(...top.map((v) => v[1])) + 0.004; // hairy string both ways round
    for (const [ax, bx, az, bz] of [[-w - s, w + s, -s, s], [-s, s, -d - s, d + s]]) { const across = bx - ax > bz - az, P = (a: number, y: number, b: number) => W(a + (y / c.t) * lean[0], y, b + (y / c.t) * lean[1]); const E = across ? [[ax, 0], [bx, 0]] : [[0, az], [0, bz]];
      for (const [a, b] of E) k.bar('roofkit', P(a, 0.01, b), P(a, H, b), 0.008); k.bar('roofkit', P(E[0][0], H, E[0][1]), P(E[1][0], H, E[1][1]), 0.008); } k.col = null; }
  if (lod < 2 && (c.print ?? 0) && q < 0.6) {
    const ink = INK[Math.floor(r(60) * 4)], pale = ink.map((v, i) => v * 0.45 + col[i] * 0.55) as V3, wide = (i: number) => (i % 2 ? c.d : c.w);
    const patch = (i: number, u0: number, u1: number, v0: number, v1: number, C = ink) => face([on(i, u0, v0), on(i, u1, v0), on(i, u1, v1), on(i, u0, v1)], [1, 1, 1, 1], 1, C);
    // a line of stencil, h meters high unless the side is too narrow; from the middle step on a pale bar of the same length
    const say = (i: number, t: string, v: number, h: number, C = ink, off = 0.004, room = 0.84) => { const Wd = wide(i), hh = Math.min(h, (Wd * room) / (t.length * 0.86)), a = hh * 0.86, x0 = (Wd - t.length * a) / 2 + hh * 0.1; if (lod === 1) return patch(i, x0 / Wd, 1 - x0 / Wd, v, v + hh / c.t, C === ink ? pale : C);
      [...t].forEach((ch, n) => (ABC[ch] ?? '').split(' ').filter(Boolean).forEach((g) => { const [ax, ay, bx, by] = [...g].map(Number), X = (q0: number) => x0 + n * a + (q0 / 4) * hh * 0.62, Y = (q0: number) => (q0 / 6) * hh, dx = X(bx) - X(ax), dy = Y(by) - Y(ay), l = Math.hypot(dx, dy) || 1, w2 = hh * 0.095, px = (-dy / l) * w2, py = (dx / l) * w2, ex = (dx / l) * w2 * 0.6, ey = (dy / l) * w2 * 0.6, P = (x: number, y: number) => on(i, x / Wd, v + y / c.t, off);
        face([P(X(ax) - ex - px, Y(ay) - ey - py), P(X(bx) + ex - px, Y(by) + ey - py), P(X(bx) + ex + px, Y(by) + ey + py), P(X(ax) - ex + px, Y(ay) - ey + py)], [1, 1, 1, 1], 1, C); })); };
    const main = SAYS[Math.floor(r(61) * SAYS.length)].split('/'), sub = SUBS[Math.floor(r(62) * SUBS.length)];
    // lines under one another, as large as the side takes
    const block = (i: number, t: string[], top: number, h: number, room: number) => { const hh = Math.min(h, ...t.map((l) => (wide(i) * room) / (l.length * 0.86))) / c.t; t.forEach((l, n) => say(i, l, top - hh - n * hh * 1.35, hh * c.t, ink, 0.004, room)); return top - hh - (t.length - 1) * hh * 1.35; };
    for (const i of [0, 2]) {
      if (c.print === 1) { const y = block(i, main, 0.86, 0.1, 0.84); if (!i && y > 0.24) say(i, sub, Math.max(0.08, y - 0.2), 0.036); }
      else if (c.print === 2) { patch(i, 0.01, 0.5, 0.2, 0.74); patch(i, 0.5, 0.99, 0.2, 0.74); say(i, CROPS[Math.floor(r(61) * 4)], 0.32, 0.075, [0.62, 0.58, 0.48], 0.007); }
      else { block(i, ['THIS', 'SIDE UP'], 0.78, 0.085, 0.54); for (const u of [0.12, 0.88]) { const a = Math.min(0.05, wide(i) * 0.1) / wide(i); patch(i, u - a * 0.38, u + a * 0.38, 0.26, 0.6); face([on(i, u - a, 0.59, 0.004), on(i, u + a, 0.59, 0.004), on(i, u, 0.82, 0.004)], [1, 1, 1], 1, ink); } }
      if (c.flat && lod === 0) for (const [u0, u1, v0, v1] of [[0.02, 0.98, 0.24, 0.247], [0.02, 0.98, 0.76, 0.767], [0.55, 0.556, 0.02, 0.98]]) patch(i, u0, u1, v0, v1, [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55]);
    }
    if (!c.flat) for (const i of [1, 3]) if (c.print === 2) patch(i, 0.02, 0.98, 0.2, 0.74); else if (i === 1) say(i, sub, 0.4, 0.045);
  }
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
  if (seed % 4 === 0) { B({ x: -0.3, open: true, wet: 0.7, crush: 0.25, board: 1, print: 1 }, 1); B({ x: 0.28, crush: 0.55, wet: 1, board: 0, print: 3 }, 2); }
  else if (seed % 4 === 1) { B({ x: -0.32, tie: true, print: 1, board: 0, crush: 0.08 }, 1); B({ x: 0.27, open: true, print: 3, wet: 0.3, crush: 0.12, board: 4 }, 2); B({ x: -0.28, y: 0.36, w: 0.36, t: 0.2, crush: 0.3, board: 2, turn: 0.5, print: 1 }, 3); }
  else if (seed % 4 === 2) { B({ x: -0.28, print: 2, board: 3, open: true, crush: 0.15, t: 0.24 }, 1); B({ x: 0.3, print: 2, board: 3, t: 0.24, crush: 0.45, wet: 0.8 }, 2); }
  else { B({ x: 0, w: 0.74, d: 0.44, t: 0.42, crush: 0.5, open: true, wet: 1, board: 1, print: 3 }, 1); }
  // flat ones tied in a sheaf, leaning on the rest
  if (seed % 2) { const n = lod === 0 ? 6 : lod === 1 ? 4 : 1, th = 0.075 / n; for (let i = 0; i < n; i++) carton(k, { flat: true, print: !i || i === n - 1 ? 1 : 0, x: 0.05 + i * 0.012, y: 0, z: (seed % 4 === 3 ? -0.4 : -0.27) + i * (th + 0.004), w: 0.7 - i * 0.03, d: th, t: 0.62 - rnd(S, i + 70) * 0.09, turn: 0.03 * (i % 2), seed: S + 80 + i, board: (seed + i) % 5, wet: 0.8 }, lod === 0 ? (!i || i === n - 1 ? 0 : 1) : 2); }
  k.grime = g0; k.col = null;
}
