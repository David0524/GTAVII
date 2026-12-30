/** Eighth Avenue, east side, W 24th to W 26th: the old houses facing Penn South. Building research 2 read them off the city's 1980s photographs (blocks 774 and
 *  775). No. 288 holds La Perla de Cantón, narrative's Cuban-Chinese lunch counter; a Chinese restaurant stood in that house in the 1980s, 1974 is not known. */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import { GLYPHS } from '../glyphs';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, OUT, paint, plain, rnd, wallWith, win, type Lod, type P2, type V3, type Win } from './parts';
import { house, onBrick, up } from './w23south';

const av = (z0: number, z1: number, n: number, o: Partial<FaceSpec> = {}, x = -862.12): FaceSpec => { const L = Math.abs(z1 - z0), margin = 0.4; return { a: [x, z0], b: [x, z1], kind: 'street', margin, bay: (L - 2 * margin) / n, shopBay: (L - 2 * margin) / 2, named: [0, 1, 2], ...o }; };
const sashes = (n: number, h: number, mat: MatKey, w = 0.95): FloorSpec[] => up(n, { kind: 'single', h, mat, w, sill: 0.75, head: h - 0.65 });
const BLACK: V3 = [0.055, 0.05, 0.047], GREEN: V3 = [0.075, 0.105, 0.085], BROWN: V3 = [0.13, 0.085, 0.06];

