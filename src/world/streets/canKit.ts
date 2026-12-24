/**
 * The galvanized ash can of every New York curb: ribbed, dented, its hoops sprung, brown at the foot where it stands in the wet, a lid that no longer fits or none.
 * Six states by seed: lid askew; lid leaning on the side, trash over the rim; heaped with bags and papers; lid riding on too much trash; beaten, once painted; open and
 * half empty. Plain vertex colors: `paint` (streets/ironPaint.ts wears the metal), `bag` for plastic, `roofkit` for paper. Pure data, for the furniture and exteriors' props.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
const TAU = Math.PI * 2, rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const RUST: V3 = [0.115, 0.062, 0.036], SOOT: V3 = [0.05, 0.048, 0.044];

/** a surface P(u, v) with a color of its own at every corner; u goes round, v up; `ks` the heights of its rings */
function shell(k: Kit, P: (u: number, v: number) => V3, C: (u: number, v: number) => V3, seg: number, vs: number[], out = 1) {
  const b = k.buf('paint'), v0 = b.vc, e = 0.004;
  for (const v of vs) for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = P(u, v), a = P(u + e, v), a0 = P(u - e, v), c = P(u, Math.min(1, v + e)), c0 = P(u, Math.max(0, v - e)), U: V3 = [a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]], V: V3 = [c[0] - c0[0], c[1] - c0[1], c[2] - c0[2]];
    const n = unit([(V[1] * U[2] - V[2] * U[1]) * out, (V[2] * U[0] - V[0] * U[2]) * out, (V[0] * U[1] - V[1] * U[0]) * out]);
    b.p.push(...k.w(p[0], p[1], p[2])); b.n.push(...k.wd(n[0], n[1], n[2])); b.uv.push(u * 1.6, p[1]); b.c.push(...C(u, v));
  }
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i < seg; i++) { const a = v0 + j * (seg + 1) + i, d = a + seg + 1; if (out > 0) b.idx.push(a, d, a + 1, a + 1, d, d + 1); else b.idx.push(a, a + 1, d, a + 1, d + 1, d); }
}

/** newsprint folded over the rim or lying on the heap: cream, a headline and columns as bars */
function news(k: Kit, at: V3, turn: number, tilt: number, w: number, d: number, lod: number) {
  const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), P = (u: number, v: number, up = 0): V3 => { const a = (u - 0.5) * w, b = (v - 0.5) * d, sag = -0.09 * (2 * u - 1) ** 2 - 0.05 * v * v + 0.012 * Math.sin(u * 9 + v * 5 + turn * 7); return [at[0] + a * c - b * ct * s - up * st * -s, at[1] + b * st + sag + up * ct, at[2] + a * s + b * ct * c - up * st * c]; }, n = unit([s * st, ct, -c * st]);
  const quad = (u0: number, u1: number, v0: number, v1: number, col: V3, up: number) => { k.col = col; k.poly('roofkit', [P(u0, v1, up), P(u1, v1, up), P(u1, v0, up), P(u0, v0, up)], n, 1); k.poly('roofkit', [P(u0, v0, up - 0.001), P(u1, v0, up - 0.001), P(u1, v1, up - 0.001), P(u0, v1, up - 0.001)], [-n[0], -n[1], -n[2]], 0.8); };
  for (const [u0, u1] of [[0, 0.5], [0.5, 1]]) { for (const [v0, v1] of lod === 0 ? [[0, 0.34], [0.34, 0.68], [0.68, 1]] : [[0, 1]]) quad(u0, u1, v0, v1, [0.46, 0.435, 0.36], 0); if (lod < 2) { k.col = [0.13, 0.125, 0.115]; const top = (a: number, b: number, v0: number, v1: number, col: V3) => { k.col = col; k.poly('roofkit', [P(a, v1, 0.005), P(b, v1, 0.005), P(b, v0, 0.005), P(a, v0, 0.005)], n, 1); k.poly('roofkit', [P(a, v0, -0.006), P(b, v0, -0.006), P(b, v1, -0.006), P(a, v1, -0.006)], [-n[0], -n[1], -n[2]], 0.85); }; top(u0 + 0.05, u1 - 0.09, 0.86, 0.94, [0.1, 0.1, 0.1]); for (const [a, b] of [[0.04, 0.22], [0.27, 0.45]]) top(u0 + a, u0 + b, a < 0.1 ? 0.08 : 0.42, 0.78, [0.3, 0.285, 0.24]); } }
  k.col = null;
}
/** a brown grocery bag stuffed and rolled shut, or torn open */
function sack(k: Kit, at: V3, w: number, h: number, turn: number, tilt: number, seed: number, lod: number, col: V3 = [0.3, 0.2, 0.115]) {
  const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt); k.col = [col[0] * (0.85 + rnd(seed, 2) * 0.3), col[1] * (0.85 + rnd(seed, 2) * 0.3), col[2] * (0.85 + rnd(seed, 2) * 0.3)];
  k.skin('roofkit', (u, v) => { const a = u * TAU, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.75, r = (w / 2) * sq * (1 - 0.3 * step(0.55, 0.9, v) - (v > 0.97 ? 0.62 : 0)) * (v < 0.03 ? 0.6 : 1) * (1 + 0.09 * Math.sin(a * 3 + seed + v * 5) + 0.07 * Math.sin(a * 7 + seed * 2 - v * 9)), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7, y = v * h * (1 + 0.035 * Math.sin(a * 2 + seed)) - (v > 0.97 ? 0.02 : 0); const yy = y * ct - z * st, zz = y * st + z * ct; return [at[0] + x * c - zz * s, at[1] + yy, at[2] + x * s + zz * c]; }, lod === 0 ? 14 : 9, lod === 0 ? 6 : 4); k.col = null;
}

