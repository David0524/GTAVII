/**
 * 290 to 296 Fifth Avenue, west side between W 30th and W 31st. No. 290 (1900, 23.2 m; lot 43) after its own photograph of the 1980s, its floor lines
 * measured against No. 292 in the same picture. 292, 294 and 296 are gone since 2015; the game had one invented tenement over them.
 * After the city's color tax photographs of the 1980s (block 832, lots 44, 45, 46) and its record of their heights: 23.5, 18.9 and 18.6 m. Sills were
 * measured off the photographs, with the perspective fitted to those heights. Not in the pictures, so guessed: backs, roofs, the shops of 1974 (plain
 * trades are used), and the ground floors of 292 and 296 behind parked trucks.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { LIMELIGHT } from './lettersLimelight';
import { P, awning, begin, board, face, hung, lights, onGlass, paint, pane, pool, shop, sign } from './fifth277';
import { bags, brass, spaniels, towels } from './stock';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -35.18, Z0 = -627, Z1 = -634.7, Z2 = -642.4, Z3 = -648.15, B1 = -62.5, B2 = -65.7, SHELL = 23;
const LIME: MatKey = 'limestone_smooth', PAINTED: MatKey = 'brick_paint', STONE: V3 = [1.02, 0.98, 0.9], DARK: V3 = [0.05, 0.05, 0.047], IRON: V3 = [0.045, 0.052, 0.045], SOOT: V3 = [0.12, 0.105, 0.095], WHITE: V3 = [0.52, 0.5, 0.44], ALU: V3 = [0.34, 0.35, 0.34], PINK: V3 = [4.0, 2.95, 3.35], CHALK: V3 = [4.2, 3.85, 4.5], BACK: V3 = [0.75, 0.78, 0.8];
const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
let K: Kit, T: FacadeTools, L: Lod;
/** the row's parts for a house of another file: hand over the kit first */
export const lend = (k: Kit, t: FacadeTools, l: Lod) => { K = k; T = t; L = l; };

