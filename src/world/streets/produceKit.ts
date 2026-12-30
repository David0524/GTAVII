/**
 * The fruit and vegetable stand along 541-547 Ninth Avenue, on the northwest corner of W 40th Street (SEEN: the National Register form for Paddy's Market:
 * open to the air along the whole front from 1938 to 1995, the goods kept in the cellar). How it is built is GUESSED after the trade's habit: three rows of
 * open crates tipped to the buyer on a bed of empty ones, a hand-lettered price on a stick, brown bags at the end. Local frame as in workKit: x along the
 * wall, +z to the street. Placed by tools/streets/shopWork.ts, taken in at night.
 */
import * as THREE from 'three/webgpu';
import { cameraViewMatrix, cross, normalize, normalWorldGeometry, texture, transformDirection, vec3 } from 'three/tsl';
import { loadTexture, type QualityName } from '../../render/Textures';
import type { Kit, MatKey } from '../exteriors/kit';
import { HEAPS, HEAP_D, HEAP_W } from './produceHeap';

/** the drawn heaps' own material */
export const HEAP = 'produceheap' as MatKey;
type V3 = [number, number, number];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** what is in season in July, in the order of the drawn sheet (tools/streets/produceArt.py): its mean color for the view from afar, cents a pound (corn: three ears) */
const GOODS: { pic: number; c: V3; cents: number }[] = [
  { pic: 0, c: [0.42, 0.165, 0.023], cents: 29 }, // oranges
  { pic: 1, c: [0.23, 0.08, 0.03], cents: 39 }, // red apples
  { pic: 2, c: [0.3, 0.04, 0.017], cents: 35 }, // tomatoes
  { pic: 3, c: [0.17, 0.21, 0.066], cents: 25 }, // corn in the husk
  { pic: 4, c: [0.29, 0.21, 0.12], cents: 15 }, // potatoes
  { pic: 5, c: [0.35, 0.17, 0.064], cents: 45 }, // peaches
  { pic: 6, c: [0.18, 0.23, 0.072], cents: 25 }, // lettuce
  { pic: 7, c: [0.46, 0.36, 0.042], cents: 49 }, // lemons
  { pic: 8, c: [0.3, 0.155, 0.06], cents: 19 }, // onions
  { pic: 9, c: [0.067, 0.03, 0.051], cents: 55 }, // plums
  { pic: 10, c: [0.27, 0.33, 0.18], cents: 15 }, // cabbages
  { pic: 11, c: [0.048, 0.113, 0.023], cents: 29 }, // green peppers
];
/** the bed's slope: how far up and how far back one row of crates goes; where the lowest one begins */
const RISE = 0.17, RUN = 0.32, Z0 = 0.52, Y0 = 0.56, L = Math.hypot(RISE, RUN), UP: V3 = [0, RUN / L, RISE / L], ALONG: V3 = [0, RISE / L, -RUN / L];
/** a point of the slope: `x` along the wall, `s` up the slope, `h` above it */
const on = (x: number, s: number, h: number): V3 => [x, Y0 + ALONG[1] * s + UP[1] * h, Z0 + ALONG[2] * s + UP[2] * h];

