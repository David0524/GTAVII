/**
 * Feld Frocks, the 9th-floor loft on W 37th St (content: interior.feld_loft; M4 "Surcharge" o1), a dress contractor's shop,
 * 1974. Street hall with the building directory and the freight elevator; the 9th floor is one room, 18 x 13 m: cutting
 * tables down the left, three double rows of machines under hung tubes with their power dropped from the ceiling, the
 * pressing corner, Feld's half-glazed office, racks of finished dresses at the freight door and the time clock.
 * Reference sheet: references/contact/pass2_loft.jpg (OWI and NCLC garment shops, public domain) for layout and clutter.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit, Opening } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, fitRect, coarse, bayWindowSpans, floorWindowY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';
import { grime } from '../grime';
import { wornLane } from './pennDress';

const WALL = tint(M.plasterCream, '#cdc3a6', { wear: 0.9 }), DADO = tint(M.plasterGreen, '#76816a', { wear: 0.9 }), PAINT = tint(M.paintGrey, '#8a907c'), PAINT_D = tint(M.paintGrey, '#5f6a57'), STEEL = tint(M.steel, '#6a6a62'), BENCH = tint(M.wood, '#8a6a44', { wear: 0.8 });
const IRON = tint(M.enamelWhite, '#46524a'), BLACK = tint(M.black, '#191a1a'), CORD = tint(M.black, '#26231f');
/** the week's order: one dress in three colors */
const CLOTH = ['#a8483c', '#3f6673', '#c2963e'].map((h) => tint(M.fabricCamel, h));
const FLOOR = 8;   // the 9th floor

/** cheap position hash: the dressing never touches the shared random stream */
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

type V3 = [number, number, number];
const at3 = (x: number, z: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (lx: number, y: number, lz: number): V3 => [x + lx * c + lz * s, y, z - lx * s + lz * c]; };
/** cut pieces tied in a bundle: plies a little out of line, a strip of selvage round them, the ticket on top; or, `heap`, a mound of finished work */
function bundle(k: Kit, x: number, y: number, z: number, yaw: number, w: number, d: number, h: number, m: Mat, seed: number, heap = false) {
  const W = at3(x, z, yaw), N = k.low ? 6 : 9, R = (n: number) => h2(seed + 0.7, n);
  const ring = (yy: number, s: number, q: number): V3[] => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, r = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), 0.2), j = 1 - 0.13 * R(i * 3 + q); return W(Math.cos(a) * r * w / 2 * s * j, yy + (heap ? (R(i + q * 7) - 0.5) * h * 0.25 : 0), -Math.sin(a) * r * d / 2 * s * j); });
  if (heap) { k.loft([ring(y, 0.97, 0), ring(y + h * 0.5, 1.0, 1), ring(y + h * 0.85, 0.7, 2), ring(y + h, 0.3, 3), ring(y + h, 0.02, 3)], m); return; }
  const n = k.low ? 1 : 3, st = h / n; for (let q = 0; q < n; q++) { const t = 0.9 + R(q + 40) * 0.2, mm = tint(m, m.c.map((v) => v * t) as V3); k.loft([ring(y + q * st, 1, q), ring(y + (q + 0.92) * st, 0.985, q), ring(y + (q + 0.92) * st + 0.0005, 0.02, q)], mm); }
  if (k.low) return; const e = 0.0025, tie = tint(M.fabricCamel, '#d8cdb0');
  const strip = (lx: number, y0: number, y1: number, lz0: number, lz1: number) => { const p = W(lx - 0.012, y0, lz0), q = W(lx + 0.012, y0, lz0), r = W(lx - 0.012, y1, lz1), nn = W(lx, 0, lz0 - 1), o = W(lx, 0, lz0); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]], y0 === y1 ? [0, 1, 0] : [nn[0] - o[0], 0, nn[2] - o[2]], tie, { tess: 99 }); };
  strip(-w * 0.1, y + h + e, y + h + e, -d * 0.48, d * 0.48); strip(-w * 0.1, y, y + h, -d / 2 - e, -d / 2 - e);
  { const p = W(w * 0.12, y + h + e, -d * 0.12), q = W(w * 0.3, y + h + e, -d * 0.1), r = W(w * 0.12, y + h + e, d * 0.16); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [r[0] - p[0], 0, r[2] - p[2]], [0, 1, 0], tint(M.paper, '#e8dcb8'), { tess: 99 }); }
}
/** a shop chair: a dished round-cornered seat on splayed turned legs with stretchers, two bent rails between the back posts */
function shopChair(k: Kit, x: number, z: number, yaw: number, m: Mat, o: { cushion?: Mat; coat?: Mat; seed: number }) {
  const W = at3(x, z, yaw), N = k.low ? 6 : 10, S = k.low ? 3 : 4;
  k.record('chair', x - 0.21, 0, z - 0.21, x + 0.21, 0.9, z + 0.21); k.collider({ c: [x, 0.25, z], h: [0.22, 0.25, 0.22], yaw, breakable: 'chair' });
  const ring = (y: number, s: number, w = 0.2, d = 0.195, cz = 0): V3[] => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, r = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), 1 / 3); return W(Math.cos(a) * r * w * s, y, cz - Math.sin(a) * r * d * s); });
  k.loft([ring(0.442, 0.93), ring(0.456, 1.02), ring(0.474, 1.0), ring(0.468, 0.72), ring(0.466, 0.1)], m, { capStart: false });
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.tube(W(lx * 0.215, 0, lz * 0.205), W(lx * 0.15, 0.45, lz * 0.145), 0.0165, m, S);
  if (!k.low) { for (const lx of [-1, 1]) k.tube(W(lx * 0.192, 0.17, -0.185), W(lx * 0.192, 0.17, 0.185), 0.01, m, 3); k.tube(W(-0.18, 0.22, -0.175), W(0.18, 0.22, -0.175), 0.01, m, 3); }
  for (const lx of [-1, 1]) k.tube(W(lx * 0.165, 0.45, 0.165), W(lx * 0.178, 0.885, 0.235), 0.0155, m, S);
  const rail = (y0: number, y1: number, zz: number, bow: number, t: number, mm: Mat, w = 0.185) => { const n = k.low ? 2 : 4; k.loft(Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1, zb = zz + bow * (1 - u * u); return [W(u * w, y0, zb - t), W(u * w, y1, zb - t + 0.012), W(u * w, y1, zb + t + 0.012), W(u * w, y0, zb + t)]; }), mm, { capStart: true, capEnd: true }); };
  rail(0.765, 0.885, 0.217, 0.034, 0.009, m); if (!k.low) rail(0.6, 0.655, 0.19, 0.03, 0.008, m, 0.172);
  if (o.cushion) k.loft([ring(0.47, 0.86), ring(0.492, 0.99), ring(0.515, 0.93), ring(0.527, 0.62), ring(0.522, 0.08)], o.cushion);
  if (o.coat) { const c = o.coat, n = k.low ? 3 : 6, R = (q: number) => h2(o.seed, q + 60);   // a cardigan thrown over the back, hanging in folds front and behind
    for (const s of [-1, 1]) k.surface(n, 3, (i, j) => { const u = i / n * 2 - 1, v = j / 3, zc = 0.232 + 0.034 * (1 - u * u) + 0.01; const slump = (R(1) - 0.5) * 0.16; return W(u * (0.165 - 0.03 * v + 0.05 * Math.abs(u) * v) + (R(i) - 0.5) * 0.03 + slump * (0.4 + v * 0.3), 0.905 - v * (s < 0 ? 0.15 + R(i + 5) * 0.05 : 0.33 + R(i + 9) * 0.13 + Math.abs(u) * 0.07), zc + (s < 0 ? -0.046 : 0.026) + s * (0.012 * Math.min(1, v * 2) + Math.abs(Math.sin(i * 2.3 + o.seed)) * 0.026 * v)); }, W(0, 0.7, s * 3), c); }
}

/** One operator's place on a shared bench. (x, z) is the bench edge at the operator, yaw as for furniture: local -z toward the bench.
 *  The head is one casting: a flared foot, the column, an arm that swells and drops to the nose, as on every shop's lockstitch machine. */
