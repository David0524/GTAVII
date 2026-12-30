/**
 * W 28th Street's flower market, set out on the sidewalk before the shops from four to half past nine in the morning: pails of cut flowers in loose bunches or newspaper,
 * a stepped bench of potted ones, foliage plants in clay pots, the long cartons they came in. Bunches, heads, leaves and the newspaper are our own drawing
 * (tools/streets/flowerArt.py), cut out. Local frame as in workKit: x along the wall, +z to the street. Placed by shopWork.ts.
 */
import * as THREE from 'three/webgpu';
import { normalViewGeometry } from 'three/tsl';
import { loadTexture, type QualityName } from '../../render/Textures';
import type { Kit, MatKey } from '../exteriors/kit';

export const FLORA = 'flora' as MatKey;
type V3 = [number, number, number];
/** squares of the picture: six bunches from the side (carnations red; pink and white; mums; daisies; roses; gladioli), single heads 4 x 4, half a leaf spray and half a newspaper page */
const HEADS = 6, LAST = 7, GLAD = 5, TUFT = 15, FERN = 6;
const TONE: V3[] = [[0.27, 0.06, 0.05], [0.4, 0.27, 0.24], [0.4, 0.33, 0.1], [0.36, 0.38, 0.25], [0.19, 0.08, 0.05], [0.42, 0.27, 0.19], [0.13, 0.21, 0.08]], NEWS: V3 = [0.42, 0.4, 0.34];
/** each kind's heads in the 4 x 4 square, their radius and how many a pail holds */
const HEAD: { at: number[]; r: number; n: number }[] = [{ at: [0, 0, 1], r: 0.033, n: 30 }, { at: [2, 3, 4], r: 0.033, n: 30 }, { at: [5, 6, 7], r: 0.036, n: 26 }, { at: [8, 9], r: 0.027, n: 38 }, { at: [10, 11], r: 0.025, n: 26 }, { at: [12, 13], r: 0.03, n: 0 }];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** picture coordinates in square `t`, fx and fy 0..1 from its top left */
const square = (t: number, fx: number, fy: number): [number, number] => [((t % 4) + 0.006 + 0.988 * Math.min(1, Math.max(0, fx))) / 4, 1 - (Math.floor(t / 4) + 0.006 + 0.988 * Math.min(1, Math.max(0, fy))) / 2];
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** one flat piece of the sheet: corners and their places in square t; its light is mostly the sky's, so the normal leans up */
function piece(k: Kit, p: V3[], uv: [number, number][], t: number, n: V3) { let q = 0; k.uvMap = () => square(t, ...uv[q++ % uv.length]); k.poly(FLORA, p, unit([n[0] * 0.55, Math.max(0.5, n[1]), n[2] * 0.55]), 1); k.uvMap = null; }

