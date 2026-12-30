/**
 * The fruit and vegetable stand along 541-547 Ninth Avenue, on the northwest corner of W 40th Street (SEEN: the National Register form for Paddy's Market:
 * open to the air along the whole front from 1938 to 1995, the goods kept in the cellar). How it is built is GUESSED after the trade's habit: three rows of
 * open crates tipped to the buyer on a bed of empty ones, a hand-lettered price on a stick, brown bags at the end. Local frame as in workKit: x along the
 * wall, +z to the street. Placed by tools/streets/shopWork.ts, taken in at night.
 */
import * as THREE from 'three/webgpu';
import { cameraViewMatrix, cross, float, mix, normalize, normalWorldGeometry, step, texture, transformDirection, uv, vec3 } from 'three/tsl';
import { loadTexture, type QualityName } from '../../render/Textures';
import type { Kit, MatKey } from '../exteriors/kit';
import { HEAPS, HEAP_D, HEAP_W } from './produceHeap';
import { CELLS, FINE, girth, type Grain, heaped, leaf, loose, PLAIN, skin, touch, touchLine, type Piece } from './fruitPile';

/** the drawn heaps' own material */
export const HEAP = 'produceheap' as MatKey;
type V3 = [number, number, number];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** what is in season in July, in the order of the drawn sheet (tools/streets/produceArt.py): its mean color for the view from afar */
const GOODS: { pic: number; c: V3 }[] = [
  { pic: 0, c: [0.443, 0.141, 0.017] }, // oranges
  { pic: 1, c: [0.213, 0.033, 0.016] }, // red apples
  { pic: 2, c: [0.303, 0.022, 0.013] }, // tomatoes
  { pic: 3, c: [0.174, 0.209, 0.067] }, // corn in the husk
  { pic: 4, c: [0.306, 0.188, 0.065] }, // potatoes
  { pic: 5, c: [0.341, 0.144, 0.044] }, // peaches
  { pic: 6, c: [0.2, 0.266, 0.082] }, // lettuce
  { pic: 7, c: [0.429, 0.327, 0.013] }, // lemons
  { pic: 8, c: [0.265, 0.136, 0.044] }, // onions
  { pic: 9, c: [0.025, 0.01, 0.017] }, // eggplants
  { pic: 10, c: [0.241, 0.298, 0.157] }, // cabbages
  { pic: 11, c: [0.05, 0.1, 0.027] }, // green peppers
];
/** the bed's slope: how far up and how far back one row of crates goes; where the lowest one begins */
const RISE = 0.17, RUN = 0.32, Z0 = 0.52, Y0 = 0.56, L = Math.hypot(RISE, RUN), UP: V3 = [0, RUN / L, RISE / L], ALONG: V3 = [0, RISE / L, -RUN / L];
/** a point of the slope: `x` along the wall, `s` up the slope, `h` above it */
const on = (x: number, s: number, h: number): V3 => [x, Y0 + ALONG[1] * s + UP[1] * h, Z0 + ALONG[2] * s + UP[2] * h];

/** the sheet's height in its own pixels (2048 wide): heaps above, below them the stand's boards, labels and cards (tools/streets/standArt.py) */
const SHEET = 2048, ART = { board: (i: number) => [(i % 4) * 512, 1024 + (Math.floor(i / 4) % 4) * 80, 512, 80], label: (i: number) => [(i % 7) * 292, 1344 + (Math.floor(i / 7) % 2) * 200, 292, 200], card: (i: number) => [(i % 10) * 204, 1744 + (Math.floor(i / 10) % 2) * 140, 204, 140] } as const;
/** one drawn piece on a face: corners from the lower left, round to the right; `turn`: end for end, so that no two boards look alike */
function art(k: Kit, kind: keyof typeof ART, i: number, p: V3[], n: V3, v = 1, turn = false, part: [number, number] = [0, 1]) {
  const [x, y, w, h] = ART[kind](i), a = (x + 1.5 + (w - 3) * part[0]) / 2048, b = (x + 1.5 + (w - 3) * part[1]) / 2048, lo = 1 - (y + h - 1.5) / SHEET, hi = 1 - (y + 1.5) / SHEET, uv = turn ? [[b, hi], [a, hi], [a, lo], [b, lo]] : [[a, lo], [b, lo], [b, hi], [a, hi]]; let c = 0;
  const g = k.grime, was = k.col; k.grime = 1; k.col = null; k.rgb = [v, v, v]; k.uvMap = () => uv[c++ % 4] as [number, number]; k.poly(HEAP, p, n, 1); k.rgb = null; k.uvMap = null; k.grime = g; k.col = was;
}
/** a card on a stick, or pushed between the goods and leaning; the front is somebody's own lettering, the back bare */
function price(k: Kit, pic: number, x: number, s: number, lod: number, q: number) {
  const w = 0.078 + rnd(q, 3) * 0.022, h = w * 1.36, tilt = (rnd(q, 1) - 0.5) * 0.34, back = 0.08 + rnd(q, 5) * 0.3, turn = (rnd(q, 6) - 0.5) * 0.5, c = Math.cos(tilt), S = Math.sin(tilt), at = (a: number, b: number, f: number): V3 => { const p = on(x, s, 0.05), u = a * c - b * S, v = a * S + b * c; return [p[0] + u * Math.cos(turn) + f * Math.sin(turn), p[1] + v * Math.cos(back), p[2] + 0.012 - v * Math.sin(back) - u * Math.sin(turn) + f * Math.cos(turn)]; }, N: V3 = [Math.sin(turn), Math.sin(back), Math.cos(turn)];
  k.col = [0.3, 0.22, 0.13]; if (lod < 2) k.bar('roofkit', at(0, -0.12, -0.004), at(0, 0.05, -0.004), 0.008);
  if (lod === 2) { k.col = [0.5, 0.42, 0.29]; k.poly('roofkit', [at(-w, 0, 0), at(w, 0, 0), at(w, h, 0), at(-w, h, 0)], N, 1); return; }
  const other = CARD2[pic]; art(k, 'card', other !== undefined && rnd(q, 2) < 0.5 ? other : pic, [at(-w, 0, 0), at(w, 0, 0), at(w, h, 0), at(-w, h, 0)], N); k.col = [0.36, 0.28, 0.17]; k.poly('roofkit', [at(w, 0, -0.002), at(-w, 0, -0.002), at(-w, h, -0.002), at(w, h, -0.002)], [-N[0], 0, -1], 0.8);
}
/** a second card for the same goods, lettered on another day */
const CARD2: Record<number, number> = { 0: 12, 1: 13, 2: 14, 3: 15, 4: 16, 5: 17, 6: 18, 7: 19 };