/** strokes of a brush: each figure a line through these corners of a 1 x 2 box */
const FIG: Record<string, [number, number][]> = { 1: [[0.3, 1.6], [0.6, 2], [0.55, 0]], 2: [[0, 1.6], [0.5, 2], [1, 1.5], [0, 0], [1, 0.05]], 3: [[0, 1.9], [0.9, 2], [0.4, 1.1], [1, 0.6], [0.5, 0], [0, 0.2]], 4: [[0.6, 2], [0, 0.8], [1, 0.8], [0.75, 1.2], [0.7, 0]], 5: [[0.9, 2], [0.1, 1.95], [0.1, 1.1], [0.9, 0.9], [0.8, 0.1], [0, 0]], 9: [[0.9, 1.4], [0.3, 1.1], [0.1, 1.7], [0.6, 2], [0.95, 1.5], [0.8, 0]] };
function price(k: Kit, cents: number, x: number, s: number, lod: number, q: number) {
  const w = 0.085, tilt = (rnd(q, 1) - 0.5) * 0.14, at = (a: number, b: number, f: number): V3 => { const p = on(x, s, 0.06); return [p[0] + a - b * tilt, p[1] + b, p[2] + 0.012 - b * 0.12 + f]; }, N: V3 = [0, 0.12, 0.99];
  k.col = [0.3, 0.22, 0.13]; k.bar('roofkit', at(0, -0.12, -0.004), at(0, 0.03, -0.004), 0.008);
  k.col = [0.52, 0.5, 0.42]; k.poly('roofkit', [at(-w, 0, 0), at(w, 0, 0), at(w, 0.12, 0), at(-w, 0.12, 0)], N, 1); k.poly('roofkit', [at(w, 0, -0.002), at(-w, 0, -0.002), at(-w, 0.12, -0.002), at(w, 0.12, -0.002)], [0, 0, -1], 0.8);
  if (lod === 2) return; k.col = rnd(q, 2) < 0.6 ? [0.3, 0.03, 0.025] : [0.03, 0.03, 0.04];
  const stroke = (pts: [number, number][], ox: number, oy: number, size: number) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], A = [ox + a * size, oy + b * size], B = [ox + c * size, oy + d * size], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = ((B[0] - A[0]) / l) * 0.0055, v = ((B[1] - A[1]) / l) * 0.0055; k.poly('roofkit', [at(A[0] - u + v, A[1] - v - u, 0.002), at(B[0] + u + v, B[1] + v - u, 0.002), at(B[0] + u - v, B[1] + v + u, 0.002), at(A[0] - u - v, A[1] - v + u, 0.002)], N, 1); } };
  [...String(cents)].forEach((f, i) => stroke(FIG[f], -0.068 + i * 0.05, 0.022, 0.037));
  stroke([[1, 1.6], [0.3, 1.7], [0.1, 0.9], [0.4, 0.4], [1, 0.5]], 0.04, 0.05, 0.023); stroke([[0.6, 2.2], [0.5, 0]], 0.04, 0.05, 0.023); // and the cent sign
}

const mm = Uint8Array.from(atob(HEAPS), (c) => c.charCodeAt(0));
/** one crate's goods: the drawn heap laid over its own height */
function heap(k: Kit, pic: number, a: number, b: number, s0: number, s1: number, step: number, sold: number) {
  const nx = Math.floor((HEAP_W - 1) / step), ns = Math.floor((HEAP_D - 1) / step), u0 = (pic % 4) / 4, top = 1 - (Math.floor(pic / 4) * 341) / 1024, B = k.buf(HEAP), v0 = B.vc, n = k.wd(...UP);
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) {
    const fx = i / nx, fs = j / ns, h = mm[(pic * HEAP_D + Math.round(fs * (HEAP_D - 1))) * HEAP_W + Math.round(fx * (HEAP_W - 1))] / 1000, p = on(a + (b - a) * fx, s0 + (s1 - s0) * fs, 0.02 + h - sold * (0.4 + 0.6 * h / 0.1) * (1 + 0.5 * Math.sin(fx * 4 + pic)));
    B.p.push(...k.w(...p)); B.n.push(...n); B.uv.push(u0 + (0.004 + 0.992 * fx) / 4, top - ((341 / 1024) * (0.996 - 0.992 * fs))); B.c.push(1, 1, 1);
  }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) { const o = v0 + j * (nx + 1) + i, q = o + nx + 1; B.idx.push(o, o + 1, q + 1, o, q + 1, q); }
}
/** the sheet with its own relief: every fruit round, the skins a little shiny */
export async function heapMaterial(renderer: THREE.Renderer, quality: QualityName): Promise<THREE.Material> {
  const [map, relief] = await Promise.all([loadTexture(renderer, 'textures/streets/produce_color', { quality }), loadTexture(renderer, 'textures/streets/produce_normal', { quality, kind: 'normal' })]);
  const m = new THREE.MeshStandardNodeMaterial({ map, roughness: 0.48 }); m.name = 'produceheap'; map.anisotropy = relief.anisotropy = 4;
  const N = normalize(normalWorldGeometry), X = normalize(cross(vec3(0, 1, 0), N)), Y = cross(N, X), r = texture(relief).xy.mul(2).sub(1), z = r.dot(r).oneMinus().max(0.04).sqrt(); // the slope looks to the street, so across is always level
  m.normalNode = normalize(transformDirection(X.mul(r.x).add(Y.mul(r.y)).add(N.mul(z)), cameraViewMatrix)); return m;
}