function station(k: Kit, x: number, z: number, yaw: number, cloth: Mat, seed: number) {
  const f = { x, z, yaw }, W = at3(x, z, yaw), R = (n: number) => h2(seed, n), T = 0.77, Z = -0.265;
  P.pbox(k, f, -0.24, T, -0.36, 0.24, T + 0.008, -0.17, tint(M.chrome, '#8f918c'), { occlude: false });
  // lx, y over the bench, half thickness in the arm's plane, half depth, direction of travel (0 up, 1 toward the needle, 2 down)
  const PATH: [number, number, number, number, number][] = [[0.175, 0.008, 0.072, 0.058, 0], [0.178, 0.035, 0.05, 0.046, 0], [0.178, 0.12, 0.041, 0.041, 0], [0.168, 0.2, 0.046, 0.042, 0.4], [0.115, 0.243, 0.04, 0.038, 0.85], [-0.02, 0.249, 0.031, 0.033, 1], [-0.12, 0.247, 0.035, 0.035, 1.1], [-0.178, 0.212, 0.036, 0.037, 1.7], [-0.187, 0.155, 0.03, 0.035, 2], [-0.187, 0.098, 0.024, 0.029, 2]];
  const N = k.low ? 5 : 9, use = k.low ? PATH.filter((_, i) => [0, 2, 3, 4, 6, 7, 9].includes(i)) : PATH;
  k.loft(use.map(([cx, cy, b, a, t]) => { const g = t * Math.PI / 2, ux = Math.cos(g), uy = Math.sin(g); return Array.from({ length: N }, (_, i) => { const q = i / N * Math.PI * 2, r = 1 / Math.pow(Math.pow(Math.abs(Math.cos(q)), 3.2) + Math.pow(Math.abs(Math.sin(q)), 3.2), 1 / 3.2); return W(cx + ux * b * r * Math.cos(q), T + cy + uy * b * r * Math.cos(q), Z + a * r * Math.sin(q)); }); }), IRON, { capEnd: true, flip: true });
  const wheel = tint(M.chrome, '#75776f');
  k.loft([[0.218, 0.05], [0.226, 0.074], [0.246, 0.076], [0.252, 0.06], [0.244, 0.03], [0.262, 0.024], [0.264, 0.002]].filter((_, i) => !k.low || i % 2 === 0).map(([lx, r]) => Array.from({ length: k.low ? 6 : 12 }, (_, i) => { const q = i / (k.low ? 6 : 12) * Math.PI * 2; return W(lx, T + 0.215 + Math.sin(q) * r, Z + Math.cos(q) * r); })), wheel, { flip: false });   // the balance wheel, dished
  if (!k.low) {
    k.tube(W(-0.187, T + 0.012, Z), W(-0.187, T + 0.1, Z), 0.0045, M.chrome, 4); k.tube(W(-0.17, T + 0.014, Z), W(-0.17, T + 0.1, Z), 0.006, M.chrome, 4); P.pbox(k, f, -0.2, T + 0.01, Z - 0.012, -0.165, T + 0.018, Z + 0.03, M.chrome, { occlude: false });   // needle bar, presser bar, the foot
    { const p = W(-0.2235, T + 0.115, Z - 0.022), q = W(-0.2235, T + 0.115, Z + 0.022); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, 0.1, 0], [-(W(1, 0, 0)[0] - x), 0, -(W(1, 0, 0)[2] - z)], M.chrome, { tess: 99 }); }   // the face plate
    for (const [y, h] of [[0.2425, 0.004], [0.2535, 0.002]]) { const p = W(0.07, T + y, Z + 0.0375), q = W(-0.09, T + y, Z + 0.0375), n = W(0, 0, 1); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, h, 0], [n[0] - x, 0, n[2] - z], tint(M.chrome, '#c8a24a'), { tess: 99 }); }   // what is left of the gilt lining
    k.tube(W(0.232, T + 0.15, Z), W(0.225, T - 0.12, Z - 0.02), 0.006, CORD, 3);                        // the belt
    k.tube(W(0.3, T, -0.42), W(0.3, T + 0.42, -0.42), 0.006, M.chrome, 3); k.tube(W(0.24, T + 0.41, -0.42), W(0.33, T + 0.41, -0.42), 0.004, M.chrome, 3);   // two cones on the thread stand, thread to the head
    for (const [q, y] of [[0, 0.01], [1, 0.19]]) P.pcyl(k, f, 0.3 + (q ? 0.034 : -0.034), T + y, -0.42, 0.036, 0.135, tint(M.fabricCamel, ['#e8e0cc', '#a8483c', '#3f6673', '#c2963e'][Math.floor(R(q + 1) * 4)]), 8, { r1: 0.017, occlude: false });
    k.tube(W(0.27, T + 0.41, -0.42), W(-0.1, T + 0.287, Z), 0.0011, tint(M.paper, '#e8e0cc'), 3);
    if (seed % 2) { k.tube(W(0.38, T, -0.3), W(0.36, T + 0.36, -0.34), 0.007, STEEL, 4); k.tube(W(0.36, T + 0.36, -0.34), W(-0.06, T + 0.41, -0.27), 0.007, STEEL, 4); P.pcyl(k, f, -0.08, T + 0.33, -0.27, 0.055, 0.08, STEEL, 9, { r1: 0.03, occlude: false }); }
    P.pcyl(k, f, -0.29, T, -0.4, 0.045, 0.012, tint(M.chrome, '#8a8a84'), 8, { occlude: false }); P.pbox(k, f, 0.33, T, -0.13, 0.36, T + 0.006, -0.02, M.chrome, { occlude: false });   // a pin dish, the snips
  }
  // under the bench: the clutch motor on its bracket, the treadle and its rod
  if (k.low) P.pbox(k, f, 0.08, 0.54, -0.4, 0.28, 0.722, -0.2, BLACK, { occlude: false }); else { k.tube(W(0.04, 0.61, -0.3), W(0.2, 0.61, -0.3), 0.085, BLACK, 9); k.tube(W(0.2, 0.61, -0.3), W(0.24, 0.61, -0.3), 0.055, STEEL, 9); P.pbox(k, f, 0.06, 0.66, -0.36, 0.18, 0.722, -0.24, BLACK, { occlude: false }); k.tube(W(0.12, 0.05, -0.2), W(0.14, 0.56, -0.26), 0.006, STEEL, 3); }
  P.pbox(k, f, -0.18, 0.03, -0.36, 0.18, 0.055, -0.08, STEEL, { occlude: false }); if (!k.low) P.pbox(k, f, -0.2, 0, -0.24, 0.2, 0.03, -0.2, BLACK, { occlude: false }); else P.pbox(k, f, -0.18, 0, -0.24, 0.18, 0.03, -0.2, BLACK, { occlude: false });
  // the work: a dress panel running from under the needle across the bench and over the edge in folds
  const sl = -0.3 - R(3) * 0.1, wd = 0.27 + R(4) * 0.1, dr = 0.2 + R(5) * 0.2, nu = k.low ? 3 : 7, prof: [number, number][] = [[-0.36, 0.013], [-0.26, 0.014], [-0.1, 0.017], [-0.008, 0.018], [0.018, 0.0], [0.026, -dr * 0.5], [0.022, -dr]];
  k.surface(nu, prof.length - 1, (i, j) => { const u = i / nu, [lz, dy] = prof[j], fold = Math.sin(i * 2.1 + seed) * (j > 3 ? 0.013 : 0.0), ruck = j > 0 && j < 4 ? Math.max(0, Math.sin(i * 2.7 + j * 1.9 + seed)) * 0.017 : 0; return W(sl + wd * u + (j > 3 ? (u - 0.5) * 0.03 * (j - 3) : 0) + (R(j + 20) - 0.5) * 0.03, T + dy + ruck - (j === 6 ? R(i + 30) * 0.05 : 0), lz + fold + (j > 3 ? 0.008 : 0)); }, W(0, 4, 3), cloth);
  if (R(6) < 0.82) bundle(k, ...(W(-0.44, T, -0.27 + R(8) * 0.04) as V3), yaw + (R(7) - 0.5) * 0.35, 0.21, 0.3, 0.035 + R(5) * 0.07, R(9) < 0.8 ? cloth : tint(M.paper, '#d8cfb4'), seed);
}

