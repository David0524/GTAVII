/**
 * Fifth Avenue from W 39th St to the Knox Building, west side, all gone about 1980: the big five-and-ten on the corner (S. H. Kress, mid-1930s, closed 1977),
 * a white house (its sign in the photograph reads 446) and a narrow dark iron front beside the Knox. After one photograph in the city's landmark report on
 * the Knox Building (LP-1091, 1980, p. 7), sizes measured on it against the Knox (45.1 m), about 10 percent either way. ASSUMED: all depths, the front on
 * W 39th St (drawn like the one on Fifth), the dark house's shop (under a white sheet when photographed), the trades of 1974 in the two small houses,
 * colors (the photograph is black and white), backs and roofs.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { LIMELIGHT } from './lettersLimelight';
import { farOnly } from '../farKit';
import { P, awning, begin, face, hung, onGlass, paint, pane, pool, run, shop, sign } from './fifth277';
import { lend, reveal, wide } from './fifth292';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -37.8, XW = -94, XH = -68, S = -1316.8, M = -1342.8, D0 = -1352.5, N = -1361.3, R = 1.1, TOP = 37, HW = 29, HD = 22;
const LIME: MatKey = 'limestone_smooth', STONE: V3 = [0.86, 0.82, 0.74], WHITE: V3 = [1.42, 1.4, 1.36], IRON: V3 = [0.055, 0.053, 0.045], DARK: V3 = [0.05, 0.045, 0.04], ALU: V3 = [0.34, 0.35, 0.34], BACK: V3 = [0.75, 0.78, 0.8];
const h1 = (v: number) => { const q = Math.sin(v * 127.1) * 43758.5453; return q - Math.floor(q); }, mul = (c: V3, g: number): V3 => [c[0] * g, c[1] * g, c[2] * g];
let K: Kit, T: FacadeTools, L: Lod;
const hole = (c: number, w: number, y0: number, y1: number): Hole => ({ s0: c - w / 2, s1: c + w / 2, y0, y1, arch: false });
/** a wall with plain openings, each with its sides and a pane */
function pierced(len: number, y0: number, y1: number, hs: Hole[], col: V3, d: number, bar: V3, g = 0.95, lit = 0.2) {
  paint(col, g); if (L === 2) K.wall(LIME, 0, len, y0, y1); else T.wallWithHoles(K, LIME, 0, len, y0, y1, hs);
  for (const h of hs) { if (L === 2) { pane(h.s0, h.s1, h.y0, h.y1, 0.012, lit, true); continue; } hung(h.s0, h.s1, h.y0, h.y1, d, 0.5); paint(col, 0.6); reveal(LIME, h.s0, h.s1, h.y0, h.y1, d - 0.02); paint(bar, 1); const m = (h.y0 + h.y1) / 2; for (const [p, q, u, v] of [[h.s0, h.s0 + 0.06, h.y0, h.y1], [h.s1 - 0.06, h.s1, h.y0, h.y1], [h.s0, h.s1, m - 0.03, m + 0.03], [h.s0, h.s1, h.y1 - 0.07, h.y1], [h.s0, h.s1, h.y0, h.y0 + 0.07]]) K.box('sash', p, q, u, v, d, d + 0.05, ['back']); }
}