/** a drawn bunch, `size` m square, its stems at p; it faces toward angle w and leans that way */
function stems(k: Kit, p: V3, w: number, lean: number, size: number, t: number, flip: boolean, shade = 1) {
  const c = Math.cos(w), s = Math.sin(w), h = size / 2, up = Math.cos(lean) * size, out = Math.sin(lean) * size; k.col = [shade, shade, shade];
  piece(k, [[p[0] + s * h, p[1], p[2] - c * h], [p[0] - s * h, p[1], p[2] + c * h], [p[0] - s * h + c * out, p[1] + up, p[2] + c * h + s * out], [p[0] + s * h + c * out, p[1] + up, p[2] - c * h + s * out]], flip ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]], t, [c, 0.6, s]);
}
/** one head at p, looking along n; up close a shallow cup of four faces, else a flat square */
function head(k: Kit, p: V3, n: V3, r: number, cell: number, turn: number, lod: number) {
  const N = unit(n), A = unit(Math.abs(N[1]) > 0.95 ? [1, 0, 0] : [N[2], 0, -N[0]]), B: V3 = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]], fx = (cell % 4) / 4, fy = Math.floor(cell / 4) / 4, R = r * 1.55; /* the drawn head fills nine tenths of its cell, the corners are empty */
  const P: V3[] = [], U: [number, number][] = [];
  for (let i = 0; i < 4; i++) { const w = turn + i * 1.5708, c = Math.cos(w) * R, s = Math.sin(w) * R; P.push([p[0] + A[0] * c + B[0] * s, p[1] + A[1] * c + B[1] * s, p[2] + A[2] * c + B[2] * s]); U.push([fx + [0.005, 0.245, 0.245, 0.005][i], fy + [0.005, 0.005, 0.245, 0.245][i]]); }
  k.col = [1, 1, 1]; if (lod > 0) { piece(k, P, U, HEADS, N); return; }
  const e = r * 0.75, m: V3 = [p[0] + N[0] * e, p[1] + N[1] * e, p[2] + N[2] * e];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, w = turn + i * 1.5708 + 0.785, c = Math.cos(w) * 0.5, s = Math.sin(w) * 0.5; piece(k, [P[i], P[j], m], [U[i], U[j], [fx + 0.125, fy + 0.125]], HEADS, [N[0] + A[0] * c + B[0] * s, N[1] + A[1] * c + B[1] * s, N[2] + A[2] * c + B[2] * s]); }
}
/** heads scattered over a loose top: no two at one height, thinner to the edge, a bud or a tuft of leaves here and there */
export function heads(k: Kit, x: number, y: number, z: number, R: number, H: number, t: number, count: number, lod: number, q: number, lx = 0, lz = 0) {
  const K = HEAD[t]; for (let i = 0; i < count; i++) {
    const a = i * 2.4 + q + rnd(q, i) * 0.7, e = Math.sqrt((i + 0.5) / count) * (0.82 + rnd(q, i + 50) * 0.36), v = rnd(q, i + 100), c = Math.cos(a) * e, s = Math.sin(a) * e, cell = v < 0.07 ? TUFT : K.at[Math.floor(rnd(q, i + 150) * K.at.length)];
    head(k, [x + c * R, y + H * (1 - 0.62 * e * e) + (rnd(q, i + 200) - 0.5) * 0.095, z + s * R], [c * 1.25 + lx + (rnd(q, i + 250) - 0.5) * 0.5, 1 - 0.45 * e, s * 1.25 + lz + (rnd(q, i + 300) - 0.5) * 0.5], K.r * (0.82 + rnd(q, i + 350) * 0.34) * (lod ? 1.12 : 1), cell, rnd(q, i + 400) * 6.28, lod);
  }
}
/** a sold-by-the-dozen bunch in a cone of newspaper, its foot at p, leaning toward w */
function wrapped(k: Kit, p: V3, w: number, lean: number, t: number, lod: number, q: number) {
  const L = 0.3, ax: V3 = [Math.cos(w) * Math.sin(lean), Math.cos(lean), Math.sin(w) * Math.sin(lean)], A = unit([ax[1], -ax[0], 0]), B: V3 = [ax[1] * A[2] - ax[2] * A[1], ax[2] * A[0] - ax[0] * A[2], ax[0] * A[1] - ax[1] * A[0]], m = lod === 0 ? 8 : 6, v = 0.82 + rnd(q, 1) * 0.3;
  const at = (a: number, r: number, l: number): V3 => [0, 1, 2].map((i) => p[i] + ax[i] * l + (A[i] * Math.cos(a) + B[i] * Math.sin(a)) * r) as V3, rim = Array.from({ length: m + 1 }, (_, i) => ({ l: L * (0.86 + 0.26 * rnd(q, 10 + i)), r: 0.082 * (0.9 + 0.25 * rnd(q, 30 + i)) })), a0 = rnd(q, 5) * 6.28;
  k.col = [v, v, v * 0.98];
  for (let i = 0; i < m; i++) { const a = a0 + (i / m) * 6.6, b = a0 + ((i + 1) / m) * 6.6, g = (a + b) / 2, o = 1 + 0.02 * i, f = 0.5 + (i / m) * 0.46, f2 = 0.5 + ((i + 1) / m) * 0.46, y0 = 0.02 + 0.3 * rnd(q, 7); // it wraps a little past itself
    piece(k, [at(a, 0.028 * o, 0), at(b, 0.028 * o, 0), at(b, rim[i + 1].r * o, rim[i + 1].l), at(a, rim[i].r * o, rim[i].l)], [[f, y0 + 0.6], [f2, y0 + 0.6], [f2, y0], [f, y0]], LAST, [A[0] * Math.cos(g) + B[0] * Math.sin(g), 0.6, A[2] * Math.cos(g) + B[2] * Math.sin(g)]); }
  const top = at(0, 0, L * 0.92); if (t === GLAD) { for (const o of [0, 1.9]) stems(k, at(0, 0, 0.02), w + o, lean * (o ? 0.3 : 1), 0.62, t, o > 0); return; }
  for (const o of lod === 0 ? [0.4, 2] : [0.4]) stems(k, at(0, 0, 0.0), w + o, lean * Math.cos(o), 0.4, t, o > 1, 0.9);
  heads(k, top[0], top[1], top[2], 0.085, 0.09, t, lod === 0 ? 10 : 7, lod, q, ax[0], ax[2]);
}
/** what stands in a pail whose rim is at y: loose stems, or four bunches in newspaper */
function filled(k: Kit, x: number, y: number, z: number, t: number, lod: number, q: number, paper: boolean) {
  if (lod === 2) { const tall = t === GLAD ? 0.46 : 0.3; k.col = paper ? [(TONE[t][0] + NEWS[0]) / 2, (TONE[t][1] + NEWS[1]) / 2, (TONE[t][2] + NEWS[2]) / 2] : TONE[t]; k.lathe('paint', [x, y - 0.02, z], [0, 1, 0], [[0.1, 0], [0.19, tall * 0.7], [0.08, tall], [0, tall * 0.96]], 5, [false, false]); return; }
  if (paper) { for (let i = 0; i < 4; i++) { const w = q + i * 1.57 + (rnd(q, i) - 0.5) * 0.5; wrapped(k, [x + Math.cos(w) * 0.045, y - 0.1, z + Math.sin(w) * 0.045], w, 0.2 + rnd(q, i + 5) * 0.2, t, lod, q + i * 3.1); } return; }
  const glad = t === GLAD, n = lod === 0 ? (glad ? 7 : 6) : glad ? 4 : 3, size = glad ? 0.8 : 0.46;
  for (let i = 0; i < n; i++) { const w = q + (i / n) * 6.2832 + (rnd(q, i + 20) - 0.5) * 0.5, o = i % 2 ? 0.055 : 0.02; stems(k, [x + Math.cos(w) * o, y - (glad ? 0.16 : 0.11) - rnd(q, i + 30) * 0.05, z + Math.sin(w) * o], w, (i % 2 ? 0.26 : 0.1) + rnd(q, i + 40) * 0.12, size * (0.88 + rnd(q, i + 50) * 0.2), t, rnd(q, i + 60) < 0.5, 0.8 + 0.2 * (i % 2)); }
  if (!glad) heads(k, x, y + 0.2, z, 0.17, 0.13, t, Math.round(HEAD[t].n * (lod === 0 ? 1 : 0.6)), lod, q);
}
/** a leaf spray rooted at p, `len` long, thrown toward angle w, bending over */
export function spray(k: Kit, p: V3, len: number, w: number, out: number, bend: number, wide = 0.5) {
  const c = Math.cos(w), s = Math.sin(w), cut = 3, P = (v: number): V3 => { const a = out + bend * v; return [p[0] + c * len * v * Math.sin(a), p[1] + len * v * Math.cos(a), p[2] + s * len * v * Math.sin(a)]; };
  k.col = [1, 1, 1];
  for (let i = 0; i < cut; i++) { const a = i / cut, b = (i + 1) / cut, A = P(a), B = P(b), h = (len * wide) / 2, sl: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n: V3 = unit([-c * sl[1], Math.hypot(sl[0], sl[2]), -s * sl[1]]);
    piece(k, [[A[0] + s * h, A[1], A[2] - c * h], [A[0] - s * h, A[1], A[2] + c * h], [B[0] - s * h, B[1], B[2] + c * h], [B[0] + s * h, B[1], B[2] - c * h]], [[0.01, 1 - a], [0.49, 1 - a], [0.49, 1 - b], [0.01, 1 - b]], LAST, [n[0], 0.86, n[2]]); }
  k.col = null;
}
const seg = (lod: number) => (lod === 0 ? 16 : lod === 1 ? 11 : 6);
function pail(k: Kit, x: number, y: number, z: number, lod: number) {
  k.col = [0.36, 0.365, 0.36]; k.grime = 0.85; k.lathe('paint', [x, y, z], [0, 1, 0], lod === 2 ? [[0.105, 0], [0.145, 0.3]] : [[0.105, 0], [0.12, 0.09], [0.126, 0.1], [0.12, 0.11], [0.143, 0.285], [0.152, 0.295], [0.146, 0.305]], seg(lod), [false, false]);
}
export function pot(k: Kit, x: number, y: number, z: number, r: number, h: number, lod: number, q: number) {
  const v = 0.85 + rnd(q, 9) * 0.3; k.col = [0.36 * v, 0.165 * v, 0.095 * v]; k.grime = 0.95; k.lathe('paint', [x, y, z], [0, 1, 0], lod === 2 ? [[r * 0.68, 0], [r, h]] : [[r * 0.68, 0], [r * 0.93, h * 0.76], [r * 1.04, h * 0.77], [r * 1.06, h], [r * 0.9, h]], lod === 2 ? 5 : seg(lod) - 2, [false, false]);
}

