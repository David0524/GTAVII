/**
 * 330 West 42nd Street, the McGraw-Hill Building (Raymond Hood, 1931): it closes the view west along 42nd. Every floor alike, a ribbon of windows round the
 * building and a ribbon of blue-green glazed blocks under it; it steps back to north and south at floors 11, 16, 32 and 34, on W 41st also at 7; in the middle
 * of the east and west sides a broad upright strip of dark brick with pairs of small windows; a crown of thick level ribs at both ends, a name
 * between them. Steps and outline are the map's own slices (a laser survey); the rest after the landmark report LP-1050 with its photograph and a color picture
 * of 1975 (docs/research/buildings/1032.json, west branch), for shape and content only. By 1974 the tile had dimmed to a dull blue-green and nearly all shades
 * were down; the publisher had moved out, so few windows are lit (a guess from the dates of sale). The name on it is narrative's, not the real firm's.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { runs, shops } from './deuce';
import { single } from './eighth';
import { ink } from './lettering';
import { type Lod, type P2, type V3 } from './theater';

/** the letters on the crown and small over the door (narrative, brand.mcgroan_dull): plain ivory capitals of our own drawing, unlit; the firm has moved out */
const CROWN = 'MCGROAN-DULL';
const TILE: MatKey = 'terracotta_buff', R: MatKey = 'roofkit', B: MatKey = 'brick_soot', W = -1050.35, E = -1010.55, FH = 3.87, FOOT = -1.4;
const STRIP: V3 = [0.018, 0.036, 0.042], VERMILION: V3 = [0.3, 0.055, 0.03], IVORY: V3 = [0.52, 0.5, 0.45];
/** north and south wall of each step, its roof; from the street inward */
const STEPS: { n: number; s: number; h: number }[] = [{ n: -1532.8, s: -1472.5, h: 23.4 }, { n: -1532.8, s: -1479.3, h: 40.2 }, { n: -1526.1, s: -1486, h: 60.2 }, { n: -1519.4, s: -1492.65, h: 120.2 }, { n: -1512.7, s: -1499.4, h: 129.5 }, { n: -1508.25, s: -1503.75, h: 137.5 }];
const TOP = 137.5, CROWN_TOP = 148.4, NF = (h: number) => Math.round((h - 1.5) / FH);
/** the tile, floor by floor: bluer at the foot, lighter toward the top, no two bands quite alike */
const tile = (f: number) => { const u = Math.min(1, f / 34), v = 0.92 + rnd() * 0.14; paint([(0.085 + 0.045 * u) * v, (0.135 + 0.055 * u) * v, (0.19 + 0.035 * u) * v], 0.95); };
const pane = (k: Kit, t: FacadeTools, a: number, b: number, y0: number, y1: number, d: number) => { const c = (a + b) / 2, down = rnd() < 0.84; k.rgb = t.glassRGB(rnd() < 0.045, rnd(), (b - a) / 2, down ? 0.12 + rnd() * 0.75 : 99, y1 - y0); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', a, b, y0, y1, d); k.rgb = null; k.uvMap = null; };
/** floors f0 to f1 of a wall from s0 to s1: sets of `per` windows with dark metal strips between them, flush, a thin red line on their heads */
function ribbons(k: Kit, t: FacadeTools, s0: number, s1: number, f0: number, f1: number, sets: number, per: number, lod: Lod) {
  const L = s1 - s0, w = L / sets; for (let f = f0; f < f1; f++) { const y = 1.5 + f * FH, a = y + 1.62, b = y + 3.52; tile(f); k.wall(TILE, s0, s1, y, a); k.wall(TILE, s0, s1, b, y + FH);
    if (lod === 2) { pane(k, t, s0, s1, a, b, 0); continue; }
    paint(STRIP, 1); k.wall(R, s0, s1, a, b, -0.015); for (let i = 0; i < sets; i++) { const q = s0 + i * w + 0.2, p = (w - 0.4) / per; for (let j = 0; j < per; j++) pane(k, t, q + j * p + 0.05, q + (j + 1) * p - 0.05, a + 0.03, b - 0.06, 0.004); }
    paint(VERMILION, 0.9); k.wall(R, s0, s1, b - 0.055, b, 0.012); if (!lod) { paint([0.2, 0.2, 0.18], 0.8); k.box(R, s0, s1, a - 0.05, a, 0, 0.05, ['back', 'left', 'right']); } }
  if (lod < 2 && f1 - f0 > 3) runs(k, [[s0 + 0.5, s0 + L * 0.45], [s0 + L * 0.5, s1 - 0.5]], 1.5 + f1 * FH, 8, 0.35, lod); }
/** the parapet on a step: a tile band with a dark coping */
const coping = (k: Kit, len: number, h: number, f: number) => { tile(f); k.wall(TILE, 0, len, 1.5 + f * FH, h); paint([0.05, 0.08, 0.08], 0.9); k.box(R, -0.02, len + 0.02, h - 0.14, h + 0.02, -0.3, 0.05, ['bottom', 'back']); };
/** the narrow sides, W 42nd to W 41st: ribbons of three windows to a set, the brick strip with its pairs of small windows in the middle */
function flank(k: Kit, t: FacadeTools, len: number, east: boolean, lod: Lod) { const at = (z: number) => (east ? STEPS[0].s - z : z - STEPS[0].n), mid = at(-1506), M = 5.4;
  STEPS.forEach((q, i) => { const lo = i ? NF(STEPS[i - 1].h) : 0, hi = NF(q.h), [a, b] = [at(q.n), at(q.s)].sort((x, y) => x - y), l = Math.max(a, 0), r = Math.min(b, len), m0 = mid - M, m1 = mid + M;
    for (const [u, v] of [[l, Math.min(m0, r)], [Math.max(m1, l), r]]) if (v - u > 1.2) { ribbons(k, t, u, v, lo, hi, Math.max(1, Math.round((v - u) / 4.6)), 3, lod); }
    const c0 = Math.max(m0, l), c1 = Math.min(m1, r); paint([0.92, 0.95, 0.98], 0.85); k.wall(B, c0, c1, i ? STEPS[i - 1].h - 0.4 : FOOT, q.h); if (lod < 2 || i > 1) for (let f = lo; f < hi; f++) for (const s of lod === 2 ? [0] : [-0.62, 0.62]) { const y = 1.5 + f * FH; pane(k, t, mid + s - (lod === 2 ? 1 : 0.42), mid + s + (lod === 2 ? 1 : 0.42), y + 1.62, y + 3.3, 0.012); }
    if (hi * FH + 1.5 < q.h) { const y = 1.5 + hi * FH; tile(hi); k.wall(TILE, l, c0, y, q.h); k.wall(TILE, c1, r, y, q.h); } paint([0.05, 0.08, 0.08], 0.9); k.box(R, l - 0.02, r + 0.02, q.h - 0.14, q.h + 0.02, -0.3, 0.05, ['bottom', 'back']); if (!i) { paint([0.05, 0.075, 0.08], 0.8); k.wall(R, l, c0, FOOT, 1.5); k.wall(R, c1, r, FOOT, 1.5); } }); }
/** the ribbed ends of the crown: thick level bands with round corners, stepping in toward the top */
function pylons(k: Kit, oy: number, t: FacadeTools, lod: Lod) { const zc = (STEPS[5].n + STEPS[5].s) / 2, n = 6, dh = (CROWN_TOP - TOP) / n;
  for (const [x0, dir] of [[W, 1], [E, -1]] as P2[]) for (let i = 0; i < n; i++) { const hz = [2.25, 2.25, 2.05, 2.05, 1.8, 1.8][i], hx = [3.2, 3.2, 2.9, 2.9, 2.5, 2.5][i], cx = x0 + dir * 3.2, y0 = TOP + i * dh, r = lod === 2 ? 0 : 0.8;
    for (const [g, a, b, dark] of [[0, y0, y0 + dh * 0.68, 0], [0.32, y0 + dh * 0.68, y0 + dh, 1]] as [number, number, number, number][]) { const X = hx - g, Z = hz - g, m = lod === 2 ? 1 : lod ? 3 : 5, P: P2[] = []; for (const [sx, sz, q0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) { if (!r) { P.push([cx + sx * X, zc + sz * Z]); continue; } for (let j = 0; j <= m; j++) { const h = ((q0 + j / m) * Math.PI) / 2; P.push([cx + sx * (X - r) + Math.cos(h) * r, zc + sz * (Z - r) + Math.sin(h) * r]); } }
      if (dark) paint([0.03, 0.055, 0.06], 0.9); else tile(33); const keep = [k.col, k.grime] as const; P.forEach((p, j) => { const q = P[(j + 1) % P.length]; const { fr, L } = t.frameFor(q, p, oy); if (L < 0.01) return; const f = k.f; k.f = fr; [k.col, k.grime] = keep; k.wall(dark ? R : TILE, 0, L, a, b); k.f = f; }); if (!dark) { k.rgb = [0.09, 0.12, 0.12]; k.worldPoly(R, [...P].reverse().map(([x, z]): V3 => [x, oy + b, z]), [0, 1, 0]); if (lod < 2) k.worldPoly(R, P.map(([x, z]): V3 => [x, oy + a, z]), [0, -1, 0]); k.rgb = null; } } } }
/** the foot on W 42nd: seven bays, the entrance in the middle between walls of enamel bands that lead inward, stores left and right under a blue metal belt */
function foot(k: Kit, t: FacadeTools, len: number, lod: Lod) { const G = 5.0, y1 = 1.5 + FH * 1, a = len / 2 - 2.9, b = len / 2 + 2.9; shops(k, t, len, [0.4, a / 3, (a * 2) / 3, a - 0.3], [18, 13, 18], 0.3, 1, G, ['STATIONERY', 'EMPTY', 'BOOKS']); shops(k, t, len, [b + 0.3, b + (len - b) / 3, b + ((len - b) * 2) / 3, len - 0.4], [13, 7, 13], 0.7, 1, G, ['EMPTY', 'LUNCH', 'EMPTY']);
  paint(STRIP, 1); k.wall(R, 0, 0.13, FOOT, G); k.wall(R, len - 0.13, len, FOOT, G); const D = lod === 2 ? 0 : -1.7, bands: [V3, number][] = [[[0.02, 0.05, 0.13], 0.55], [[0.4, 0.4, 0.39], 0.05], [[0.03, 0.12, 0.1], 0.55], [[0.42, 0.3, 0.08], 0.05]];
  if (lod === 2) { paint([0.03, 0.07, 0.1], 1); k.wall(R, a, b, FOOT, G); } else { let y = -0.3, i = 0; while (y < G) { const [c, h] = bands[i++ % 4], e = Math.min(G, y + h); paint(c, 0.95); k.wall(R, a - 0.03, a + 0.12, y, e, 0.05); k.wall(R, b - 0.12, b + 0.03, y, e, 0.05); k.poly(R, [[a, y, 0.05], [a + 0.9, y, D], [a + 0.9, e, D], [a, e, 0.05]], [0.88, 0, 0.47]); k.poly(R, [[b - 0.9, y, D], [b, y, 0.05], [b, e, 0.05], [b - 0.9, e, D]], [-0.88, 0, 0.47]); y = e; }
    paint([0.03, 0.06, 0.065], 0.8); k.wall(R, a + 0.9, b - 0.9, 2.6, G, D); k.wall(R, a + 0.9, b - 0.9, FOOT, 2.6, D - 0.01); k.poly(R, [[a, G, 0.05], [a + 0.9, G, D], [b - 0.9, G, D], [b, G, 0.05]], [0, -1, 0]); paint([0.16, 0.15, 0.13], 0.7); k.poly(R, [[a, 0.02, 0.05], [b, 0.02, 0.05], [b - 0.9, 0.02, D], [a + 0.9, 0.02, D]], [0, 1, 0]); k.wall(R, a, b, FOOT, 0.02, 0.05);
    for (let j = 0; j < 4; j++) { const u = a + 0.95 + (j * (b - a - 1.9)) / 4, v = u + (b - a - 1.9) / 4 - 0.05; paint([0.36, 0.36, 0.35], 0.9); k.wall(R, u, v, 0.02, 2.6, D + 0.01); k.rgb = t.glassRGB(true, 0.2 + j * 0.1, (v - u) / 2 - 0.08, 99, 2.1); k.uvMap = (s, q) => [s - (u + v) / 2, q - 0.3]; k.wall('glass', u + 0.08, v - 0.08, 0.3, 2.45, D + 0.03); k.rgb = null; k.uvMap = null; if (j === 1) { const c = (u + v) / 2; paint([0.62, 0.6, 0.52], 1); k.wall(R, c - 0.36, c + 0.36, 1.42, 1.76, D + 0.04); ink(k, 'WE HAVE MOVED.', c, 1.62, D + 0.045, 0.075, 0.62, { face: 'gothic', ink: [0.03, 0.03, 0.03] }, lod, R); ink(k, 'DETAILS IN CHAPTER 9.', c, 1.49, D + 0.045, 0.055, 0.62, { face: 'gothic', ink: [0.03, 0.03, 0.03] }, lod, R); } } }
  // the belt over the shops
  paint([0.02, 0.05, 0.13], 1); k.box(R, 0, len, G, y1 + 1.3, 0, 0.22, ['back', 'left', 'right'], 1, 0.8); paint([0.42, 0.42, 0.41], 1); for (const y of [G + 0.12, G + 0.3, y1 + 0.98, y1 + 1.14]) k.wall(R, 0, len, y, y + 0.07, 0.226); ink(k, CROWN, len / 2, G + 0.5, 0.235, 0.5, 7, { face: 'gothic', ink: [0.5, 0.5, 0.48] }, lod, R); }

const X0 = -1003.3, SEAT: P2[] = [[E, STEPS[0].n], [W, STEPS[0].n]], RING = [W - 0.3, STEPS[0].n - 0.4, E + 0.35, STEPS[0].n - 0.4, E + 0.35, -1499.5, X0 + 0.3, -1499.5, X0 + 0.3, -1472.2, W - 0.3, -1472.2];
const tower: BuildingSpec = { ...single('blue_tower', '330 West 42nd Street', '330 West 42nd Street', 4472, CROWN_TOP, [W, X0, STEPS[0].n, STEPS[0].s], SEAT, { terracotta_buff: [1, 1, 1], brick_soot: [0.9, 0.95, 0.95] }), keepFar: true, cut: { ring: RING, h: 160 },
  faces: [{ a: [E, STEPS[0].n], b: [W, STEPS[0].n], kind: 'street' }, { a: [W, STEPS[0].n], b: [W, STEPS[0].s], kind: 'street' }, { a: [W, STEPS[0].s], b: [E, STEPS[0].s], kind: 'street' }, { a: [E, STEPS[0].s], b: [E, STEPS[0].n], kind: 'street' }],
  build: (k, oy, lod, t) => { const on = (a: P2, b: P2, seed: number, fn: (len: number) => void) => { begin(k, lod, t, seed); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; fn(L); k.resetState(); };
    STEPS.forEach((q, i) => { const lo = i ? NF(STEPS[i - 1].h) : 1, hi = NF(q.h), under = i ? STEPS[i - 1].h - 0.5 : 0;
      if (!i || q.n !== STEPS[i - 1].n) on([E, q.n], [W, q.n], 330 + i, (len) => { ribbons(k, t, 0, len, i ? lo : 1, hi, 7, 4, lod); coping(k, len, q.h, hi); if (i) { tile(lo); k.wall(TILE, 0, len, under, 1.5 + lo * FH); } else foot(k, t, len, lod); }); else on([E, q.n], [W, q.n], 330 + i, (len) => { ribbons(k, t, 0, len, lo, hi, 7, 4, lod); coping(k, len, q.h, hi); });
      on([W, q.s], [E, q.s], 350 + i, (len) => { ribbons(k, t, 0, len, i ? lo : 1, hi, 7, 4, lod); coping(k, len, q.h, hi); if (i) { tile(lo); k.wall(TILE, 0, len, under, 1.5 + lo * FH); } else { paint([0.05, 0.075, 0.08], 0.8); k.wall(R, 0, len, FOOT, 1.5 + FH); if (lod < 2) { k.resetState(); for (let j = 0; j < 7; j++) { const c = ((j + 0.5) * len) / 7; k.grime = 0.8; k.wall('gate', c - 2, c + 2, 0.02, 3.9, 0.03); } } } });
      // the roof of each step, dark, to the wall of the next
      k.rgb = [0.07, 0.075, 0.072]; k.worldPoly(R, [[W, oy + q.h - 0.3 - i * 0.002, q.n], [W, oy + q.h - 0.3 - i * 0.002, q.s], [E, oy + q.h - 0.3 - i * 0.002, q.s], [E, oy + q.h - 0.3 - i * 0.002, q.n]], [0, 1, 0]); k.rgb = null; });
    on([W, STEPS[0].n], [W, STEPS[0].s], 370, (len) => flank(k, t, len, false, lod)); on([E, STEPS[0].s], [E, STEPS[0].n], 371, (len) => flank(k, t, len, true, lod));
    // the low annex to the east on W 41st: bare brick
    for (const [a, b, h, y] of [[[E, -1499.35], [X0, -1499.35], 40, FOOT], [[X0, -1479.4], [X0, -1499.35], 40, FOOT], [[E, -1479.4], [X0, -1479.4], 40, 20], [[X0, -1472.6], [X0, -1479.4], 20, FOOT], [[E, -1472.6], [X0, -1472.6], 20, FOOT]] as [P2, P2, number, number][]) { const N = a[1] === -1499.35 && b[1] === -1499.35; on(N ? b : a, N ? a : b, 380, (len) => { paint(null, 0.8); k.wall(B, 0, len, y, h); if (lod < 2) runs(k, [[0.2, len - 0.2]], h, 6, 0.5, lod); }); } k.rgb = [0.07, 0.07, 0.068]; k.worldPoly(R, [[E, oy + 39.7, -1499.35], [E, oy + 39.7, -1479.4], [X0, oy + 39.7, -1479.4], [X0, oy + 39.7, -1499.35]], [0, 1, 0]); k.worldPoly(R, [[E, oy + 19.7, -1479.4], [E, oy + 19.7, -1472.6], [X0, oy + 19.7, -1472.6], [X0, oy + 19.7, -1479.4]], [0, 1, 0]); k.rgb = null;
    pylons(k, oy, t, lod);
    // between the ribs: the wall that carries the name, to the street and to W 41st
    for (const [a, b] of [[[E - 5.6, STEPS[5].n], [W + 5.6, STEPS[5].n]], [[W + 5.6, STEPS[5].s], [E - 5.6, STEPS[5].s]]] as [P2, P2][]) on(a, b, 390, (len) => { tile(32); k.wall(TILE, 0, len, TOP - 0.3, TOP + 6.6); paint([0.05, 0.08, 0.08], 0.9); k.box(R, 0, len, TOP + 6.5, TOP + 6.7, -0.4, 0.06, ['bottom', 'back']); ink(k, CROWN, len / 2, TOP + 1.5, 0.12, 3.35, len - 1.2, { face: 'gothic', ink: IVORY }, lod, R); }); k.rgb = [0.07, 0.075, 0.072]; k.worldPoly(R, [[W + 5, oy + TOP + 6.4, STEPS[5].n], [W + 5, oy + TOP + 6.4, STEPS[5].s], [E - 5, oy + TOP + 6.4, STEPS[5].s], [E - 5, oy + TOP + 6.4, STEPS[5].n]], [0, 1, 0]); k.rgb = null; k.resetState(); },
  proxy: (k, oy, t) => { STEPS.forEach((q) => { const P: P2[] = [[E, q.n], [W, q.n], [W, q.s], [E, q.s]]; P.forEach((p, j) => { const { fr, L } = t.frameFor(p, P[(j + 1) % 4], oy); k.f = fr; k.wall('shadow', 0, L, -1.2, q.h, -0.1); }); k.worldPoly('shadow', [[W, oy + q.h - 0.6, q.n], [W, oy + q.h - 0.6, q.s], [E, oy + q.h - 0.6, q.s], [E, oy + q.h - 0.6, q.n]], [0, 1, 0]); }); } };
export const BLUE_TOWER: Record<string, BuildingSpec> = { blue_tower: tower };
export const BLUE_TOWER_GROUPS: Record<string, string[]> = { blue_tower: ['blue_tower'] };