// ---------------------------------------------------------------- the five-and-ten
/** a rounded edge of the store, from the street seen left to right: a quarter turn round (cx, cz), its middle facing (nx, nz) */
function turn(cx: number, cz: number, nx: number, nz: number, y0: number, y1: number, d: number, c: V3) {
  const f0 = K.f, n = L === 2 ? 2 : L ? 5 : 9, r = R + d; K.f = { ...f0, ox: cx, oz: cz, nx, nz, tx: nz, tz: -nx }; const at = (i: number): P2 => { const t = (i / n - 0.5) * (Math.PI / 2); return [Math.sin(t), Math.cos(t)]; };
  for (let i = 0; i < n; i++) { const [p, q] = at(i), [u, v] = at(i + 1); K.lit(LIME, [[p * r, y0, q * r], [u * r, y0, v * r], [u * r, y1, v * r], [p * r, y1, q * r]], [[p, 0, q], [u, 0, v], [u, 0, v], [p, 0, q]], [c, c, c, c]); if (d) for (const [y, s] of [[y0, -1], [y1, 1]]) { const A: V3[] = [[p * r, y, q * r], [u * r, y, v * r], [u * R, y, v * R], [p * R, y, q * R]]; K.lit(LIME, s > 0 ? A : A.reverse(), A.map((): V3 => [0, s, 0]), A.map(() => mul(c, s > 0 ? 1.1 : 0.45))); } } K.f = f0;
}
const TURNS: [number, number, number, number][] = [[X - R, S - R, Math.SQRT1_2, Math.SQRT1_2], [X - R, M + R, Math.SQRT1_2, -Math.SQRT1_2]], BASE = 8.3, HEADS = [33.6, 29.8, 26, 22.2, 18.4, 14.6, 10.95];
/** one street front: `mid` the middles of its groups of two strips */
function store(a: P2, b: P2, mid: number[], half: number, five: boolean) {
  const len = face(a, b), w = 1.12, xs = mid.flatMap((m) => [m - half, m + half]), D = L === 2 ? 0.012 : -0.45, B = L === 2 ? 0.01 : -0.26;
  paint(STONE, 0.95); if (L === 2) { K.wall(LIME, 0, len, BASE, TOP); for (const x of xs) { paint([0.12, 0.115, 0.105], 1); K.wall('paint', x - w / 2, x + w / 2, 9, 34.2, B); for (const y of HEADS) pane(x - w / 2, x + w / 2, y - 2.05, y, 0.02); } }
  else noRelief(K, () => { const hs = xs.map((x) => hole(x, w, 9, 34.3)); T.wallWithHoles(K, LIME, 0, len, BASE, TOP, hs); for (const h of hs) { paint(STONE, 0.55); reveal(LIME, h.s0, h.s1, h.y0, h.y1, D - 0.02); HEADS.forEach((y, i) => { const lo = i + 1 < HEADS.length ? HEADS[i + 1] : 9; hung(h.s0, h.s1, y - 2.05, y, D, 0.5); paint([0.09, 0.085, 0.075], 1); K.box('sash', h.s0, h.s1, y - 1.05, y - 0.99, D, D + 0.05, ['back', 'left', 'right']); K.box('sash', h.s0, h.s1, y - 2.05, y - 1.97, D, D + 0.05, ['back', 'left', 'right']);
      paint(STONE, 0.62); K.box(LIME, h.s0, h.s1, i + 1 < HEADS.length ? lo : lo - 0.02, y - 2.05, D - 0.02, B, ['back', 'left', 'right'], 1.1, 0.8); }); paint(STONE, 0.7); K.box(LIME, h.s0, h.s1, HEADS[0], 34.3, D - 0.02, B, ['back', 'left', 'right', 'top']); } });
  if (L < 2) { // the piers are fluted: narrow raised ribs, three beside each group and more at the ends
    paint(STONE, 1.02); const rib = (x: number) => K.box(LIME, x - 0.17, x + 0.17, 8.75, 35.5, 0, 0.1, ['back'], 1, 1); for (const m of mid) { rib(m); for (const s of [-1, 1]) for (const o of [0.95, 1.55]) rib(m + s * (half + o)); } for (const x of [0.55, len - 0.55]) rib(x);
    K.box(LIME, 0, len, 35.8, 35.98, 0, 0.09, ['back', 'left', 'right'], 1.1, 0.7); paint(STONE, 0.45); K.wall(LIME, 0, len, 35.7, 35.8, 0.01);
    for (let i = 0; i < Math.round(len / 3); i++) run(0.6 + h1(i * 3.1 + len) * (len - 1.2), 0.25 + h1(i * 7.7) * 0.6, i % 2 ? 35.6 : BASE - 0.15, 1 + h1(i) * 2.4, i % 2 ? 0.012 : 0.14, 0.32); }
  // the stepped top over the middle, three rounded blocks on it
  const c = len / 2; paint(STONE, 1); const back = ['bottom'] as ('bottom')[]; K.box(LIME, c - 5.4, c + 5.4, TOP - 0.02, TOP + 0.55, -0.5, 0, back, 1.1, 1); K.box(LIME, c - 3.1, c + 3.1, TOP + 0.53, TOP + 1.05, -0.5, 0, back, 1.1, 1); if (L < 2) for (const [x, y] of [[c - 4.5, TOP + 0.5], [c, TOP + 1.0], [c + 4.5, TOP + 0.5]]) { K.box(LIME, x - 0.42, x + 0.42, y, y + 0.6, -0.45, 0.08, back, 1.1, 1); K.box(LIME, x - 0.28, x + 0.28, y + 0.58, y + 0.85, -0.4, 0.03, back, 1.2, 1); }
  // the street part: smooth, a little forward, small windows in a row over the letters
  const O = 0.12, k0 = K.f; K.f = { ...k0, ox: k0.ox + k0.nx * O, oz: k0.oz + k0.nz * O };
  const small = five ? [3.7, 9.8, 13, 16.2, 22.3] : Array.from({ length: Math.floor(len / 6) }, (_, i) => 4 + i * 6), H0 = 3.0, open: [number, number, number | null][] = five ? [[0.6, 5.7, null], [7.1, 13, 11.9], [13, 18.9, 14.1], [20.3, 25.2 - R, null]] : [[len - 28.8, len - 23, null], [len - 21.4, len - 15.6, null], [len - 14.2, len - 8.4, len - 11.3], [len - 7, len - 1.2, null]];
  pierced(len, H0, BASE, small.map((x) => hole(x, 1.7, 4.95, 6.4)), STONE, -0.24, [0.09, 0.085, 0.075]); paint(STONE, 0.75); let p = 0; for (const [u, v] of open) { if (u > p) K.wall(LIME, p, u, -0.8, H0); p = v; } K.wall(LIME, p, len, -0.8, H0); if (L < 2) { paint(STONE, 0.4); for (const [u, v] of open) K.poly(LIME, [[u, H0, 0], [u, H0, -0.12], [v, H0, -0.12], [v, H0, 0]], [0, -1, 0]); }
  for (const [u, v, door] of open) { shop(u, v, H0, door, 14, [0.07, 0.065, 0.06], [0.3, 0.29, 0.26]); pool(u, v); }
  if (!five) { paint(STONE, 0.6); K.poly(LIME, [[0, -0.8, -O - 0.02], [0, -0.8, 0], [0, BASE, 0], [0, BASE, -O - 0.02]], [-1, 0, 0]); } K.f = k0; if (L < 2) { paint(STONE, 1.1); K.box(LIME, 0, len, BASE - 0.02, BASE + 0.06, 0, O, ['back', 'bottom']); paint([0.1, 0.095, 0.085], 1); K.box('roofkit', open[five ? 1 : 2][0], open[2][1], H0 - 0.02, H0 + 0.24, O, O + 0.28, ['back'], 1.4, 0.5); // a metal hood over the doors
    if (five) { for (const [x, s] of [[6.75, -1], [19.25, 1]]) { paint(STONE, 0.55); const A: V3[] = [[x + s * 0.5, 5.05, O + 0.02], [x + s * 0.5, 6.3, O + 0.02], [x - s * 0.55, 5.68, O + 0.02]]; K.poly(LIME, s > 0 ? A : [A[0], A[2], A[1]], [0, 0, 1]); } /* (the dark three-cornered panels beside the middle windows) */
      paint([0.055, 0.05, 0.045], 1); sign('EGRESS', c, 3.5, O + 0.05, 1.0, [0.42, 0.29, 0.12], JOSEFIN, 0.07, 0.75, 'bronze', [0.3, 0.28, 0.25]); onGlass('SAME AS ACROSS. A PENNY LESS', 3.15, 2.6, 4.2, O - 0.085, 0.17); } else sign('EGRESS', len - 11.3, 3.6, O + 0.05, 0.7, [0.42, 0.29, 0.12], JOSEFIN, 0.05, 0.5, 'bronze', [0.3, 0.28, 0.25]);
    for (let i = 0; i < 5; i++) { const x = c + (i - 2) * 5.6; if (Math.abs(x - c) < 6) continue; paint([0.12, 0.11, 0.1], 1); K.box('roofkit', x - 0.09, x + 0.09, 4.1, 4.32, O, O + 0.2, ['back']); } }
}
function five(k: Kit) {
  void k; store([X, S - R], [X, M + R], [6.93, 13, 19.07].map((v) => v - R), 1.12, true); store([XW, S], [X - R, S], [7, 16, 25, 34, 43].map((v) => v + 2.6), 1.12, false);
  for (const [cx, cz, nx, nz] of TURNS) { turn(cx, cz, nx, nz, BASE, TOP, 0, mul(STONE, 0.95)); turn(cx, cz, nx, nz, -0.8, BASE + 0.06, 0.12, mul(STONE, 0.85)); if (L < 2) turn(cx, cz, nx, nz, 35.8, 35.98, 0.09, STONE); }
  // the north side over its neighbors: a return of stone, then pale brick with a lighter strip; the light shaft's block behind
  const len = face([X - R, M], [XW, M]); paint(STONE, 0.85); K.wall(LIME, 0, 3.2, -0.8, TOP); paint([2.1, 2.9, 3.6], 0.8); K.wall('brick', 3.2, len, -0.8, TOP); if (L < 2) { paint([0.42, 0.4, 0.36], 1); K.box('roofkit', 0, len, TOP - 0.02, TOP + 0.1, -0.3, 0.05, []); for (let i = 0; i < 8; i++) run(4 + h1(i * 9.1) * (len - 6), 0.4 + h1(i) * 0.9, TOP - 0.05, 2 + h1(i * 5) * 5, 0.01, 0.3); }
  const x0 = -92, x1 = -60, z0 = M + 0.3, z1 = -1322, y1 = 46; for (const [a, b] of [[[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]]] as [P2, P2][]) { const l = face(a, b); paint([2.3, 3.2, 4.0], 0.85); K.wall('brick', 0, l, TOP - 0.5, y1); if (L < 2) { paint([0.42, 0.4, 0.36], 1); K.box('roofkit', 0, l, y1 - 0.02, y1 + 0.12, -0.3, 0.05, []); } }
  K.resetState(0.8); const oy = K.f.oy; K.worldPoly('roof', [[x0, oy + y1, z0], [x0, oy + y1, z1], [x1, oy + y1, z1], [x1, oy + y1, z0]], [0, 1, 0]);
}