/** a carton with its flaps up, or a canvas basket on a wire frame, heaped with sewn pieces */
function workBin(k: Kit, x: number, z: number, yaw: number, cloth: Mat, seed: number) {
  const W = at3(x, z, yaw), box = seed % 2 === 0, m = box ? tint(M.paper, '#9c7c4c') : tint(M.fabricCamel, '#8f8468'), h = box ? 0.4 : 0.5, a = 0.2, b = 0.25;
  k.collider({ c: [x, h / 2, z], h: [a, h / 2, b], yaw, cover: true });
  const rect = (s: number, y: number): V3[] => [W(-a * s, y, -b * s), W(-a * s, y, b * s), W(a * s, y, b * s), W(a * s, y, -b * s)];
  k.loft([rect(box ? 1 : 0.86, box || k.low ? 0 : 0.08), rect(1, h)], m, { flip: false });
  if (box) for (const [p, q, ox, oz] of [[0, 1, -1, 0], [2, 3, 1, 0], [1, 2, 0, 1], [3, 0, 0, -1]]) { const c = rect(1, h), P0 = c[p], P1 = c[q], out = W(ox * 0.11, h + 0.05 - (seed % 3) * 0.05, oz * 0.11), o = W(0, h, 0), d: V3 = [out[0] - o[0], out[1] - o[1], out[2] - o[2]]; for (const s of [1, -1]) k.quad(P0, [P1[0] - P0[0], 0, P1[2] - P0[2]], d, [-d[0] * 0.4 * s, s, -d[2] * 0.4 * s], tint(M.paper, '#b0905c'), { tess: 99 }); }
  else if (!k.low) { const c = rect(1.02, h), g = rect(0.9, 0.06); for (let q = 0; q < 4; q++) { k.tube(c[q], c[(q + 1) % 4], 0.008, STEEL, 3); k.tube(g[q], c[q], 0.007, STEEL, 3); const w = g[q]; k.cyl(w[0], 0, w[2], 0.025, 0.05, BLACK, 6); } }
  bundle(k, x, h - 0.1, z, yaw, a * 1.88, b * 1.88, 0.2, cloth, seed + 3, true);
}
function racks(k: Kit, x: number, z: number, yaw: number, n: number) { k.asArch(() => { for (let q = 0; q < n; q++) P.rollingRack(k, { x: x + Math.cos(yaw) * q * 1.75, z: z - Math.sin(yaw) * q * 1.75, yaw: yaw + (h2(q, x) - 0.5) * 0.12 }, 1.5, 0.9); }); }

/** A cutting table along z: a maple top on trestles, the lay (forty plies spread in two colors, ends uneven) under a brown-paper marker traced
 *  with the pattern pieces, the straight knife standing in it, a second lay half cut into blocks, bolts on the spreading rack at the end. */
function cutTable(k: Kit, x: number, z: number, len: number, t: number) {
  const T = 0.92, w = 0.74, TOP = tint(M.wood, '#a47e4c', { wear: 0.8 }), LEG = tint(M.wood, '#6a4e30'), PAPER = tint(M.paper, '#b89a68'), INK = tint(M.paper, '#4a3a5a'), R = (n: number) => h2(t * 9.1 + 2, n), e = 0.0012;
  k.box(x - w, T - 0.055, z, x + w, T, z + len, TOP, { collide: 'cover' }); k.box(x - w + 0.05, T - 0.16, z + 0.1, x - w + 0.08, T - 0.055, z + len - 0.1, LEG, { occlude: false }); k.box(x + w - 0.08, T - 0.16, z + 0.1, x + w - 0.05, T - 0.055, z + len - 0.1, LEG, { occlude: false });
  for (let q = 0, n = Math.max(3, Math.round(len / 1.7)); q < n; q++) { const lz = z + 0.25 + q * (len - 0.5) / (n - 1); for (const s of [-1, 1]) k.tube([x + s * (w - 0.04), 0, lz], [x + s * (w - 0.17), T - 0.06, lz], 0.036, LEG, 4); k.box(x - w + 0.14, 0.3, lz - 0.03, x + w - 0.14, 0.38, lz + 0.03, LEG, { occlude: false }); }
  k.box(x - w + 0.12, 0.38, z + 0.3, x + w - 0.12, 0.4, z + len - 0.3, LEG, { occlude: false }); for (let q = 0; q < (k.low ? 3 : 7); q++) bundle(k, x - 0.25 + R(q + 50) * 0.5, 0.4, z + 0.7 + q * (len - 1.4) / 7, R(q + 60) * 0.6, 0.4, 0.34, 0.1 + R(q + 70) * 0.14, CLOTH[q % 3], q + 90 + t);   // the shelf under it, stacked with cut work
  // a lay: bands of plies, each band's edges wandering a little
  const lay = (z0: number, z1: number, hw: number, h: number, cols: Mat[], seed: number) => { const n = k.low ? 2 : 5, st = h / n, m = k.low ? 3 : 7; for (let q = 0; q < n; q++) { const ed = (i: number, s: number): V3 => [x + s * (hw + (h2(seed + q, i * 2 + s) - 0.5) * 0.022), T + q * st, z0 + (z1 - z0) * i / m + (i === 0 || i === m ? (h2(seed + q, i + s * 3) - 0.5) * 0.05 : 0)], loop: V3[] = []; for (let i = 0; i <= m; i++) loop.push(ed(i, 1)); for (let i = m; i >= 0; i--) loop.push(ed(i, -1)); loop.reverse();
      const up = (y: number, s: number) => loop.map((p) => [x + (p[0] - x) * s, y, (z0 + z1) / 2 + (p[2] - (z0 + z1) / 2) * s] as V3), c = cols[q % cols.length], mm = tint(c, c.c.map((v) => v * (0.86 + h2(seed, q) * 0.28)) as V3); k.loft([up(T + q * st, 1), up(T + (q + 0.94) * st, 1)], mm); }
    k.box(x - hw + 0.006, T + h - 0.002, z0 + 0.02, x + hw - 0.006, T + h, z1 - 0.02, cols[0], { occlude: false }); };
  const flat = (cx: number, y: number, cz: number, pts: [number, number][], m: Mat, yaw = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), g: number[] = []; for (const [a, b] of pts) g.push(cx + a * c + b * s, cz - a * s + b * c); k.polyFloor(g, y, m); };
  const PIECES: [number, number][][] = [[[-0.14, -0.3], [0.14, -0.3], [0.2, 0.3], [-0.2, 0.3]], [[-0.1, -0.2], [0.02, -0.24], [0.13, -0.12], [0.12, 0.2], [-0.12, 0.2]], [[-0.13, -0.1], [0, -0.17], [0.13, -0.1], [0.09, 0.19], [-0.09, 0.19]], [[-0.16, -0.04], [0.16, -0.05], [0.16, 0.05], [-0.16, 0.04]]];
  const l0 = z + 0.35, l1 = z + len * 0.56, h = 0.085; lay(l0, l1, 0.6, h, [CLOTH[t ? 1 : 0], CLOTH[2], CLOTH[t ? 1 : 0]], 3 + t);
  k.box(x - 0.585, T + h, l0 + 0.06, x + 0.585, T + h + e, l1 - 0.05, PAPER, { occlude: false }); k.tube([x - 0.58, T + h + 0.03, l1 - 0.06], [x + 0.58, T + h + 0.03, l1 - 0.03], 0.03, PAPER, 9);   // the marker, its end still rolled
  if (!k.low) for (let q = 0, zz = l0 + 0.42; zz < l1 - 0.45; q++, zz += 0.62) for (const s of [-1, 0, 1]) { const p = PIECES[(q * 3 + s + 4) % 4], cx = x + s * 0.38, yw = (R(q * 3 + s + 80) - 0.5) * 0.3 + (q % 2 ? Math.PI : 0); flat(cx, T + h + e * 2, zz, p, INK, yw); flat(cx, T + h + e * 3, zz, p.map(([a, b]) => [a * 0.955, b * 0.97] as [number, number]), tint(M.paper, '#bc9e6c'), yw); }   // traced pattern pieces
  // the straight knife: base plate on rollers, blade, standard, motor, handle
  { const kx = x + 0.2, kz = l1 - 0.52, y = T + h; k.box(kx - 0.05, y, kz - 0.09, kx + 0.05, y + 0.008, kz + 0.09, tint(M.chrome, '#9a9c98'), { occlude: false }); k.box(kx - 0.012, y, kz - 0.02, kx + 0.012, y + 0.2, kz + 0.02, tint(M.chrome, '#8a8c88'), { occlude: false }); k.box(kx - 0.002, y + 0.002, kz - 0.045, kx + 0.002, y + 0.2, kz - 0.02, M.chrome, { occlude: false }); k.tube([kx - 0.07, y + 0.26, kz], [kx + 0.07, y + 0.26, kz], 0.062, IRON, 12); k.cyl(kx, y + 0.31, kz, 0.018, 0.09, BLACK, 8); k.tube([kx, y + 0.27, kz + 0.05], [kx, y + 0.24, kz + 0.17], 0.013, BLACK, 6); k.tube([kx, y + 0.33, kz], [x + 0.45, 1.75, kz + 0.2], 0.006, CORD, 3); k.tube([x + 0.45, 1.75, kz + 0.2], [x + 0.45, 2.7, kz + 0.2], 0.006, CORD, 3); }
  // past it: blocks already cut, squared into piles, then the open table with shears, chalk, weights, and the bolts waiting on a rod
  for (let q = 0; q < (k.low ? 3 : 7); q++) bundle(k, x - 0.42 + (q % 3) * 0.4 + (R(q) - 0.5) * 0.08, T, l1 + 0.42 + Math.floor(q / 3) * 0.5, (R(q + 9) - 0.5) * 0.5, 0.3, 0.38, 0.05 + R(q + 20) * 0.07, CLOTH[(q + t) % 3], q + 20 * t);
  if (!k.low) { const sz = Math.min(z + len - 0.75, l1 + 1.75); for (const s of [-1, 1]) { k.tube([x + s * 0.012, T + 0.012, sz], [x - s * 0.03, T + 0.012, sz + 0.17], 0.006, M.chrome, 4); k.tube([x + s * 0.012, T + 0.012, sz], [x + s * 0.03, T + 0.014, sz - 0.12], 0.009, BLACK, 5); } for (const [a, b] of [[0.3, 0.1], [-0.32, -0.02], [0.42, -0.2]]) k.cyl(x + a, T, sz + b, 0.04, 0.035, tint(M.steel, '#4a4c4a'), 10); flat(x - 0.2, T + 0.004, sz - 0.2, [[-0.03, -0.02], [0.03, -0.02], [0.03, 0.02], [-0.03, 0.02]], M.enamelWhite, 0.4); }
  { const bz = z + len - 0.3; for (const s of [-1, 1]) k.tube([x + s * 0.7, T, bz], [x + s * 0.7, T + 0.42, bz], 0.014, STEEL, 5); k.tube([x - 0.72, T + 0.36, bz], [x + 0.72, T + 0.36, bz], 0.011, STEEL, 6); k.tube([x - 0.6, T + 0.36, bz], [x + 0.6, T + 0.36, bz], 0.12, CLOTH[t ? 0 : 1], k.low ? 8 : 16); for (const s of [-1, 1]) k.tube([x + s * 0.6, T + 0.36, bz], [x + s * 0.635, T + 0.36, bz], 0.045, tint(M.paper, '#9c7c4c'), 8);
    k.surface(6, 4, (i, j) => [x - 0.58 + i * 0.193, T + 0.36 - j * 0.085 - (j === 4 ? 0.015 : 0), bz - 0.121 - j * 0.004 - Math.sin(i * 2.2 + j) * 0.006 * j - (j > 3 ? 0.12 : 0)], [x, 1.5, bz - 3], CLOTH[t ? 0 : 1]); }
}

