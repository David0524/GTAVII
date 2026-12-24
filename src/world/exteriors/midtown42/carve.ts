/** Stone carving for the landmarks: figures from smooth swept bodies, and ashlar walls that aren't all one color. */
import type { Kit, MatKey } from '../kit';
import { paint, rnd } from '../herald/mercys';
import type { Lod, V3 } from './theater';

const spline = (a: number, b: number, c: number, e: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3);
/** a rounded body through points [s, y, d, half width, half depth]: a limb, a torso, a fold of cloth. Its ends close by themselves; undersides stay sooty */
export function body(k: Kit, m: MatKey, p: number[][], n: number, sub: number, floor = -1e9) {
  const q = p.map((v) => [v[0], v[1], v[2], v[3], v[4] ?? v[3]]), R: number[][] = [];
  for (let i = 0; i + 1 < q.length; i++) for (let j = 0; j < sub; j++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], e = q[Math.min(q.length - 1, i + 2)]; R.push(b.map((_, x) => { const v = spline(a[x], b[x], c[x], e[x], j / sub); return x > 2 ? Math.max(0.02, v) : v; })); } R.push(q[q.length - 1]);
  const dir = (a: number[], b: number[]): V3 => { const v: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cr = (x: V3, y: V3): V3 => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const cap = (at: number[], t: V3, sg: number) => { const r = Math.min(at[3], at[4]); return [[at[0] + t[0] * sg * r * 0.55, at[1] + t[1] * sg * r * 0.55, at[2] + t[2] * sg * r * 0.55, at[3] * 0.72, at[4] * 0.72], [at[0] + t[0] * sg * r * 0.8, at[1] + t[1] * sg * r * 0.8, at[2] + t[2] * sg * r * 0.8, 0.01, 0.01]]; };
  const t0 = dir(R[0], R[1]), t1 = dir(R[R.length - 2], R[R.length - 1]), A = [...cap(R[0], t0, -1).reverse(), ...R, ...cap(R[R.length - 1], t1, 1)];
  const B = k.buf(m), v0 = B.vc, g = k.grime, col = k.col ?? [1, 1, 1];
  A.forEach((at, i) => { const t = i < 2 ? t0 : i > A.length - 3 ? t1 : dir(A[Math.max(2, i - 1)], A[Math.min(A.length - 3, i + 1)]); // width runs across the front, depth toward the street
    let u = cr(Math.abs(t[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], t); const l = Math.hypot(...u) || 1; u = [u[0] / l, u[1] / l, u[2] / l]; const w = cr(t, u), P = A[Math.max(0, i - 1)], Q = A[Math.min(A.length - 1, i + 1)], len = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]) || 1, dr = (Q[3] + Q[4] - P[3] - P[4]) / (2 * len);
    for (let j = 0; j <= n; j++) { const h = (j / n) * 2 * Math.PI, c = Math.cos(h), z = Math.sin(h), O = (x: number) => u[x] * c * at[3] + w[x] * z * at[4]; let N: V3 = [0, 1, 2].map((x) => u[x] * c * at[4] + w[x] * z * at[3]) as V3; const nl = Math.hypot(...N) || 1; N = N.map((v, x) => v / nl - t[x] * dr) as V3; const l2 = Math.hypot(...N) || 1; N = N.map((v) => v / l2) as V3;
      const soot = g * (0.62 + 0.38 * Math.max(0, N[1] + 0.25)); B.p.push(...k.w(at[0] + O(0), Math.max(floor, at[1] + O(1)), at[2] + O(2))); B.n.push(...k.wd(...N)); B.uv.push(h, i); B.c.push(col[0] * soot, col[1] * soot, col[2] * soot); } });
  // where a body bends tighter than it is thick its inner side folds back on itself, buried in the flesh: those faces are never seen and are left out
  const tri = (x: number, y: number, z: number) => { const at = (i: number, e: number) => B.p[i * 3 + e], u = [0, 1, 2].map((e) => at(y, e) - at(x, e)), v = [0, 1, 2].map((e) => at(z, e) - at(x, e)), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c); if (l < 1e-7) return;
    if ([0, 1, 2].reduce((q, e) => q + c[e] * (B.n[x * 3 + e] + B.n[y * 3 + e] + B.n[z * 3 + e]), 0) / (3 * l) > 0) B.idx.push(x, y, z); };
  for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j < n; j++) { const a = v0 + i * (n + 1) + j, b = a + n + 1; tri(a, a + 1, b + 1); tri(a, b + 1, b); }
}
/** sixty years of city air on a stone wall: soot hanging in uneven tongues under the ledge at `y1`, a tear from each end of every sill, a splashed foot */
export function soil(k: Kit, s0: number, s1: number, y0: number, y1: number, d: number, sills: { c: number; w: number; y: number }[], lod: Lod, foot = 0) {
  if (lod === 2) return; const film = (a: number, b: number, top: number, drop: number, power: number, up = false) => { a = Math.max(s0, a); b = Math.min(s1, b); drop = Math.min(drop, top - y0); if (b - a < 0.1 || drop < 0.3) return; k.rgb = [power, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), up ? (y - top + drop) / drop : (top - y) / drop]; k.wall('streak', a, b, top - drop, top, d); k.rgb = null; k.uvMap = null; };
  for (let s = s0 + rnd() * 2; s < s1 - 0.5; s += 2 + rnd() * 5) film(s, s + 1.2 + rnd() * 4.5, y1, (y1 - y0) * (0.15 + rnd() * 0.5), 0.45 + rnd() * 0.4);
  for (const q of sills) for (const e of [-1, 1]) if (rnd() < 0.8) { const w = 0.3 + rnd() * 0.5, s = q.c + e * (q.w / 2 - 0.05); film(s - w / 2, s + w / 2, q.y, 1.2 + rnd() * 3.4, 0.6 + rnd() * 0.4); }
  if (foot) for (let s = s0; s < s1 - 0.3; s += 5.5) film(s, s + 5.5, y0 + foot, foot, 0.35 + rnd() * 0.3, true);
}
/** a rectangle or an arch-topped opening a wall's blocks keep clear of */
export interface Clear { s0: number; s1: number; y0: number; y1: number; arch?: boolean }
/** ashlar over a plain wall: courses with joint lines, blocks of slightly different stone (pale where rain washes them, dark where it doesn't) */
export function ashlar(k: Kit, m: MatKey, s0: number, s1: number, y0: number, y1: number, clear: Clear[], d: number, lod: Lod, h = 1.0, w = 2.0, share = 0.4) {
  if (lod === 2) return; const rows = Math.max(1, Math.round((y1 - y0) / h)), rh = (y1 - y0) / rows, cols = Math.max(1, Math.round((s1 - s0) / w)), cw = (s1 - s0) / cols;
  const hit = (a: number, b: number, u: number, v: number) => clear.some((c) => { if (b <= c.s0 || a >= c.s1 || v <= c.y0 || u >= c.y1) return false; if (!c.arch) return true; const r = (c.s1 - c.s0) / 2, ys = c.y1 - r, mid = (c.s0 + c.s1) / 2; if (u < ys) return true; const x = Math.max(0, a - mid, mid - b); return Math.hypot(x, u - ys) < r; });
  for (let i = 0; i < rows; i++) { const y = y0 + i * rh, off = i % 2 ? cw / 2 : 0; let run = -1;
    for (let j = 0; j <= cols; j++) { const a = Math.max(s0, s0 + j * cw - off), b = Math.min(s1, s0 + (j + 1) * cw - off), ok = b - a > 0.15 && !hit(a, b, y, y + rh); if (ok && run < 0) run = a; if (run >= 0 && (!ok || j === cols)) { const e = ok ? b : a; if (i) { paint(null, 0.42); k.wall(m, run, e, y - 0.018, y + 0.018, d + 0.004); } run = -1; }
      if (!ok) continue; const r = rnd(); if (r < share) { paint(null, r < share * 0.45 ? 1.06 + rnd() * 0.12 : 0.62 + rnd() * 0.2); k.wall(m, a + 0.02, b - 0.02, y + 0.02, y + rh - 0.02, d + 0.002); } if (!lod) { paint(null, 0.45); k.wall(m, a - 0.015, a + 0.015, y, y + rh, d + 0.004); } } }
  paint(null, 1);
}