// ---------------------------------------------------------------- 446, white
function no446(k: Kit) {
  void k; { const l = face([X - R - 0.1, M], [X, M]); paint(WHITE, 0.6); K.wall(LIME, 0, l, -0.8, HW); } /* (its side, seen past the store's rounded edge) */ const len = face([X, M], [X, D0]), at = [1.4, 3.9, 5.8, 8.3], rows: [number, number][] = [[6.6, 2.45], [10.9, 2.6], [15.1, 2.5], [19.0, 2.4], [23.2, 2.45]], cut = [5.6, 9.9, 14.2, 18.2, 22.4, 26.5], BAR: V3 = [0.12, 0.11, 0.1];
  rows.forEach(([y, h], i) => { const hs = at.map((x) => hole(x, 1.2, y, y + h)); pierced(len, cut[i], cut[i + 1], hs, WHITE, -0.3, BAR); if (L < 2) { paint(WHITE, 1); K.box(LIME, 0.5, len - 0.5, y - 0.22, y - 0.02, 0, 0.13, ['back'], 1.05, 0.7); } });
  if (L < 2) { // ledges, the bracketed cornice, a balustrade
    paint(WHITE, 0.8); K.wall(LIME, 0, len, 26.4, 27.85, -0.01);
    paint(DARK, 2.2); K.box('roofkit', -0.02, len + 0.02, 9.35, 9.62, 0, 0.42, ['back'], 1.2, 0.5); paint(WHITE, 0.95); K.box(LIME, 0, len, 9.6, 9.95, 0, 0.6, ['back'], 1.1, 0.6); K.box(LIME, 0, len, 22.35, 22.6, 0, 0.26, ['back'], 1.1, 0.6); K.box(LIME, 0, len, 22.6, 22.78, 0, 0.36, ['back'], 1.1, 0.7);
    paint(IRON, 1.3); K.box('roofkit', 0, len, 26.45, 26.9, 0, 0.22, ['back'], 1.1, 0.7); const n = L ? 11 : 17; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * len; K.box('roofkit', x - 0.11, x + 0.11, 26.75, 27.15, 0.2, 0.62, ['back', 'top']); } K.box('roofkit', -0.03, len + 0.03, 27.12, 27.55, 0, 0.8, ['back'], 1.3, 0.45);
    paint(WHITE, 0.95); K.box(LIME, 0, len, 27.5, 27.8, -0.3, 0.02, []); K.box(LIME, 0, len, HW - 0.25, HW, -0.32, 0.06, []); for (const x of [0.25, len / 3, (2 * len) / 3, len - 0.25]) K.box(LIME, x - 0.25, x + 0.25, 27.8, HW - 0.24, -0.3, 0.04, []); noRelief(K, () => { const q = L ? 24 : 39; for (let i = 0; i < q; i++) { const x = ((i + 0.5) / q) * len; K.box(LIME, x - 0.075, x + 0.075, 27.78, HW - 0.24, -0.2, -0.05, ['top', 'bottom']); } });
    for (let i = 0; i < 9; i++) run(0.4 + h1(i * 5.3) * (len - 0.8), 0.25 + h1(i * 2.9) * 0.5, [22.3, 9.3, 14.9, 18.8][i % 4], 0.6 + h1(i * 1.7) * 1.5, 0.008, 0.36); }
  else { paint(WHITE, 0.9); K.wall(LIME, 0, len, 26.5, HW); paint(IRON, 1.3); K.wall('paint', 0, len, 26.5, 27.5, 0.05); }
  paint([0.5, 0.47, 0.4], 1); K.wall(P(), 0, len, 3.2, 5.62); if (L < 2) { K.box(P(), 0.15, len - 0.15, 3.35, 5.4, 0, 0.16, ['back'], 1.1, 0.8); sign('WOOFER & SON', len / 2, 4.2, 0.165, 0.72, [0.14, 0.05, 0.04], LIMELIGHT, 0.04, 0.12, 'roofkit', [0.3, 0.27, 0.22], len - 1.4); sign('RADIOS · RECORDS · STEREO', len / 2, 3.62, 0.165, 0.26, [0.1, 0.09, 0.08], JOSEFIN, 0.02, 0.2, 'roofkit', [0.36, 0.33, 0.28], len - 2); onGlass('HEAR IT HERE. NEIGHBORS LATER', 2.6, 2.7, 3.6); }
  for (const [p, q] of [[0, 0.3], [len - 0.3, len]]) { paint(DARK, 1.4); K.wall(P(), p, q, -0.8, 3.25); } shop(0.3, len - 0.3, 3.2, len * 0.55, 14, DARK, ALU); pool(0.3, len - 0.3);
}