export function trashcan(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const g0 = k.grime; k.grime = 1; const kind = ((seed % 6) + 6) % 6, S = seed * 3 + 11, H = 0.68 + rnd(S, 1) * 0.05, seg = lod === 0 ? 52 : lod === 1 ? 20 : 7, r0 = 0.222, r1 = 0.262;
  const zinc: V3 = kind === 4 ? [0.075, 0.115, 0.085] : [0.33 + rnd(S, 2) * 0.09, 0.335 + rnd(S, 2) * 0.09, 0.325 + rnd(S, 2) * 0.085];
  // two or three dents: where round the can, how high, how wide, how deep
  const dents = Array.from({ length: kind === 4 ? 4 : 3 }, (_, i) => [rnd(S, 10 + i), 0.18 + rnd(S, 20 + i) * 0.62, 0.05 + rnd(S, 30 + i) * 0.07, (0.02 + rnd(S, 40 + i) * 0.03) * (kind === 4 ? 1.4 : 1)]), oval = 0.012 + rnd(S, 5) * 0.022, lean = (rnd(S, 6) - 0.5) * 0.03;
  const dent = (u: number, v: number) => { let d = 0; for (const [du, dv, w, deep] of dents) { const a = Math.abs(((u - du + 1.5) % 1) - 0.5), q = (a / w) ** 2 + ((v - dv) / (w * 1.9)) ** 2; d += deep * Math.exp(-q * 1.6); } return d; };
  const hoop = (v: number) => (Math.exp(-(((v - 0.3) / 0.018) ** 2)) + Math.exp(-(((v - 0.66) / 0.018) ** 2))) * 0.0135 + (v > 0.965 ? 0.013 : 0);
  const R = (u: number, v: number) => r0 + (r1 - r0) * v + hoop(v) + (lod === 0 && v > 0.05 && v < 0.94 ? 0.0055 * Math.cos(u * TAU * 26) * (1 - Math.min(1, hoop(v) * 90)) : 0) + oval * Math.cos(u * TAU * 2 + S) * v - (lod < 2 ? dent(u, v) : 0);
  const body = (inn: number) => (u: number, v: number): V3 => { const r = R(u, v) - inn; return [Math.cos(u * TAU) * r + lean * v, v * H, Math.sin(u * TAU) * r]; };
  const wear = (u: number, v: number): V3 => { // brown at the foot, under the hoops, along the seam, in the deep of a dent; soot from the hand to the rim
    const seam = Math.exp(-(((((u + 1.25) % 1) - 0.5) / 0.012) ** 2)), wob = 0.5 + 0.5 * Math.sin(u * 37 + S * 3) * Math.sin(u * 11 + v * 9 + S), f = Math.min(0.9, step(0.17 + 0.1 * wob, 0, v) * 0.85 + (step(0.05, 0, Math.abs(v - 0.27)) + step(0.05, 0, Math.abs(v - 0.63))) * 0.3 * wob + seam * 0.35 + Math.min(1, dent(u, v) / 0.035) * 0.35 * wob), so = 0.25 * step(0.78, 1, v) + 0.16 * wob;
    // what shade alone would not show: dirt between the ribs, under each hoop and under the rim, a rubbed crest on the hoops
    const under = Math.max(step(0.075, 0.012, Math.abs(v - 0.262)), step(0.075, 0.012, Math.abs(v - 0.622)), step(0.09, 0.01, Math.abs(v - 0.94))), rib = lod === 0 && v > 0.05 && v < 0.94 ? 0.5 - 0.5 * Math.cos(u * TAU * 26) : 0, l = (1 - 0.42 * under) * (1 - 0.34 * rib) * (1 + 14 * hoop(v)) * (1 - 5 * Math.min(0.06, dent(u, v)));
    return [0, 1, 2].map((i) => ((zinc[i] * (1 - so) + SOOT[i] * so) * (1 - f) + RUST[i] * (0.7 + 0.6 * wob) * f) * l) as V3; };
  const rows = lod === 0 ? [0, 0.03, 0.12, 0.2, 0.25, 0.277, 0.3, 0.323, 0.36, 0.45, 0.55, 0.61, 0.637, 0.66, 0.683, 0.72, 0.85, 0.94, 0.962, 0.97, 1] : lod === 1 ? [0, 0.1, 0.28, 0.3, 0.32, 0.5, 0.64, 0.66, 0.68, 0.85, 0.96, 0.975, 1] : [0, 0.5, 1];
  shell(k, body(0), wear, seg, rows);
  const open = kind !== 0 && kind !== 4;
  if (open && lod < 2) shell(k, body(0.006), () => [0.055, 0.05, 0.045], lod === 0 ? 26 : 14, kind === 5 ? [0.35, 1] : [0.78, 1], -1);
  // the house number, daubed on by the super with a wide brush, front and back
  if (lod < 2 && kind !== 0 && kind !== 2) { const DIG: Record<string, string> = { '1': '2026', '2': '0646 4643 4303 0300 0040', '3': '0646 4640 4000 0343', '4': '0603 0343 4640', '6': '4606 0600 0040 4043 4303', '7': '0646 4610', '8': '0006 0646 4640 4000 0343' }, no = ['', '148', '', '236', '47', '312'][kind], tint: V3 = kind === 4 ? [0.55, 0.53, 0.46] : kind === 3 ? [0.32, 0.06, 0.045] : [0.06, 0.06, 0.065], hh = 0.15, wd = 0.085, w2 = 0.011;
    for (const at of lod ? [0.25] : [0.25, 0.75]) [...no].forEach((ch, n) => DIG[ch].split(' ').forEach((g, m) => { const [ax, ay, bx, by] = [...g].map(Number), drift = (rnd(S, 80 + n) - 0.5) * 0.02, X = (q: number, y: number) => (n - no.length / 2) * (wd + 0.03) + 0.015 + (q / 4) * wd + (y / 6) * drift, x0 = X(ax, ay), x1 = X(bx, by), y0 = (ay / 6) * hh, y1 = (by / 6) * hh, l = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / l, dy = (y1 - y0) / l, w = w2 * (0.8 + rnd(S, 90 + n * 5 + m) * 0.45);
      const P = (x: number, y: number): V3 => { const u = (at - x / (TAU * 0.24) + 1) % 1, v = 0.375 + y / H, r = R(u, v) + 0.0045, t = u * TAU; return [Math.cos(t) * r + lean * v, v * H, Math.sin(t) * r]; }, parts = lod === 0 ? 3 : 1;
      for (let i = 0; i < parts; i++) { const s0 = i ? (l * i) / parts : -w * 0.7, s1 = i === parts - 1 ? l + w * 0.7 : (l * (i + 1)) / parts, Q = (d: number, o: number) => P(x0 + dx * d - dy * o, y0 + dy * d + dx * o), p = [Q(s0, -w), Q(s1, -w), Q(s1, w), Q(s0, w)], c = p[0], f = 1 - 0.25 * rnd(S, 100 + n * 7 + m * 3 + i); k.col = [tint[0] * f, tint[1] * f, tint[2] * f]; k.poly('roofkit', p, unit([c[0] - lean, 0, c[2]]), 1); } })); }
  // ears: a bent wire through two riveted plates, one hanging lower
  if (lod < 2) for (const sx of [-1, 1]) { const x = sx * (r1 + 0.012) + lean * 0.8, y = H * 0.8, drop = rnd(S, 50 + sx) < 0.5 ? 0.075 : 0.05; k.col = [zinc[0] * 0.8, zinc[1] * 0.78, zinc[2] * 0.74]; for (const z of [-0.06, 0.06]) k.box('paint', x - 0.012, x + 0.012, y - 0.02, y + 0.02, z - 0.014, z + 0.014, [], 1, 0.7); k.col = [0.16, 0.14, 0.12]; const o = sx * 0.028; k.bar('paint', [x, y, -0.06], [x + o, y - drop, -0.045], 0.009); k.bar('paint', [x + o, y - drop, -0.045], [x + o, y - drop, 0.045], 0.009); k.bar('paint', [x + o, y - drop, 0.045], [x, y, 0.06], 0.009); }
  // the lid: a shallow cone with a rolled lip, bent out of round, its handle flattened
  const lid = (at: V3, tilt: number, turn: number) => { const ct = Math.cos(tilt), st = Math.sin(tilt), c = Math.cos(turn), s = Math.sin(turn), Q = (u: number, v: number): V3 => { const a = u * TAU, r = 0.292 * (1 - v) + 0.004, bend = 0.016 * Math.sin(a * 2 + S) * (1 - v) - 0.03 * Math.exp(-(((((u - rnd(S, 60) + 1.5) % 1) - 0.5) / 0.09) ** 2)) * (1 - v), y = (v < 0.02 ? -0.022 : v < 0.12 ? 0.006 : 0.012 + 0.075 * step(0.05, 1, v)) + bend - 0.02 * Math.exp(-(((v - 0.5) / 0.2) ** 2)) * step(0.4, 1, Math.sin(a + S)), x = Math.cos(a) * r, z = Math.sin(a) * r, yy = y * ct - z * st, zz = y * st + z * ct; return [at[0] + x * c - zz * s, at[1] + yy, at[2] + x * s + zz * c]; };
    const tone = (u: number, v: number): V3 => { const w = 0.5 + 0.5 * Math.sin(u * 23 + v * 14 + S * 2), f = v < 0.12 ? 0.3 + 0.35 * w : 0.18 * w * w, z = kind === 4 ? [0.3, 0.305, 0.295] : zinc; return [0, 1, 2].map((i) => z[i] * (0.8 + 0.2 * w) * (1 - f) + RUST[i] * f) as V3; };
    shell(k, Q, tone, lod === 0 ? 30 : lod === 1 ? 16 : 7, lod === 0 ? [0, 0.03, 0.1, 0.16, 0.35, 0.55, 0.78, 1] : lod === 1 ? [0, 0.06, 0.16, 0.5, 1] : [0, 0.12, 1]);
    if (kind !== 0 && kind !== 4 && lod < 2) shell(k, (u, v) => { const p = Q(u, v); return [p[0], p[1] - 0.004 * ct, p[2]]; }, (u, v) => tone(u, v).map((q) => q * 0.55) as V3, lod === 0 ? 30 : 16, [0, 0.16, 0.5, 1], -1); // its underside
    if (lod < 2) { k.col = [0.17, 0.15, 0.13]; const h = (a: number, y: number): V3 => { const yy = y * ct, zz = y * st; return [at[0] + a * c - zz * s, at[1] + yy, at[2] + a * s + zz * c]; }; k.bar('paint', h(-0.06, 0.085), h(-0.045, 0.118), 0.011); k.bar('paint', h(-0.045, 0.118), h(0.045, 0.112), 0.011); k.bar('paint', h(0.045, 0.112), h(0.06, 0.085), 0.011); } };
  if (kind === 0 || kind === 4) lid([lean + (rnd(S, 7) - 0.5) * 0.03, H + 0.018, 0.01], 0.05 + rnd(S, 8) * 0.07, rnd(S, 9) * 6);
  else if (kind === 1) lid([0.318, 0.297, 0.03], -1.4, -Math.PI / 2);
  else if (kind === 3) lid([0.03, H + 0.155, -0.02], 0.24, 0.8 + rnd(S, 9));
  // what is in it
  if (kind === 5 && lod < 2) { k.col = [0.06, 0.05, 0.042]; k.lathe('paint', [lean, H * 0.55, 0], [0, 1, 0], [[0.235, 0], [0.12, 0.05], [0, 0.03]], 12, [false, false]); sack(k, [0.05, H * 0.55, 0.03], 0.2, 0.2, 1, 0.3, S, lod); news(k, [-0.08, H * 0.74, 0.02], 0.7, 0.5, 0.3, 0.2, lod); }
  if (kind === 1 || kind === 2 || kind === 3) {
    if (lod === 2) { k.col = kind === 2 ? [0.2, 0.15, 0.1] : [0.05, 0.052, 0.05]; k.lathe('paint', [lean, H * 0.95, 0], [0, 1, 0], [[0.25, 0], [0.2, 0.12], [0, 0.2]], 6, [false, false]); }
    else {
      // a liner pulled over the rim and swollen with what is in it
      const plastic = kind !== 2; k.col = plastic ? [0.05, 0.053, 0.05] : [0.1, 0.085, 0.065];
      k.skin(plastic ? 'bag' : 'roofkit', (u, v) => { const a = u * TAU, fold = 1 + 0.05 * Math.sin(a * 5 + S) + 0.035 * Math.sin(a * 11 + S * 2 + v * 6), r = v < 0.3 ? R(u, 0.97) + 0.012 : 0.263 * Math.cos(((v - 0.3) / 0.7) * 1.5) ** 0.7; return [lean + Math.cos(a) * r * (v < 0.3 ? 1 + Math.max(0, fold - 1) * 0.4 : fold), v < 0.3 ? H - 0.09 * (1 - v / 0.3) * (1 + 0.4 * Math.sin(a * 3 + S)) + 0.012 : H + 0.012 + (kind === 2 ? 0.1 : 0.15) * Math.sin(((v - 0.3) / 0.7) * 1.5) * fold, Math.sin(a) * r * (v < 0.3 ? 1 + Math.max(0, fold - 1) * 0.4 : fold)]; }, lod === 0 ? 24 : 13, lod === 0 ? 9 : 6);
      if (kind === 2) { sack(k, [-0.08, H + 0.05, 0.06], 0.21, 0.25, 0.4, 0.22, S + 1, lod); sack(k, [0.11, H + 0.06, -0.05], 0.18, 0.2, 2.1, -0.35, S + 4, lod, [0.36, 0.33, 0.27]); news(k, [0.09, H + 0.13, 0.13], 0.3, -0.75, 0.32, 0.24, lod); k.col = [0.05, 0.09, 0.045]; k.lathe('paint', [-0.02, H + 0.06, -0.14], unit([0.25, 0.8, -0.5]), [[0.033, 0], [0.033, 0.13], [0.013, 0.19], [0.013, 0.24]], lod === 0 ? 10 : 6, [false, true]); }
      else if (kind === 1) { news(k, [-0.12, H + 0.1, 0.17], -0.4, -0.95, 0.36, 0.26, lod); sack(k, [0.08, H + 0.1, -0.05], 0.17, 0.17, 1.2, 0.3, S + 2, lod); }
      else news(k, [0.15, H + 0.075, 0.18], 0.6, -0.9, 0.34, 0.2, lod);
    }
  }
  k.col = null; k.grime = g0;
}