/** an opening's four sides back to d, in the wall's own material */
export function reveal(m: MatKey, a: number, b: number, y0: number, y1: number, d: number) {
  K.poly(m, [[a, y0, 0], [a, y0, d], [a, y1, d], [a, y1, 0]], [1, 0, 0]); K.poly(m, [[b, y0, d], [b, y0, 0], [b, y1, 0], [b, y1, d]], [-1, 0, 0]);
  K.poly(m, [[a, y1, 0], [a, y1, d], [b, y1, d], [b, y1, 0]], [0, -1, 0], 0.5); K.poly(m, [[a, y0, d], [a, y0, 0], [b, y0, 0], [b, y0, d]], [0, 1, 0]);
}
/** one wide window: lights cut at the shares `at`, dark or white bars, a sill */
export function wide(a: number, b: number, y0: number, y1: number, at: number[], bar: V3, d: number, lit = 0.3) {
  const xs = [a, ...at.map((q) => a + (b - a) * q), b]; const h = (i: number) => { const q = Math.sin(a * 12.9 + y0 * 78.2 + i * 37.7) * 43758.5; return q - Math.floor(q); }; if (L === 2) { for (let i = 0; i + 1 < xs.length; i++) pane(xs[i], xs[i + 1], y0, y1, 0.012, lit); return; } lights(xs, y0, y1, d, xs.slice(1).map((_x, i) => (h(i) < 0.3 ? 0 : h(i) < 0.62 ? 0.35 + h(i + 9) * 0.3 : h(i + 9) * 0.75) /* (a good third of them half down) */), h(20) < lit, h(21) < 0.5 ? 'office' : 'loft', 2.8);
  paint(bar, 1); for (const [i, x] of xs.entries()) { const w = i && i < xs.length - 1 ? 0.055 : 0.04; K.box('roofkit', Math.max(a, x - w), Math.min(b, x + w), y0, y1, d, d + 0.1, ['back', 'top', 'bottom']); } for (const y of [y0, y1 - 0.09]) K.box('roofkit', a, b, y, y + 0.09, d, d + 0.09, ['back', 'left', 'right']);
}
/** rows of sash windows in a painted brick wall; each row: sill, height */
export function sashes(len: number, y0: number, top: number, rows: [number, number][], at: number[], w: number, wall: V3, hood: (row: number) => boolean) {
  rows.forEach(([y, h], i) => { const lo = i ? (rows[i - 1][0] + rows[i - 1][1] + y) / 2 : y0, hi = i + 1 < rows.length ? (y + h + rows[i + 1][0]) / 2 : top, hs: Hole[] = at.map((q) => ({ s0: q * len - w / 2, s1: q * len + w / 2, y0: y, y1: y + h, arch: false })); paint(wall, 0.95); if (L === 2) K.wall(PAINTED, 0, len, lo, hi); else T.wallWithHoles(K, PAINTED, 0, len, lo, hi, hs);
    for (const q of hs) {
      const d = L === 2 ? 0.015 : -0.2, m = q.y0 + h * 0.5; hung(q.s0, q.s1, q.y0, q.y1, d, 0.5); if (L === 2) continue; paint(wall, 0.6); reveal(PAINTED, q.s0, q.s1, q.y0, q.y1, d - 0.02);
      paint([0.36, 0.34, 0.3], 1); for (const [a, b, u, v] of [[q.s0, q.s0 + 0.06, q.y0, q.y1], [q.s1 - 0.06, q.s1, q.y0, q.y1], [q.s0, q.s1, q.y1 - 0.07, q.y1], [q.s0, q.s1, m - 0.03, m + 0.03], [q.s0, q.s1, q.y0, q.y0 + 0.07]]) K.box('sash', a, b, u, v, d, d + 0.05, ['back']);
      paint(SOOT, 1); K.box('roofkit', q.s0 - 0.14, q.s1 + 0.14, q.y0 - 0.15, q.y0, d, 0.13, ['back']); for (const x of [q.s0 - 0.06, q.s1 - 0.08]) K.box('roofkit', x, x + 0.14, q.y0 - 0.3, q.y0 - 0.15, 0, 0.09, ['back', 'top']); // a sooty stone sill on two blocks
      if (hood(i)) { K.box('roofkit', q.s0 - 0.12, q.s1 + 0.12, q.y1, q.y1 + 0.2, 0, 0.07, ['back']); for (const [a, b] of [[q.s0 - 0.12, q.s0], [q.s1, q.s1 + 0.12]]) K.box('roofkit', a, b, q.y1 - 0.42, q.y1, 0, 0.1, ['back']); K.box('roofkit', q.s0 - 0.24, q.s1 + 0.24, q.y1 + 0.2, q.y1 + 0.32, 0, 0.24, ['back'], 1.2, 0.6); }
      else { paint(mul(SOOT, 1.6), 1); K.box('roofkit', q.s0 - 0.04, q.s1 + 0.04, q.y1, q.y1 + 0.13, 0, 0.035, ['back']); }
    } });
}
/** the old houses' metal cornice, painted black-green: fascia, brackets, the shelf */
function cornice(len: number, y0: number, y1: number, n: number) { paint(IRON, 1); K.box(P(), 0, len, y0, y1 - 0.3, 0, 0.1, ['back'], 1.1, 0.75); K.box(P(), -0.02, len + 0.02, y1 - 0.3, y1, -0.2, 0.62, ['back'], 1.2, 0.6); if (L < 2) { K.box('roofkit', 0, len, y0 - 0.06, y0 + 0.04, 0, 0.17, ['back']); for (let i = 0; i < n; i++) { const x = 0.22 + ((len - 0.44) * i) / (n - 1); K.box('roofkit', x - 0.1, x + 0.1, y0 + 0.12, y1 - 0.3, 0.08, 0.46, ['back', 'top'], 1.1, 0.6); } } }