/** 1.96 m of the stand: twelve crates in three rows */
export function produce(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const W = 0.485, x0 = -W * 2, wood = (v: number): V3 => [0.33 * v, 0.24 * v, 0.14 * v];
  // the bed: empty crates on their sides, their ends to the street, some with what is left of a label
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const q = seed * 7 + i * 3 + j, a = x0 + i * W + 0.012, b = a + W - 0.024, y = j * 0.27, z = Z0 - 0.05 - rnd(q, 1) * 0.03; k.grime = 1; k.col = wood(0.75 + rnd(q, 2) * 0.35);
    if (lod === 2) { k.wall('roofkit', a, b, y, y + 0.265, z, [0.6, 0.6, 0.9, 0.9]); continue; }
    k.col = [0.035, 0.027, 0.018]; k.wall('roofkit', a, b, y, y + 0.265, z - 0.03);
    for (let s = 0; s < 3; s++) { k.col = wood(0.7 + rnd(q, s + 5) * 0.4); k.box('roofkit', a, b, y + 0.008 + s * 0.087, y + 0.078 + s * 0.087, z - 0.008, z, ['back'], 0.95, j ? 0.85 : 0.65); }
    k.col = wood(0.65); for (const x of [a, b - 0.02]) k.box('roofkit', x, x + 0.02, y, y + 0.265, z - 0.03, z + 0.002, ['back', 'bottom'], 0.9, 0.7);
    if (rnd(q, 9) < 0.45) { const lab: V3[] = [[0.06, 0.12, 0.26], [0.42, 0.29, 0.06], [0.3, 0.05, 0.035], [0.08, 0.2, 0.09]]; k.col = lab[Math.floor(rnd(q, 10) * 4)]; const m = (a + b) / 2; k.wall('roofkit', m - 0.13, m + 0.13, y + 0.03, y + 0.21, z + 0.003); k.col = [0.5, 0.47, 0.38]; k.wall('roofkit', m - 0.1, m + 0.1, y + 0.1, y + 0.15, z + 0.0045); k.lathe('roofkit', [m + 0.07, y + 0.17, z + 0.0035], [0, 0, 1], [[0.02, 0], [0.02, 0.001]], 6, [false, true]); }
  }
  // dark behind and between the crates
  { const x1 = x0 + W * 4; k.col = [0.03, 0.023, 0.016]; k.grime = 1; k.wall('roofkit', x0 + 0.002, x1 - 0.002, 0, Y0 - 0.02, Z0 - 0.09); k.poly('roofkit', [on(x0 + 0.002, 0, -0.022), on(x1 - 0.002, 0, -0.022), on(x1 - 0.002, 3 * L, -0.022), on(x0 + 0.002, 3 * L, -0.022)], UP, 1); }
  // sides and back of the bed, planks
  k.col = wood(0.55); k.grime = 0.9; const top = on(0, 3 * L, -0.02), side = (x: number, n: -1 | 1) => { const p: V3[] = [[x, 0, Z0 - 0.05], [x, 0, top[2]], [x, top[1], top[2]], [x, Y0 - 0.02, Z0 - 0.05]]; k.poly('roofkit', n > 0 ? p : p.reverse(), [n, 0, 0], 0.7); };
  side(x0 + W * 4, 1); side(x0, -1); k.poly('roofkit', [[x0 + W * 4, 0, top[2]], [x0, 0, top[2]], [x0, top[1], top[2]], [x0 + W * 4, top[1], top[2]]], [0, 0, -1], 0.6);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const q = seed * 31 + j * 4 + i, G = GOODS[(seed * 5 + j * 4 + i * 3 + (j === 1 ? 2 : 0)) % GOODS.length], a = x0 + i * W + 0.01, b = a + W - 0.02, s0 = j * L + 0.008, s1 = s0 + L - 0.016, card = rnd(q, 14) < 0.3 /* a carton from the wholesaler, its flaps cut off */, H = card ? 0.1 : 0.066 + rnd(q, 15) * 0.02, v = 0.72 + rnd(q, 3) * 0.45, sold = Math.pow(rnd(q, 16), 2.2) * 0.052;
    // the crate: thin boards round it, a dark floor
    const own: V3 = card ? (rnd(q, 17) < 0.5 ? [0.36 * v, 0.26 * v, 0.155 * v] : [0.42 * v, 0.41 * v, 0.37 * v]) : rnd(q, 18) < 0.18 ? [0.12, 0.17, 0.1] : wood(v); k.col = own; k.grime = 1; const face = (p: V3[], n: V3) => k.poly('roofkit', p, n, 1), t = 0.009;
    face([on(a, s0, -0.02), on(b, s0, -0.02), on(b, s0, H), on(a, s0, H)], [0, -ALONG[1], -ALONG[2]]);
    if (lod < 2) {
      face([on(a, s0, H), on(b, s0, H), on(b, s0 + t, H), on(a, s0 + t, H)], UP); face([on(a, s1 - t, H), on(b, s1 - t, H), on(b, s1, H), on(a, s1, H)], UP);
      face([on(a, s1 - t, 0), on(b, s1 - t, 0), on(b, s1 - t, H), on(a, s1 - t, H)], [0, -ALONG[1], -ALONG[2]]); face([on(b, s0, H), on(b, s1, H), on(b - t, s1, H), on(b - t, s0, H)], UP); face([on(a + t, s0, H), on(a + t, s1, H), on(a, s1, H), on(a, s0, H)], UP);
      face([on(a + t, s0, 0), on(a + t, s0, H), on(a + t, s1, H), on(a + t, s1, 0)], [1, 0, 0]); face([on(b - t, s1, 0), on(b - t, s1, H), on(b - t, s0, H), on(b - t, s0, 0)], [-1, 0, 0]);
    }
    if (lod < 2 && card) { k.col = [[0.3, 0.04, 0.03], [0.05, 0.16, 0.07], [0.05, 0.09, 0.24]][q % 3] as V3; const n: V3 = [0, -ALONG[1], -ALONG[2]], u = (y: number, x: number): V3 => { const p = on(x, s0, y); return [p[0], p[1] + n[1] * 0.001, p[2] + n[2] * 0.001]; }; face([u(0.012, a + 0.03), u(0.012, b - 0.03), u(0.022, b - 0.03), u(0.022, a + 0.03)], n); face([u(0.036, a + 0.11), u(0.036, b - 0.11), u(0.07, b - 0.11), u(0.07, a + 0.11)], n); }
    if (lod < 2 && !card && rnd(q, 19) < 0.35) { k.col = rnd(q, 20) < 0.5 ? [0.16, 0.12, 0.3] : [0.3, 0.38, 0.2]; for (let m = 0; m < 9; m++) { const x = a + 0.01 + ((b - a - 0.02) * m) / 9, w = (b - a - 0.02) / 9, l = 0.012 + rnd(q, m + 21) * 0.03; face([on(x, s0 + 0.004, H - 0.004), on(x + w, s0 + 0.004, H - 0.004), on(x + w * 0.7, s0 - 0.006 - l * 0.4, H + l), on(x + w * 0.3, s0 - 0.004, H + l * 0.7)], [0, 0.55, 0.83]); } } // tissue the fruit was packed in, sticking out over the edge
    if (lod === 2) { k.col = G.c; face([on(a, s0, H + 0.03), on(b, s0, H + 0.03), on(b, s1, H + 0.03), on(a, s1, H + 0.03)], UP); price(k, G.cents, (a + b) / 2, s1 - 0.03, lod, q); continue; }
    heap(k, G.pic, a + t, b - t, s0 + t, s1 - t, lod === 0 ? 1 : 2, sold);
    if (rnd(q, 12) < 0.72) price(k, G.cents, (a + b) / 2 + (rnd(q, 13) - 0.5) * 0.16, s1 - 0.03, lod, q);
  }
  k.col = null; k.grime = 1;
}