const mm = Uint8Array.from(atob(HEAPS), (c) => c.charCodeAt(0));
/** a heap's height in m; `r`: the mean over so many cells around, for the coarser mesh */
function high(pic: number, i: number, j: number, r: number) { let s = 0, n = 0; for (let a = Math.max(0, j - r); a <= Math.min(HEAP_D - 1, j + r); a++) for (let b = Math.max(0, i - r); b <= Math.min(HEAP_W - 1, i + r); b++) { s += mm[(pic * HEAP_D + a) * HEAP_W + b]; n++; } return s / n / 1000; }
/** one crate's goods: the drawn heap laid over its own height */
function heap(k: Kit, pic: number, a: number, b: number, s0: number, s1: number, step: number, sold: number) {
  const nx = Math.floor((HEAP_W - 1) / step), ns = Math.floor((HEAP_D - 1) / step), u0 = (pic % 4) / 4, top = 1 - (Math.floor(pic / 4) * 341) / SHEET, B = k.buf(HEAP), v0 = B.vc, n = k.wd(...UP);
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) {
    const fx = i / nx, fs = j / ns, h = high(pic, Math.round(fx * (HEAP_W - 1)), Math.round(fs * (HEAP_D - 1)), step > 1 ? 1 : 0), p = on(a + (b - a) * fx, s0 + (s1 - s0) * fs, 0.02 + h - sold * (0.4 + 0.6 * h / 0.1) * (1 + 0.5 * Math.sin(fx * 4 + pic)));
    B.p.push(...k.w(...p)); B.n.push(...n); B.uv.push(u0 + (0.004 + 0.992 * fx) / 4, top - ((341 / SHEET) * (0.996 - 0.992 * fs))); B.c.push(1, 1, 1);
  }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) { const o = v0 + j * (nx + 1) + i, q = o + nx + 1; B.idx.push(o, o + 1, q + 1, o, q + 1, q); }
}
/** the sheet with its own relief: every fruit round, the skins a little shiny */
export async function heapMaterial(renderer: THREE.Renderer, quality: QualityName): Promise<THREE.Material> {
  const [map, relief] = await Promise.all([loadTexture(renderer, 'textures/streets/produce_color', { quality }), loadTexture(renderer, 'textures/streets/produce_normal', { quality, kind: 'normal' })]);
  const m = new THREE.MeshStandardNodeMaterial({ map, vertexColors: true }); m.name = 'produceheap'; m.roughnessNode = mix(float(0.92), float(0.48), step(0.5, uv().y)); /* boards and paper are dull, fruit shines */ map.anisotropy = relief.anisotropy = 4;
  const N = normalize(normalWorldGeometry), X = normalize(cross(vec3(0, 1, 0), N)), Y = cross(N, X), r = texture(relief).xy.mul(2).sub(1), z = r.dot(r).oneMinus().max(0.04).sqrt(); // the slope looks to the street, so across is always level
  m.normalNode = normalize(transformDirection(X.mul(r.x).add(Y.mul(r.y)).add(N.mul(z)), cameraViewMatrix)); return m;
}