/** The street hall of a loft building at work: beams on two iron columns, the directory and mailboxes, the week's goods waiting for
 *  the freight car on trucks, racks and pallets, the starter's desk with his bell board, the scale, notices, a worn track to the car. */
/** a skid of taped cartons, `n` layers high, no two layers laid alike, a tag on some */
function skid(k: Kit, x: number, z: number, yaw: number, n: number, seed: number) {
  const f = { x, z, yaw }, C = ['#a58155', '#b08d5e', '#98764c', '#ad8a62']; D.pallet(k, x, 0, z, yaw);
  let y = 0.135; for (let l = 0; l < n; l++) { const h = 0.3 + h2(seed, l) * 0.12, cols = l % 2 ? 2 : 3, rows = l % 2 ? 3 : 2, w = 1.06 / cols, d = 0.9 / rows;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { if (l === n - 1 && h2(seed + c, r + 7) < 0.34) continue; const t = h2(seed * 3 + l, c * 5 + r), [wx, wz] = P.toWorld(f, -0.53 + w * (c + 0.5) + (t - 0.5) * 0.02, -0.45 + d * (r + 0.5)), a = yaw + (t - 0.5) * 0.07, m = tint(M.paper, C[Math.floor(t * 4)]);
      k.obox(wx, y + h / 2, wz, w / 2 - 0.008, h / 2 - 0.002, d / 2 - 0.008, a, m, { occlude: false }); k.obox(wx, y + h / 2, wz, w / 2 - 0.0065, h / 2 - 0.0005, 0.028, a, tint(M.paper, '#c4a878'), { occlude: false }); if (t > 0.45 && !k.low) k.obox(wx, y + h * 0.55, wz, 0.07, 0.045, d / 2 - 0.0055, a, tint(M.paper, t > 0.75 ? '#e4dcc4' : '#c86a4a'), { occlude: false }); }
    y += h; }
  k.collider({ c: [x, y / 2, z], h: [0.55, y / 2, 0.48], yaw, cover: true });
}
function hallDress(k: Kit, x0: number, X1: number, zl: number, door: number, ex: number, sx: number, H: number) {
  const D0 = zl - WALL_T, bz = [WALL_T + D0 * 0.36, WALL_T + D0 * 0.7], cxs = [x0 + (X1 - x0) * 0.24, X1 - (X1 - x0) * 0.24], BEAM = tint(M.ceilingPlaster, '#b6ae98', { wear: 0.8 }), OAK = tint(M.wood, '#76552f', { wear: 0.8 });
  for (const z of bz) { k.box(x0, H - 0.3, z - 0.15, X1, H, z + 0.15, BEAM, { occlude: false }); for (const x of cxs) { k.cyl(x, 0, z, 0.13, H - 0.3, PAINT, 14, { collide: true }); k.cyl(x, 0, z, 0.136, 1.3, PAINT_D, 14, { occlude: false, top: false }); k.cyl(x, 0, z, 0.19, 0.09, PAINT_D, 14, { occlude: false }); k.cyl(x, H - 0.52, z, 0.14, 0.22, PAINT, 14, { r1: 0.26, occlude: false }); for (const y of [0.35, 0.62]) k.cyl(x, y, z, 0.1385, 0.1, tint(M.paintGrey, '#b08a2e'), 14, { occlude: false, top: false }); } }   // hand-truck height: painted yellow, knocked about
  // right wall: the directory in its glazed frame, a bank of mailboxes, the fire hose, a radiator by the door
  const wx = X1, card = (y: number, z: number, w: number, h: number, art: string, text: string) => { k.artSlot('notice', wx - 0.02, y, z, w, h, -1, 0, undefined, undefined, art); k.art[k.art.length - 1].text = text; };
  { const z = WALL_T + 1.5; k.box(wx - 0.05, 0.98, z - 0.5, wx, 2.12, z + 0.5, OAK, { occlude: false }); k.box(wx - 0.052, 1.03, z - 0.45, wx - 0.05, 2.07, z + 0.45, BLACK, { occlude: false }); k.artSlot('sign', wx - 0.056, 1.55, z, 0.86, 1.0, -1, 0, undefined, undefined, 'int.feld.directory'); k.art[k.art.length - 1].text = '3 REGAL BUTTON|5 M & S TRIM|7 KAY-LOU SPORT|9 FELD FROCKS|12 ACE PLEATING'; k.box(wx - 0.12, 2.16, z - 0.4, wx, 2.22, z + 0.4, STEEL, { occlude: false }); k.light(wx - 0.3, 2.05, z, P.TUNGSTEN, 0.7, 'bulb', undefined, undefined, true);
    P.mailboxes(k, { x: wx - 0.02, z: z + 1.7, yaw: Math.PI / 2 }, 6, 3); P.radiator(k, { x: x0 + 1.4, z: WALL_T + 0.14, yaw: Math.PI }, 1.1); card(1.65, z + 2.95, 0.5, 0.62, 'int.feld.notice', 'FREIGHT CAR|8 TO 12  1 TO 5:30|NO PASSENGERS|WITH GOODS'); card(1.7, z + 3.65, 0.42, 0.32, 'int.feld.notice', 'SALESMEN|USE STAIR'); card(2.35, z + 3.6, 0.9, 0.3, 'int.feld.notice', 'NO LOITERING|IN HALLWAY'); }
  k.box(wx - 0.16, 1.0, bz[1] - 0.32, wx, 1.75, bz[1] + 0.32, tint(M.paintRed, '#93281c'), { occlude: false }); k.box(wx - 0.165, 1.08, bz[1] - 0.24, wx - 0.16, 1.67, bz[1] + 0.24, tint(M.glass, '#3a3a36'), { occlude: false });
  // the starter's desk by the car, his chair, the annunciator, a lamp, the time sheets
  { const dx = Math.max(x0 + 0.75, ex - 2.6), dz = zl - 1.05; P.desk(k, { x: dx, z: dz, yaw: Math.PI }, 1.15, 0.6, OAK, false); shopChair(k, dx + 0.1, zl - 0.45, 0.2, tint(M.wood, '#6e4a2c'), { seed: 5, cushion: tint(M.fabricCamel, '#7a4a3a') });
    k.box(dx - 0.42, 1.35, zl - 0.07, dx + 0.42, 2.0, zl, OAK, { occlude: false }); for (let q = 0; q < 12; q++) { const px = dx - 0.3 + (q % 4) * 0.2, py = 1.86 - Math.floor(q / 4) * 0.18; k.box(px - 0.06, py - 0.055, zl - 0.075, px + 0.06, py + 0.055, zl - 0.07, tint(M.paper, q === 8 ? '#d8a848' : '#ded4b8'), { occlude: false }); k.box(px - 0.012, py - 0.03, zl - 0.08, px + 0.012, py + 0.02, zl - 0.075, BLACK, { occlude: false }); }
    k.cyl(dx - 0.4, 0.75, dz + 0.05, 0.07, 0.02, BLACK, 10); k.tube([dx - 0.4, 0.77, dz + 0.05], [dx - 0.36, 1.1, dz], 0.008, STEEL, 4); k.cyl(dx - 0.32, 1.06, dz - 0.03, 0.09, 0.08, tint(M.enamelGreen, '#2f5a40'), 10, { r1: 0.04 }); k.light(dx - 0.3, 1.02, dz - 0.05, P.TUNGSTEN, 0.7, 'shade', undefined, undefined, true); D.paperStacks(k, dx + 0.1, 0.75, dz, 3); k.box(dx + 0.36, 0.75, dz - 0.08, dx + 0.54, 0.85, dz + 0.1, BLACK, { occlude: false }); }
  // left wall: goods for the car, in the order they came: bolts on a truck, cartons, dresses on racks, a skid of boxed trim, the scale
  const lx = x0 + 0.05; const ql = Math.min(3.2, bz[1] - WALL_T - 2.0); D.cartonQueue(k, { x: lx, z: bz[1] + 0.9 + ql, yaw: Math.PI / 2 }, ql); D.platformScale(k, { x: x0 + 0.75, z: WALL_T + 2.2, yaw: -Math.PI / 2 });
  for (const [x, z, y] of [[x0 + 2.15, bz[1] + 1.5, 0.1], [x0 + 1.95, bz[0] + 0.7, 1.45], [X1 - 1.5, bz[1] - 1.2, Math.PI / 2 + 0.12]] as [number, number, number][]) if (Math.abs(x - door) > 1.35) racks(k, x - Math.cos(y) * 0.75, z + Math.sin(y) * 0.75, y, 1);
  if (Math.abs(x0 + 2.3 - door) > 1.2) D.boltCart(k, { x: x0 + 2.2, z: bz[0] - 1.0, yaw: 1.35 }); D.pallet(k, X1 - 1.0, 0, bz[1] + 1.3, 0.08); D.handTruck(k, { x: X1 - 0.75, z: bz[0] + 1.9, yaw: Math.PI / 2 + 0.2 }); workBin(k, X1 - 0.75, bz[0] - 0.2, 0.2, CLOTH[0], 7); workBin(k, X1 - 1.3, bz[0] + 0.15, -0.3, CLOTH[2], 6);
  // paper bags and wrapping on a roll, a broom, a sand bucket; the track the trucks have worn to the car
  k.tube([x0 + 0.2, 1.15, WALL_T + 0.5], [x0 + 0.2, 1.15, WALL_T + 1.15], 0.13, tint(M.paper, '#a98c5e'), 12); for (const z of [WALL_T + 0.45, WALL_T + 1.2]) k.box(x0, 1.08, z - 0.015, x0 + 0.26, 1.22, z + 0.015, STEEL, { occlude: false });
  wornLane(k, door, WALL_T + 0.2, ex, zl - 0.2, 0.7, 0);
  // goods waiting on the floor either side of the truck lane: skids of taped cartons, a second cart of bolts
  skid(k, x0 + (X1 - x0) * 0.24 + 1.0, bz[1] - 1.05, 0.06, 3, 11); skid(k, X1 - (X1 - x0) * 0.24 - 0.62, bz[0] + 1.15, -0.09, 4, 12); skid(k, x0 + (X1 - x0) * 0.24 + 0.95, bz[1] + 0.95, 1.5, 2, 13); D.boltCart(k, { x: X1 - (X1 - x0) * 0.24 - 0.35, z: bz[1] - 0.25, yaw: 1.62 });
  // the time clock between its two racks of cards, IN and OUT
  { const z = WALL_T + 6.35, R = (d0: number, d1: number, y0: number, y1: number, a0: number, a1: number, m: Mat) => k.box(wx - d1, y0, z + a0, wx - d0, y1, z + a1, m, { occlude: false });
    R(0, 0.2, 1.12, 1.62, -0.17, 0.17, tint(M.paintGrey, '#5e6a62', { wear: 0.5 })); R(0.2, 0.204, 1.36, 1.58, -0.11, 0.11, tint(M.paper, '#e6dfc8')); k.tube([wx - 0.206, 1.47, z], [wx - 0.206, 1.545, z + 0.012], 0.004, BLACK, 3); k.tube([wx - 0.206, 1.47, z], [wx - 0.206, 1.45, z + 0.05], 0.005, BLACK, 3); R(0.16, 0.24, 1.17, 1.21, -0.06, 0.06, BLACK); R(0.2, 0.235, 1.26, 1.3, 0.09, 0.13, tint(M.chrome, '#b0a890'));
    for (const e of [-0.62, 0.62]) { R(0, 0.03, 0.98, 1.92, e - 0.3, e + 0.3, OAK); for (let c = 0; c < 4; c++) for (let r = 0; r < 9; r++) { const y = 1.03 + r * 0.095, t = h2(c + (e > 0 ? 40 : 0), r); R(0.03, 0.045, y - 0.008, y, e - 0.27 + c * 0.14, e - 0.15 + c * 0.14, tint(M.steel, '#6c6a60')); if (t > 0.22) R(0.032, 0.038, y, y + 0.05 + t * 0.03, e - 0.265 + c * 0.14, e - 0.155 + c * 0.14, tint(M.paper, t > 0.8 ? '#d8b878' : '#e4d9bc')); } }
    card(2.02, z - 0.62, 0.3, 0.1, 'int.feld.notice', 'IN'); card(2.02, z + 0.62, 0.3, 0.1, 'int.feld.notice', 'OUT'); }
  // the day man's chair inside the door, his paper, his can of ash
  { const cx = X1 - 1.15, cz = WALL_T + 0.75; shopChair(k, cx, cz, 0.7, tint(M.wood, '#7a5232'), { seed: 9, cushion: tint(M.fabricCamel, '#5a6a4a') }); k.obox(cx + 0.02, 0.535, cz, 0.15, 0.012, 0.11, 0.5, tint(M.newsprint, '#cfc7b2'), { occlude: false }); k.cyl(cx - 0.42, 0, cz + 0.1, 0.075, 0.17, tint(M.paintRed, '#8a3a26'), 12, { top: false }); k.cyl(cx - 0.42, 0.12, cz + 0.1, 0.07, 0.01, tint(M.concrete, '#8a8478'), 10); }
  // lint and thread swept off the trucks' lane, and the push broom left standing over it
  { const px = X1 - (X1 - x0) * 0.24 - 0.5, pz = bz[1] + 1.5; for (let q = 0; q < (k.low ? 14 : 46); q++) { const t = h2(q, 31) * 6.28, r = Math.sqrt(h2(q, 32)) * 0.42, y = 0.004 + (0.42 - r) * 0.12 * h2(q, 33); k.obox(px + Math.cos(t) * r * 1.3, y + 0.008, pz + Math.sin(t) * r, 0.02 + h2(q, 34) * 0.045, 0.005 + h2(q, 35) * 0.008, 0.008 + h2(q, 36) * 0.02, h2(q, 37) * 6, CLOTH[q % CLOTH.length], { occlude: false }); }
    k.bbox(px, 0.02, pz, 0.36, 0.045, 0.24, 0.3, tint(M.fur, '#8a857a'), 0.03, { occlude: false }); k.obox(px + 0.62, 0.05, pz - 0.1, 0.06, 0.045, 0.3, 0.2, tint(M.fur, '#3a3026'), { occlude: false }); k.obox(px + 0.62, 0.11, pz - 0.1, 0.045, 0.02, 0.3, 0.2, tint(M.wood, '#a87c48'), { occlude: false }); k.tube([px + 0.62, 0.12, pz - 0.1], [X1 - (X1 - x0) * 0.24 + 0.1, 1.45, bz[1] + 0.12], 0.014, tint(M.wood, '#b08a56'), 5); }
  grime(k, [x0 + 0.012, 0.95, WALL_T + 0.05], [0, 0, D0 - 0.1], [0, -0.95, 0], [1, 0, 0]); grime(k, [X1 - 0.012, 0.95, WALL_T + 0.05], [0, 0, D0 - 0.1], [0, -0.95, 0], [-1, 0, 0]); grime(k, [x0 + 0.8, 0.004, WALL_T + 0.05], [0, 0, D0 - 0.1], [-0.78, 0, 0], [0, 1, 0]); grime(k, [X1 - 0.8, 0.004, WALL_T + 0.05], [0, 0, D0 - 0.1], [0.78, 0, 0], [0, 1, 0]); void sx;
}