/** a wall of galvanized pails, one kind of flower in each: four at the back raised on a plank, four before them, a fifth pushed forward */
export function flowerpails(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  k.col = [0.2, 0.155, 0.1]; k.grime = 1; k.box('roofkit', -0.66, 0.66, 0.2, 0.235, -0.38, -0.04, ['bottom'], 1, 0.8); if (lod < 2) for (const x of [-0.5, 0.5]) k.box('roofkit', x - 0.12, x + 0.12, 0, 0.2, -0.35, -0.07, ['top', 'bottom'], 0.8, 0.6);
  for (let i = 0; i < 8; i++) { const back = i < 4, x = ((i % 4) - 1.5) * 0.335 + (rnd(seed, i) - 0.5) * 0.03, z = back ? -0.21 : 0.13 + rnd(seed, i + 7) * 0.13, y = back ? 0.235 : 0, q = seed * 17 + i * 5.3, t = back && rnd(q, 2) < 0.4 ? GLAD : (seed * 2 + i * 3 + (back ? 1 : 0)) % 5;
    pail(k, x, y, z, lod); filled(k, x, y + 0.3, z, t, lod, q, t !== GLAD && rnd(q, 8) < 0.42); }
  k.col = null; k.grime = 1;
}
/** a single line of pails at the curb, as they came off the truck, with one long carton */
export function flowercurb(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  for (let i = 0; i < 4; i++) { const q = seed * 23 + i * 7.1 + 3, x = -0.78 + i * 0.34 + (rnd(q, 1) - 0.5) * 0.04, z = (rnd(q, 4) - 0.5) * 0.1, t = rnd(q, 2) < 0.3 ? GLAD : (seed * 3 + i * 2) % 5; pail(k, x, 0, z, lod); filled(k, x, 0.3, z, t, lod, q, t !== GLAD && rnd(q, 8) < 0.5); }
  const v = 0.9 + rnd(seed, 9) * 0.2; for (let i = 0; i < 2 + (seed % 2); i++) { const o = (rnd(seed, i + 3) - 0.5) * 0.04; k.col = [0.46 * v, 0.4 * v, 0.31 * v]; k.grime = 1; k.box('roofkit', 0.46 + o, 0.84 + o, i * 0.165, i * 0.165 + 0.16, -0.22, 0.22, ['bottom'], 1, i ? 0.85 : 0.68); if (lod < 2) { k.col = [0.12, 0.25, 0.14]; k.wall('roofkit', 0.52 + o, 0.78 + o, i * 0.165 + 0.055, i * 0.165 + 0.1, 0.222); } }
  k.col = null; k.grime = 1;
}
/** a stepped bench, 1.7 m wide, of potted flowers in clay */
export function flowerbench(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const W: V3 = [0.13, 0.15, 0.1];
  for (const [y, z0, z1] of [[0.26, 0.08, 0.4], [0.54, -0.2, 0.1], [0.82, -0.42, -0.18]]) {
    k.col = W; k.grime = 0.95; k.box('roofkit', -0.85, 0.85, y - 0.025, y, z0, z1, [], 1, 0.7); if (lod < 2) for (const x of [-0.8, 0, 0.8]) k.box('roofkit', x - 0.02, x + 0.02, 0, y - 0.025, (z0 + z1) / 2 - 0.02, (z0 + z1) / 2 + 0.02, ['top', 'bottom'], 0.9, 0.6);
    const n = lod === 2 ? 3 : 7, row = Math.round(y * 10), t = [2, 3, 0, 1][(seed + row) % 4];
    for (let i = 0; i < n; i++) { const q = seed * 31 + row * 7 + i, x = -0.85 + (1.7 * (i + 0.5)) / n + (rnd(q, 1) - 0.5) * 0.03, z = (z0 + z1) / 2 + (rnd(q, 2) - 0.5) * 0.04;
      if (lod === 2) { k.col = TONE[t]; k.lathe('paint', [x, y + 0.06, z], [0, 1, 0], [[0.16, 0], [0.2, 0.1], [0, 0.2]], 5, [false, false]); continue; }
      pot(k, x, y, z, 0.068, 0.115, lod, q); const g = 1 + rnd(q, 3) * 0.35; // a low plant: leaves over the rim, short stems, a few flowers
      for (let j = 0; j < 4; j++) { const w = q + j * 1.6; head(k, [x + Math.cos(w) * 0.05, y + 0.14, z + Math.sin(w) * 0.05], [Math.cos(w), 0.8, Math.sin(w)], 0.062, TUFT, w, 1); } for (let j = 0; j < 2; j++) stems(k, [x, y + 0.07, z], q + j * 1.9, 0.1, 0.24 * g, t, j > 0, 0.9);
      heads(k, x, y + 0.19 * g, z, 0.085, 0.075, t, lod === 0 ? 9 : 6, lod, q); }
  }
  k.col = null; k.grime = 1;
}
/** three foliage plants in big clay pots, chest high */
export function flowerplants(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  for (let i = 0; i < 3; i++) { const q = seed * 13 + i * 3.7, x = (i - 1) * 0.36, z = (rnd(q, 1) - 0.5) * 0.12, h = 0.24 + rnd(q, 2) * 0.05, tall = 0.62 + rnd(q, 3) * 0.32; pot(k, x, 0, z, 0.15, h, lod, q);
    if (lod === 2) { k.col = TONE[FERN]; k.lathe('paint', [x, h, z], [0, 1, 0], [[0.06, 0], [0.24, tall * 0.55], [0, tall]], 6, [false, false]); continue; }
    k.col = [0.05, 0.035, 0.025]; k.lathe('paint', [x, h - 0.03, z], [0, 1, 0], [[0.135, 0], [0.0, 0.012]], seg(lod), [false, false]);
    const n = lod === 0 ? 24 : 17; for (let j = 0; j < n; j++) spray(k, [x, h - 0.02, z], tall * (0.75 + rnd(q, j + 20) * 0.35), j * 2.4 + q, 0.08 + (j / n) * 0.62, 0.35 + rnd(q, j + 40) * 0.5, 0.3); }
  k.col = null; k.grime = 1;
}
/** the long cartons flowers travel in, stacked, one open with green paper */
export function flowerboxes(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 3 + (seed % 2);
  for (let i = 0; i < n; i++) { const y = i * 0.165, s = (rnd(seed, i) - 0.5) * 0.09, d = (rnd(seed, i + 5) - 0.5) * 0.05, v = 0.9 + rnd(seed, i + 9) * 0.2; k.col = [0.46 * v, 0.4 * v, 0.31 * v]; k.grime = 1; k.box('roofkit', -0.6 + s, 0.6 + s, y, y + 0.16, d - 0.2, d + 0.2, ['bottom'], 1, i ? 0.85 : 0.68);
    if (lod < 2) { k.col = [0.12, 0.25, 0.14]; k.wall('roofkit', s - 0.3, s + 0.3, y + 0.055, y + 0.1, d + 0.202); k.col = [0.5, 0.45, 0.33]; for (const x of [-0.36, 0.36]) k.box('roofkit', x + s - 0.006, x + s + 0.006, y, y + 0.164, d - 0.204, d + 0.204, ['bottom']); } }
  const t = n * 0.165; k.col = [0.4, 0.35, 0.27]; k.box('roofkit', -0.56, 0.6, t, t + 0.12, -0.19, 0.17, ['top', 'bottom'], 1, 0.85);
  const c = seed % 5; if (lod < 2) { k.col = [0.1, 0.16, 0.09]; k.poly('roofkit', [[-0.55, t + 0.05, 0.16], [0.59, t + 0.05, 0.16], [0.59, t + 0.05, -0.18], [-0.55, t + 0.05, -0.18]], [0, 1, 0]); for (let i = 0; i < 4; i++) wrapped(k, [i % 2 ? 0.52 : -0.48, t + 0.1, -0.1 + (i >> 1) * 0.17], i % 2 ? Math.PI : 0, 1.5, c, 1, seed * 9 + i * 2.3); } // bunches in newspaper, laid head to head
  else { k.col = NEWS; k.poly('roofkit', [[-0.55, t + 0.1, 0.16], [0.59, t + 0.1, 0.16], [0.59, t + 0.1, -0.18], [-0.55, t + 0.1, -0.18]], [0, 1, 0]); }
  k.col = null; k.grime = 1;
}