/** half the inside of a crate, and how high it is filled */
export const BOX = { w: (0.485 - 0.02) / 2 - 0.009, d: (L - 0.016) / 2 - 0.009, h: 0.078 };
/** the step between 0 and 1, for the stand and its litter only: still single fruit, of a third of the triangles (StreetFurniture.ts shows it from PLAIN_FROM meters on, and from HEAP_FROM on step 1, whose heaps are one mesh each, baked from the same piles) */
export const PLAIN_STEP = 3, PLAIN_FROM = 4.5, HEAP_FROM = 8;
/** 1.96 m of the stand: twelve crates in three rows */
export function produce(k: Kit, at: 0 | 1 | 2, seed = 0) {
  const plain = (at as number) === PLAIN_STEP, lod = plain ? 0 : at, grain: Grain = plain ? PLAIN : FINE;
  const W = 0.485, x0 = -W * 2, wood = (v: number): V3 => [0.33 * v, 0.24 * v, 0.14 * v];
  // the bed: empty crates on their sides, their ends to the street, some with what is left of a label
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const q = seed * 7 + i * 3 + j, a = x0 + i * W + 0.012, b = a + W - 0.024, y = j * 0.27, z = Z0 - 0.05 - rnd(q, 1) * 0.03; k.grime = 1; k.col = wood(0.75 + rnd(q, 2) * 0.35);
    if (lod === 2) { k.wall('roofkit', a, b, y, y + 0.265, z, [0.6, 0.6, 0.9, 0.9]); continue; }
    k.col = [0.035, 0.027, 0.018]; k.wall('roofkit', a, b, y, y + 0.265, z - 0.03);
    for (let s = 0; s < 3; s++) { const lost = rnd(q, s + 40) < 0.07 && s > 0, dy = (rnd(q, s + 30) - 0.5) * 0.012, lean = (rnd(q, s + 33) - 0.5) * 0.014, lo = y + 0.008 + s * 0.087 + dy, hi = lo + 0.068 + rnd(q, s + 36) * 0.01, zz = z + (rnd(q, s + 39) - 0.4) * 0.006; if (lost) continue; k.col = wood(0.7 + rnd(q, s + 5) * 0.4); k.box('roofkit', a, b, lo, hi, zz - 0.008, zz - 0.001, ['back', 'front'], 0.95, j ? 0.85 : 0.65); art(k, 'board', Math.floor(rnd(q, s + 50) * 16), [[a, lo, zz], [b, lo + lean, zz], [b, hi + lean, zz], [a, hi, zz]], [0, 0, 1], (j ? 0.95 : 0.78) * (0.8 + rnd(q, s + 5) * 0.35), rnd(q, s + 53) < 0.5); }
    k.col = wood(0.65); for (const x of [a, b - 0.02]) k.box('roofkit', x, x + 0.02, y, y + 0.265, z - 0.03, z + 0.002, ['back', 'bottom'], 0.9, 0.7);
    if (rnd(q, 9) < 0.62) { const m = (a + b) / 2 + (rnd(q, 11) - 0.5) * 0.05, h = 0.196, w = 0.143, y1 = y + 0.026 + rnd(q, 12) * 0.02, e = (rnd(q, 13) - 0.5) * 0.02; art(k, 'label', (seed * 5 + i * 3 + j * 4 + Math.floor(rnd(q, 10) * 2) * 8) % 14, [[m - w, y1, z + 0.0045], [m + w, y1 + e, z + 0.0045], [m + w, y1 + h + e, z + 0.0045], [m - w, y1 + h, z + 0.0045]], [0, 0, 1], 0.8 + rnd(q, 14) * 0.25); }
  }
  if (lod < 2) { const x1 = x0 + W * 4, z = Z0 - 0.05, bk = Z0 - 3 * RUN - 0.05; touchLine(k, [x0, z - 0.05], [x1, z - 0.05], [0, 0.26], 0.004, 0.94); touchLine(k, [x1 - 0.01, bk], [x1 - 0.01, z], [0.16, 0], 0.0045, 0.78); touchLine(k, [x0 + 0.01, z], [x0 + 0.01, bk], [-0.16, 0], 0.0045, 0.78); } // where it stands the sidewalk is dark
  // dark behind and between the crates
  { const x1 = x0 + W * 4; k.col = [0.03, 0.023, 0.016]; k.grime = 1; k.wall('roofkit', x0 + 0.002, x1 - 0.002, 0, Y0 - 0.02, Z0 - 0.09); k.poly('roofkit', [on(x0 + 0.002, 0, -0.022), on(x1 - 0.002, 0, -0.022), on(x1 - 0.002, 3 * L, -0.022), on(x0 + 0.002, 3 * L, -0.022)], UP, 1); }
  // sides and back of the bed, planks
  k.col = wood(0.55); k.grime = 0.9; const top = on(0, 3 * L, -0.02), side = (x: number, n: -1 | 1) => { const p: V3[] = [[x, 0, Z0 - 0.05], [x, 0, top[2]], [x, top[1], top[2]], [x, Y0 - 0.02, Z0 - 0.05]]; k.poly('roofkit', n > 0 ? p : p.reverse(), [n, 0, 0], lod < 2 ? 0.25 : 0.7);
    // old boards nailed across it, no two of one width, gaps between them; the topmost cut to the slope
    if (lod < 2) for (let y = 0.006, i = 0; y < top[1] - 0.03; i++) { const q = seed * 11 + (n > 0 ? 5 : 0), h = 0.095 + rnd(q, i + 300) * 0.05, hi = Math.min(y + h, top[1] - 0.004), zf = (v: number) => (v <= Y0 - 0.02 ? Z0 - 0.05 : Z0 - 0.05 + ((v - Y0 + 0.02) / (top[1] - Y0 + 0.02)) * (top[2] - Z0 + 0.05)), X = x + n * 0.003, f = [[X, y, zf(y)], [X, y, top[2]], [X, hi, top[2]], [X, hi, zf(hi)]] as V3[]; art(k, 'board', Math.floor(rnd(q, i + 320) * 16), n > 0 ? f : [f[1], f[0], f[3], f[2]], [n, 0, 0], 0.62 + rnd(q, i + 340) * 0.35, rnd(q, i + 360) < 0.5); y = hi + 0.004 + rnd(q, i + 380) * 0.009; } };
  side(x0 + W * 4, 1); side(x0, -1); k.poly('roofkit', [[x0 + W * 4, 0, top[2]], [x0, 0, top[2]], [x0, top[1], top[2]], [x0 + W * 4, top[1], top[2]]], [0, 0, -1], 0.6);
  // what lies where: twelve kinds dealt over the twelve crates of a run piece, a few of them twice, another deal for every piece
  const deal = GOODS.map((_, i) => i).sort((a, b) => rnd(seed * 7 + 1, a + 200) - rnd(seed * 7 + 1, b + 200)); for (let i = 0; i < 3; i++) deal[Math.floor(rnd(seed, i + 220) * 12)] = deal[Math.floor(rnd(seed, i + 230) * 12)];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const q = seed * 31 + j * 4 + i, G = GOODS[deal[j * 4 + i]], a = x0 + i * W + 0.01, b = a + W - 0.02, s0 = j * L + 0.008, s1 = s0 + L - 0.016, card = rnd(q, 14) < 0.3 /* a carton from the wholesaler, its flaps cut off */, H = card ? 0.1 : 0.066 + rnd(q, 15) * 0.02, v = 0.72 + rnd(q, 3) * 0.45, refill = j === 0 && i === 1 + (seed % 2) && (seed === 2 || seed === 6), half = refill || rnd(q, 26) < 0.09, sold = half ? 0.05 : Math.pow(rnd(q, 16), 2.2) * 0.052;
    // the crate: thin boards round it, a dark floor
    const own: V3 = card ? (rnd(q, 17) < 0.5 ? [0.36 * v, 0.26 * v, 0.155 * v] : [0.42 * v, 0.41 * v, 0.37 * v]) : rnd(q, 18) < 0.18 ? [0.12, 0.17, 0.1] : wood(v); k.col = own; k.grime = 1; const face = (p: V3[], n: V3) => k.poly('roofkit', p, n, 1), t = 0.009;
    face([on(a, s0, -0.02), on(b, s0, -0.02), on(b, s0, H), on(a, s0, H)], [0, -ALONG[1], -ALONG[2]]);
    if (lod < 2 && !card) { const n: V3 = [0, -ALONG[1], -ALONG[2]], u = (x: number, h: number): V3 => { const p = on(x, s0, h); return [p[0], p[1] + n[1] * 0.0015, p[2] + n[2] * 0.0015]; }, dip = (rnd(q, 60) - 0.5) * 0.01; art(k, 'board', Math.floor(rnd(q, 61) * 16), [u(a, -0.018), u(b, -0.018), u(b, H + dip), u(a, H)], n, 0.85 + rnd(q, 62) * 0.3, rnd(q, 63) < 0.5); if (own[0] < own[1]) k.col = own; }
    if (lod < 2) {
      face([on(a, s0, H), on(b, s0, H), on(b, s0 + t, H), on(a, s0 + t, H)], UP); face([on(a, s1 - t, H), on(b, s1 - t, H), on(b, s1, H), on(a, s1, H)], UP);
      face([on(a, s1 - t, 0), on(b, s1 - t, 0), on(b, s1 - t, H), on(a, s1 - t, H)], [0, -ALONG[1], -ALONG[2]]); face([on(b, s0, H), on(b, s1, H), on(b - t, s1, H), on(b - t, s0, H)], UP); face([on(a + t, s0, H), on(a + t, s1, H), on(a, s1, H), on(a, s0, H)], UP);
      face([on(a + t, s1, 0), on(a + t, s1, H), on(a + t, s0, H), on(a + t, s0, 0)], [1, 0, 0]); face([on(b - t, s0, 0), on(b - t, s0, H), on(b - t, s1, H), on(b - t, s1, 0)], [-1, 0, 0]);
    }
    if (lod < 2 && card) { k.col = [[0.3, 0.04, 0.03], [0.05, 0.16, 0.07], [0.05, 0.09, 0.24]][q % 3] as V3; const n: V3 = [0, -ALONG[1], -ALONG[2]], u = (y: number, x: number): V3 => { const p = on(x, s0, y); return [p[0], p[1] + n[1] * 0.001, p[2] + n[2] * 0.001]; }; face([u(0.012, a + 0.03), u(0.012, b - 0.03), u(0.022, b - 0.03), u(0.022, a + 0.03)], n); face([u(0.036, a + 0.11), u(0.036, b - 0.11), u(0.07, b - 0.11), u(0.07, a + 0.11)], n); }
    if (lod < 2 && !card && rnd(q, 19) < 0.35) { k.col = rnd(q, 20) < 0.5 ? [0.16, 0.12, 0.3] : [0.3, 0.38, 0.2]; for (let m = 0; m < 9; m++) { const x = a + 0.01 + ((b - a - 0.02) * m) / 9, w = (b - a - 0.02) / 9, l = 0.012 + rnd(q, m + 21) * 0.03; const F: V3[] = [on(x, s0 + 0.004, H - 0.004), on(x + w, s0 + 0.004, H - 0.004), on(x + w * 0.7, s0 - 0.006 - l * 0.4, H + l), on(x + w * 0.3, s0 - 0.004, H + l * 0.7)], e: V3 = [F[3][0] - F[0][0], F[3][1] - F[0][1], F[3][2] - F[0][2]], g = Math.hypot(e[1], e[2]) || 1, N: V3 = [0, -e[2] / g, e[1] / g]; const soft = (n: V3): V3 => { const y = n[1] + 0.85, l = Math.hypot(y, n[2]); return [0, y / l, n[2] / l]; }; /* thin paper: the light comes through from above on both sides */ face(F, soft(N)); face([...F].reverse(), soft([0, -N[1], -N[2]])); } } // tissue the fruit was packed in, sticking out over the edge
    if (lod === 2) { k.col = G.c; face([on(a, s0, H + 0.03), on(b, s0, H + 0.03), on(b, s1, H + 0.03), on(a, s1, H + 0.03)], UP); price(k, G.pic, (a + b) / 2, s1 - 0.03, lod, q); continue; }
    if (lod === 0 || (lod < 2 && half)) { // single pieces, on a floor that no light reaches
      const X = (a + b) / 2, s = (s0 + s1) / 2;
      if (half) for (let e = 0; e < 3; e++) { const z0 = s0 + t + (e * (s1 - s0 - 2 * t)) / 3, z1 = z0 + (s1 - s0 - 2 * t) / 3 - 0.004; art(k, 'board', Math.floor(rnd(q, e + 70) * 16), [on(a + t, z0, 0.003), on(b - t, z0, 0.003), on(b - t, z1, 0.003), on(a + t, z1, 0.003)], UP, 0.42); }
      k.col = [0.012, 0.009, 0.006]; face([on(a + t, s0 + t, 0.001), on(b - t, s0 + t, 0.001), on(b - t, s1 - t, 0.001), on(a + t, s1 - t, 0.001)], UP);
      heaped(k, G.pic, half ? 2 : sold > 0.012 ? 1 : 0, lod ? PLAIN : grain, true, BOX.w, BOX.d, BOX.h, (p) => on(X + p[0], s - p[2], p[1]), (d) => [d[0], d[1] * UP[1] - d[2] * ALONG[1], d[1] * UP[2] - d[2] * ALONG[2]]);
    } else heap(k, G.pic, a + t, b - t, s0 + t, s1 - t, 4, sold);
    if (refill) { // being filled again: the full one it comes from stands on the sidewalk before it
      const z = Z0 + 0.35, X = (a + b) / 2, A = 0.232, D = 0.172, F = 0.055, top = F + 0.078; k.grime = 1;
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) for (const e of sx ? [0] : [0, 1]) { const y0 = 0.004 + (e * top) / 2, y1 = sx ? top : y0 + top / 2 - 0.01, l = sx ? D : A, w3 = (u: number, y: number, back: number): V3 => (sx ? [X + sx * (A - back), y, z - sx * u] : [X + sz * u, y, z + sz * (D - back)]), n: V3 = [sx, 0, sz]; art(k, 'board', Math.floor(rnd(q, 80 + e + sx * 2 + sz * 5 + 10) * 16), [w3(-l, y0, 0), w3(l, y0, 0), w3(l, y1, 0), w3(-l, y1, 0)], n, 0.95); k.col = wood(0.5); k.poly('roofkit', [w3(l, y0, 0.008), w3(-l, y0, 0.008), w3(-l, y1, 0.008), w3(l, y1, 0.008)], [-sx, 0, -sz], 1); k.col = wood(1.1); k.poly('roofkit', [w3(-l, y1, 0), w3(l, y1, 0), w3(l, y1, 0.008), w3(-l, y1, 0.008)], [0, 1, 0], 1); }
      const lid = (y: number, c: V3) => { k.col = c; k.poly('roofkit', [[X - A, y, z + D], [X + A, y, z + D], [X + A, y, z - D], [X - A, y, z - D]], [0, 1, 0], 1); };
      if (lod < 2) { lid(F, [0.012, 0.009, 0.006]); heaped(k, G.pic, 0, lod ? PLAIN : grain, false, BOX.w, BOX.d, BOX.h, (p) => [X + p[0], F + p[1], z + p[2]], (d) => d); } else lid(top - 0.01, G.c);
      touchLine(k, [X - A, z + D - 0.03], [X + A, z + D - 0.03], [0, 0.17], 0.005, 0.9); touchLine(k, [X + A - 0.03, z - D], [X + A - 0.03, z + D], [0.15, 0], 0.0055, 0.85); touchLine(k, [X - A + 0.03, z + D], [X - A + 0.03, z - D], [-0.15, 0], 0.0055, 0.85);
    }
    if (rnd(q, 12) < 0.72) price(k, G.pic, (a + b) / 2 + (rnd(q, 13) - 0.5) * 0.16, s1 - 0.03, lod, q);
  }
  if (lod < 2) { // it gathers where it was kicked: at one or two spots against the crates, a piece or so astray
    const g = (n: number) => rnd(seed * 23 + 5, n), A = -0.75 + g(1) * 1.5, B = g(2) < 0.4 ? -0.8 + g(3) * 1.6 : A; spill(k, lod as 0 | 1, seed, (n) => { const u = g(n * 3 + 10), a = g(n * 3 + 11) * 6.28, r = g(n * 3 + 12) ** 1.4; if (u > 0.88) return [-0.88 + g(n + 90) * 1.76, Z0 + 0.1 + g(n + 120) * 0.42]; return [Math.max(-0.9, Math.min(0.9, (u < 0.62 ? A : B) + Math.cos(a) * r * 0.27)), Z0 + 0.04 + Math.abs(Math.sin(a)) * r * 0.17]; }, grain);
  }
  k.col = null; k.grime = 1;
}