/** 5.9 m of striped canvas over a run, on two iron arms: faded on top, patched, sagging between its rods */
export function stallawning(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const L2 = 2.96, WALL = -0.57, Y1 = 2.74, OUT = 0.98, Y2 = 2.3, n = lod === 2 ? 1 : 37, w = (2 * L2) / n, green: V3 = [0.075, 0.15, 0.09], white: V3 = [0.46, 0.45, 0.4], rows = lod === 2 ? 1 : 3;
  const P = (x: number, f: number): V3 => [x, Y1 + (Y2 - Y1) * f - 0.05 * Math.sin(f * 3.14) * (1 + 0.3 * Math.sin(x * 2.1 + seed)), WALL + (OUT - WALL) * f]; k.grime = 1;
  for (let i = 0; i < n; i++) { const a = -L2 + i * w, b = a + w, base = lod === 2 ? [0.26, 0.3, 0.24] as V3 : i % 2 ? white : green, old = 0.85 + rnd(seed, i) * 0.25;
    for (let j = 0; j < rows; j++) { const f0 = j / rows, f1 = (j + 1) / rows, v = old * (0.8 + 0.25 * f0); k.col = base.map((c) => c * v) as V3; const q = [P(a, f1), P(b, f1), P(b, f0), P(a, f0)], N: V3 = [0, 0.94, 0.33]; k.poly('roofkit', q, N, 1); k.col = base.map((c) => c * 0.75 + 0.03) as V3; k.poly('roofkit', [q[1], q[0], q[3], q[2]], [0, -0.94, -0.33], 1); }
    const e = P(a, 1), g = P(b, 1), d = lod === 2 ? 0.2 : 0.17 + (i % 2 ? 0.03 : 0), wave = (x: number) => 0.012 * Math.sin(x * 11 + seed); k.col = base.map((c) => c * old) as V3; // the valance, cut in tongues
    const V4: V3[] = [[a, e[1] - d, e[2] + wave(a)], [b, g[1] - d, g[2] + wave(b)], g, e]; k.poly('roofkit', V4, [0, 0, 1], 0.95); k.poly('roofkit', [V4[1], V4[0], V4[3], V4[2]], [0, 0, -1], 0.7); }
  if (lod < 2) { k.col = [0.1, 0.095, 0.09]; for (const s of [-1, 1]) { k.bar('paint', [s * (L2 - 0.05), 2.1, WALL + 0.02], [s * (L2 - 0.05), Y2 - 0.02, OUT - 0.02], 0.022); k.bar('paint', [s * (L2 - 0.05), 2.1, WALL + 0.02], [s * (L2 - 0.05), Y1, WALL + 0.02], 0.022); } k.bar('paint', [-L2, Y2 - 0.015, OUT - 0.015], [L2, Y2 - 0.015, OUT - 0.015], 0.024);
    k.col = [0.4, 0.38, 0.33]; const x = -1.4 + rnd(seed, 60) * 2.4, z = (f: number, u: number): V3 => { const p = P(x + u, f); return [p[0], p[1] + 0.004, p[2]]; }; k.poly('roofkit', [z(0.75, 0), z(0.72, 0.34), z(0.42, 0.3), z(0.45, 0.03)], [0, 0.94, 0.33], 1); }
  k.col = null; k.grime = 1;
}
/** the hanging scale with its dial and pan, and brown bags on a string beside it; both hang from the awning's front rod */
export function stallscale(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const seg = lod === 0 ? 20 : lod === 1 ? 12 : 6, z = 0.3, y = 1.72; k.grime = 1; k.col = [0.3, 0.3, 0.29];
  k.bar('paint', [0, y + 0.15, z], [0, 2.42, z], 0.008); k.lathe('paint', [0, y, z - 0.045], [0, 0, 1], [[0.13, 0], [0.138, 0.01], [0.138, 0.08], [0.13, 0.09]], seg, [true, false]); k.col = [0.52, 0.51, 0.46]; k.lathe('roofkit', [0, y, z + 0.045], [0, 0, 1], [[0.128, 0], [0.128, 0.001]], seg, [false, true]);
  if (lod < 2) { k.col = [0.04, 0.04, 0.04]; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, r0 = i % 5 ? 0.108 : 0.095, c = Math.cos(a), s = Math.sin(a), t = 0.0022; k.poly('roofkit', [[c * r0 - s * t, y + s * r0 + c * t, z + 0.0475], [c * r0 + s * t, y + s * r0 - c * t, z + 0.0475], [c * 0.12 + s * t, y + s * 0.12 - c * t, z + 0.0475], [c * 0.12 - s * t, y + s * 0.12 + c * t, z + 0.0475]], [0, 0, 1], 1); } k.col = [0.32, 0.03, 0.025]; const a = 1.2 + rnd(seed, 1) * 0.5, c = Math.cos(a), s = Math.sin(a); k.poly('roofkit', [[-s * 0.005, y + c * 0.005, z + 0.049], [s * 0.005, y - c * 0.005, z + 0.049], [c * 0.1, y + s * 0.1, z + 0.049]], [0, 0, 1], 1); }
  k.col = [0.36, 0.36, 0.35]; for (const s of [-1, 0, 1]) k.bar('paint', [s * 0.03, y - 0.13, z], [s * 0.15, y - 0.43, z + (s ? -0.05 : 0.14)], 0.005); k.lathe('paint', [0, y - 0.5, z], [0, 1, 0], [[0.02, 0], [0.13, 0.02], [0.175, 0.07], [0.18, 0.075], [0.17, 0.075], [0.12, 0.03], [0, 0.012]], seg, [true, false]);
  // bags, a hundred on a string
  for (let i = 0; i < (lod === 0 ? 7 : 3); i++) { const v = 0.85 + rnd(seed, i + 5) * 0.25, o = i * 0.007, a = (rnd(seed, i + 9) - 0.5) * 0.12; k.col = [0.33 * v, 0.225 * v, 0.125 * v]; const X = 0.42, q = (u: number, w: number): V3 => [X + u * Math.cos(a) - w * Math.sin(a), 1.98 + w * Math.cos(a) + u * Math.sin(a), z + 0.02 - o]; if (i === 0 || lod === 0) k.poly('roofkit', [q(-0.1, -0.36), q(0.1, -0.36), q(0.1, 0), q(-0.1, 0)], [0, 0, 1], 1); if (i === 6 || lod) k.poly('roofkit', [q(0.1, -0.36), q(-0.1, -0.36), q(-0.1, 0), q(0.1, 0)], [0, 0, -1], 0.8); } k.col = [0.4, 0.37, 0.3]; k.bar('roofkit', [0.42, 1.97, z], [0.42, 2.42, z], 0.004);
  k.col = null; k.grime = 1;
}
/** the rubber hose the sidewalk is washed with, coiled by the wall, its end thrown toward the curb; a pail stands in it */
export function stallhose(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  k.grime = 1; const r = 0.011, pts: V3[] = [], turns = lod === 2 ? 1 : 3.4, n = lod === 0 ? 62 : lod === 1 ? 34 : 8;
  for (let i = 0; i <= n; i++) { const f = (i / n) * (turns + 0.9); if (f < turns) { const a = f * 6.283 + seed, R = 0.25 + 0.025 * Math.sin(f * 2.3) - 0.012 * f; pts.push([Math.cos(a) * R, r + (f % 1 > 0.9 ? 0.012 : 0) + Math.floor(f) * 0.014, -0.25 + Math.sin(a) * R * 0.94]); } else { const u = (f - turns) / 0.9, q = turns * 6.283 + seed; pts.push([Math.cos(q) * (0.25 - 0.012 * turns) * (1 - u) + u * 0.18 + Math.sin(u * 5) * 0.07, r + (1 - Math.min(1, u * 5)) * 0.04, (-0.25 + Math.sin(q) * 0.2) * (1 - u) + u * 0.62]); } }
  k.col = [0.05, 0.095, 0.055]; for (let i = 1; i < pts.length; i++) k.bar('roofkit', pts[i - 1], pts[i], r * 2); const e = pts[pts.length - 1], d = pts[pts.length - 2]; k.col = [0.3, 0.23, 0.09]; k.bar('paint', e, [e[0] + (e[0] - d[0]) * 0.6, r, e[2] + (e[2] - d[2]) * 0.6], 0.03);
  k.col = [0.3, 0.3, 0.29]; k.lathe('paint', [0, 0, -0.25], [0, 1, 0], [[0.095, 0], [0.13, 0.24], [0.137, 0.25], [0.13, 0.25], [0.093, 0.02]], lod === 2 ? 6 : 14, [false, false]); k.col = [0.05, 0.055, 0.05]; k.lathe('paint', [0, 0.17, -0.25], [0, 1, 0], [[0.118, 0], [0, 0.001]], lod === 2 ? 6 : 14, [false, false]);
  k.col = null; k.grime = 1;
}