export function genFeldLoft(c: GenCtx) {
  const { k, unit: u } = c, L = towerLayout(u, c.b), x0 = PARTY, X1 = u.w - PARTY, zl = L.zs - 0.15, H0 = 3.6;
  // ---------------------------------------------------------------- street hall
  const hall = k.cell('feld_hall', [x0, 0, WALL_T, X1, H0, zl], 0);
  coreFacade(c, hall, { ...L, fh: H0 }, WALL, M.steel, STEEL, false);
  coarse(k, 2.2, () => k.room(x0, WALL_T, X1, zl, 0, H0, { floor: tint(M.concrete, '#8d8678', { wear: 0.8 }), wall: WALL, ceiling: tint(M.ceilingPlaster, '#c4bca6', { wear: 0.8 }) }, {}, { skip: ['z0', 'z1'], dado: DADO }));
  k.wall(L.x0, zl, x0, zl, 0, H0, WALL, 1);
  const ex = Math.max(x0 + 1.2, L.x0 - 1.6), f = Math.min(FLOOR, L.floors - 1);
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.6, 2.4, STEEL, true);
  k.elevator('freight', ex, zl + 1.0, [0, f * L.fh], { w: 2.0, d: 1.9, yaw: 0, labels: ['L', `${f + 1}`], panel: tint(M.steel, '#5a5a52') });
  const stairs = coarse(k, 2.2, () => stairTower(c, L, hall, [f], WALL));
  k.use(hall);
  k.at(0, () => {
    hallDress(k, x0, X1, zl, u.door.t, ex, L.x0, H0);
  });
  D.ceilingPipes(k, x0, WALL_T, X1, zl, H0); D.litter(k, x0 + 0.4, WALL_T + 0.4, X1 - 0.4, zl - 0.4, 0, 16);
  for (let z = WALL_T + 1.8; z < zl - 0.6; z += 2.9) for (const x of [x0 + (X1 - x0) * 0.27, X1 - (X1 - x0) * 0.27]) P.fluorescent(k, x, z, H0 - 0.05, 1.22, 2.7, 0);
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, 'the loft building on W 37th St');
  // ---------------------------------------------------------------- the ninth floor
  const y0 = f * L.fh, H = L.fh - 0.25;
  const rc = fitRect(c.ring, [x0, WALL_T, X1, zl], [x0 - 8.8, WALL_T, X1, zl], [], 0.3), a = Math.min(x0, rc[0] < X1 ? rc[0] : x0), W = X1 - a;
  const loft = k.cell('feld_loft', [a, y0, WALL_T, X1, y0 + H, zl], f); k.unitOf(loft, 'interior.feld_loft'); k.fillOf(loft, 0.55, 5).lampDayOf(loft, 0.34); k.use(loft);
  const [wy0, wy1] = floorWindowY(c, f), sill = Math.max(y0 + 0.75, wy0), head = Math.min(y0 + H - 0.25, wy1);
  const wins = bayWindowSpans(c, a, X1), wo: Opening[] = wins.map(([s, e]) => ({ s0: s - a, s1: e - a, y0: sill, y1: head, depth: 0.3 }));
  k.box(a, y0 - 0.25, WALL_T, X1, y0, zl, M.concrete, { collide: true, faces: 0b000100 });
  k.room(a, WALL_T, X1, zl, y0, y0 + H, { floor: tint(M.planksWorn, '#6a5238', { wear: 0.95, p: 1.057 }), wall: WALL, ceiling: tint(M.tin, '#b9b09a', { wear: 0.9 }) }, { z0: wo }, { skip: ['z1'], dado: DADO });
  k.wall(L.x0, zl, a, zl, y0, y0 + H, WALL, 1, [], { collide: true });
  k.portalRect(stairs[f], loft, L.x0 + 0.2, zl, L.x0 + 1.1, zl, y0, y0 + 2.1);
  for (const [s, e] of wins) {
    k.portalRect(loft, -1, s, WALL_T, e, WALL_T, sill, head); k.light((s + e) / 2, (sill + head) / 2, WALL_T + 0.5, [0.86, 0.93, 1.0], 2.4, 'window'); k.box(s, sill, WALL_T - 0.02, e, head, WALL_T - 0.01, M.pane, { glass: true, occlude: false });
    k.box(s - 0.06, sill - 0.05, WALL_T, e + 0.06, sill, WALL_T + 0.14, tint(M.wood, '#7a725c'), { occlude: false });
    const m = (sill + head) / 2; k.box(s, m - 0.025, WALL_T - 0.04, e, m + 0.025, WALL_T + 0.01, PAINT_D, { occlude: false }); k.box((s + e) / 2 - 0.02, sill, WALL_T - 0.04, (s + e) / 2 + 0.02, head, WALL_T + 0.01, PAINT_D, { occlude: false });
    k.at(y0, () => P.radiator(k, { x: (s + e) / 2, z: WALL_T + 0.14, yaw: Math.PI }, Math.min(1.1, e - s - 0.1)));
  }
  const cut0 = a + 1.45, cut1 = a + 4.0, cutL = Math.min(7.2, zl - 5.4), sx0 = a + 6.3, N = Math.max(3, Math.floor((X1 - 1.3 - sx0) / 1.3)), sx1 = sx0 + N * 1.3;
  k.at(y0, () => {
    // ---- the cutting tables: a lay of cloth under brown-paper markers, the straight knife, shears, chalk, weights
    for (const [t, x] of [cut0, cut1].entries()) {
      cutTable(k, x, WALL_T + 1.1, cutL, t); }
    for (let q = 0; q < 3; q++) D.scrapBin(k, a + 2.72, WALL_T + 2.2 + q * 2.4);
    D.scraps(k, a + 0.4, WALL_T + 0.8, a + 5.6, WALL_T + cutL + 1.4, 0, k.low ? 20 : 70);
    // the patterns: brown card on hooks down the left wall
    for (let q = 0; q < (k.low ? 7 : 18); q++) { const z = WALL_T + 0.9 + q * (cutL / (k.low ? 7 : 18)), w = 0.12 + h2(q, 1) * 0.12, l = 0.55 + h2(q, 2) * 0.5, off = 0.03 + (q % 3) * 0.018; k.box(a + off, 2.02 - l, z - w, a + off + 0.006, 2.02, z + w, tint(M.paper, ['#a98a5c', '#b5966a', '#94784e'][q % 3]), { occlude: false }); k.tube([a + 0.005, 2.05, z], [a + off + 0.05, 2.03, z], 0.004, STEEL, 4); }
    k.box(a, 2.04, WALL_T + 0.7, a + 0.025, 2.1, WALL_T + 1.1 + cutL, BENCH, { occlude: false });
    // ---- three double rows of machines
    for (let row = 0; row < 3; row++) {
      const z = WALL_T + 2.3 + row * 2.75, cl = CLOTH[row];
      G.bb(k, { x: 0, z: 0, yaw: 0 }, sx0 - 0.1, 0.72, z - 0.62, sx1 + 0.1, 0.77, z + 0.62, BENCH, 0.012, { collide: 'cover' });
      k.box(sx0 - 0.1, 0.77, z - 0.1, sx1 + 0.1, 0.84, z - 0.085, BENCH, { occlude: false }); k.box(sx0 - 0.1, 0.77, z + 0.085, sx1 + 0.1, 0.84, z + 0.1, BENCH, { occlude: false });   // the trough down the middle
      for (let q = 0; q <= N; q++) { const x = sx0 + q * 1.3; for (const s of [-1, 1]) k.box(x - 0.025, 0, z + s * 0.55 - 0.025, x + 0.025, 0.72, z + s * 0.55 + 0.025, IRON, { occlude: false }); k.box(x - 0.02, 0.18, z - 0.55, x + 0.02, 0.22, z + 0.55, IRON, { occlude: false }); }
      for (let q = 0; q < N; q++) for (const s of [-1, 1]) {
        const x = sx0 + 0.65 + q * 1.3, seed = row * 40 + q * 2 + (s > 0 ? 1 : 0), yaw = s > 0 ? 0 : Math.PI, zc = z + s * 1.0 + (h2(seed, 9) - 0.5) * 0.08, cy = yaw + (h2(seed, 8) - 0.5) * 0.3;
        station(k, x, z + s * 0.62, yaw, cl, seed);
        shopChair(k, x, zc, cy, tint(M.wood, ['#6e4a2c', '#8a6a44', '#5c4636', '#7a7f70'][seed % 4]), { seed, cushion: h2(seed, 11) < 0.6 ? tint(M.fabricCamel, ['#8a4a44', '#5a6a78', '#a08a5a', '#6a7a5a'][seed % 4]) : undefined, coat: h2(seed, 12) < 0.35 ? tint(M.fabricCamel, ['#b8a07a', '#6a7a8a', '#8a5a6a'][seed % 3]) : undefined });
        if (q < N - 1 && seed % 3 === 0) { const bx = x + 0.65, bz = z + s * 1.05; workBin(k, bx, bz, h2(seed, 13) * 0.5 - 0.25, cl, seed); }
      }
      D.scraps(k, sx0 - 0.3, z - 1.3, sx1 + 0.3, z + 1.3, 0, k.low ? 10 : 34);
    }
    // ---- the women's things: coats, scarves and bags on a rail by the windows, lunches and a thermos on the shelf over them, a radio at one machine
    if (!k.low) { const xw = X1 - 0.005, z0 = WALL_T + 1.15, L = 2.5, H8 = (q: number, n: number) => h2(q + 300, n), TW = ['#4a3a34', '#7a3f38', '#3d4a58', '#a08a62', '#5a5f44', '#8a6a7a'];
      k.box(xw - 0.022, 1.68, z0, xw, 1.77, z0 + L, tint(M.wood, '#6e4e30'), { occlude: false }); k.box(xw - 0.24, 1.98, z0 - 0.05, xw, 2.005, z0 + L + 0.05, BENCH, { occlude: false }); for (const z of [z0 + 0.15, z0 + L - 0.15]) k.tube([xw - 0.21, 1.98, z], [xw - 0.01, 1.8, z], 0.008, IRON, 5);
      for (let q = 0; q < 8; q++) { const z = z0 + 0.17 + q * 0.31; k.tube([xw - 0.02, 1.725, z], [xw - 0.075, 1.715, z], 0.006, STEEL, 5); k.tube([xw - 0.075, 1.715, z], [xw - 0.085, 1.75, z], 0.006, STEEL, 5); if (q === 3) continue;
        if (q % 4 === 2) { const by = 1.36, m = tint(M.vinylBrown, q === 2 ? '#5a2e20' : '#2c2a28'); k.bbox(xw - 0.075, by, z, 0.05, 0.1, 0.13, 0, m, 0.03, { occlude: false }); for (const s2 of [-1, 1]) k.tube([xw - 0.075, by + 0.08, z + s2 * 0.09], [xw - 0.075, 1.72, z + s2 * 0.008], 0.005, m, 5); k.bbox(xw - 0.127, by + 0.03, z, 0.004, 0.012, 0.02, 0, tint(M.chrome, '#b09a5a'), 0.003, { occlude: false }); continue; }   // a handbag by its straps
        const cl = tint(M.fabricCamel, TW[Math.floor(H8(q, 1) * 6)]), len = 0.78 + H8(q, 2) * 0.22;   // a coat hung by its loop: narrow at the hook, folds that widen downward
        for (const out of [1, 0.25]) k.surface(12, 7, (i, j) => { const u = (i / 12) * 2 - 1, v = j / 7, w = 0.035 + 0.115 * Math.min(1, v * 3.2) + 0.03 * v, f = Math.cos(u * 7 + q * 2.1) * 0.017 * Math.min(1, v * 2); return [xw - 0.02 - out * (0.055 + 0.03 * Math.min(1, v * 3)) * (1 - 0.55 * u * u) - f * out, 1.73 - v * len - Math.abs(u) * 0.05 * (1 - v), z + u * w + Math.sin(v * 3 + q) * 0.012]; }, [xw - 2, 1.3, z], cl);
        for (const sd of [-1, 1]) { const at4 = (v: number): V3 => [xw - 0.085 - 0.03 * Math.sin(v * 2.2), 1.62 - v * 0.55, z + sd * (0.1 + 0.03 * v)]; for (let g = 0; g < 4; g++) k.tube(at4(g / 4), at4((g + 1) / 4), 0.036 - 0.0025 * g, cl, 9); }   // sleeves
        if (H8(q, 3) < 0.45) k.surface(4, 6, (i, j) => { const u = (i / 4) * 2 - 1, v = j / 6; return [xw - 0.115 - Math.cos(u * 3) * 0.008, 1.74 - v * 0.62, z + 0.03 + u * 0.032 + Math.sin(v * 5) * 0.012]; }, [xw - 2, 1.4, z], tint(M.fabricCamel, ['#b8443a', '#d8c06a', '#4f7a8a'][q % 3])); }   // her scarf
      for (let q = 0; q < 5; q++) { const z = z0 + 0.22 + q * 0.42 + H8(q, 5) * 0.08; if (q === 2) { k.cyl(xw - 0.12, 2.005, z, 0.042, 0.2, tint(M.paintRed, '#7a2a22'), 14); k.cyl(xw - 0.12, 2.205, z, 0.036, 0.045, tint(M.chrome, '#b8b2a2'), 14); } else if (q === 4) k.bbox(xw - 0.12, 2.045, z, 0.075, 0.04, 0.11, 0.1, tint(M.enamelGreen, '#4a5a54'), 0.012, { occlude: false }); else { k.bbox(xw - 0.12, 2.085, z, 0.05, 0.08, 0.07, H8(q, 6) - 0.5, tint(M.paper, '#a8875a'), 0.012, { occlude: false }); k.obox(xw - 0.12, 2.175, z, 0.047, 0.016, 0.066, H8(q, 6) - 0.5, tint(M.paper, '#9a7a50'), { occlude: false }); } }   // brown bags, their tops folded over
      { const x = sx0 + 0.65 + 1.3 + 0.52, z = WALL_T + 2.3 + 0.36; k.bbox(x, 0.83, z, 0.095, 0.06, 0.028, 0.35, tint(M.black, '#24211e'), 0.01, { occlude: false }); k.tube([x + 0.07, 0.885, z], [x + 0.16, 1.2, z - 0.03], 0.0022, tint(M.chrome, '#c0bab0'), 4); const c = Math.cos(0.35), s2 = Math.sin(0.35), P2 = (a2: number, y: number, b: number): V3 => [x + a2 * c + b * s2, y, z - a2 * s2 + b * c]; k.tube(P2(-0.035, 0.83, 0.027), P2(-0.035, 0.83, 0.031), 0.04, tint(M.chrome, '#8a857a'), 16); k.tube(P2(0.055, 0.85, 0.027), P2(0.055, 0.85, 0.034), 0.02, tint(M.chrome, '#c8c2b4'), 14); } }
    // ---- power: a bus duct over each row, a cord to every machine pair (the forest of drops in every shop photograph)
    for (let row = 0; row < 3; row++) { const z = WALL_T + 2.3 + row * 2.75; k.box(sx0 - 0.2, 2.66, z - 0.05, sx1 + 0.2, 2.76, z + 0.05, STEEL, { occlude: false }); for (let x = sx0; x <= sx1 + 0.01; x += (sx1 - sx0) / 3) k.tube([x, 2.76, z], [x, H, z], 0.01, STEEL, 4);
      for (let q = 0; q < N; q++) { const x = sx0 + 0.65 + q * 1.3 + 0.3; k.tube([x, 2.66, z], [x + 0.05, 1.7, z + 0.02], 0.007, CORD, 4); k.tube([x + 0.05, 1.7, z + 0.02], [x - 0.02, 0.78, z], 0.007, CORD, 4); } }
    // ---- the pressing corner, bolts, finished racks by the freight door
    D.steamPress(k, { x: a + 4.6, z: zl - 1.15, yaw: 0 }); D.steamPress(k, { x: a + 6.3, z: zl - 1.15, yaw: 0 });
    P.shelves(k, { x: a + 7.4, z: zl - 0.32, yaw: 0 }, 2.4, { h: 1.9, d: 0.55, levels: 3, goods: 'folded' }); D.fabricBolts(k, { x: a + 7.4, z: zl - 0.4, yaw: 0 }, 2.3, 1.95);
    racks(k, a + 10.2, zl - 1.0, 0, 2); D.boltCart(k, { x: a + 5.7, z: zl - 3.0, yaw: 0.2 });
    D.timeClock(k, { x: X1 - 0.02, z: zl - 1.1, yaw: Math.PI / 2 }, false); D.timeCardRack(k, { x: X1 - 0.02, z: zl - 1.8, yaw: Math.PI / 2 }); D.fireBuckets(k, { x: X1 - 0.02, z: zl - 3.6, yaw: Math.PI / 2 }, 3);
    G.wallPayphone(k, { x: X1 - 0.02, z: zl - 2.8, yaw: Math.PI / 2 }, 'the loft payphone');
    for (const [x, z, y] of [[a + 5.75, WALL_T + 1.0, 0.6], [X1 - 0.6, WALL_T + 0.7, -0.5]]) { k.cyl(x, 0, z, 0.2, 0.03, IRON, 12); k.tube([x, 0.03, z], [x, 1.35, z], 0.014, M.chrome, 6); G.bb(k, { x, z, yaw: y }, -0.06, 1.3, -0.02, 0.06, 1.44, 0.16, IRON, 0.03); k.tube([x + Math.sin(y) * -0.02, 1.37, z + 0.0], [x + Math.sin(y) * -0.1, 1.37, z - Math.cos(y) * -0.1], 0.22, tint(M.steel, '#5c605c'), k.low ? 8 : 16); }   // pedestal fans
  });
  // ---- Feld's office: a half-glazed box in the back corner with the ledger, the phone and the unpaid bills
  { const ox = a + 3.4, oz = zl - 3.0, FR = tint(M.paneling, '#6a4e34');
    const seg = (ax: number, az: number, bx: number, bz: number) => { k.box(Math.min(ax, bx) - 0.03, y0, Math.min(az, bz) - 0.03, Math.max(ax, bx) + 0.03, y0 + 1.05, Math.max(az, bz) + 0.03, FR, { collide: true }); k.box(Math.min(ax, bx) - 0.01, y0 + 1.05, Math.min(az, bz) - 0.01, Math.max(ax, bx) + 0.01, y0 + 2.3, Math.max(az, bz) + 0.01, M.glass, { glass: true, occlude: false }); k.box(Math.min(ax, bx) - 0.035, y0 + 2.3, Math.min(az, bz) - 0.035, Math.max(ax, bx) + 0.035, y0 + 2.42, Math.max(az, bz) + 0.035, FR, { occlude: false }); };
    seg(a, oz, ox, oz); seg(ox, oz + 1.1, ox, zl); k.box(ox - 0.035, y0 + 2.3, oz, ox + 0.035, y0 + 2.42, oz + 1.1, FR, { occlude: false });
    for (const [px, pz] of [[ox, oz], [ox, oz + 1.1], [(a + ox) / 2, oz]]) k.box(px - 0.045, y0, pz - 0.045, px + 0.045, y0 + 2.42, pz + 0.045, FR, { occlude: false });
    k.at(y0, () => { P.desk(k, { x: a + 1.5, z: zl - 1.35, yaw: Math.PI }, 1.4, 0.7, M.woodDark); P.chair(k, { x: a + 1.5, z: zl - 0.75, yaw: 0 }, M.woodDark); P.fileCabinet(k, { x: a + 0.35, z: zl - 0.45, yaw: 0 }); P.fileCabinet(k, { x: a + 0.35, z: oz + 0.5, yaw: -Math.PI / 2 }); D.paperStacks(k, a + 1.1, 0.77, zl - 1.65, 4); P.dressForm(k, a + 2.9, zl - 0.45); });
    k.artSlot('calendar', a + 1.9, y0 + 1.7, zl - 0.02, 0.36, 0.5, 0, -1); k.artSlot('sign', a + 1.7, y0 + 1.62, oz - 0.045, 1.5, 0.26, 0, -1, undefined, undefined, 'int.feld.office'); k.art[k.art.length - 1].text = 'FELD FROCKS'; k.marker('prop', a + 1.5, y0 + 0.9, zl - 1.6, "Feld's desk: trucking invoices with a surcharge"); k.light(a + 1.7, y0 + 2.5, zl - 1.5, P.TUNGSTEN, 1.6, 'bulb', undefined, undefined, true); P.pendant(k, a + 1.7, zl - 1.5, y0 + H, 0.7, 1.2); }
  // ---- posts, tubes on chains, pipes, notices, dirt
  for (const x of [a + 5.75, a + 5.75 + (X1 - a - 5.75) / 2]) for (const z of [WALL_T + 3.7, WALL_T + 6.45]) { k.cyl(x, y0, z, 0.11, H, PAINT, 12, { collide: 'cover' }); k.cyl(x, y0 + H - 0.22, z, 0.12, 0.2, PAINT, 12, { r1: 0.24, occlude: false }); k.cyl(x, y0, z, 0.114, 1.2, PAINT_D, 12, { occlude: false }); }
  const tube = (x: number, z: number, yaw: number, fl = 0) => k.asArch(() => { const y = y0 + H - 0.45; P.fluorescent(k, x, z, y, 1.22, 3.0, yaw, fl); for (const s of [-0.45, 0.45]) k.tube([x + Math.cos(yaw) * s, y, z + Math.sin(yaw) * s], [x + Math.cos(yaw) * s, y0 + H, z + Math.sin(yaw) * s], 0.006, STEEL, 4); });   // on chains
  for (let row = 0; row < 3; row++) for (let x = sx0 + 0.9; x < sx1; x += 2.6) tube(x, WALL_T + 2.3 + row * 2.75 + 0.35, 0, row === 1 && x > sx1 - 2.2 ? 1 : 0);
  for (const x of [cut0, cut1]) for (let z = WALL_T + 2.2; z < WALL_T + 1 + cutL; z += 2.7) tube(x, z, Math.PI / 2);
  for (let x = a + 5.2; x < X1 - 1; x += 3.6) P.pendant(k, x, zl - 1.6, y0 + H, 0.8, 1.7);
  D.ceilingPipes(k, a, WALL_T, X1, zl, y0 + H);
  const card = (x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string, text: string) => { k.artSlot('notice', x, y0 + y, z, w, h, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text; };
  card(X1 - 0.025, 2.05, zl - 1.45, 0.62, 0.3, -1, 0, 'int.feld.notice', 'PUNCH YOUR|OWN CARD ONLY'); card(X1 - 0.025, 1.65, zl - 4.5, 0.5, 0.36, -1, 0, 'int.feld.notice', 'NO SMOKING|NO FUMAR|EXIT AISLES CLEAR'); card(a + 9.9, 1.9, zl - 0.02, 0.6, 0.4, 0, -1, 'int.feld.notice', 'UNION SHOP|MEETING THURS 5:30');
  for (const [z, at, up] of [[WALL_T + 0.01, WALL_T, 1], [zl - 0.01, zl, -1]] as [number, number, number][]) { void at; grime(k, [a + 0.05, y0 + 0.7, z], [W - 0.1 - (up < 0 ? X1 - L.x0 : 0), 0, 0], [0, -0.7, 0], [0, 0, up]); }
  for (const [x, n] of [[a + 0.012, 1], [X1 - 0.012, -1]]) { grime(k, [x, y0 + 0.8, WALL_T + 0.05], [0, 0, zl - WALL_T - 0.1], [0, -0.8, 0], [n, 0, 0]); grime(k, [x + n * 0.8, y0 + 0.004, WALL_T + 0.05], [0, 0, zl - WALL_T - 0.1], [-n * 0.78, 0, 0], [0, 1, 0]); }
  // ---------------------------------------------------------------- people (M4 o1, content/scene_staging.json) and the day shift
  k.slot('sam_feld', cut1 + 1.15, y0, WALL_T + cutL * 0.72, -Math.PI / 2);                    // by the cutting table
  const HRS: [string, string] = ['08:00', '17:30'], sit = { pose: 'sit' as const, seat: 0.5, hours: HRS };
  for (let row = 0; row < 3; row++) for (let q = 0; q < N; q++) for (const s of [-1, 1]) {
    const x = sx0 + 0.65 + q * 1.3, z = WALL_T + 2.3 + row * 2.75 + s * 1.0, yaw = s > 0 ? Math.PI : 0, seed = row * 40 + q * 2 + (s > 0 ? 1 : 0);
    if (row === 2 && s > 0 && q === 1) k.slot('carmen_machine', x, y0, z, yaw, { pose: 'sit', seat: 0.5 });   // row three, facing the windows
    else if (h2(seed, 21) < 0.5) k.slot('garment_worker', x, y0, z, yaw, { ...sit, tag: 'sewing' });
  }
  k.slot('dwayne_freight', ex - 1.35, y0, zl - 0.75, Math.PI); k.slot('cutter', cut0 + 1.09, y0, WALL_T + 0.58 + cutL * 0.56, -Math.PI / 2, HRS); k.slot('presser', a + 4.6, y0, zl - 1.72, 0, HRS);   // hands on the straight knife; at the first press
  k.marker('service', cut1 + 1.4, y0, WALL_T + cutL * 0.72, 'Mr. Feld'); k.marker('spawn', L.x0 + 0.65, y0, zl - 1.0, 'Feld Frocks, 9th floor'); k.marker('hide', a + 10.6, y0, zl - 0.55, 'behind the dress racks');
  for (const l of k.lights) if (l.cell === loft && (l.kind === 'tube' || l.kind === 'bulb') && l.color[1] > l.color[0]) l.color = [0.96, 1, 0.78];   // cool white tubes of 1974: greenish yellow beside the daylight
  k.use(hall);
}