/** what falls off a stand and is walked on: fruit, leaves, tissue; `spot` says where the nth piece lies, from its own middle */
function spill(k: Kit, lod: 0 | 1, seed: number, spot: (n: number) => [number, number], grain: Grain, slat = true) {
  const f = (n: number) => rnd(seed * 17 + 3, n), ROUND: Record<number, [number, V3]> = { 0: [0.037, [0.5, 0.19, 0.026]], 1: [0.036, [0.26, 0.05, 0.03]], 2: [0.036, [0.36, 0.045, 0.02]], 5: [0.035, [0.42, 0.19, 0.08]], 7: [0.028, [0.52, 0.4, 0.05]], 8: [0.034, [0.36, 0.18, 0.07]] }, kinds = Object.keys(ROUND).map(Number);
    if (lod === 0) { const m: Piece[] = []; for (let i = 0; i < 2 + Math.floor(f(1) * 4); i++) { let e = i * 9; const dice = () => f(400 + e++), kind = kinds[Math.floor(f(i + 2) * kinds.length)], cell = CELLS[kind][Math.floor(dice() * CELLS[kind].length)], a = dice() * 6.28, [x, z] = spot(i), R = girth(cell) * 0.95; m.push({ cell, k: 0.95, at: [x, R + 0.004, z], axis: [Math.cos(a) * 0.95, 0.31, Math.sin(a) * 0.95], spin: dice() * 6.28, tint: skin(kind, dice) }); touch(k, x, 0.004, z, R * 2.1, 0.94); }
      loose(k, m, grain); }
    else for (let i = 0; i < 2 + Math.floor(f(1) * 4); i++) { const [rr, c] = ROUND[kinds[Math.floor(f(i + 2) * kinds.length)]], [x, z] = spot(i), v = 0.75 + f(i + 42) * 0.3, sg = 8; k.grime = 1; k.col = c.map((q) => q * v) as V3; const ax = [f(i + 160) * 0.8 - 0.4, 0.86, f(i + 170) * 0.8 - 0.4].map((q, _, a) => q / Math.hypot(...a)) as V3; k.lathe('roofkit', [x - ax[0] * rr, 0.003 + rr - ax[1] * rr, z - ax[2] * rr], ax, [0.02, 0.8, 1.5, 2.2, 3.1].map((a): [number, number] => [rr * Math.sin(a), rr * (1 - Math.cos(a))]), sg, [false, false]); }
    const k_ = (i: number, rim: V3[], mid: V3, c: V3, n: number) => { const a = rim[i], b = rim[(i + 1) % n], u = [a[0] - mid[0], a[1] - mid[1], a[2] - mid[2]], w = [b[0] - mid[0], b[1] - mid[1], b[2] - mid[2]], N: V3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], l = Math.hypot(...N) || 1; k.col = c; k.grime = 1; k.poly('roofkit', [mid, b, a], N.map((q) => q / l) as V3, 1); };
    // tissue the fruit came in, a carton's lid, a slat that came off
    // leaves: the skin of a head from the sheet, cupped, torn at the rim, some on their backs and gone brown
    for (let i = 0; i < 3 + Math.floor(f(49) * 4); i++) {
      const [x, z] = spot(i + 8), a0 = f(i + 70) * 6.28, s = 0.05 + f(i + 80) * 0.045, pic = f(i + 95) < 0.55 ? 10 : 6, m = lod === 0 ? 16 : 8, rows = lod === 0 ? 4 : 2, seat = Math.floor(f(i + 88) * 6), u0 = ((pic % 4) + (seat % 3) / 3 + 1 / 6) / 4, v0 = 1 - ((Math.floor(pic / 4) + (seat > 2 ? 0.75 : 0.25)) * 341) / SHEET, old = 0.5 + f(i + 85) * 0.4, tan = f(i + 86) * 0.5, B = k.buf(HEAP), o = B.vc, n = k.wd(0, 0.98, 0.199), cup = 0.012 + f(i + 87) * 0.02;
      if (lod === 0) { let e = i * 11; const g = 0.75 + f(i + 85) * 0.4, dry = f(i + 86) ** 2; leaf(k, x, z, a0, s * 2.1, pic === 6, [g * (1 + dry * 1.1), g * (1 + dry * 0.25), g * (1 - dry * 0.3)], () => f(600 + e++), grain === FINE); continue; }
      for (let r = 0; r <= rows; r++) for (let q = 0; q < m; q++) { const a = (q / m) * 6.283, t = r / rows, torn = 1 - 0.32 * t * f(i * 17 + q + 110), long = 1 + 0.35 * Math.cos(a), R = s * t * torn * long, fold = Math.sin(a * 3 + i * 2.1), y = 0.007 + cup * t * t * (0.8 + 0.7 * fold) + 0.004 * Math.abs(Math.sin(a)) * t; B.p.push(...k.w(x + Math.cos(a + a0) * R, y, z - Math.sin(a + a0) * R)); B.n.push(...n); B.uv.push(u0 + (Math.cos(a) * t * torn * 0.056) / 0.465 / 4, v0 + (Math.sin(a) * t * torn * 0.056 * 341) / 0.3 / SHEET); B.c.push(old * (1 + tan * 0.7), old * (1 - tan * 0.12), old * (1 - tan * 0.5)); }
      for (let r = 0; r < rows; r++) for (let q = 0; q < m; q++) { const b = o + r * m, e = (q + 1) % m; if (r) B.idx.push(b + q, b + m + q, b + e); B.idx.push(b + e, b + m + q, b + m + e); }
    }
    if (lod === 0) for (let i = 4; i < 7; i++) { const [x, z] = spot(i + 14), a0 = f(i + 70) * 6.28, C = Math.cos(a0), D = Math.sin(a0), w = 0.05 + f(i + 80) * 0.035, blue = f(i + 95) < 0.4, N = 6, P: V3[] = [];
      for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const g = i * 60 + a * 7 + b + 700, u = (a / N - 0.5) * 2 + (f(g) - 0.5) * 0.22, v = ((b / N - 0.5) * 2 + (f(g + 400) - 0.5) * 0.22) * (0.75 + 0.2 * Math.sin(a + i)), rim = Math.max(Math.abs(u), Math.abs(v)); P.push([x + (u * C - v * D) * w, 0.004 + f(g + 800) ** 1.6 * 0.022 * (1.15 - 0.5 * rim), z + (u * D + v * C) * w]); }
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const q = [P[a * (N + 1) + b], P[a * (N + 1) + b + 1], P[(a + 1) * (N + 1) + b + 1], P[(a + 1) * (N + 1) + b]]; for (const [m, n, o] of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const e1 = [n[0] - m[0], n[1] - m[1], n[2] - m[2]], e2 = [o[0] - m[0], o[1] - m[1], o[2] - m[2]], X: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...X) || 1, s = X[1] < 0 ? -1 : 1, low = 0.7 + 14 * Math.min(0.02, (m[1] + n[1] + o[1]) / 3); k.col = (blue ? [0.2 * low, 0.16 * low, 0.27 * low] : [0.42 * low, 0.4 * low, 0.35 * low]) as V3; k.grime = 1; k.poly('roofkit', s > 0 ? [m, n, o] : [m, o, n], X.map((c) => (c * s) / l) as V3, 1); } }
      touch(k, x, 0.0025, z, w * 1.3, 0.75); }
    else for (let i = 4; i < 7; i++) { const [x, z] = spot(i + 14), a0 = f(i + 70) * 6.28, leaf = i < 4, s = leaf ? 0.045 + f(i + 80) * 0.04 : 0.05 + f(i + 80) * 0.045, n = 7, base: V3 = leaf ? (f(i + 95) < 0.6 ? [0.13, 0.18, 0.06] : [0.24, 0.24, 0.12]) : f(i + 95) < 0.4 ? [0.2, 0.15, 0.24] : [0.4, 0.38, 0.32];
      // a leaf curled up at its rim, or tissue balled and stepped on: folds round a low middle, no two edges alike
      const rim = Array.from({ length: n }, (_, k): V3 => { const a = a0 + (k / n) * 6.283, r = s * (0.62 + 0.5 * f(i * 13 + k + 110)) * (leaf ? 0.75 + 0.45 * Math.abs(Math.cos(a - a0)) : 1); return [x + Math.cos(a) * r, 0.006 + (leaf ? 0.006 + 0.016 * f(i * 13 + k + 130) : 0.004 + 0.012 * f(i * 13 + k + 130)), z + Math.sin(a) * r]; }), mid: V3 = [x, 0.008 + (leaf ? 0.002 : 0.026), z];
      for (let k = 0; k < n; k++) { const v = 0.6 + 0.55 * f(i * 13 + k + 150); k_(k, rim, mid, base.map((q) => q * v) as V3, n); } }
    if (slat && f(99) < 0.5) { const x = -0.7 + f(100) * 1.2, z = Z0 + 0.2, a = f(101) * 0.7 - 0.35, C = Math.cos(a), D = Math.sin(a); art(k, 'board', Math.floor(f(102) * 16), [[x, 0.014, z + 0.035], [x + C * 0.44, 0.014, z + 0.035 + D * 0.44], [x + C * 0.44 + D * 0.07, 0.03, z - 0.035 + D * 0.44], [x + D * 0.07, 0.03, z - 0.035]], [0, 1, 0.02], 0.7); }
}
/** the same swept toward the curb, a heap of it */
export function stalllitter(k: Kit, at: 0 | 1 | 2, seed = 0) {
  const plain = (at as number) === PLAIN_STEP, lod = plain ? 0 : at;
  if (lod === 2) { k.col = [0.2, 0.22, 0.12]; k.poly('roofkit', [[-0.2, 0.012, 0.1], [0.2, 0.012, 0.1], [0.2, 0.012, -0.1], [-0.2, 0.012, -0.1]], [0, 1, 0], 1); k.col = null; return; }
  for (const e of [0, 1]) spill(k, lod, seed * 2 + 31 + e, (n) => { const a = rnd(seed * 5 + e, n + 10) * 6.28, r = rnd(seed * 5 + e, n + 60) ** 1.3; return [Math.cos(a) * r * 0.36 + (e - 0.5) * 0.25, Math.sin(a) * r * 0.16]; }, plain ? PLAIN : FINE, false);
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

/** a crate somebody stepped into, thrown behind the stand against the wall: its frame leaning over, slats sprung, two snapped, one on the ground */
export function crushedcrate(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const f = (n: number) => rnd(seed + 41, n), sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a: V3, b: V3): V3 => { const c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return [c[0] / l, c[1] / l, c[2] / l]; };
  /** a board from a to b, its lower edge there, `w` the way up its width: a printed face to the street, bare back and edges */
  const board = (a: V3, b: V3, w: V3, i: number, snap = 0) => {
    const n = cr(sub(b, a), w), t = 0.007, g = (p: V3, u: number, d: number): V3 => [p[0] + w[0] * u - n[0] * d, p[1] + w[1] * u - n[1] * d, p[2] + w[2] * u - n[2] * d], v = 0.75 + f(i + 20) * 0.4; k.grime = 1;
    // a snapped end: its upper half torn farther back than its lower
    const e = snap ? [b[0] + (a[0] - b[0]) * snap, b[1] + (a[1] - b[1]) * snap, b[2] + (a[2] - b[2]) * snap] as V3 : b, F = [g(a, 0, 0), g(b, 0, 0), g(e, 1, 0), g(a, 1, 0)], B = [g(a, 0, t), g(b, 0, t), g(e, 1, t), g(a, 1, t)];
    if (lod < 2) art(k, 'board', Math.floor(f(i + 40) * 16), F, n, v, f(i + 60) < 0.5); else { k.col = [0.3 * v, 0.22 * v, 0.13 * v]; k.poly('roofkit', F, n, 1); } k.col = [0.3 * v, 0.22 * v, 0.13 * v]; k.poly('roofkit', [B[1], B[0], B[3], B[2]], [-n[0], -n[1], -n[2]], 0.8); if (lod === 2) return;
    k.col = [0.44, 0.34, 0.2]; k.poly('roofkit', [F[3], F[2], B[2], B[3]], w.map((q) => q / Math.hypot(...w)) as V3, 1); k.poly('roofkit', [F[1], B[1], B[2], F[2]], cr(sub(B[1], F[1]), sub(F[2], F[1])), 1);
  };
  const lean = 0.17, Z = -0.4; // the frame gone over to the right
  // back slats against the wall, then the two ends, then what is left in front
  for (let i = 0; i < 3; i++) { const y = 0.012 + i * 0.085, x = lean * (y / 0.27); board([-0.24 + x, y, Z - 0.13], [0.24 + x, y + (f(i) - 0.5) * 0.03, Z - 0.13], [0.018, 0.07, 0], i); }
  for (const s of [-1, 1]) for (const z of [Z - 0.12, Z + 0.13]) { k.col = [0.27, 0.2, 0.12]; k.grime = 1; k.bar('roofkit', [s * 0.225, 0.004, z], [s * 0.225 + lean, 0.262, z], 0.022); }
  board([-0.24, 0.012, Z + 0.145], [0.24, 0.02, Z + 0.145], [0.03, 0.072, 0], 4); board([-0.2, 0.1, Z + 0.146], [0.1, 0.062, Z + 0.17], [0.035, 0.066, 0.01], 5, 0.22); board([0.33, 0.105, Z + 0.146], [0.17, 0.05, Z + 0.2], [-0.02, 0.07, 0.012], 6, 0.3); board([-0.09, 0.182, Z + 0.15], [0.41, 0.2, Z + 0.15], [0.03, 0.07, 0], 7);
  board([-0.2, 0.006, Z + 0.31], [0.24, 0.02, Z + 0.4], [-0.014, 0.012, -0.07], 8); // on the ground, one end on a pebble
  k.col = null; k.grime = 1;
}