/** a pale stone front of 1910: two piers, four spandrels, one window a floor, a stepped parapet */
function no292() {
  const len = face([X, Z0], [X, Z1]), a = 0.62, b = len - 0.55, d = -0.28, F: [number, number][] = [[4.95, 7.1], [8.55, 10.75], [11.95, 14.2], [15.35, 17.35], [19.35, 21.0]]; paint(STONE, 0.95);
  K.wall(LIME, 0, a, -0.8, 21); K.wall(LIME, b, len, -0.8, 21); let y = 4.75; for (const [u, v] of F) { K.wall(LIME, a - 0.15, b + 0.15, y, u, -0.06); y = v; } K.wall(LIME, 0, len, 21, 22.95); K.wall(LIME, len * 0.27, len * 0.73, 22.95, 23.5);
  if (L < 2) { for (const [u, v] of F) { paint(STONE, 0.65); reveal(LIME, a, b, u, v, d - 0.02); } paint(STONE, 1); for (const [u] of F.slice(1)) K.box(LIME, a, b, u - 0.14, u, -0.06, 0.08, ['back']); K.box(LIME, 0, len, 18.62, 18.8, 0, 0.16, ['back'], 1.1, 0.7); K.box(LIME, -0.02, len + 0.02, 21.85, 22.1, 0, 0.3, ['back'], 1.1, 0.6); K.box(LIME, 0, len, 22.88, 22.98, -0.25, 0.06, []); K.box(LIME, len * 0.27, len * 0.73, 23.42, 23.52, -0.25, 0.06, []); for (const s of [a, b]) K.box(LIME, s - 0.05, s + 0.05, 4.9, 21.0, 0, 0.05, ['back']);
    paint(mul(STONE, 0.55), 1); const m = len / 2, n = L ? 12 : 20, oval = (w: number, h: number, z: number) => K.poly(LIME, Array.from({ length: n }, (_, i): V3 => [m + Math.cos((i / n) * 6.2832) * w, 18.05 + Math.sin((i / n) * 6.2832) * h, z]), [0, 0, 1]); oval(0.62, 0.24, 0.02); paint(STONE, 1); oval(0.4, 0.15, 0.04); } // (the small ornament over the fifth floor)
  F.forEach(([u, v], i) => (i === 4 ? wide(a, b, u, v, [0.18, 0.78], [0.5, 0.48, 0.43], d) : i === 1 ? wide(a, b, u, v, [0.46], DARK, d) : i ? wide(a, b, u, v, [0.2, 0.79], DARK, d) : wide(a, b, u, v, [0.4, 0.78], DARK, d, 0.6)));
  shop(a, b, 3.2, len * 0.62, 5, [0.1, 0.1, 0.1], ALU, towels); paint([0.05, 0.05, 0.052], 1); K.box(P(), a - 0.25, b + 0.25, 3.15, 4.8, L === 2 ? 0 : -0.15, 0.12, ['back'], 1, 0.8); pool(a, b); if (L < 2) { sign('HOSPITAL CORNERS', len / 2, 3.72, 0.125, 0.52, [0.62, 0.58, 0.48], JOSEFIN, 0.03, 0.12, 'roofkit', [0.015, 0.015, 0.016], b - a - 0.4); board(a - 0.25, b + 0.25, 3.15, 4.8, 0.12, [0.16, 0.16, 0.15]); onGlass('SHEETS, FOLDED BY AN EXPERT', a + (len * 0.62 - 0.55 - a) / 4, 2.75, (len * 0.62 - 0.55 - a) * 0.42); }
}
/** an old row house, painted, with a restaurant in its two lower floors */
function no294() {
  const len = face([X, Z1], [X, Z2]); sashes(len, 8.25, 17.5, [[9.05, 2.05], [12.45, 1.7], [15.2, 1.25]], [0.18, 0.51, 0.835], 1.12, PINK, () => false); cornice(len, 17.4, 18.9, 7);
  if (L < 2) { paint(SOOT, 0.8); for (const [q, y] of [[0.18, 11.6], [0.51, 11.6], [0.85, 11.6], [0.35, 14.75], [0.67, 14.75], [0.18, 16.95], [0.51, 16.95], [0.83, 16.95]]) { for (const t of [0, 1.571]) { const c = Math.cos(t + 0.785) * 0.13, s = Math.sin(t + 0.785) * 0.13; K.bar('roofkit', [q * len - c, y - s, 0.03], [q * len + c, y + s, 0.03], 0.035); } } } // iron plates of the tie rods
  paint([0.17, 0.1, 0.075], 0.9); K.box(P(), 0, len, 7.8, 8.3, 0, 0.1, ['back']); paint(WHITE, 0.95); K.wall(P(), 0, len, 6.5, 7.85); for (const [a, b] of [[0, 0.25], [len - 0.3, len]]) K.wall(P(), a, b, -0.8, 6.5); K.wall(P(), 0.25, len - 0.3, 4.55, 5.0); wide(0.25, len - 0.3, 5.0, 6.5, [0.15, 0.4, 0.56, 0.82], WHITE, -0.12, 0.6);
  if (L < 2) { paint(WHITE, 0.6); reveal('roofkit', 0.25, len - 0.3, 5.0, 6.5, -0.12); paint(mul(WHITE, 0.75), 1); for (let i = 1; i < 12; i++) K.box('roofkit', (len * i) / 12 - 0.008, (len * i) / 12 + 0.008, 6.55, 7.75, 0, 0.008, ['back', 'top', 'bottom']); }
  shop(0.25, len - 0.3, 3.2, len - 1.5, 6, [0.13, 0.03, 0.025], ALU, brass); paint([0.62, 0.59, 0.5], 1); K.box(P(), 0.02, len - 0.05, 3.18, 4.72, L === 2 ? 0 : -0.12, 0.14, ['back'], 1, 0.8); pool(0.3, len - 0.3); if (L < 2) { sign('BRASS TACT', len / 2, 3.62, 0.145, 0.68, [0.3, 0.19, 0.04], LIMELIGHT, 0.04, 0.12, 'roofkit', [0.3, 0.28, 0.23], len - 1.2); board(0.02, len - 0.05, 3.18, 4.72, 0.14, [0.3, 0.19, 0.04]); awning(0.2, len - 2.3, 3.18, 0.95, [0.11, 0.03, 0.025], [0.11, 0.03, 0.025]); }
}
/** its white twin, two windows wide, with hoods; a black front below */
function no296() {
  const len = face([X, Z2], [X, Z3]); sashes(len, 8.25, 17.2, [[9.0, 2.45], [12.35, 2.0], [15.15, 1.3]], [0.235, 0.745], 1.2, CHALK, (i) => i < 2); cornice(len, 17.1, 18.6, 6);
  paint(DARK, 0.95); K.wall(P(), 0, len, 7.0, 8.25); K.wall(P(), 0, len, 4.2, 5.2); for (const [a, b] of [[0, 0.35], [len - 0.35, len]]) K.wall(P(), a, b, -0.8, 7.0); wide(0.35, len - 0.35, 5.2, 7.0, [0.25, 0.75], DARK, -0.16, 0.6); if (L < 2) { paint(DARK, 0.7); reveal('roofkit', 0.35, len - 0.35, 5.2, 7.0, -0.16); paint(IRON, 1.2); K.box('roofkit', 0, len, 8.05, 8.3, 0, 0.24, ['back'], 1.2, 0.7); }
  shop(0.35, len - 0.35, 3.15, len / 2, 14, DARK, ALU, spaniels); paint([0.5, 0.36, 0.07], 1); K.box(P(), 0.2, len - 0.2, 3.15, 4.2, L === 2 ? 0 : -0.12, 0.12, ['back'], 1, 0.8); pool(0.35, len - 0.35); if (L < 2) { sign('THE CHINA SPANIEL', len / 2, 3.44, 0.125, 0.5, [0.04, 0.035, 0.03], FEDERO, 0.03, 0.12, 'roofkit', [0.25, 0.18, 0.035], len - 1); board(0.2, len - 0.2, 3.15, 4.2, 0.12, [0.1, 0.08, 0.05]); onGlass('HE SITS. HE STAYS. $6', 0.35 + (len / 2 - 0.9) / 2, 1.72, (len / 2 - 0.9) * 0.82, -0.085, 0.13, [0.2, 0.03, 0.025]); awning(0.3, len - 0.3, 3.15, 1.15, [0.55, 0.52, 0.44], [0.55, 0.52, 0.44]); }
}
/** a carved stone frame round one tall metal bay, five floors of it */
function no290() {
  const len = face([XA, ZA], [XA, Z0A]), a = 1.2, b = len - 1.05, y0 = 6.4, y1 = 22.1, H = 23.2, d = -0.34, F: [number, number][] = [[6.4, 8.5], [9.7, 11.8], [12.9, 14.9], [16.2, 18.2], [19.35, 21.3]]; paint(STONE, 0.93);
  K.wall(LIME, 0, a, 5, y1); K.wall(LIME, b, len, 5, y1); K.wall(LIME, 0, len, y1, H); K.wall(LIME, a, b, 5, y0); K.wall(LIME, 0, 0.45, -0.8, 5); K.wall(LIME, len - 0.45, len, -0.8, 5); K.wall(LIME, 0.45, len - 0.45, 3.9, 5);
  if (L < 2) { paint(STONE, 0.6); reveal(LIME, a, b, y0, y1, d - 0.02); paint(STONE, 1); for (const [p, w, q] of [[0.07, 0.13, 0.12], [0.34, 0.09, 0.07]]) { for (const x of [a - p - w, b + p]) K.box(LIME, x, x + w, y0, y1 + p, 0, q, ['back', 'bottom']); K.box(LIME, a - p - w, b + p + w, y1 + p, y1 + p + w, 0, q, ['back'], 1, 0.7); }
    // the rope between the two moldings: short slanted lumps all the way up, and a row of them across the crown
    paint(mul(STONE, 0.9), 1); const st = L ? 0.46 : 0.23; for (const x of [a - 0.27, b + 0.27]) for (let y = y0 + 0.1; y < y1; y += st) K.poly(LIME, [[x - 0.06, y, 0.05], [x + 0.06, y + 0.07, 0.05], [x + 0.06, y + 0.07 + st * 0.55, 0.05], [x - 0.06, y + st * 0.55, 0.05]], [0, 0.25, 1], [0.7, 0.8, 1.1, 1]); for (let x = 0.3; x < len - 0.3; x += st * 1.2) K.box(LIME, x, x + st * 0.7, H - 0.34, H - 0.14, 0, 0.13, ['back'], 1, 0.6);
    paint(STONE, 1.05); K.box(LIME, -0.02, len + 0.02, H - 0.14, H + 0.06, -0.25, 0.28, [], 1.1, 0.6); K.box(LIME, 0, len, 5.98, y0, 0, 0.3, ['back'], 1.1, 0.6); K.box(LIME, 0, len, 3.95, 4.12, 0, 0.26, ['back'], 1.1, 0.6); }
  let y = y0; for (const [i, [u, v]] of F.entries()) { paint(IRON, 1); if (u > y) K.wall(P(), a, b, y, u, L === 2 ? 0.012 : d + 0.08); wide(a, b, u, v, i % 2 ? [0.18, 0.44, 0.8] : [0.2, 0.8], IRON, d, 0.3); if (L < 2) { paint(IRON, 1.3); K.box('roofkit', a, b, u - 0.1, u, d, d + 0.2, ['back', 'left', 'right'], 1.2, 0.7); K.box('roofkit', a, b, v, v + 0.12, d, d + 0.17, ['back', 'left', 'right'], 1.2, 0.7); } y = v; } paint(IRON, 1); K.wall(P(), a, b, y, y1, L === 2 ? 0.012 : d + 0.08);
  shop(0.45, len - 0.45, 3.0, len * 0.66, 5, DARK, ALU, bags); paint(DARK, 0.9); K.wall(P(), 0.38, len - 0.38, 3.0, 4.6, -0.06); K.box(P(), 0.5, len - 0.5, 4.25, 4.93, 0, 0.08, ['back'], 1, 0.8); pool(0.45, len - 0.45); if (L < 2) { sign('KEYS IN THERE', len / 2, 4.36, 0.085, 0.44, [0.62, 0.57, 0.45], LIMELIGHT, 0.03, 0.14, 'roofkit', [0.015, 0.015, 0.016], len - 1.8); onGlass('SOMEWHERE. KEEP LOOKING', 1.3, 2.35, 2.2); }
}
const XA = -35.07, ZA = -619.43, Z0A = -627.02;
interface House { x: number; z0: number; z1: number; back: number; h: number; far: V3; low: V3; from: number; rows: number; bays: number }
const HOUSES: House[] = [{ x: X, z0: Z0, z1: Z1, back: B1, h: 22.95, far: [0.5, 0.47, 0.4], low: DARK, from: 4.8, rows: 5, bays: 1 }, { x: X, z0: Z1, z1: Z2, back: B2, h: 18.9, far: [0.38, 0.31, 0.27], low: WHITE, from: 8.2, rows: 3, bays: 3 }, { x: X, z0: Z2, z1: Z3, back: B2, h: 18.6, far: [0.4, 0.4, 0.36], low: DARK, from: 8.2, rows: 3, bays: 2 }];
const HOUSE290: House[] = [{ x: XA, z0: ZA, z1: Z0A, back: -71.7, h: 23.2, far: [0.5, 0.47, 0.4], low: DARK, from: 5.9, rows: 5, bays: 1 }];