// ---------------------------------------------------------------- 448, dark iron
function no448(k: Kit) {
  void k; const len = face([X, D0], [X, N]), p0 = 0.95, D = L === 2 ? 0.012 : -0.28, F = P(), bar = mul(IRON, 1.1), at = [1, 2, 3, 4, 5].map((i) => i / 6);
  const rows: [number, number][] = [[8.0, 11.1], [12.4, 15.4], [16.7, 19.2]]; paint(IRON, 0.9); K.wall(F, 0, p0, 7.2, HD); K.wall(F, len - p0, len, 7.2, HD); for (const [u, v] of [[7.2, 8.0], [11.1, 12.4], [15.4, 16.7], [19.2, HD]]) K.wall(F, p0, len - p0, u, v, L === 2 ? 0 : -0.1);
  for (const [u, v] of rows) { const m = v - (v - u) * 0.32; wide(p0, len - p0, u, m, at, bar, D, 0.2); wide(p0, len - p0, m, v, at, bar, D, 0.1); }
  if (L < 2) {
    for (const [u, v] of rows) { paint(IRON, 0.5); for (const [x, s] of [[p0, 1], [len - p0, -1]]) { const A: V3[] = [[x, u, 0], [x, u, D], [x, v, D], [x, v, 0]]; K.poly(F, s > 0 ? A : [...A].reverse(), [s, 0, 0]); } K.poly(F, [[p0, v, -0.1], [p0, v, D], [len - p0, v, D], [len - p0, v, -0.1]], [0, -1, 0]); K.poly(F, [[p0, u, D], [p0, u, -0.1], [len - p0, u, -0.1], [len - p0, u, D]], [0, 1, 0]); }
    // spandrels: ledges above and below, a long carved panel between two short ones
    for (const [u, v] of [[11.1, 12.4], [15.4, 16.7]]) { paint(IRON, 1.5); K.box(F, p0, len - p0, u + 0.02, u + 0.16, -0.1, 0.08, ['back'], 1.4, 0.5); K.box(F, p0, len - p0, v - 0.18, v, -0.1, 0.14, ['back'], 1.6, 0.5); const c = len / 2, y0 = u + 0.32, y1 = v - 0.34; for (const [a, b, g] of [[p0 + 0.2, c - 1.75, 3.2], [c - 1.5, c + 1.5, 1.7], [c + 1.75, len - p0 - 0.2, 3.2]]) { paint(IRON, g); K.box(F, a, b, y0, y1, -0.1, -0.03, ['back'], 1.3, 0.6); } noRelief(K, () => { for (let i = 0; i < 9; i++) { const x = c - 1.28 + i * 0.32, r = 0.13, m = (y0 + y1) / 2; paint(IRON, i % 2 ? 2.4 : 1.9); K.box(F, x - r, x + r, m - r * (i % 2 ? 1.6 : 1), m + r * (i % 2 ? 1.6 : 1), -0.03, 0.03, ['back'], 1.5, 0.5); } }); }
    for (const x of [p0 / 2, len - p0 / 2]) { paint(IRON, 1.3); K.box(F, x - 0.34, x + 0.34, 7.75, 18.3, 0, 0.16, ['back'], 1.1, 0.9); K.box(F, x - 0.46, x + 0.46, 7.2, 7.75, 0, 0.24, ['back'], 1.4, 0.8); for (const [y, h, o] of [[18.3, 0.35, 0.22], [18.65, 0.5, 0.3], [19.15, 0.22, 0.4]]) { paint(IRON, 1.8); K.box(F, x - 0.3 - o * 0.4, x + 0.3 + o * 0.4, y, y + h, 0, o, ['back'], 1.4, 0.6); } }
    paint(IRON, 1.4); K.box(F, 0, len, 19.4, 19.75, 0, 0.3, ['back'], 1.4, 0.5); paint(IRON, 1); K.box(F, 0, len, 20.4, 20.75, 0, 0.35, ['back'], 1.4, 0.6); const n = L ? 9 : 13; for (let i = 0; i < n; i++) { const x = 0.25 + (i / (n - 1)) * (len - 0.5); paint(IRON, 1.6); K.box(F, x - 0.11, x + 0.11, 20.1, 21.1, 0, 0.62, ['back', 'top'], 1.2, 0.5); } paint(IRON, 1.3); K.box(F, -0.03, len + 0.03, 21.05, 21.5, 0, 0.95, ['back'], 1.6, 0.4); K.box(F, 0, len, 21.5, HD, -0.02, 0.75, ['back'], 1.5, 0.9); }
  // the shop, two floors: ASSUMED
  paint(DARK, 1.5); K.wall(F, 0, len, 6.6, 7.2); K.wall(F, 0, len, 3.2, 4.5); for (const [p, q] of [[0, 0.4], [len - 0.4, len]]) { K.wall(F, p, q, -0.8, 3.2); K.wall(F, p, q, 4.5, 6.6); } wide(0.4, len - 0.4, 4.5, 6.6, [0.25, 0.5, 0.75], [0.16, 0.15, 0.13], 0.005, 0.4); if (L < 2) { paint(IRON, 1.6); K.box(F, 0, len, 7.05, 7.25, 0, 0.3, ['back', 'top'], 1.5, 0.5); sign('TANNED INDOORS', len / 2, 3.62, 0.014, 0.52, [0.55, 0.45, 0.24], FEDERO, 0.03, 0.12, 'roofkit', [0.015, 0.014, 0.012], len - 1.4); onGlass('BELTS · WALLETS · CASES', len * 0.72, 2.7, 2.6); awning(0.4, len - 0.4, 3.3, 1.2, [0.09, 0.12, 0.09], [0.09, 0.12, 0.09]); }
  shop(0.4, len - 0.4, 3.2, len * 0.4, 14, DARK, ALU); pool(0.4, len - 0.4);
}