/** Empty produce crates put out with the trash, everywhere (they were plain slats before; exteriors/props.ts): rough boards, what is left of a label, a slat gone here and there.
 *  By `seed`: stacked askew, thrown on its side, three high, one standing, one upside down with another on it, one on end. Stays in the footprint tools/streets/curbTrash.ts counts with */
export function crates(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const W = 0.245, D = 0.16, H = 0.25, f = (n: number) => rnd(seed * 7 + 90, n); type M = { o: V3; x: V3; y: V3; z: V3 };
  const one = (m: M, q: number) => {
    const at = (a: number, b: number, c: number): V3 => [0, 1, 2].map((i) => m.o[i] + m.x[i] * a + m.y[i] * b + m.z[i] * c) as V3, dir = (a: number, b: number, c: number): V3 => { const n = [0, 1, 2].map((i) => m.x[i] * a + m.y[i] * b + m.z[i] * c) as V3; return Math.abs(n[1]) > 0.995 ? [0.03, n[1], 0.06] : n; };
    const v = 0.62 + f(q) * 0.4, wood: V3 = [0.31 * v, 0.23 * v, 0.14 * v]; k.grime = 1;
    // four walls: [along, its half length, outward], boards with gaps; the ends are two broad ones
    for (const [i, side] of ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).entries()) {
      const [sz, sx] = side, end = sx !== 0, L = end ? D : W, P = (a: number, b: number, d: number): V3 => (end ? at(sx * (W - d), b, -sx * a) : at(sz * a, b, sz * (D - d))), n = end ? dir(sx, 0, 0) : dir(0, 0, sz), back = n.map((e) => -e) as V3;
      if (lod === 2) { k.col = wood; k.poly('roofkit', [P(-L, 0, 0), P(L, 0, 0), P(L, H, 0), P(-L, H, 0)], n, 0.85); continue; }
      const rows = end ? 2 : 3; for (let j = 0; j < rows; j++) {
        const g = q * 9 + i * 3 + j; if (!end && f(g + 20) < 0.09) continue; const h = H / rows, dip = (f(g + 40) - 0.5) * 0.012, lo = 0.004 + j * h, hi = lo + h - (end ? 0.005 : 0.017 + f(g + 60) * 0.008), F = [P(-L, lo, 0), P(L, lo + dip, 0), P(L, hi + dip, 0), P(-L, hi, 0)];
        art(k, 'board', Math.floor(f(g + 80) * 16), F, n, v * (0.95 + f(g + 100) * 0.45), f(g + 120) < 0.5); k.col = wood.map((e) => e * 0.6) as V3; k.poly('roofkit', [P(L, lo + dip, 0.008), P(-L, lo, 0.008), P(-L, hi, 0.008), P(L, hi + dip, 0.008)], back, 1); k.col = [wood[0] * 1.25, wood[1] * 1.25, wood[2] * 1.2]; k.poly('roofkit', [F[3], F[2], P(L, hi + dip, 0.008), P(-L, hi, 0.008)], dir(0, 1, 0), 1);
      }
      if (end && f(q * 5 + i + 150) < 0.6) { const l = 0.115, y = 0.05 + f(q + i + 160) * 0.02, e = (f(q + i + 170) - 0.5) * 0.02; art(k, 'label', Math.floor(f(q * 3 + i + 180) * 14), [P(-l, y, -0.0025), P(l, y + e, -0.0025), P(l, y + e + 0.157, -0.0025), P(-l, y + 0.157, -0.0025)], n, 0.6 + f(q + i + 190) * 0.3); }
    }
    if (lod === 2) { k.col = [0.07, 0.052, 0.034]; k.poly('roofkit', [at(-W, H * 0.8, D), at(W, H * 0.8, D), at(W, H * 0.8, -D), at(-W, H * 0.8, -D)], dir(0, 1, 0), 1); k.col = wood; k.poly('roofkit', [at(-W, 0, -D), at(W, 0, -D), at(W, 0, D), at(-W, 0, D)], dir(0, -1, 0), 1); return; }
    // the floor: three boards, seen from inside and, on an overturned one, from below; the corner posts
    for (let j = 0; j < 3; j++) { const a = -D + 0.006 + (j * 2 * D) / 3, b = a + (2 * D) / 3 - 0.012; art(k, 'board', Math.floor(f(q + j + 200) * 16), [at(-W, 0.002, a), at(W, 0.002, a), at(W, 0.002, b), at(-W, 0.002, b)], dir(0, -1, 0), v); art(k, 'board', Math.floor(f(q + j + 210) * 16), [at(-W, 0.01, b), at(W, 0.01, b), at(W, 0.01, a), at(-W, 0.01, a)], dir(0, 1, 0), v * 0.55); }
    if (lod === 0) { k.col = wood; for (const a of [-1, 1]) for (const c of [-1, 1]) k.bar('roofkit', at(a * (W - 0.02), 0.012, c * (D - 0.02)), at(a * (W - 0.02), H - 0.006, c * (D - 0.02)), 0.02); }
  };
  const up = (y: number, turn: number, x = 0, z = 0): M => { const c = Math.cos(turn), n = Math.sin(turn); return { o: [x, y, z], x: [c, 0, -n], y: [0, 1, 0], z: [n, 0, c] }; }, t = (n: number, a: number) => (f(n + 300) - 0.5) * a;
  /** over on its long side, the mouth to the street */
  const side = (y: number, turn: number): M => { const c = Math.cos(turn), n = Math.sin(turn); return { o: [-n * 0.12, y + D, -c * 0.12], x: [c, 0, -n], y: [n, 0, c], z: [0, -1, 0] }; };
  switch (seed % 6) {
    case 0: one(up(0, t(1, 0.2)), 0); one(up(H, t(2, 0.7), 0.02, 0.01), 1); break;
    case 1: one(side(0, t(1, 0.3)), 0); break;
    case 2: one(up(0, t(1, 0.15)), 0); one(up(H, t(2, 0.25), 0.015), 1); one(up(2 * H, t(3, 0.6), -0.01, 0.01), 2); break;
    case 3: one(up(0, t(1, 0.4)), 0); break;
    case 4: { const m = up(0, t(1, 0.3)); one({ o: [0, H, 0], x: m.x, y: [0, -1, 0], z: [-m.z[0], 0, -m.z[2]] }, 0); one(side(H, t(2, 0.5)), 1); break; }
    default: { const c = Math.cos(t(1, 0.5)), n = Math.sin(t(1, 0.5)); one({ o: [-n * 0.12, W, -c * 0.12], x: [0, 1, 0], y: [n, 0, c], z: [c, 0, -n] }, 0); }
  }
  k.col = null; k.grime = 1;
}