/** half its length, depth to the street (m), and the walkers' circle */
export const PRODUCE: Record<string, { half: number; deep: number; r: number }> = { produce: { half: 0.98, deep: 1.04, r: 0.62 }, stallawning: { half: 2.96, deep: 1.6, r: 0 }, stallscale: { half: 0.55, deep: 0.5, r: 0 }, stallhose: { half: 0.35, deep: 0.9, r: 0.3 } };
export const PRODUCE_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { produce, stallawning, stallscale, stallhose };
/** 541-547 Ninth Avenue: three runs of three before the wall (x -1171.2, z -1417.5 to -1395.1), a way in between them; [x, z, yaw]. The gaps are GUESSED */
export const STAND: [number, number, number][] = [0, 1, 2].flatMap((g) => [0, 1, 2].map((i): [number, number, number] => [-1170.62, +(-1396.68 - g * (5.88 + 1.75) - i * 1.96).toFixed(2), 1.571]));
/** what belongs to it: an awning over each run, one scale, the hose in the northern gap; empty crates at the curb. All GUESSED after the trade's habit */
export const GEAR: [string, number, number, number][] = [...[0, 1, 2].map((g): [string, number, number, number] => ['stallawning', -1170.62, +(-1396.68 - g * 7.63 - 1.96).toFixed(2), 1.571]), ['stallscale', -1170.2, -1405.2, 1.571], ['stallhose', -1170.62, -1410.05, 1.571], ['crates', -1167.35, -1410.4, 1.4], ['crates', -1167.4, -1411.7, 1.75]];
/** out from 7:00 to 19:30, GUESSED: a grocer's hours in summer */
export const stallOpen = (minutes: number) => { const m = ((minutes % 1440) + 1440) % 1440; return m >= 420 && m < 1170; };