interface House { id: string; name: string; address: string; gameId: number; z: P2; xw: number; h: number; ring: number[]; street: [P2, P2][]; plain: [P2, P2][]; far: V3; rows: number; bays: number; low: number; draw: (k: Kit) => void }
const HOUSES: House[] = [
  { id: 'fifth444', name: 'Five-and-ten, Fifth Avenue and W 39th St', address: '444 Fifth Avenue', gameId: 900111, z: [S, M], xw: XW, h: TOP, ring: [X, S - R, X - R, S, XW, S, XW, M, X - R, M, X, M + R], street: [[[X, S - R], [X, M + R]], [[XW, S], [X - R, S]]], plain: [[[XW, M], [XW, S]]], far: [0.36, 0.32, 0.25], rows: 7, bays: 6, low: 8.3, draw: five },
  { id: 'fifth446', name: '446 Fifth Avenue', address: '446 Fifth Avenue', gameId: 900109, z: [M, D0], xw: XH, h: HW, ring: [X, M, XH, M, XH, D0, X, D0], street: [[[X, M], [X, D0]]], plain: [[[X, D0], [XH, D0]], [[XH, D0], [XH, M]]], far: [0.62, 0.6, 0.55], rows: 5, bays: 4, low: 5.6, draw: no446 },
  { id: 'fifth448', name: '448 Fifth Avenue', address: '448 Fifth Avenue', gameId: 900110, z: [D0, N], xw: XH, h: HD, ring: [X, D0, XH, D0, XH, N, X, N], street: [[[X, D0], [X, N]]], plain: [[[X, N], [XH, N]], [[XH, N], [XH, D0]]], far: [0.06, 0.055, 0.05], rows: 3, bays: 5, low: 7.2, draw: no448 }];
