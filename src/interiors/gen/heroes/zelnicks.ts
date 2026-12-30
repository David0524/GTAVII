/**
 * interior.zelnicks: Zelnick's delicatessen, 209 W 38th St near Seventh Ave (side mission "Mayonnaise"). A Garment District lunch deli of 1974:
 * the counter down the right wall (register, glass case, slicing board, steam box, pickles, pick-up), the line before it, Formica tables to the left.
 * Plan and references: docs/interiors/ZELNICKS_PLAN.md. Food (src/food) fills the case, the board, the steam box and the bowls: DELI below says where.
 */
import type { Kit } from '../../kit/Kit';
import { M, Pat, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as LC from '../../kit/lunchCounter';
import { smokeStain } from '../../kit/wear';
import { wornLane } from './pennDress';
import { bb } from '../../kit/propsGap';
import { type GenCtx, backRoom, shopShell } from '../common';
import { wallFrame } from '../food';
import { gumball, hooks, lunchLeft, sheet } from '../lunchLife';
import { bentwoodChair } from '../../kit/cafe';
type V3 = [number, number, number];
const h2 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const SS: Mat = tint({ ...M.chrome, pat: Pat.Stainless, p: 0, wear: 0.45 }, '#b9b9b3'), POL: Mat = tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.2 }, '#c9c8c2'), G = tint(M.glass, '#dfe8e4'), RED = tint(M.enamelWhite, '#9c2018');
const rod = (k: Kit, f: P.Frame, a: V3, b: V3, r: number, m: Mat, n = 8) => { const [ax, az] = P.toWorld(f, a[0], a[2]), [bx, bz] = P.toWorld(f, b[0], b[2]); k.tube([ax, a[1], az], [bx, b[1], bz], r, m, n); };

/** along the counter, from its far end toward the street (local x), all on the frame of its face */
const TOP = 1.0, DEPTH = 0.75, LEN = 7.7, CASE: [number, number] = [4.4, 6.8], BOARD = 3.75, STEAM = 2.5, PICKLE = 1.55;