// (white then, most upper windows closed up, a green shop board: a color photograph of 1977, https://www.flickr.com/photos/117199927@N03/54831263696; the red brick of the 1980s came later)
const H286 = house({ id: 2265, name: '286 Eighth Avenue', h: 18.1, cornice: { h: 1.1, proj: 0.55, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick_paint: onBrick([0.5, 0.495, 0.46]), paint: [0.42, 0.41, 0.37], stone: [1.9, 2.0, 2.2], shopfront: [0.6, 1.0, 0.6] }, faces: [av(-155.23, -147.83, 3, { shopKind: 16 })], floors: [{ kind: 'shop', h: 4.4, mat: 'brick_paint' }, ...sashes(3, 4.2, 'brick_paint', 1.05)] });
const H290 = house({ id: 3116, name: '290 Eighth Avenue', h: 15.5, cornice: { h: 2.3, proj: 0.75, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick: [0.95, 0.93, 0.9], paint: [0.36, 0.25, 0.16], shopfront: [1.5, 0.75, 0.6] }, faces: [av(-170.39, -162.64, 3, { shopKind: 4 })], floors: [{ kind: 'shop', h: 4.6, mat: 'paint', courseAbove: 0.45, trim: 'paint' }, ...sashes(2, 4.3, 'brick', 1.1)], lots: [{ a: [-831.76, -162.66], b: [-862.1, -162.64], from: 14.3 }, { a: [-862.15, -170.39], b: [-831.79, -170.41], from: 13.4 }] });
const H292 = house({ id: 1894, name: '292 Eighth Avenue', h: 13.4, cornice: { h: 0.9, proj: 0.5, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick: [0.4, 0.42, 0.52], paint: GREEN, shopfront: [0.8, 0.8, 0.8] }, faces: [av(-177.31, -170.39, 3, { shopKind: 11, fireEscape: { bays: [1, 2], fromFloor: 1 } })], floors: [{ kind: 'shop', h: 3.8, mat: 'brick_paint' }, ...sashes(3, 2.9, 'brick', 0.95)] });
const H294 = house({ id: 936, name: '294 Eighth Avenue', h: 16, cornice: { h: 1.0, proj: 0.5, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick_paint: onBrick([0.45, 0.44, 0.4]), paint: BLACK, stone: [1.0, 1.0, 1.02], shopfront: [1.2, 1.1, 1.15] }, faces: [av(-185.4, -177.31, 3, { shopKind: 4, hipA: true }, -862.2), { a: [-843.25, -185.4], b: [-862.21, -185.4], kind: 'street', bay: 3.6, margin: 0.5, shopBay: 3.6, hipB: true, fireEscape: { bays: [3], fromFloor: 1 } }], floors: [{ kind: 'shop', h: 5.2, mat: 'stone', courseAbove: 0.3 }, ...sashes(2, 4.9, 'brick_paint', 1.15)], lots: [{ a: [-862.18, -177.31], b: [-843.22, -177.32], from: 13.4 }] });
const H300 = house({ id: 2069, name: '300 Eighth Avenue', h: 13.6, cornice: { h: 0.7, proj: 0.15 }, crown: 'parapet', tint: { brick_paint: onBrick([0.23, 0.23, 0.22]), paint: BLACK, shopfront: [0.7, 0.55, 0.5] }, faces: [av(-211.02, -203.05, 3, { shopKind: 23, hipB: true }, -862.76), { a: [-862.75, -203.05], b: [-833.14, -203.06], kind: 'street', bay: 3.2, margin: 0.5, shopBay: 3.6, hipA: true }], floors: [{ kind: 'shop', h: 4.5, mat: 'brick_paint' }, ...sashes(2, 4.2, 'brick_paint', 1.05)] });
const H302 = house({ id: 870, name: '302 Eighth Avenue', h: 13.9, cornice: { h: 0.9, proj: 0.5, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick_paint: onBrick([0.4, 0.36, 0.27]), paint: BROWN, shopfront: [0.9, 1.0, 0.8] }, faces: [av(-218.66, -211.02, 3, { shopKind: 7, fireEscape: { bays: [1], fromFloor: 1 } }, -862.8)], floors: [{ kind: 'shop', h: 3.85, mat: 'brick_paint' }, ...sashes(3, 3.05, 'brick_paint', 0.95)] });
const H304 = house({ id: 2578, name: '304 Eighth Avenue', h: 13.8, cornice: { h: 0.9, proj: 0.5, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', tint: { brick: [0.74, 0.62, 0.72], paint: BLACK, shopfront: [0.6, 0.75, 0.9] }, faces: [av(-226.34, -218.66, 3, { shopKind: 21, fireEscape: { bays: [1], fromFloor: 1 } }, -862.83)], floors: [{ kind: 'shop', h: 3.8, mat: 'brick_paint' }, ...sashes(3, 3.03, 'brick', 0.95)], lots: [{ a: [-831.64, -226.36], b: [-862.84, -226.34], from: 0 }] });

/** letters() with the accents of Spanish: the bare letter, and a slanted stroke over it ('Ó' and 'É') */
function spanish(k: Kit, mat: MatKey, text: string, s: number, y: number, d: number, h: number, lod: 0 | 1 | 2, track: number) {
  const bare = text.normalize('NFD').replace(/\u0301/g, ''), q = h / 1000, adv = (c: string) => (c === ' ' ? 330 : GLYPHS[c]?.[0] ?? 0) * q + track * h; letters(k, mat, bare, s, y, d, h, 0.012, lod, track);
  let x = s - ([...bare].reduce((n, c) => n + adv(c), 0) - track * h) / 2; [...text].forEach((c, i) => { const w = adv(bare[i]); if (c === "'") k.poly(mat, [[x - 0.02 * h, y + 0.72 * h, d + 0.013], [x + 0.04 * h, y + 0.72 * h, d + 0.013], [x + 0.09 * h, y + 1.0 * h, d + 0.013], [x - 0.03 * h, y + 1.0 * h, d + 0.013]], OUT); if (c !== bare[i]) { const m = x + (w - track * h) / 2; k.poly(mat, [[m - 0.05 * h, y + 1.05 * h, d + 0.013], [m + 0.08 * h, y + 1.05 * h, d + 0.013], [m + 0.24 * h, y + 1.25 * h, d + 0.013], [m + 0.05 * h, y + 1.25 * h, d + 0.013]], OUT); } x += w; });
}

const Z0 = -162.64, Z1 = -155.23, X = -862.11, LEN = Z1 - Z0, FL = [3.9, 7.45, 10.75], TOP = 14.3;
/** the open window: from s = A to B, sill at counter height; five stools before it */
const A = 0.55, B = 5.65, SILL = 1.02, HEAD = 2.55, DEEP = 1.95; export const STOOLS = [0, 1, 2, 3, 4].map((i) => 1.15 + i * 0.975);
/** the middle stool in the world (x, z) and the way one sits on it: facing the counter, east; the avenue and Penn South are behind, to the west */
export const LA_PERLA_STOOL = { x: X - 0.78, z: Z0 + STOOLS[2], faces: [1, 0] as P2 };
const PERLA: BuildingSpec = {
  id: 'ch1933', name: '288 Eighth Avenue (La Perla de Cantón)', address: '288 Eighth Avenue', gameId: 1933, bbox: [X - 0.1, X + 0.1, Z0, Z1], collapse: 'faces', floors: [{ kind: 'single', h: 14.2 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.22, blades: [], ownSigns: true,
  tint: { brick_paint: onBrick([0.4, 0.42, 0.435]), stone: [0.7, 0.68, 0.65] }, faces: [{ a: [X, Z0], b: [X, Z1], kind: 'street' }],
  build: (k, oy, l, t) => {
    begin(k, l, t, 288); k.f = t.frameFor([X, Z0], [X, Z1], oy).fr; const W: MatKey = 'brick_paint';
    // three storeys of worn whitewash, four narrow windows each, dark sill lines, no cornice
    [0, 1, 2].forEach((n) => { const y0 = FL[n], y1 = n < 2 ? FL[n + 1] : TOP, w = [0, 1, 2, 3].map((i): Win => ({ c: 1.0 + i * 1.8, w: 0.86, y0: y0 + 0.85, y1: y0 + 2.65 })); paint(null, 0.95); wallWith(W, 0, LEN, y0, y1, w); for (const q of w) win(q, W, 0, 0.22, 0.35); paint([0.07, 0.065, 0.06], 1); k.box('paint', 0.1, LEN - 0.1, y0 + 0.73, y0 + 0.85, 0, 0.09, ['back'], 1, 0.6);
      if (l < 2) for (const q of w) { k.rgb = [0.5 + rnd() * 0.4, 1.1, rnd()]; const h = 0.7 + rnd() * 0.6; k.uvMap = (s, y) => [(s - q.c + 0.55) / 1.1, (y0 + 0.73 - y) / h]; k.wall('streak', q.c - 0.55, q.c + 0.55, y0 + 0.73 - h, y0 + 0.73, 0.007); k.rgb = null; k.uvMap = null; } });
    paint(null, 0.8); k.box('stone', 0, LEN, TOP - 0.02, TOP + 0.14, -0.35, 0.05, ['bottom'], 1, 0.6);
    // the ground floor: red enamel (the front was red in 1977) round the window, the stair door at the south end
    const G: V3 = [0.2, 0.032, 0.026], m: MatKey = 'paint'; paint(G, 0.95); k.wall(m, 0, A, -0.6, FL[0], 0); k.wall(m, B, 6.2, -0.6, FL[0], 0); k.wall(m, 7.2, LEN, -0.6, FL[0], 0); k.wall(m, 6.2, 7.2, 2.35, FL[0], 0); k.wall(m, A, B, HEAD, FL[0], 0); k.wall(m, A, B, -0.6, SILL - 0.06, 0);
    paint([0.12, 0.07, 0.045], 0.8); k.wall(m, 6.2, 7.2, -0.6, 2.35, l === 2 ? 0.012 : -0.18); if (l < 2) { paint(G, 0.6); k.poly(m, [[6.2, -0.6, 0], [6.2, -0.6, -0.19], [6.2, 2.35, -0.19], [6.2, 2.35, 0]], [1, 0, 0]); k.poly(m, [[7.2, -0.6, -0.19], [7.2, -0.6, 0], [7.2, 2.35, 0], [7.2, 2.35, -0.19]], [-1, 0, 0]); k.poly(m, [[6.2, 2.35, 0], [6.2, 2.35, -0.19], [7.2, 2.35, -0.19], [7.2, 2.35, 0]], [0, -1, 0]); }
    if (l === 2) { k.rgb = t.shopRGB(true, 0.4, (B - A) / 2, 0, HEAD - SILL); k.uvMap = (s, y) => [s - (A + B) / 2, y - SILL]; k.wall('shopglass', A, B, SILL - 0.06, HEAD, 0.02); k.rgb = null; k.uvMap = null; } else counter(k, l);
    // steel counter through the wall, the stools, tile under it
    paint([0.42, 0.42, 0.41], 1); k.box(m, A - 0.05, B + 0.05, SILL - 0.06, SILL, -0.5, 0.36, ['back'], 1, 0.5); if (l < 2) { paint([0.3, 0.05, 0.035], 0.9); k.wall(m, A, B, 0.1, SILL - 0.1, 0.012); }
    for (const s of STOOLS) { if (l === 2) { paint([0.2, 0.04, 0.03], 1); k.box(m, s - 0.16, s + 0.16, 0.62, 0.72, 0.62, 0.94, ['bottom']); continue; } const n = l ? 10 : 18; paint([0.4, 0.4, 0.39], 1); k.lathe('rail', [s, -0.1, 0.78], [0, 1, 0], [[0.19, 0.1], [0.17, 0.14], [0.045, 0.17], [0.04, 0.72], [0.15, 0.735]], n, [false, false]); paint([0.33, 0.035, 0.025], 1); k.lathe('roofkit', [s, 0.63, 0.78], [0, 1, 0], [[0.165, 0], [0.175, 0.03], [0.17, 0.08], [0.12, 0.105], [0, 0.11]], n, [false, false]); }
    // sign board, awning with the menu on its valance, a small neon
    const c = (A + B) / 2; paint([0.5, 0.46, 0.36], 0.95); k.box(m, 0.2, LEN - 0.2, 3.05, 3.86, 0, 0.12, ['back'], 1, 0.7); paint([0.36, 0.035, 0.03], 1); spanish(k, plain(), 'LA PERLA DE CANTÓN', LEN / 2, 3.38, 0.122, 0.31, 2, 0.12); paint([0.05, 0.12, 0.075], 1); spanish(k, plain(), 'COMIDAS CHINAS Y CRIOLLAS', LEN / 2, 3.14, 0.122, 0.155, 2, 0.2);
// (cloth: the plain paint, or it flakes like tin)
    const y0 = 3.0, y1 = 2.42, d1 = 1.35, n = l === 2 ? 1 : 12, w = (B - A + 0.5) / n; for (let i = 0; i < n; i++) { const s0 = A - 0.25 + i * w, s1 = s0 + w, cl: V3 = i % 2 ? [0.42, 0.4, 0.34] : [0.05, 0.15, 0.09]; paint(cl, 1); const nn: V3 = [0, 0.92, 0.39]; k.poly(plain(), [[s0, y1, d1], [s1, y1, d1], [s1, y0, 0.02], [s0, y0, 0.02]], nn); k.poly(plain(), [[s1, y1 - 0.004, d1], [s0, y1 - 0.004, d1], [s0, y0 - 0.004, 0.02], [s1, y0 - 0.004, 0.02]], [0, -0.92, -0.39], 0.45); }
    paint([0.05, 0.15, 0.09], 1); k.wall(plain(), A - 0.25, B + 0.25, y1 - 0.24, y1, d1); k.poly(plain(), [[B + 0.25, y1 - 0.24, d1 - 0.004], [A - 0.25, y1 - 0.24, d1 - 0.004], [A - 0.25, y1, d1 - 0.004], [B + 0.25, y1, d1 - 0.004]], [0, 0, -1], 0.5); paint([0.55, 0.52, 0.42], 1); spanish(k, plain(), 'ROPA VIEJA · FRIED RICE · CAFÉ', c, y1 - 0.185, d1 + 0.002, 0.125, 2, 0.2);
    for (const s of [A - 0.24, B + 0.24]) for (const e of [1, -1]) k.poly(plain(), e > 0 ? [[s, y1, d1], [s, y1, 0.02], [s, y0, 0.02]] : [[s, y1, 0.02], [s, y1, d1], [s, y0, 0.02]], [e, 0, 0], 0.7);
    if (l < 2) { k.col = null; for (const s of [A - 0.2, B + 0.2]) k.bar('iron', [s, 2.1, 0.02], [s, y1 - 0.05, d1 - 0.05], 0.025);
      const tube = (text: string, y: number, h: number, col: V3) => { paint(col, 1); k.uvMap = () => [0, 2500]; spanish(k, 'globe', text, A + 0.75, y, -0.12, h, 2, 0.2); k.uvMap = null; }; tube('CAFÉ', 2.2, 0.16, [1.7, 0.14, 0.07]); paint([0.12, 1.3, 0.35], 1); k.uvMap = () => [0, 2500]; for (const y of [2.13, 2.47]) k.box('globe', A + 0.25, A + 1.25, y, y + 0.018, -0.11, -0.09, []); k.uvMap = null; }
    k.resetState();
  },
  proxy: (k, oy, t) => { k.f = t.frameFor([X, Z0], [X, Z1], oy).fr; k.wall('shadow', 0, LEN, -0.6, TOP, -0.4); k.poly('shadow', [[A - 0.2, 2.42, 1.3], [B + 0.2, 2.42, 1.3], [B + 0.2, 3, 0], [A - 0.2, 3, 0]], [0, 1, 0]); },
};
/** what a stool sees: white tile, a grill under a hood, a shelf of cups, coffee urns, the hatch to the kitchen, two bulbs */
function counter(k: Kit, l: Lod) {
  const D = -DEEP, y0 = 0.05, y1 = 2.75, bulbs = [1.9, 4.3], dist = (s: number, y: number, d: number) => Math.min(...bulbs.map((b) => Math.hypot(s - b, y - 2.55, d + 1))), W: V3 = [0.62, 0.6, 0.53];
  const tile = (pts: V3[], n: V3, along: (p: V3) => number, col = W, flat = 0) => { paint(col, 0.85); let i = 0; k.uvMap = () => { const p = pts[i++]; return [dist(...p), along(p) + flat]; }; k.poly('well', pts, n); k.uvMap = null; };
  const N = l ? 3 : 6; for (let i = 0; i < N; i++) { const a = A + (i * (B - A)) / N, b = a + (B - A) / N; tile([[a, y0, D], [b, y0, D], [b, 1.6, D], [a, 1.6, D]], OUT, (p) => p[0]); tile([[a, 1.6, D], [b, 1.6, D], [b, y1, D], [a, y1, D]], OUT, (p) => p[0]); tile([[a, y1, 0], [a, y1, D], [b, y1, D], [b, y1, 0]], [0, -1, 0], (p) => p[0], [0.5, 0.48, 0.42], 100); }
  tile([[A, y0, 0], [A, y0, D], [A, y1, D], [A, y1, 0]], [1, 0, 0], (p) => -p[2]); tile([[B, y0, D], [B, y0, 0], [B, y1, 0], [B, y1, D]], [-1, 0, 0], (p) => -p[2]); tile([[A, y0, D], [A, y0, 0], [B, y0, 0], [B, y0, D]], [0, 1, 0], (p) => p[0], [0.14, 0.07, 0.05], 100);
  const box = (a: number, b: number, q0: number, q1: number, d0: number, d1: number, col: V3) => { paint(col, 0.9); k.uvMap = (s, y, d) => [dist(s, y, d), 100 + s]; k.box('well', a, b, q0, q1, d0, d1, ['back', 'bottom']); k.uvMap = null; };
  box(A + 0.1, 2.5, y0, 0.92, D, D + 0.62, [0.3, 0.3, 0.29]); box(A + 0.2, 1.9, 0.92, 0.97, D + 0.04, D + 0.6, [0.045, 0.043, 0.04]); box(A + 0.1, 2.3, 1.95, 2.35, D, D + 0.7, [0.33, 0.33, 0.32]); // grill and hood
  box(2.7, 3.7, 1.15, 1.95, D, D + 0.02, [0.05, 0.04, 0.03]); for (const [a, b, c, d] of [[2.62, 2.7, 1.07, 2.03], [3.7, 3.78, 1.07, 2.03], [2.62, 3.78, 1.95, 2.03], [2.62, 3.78, 1.07, 1.15]]) box(a, b, c, d, D, D + 0.07, [0.1, 0.17, 0.12]); // the hatch
  box(3.95, B - 0.08, y0, 0.92, D, D + 0.5, [0.28, 0.06, 0.04]); for (const y of [1.45, 1.85]) box(3.95, B - 0.08, y, y + 0.035, D, D + 0.26, [0.2, 0.12, 0.07]);
  const cups = l ? 6 : 11; for (const y of [1.485, 1.885]) for (let i = 0; i < cups; i++) { const s = 4.08 + (i * 1.45) / (cups - 1); paint(rnd() < 0.8 ? [0.6, 0.58, 0.52] : [0.12, 0.25, 0.2], 1); k.uvMap = (q, v, d) => [dist(q, v, d), 100]; k.cyl('well', s, D + 0.14, y, y + 0.09, 0.036, 0.045, l ? 6 : 10, [false, true]); k.uvMap = null; }
  for (const s of [4.25, 4.75]) { paint([0.5, 0.5, 0.48], 1); k.uvMap = (q, v, d) => [dist(q, v, d), 100]; k.cyl('well', s, D + 0.26, 0.92, 1.36, 0.13, 0.13, l ? 8 : 16, [false, true]); k.uvMap = null; }
  for (const s of bulbs) { paint([1, 0.88, 0.66], 1); k.lathe('globe', [s, 2.72, -1], [0, -1, 0], [[0.04, 0], [0.1, 0.09], [0.08, 0.17], [0, 0.2]], l ? 8 : 14, [false, false]); }
  // on the counter: sugar, napkins, two cups left standing
  for (const s of [1.6, 3.6]) { paint([0.45, 0.45, 0.44], 1); k.box('roofkit', s, s + 0.11, SILL, SILL + 0.14, -0.12, 0.02, ['bottom']); paint([0.6, 0.6, 0.57], 1); k.cyl('roofkit', s + 0.24, -0.05, SILL, SILL + 0.12, 0.035, 0.03, 8, [false, true]); } for (const s of [1.05, 4.2]) { paint([0.58, 0.56, 0.5], 1); k.cyl('roofkit', s, 0.14, SILL, SILL + 0.075, 0.033, 0.042, l ? 8 : 12, [false, true]); }
}
/** the avenue's name boards, worded by narrative (12-25): 286, 292, 302 and 304 from content/signs_garment.json, 290 biz.botanica, 294 biz.bodega_25, 300 plain DRUGS.
 *  No name of 1974 is known for any of these shops. x of the wall, z from a to b, the shop storey's height, words, board, ink; `side` a second board round the corner */
interface Board { of: BuildingSpec; x: number; z0: number; z1: number; h: number; lines: string[]; ground: V3; ink: V3; ink2?: V3; neon?: V3; side?: { a: P2; b: P2; text: string } }
const CREAMY: V3 = [0.46, 0.42, 0.32], BOARDS: Board[] = [
  { of: H286, x: -862.12, z0: -155.23, z1: -147.83, h: 4.4, lines: ['LAST & TONGUE', 'SHOES'], ground: [0.03, 0.1, 0.05], ink: [0.6, 0.45, 0.06], ink2: [0.6, 0.45, 0.06] },
  { of: H290, x: -862.12, z0: -170.39, z1: -162.64, h: 4.6, lines: ['BOTÁNICA SIETE VELAS', 'HIERBAS · SANTOS'], ground: [0.5, 0.42, 0.2], ink: [0.3, 0.03, 0.05], ink2: [0.04, 0.16, 0.08] },
  { of: H292, x: -862.12, z0: -177.31, z1: -170.39, h: 3.8, lines: ['BOTTOM SHELF', 'LIQUORS'], ground: [0.03, 0.03, 0.034], ink: [1, 0.16, 0.08], ink2: [1, 0.16, 0.08], neon: [1, 0.16, 0.08] },
  { of: H294, x: -862.2, z0: -185.4, z1: -177.31, h: 5.2, lines: ['BODEGA LA ESQUINA', 'CAFÉ · CERVEZA FRÍA'], ground: [0.42, 0.055, 0.035], ink: [0.6, 0.5, 0.14], ink2: CREAMY, side: { a: [-850.6, -185.4], b: [-862.2, -185.4], text: 'CERVEZA FRÍA' } },
  { of: H300, x: -862.76, z0: -211.02, z1: -203.05, h: 4.5, lines: ['DRUGS'], ground: [0.5, 0.49, 0.44], ink: [0.36, 0.035, 0.03], side: { a: [-862.75, -203.05], b: [-851.5, -203.05], text: 'DRUGS' } },
  { of: H302, x: -862.8, z0: -218.66, z1: -211.02, h: 3.85, lines: ["TWO SLICE SAL'S", 'PIZZA'], ground: [0.47, 0.45, 0.38], ink: [0.34, 0.03, 0.025], ink2: [0.03, 0.17, 0.06] },
  { of: H304, x: -862.83, z0: -226.34, z1: -218.66, h: 3.8, lines: ['SECOND KEY', 'LOCKSMITH'], ground: [0.55, 0.38, 0.05], ink: [0.03, 0.03, 0.03] },
];
/** one part a house, seated on the same points as the house, so that board and shop share their level */
const SIGNS = BOARDS.map((g): BuildingSpec => ({
  id: `${g.of.id}_sign`, name: `${g.of.name}, name board`, address: '', gameId: g.of.gameId, bbox: g.of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], ownFar: true,
  seat: g.of.faces.flatMap((f) => [f.a, f.b]),
  build: (k, oy, l, t, part) => {
    begin(k, l, t, g.of.gameId); if (part === 'distant') return; const P = plain(), D = 0.34;
    const one = (L: number, g: Board, h: number, lines: string[]) => {
      const s0 = 0.4, s1 = L - 0.4, y0 = h - 0.98, y1 = h - 0.1, c = L / 2, H = y1 - y0; paint(g.ground, 0.95); k.box(P, s0, s1, y0, y1, 0.02, D, ['back'], 0.95, 0.6);
      if (l < 2) { paint([0.09, 0.085, 0.08], 1); for (const y of [y0, y1 - 0.04]) k.box(P, s0, s1, y, y + 0.04, D, D + 0.03, ['back']); }
      lines.forEach((w, i) => { if (l === 2 && i) return; const two = lines.length > 1, hh = two ? (i ? H * 0.24 : H * 0.36) : H * 0.56, y = two ? (i ? y0 + H * 0.14 : y0 + H * 0.5) : y0 + H * 0.22, wide = (s1 - s0) * 0.9, bare = w.normalize('NFD').replace(/\u0301/g, ''), len = ([...bare].reduce((n, q) => n + (q === ' ' ? 330 : GLYPHS[q]?.[0] ?? 0) / 1000 + 0.14, -0.14)) * hh, q = Math.min(1, wide / len);
        paint(i ? g.ink2 ?? g.ink : g.ink, 1); if (g.neon) k.uvMap = () => [0, 2500]; spanish(k, g.neon ? 'globe' : P, w, c, y + (hh * (1 - q)) / 2, D + 0.004, hh * q, l, 0.14); k.uvMap = null; });
    };
    { const f = t.frameFor([g.x, g.z0], [g.x, g.z1], oy); k.f = f.fr; one(f.L, g, g.h, g.lines); if (g.side) { const e = t.frameFor(g.side.a, g.side.b, oy); k.f = e.fr; one(e.L, { ...g, ink: g.side.text === 'DRUGS' ? g.ink : g.ink2 ?? g.ink }, g.h, [g.side.text]); } }
    if (g.of === H286) { const f = t.frameFor([g.x, g.z0], [g.x, g.z1], oy); k.f = f.fr; for (let n = 0; n < 3; n++) for (let q = 0; q < 3; q++) { if ((n === 0 && q === 1) || (n === 1 && q === 2)) continue; const c = 0.4 + (q + 0.5) * ((f.L - 0.8) / 3), y = 4.4 + n * 4.2; paint([0.43, 0.42, 0.385], 0.8 + rnd() * 0.15); k.box('paint', c - 0.54, c + 0.54, y + 0.74, y + 3.56, -0.24, -0.07, ['back', 'top', 'bottom', 'left', 'right']); } } // the closed windows
    k.resetState();
  },
  proxy: (k, oy, t) => { const f = t.frameFor([g.x, g.z0], [g.x, g.z1], oy); k.f = f.fr; k.wall('shadow', 0.4, f.L - 0.4, g.h - 0.98, g.h - 0.1, 0.3); },
}));
export const EIGHTH: BuildingSpec[] = [H286, PERLA, H290, H292, H294, H300, H302, H304, ...SIGNS];
const withSign = (h: BuildingSpec) => [h.id, `${h.id}_sign`];
export const EIGHTH_GROUPS: Record<string, string[]> = { ch_8e_24: [...withSign(H286), PERLA.id, ...withSign(H290), ...withSign(H292), ...withSign(H294)], ch_8e_25: [...withSign(H300), ...withSign(H302), ...withSign(H304)] };
