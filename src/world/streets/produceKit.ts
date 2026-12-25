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
function heap(k: Kit, pic: number, a: number, b: number, s0: number, s1: number, step: number) {
  const nx = Math.floor((HEAP_W - 1) / step), ns = Math.floor((HEAP_D - 1) / step), u0 = (pic % 4) / 4, top = 1 - (Math.floor(pic / 4) * 341) / 1024, B = k.buf(HEAP), v0 = B.vc, n = k.wd(...UP);
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) {
    const fx = i / nx, fs = j / ns, h = mm[(pic * HEAP_D + Math.round(fs * (HEAP_D - 1))) * HEAP_W + Math.round(fx * (HEAP_W - 1))] / 1000, p = on(a + (b - a) * fx, s0 + (s1 - s0) * fs, 0.02 + h);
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
    const q = seed * 31 + j * 4 + i, G = GOODS[(seed * 5 + j * 4 + i * 3 + (j === 1 ? 2 : 0)) % GOODS.length], a = x0 + i * W + 0.01, b = a + W - 0.02, s0 = j * L + 0.008, s1 = s0 + L - 0.016, H = 0.075, v = 0.8 + rnd(q, 3) * 0.35;
    // the crate: thin boards round it, a dark floor
    k.col = wood(v); k.grime = 1; const face = (p: V3[], n: V3) => k.poly('roofkit', p, n, 1), t = 0.009;
    face([on(a, s0, -0.02), on(b, s0, -0.02), on(b, s0, H), on(a, s0, H)], [0, -ALONG[1], -ALONG[2]]);
    if (lod < 2) {
      face([on(a, s0, H), on(b, s0, H), on(b, s0 + t, H), on(a, s0 + t, H)], UP); face([on(a, s1 - t, H), on(b, s1 - t, H), on(b, s1, H), on(a, s1, H)], UP);
      face([on(a, s1 - t, 0), on(b, s1 - t, 0), on(b, s1 - t, H), on(a, s1 - t, H)], [0, -ALONG[1], -ALONG[2]]); face([on(b, s0, H), on(b, s1, H), on(b - t, s1, H), on(b - t, s0, H)], UP); face([on(a + t, s0, H), on(a + t, s1, H), on(a, s1, H), on(a, s0, H)], UP);
      face([on(a + t, s0, 0), on(a + t, s0, H), on(a + t, s1, H), on(a + t, s1, 0)], [1, 0, 0]); face([on(b - t, s1, 0), on(b - t, s1, H), on(b - t, s0, H), on(b - t, s0, 0)], [-1, 0, 0]);
    }
    if (lod === 2) { k.col = G.c; face([on(a, s0, H + 0.03), on(b, s0, H + 0.03), on(b, s1, H + 0.03), on(a, s1, H + 0.03)], UP); price(k, G.cents, (a + b) / 2, s1 - 0.03, lod, q); continue; }
    heap(k, G.pic, a + t, b - t, s0 + t, s1 - t, lod === 0 ? 1 : 2);
    if (rnd(q, 12) < 0.72) price(k, G.cents, (a + b) / 2 + (rnd(q, 13) - 0.5) * 0.16, s1 - 0.03, lod, q);
  }
  k.col = null; k.grime = 1;
}

/** half its length, depth to the street (m), and the walkers' circle */
export const PRODUCE: Record<string, { half: number; deep: number; r: number }> = { produce: { half: 0.98, deep: 1.04, r: 0.62 } };
export const PRODUCE_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { produce };
/** 541-547 Ninth Avenue: three runs of three before the wall (x -1171.2, z -1417.5 to -1395.1), a way in between them; [x, z, yaw]. The gaps are GUESSED */
export const STAND: [number, number, number][] = [0, 1, 2].flatMap((g) => [0, 1, 2].map((i): [number, number, number] => [-1170.62, +(-1396.68 - g * (5.88 + 1.75) - i * 1.96).toFixed(2), 1.571]));
/** out from 7:00 to 19:30, GUESSED: a grocer's hours in summer */
export const stallOpen = (minutes: number) => { const m = ((minutes % 1440) + 1440) % 1440; return m >= 420 && m < 1170; };