/** the open top of a pickle tub: cloudy brine and the cucumbers in it, some lying, some standing out */
function tub(k: Kit, x: number, y: number, z: number, r: number, seed: number) {
  k.cyl(x, y - 0.012, z, r, 0.012, tint(M.vinylBrown, '#6a6a34', { p: 0 }), 16); if (k.low) return;
  for (let q = 0; q < 11; q++) { const a = q * 2.4 + seed, d = r * 0.68 * Math.sqrt((q + 0.4) / 11), L = 0.05 + h2(q, seed) * 0.022, R = 0.0165 + h2(q, seed + 3) * 0.005, up = q % 4 === 1 ? 0.7 : 0.08 + h2(q, seed + 5) * 0.2, b = a * 1.7, c = [x + Math.cos(a) * d, y + R * 0.35 + up * 0.03, z + Math.sin(a) * d], u: V3 = [Math.cos(b) * Math.cos(up), Math.sin(up), Math.sin(b) * Math.cos(up)], s: V3 = [-Math.sin(b), 0, Math.cos(b)], t: V3 = [u[1] * s[2], u[2] * s[0] - u[0] * s[2], -u[1] * s[0]];
    k.loft([[-1, 0.3], [-0.85, 0.75], [-0.3, 1], [0.35, 0.97], [0.88, 0.7], [1, 0.25]].map(([o, w]) => Array.from({ length: 8 }, (_, j): V3 => { const g = -(j / 8) * Math.PI * 2, e = Math.cos(g) * R * w, h = Math.sin(g) * R * w, B = 0.008 * (1 - o * o); return [c[0] + u[0] * o * L + s[0] * (e + B) + t[0] * h, c[1] + u[1] * o * L + t[1] * h, c[2] + u[2] * o * L + s[2] * (e + B) + t[2] * h]; })), tint(M.vinylBrown, ['#4f5c20', '#66702c', '#5a5f24', '#747a38'][q % 4], { p: 0 }), { capStart: true, capEnd: true }); }
}
/** what a table keeps from the last lunch: balled napkins, a soda bottle with its straw, caraway and crumbs; no two alike */
function crumbs(k: Kit, f: P.Frame, y: number, n: number) {
  const W = tint(M.paper, '#e6e0d0');
  for (let q = 0, m = Math.floor(h2(n, 40) * 3); q < m; q++) { const [x, z] = P.toWorld(f, (h2(n, 41 + q) - 0.5) * 0.9, (h2(n, 44 + q) - 0.5) * 0.5); LC.footShade(k, { x, z, yaw: f.yaw }, 0, 0, 0.11, 0.1, y); k.loft([0, 1, 2, 3].map((i) => Array.from({ length: 9 }, (_, j): V3 => { const a = -(j / 9) * Math.PI * 2, r = [0.026, 0.036, 0.029, 0.008][i] * (0.7 + h2(j + i * 9, n + q) * 0.65); return [x + Math.cos(a) * r, y + 0.001 + [0, 0.013, 0.027, 0.034][i] + h2(j, i + n) * 0.007 * (i ? 1 : 0), z + Math.sin(a) * r]; })), W, { capEnd: true }); }
  if (h2(n, 47) < 0.45) { const [x, z] = P.toWorld(f, -0.2 + h2(n, 48) * 0.5, 0.18), C = { ...tint(M.glass, h2(n, 49) < 0.5 ? '#c8d0cc' : '#4a8a62'), pat: Pat.Bottle, p: 0, wear: 0.1 }; LC.footShade(k, { x, z, yaw: f.yaw }, 0, 0, 0.11, 0.11, y); k.cyl(x, y, z, 0.03, 0.12, C, 14); k.cyl(x, y + 0.12, z, 0.03, 0.055, C, 14, { r1: 0.0125 }); k.cyl(x, y + 0.175, z, 0.0125, 0.03, C, 12, { r1: 0.0135 }); k.tube([x, y + 0.17, z], [x + 0.022, y + 0.262, z + 0.008], 0.0028, W, 6); }
  for (let q = 0, m = Math.floor(h2(n, 51) * 14); q < m; q++) { const [x, z] = P.toWorld(f, (h2(n + q, 52) - 0.5) * 0.7, (h2(n + q, 53) - 0.5) * 0.5); k.cyl(x, y, z, 0.0022 + (q % 3) * 0.0012, 0.0025, tint(M.paper, q % 3 ? '#a87840' : '#4a2c18'), 5); }
}
/** a salami on its string: netted, bloomed white here and there, no two the same length */
function salami(k: Kit, x: number, y: number, z: number, seed: number, kind: number) {
  const [L0, r, col] = ([[0.5, 0.027, '#4e241c'], [0.34, 0.042, '#6e3a2a'], [0.24, 0.03, '#8a5a48'], [0.42, 0.034, '#5e2a20']] as [number, number, string][])[kind % 4], L = L0 * (0.93 + h2(seed, 1) * 0.14), m = tint(M.vinylBrown, col, { p: 0, wear: 0.7 }), top = y - 0.05 - h2(seed, 4) * 0.035;
  k.tube([x, y, z], [x, top, z], 0.0022, tint(M.paper, '#c9b88e'), 4);
  k.cyl(x, top - L, z, r * 0.55, 0.025, m, 9, { r1: r, top: false }); k.cyl(x, top - L + 0.025, z, r, L - 0.05, m, 9, { top: false }); k.cyl(x, top - 0.025, z, r, 0.025, m, 9, { r1: r * 0.4 });
  if (!k.low) for (let q = 1; q < 4; q++) k.tube([x, top - L * q / 4, z], [x, top - L * q / 4 + 0.004, z], r + 0.0016, tint(M.paper, '#c9b88e'), 9, false, false);
}
/** along a rail: three to eight of one kind close together, then a gap where they sold */
function hang(a: number, b: number, seed: number, put: (at: number, i: number, kind: number) => void) { let i = 0; for (let p = a, g = 0; p < b; g++) { const n = 3 + Math.floor(h2(g, seed) * 6), kd = Math.floor(h2(g, seed + 1) * 4), step = kd === 1 ? 0.105 : 0.08; for (let q = 0; q < n && p < b; q++, i++, p += step + h2(i, seed) * 0.02) put(p, i, kd); p += 0.14 + h2(g, seed + 2) * 0.45; } }
const PRICES = ['39', '29', '49', '59', '79', '89', '69', '45', '98', '35'], SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
/** a price in red or black brush strokes on a shelf card: two figures and a small cent mark (strokes: top, upper left, upper right, middle, lower left, lower right, bottom) */
function price(k: Kit, f: P.Frame, m: number, y: number, t: string) {
  const ink = tint(M.paper, h2(m, y * 9) < 0.6 ? '#7a1410' : '#1c1a18'), n: V3 = [Math.sin(f.yaw) * -1, 0, Math.cos(f.yaw) * -1], bar = (x0: number, y0: number, x1: number, y1: number) => { const [ax, az] = P.toWorld(f, 2 * m - x1, -0.0046), [bx, bz] = P.toWorld(f, 2 * m - x0, -0.0046); k.quad([ax, y0, az], [bx - ax, 0, bz - az], [0, y1 - y0, 0], n, ink, { tess: 99 }); };
  const W = 0.013, H = 0.029, S = 0.0032, yb = y - 0.035, digit = (c: number, x: number) => { const s = SEG[c], r = x + W, mid = yb + H / 2, on = (i: number) => s[i] === '1'; if (on(0)) bar(x, yb + H - S, r, yb + H); if (on(1)) bar(x, mid, x + S, yb + H); if (on(2)) bar(r - S, mid, r, yb + H); if (on(3)) bar(x, mid - S / 2, r, mid + S / 2); if (on(4)) bar(x, yb, x + S, mid); if (on(5)) bar(r - S, yb, r, mid); if (on(6)) bar(x, yb, r, yb + S); };
  digit(+t[0], m - 0.025); digit(+t[1], m - 0.007); bar(m + 0.013, yb + H - 0.011, m + 0.0215, yb + H - 0.0088); bar(m + 0.013, yb + H - 0.002, m + 0.0215, yb + H); bar(m + 0.013, yb + H - 0.011, m + 0.0155, yb + H); bar(m + 0.0165, yb + H - 0.014, m + 0.0185, yb + H + 0.003);
}
/** a shelf of jars and tins, label to label, price cards clipped to its edge (306 W 40th St, 1959) */
function pantry(k: Kit, f: P.Frame, len: number, y: number, row: number) {
  bb(k, f, 0, y - 0.025, 0, len, y, 0.26, tint(M.wood, '#7a5a3a', { wear: 0.6 }), 0.004);
  const JAR = ['#7f8a35', '#5f7030', '#8a2a1c', '#b98a3a', '#a04a22', '#6a7a3a'], TIN = ['#a8321f', '#c9a23a', '#2f5a3a', '#d8cdb0', '#2c4668'];
  for (let a = 0.07, i = 0; a < len - 0.06; i++) { const n = 2 + Math.floor(h2(i, row) * 5), tin = h2(i, row + 7) < 0.45, tall = 0.12 + h2(i, row + 3) * 0.09, r = tin ? 0.043 : 0.04, c = Math.floor(h2(i, row + 5) * 6);
    for (let q = 0; q < n && a < len - 0.05; q++, a += r * 2 + 0.006) { if (h2(i * 9 + q, row + 11) < 0.07) continue; const [x, z] = P.toWorld(f, a, 0.09 + h2(q, i) * 0.02), S = k.low ? 6 : 10;
      if (tin) { k.cyl(x, y, z, r, tall, POL, S); if (!k.low) k.wrapLabel(x, y + 0.006, y + tall - 0.006, z, r + 0.0012, S, 0, S, { ...tint(M.paper, TIN[c % 5]), pat: Pat.Label, p: (i * 2 + row) % 6 + 0.02 + h2(i, 13) * 0.94, wear: 0.2 }); }
      else { k.cyl(x, y, z, r, tall - 0.02, k.low ? tint(M.paper, JAR[c]) : { ...tint(M.glass, JAR[c]), pat: Pat.Bottle, p: 0, wear: 0.1 }, S); k.cyl(x, y + tall - 0.02, z, r * 0.92, 0.018, tint(M.chrome, i % 2 ? '#c8b060' : '#b8b8b0'), S);
        if (!k.low) k.wrapLabel(x, y + 0.025, y + tall * 0.66, z, r + 0.001, S, Math.round(((f.yaw + Math.PI / 2) / (Math.PI * 2)) * S) - 2, 4, { ...tint(M.paper, '#e2d8bc'), pat: Pat.Label, p: (i + row * 3) % 6 + 0.02 + h2(i, 17) * 0.94, wear: 0.2 }); }
    }
    if (!k.low) { const m = a - n * r - 0.02; bb(k, f, m - 0.032, y - 0.045, -0.004, m + 0.032, y + 0.008, -0.001, tint(M.paper, '#e9e0c4'), 0.0005); price(k, f, m, y, PRICES[Math.floor(h2(a * 7 + y * 31, 23) * PRICES.length)]); }
    a += 0.02; }
}
/** the glass case: enamel base, a slanted front, two decks of white trays with parsley between, the scale on top; empty of meat until Food fills it */
function deliCase(k: Kit, f: P.Frame, x0: number, x1: number) {
  const W = tint(M.enamelWhite, '#dcd5c2', { wear: 0.5 }), y = 0.5;
  P.pbox(k, f, x0, 0, 0.06, x1, 0.12, DEPTH, M.black); P.pbox(k, f, x0, 0.12, 0, x1, y, DEPTH, W, { collide: 'cover' }); for (const h of [0.2, 0.42]) bb(k, f, x0, h, -0.008, x1, h + 0.018, 0, POL, 0.003);
  bb(k, f, x0, y, 0, x1, y + 0.03, DEPTH, SS, 0.004); bb(k, f, x0, 1.24, 0.3, x1, 1.28, DEPTH, SS, 0.008);
  for (const x of [x0 + 0.012, (x0 + x1) / 2, x1 - 0.012]) { rod(k, f, [x, y + 0.03, 0.012], [x, 0.86, 0.02], 0.009, POL); rod(k, f, [x, 0.86, 0.02], [x, 1.25, 0.31], 0.009, POL); rod(k, f, [x, y + 0.03, DEPTH - 0.012], [x, 1.25, DEPTH - 0.012], 0.009, POL); }
  bb(k, f, x0 + 0.02, 0.86, 0.06, x1 - 0.02, 0.868, DEPTH - 0.05, G, 0.001, { glass: true }); rod(k, f, [x0 + 0.02, 0.864, 0.06], [x1 - 0.02, 0.864, 0.06], 0.006, POL);
  P.pbox(k, f, x0 + 0.02, y + 0.03, 0.008, x1 - 0.02, 0.86, 0.012, G, { glass: true, occlude: false });
  { const [ax, az] = P.toWorld(f, x0 + 0.02, 0.02), [bx, bz] = P.toWorld(f, x1 - 0.02, 0.02), [cx, cz] = P.toWorld(f, x0 + 0.02, 0.31), n = P.toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, -1); k.quad([ax, 0.86, az], [bx - ax, 0, bz - az], [cx - ax, 0.38, cz - az], [n[0], 0.7, n[1]], G, { glass: true, tess: 99 }); }
  bb(k, f, x0 + 0.02, y + 0.03, DEPTH - 0.018, x1 - 0.02, 1.24, DEPTH - 0.01, tint(M.mirror, '#9a9c94'), 0.001);
  rod(k, f, [x0 + 0.06, 1.225, 0.36], [x1 - 0.06, 1.225, 0.36], 0.011, tint(M.bulb, '#fff4dc', { e: 1.6 }), 8); { const [lx, lz] = P.toWorld(f, (x0 + x1) / 2, 0.34); k.light(lx, 1.1, lz, [1, 0.94, 0.82], 0.7, 'tube', undefined, undefined, true); }
  for (let a = x0 + 0.08, i = 0; a < x1 - 0.3; a += 0.325, i++) for (const [ty, d0, d1] of [[y + 0.031, 0.08, 0.6], [0.869, 0.12, 0.58]]) { bb(k, f, a, ty, d0, a + 0.3, ty + 0.012, d1, W, 0.004); if (k.low) continue;   /* Low: the plain tray, so salads do not lie on glass */ for (const [p, q, r2, s] of [[a, d0, a + 0.3, d0 + 0.008], [a, d1 - 0.008, a + 0.3, d1], [a, d0, a + 0.008, d1], [a + 0.292, d0, a + 0.3, d1]]) bb(k, f, p, ty + 0.012, q, r2, ty + 0.024, s, tint(M.enamelWhite, '#2c3e66'), 0.002);
    for (let q = 0; q < 6; q++) { const [px, pz] = P.toWorld(f, a + 0.3125, d0 + 0.05 + q * (d1 - d0 - 0.1) / 5); k.bbox(px, ty + 0.014, pz, 0.011, 0.014 + h2(q, i) * 0.008, 0.018, h2(i, q) * 3, tint(M.fabricCamel, q % 2 ? '#33591f' : '#416b28'), 0.008); } }
}
/** the steam box: a deep steel well in the counter, its lids off (they lie on the back counter), gauge and valve; Food's meat lies in the well */
function steamBox(k: Kit, f: P.Frame, x: number) {
  const y = TOP, w = 0.5, z0 = 0.14, z1 = 0.62; for (const [a, b, c, d] of [[x - w, z0, x + w, z0 + 0.03], [x - w, z1 - 0.03, x + w, z1], [x - w, z0, x - w + 0.03, z1], [x + w - 0.03, z0, x + w, z1]]) bb(k, f, a, y, b, c, y + 0.2, d, SS, 0.006);
  bb(k, f, x - w + 0.03, y + 0.012, z0 + 0.03, x + w - 0.03, y + 0.02, z1 - 0.03, tint(SS, '#6f6d66'), 0.001); if (!k.low) for (let q = 0; q < 12; q++) rod(k, f, [x - w + 0.07 + q * 0.078, y + 0.04, z0 + 0.03], [x - w + 0.07 + q * 0.078, y + 0.04, z1 - 0.03], 0.0035, POL, 6);
  rod(k, f, [x + 0.36, y + 0.1, z0], [x + 0.36, y + 0.1, z0 - 0.022], 0.036, POL, 16); rod(k, f, [x + 0.36, y + 0.1, z0 - 0.022], [x + 0.36, y + 0.1, z0 - 0.024], 0.031, tint(M.enamelWhite, '#e6dfcc'), 16); rod(k, f, [x - 0.36, y + 0.07, z0], [x - 0.36, y + 0.07, z0 - 0.03], 0.02, RED, 12);
}
/** a wall slicer on its stand: the round blade behind its guard, a sloped carriage */
function slicer(k: Kit, f: P.Frame, x: number, y: number) {
  const E = tint(M.enamelWhite, '#d8d2c2', { wear: 0.4 }); bb(k, f, x - 0.24, y + 0.03, 0.12, x + 0.24, y + 0.1, 0.52, E, 0.03); bb(k, f, x + 0.02, y + 0.1, 0.32, x + 0.22, y + 0.3, 0.52, E, 0.05); for (const a of [-0.2, 0.2]) for (const b of [0.16, 0.48]) rod(k, f, [x + a, y, b], [x + a, y + 0.03, b], 0.018, M.black);
  rod(k, f, [x + 0.05, y + 0.27, 0.3], [x + 0.05, y + 0.27, 0.306], 0.15, POL, 30); rod(k, f, [x + 0.05, y + 0.27, 0.285], [x + 0.05, y + 0.27, 0.3], 0.055, E, 20); bb(k, f, x - 0.24, y + 0.13, 0.16, x - 0.06, y + 0.145, 0.44, SS, 0.004); bb(k, f, x - 0.24, y + 0.145, 0.42, x - 0.06, y + 0.24, 0.435, SS, 0.004); rod(k, f, [x - 0.15, y + 0.24, 0.42], [x - 0.15, y + 0.33, 0.4], 0.013, M.black);
}
const TABLES: [number, number][] = [[1.05, 1.95], [1.05, 3.9], [1.05, 5.85], [1.05, 7.8], [1.05, 9.75], [3.4, 2.75], [3.4, 4.75], [3.4, 6.75], [3.4, 8.75], [5.75, 4.3], [5.75, 6.3], [5.75, 8.3], [8.1, 3.5], [8.1, 5.5], [8.1, 7.5], [8.1, 9.5]];
/** what Food puts things on, in the room's own meters (y the surface; w along, d across) */
export const deliTops = (faceX: number, end: number) => ({ case: { x: faceX + 0.35, z: end - (CASE[0] + CASE[1]) / 2, lower: 0.543, upper: 0.881, w: CASE[1] - CASE[0], d: 0.46 }, board: { x: faceX + 0.38, y: TOP + 0.05, z: end - BOARD, w: 1.05, d: 0.46 }, well: { x: faceX + 0.38, y: TOP + 0.044, rim: TOP + 0.2, z: end - STEAM, w: 0.94, d: 0.42 }, pickles: { x: faceX + 0.36, y: TOP, z: end - PICKLE, w: 0.7, d: 0.4 } });