export const FIFTH444: BuildingSpec[] = HOUSES.map((q): BuildingSpec => ({
  id: q.id, name: q.name, address: q.address, gameId: q.gameId, bbox: [q.xw, X, q.z[1], q.z[0]], collapse: 'faces', floors: [{ kind: 'single', h: q.id === 'fifth446' ? 27.7 /* (a balustrade above) */ : q.h }], cornice: { h: 0, proj: 0 }, roofH: q.h, reveal: 0.2, ownSigns: true, cut: { ring: q.id === 'fifth444' ? [X + 0.03, S + 0.03, XW - 0.03, S + 0.03, XW - 0.03, M, X + 0.03, M] /* (the city's house has square corners) */ : q.ring, h: q.h }, seat: [[X, q.z[0]], [X, q.z[1]], [q.xw, q.z[1]], [q.xw, q.z[0]]], faces: q.street.map(([a, b]) => ({ a, b, kind: 'street' as const })), ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    L = part ? 2 : lod; K = k; T = t; begin(k, t, L, oy, q.gameId % 997); lend(k, t, L);
    if (part) { const W = farOnly(k, q.far); for (const [a, b] of q.street) { const l = face(a, b), n = Math.max(1, Math.round((l / (q.z[0] - q.z[1])) * q.bays)); k.col = mul(q.far, 0.5); W.windows(0, l, 0, q.low, 1, n, true); k.col = q.far; W.windows(0, l, q.low, q.h, q.rows, n, false); } if (q.id === 'fifth444') { K.col = q.far; for (const [cx, cz, nx, nz] of TURNS) { const f0 = k.f, r = R; k.f = { ...f0, ox: cx, oz: cz, nx, nz, tx: nz, tz: -nx }; const e = r * Math.SQRT1_2; k.wall('paint', -e, e, 0, q.h, e); k.f = f0; } const l = face([X - R, M], [XW, M]); k.wall('paint', 0, l, 0, q.h); } k.col = [0.3, 0.24, 0.18]; for (const [a, b] of q.plain) { const l = face(a, b); k.wall('paint', 0, l, 0, q.h); } k.col = null; return; }
    q.draw(k); for (const [a, b] of q.plain) { const l = face(a, b); paint(BACK, 0.85); k.wall('brick', 0, l, -0.8, q.h); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); k.box('roofkit', 0, l, q.h - 0.02, q.h + 0.12, -0.3, 0.04, []); } }
    k.resetState(0.8); const y = oy + q.h - (q.id === 'fifth448' ? 0 : 0.02), P3: V3[] = []; for (let i = 0; i < q.ring.length; i += 2) P3.push([q.ring[i], y, q.ring[i + 1]]); k.worldPoly('roof', P3.reverse(), [0, 1, 0]); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); q.street.forEach(([a, b], i) => { const { fr, L: l } = t.frameFor(a, b, oy); k.f = fr; k.box('shadow', 0, l, -0.8, q.h, i ? -20 : q.xw - X + 0.5, -0.5, ['bottom']); if (q.h < 30) k.box('shadow', 0, l, q.h - (q.h > 25 ? 1.8 : 0.9), q.h - (q.h > 25 ? 1.45 : 0.5), -0.6, 0.8, []); else if (!i) k.box('shadow', 22, 54, 30, 46, -20, -0.9, []); }); },
}));