const spec = (id: string, name: string, address: string, gameId: number, N: House[], shell: number, ring: number[], draw: (k: Kit) => void): BuildingSpec => { const X = N[0].x, za = N[0].z0, zb = N[N.length - 1].z1, xb = Math.min(...N.map((q) => q.back)); return {
  id, name, address, gameId, bbox: [xb, X + 0.05, zb, za], collapse: 'faces', floors: [{ kind: 'single', h: Math.min(...N.map((q) => q.h)) }], cornice: { h: 0, proj: 0 }, roofH: shell, reveal: 0.2, ownSigns: true,
  cut: { ring, h: shell }, seat: [[X, za], [X, zb], [xb, za], [xb, zb]], faces: [{ a: [X, za], b: [X, zb], kind: 'street' }], ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; T = t; L = part ? 2 : lod; begin(k, t, L, oy, gameId); const sides = (f: (len: number, h: number) => void) => { for (const q of N) for (const [p, r] of [[[X, q.z1], [q.back, q.z1]], [[q.back, q.z0], [X, q.z0]], [[q.back, q.z1], [q.back, q.z0]]] as [P2, P2][]) f(face(p, r), q.h); };
    if (part) { for (const q of N) { const W = farOnly(k, q.far), l = face([X, q.z0], [X, q.z1]); k.col = q.low; k.wall('paint', 0, l, -0.8, 0.6); W.windows(0, l, 0.6, q.from, 2, 1, true); k.col = q.far; W.windows(0, l, q.from, q.h, q.rows, q.bays, false); } sides((l, h) => { k.col = [0.24, 0.17, 0.12]; k.wall('paint', 0, l, 0, h); }); k.col = null; return; }
    draw(k); sides((l, h) => { paint(BACK, 0.85); k.wall('brick', 0, l, -0.8, h); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); k.box('roofkit', 0, l, h - 0.02, h + 0.1, -0.3, 0.04, []); } });
    const roof = (x0: number, x1: number, z0: number, z1: number, y: number) => { k.resetState(0.8); k.worldPoly('roof', [[x0, oy + y, z0], [x0, oy + y, z1], [x1, oy + y, z1], [x1, oy + y, z0]], [0, 1, 0]); };
    for (const [i, q] of N.entries()) { roof(q.back, X, q.z1, q.z0, q.h - 0.5); const x1 = X - 8 - i * 1.7, x0 = x1 - 3.4, a = q.z1 + 1.6, b = q.z0 - 2.1; for (const [p, r] of [[[x1, b], [x1, a]], [[x1, a], [x0, a]], [[x0, a], [x0, b]], [[x0, b], [x1, b]]] as [P2, P2][]) { const m = face(p, r); paint(BACK, 0.85); k.wall('brick', 0, m, q.h - 0.6, q.h + 2.1); } roof(x0, x1, a, b, q.h + 2.1); }
    k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const q of N) { const { fr, L: l } = t.frameFor([X, q.z0], [X, q.z1], oy); k.f = fr; k.box('shadow', 0, l, -0.8, q.h, -(X - q.back), -0.3, ['bottom']); if (q.h < 20) k.box('shadow', 0, l, q.h - 0.3, q.h, -0.3, 0.6, []); } },
}; };
export const FIFTH292 = spec('fifth292', '292 to 296 Fifth Avenue', '292 Fifth Avenue', 3981, HOUSES, SHELL, [-35.1, -627, -62.5, -626.9, -62.6, -634.5, -65.7, -634.5, -65.8, -642.2, -65.8, -648, -38.4, -648.2, -35.3, -648.2, -35.2, -642.4, -35.2, -634.7], (k) => { noRelief(k, no292); no294(); no296(); }); FIFTH292.covers = [900035, 900036];
export const FIFTH290 = spec('fifth290', '290 Fifth Avenue', '290 Fifth Avenue', 2655, HOUSE290, 23.6, [-62.51, -626.88, -35.1, -627.03, -35.04, -619.43, -49.8, -619.35, -71.73, -619.23, -72.75, -620.35, -73.45, -621.13, -73.47, -623.28, -73.49, -625.65, -73.02, -625.98, -71.79, -626.83], (k) => noRelief(k, no290));