export function genZelnicks(c: GenCtx) {
  const { k } = c, WALL = tint(M.plasterCream, '#c6b27e', { wear: 0.85 }), TILE = tint(M.subway, '#d6cba8', { wear: 0.8 }), BAND = tint(M.subway, '#5c2a22', { wear: 0.5 });
  const s = shopShell(c, 'coffee_shop', { back: 2.7, wall: WALL, floor: tint(M.hexWhite, '#b9ad92', { wear: 0.9 }), ceil: tint(M.tin, '#c4b48a', { wear: 0.85 }) });
  k.haze = 0.012; k.lampDayOf(s.cell, 0.28); const E = Math.PI / 2, fx = s.x1 - 2.32, end = Math.min(9.0, s.z1 - 2.2), f: P.Frame = { x: fx, z: end, yaw: E }, back = wallFrame(s, 'x1', s.z1 - end, 0.62), L = end - 1.3;
  // tile to shoulder height with a red band and a wooden rail, all round
  for (const [w, len] of [[wallFrame(s, 'x0', 0.35, 0.012), s.z1 - s.z0 - 0.35], [wallFrame(s, 'x1', 0, 0.012), s.z1 - s.z0 - 0.35]] as [P.Frame, number][]) { P.pbox(k, w, 0, 0.12, 0, len, 1.36, 0.012, TILE, { occlude: false }); P.pbox(k, w, 0, 1.22, -0.002, len, 1.3, 0.012, BAND, { occlude: false }); bb(k, w, 0, 1.36, -0.014, len, 1.4, 0.012, tint(M.woodDark, '#4a3020'), 0.006); P.pbox(k, w, 0, 0, -0.006, len, 0.13, 0.012, tint(M.black, '#2a2320'), { occlude: false }); }
  // light: two rows of bare tubes, a fan, two old globes over the line that nobody took down
  for (const x of [2.2, 7.0]) for (let z = 2.2; z < s.z1 - 0.8; z += 2.9) P.fluorescent(k, x, z, s.H, 1.24, 1.25, 0);
  for (const z of [2.6, 5.4, 8.2]) P.globeLight(k, fx - 0.75, z, s.H, 1.0); P.ceilingFan(k, 4.6, 5.2, s.H);
  // ------------------------------------------------------------------ the counter
  const FORM = tint(M.formicaCream, '#cdc2a4', { wear: 0.7 }), seg = (a: number, b: number) => P.counter(k, { ...f, z: end - a }, b - a, { h: TOP, d: DEPTH, top: FORM, front: TILE, kick: M.black, overhang: 0.06 });
  seg(0, CASE[0] - 0.02); deliCase(k, f, CASE[0], CASE[1]); seg(CASE[1] + 0.02, Math.min(LEN, L));
  // the shield before board and steam box: glass in a steel frame, plates set down on its shelf
  { const a0 = STEAM - 0.62, a1 = BOARD + 0.6; for (const a of [a0, (a0 + a1) / 2, a1]) rod(k, f, [a, TOP, 0.03], [a, TOP + 0.4, 0.03], 0.009, POL); P.pbox(k, f, a0, TOP + 0.02, 0.028, a1, TOP + 0.38, 0.032, G, { glass: true, occlude: false }); bb(k, f, a0 - 0.02, TOP + 0.39, -0.03, a1 + 0.02, TOP + 0.41, 0.2, SS, 0.005);
    LC.plateStack(k, f, a0 + 0.2, TOP + 0.41, 0.085, 5); LC.plateStack(k, f, a0 + 0.44, TOP + 0.41, 0.085, 3); }
  bb(k, f, BOARD - 0.54, TOP, 0.13, BOARD + 0.54, TOP + 0.05, 0.63, tint(M.woodLight, '#a5825a', { wear: 0.9 }), 0.008);
  steamBox(k, f, STEAM);
  { const [rx, rz] = P.toWorld(f, Math.min(LEN, L) - 0.42, 0.4); P.register(k, { x: rx, z: rz, yaw: f.yaw + Math.PI }, TOP); const [tx, tz] = P.toWorld(f, CASE[1] + 0.14, 0.12); LC.lathe(k, { x: tx, z: tz, yaw: 0 }, 0, 0, [[0.03, TOP], [0.032, TOP + 0.05], [0.026, TOP + 0.054]], G, 14, { glass: true }); if (!k.low) for (let q = 0; q < 9; q++) { const a = q * 2.4, r = 0.006 + q * 0.002; k.tube([tx + Math.cos(a) * r * 0.6, TOP + 0.004, tz + Math.sin(a) * r * 0.6], [tx + Math.cos(a) * r * 1.6, TOP + 0.068, tz + Math.sin(a) * r * 1.6], 0.0011, M.woodLight, 4); } }
  // mustard pots and napkins at the pick-up end, a tray of forks
  for (const a of [0.35, 0.95]) { const [x, z] = P.toWorld(f, a, 0.14); LC.condiments(k, { x, z, yaw: f.yaw }, TOP, { mustard: true }); }
  // ------------------------------------------------------------------ behind it
  P.counter(k, back, L, { top: SS, front: tint(M.steel, '#9a9a92'), h: 0.92, d: 0.6, overhang: 0.02, kick: M.black });
  slicer(k, back, L - 5.2, 0.92); for (const q of [0, 1]) { bb(k, back, 2.5 + q * 0.05, 0.92 + q * 0.03, 0.08 + q * 0.03, 2.95 + q * 0.05, 0.935 + q * 0.03, 0.44 + q * 0.03, SS, 0.004); rod(k, back, [2.66 + q * 0.05, 0.95 + q * 0.03, 0.26], [2.8 + q * 0.05, 0.95 + q * 0.03, 0.26], 0.008, M.black); }   // the steam box's two lids LC.urn(k, { ...back, z: back.z - (L - 0.55) }, 0.92);
  for (const [n, y] of [1.62, 2.0, 2.38].entries()) pantry(k, { ...back, x: s.x1 - 0.27 }, L - (n === 2 ? 0 : 0.1), y, n * 17 + 3);
  // rye loaves in a row and a pile of butcher paper sheets
  for (let q = 0; q < 6; q++) { const [x, z] = P.toWorld(back, 1.2 + q * 0.15, 0.34); k.loft([-0.15, -0.12, 0, 0.12, 0.15].map((d, i) => Array.from({ length: 10 }, (_, j): V3 => { const a = -(j / 10) * Math.PI * 2, r = [0.02, 0.055, 0.066, 0.055, 0.02][i]; return [x + d, 0.92 + 0.05 + Math.sin(a) * r * 0.76, z + Math.cos(a) * r]; })), tint(M.paper, q % 2 ? '#7a4a22' : '#8a5a2c'), { capStart: true, capEnd: true }); }
  bb(k, back, 0.2, 0.92, 0.1, 0.62, 0.97, 0.5, tint(M.paper, '#c9b48c'), 0.002);
  // salamis: on a rail over the front of the line's view, and in the right-hand window
  { const rx = s.x1 - 0.52, y = s.H - 0.24; for (const [z0, z1] of [[end - L + 0.3, end - 0.2]]) { k.tube([rx, y, z0], [rx, y, z1], 0.011, POL, 8); for (let z = z0 + 0.1; z < z1; z += 1.9) k.tube([rx, y, z], [rx, s.H, z], 0.006, POL, 6); hang(z0 + 0.12, z1 - 0.1, 3, (z, i, kd) => salami(k, rx, y, z, i + 5, kd)); } }
  const win = s.windows.find(([a]) => a > s.doorX); if (win) { const y = Math.min(s.H - 0.12, 2.62); k.tube([win[0] + 0.05, y, 0.5], [win[1] - 0.05, y, 0.5], 0.01, POL, 8); hang(win[0] + 0.2, win[1] - 0.15, 11, (x, i, kd) => salami(k, x, y, 0.5, i + 80, kd)); }
  // the menu board over the shelves' far end and the numbers
  for (const [z, id] of [[end + 0.75, 'int.zelnicks_menu_plates'], [end + 2.0, 'int.zelnicks_menu_sandwiches']] as [number, string][]) { bb(k, { x: s.x1 - 0.004, z, yaw: E }, -0.56, 1.62, -0.03, 0.56, 2.5, 0, tint(M.chrome, '#8f8c84'), 0.006); k.artSlot('menu', s.x1 - 0.036, 2.06, z, 1.06, 0.82, -1, 0, undefined, undefined, id); }
  { const nz = end - BOARD, nx = fx + 0.55; bb(k, { x: nx, z: nz, yaw: E }, -0.17, s.H - 0.62, -0.05, 0.17, s.H - 0.32, 0.05, M.black, 0.01); for (const z of [-0.1, 0.1]) k.tube([nx, s.H - 0.33, nz + z], [nx, s.H, nz + z], 0.004, M.black, 5); k.artSlot('sign', nx - 0.052, s.H - 0.47, nz, 0.3, 0.26, -1, 0, undefined, undefined, 'int.zelnicks.litsign_red'); k.art[k.art.length - 1].text = '47'; }
  // the ticket machine on its post by the door
  { const px = s.doorX + 1.5, pz = 1.5; LC.lathe(k, { x: px, z: pz, yaw: 0 }, 0, 0, [[0.15, 0], [0.15, 0.015], [0.03, 0.04], [0.016, 0.08], [0.016, 1.08]], tint(M.chrome, '#8f8c84'), 16); k.tube([px - 0.03, 1.2, pz], [px + 0.03, 1.2, pz], 0.1, RED, 22); bb(k, { x: px, z: pz, yaw: 0 }, -0.028, 1.07, -0.15, 0.028, 1.13, -0.03, RED, 0.008); bb(k, { x: px, z: pz, yaw: 0 }, -0.02, 1.02, -0.156, 0.02, 1.09, -0.153, tint(M.paper, '#e8dcc0'), 0.0005); k.collider({ c: [px, 0.6, pz], h: [0.12, 0.6, 0.12], yaw: 0 }); }
  // ------------------------------------------------------------------ the tables
  const TOPS = tint({ ...M.formicaRed, p: 2 }, '#b9b19a', { wear: 0.7 }), CH = tint(M.vinylRed, '#4a1814', { wear: 0.8 });
  TABLES.forEach(([gx, gz], n) => { if (gz > s.z1 - 1.0) return; const first = n === 0, fed = n === 0 || n === 6 || n === 10;   // (Food's three stay where foodSpots.ts has them)
    // pushed about by a lunch crowd: no two in line, none quite square to the wall
    const tx = gx + (fed ? 0 : (h2(n, 70) - (gx < 2 ? 0.2 : 0.5)) * 0.2), tz = gz + (fed ? 0 : (h2(n, 71) - 0.5) * 0.24), ty = fed ? 0 : (h2(n, 72) - 0.5) * 0.14, tf: P.Frame = { x: tx, z: tz, yaw: ty };
    P.pbox(k, tf, -0.6, 0.725, -0.375, 0.6, 0.755, 0.375, TOPS, { collide: 'cover' }); P.pbox(k, tf, -0.604, 0.728, -0.379, 0.604, 0.752, 0.379, POL, { occlude: false });
    LC.lathe(k, { x: tx, z: tz, yaw: 0 }, 0, 0, [[0.27, 0], [0.27, 0.012], [0.05, 0.05], [0.035, 0.09], [0.035, 0.7], [0.09, 0.725]], tint(M.black, '#2a2826'), 18);
    { const [x, z] = [tx < 2 ? s.x0 + 0.62 : tx + 0.44, tz]; LC.condiments(k, { x, z, yaw: tx < 2 ? -E : E }, 0.755, { mustard: true }); }
    if (!first && h2(n, 60) < 0.75) lunchLeft(k, { x: tx - 0.1, z: tz + 0.05, yaw: h2(n, 61) < 0.5 ? E : -E }, 0.755, h2(n, 62), c.unit.id); if (!fed && !k.low) crumbs(k, tf, 0.755, n);
    for (const [dx, side] of [[-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1]] as const) { const v = h2(n * 4 + dx * 10, side + 3); if (first ? side === -1 && dx > 0 : v < 0.12) continue;
      const left = !first && h2(n * 7 + dx * 10, side + 90) < 0.3, out = 0.52 + v * 0.08 + (left ? 0.1 + v * 0.12 : 0), [x, z] = P.toWorld(tf, dx + (left ? (v - 0.5) * 0.12 : 0), side * out), yaw = side > 0 ? 0 : Math.PI, wood = h2(n, 50) < 0.3; { const cf = { x, z, yaw: yaw + (first ? 0 : (v - 0.5) * (left ? 1.3 : 0.35)) }; if (wood && !k.low) bentwoodChair(k, cf); else P.chromeChair(k, cf, CH); }
      const face = side > 0 ? Math.PI : 0;
      if (first && side === 1 && dx > 0) k.slot('royce_tackett', x, 0, z, face, { pose: 'sit', seat: 0.46 }); else if (!(first && side === 1) ) k.slot('public_guest', x, 0, z, face, { pose: 'sit', seat: 0.46, tag: 'eating' }); } });
  // ------------------------------------------------------------------ the walls
  { const w = wallFrame(s, 'x0', 0, 0.02), len = s.z1 - s.z0, FR = tint(M.woodDark, '#4a3020');   // (runs from the back to the street)
    for (const a of [len - 3.4, len - 7.0]) { bb(k, w, a, 1.52, -0.02, a + 2.2, 2.4, 0.02, FR, 0.01); P.pbox(k, w, a + 0.05, 1.57, -0.024, a + 2.15, 2.35, -0.02, { ...tint(M.mirror, '#8a8a80'), p: 5 }, { occlude: false }); }
    D.wallFrames(k, wallFrame(s, 'x0', len - 4.7, 0.02), 1.1, 1.75, 4); D.wallFrames(k, wallFrame(s, 'x0', len - 9.4, 0.02), 2.1, 1.75, 6); }
  const say = (z: number, y: number, t: string, w = 0.34, h = 0.42) => sheet(k, s.x0 + 0.004, y, z, 1, 0, t, w, h);
  say(4.12, 1.72, 'SHARE A|SANDWICH|EXTRA PLATE .35'); say(8.35, 2.5, 'WE HAVE|MUSTARD', 0.5, 0.3);
  for (const [a, t] of [[0.5, 'BRISKET|TODAY|2.60'], [2.0, 'TONGUE|2.75'], [3.1, 'KNISHES|.45'], [6.0, 'ASK FOR|NEW PICKLES'], [7.1, 'NO CHECKS|NO CREDIT|NO MAYO']] as [number, string][]) { const [x, z] = P.toWorld(back, Math.min(a, L - 0.2), 0); void x; sheet(k, s.x1 - 0.272, 1.79, z, -1, 0, t, 0.2, 0.25); }
  P.wallClock(k, 8.9, 2.62, s.z1 - 0.02, 0, -1); const bz = s.z1 - 0.014;
  // the back wall: tile and band as at the sides, the big board, coats on hooks, what people ask to have taped up
  for (const [a, b] of [[s.x0 + 0.02, (s.backDoorX ?? 1.5) - 0.62], [(s.backDoorX ?? 1.5) + 0.62, s.x1 - 0.02]]) if (b - a > 0.2) { k.box(a, 0.12, bz, b, 1.36, bz + 0.012, TILE, { occlude: false }); k.box(a, 1.22, bz - 0.002, b, 1.3, bz + 0.012, BAND, { occlude: false }); k.box(a, 1.36, bz - 0.014, b, 1.4, bz + 0.012, tint(M.woodDark, '#4a3020'), { occlude: false }); k.box(a, 0, bz - 0.006, b, 0.13, bz + 0.012, tint(M.black, '#2a2320'), { occlude: false }); }
  hooks(k, { x: 3.0, z: bz, yaw: 0 }, 1.9, 1.66, h2, 9); gumball(k, 5.3, s.z1 - 0.3);
  for (const [x, t, w, h] of [[5.5, 'UNION|MEETING|LOCAL 22|TUES 5:30', 0.3, 0.38], [5.95, 'CUTTER|WANTED|ASK SAM 3 FL', 0.24, 0.3], [6.35, 'LOST|ONE GLOVE|BROWN', 0.2, 0.26], [6.75, 'LUNCH CLUB|PAY FRIDAY', 0.3, 0.24]] as [number, string, number, number][]) { k.artSlot('notice', x, 1.8 + h2(x, 3) * 0.12, bz - 0.006, w, h, 0, -1, undefined, undefined, 'int.paper_hand'); k.art[k.art.length - 1].text = t; }
  // the ledge of the big window: seltzer crates, pickle tubs, a rubber plant, yesterday's papers
  { const [w0, w1] = s.windows[0], y = 0.55, zc = 0.62, WO = tint(M.wood, '#8a6238', { wear: 0.8 }), n = k.low ? 6 : 12; for (let q = 0; q < 3; q++) { const x = w0 + 0.5 + q * 0.5; for (const [a, b, c2, d] of [[-0.21, -0.16, 0.21, -0.145], [-0.21, 0.145, 0.21, 0.16], [-0.21, -0.16, -0.195, 0.16], [0.195, -0.16, 0.21, 0.16]]) k.box(x + a, y, zc + b, x + c2, y + 0.16, zc + d, WO, { occlude: false }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (h2(i + q * 5, j) > 0.12) { const bx = x - 0.14 + i * 0.094, bz2 = zc - 0.095 + j * 0.094, C = { ...tint(M.glass, ['#4f8f9a', '#c8d0cc', '#4a8a62'][(q + j) % 3]), pat: Pat.Bottle, p: 0, wear: 0.1 }; k.cyl(bx, y + 0.01, bz2, 0.041, 0.2, C, n); k.cyl(bx, y + 0.21, bz2, 0.041, 0.05, C, n, { r1: 0.017 }); if (!k.low) k.cyl(bx, y + 0.26, bz2, 0.018, 0.045, POL, 8); } }
    for (const x of [w1 - 0.5, w1 - 0.98]) { LC.lathe(k, { x, z: zc, yaw: 0 }, 0, 0, [[0.17, y], [0.2, y + 0.16], [0.19, y + 0.33]], WO, 18, { cap: false }); for (const h of [0.05, 0.27]) LC.lathe(k, { x, z: zc, yaw: 0 }, 0, 0, [[0.186 + h * 0.03, y + h], [0.19 + h * 0.03, y + h + 0.025]], tint(M.steel, '#5a544c'), 18, { cap: false }); tub(k, x, y + 0.27, zc, 0.182, x * 9); }
    k.box((w0 + w1) / 2 - 0.35, y, zc - 0.15, (w0 + w1) / 2 + 0.02, y + 0.11, zc + 0.14, tint(M.newsprint, '#cfc8b2'), { occlude: false }); }
  // where the line has worn the floor, from the door to the board and along the case
  if (!k.low) { wornLane(k, s.doorX, s.z0 + 0.3, fx - 0.7, 2.6, 0.9, 0.002, [0.3, 0.25, 0.2]); wornLane(k, fx - 0.62, 2.2, fx - 0.62, end - 0.4, 0.8, 0.002, [0.3, 0.25, 0.2]); wornLane(k, 4.58, 2.0, 4.58, s.z1 - 0.8, 0.5, 0.002, [0.34, 0.29, 0.24]); }
 k.at(0, () => P.payphone(k, { x: 0.75, z: s.z1 - 0.02, yaw: 0 }, "Zelnick's payphone"));
  P.coatRack(k, 0.5, s.z1 - 1.5);
  smokeStain(k, s.x0, s.z0, s.x0, s.z1, 1, 0, s.H - 0.9, s.H); smokeStain(k, s.x1, s.z1, s.x1, s.z0, -1, 0, s.H - 0.9, s.H); D.litter(k, 0.6, 1.0, fx - 0.4, s.z1 - 0.8, 0, 16);
  backRoom(c, s, 'kitchen');
  // ------------------------------------------------------------------ who stands where
  const aisle = fx + DEPTH + 0.45, at = (a: number) => end - a;
  k.slot('abe_melnick', aisle, 0, at(BOARD), -E); k.slot('counterman', aisle, 0, at(STEAM - 0.9), -E, { serves: 'zelnicks' }); k.slot('staff_cashier', aisle, 0, at(Math.min(LEN, L) - 0.45), -E);
  for (let q = 0; q < 4; q++) k.slot('public_line', fx - 0.62, 0, at(BOARD) - q * 0.85, E, { pose: 'queue', line: 'zelnicks', order: q });
  k.shop = 'shop.zelnicks'; k.marker('shop', fx - 0.65, 0, at(BOARD), "Zelnick's counter", { yaw: E }); k.marker('wait', TABLES[1][0] - 0.3, 0.46, TABLES[1][1] - 0.56, 'chair'); k.marker('spawn', s.doorX, 0, s.z0 + 1.1, "Zelnick's");
}