/** half length along the wall, depth to the street (m), and the walkers' circle */
export const FLOWERS: Record<string, { half: number; deep: number; r: number }> = { flowerpails: { half: 0.68, deep: 0.82, r: 0.55 }, flowercurb: { half: 0.86, deep: 0.46, r: 0.42 }, flowerbench: { half: 0.87, deep: 0.9, r: 0.6 }, flowerplants: { half: 0.68, deep: 0.7, r: 0.5 }, flowerboxes: { half: 0.66, deep: 0.5, r: 0.5 } };
export const FLOWER_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { flowerpails, flowercurb, flowerbench, flowerplants, flowerboxes };
/** the market stands from 4:00 to 9:30 (minutes of the day) */
export const marketOpen = (minutes: number) => { const m = ((minutes % 1440) + 1440) % 1440; return m >= 240 && m < 570; };

/** one material for all of it: the drawn sheet, leaves cut out, seen from both sides */
export async function floraMaterial(renderer: THREE.Renderer, quality: QualityName): Promise<THREE.Material> {
  const map = await loadTexture(renderer, 'textures/streets/flora', { quality }); map.anisotropy = 4;
  const m = new THREE.MeshStandardNodeMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true }); m.name = 'flora';
  m.normalNode = normalViewGeometry; // a leaf lets light through: its back is lit like its face, not turned away from the sky
  return m;
}