/** half its length, depth to the street (m), and the walkers' circle */
export const PRODUCE: Record<string, { half: number; deep: number; r: number }> = { produce: { half: 0.98, deep: 1.04, r: 0.62 }, stallawning: { half: 2.96, deep: 1.6, r: 0 }, stallscale: { half: 0.55, deep: 0.5, r: 0 }, stallhose: { half: 0.35, deep: 0.9, r: 0.3 }, crushedcrate: { half: 0.45, deep: 1.1, r: 0 }, stalllitter: { half: 0.6, deep: 0.6, r: 0 } };
export const PRODUCE_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { produce, stallawning, stallscale, stallhose, crushedcrate, stalllitter, crates };
/** 541-547 Ninth Avenue: three runs of three before the wall (x -1171.2, z -1417.5 to -1395.1), a way in between them; [x, z, yaw]. The gaps are GUESSED */
export const STAND: [number, number, number][] = [0, 1, 2].flatMap((g) => [0, 1, 2].map((i): [number, number, number] => [-1170.62, +(-1396.68 - g * (5.88 + 1.75) - i * 1.96).toFixed(2), 1.571]));
/** what belongs to it: an awning over each run, one scale, the hose in the northern gap; empty crates at the curb. All GUESSED after the trade's habit */
export const GEAR: [string, number, number, number][] = [...[0, 1, 2].map((g): [string, number, number, number] => ['stallawning', -1170.62, +(-1396.68 - g * 7.63 - 1.96).toFixed(2), 1.571]), ['stallscale', -1170.2, -1405.2, 1.571], ['stallhose', -1170.62, -1410.05, 1.571], ['crushedcrate', -1170.62, -1402.1, 1.571], ['stalllitter', -1167.3, -1400.9, 1.571], ['stalllitter', -1167.35, -1407.9, 1.571], ['crates', -1167.35, -1410.4, 1.4], ['crates', -1167.4, -1411.7, 1.75]];
/** out from 7:00 to 19:30, GUESSED: a grocer's hours in summer */
export const stallOpen = (minutes: number) => { const m = ((minutes % 1440) + 1440) % 1440; return m >= 420 && m < 1170; };
