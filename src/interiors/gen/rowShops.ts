/**
 * The shops behind exteriors' row house fronts on W 23rd St (slice.ts row()), built whole rather than dressed over the
 * generic layouts: a hardware store with its drawer wall, nail bins and hung tools (No. 14), and a shoe repair with the
 * finishing line, stitcher and ticketed pairs (No. 16). Shapes read by silhouette; labels are painted cards with generic
 * trade words. Small stock sits in 'near' variants: modelled within ~5 m, left out beyond. Own random streams, no shared rolls.
 */
import { M, tint, type Mat } from '../kit/materials';
import * as P from '../kit/props';
import type { Kit } from '../kit/Kit';
import { type GenCtx, type ShopShell, shopShell, backRoom } from './common';
import { finish, card, useWear, turned, pad, rng, clear } from './sliceHero';

export type V3 = [number, number, number];
/** a wall as a board: a = along it, y = up, o = out into the room */
export type Board = (a: number, y: number, o: number) => V3;
export const side = (x: number, n: number): Board => (a, y, o) => [x + n * o, y, a];
export const back = (z: number): Board => (a, y, o) => [a, y, z - o];
export const OAK = tint(M.wood, '#7a5230', { wear: 0.7 }), OAK_DK = tint(M.woodDark, '#4a2e18', { wear: 0.6 }), HANDLE = tint(M.wood, '#b08850'), STEEL = tint(M.steel, '#8d8f8c'), BLUED = tint(M.steel, '#4c5054'), GALV = tint(M.steel, '#a3a8a6', { wear: 0.6 }), BRASS = tint(M.chrome, '#b09048'), CAST = tint(M.steel, '#3a4a40', { wear: 0.6 }), RED = tint(M.paintRed, '#9a2a1e');
/**
 * How these shops are lit (oversight, 23 Dec: "daylight falls in by day, the lamps carry the evening", "judge by lamp values"):
 * the show window lets in about what a north light does over the first meters, the lamps drop to under half by day (the front is lit
 * from the street, they carry the back), and at night they are as strong as the tubes and bulbs an owner of 1974 would have put up.
 */
export function rowLight(k: Kit, cell: number, lamps: number) { const c = k.cells[cell]; c.win = 3.6; c.lampDay = 0.42; for (const l of k.lights) if (l.cell === cell && l.kind !== 'neon' && l.kind !== 'window') l.intensity *= lamps; }
const BLACKISH = tint(M.black, '#1a1816');
export const NEAR = { lod: 'near' } as const;
export function slab(k: Kit, B: Board, a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, m: Mat, o: Parameters<Kit['box']>[7] = { occlude: false }) { const p = B(a0, y0, o0), q = B(a1, y1, o1); k.box(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), m, o); }
/** a flat face on the board, `o` out (four vertices: labels, samples, small ware) */
export function leaf(k: Kit, B: Board, a0: number, a1: number, y0: number, y1: number, o: number, m: Mat) {
  const p = B(a0, y0, o), q = B(a1, y0, o), u = B(a0, y0, o + 1), nx = u[0] - p[0], nz = u[2] - p[2]; k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, y1 - y0, 0], [nx, 0, nz], m, { tess: 99 });
}
export const rod = (k: Kit, B: Board, a: V3, b: V3, r: number, m: Mat, seg = 4) => k.tube(B(...a), B(...b), r, m, k.low ? 3 : seg);
/** a ring of tube in the board's plane (rope, hose and cord coils) */
function coil(k: Kit, B: Board, a: number, y: number, o: number, R0: number, r: number, turns: number, m: Mat, oval = 1.25) {
  const N = k.low ? 7 : 12; for (let t = 0; t < (k.low ? 1 : Math.min(2, turns)); t++) { const rr = R0 - t * r * 0.7, off = o + t * r * 1.5, da = Math.sin(t * 2.3) * r; for (let q = 0; q < N; q++) { const p = q / N * 6.2832, s = (q + 1) / N * 6.2832; k.tube(B(a + da + Math.cos(p) * rr, y + Math.sin(p) * rr * oval, off), B(a + da + Math.cos(s) * rr, y + Math.sin(s) * rr * oval, off), r, m, 3); } }
}

// ---------------------------------------------------------------- hand tools hung on a board, top at (a, y)
const TOOLS: ((k: Kit, B: Board, a: number, y: number, R: () => number) => number)[] = [
  (k, B, a, y) => { rod(k, B, [a, y - 0.33, 0.035], [a, y - 0.02, 0.035], 0.012, HANDLE); rod(k, B, [a - 0.03, y - 0.03, 0.035], [a + 0.055, y - 0.03, 0.035], 0.015, BLUED); rod(k, B, [a - 0.075, y - 0.015, 0.035], [a - 0.03, y - 0.03, 0.035], 0.008, BLUED, 4); return 0.17; },   // claw hammer
  (k, B, a, y) => { const P0 = (x: number, yy: number, o: number) => B(a + x, y + yy, o); k.loft([[P0(-0.06, -0.02, 0.018), P0(0.06, -0.02, 0.018), P0(0.06, -0.02, 0.022), P0(-0.06, -0.02, 0.022)], [P0(-0.02, -0.5, 0.018), P0(0.06, -0.5, 0.018), P0(0.06, -0.5, 0.022), P0(-0.02, -0.5, 0.022)]], STEEL, { capEnd: true, capStart: true }); slab(k, B, a - 0.065, a + 0.065, y - 0.05, y + 0.07, 0.01, 0.034, OAK); slab(k, B, a - 0.03, a + 0.035, y - 0.02, y + 0.035, 0.0345, 0.036, M.black); return 0.17; },   // hand saw
  (k, B, a, y) => { rod(k, B, [a, y - 0.3, 0.03], [a, y - 0.06, 0.03], 0.011, RED); slab(k, B, a - 0.022, a + 0.022, y - 0.07, y + 0.02, 0.016, 0.044, RED); slab(k, B, a - 0.045, a + 0.022, y + 0.02, y + 0.045, 0.018, 0.042, BLUED); return 0.13; },   // pipe wrench
  (k, B, a, y, R) => { for (let q = 0; q < 5; q++) { const L = 0.2 - q * 0.025, x = a + q * 0.045; rod(k, B, [x, y - L, 0.024], [x, y, 0.024], 0.0065, STEEL, 5); for (const e of [0, L]) rod(k, B, [x, y - e, 0.018], [x, y - e, 0.031], 0.014 - q * 0.0015, STEEL); } void R; return 0.27; },   // a set of open-end wrenches
  (k, B, a, y) => { for (const s of [-1, 1]) { rod(k, B, [a + s * 0.028, y - 0.19, 0.028], [a, y - 0.05, 0.028], 0.0085, s > 0 ? RED : RED); rod(k, B, [a - s * 0.012, y, 0.028], [a, y - 0.05, 0.028], 0.009, STEEL, 5); } return 0.12; },   // pliers
  (k, B, a, y) => { for (let q = 0; q < 4; q++) { const x = a + q * 0.055, L = 0.1 + q * 0.022; rod(k, B, [x, y - 0.09, 0.028], [x, y, 0.028], 0.0135, q % 2 ? tint(M.paintRed, '#b8862c') : RED); rod(k, B, [x, y - 0.09 - L, 0.028], [x, y - 0.09, 0.028], 0.004, STEEL, 5); } return 0.26; },   // screwdrivers
  (k, B, a, y) => { rod(k, B, [a - 0.02, y - 0.36, 0.028], [a - 0.02, y, 0.028], 0.006, STEEL, 5); rod(k, B, [a - 0.02, y, 0.028], [a + 0.07, y, 0.028], 0.006, STEEL, 5); rod(k, B, [a - 0.02, y - 0.36, 0.028], [a + 0.07, y - 0.36, 0.028], 0.006, STEEL, 5); slab(k, B, a + 0.066, a + 0.07, y - 0.37, y + 0.01, 0.022, 0.034, BLUED); slab(k, B, a - 0.035, a + 0.01, y - 0.48, y - 0.36, 0.014, 0.04, tint(M.paintRed, '#c86a28')); return 0.16; },   // hacksaw
  (k, B, a, y) => { slab(k, B, a - 0.03, a + 0.03, y - 0.56, y, 0.012, 0.036, tint(M.wood, '#9a5a30')); for (const q of [-0.06, -0.28, -0.5]) rod(k, B, [a, y + q, 0.01], [a, y + q, 0.0375], 0.014, tint(M.glass, '#c8d860')); return 0.12; },   // level
  (k, B, a, y) => { for (let q = 0; q < 4; q++) { const w = 0.02 + q * 0.011, x = a + q * 0.085; rod(k, B, [x, y - 0.1, 0.02], [x, y, 0.02], 0.009, tint(M.wood, q % 2 ? '#c8a060' : '#8a2a1e')); slab(k, B, x - w, x + w, y - 0.14, y - 0.1, 0.012, 0.028, BRASS); slab(k, B, x - w, x + w, y - 0.2, y - 0.14, 0.013, 0.027, tint(M.fur, '#2a2018')); } return 0.38; },   // paint brushes
  (k, B, a, y) => { rod(k, B, [a, y - 0.42, 0.03], [a, y - 0.08, 0.03], 0.012, HANDLE); const h = (x: number, yy: number) => B(a + x, y + yy, 0.03); k.loft([[B(a - 0.02, y - 0.07, 0.02), B(a - 0.02, y - 0.01, 0.02), B(a - 0.02, y - 0.01, 0.04), B(a - 0.02, y - 0.07, 0.04)], [B(a + 0.08, y - 0.1, 0.029), B(a + 0.08, y + 0.02, 0.029), B(a + 0.08, y + 0.02, 0.031), B(a + 0.08, y - 0.1, 0.031)]], RED, { capEnd: true, capStart: true }); void h; return 0.16; },   // hatchet
  (k, B, a, y) => { for (const s of [-1, 1]) { rod(k, B, [a + s * 0.055, y - 0.16, 0.026], [a, y - 0.05, 0.026], 0.012, HANDLE); rod(k, B, [a - s * 0.02, y + 0.1, 0.026], [a, y - 0.05, 0.026], 0.011, STEEL, 4); } return 0.15; },   // tin snips
];
/** a pegboard hung with tools from a0 to a1, rows at the given heights */
function toolBoard(k: Kit, B: Board, a0: number, a1: number, y0: number, y1: number, rows: number[], seed: string) {
  const R = rng(seed); slab(k, B, a0, a1, y0, y1, 0, 0.012, tint(M.paneling, '#a88a60', { wear: 0.5 }));
  for (const [p, q, a, b] of [[y0 - 0.03, y0, a0 - 0.03, a1 + 0.03], [y1, y1 + 0.03, a0 - 0.03, a1 + 0.03]]) slab(k, B, a, b, p, q, 0, 0.026, OAK_DK);
  for (const a of [a0 - 0.03, a1]) slab(k, B, a, a + 0.03, y0, y1, 0, 0.026, OAK_DK);
  let last = -1; rows.forEach((y) => { for (let a = a0 + 0.12; a < a1 - 0.3;) { let t = Math.floor(R() * TOOLS.length); if (t === last) t = (t + 4) % TOOLS.length; last = t; const n = t === 3 || t === 5 || t === 8 ? 1 : 1 + Math.floor(R() * 3); let w = 0; for (let q = 0; q < n && a + w < a1 - 0.2; q++) w += TOOLS[t](k, B, a + w, y - (t === 3 || t === 5 ? 0.02 : 0), R); a += w + 0.03 + R() * 0.05; } });
}
/** the wall of small oak drawers with a sample wired to each front: hinges, screws, knobs, hooks */
function drawerWall(k: Kit, B: Board, a0: number, a1: number, y0: number, y1: number, seed: string) {
  const R = rng(seed), cw = k.low ? 0.32 : 0.23, rh = k.low ? 0.2 : 0.15, nc = Math.floor((a1 - a0) / cw), nr = Math.floor((y1 - y0) / rh), w = (a1 - a0) / nc;
  slab(k, B, a0 - 0.03, a1 + 0.03, 0, y1 + 0.05, 0, 0.3, OAK_DK, { collide: true });
  for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) { const a = a0 + w * (c + 0.5), y = y0 + rh * (r + 0.5), pull = R() < 0.05 ? 0.09 : 0, m = tint(OAK, (['#7a5230', '#855a36', '#6e4828'])[Math.floor(R() * 3)]), F: [number, number, number, number] = [a - w / 2 + 0.008, a + w / 2 - 0.008, y - rh / 2 + 0.007, y + rh / 2 - 0.007];
    if (pull && !k.low) slab(k, B, ...F, 0.29, 0.312 + pull, m); else leaf(k, B, ...F, 0.304, m); }
  k.variant(`${seed}drawers`, NEAR, () => { for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) { const a = a0 + w * (c + 0.5), y = y0 + rh * (r + 0.5), t = R();
    if (y < 0.62) { leaf(k, B, a - 0.012, a + 0.012, y - 0.047, y - 0.023, 0.31, BRASS); continue; }
    const p = [[-0.012, -0.047], [0.012, -0.047], [0.012, -0.023], [-0.012, -0.023]]; k.loft([p.map(([x, h]) => B(a + x, y + h, 0.304)), p.map(([x, h]) => B(a + x * 0.8, y - 0.035 + (h + 0.035) * 0.8, 0.33))], BRASS, { capEnd: true, flip: B(0, 0, 1)[0] < B(0, 0, 0)[0] }); if (k.low) continue;
    leaf(k, B, a - 0.055, a + 0.055, y - 0.008, y + 0.05, 0.306, tint(M.paper, '#d8c9a0'));
    if (t < 0.4) for (let q = 0; q < 2; q++) leaf(k, B, a - 0.035 + q * 0.03, a - 0.028 + q * 0.03, y, y + 0.042, 0.3075, q === 1 ? BRASS : BLUED);
    else if (t < 0.7) for (const q of [-0.034, 0.004]) leaf(k, B, a + q, a + q + 0.03, y, y + 0.042, 0.3075, tint(BRASS, '#8a6c30'));
    else leaf(k, B, a - 0.02, a + 0.02, y + 0.001, y + 0.041, 0.3075, tint(M.porcelain, t < 0.85 ? '#f0e8d4' : '#5a3a2a')); } });
}
/** a paint can with its lid rim, bail and label */
export function paintCan(k: Kit, x: number, y: number, z: number, r: number, h: number, yaw: number, pi: number, seg: number) {
  const C = ['#8e2a22', '#2a5a7c', '#d0a63a', '#3f6a48', '#d8d0bc', '#7a4a86'][pi % 6];
  k.cyl(x, y, z, r, h - 0.006, tint(M.paper, C), seg, { top: false }); k.cyl(x, y + h - 0.006, z, r + 0.002, 0.006, tint(M.steel, '#b4b8b6'), seg);
  if (!k.low) { const nx = -Math.sin(yaw), nz = -Math.cos(yaw), w = r * 1.1; k.quad([x + nx * (r + 0.002) + nz * w / 2, y + h * 0.28, z + nz * (r + 0.002) - nx * w / 2], [-nz * w, 0, nx * w], [0, h * 0.4, 0], [nx, 0, nz], tint(M.paper, pi % 2 ? '#efe6cc' : '#e0c878'), { tess: 99 }); }
}
export const SEG = (k: Kit) => (k.low ? 7 : 9);
/** open shelving on a side wall; fn(a, y, room) stocks one spot and says how far it reached */
function shelfRun(k: Kit, B: Board, a0: number, a1: number, h: number, lv: number, d: number, stock: (a: number, y: number, room: number, l: number, end: number) => number) {
  slab(k, B, a0, a1, 0, h, 0, 0.015, tint(M.paneling, '#8c7650', { wear: 0.6 })); const n = Math.max(1, Math.round((a1 - a0) / 1.25)), st = (h - 0.1) / lv;
  for (let q = 0; q <= n; q++) { const a = a0 + (a1 - a0) * q / n; slab(k, B, Math.max(a0, a - 0.013), Math.min(a1, a + 0.013), 0, h, 0.015, d, OAK_DK); }
  for (let l = 0; l <= lv; l++) slab(k, B, a0, a1, 0.08 + l * st - 0.012, 0.08 + l * st + 0.012, 0.015, d, OAK, { occlude: false });
  { const p = B((a0 + a1) / 2, h / 2, d / 2), q = B(a1, h, d), r = B(a0, 0, 0); k.collider({ c: p, h: [Math.abs(q[0] - r[0]) / 2, h / 2, Math.abs(q[2] - r[2]) / 2], yaw: 0 }); k.record('shelves', r[0], 0, r[2], q[0], h, q[2]); }
  for (let l = 0; l < lv; l++) for (let a = a0 + 0.06; a < a1 - 0.08;) a += stock(a, 0.092 + l * st, st - 0.04, l, a1);
}

/** No. 14 W 23rd St: an old hardware store. */
export function hardwareHero(c: GenCtx) {
  const { k } = c, s = shopShell(c, 'hardware', { floor: tint(M.planksWorn, '#6a5138', { wear: 0.9 }), wall: tint(M.plasterGreen, '#a9a27c', { wear: 0.9 }) }); k.use(s.cell);
  const id = c.unit.id, R = rng(id + 'hw'), n = s.doorX < (s.x0 + s.x1) / 2 ? -1 : 1, wx = n > 0 ? s.x0 : s.x1, ox = n > 0 ? s.x1 : s.x0, A = side(wx, n), O = side(ox, -n), seg = SEG(k), L = s.z1 - s.z0;
  finish(k, s, tint(M.paneling, '#5c4630'), OAK_DK);
  // the counter wall: oak drawers to head height, cartons and lanterns along the top, the counter in front with the register, scale and paper roll
  const d0 = s.z0 + 1.7, d1 = s.z0 + 5.5, face = 1.55; drawerWall(k, A, d0, d1, 0.16, 2.2, id);
  for (let a = d0 + 0.2; a < d1 - 0.2; a += 0.42 + R() * 0.12) { const t = R(); const p = A(a, 2.26, 0.17); if (t < 0.45) { const h = 0.2 + R() * 0.14; k.obox(p[0], p[1] + h / 2, p[2], 0.13, h / 2, 0.17, (R() - 0.5) * 0.2, tint(M.paper, ['#a98a5a', '#b89a68', '#8f7448'][Math.floor(R() * 3)]), { occlude: false }); card(k, p[0] + n * 0.133, p[1] + h / 2, p[2], 0.28, h * 0.7, n, 0, 'shop_board', ['HINGES|3 IN.', 'WOOD SCREWS|GROSS', 'STOVE BOLTS|100', 'SASH CORD|NO. 8'][Math.floor(R() * 4)]); }
    else if (t < 0.75) { turned(k, p[0], p[2], [[0.085, p[1]], [0.085, p[1] + 0.05], [0.05, p[1] + 0.06], [0.05, p[1] + 0.075]], RED, 10); k.cyl(p[0], p[1] + 0.075, p[2], 0.05, 0.11, tint(M.glass, '#d8d8c8'), 10, { r1: 0.045 }); turned(k, p[0], p[2], [[0.055, p[1] + 0.185], [0.03, p[1] + 0.23], [0.035, p[1] + 0.26]], RED, 10); }   // a barn lantern
    else pail(k, p[0], p[1], p[2], 0.13, 0.22, GALV); }
  slab(k, A, d0 + 0.2, d1 - 0.1, 0, 0.9, face - 0.6, face - 0.04, tint(M.paneling, '#6e5030'), { collide: true }); slab(k, A, d0 + 0.14, d1 - 0.04, 0.9, 0.945, face - 0.66, face, tint(M.wood, '#8a6238', { wear: 0.9 }), { collide: true }); slab(k, A, d0 + 0.2, d1 - 0.1, 0, 0.09, face - 0.04, face - 0.02, M.black);
  for (let a = d0 + 0.75; a < d1 - 0.2; a += 0.62) slab(k, A, a - 0.018, a + 0.018, 0.09, 0.9, face - 0.04, face - 0.022, OAK_DK);
  { const p = A(d0 + 1.0, 0, face - 0.32); P.register(k, { x: p[0], z: p[2], yaw: n > 0 ? Math.PI / 2 : -Math.PI / 2 }, 0.945);
    k.slot('shopkeeper', wx + n * 0.62, 0, d0 + 1.5, n > 0 ? Math.PI / 2 : -Math.PI / 2); k.marker('shop', wx + n * (face + 0.55), 0, d0 + 1.5, 'counter');
    const q = A(d0 + 2.1, 0.945, face - 0.3); keyMachine(k, q[0], q[1], q[2], n);
    const w = A(d1 - 0.5, 0.945, face - 0.3); rod(k, A, [d1 - 0.78, 1.1, face - 0.3], [d1 - 0.22, 1.1, face - 0.3], 0.075, tint(M.paper, '#a88a5a'), 12); for (const e of [-0.3, 0.3]) slab(k, A, d1 - 0.5 + e - 0.012, d1 - 0.5 + e + 0.012, 0.945, 1.13, face - 0.36, face - 0.24, CAST); slab(k, A, d1 - 0.8, d1 - 0.2, 0.945, 0.965, face - 0.2, face - 0.17, STEEL); void w; }
  k.variant('counter', NEAR, () => { for (let q = 0; q < 4; q++) { const a = d0 + 2.7 + (q % 2) * 0.17, p = A(a, 0.945, face - 0.14 - Math.floor(q / 2) * 0.16); k.cyl(p[0], p[1], p[2], 0.055, 0.1, tint(M.glass, '#c8d0c4'), seg); k.cyl(p[0], p[1] + 0.004, p[2], 0.048, 0.06 + R() * 0.03, [BRASS, STEEL, tint(M.paintRed, '#a86a30')][q % 3], seg); k.cyl(p[0], p[1] + 0.1, p[2], 0.057, 0.016, RED, seg); }   // jars of washers, tacks and cup hooks
    for (let q = 0; q < 9; q++) { const a = d0 + 0.34 + (q % 3) * 0.1, p = A(a, 0.945, face - 0.1 - Math.floor(q / 3) * 0.1); k.obox(p[0], p[1] + 0.02, p[2], 0.04, 0.02, 0.042, R() * 0.3, tint(M.paper, ['#c83a2a', '#d8b030', '#2a5a8a'][q % 3]), { occlude: false }); } });
  card(k, wx + n * 0.03, 2.88, (d0 + d1) / 2, 2.3, 0.56, n, 0, 'shop_board', '#HARDWARE|KEYS MADE WHILE YOU WAIT~.35|GLASS CUT TO SIZE|PIPE CUT & THREADED');
  // key blanks on their hooks beside the drawers, by the street
  { const a0 = s.z0 + 0.62; slab(k, A, a0, a0 + 0.86, 1.15, 2.1, 0, 0.02, tint(M.paintRed, '#7a2418')); k.variant('keys', NEAR, () => { for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) { if (R() < 0.2) continue; const a = a0 + 0.07 + q * 0.09, y = 2.03 - r * 0.1; leaf(k, A, a - 0.012, a + 0.012, y - 0.022, y, 0.026, q % 4 === 1 ? STEEL : BRASS); leaf(k, A, a - 0.004, a + 0.005, y - 0.06, y - 0.022, 0.0255, q % 4 === 1 ? STEEL : BRASS); } }); }
  // back half of the counter wall: rope and chain on spools, hose coils above
  { const a0 = d1 + 0.25, a1 = Math.min(s.z1 - (s.backDoorX !== null && Math.abs(s.backDoorX - wx) < 1.6 ? 1.35 : 0.35), a0 + 3.0); for (let q = 0, a = a0 + 0.3; a < a1 - 0.1; q++, a += 0.8) { slab(k, A, a - 0.26, a + 0.26, 0, 0.05, 0.05, 0.6, OAK_DK, { collide: false }); for (const y of [0.34, 0.98]) { rod(k, A, [a - 0.24, y, 0.32], [a + 0.24, y, 0.32], 0.018, STEEL); rod(k, A, [a - 0.19, y, 0.32], [a + 0.19, y, 0.32], 0.17 + R() * 0.05, [tint(M.fabricCamel, '#c8b080'), STEEL, tint(M.fabricCamel, '#e0d8c0'), tint(M.fabricCamel, '#8a7a4a')][(q + (y > 0.5 ? 2 : 0)) % 4], k.low ? 8 : 11); for (const e of [-0.205, 0.205]) rod(k, A, [a + e - 0.012, y, 0.32], [a + e + 0.012, y, 0.32], 0.27, tint(M.wood, '#a8804a'), k.low ? 7 : 11); }
      for (const e of [-0.25, 0.25]) slab(k, A, a + e - 0.012, a + e + 0.012, 0, 1.3, 0.28, 0.36, OAK_DK); }
    { const p = A((a0 + a1) / 2, 0.65, 0.33); k.collider({ c: p, h: [0.3, 0.65, (a1 - a0) / 2], yaw: 0 }); }
    for (let a = a0 + 0.3, q = 0; a < a1; a += 0.6, q++) { rod(k, A, [a, 2.42, 0.0], [a, 2.44, 0.2], 0.012, BLUED, 5); coil(k, A, a, 2.02, 0.07, 0.2, q % 3 === 1 ? 0.013 : 0.018, 5, [tint(M.vinylGreen, '#2f6a3c'), tint(M.fabricCamel, '#c4aa78'), tint(M.vinylBrown, '#4a2a1c'), tint(M.vinylRed, '#8a2a20')][q % 4]); } }
  // the other wall by the street: nail bins under a board of hand tools; then paint, then housewares
  const b0 = s.z0 + 1.35, b1 = s.z0 + 4.6;
  for (let a = b0, q = 0; a < b1 - 0.3; a += 0.45, q++) { const e = a + 0.43; slab(k, O, a, e, 0, 0.5, 0.02, 0.62, tint(OAK, '#6e4c2a'), { collide: 'cover' });
    const lip = 0.62; slab(k, O, a, e, 0.5, 0.98, 0.02, 0.05, tint(OAK, '#7a5632')); for (const w of [a, e - 0.016]) k.loft([[O(w, 0.5, 0.05), O(w, 0.5, 0.62), O(w + 0.016, 0.5, 0.62), O(w + 0.016, 0.5, 0.05)], [O(w, 0.96, 0.05), O(w, lip, 0.62), O(w + 0.016, lip, 0.62), O(w + 0.016, 0.96, 0.05)]], tint(OAK, '#7a5632'), { capEnd: true, flip: n > 0 }); slab(k, O, a, e, 0.5, lip, 0.605, 0.625, tint(OAK, '#6e4c2a'));
    { const p = O((a + e) / 2, 0.585, 0.33); k.artSlot('packaging', p[0], 0.585, p[2], 0.55, 0.4, 0, 0, undefined, undefined, 'int.slice.shop_nails', { yaw: 0 }); k.art[k.art.length - 1].text = `v${q % 4}`; k.box(Math.min(p[0] - 0.28, p[0] + 0.28), 0.5, a + 0.016, p[0] + 0.28, 0.583, e - 0.016, tint(M.steel, '#5a5c5c'), { occlude: false }); }
    k.variant(`nails${q}`, NEAR, () => { for (let i = 0; i < (k.low ? 2 : 3); i++) { const p = O(a + 0.05 + R() * 0.33, 0.592 + R() * 0.012, 0.1 + R() * 0.44), w = R() * 6.28, l = 0.028 + (q % 4) * 0.008; k.tube([p[0] - Math.cos(w) * l, p[1], p[2] - Math.sin(w) * l], [p[0] + Math.cos(w) * l, p[1] + 0.012, p[2] + Math.sin(w) * l], 0.0026, q % 4 === 1 ? BRASS : STEEL, 3); }
      if (q % 2 === 0) { const p = O(a + 0.24, 0.6, 0.33); k.tube(p, [p[0] - n * 0.17, p[1] + 0.09, p[2] + 0.04], 0.012, HANDLE, 5); k.obox(p[0] + n * 0.05, p[1] + 0.012, p[2], 0.055, 0.02, 0.045, 0.1, GALV); } });
    card(k, ox - n * 0.628, 0.52, (a + e) / 2, 0.26, 0.09, -n, 0, 'shop_board', ['8d COMMON|.29 LB', '6d FINISH|.32 LB', '10d COMMON|.29 LB', 'ROOFING|.35 LB', 'BRADS|.38 LB', '16d BOX|.29 LB', 'STAPLES|.36 LB', 'SPIKES|.27 LB'][q % 8]); }
  toolBoard(k, O, b0 + 0.03, b1 - 0.1, 1.2, 2.62, k.low ? [2.35] : [2.52, 1.86], id + 't');
  { const sx = ox - n * 0.5, sz = b1 - 0.7, y = 1.62; k.tube([sx, s.H, sz], [sx, y + 0.42, sz], 0.005, STEEL, 3); k.cyl(sx, y + 0.17, sz, 0.11, 0.045, tint(M.enamelWhite, '#d8d2be'), 14); k.tube([sx, y + 0.17, sz], [sx, y + 0.42, sz], 0.01, STEEL, 4); for (let q = 0; q < 3; q++) { const w = q * 2.09; k.tube([sx, y + 0.16, sz], [sx + Math.cos(w) * 0.13, y - 0.12, sz + Math.sin(w) * 0.13], 0.003, STEEL, 3); } turned(k, sx, sz, [[0.06, y - 0.16], [0.12, y - 0.13], [0.145, y - 0.1]], GALV, 12, false); }   // the hanging nail scale
  shelfRun(k, O, b1 + 0.1, s.z1 - 0.8, 2.5, 5, 0.38, (a, y, room, l, end) => {
    if ((a > s.z0 + 7.2 && l > 1) || l > 1) { const t = R(); if (t < 0.35) { const h = Math.min(room - 0.04, 0.16 + R() * 0.12), w = 0.12 + R() * 0.12, p = O(a + w / 2, y + h / 2, 0.22); k.box(p[0] - 0.11, y, p[2] - w / 2, p[0] + 0.11, y + h, p[2] + w / 2, tint(M.paper, ['#a8482c', '#c8a83c', '#3c5a78', '#d0c6a8'][Math.floor(R() * 4)]), { occlude: false }); return w + 0.012; }
      if (t < 0.6 && a < end - 0.3) { const p = O(a + 0.12, y, 0.2); pail(k, p[0], y, p[2], 0.1, Math.min(0.2, room - 0.05), R() < 0.5 ? GALV : tint(M.enamelWhite, '#c8d0c4')); return 0.26; }
      if (t < 0.8 && a < end - 0.3) { const p = O(a + 0.1, y, 0.2); turned(k, p[0], p[2], [[0.055, y], [0.075, y + 0.1], [0.04, y + 0.17], [0.045, y + 0.19]], tint(M.enamelGreen, ['#4f7a66', '#a83a2a', '#d8cfb4'][Math.floor(R() * 3)]), 12); return 0.24; } return 0.1 + R() * 0.15; }
    const big = l < 2, r = big ? 0.083 : 0.054, h = big ? 0.19 : 0.12, run = 2 + Math.floor(R() * 4), pi = Math.floor(R() * 6); let w = 0;
    for (let q = 0; q < run && a + w + r * 2 < end - 0.04; q++, w += r * 2 + 0.006) { if (R() < (k.low ? 0.32 : 0.38)) continue; for (let u = 0; u < (h * 2 < room && R() < 0.62 && !k.low ? 2 : 1); u++) { const p = O(a + w + r, y + u * h, 0.38 - r - 0.03 - R() * 0.02); paintCan(k, p[0], y + u * h, p[2], r, h, (n > 0 ? Math.PI / 2 : -Math.PI / 2) + (R() - 0.5) * 0.7, pi, 6); } }
    return Math.max(w, 0.1) + (R() < 0.15 ? 0.12 : 0.012); });
  card(k, ox - n * 0.03, 2.86, b1 + 1.6, 1.9, 0.46, -n, 0, 'shop_board', '#PAINT|FLAT WHITE GAL.~5.95|ENAMEL QT.~2.49');
  card(k, ox - n * 0.03, 2.96, (b0 + b1) / 2, 1.8, 0.4, -n, 0, 'shop_board', 'NAILS BY THE POUND|HAND TOOLS');
  // the floor: a two-sided table of stock down the middle, a pyramid of paint cans at its street end, long tools in barrels, ladders at the back
  const aisle = (Math.abs(ox - wx) - face - 0.62 - 0.84) / 2, cx = (wx + n * face + ox - n * 0.62) / 2 + n * Math.max(0, 0.9 - aisle), t0 = s.z0 + 3.4, t1 = Math.min(s.z1 - 2.6, t0 + 3.6), hw = 0.42;
  k.box(cx - hw, 0, t0, cx + hw, 0.12, t1, OAK_DK, { collide: false }); k.box(cx - 0.02, 0.12, t0, cx + 0.02, 1.42, t1, tint(M.paneling, '#8c7650')); for (const y of [0.42, 0.82, 1.18]) k.box(cx - hw + (y > 1 ? 0.12 : 0), y - 0.012, t0, cx + hw - (y > 1 ? 0.12 : 0), y + 0.012, t1, OAK, { occlude: false }); for (const z of [t0, (t0 + t1) / 2, t1 - 0.03]) k.box(cx - hw, 0.12, z, cx + hw, 0.84, z + 0.03, OAK_DK, { occlude: false });
  k.collider({ c: [cx, 0.72, (t0 + t1) / 2], h: [hw, 0.72, (t1 - t0) / 2], yaw: 0, cover: true });
  for (const sx of [-1, 1]) for (const [y, room] of [[0.13, 0.27], [0.433, 0.36], [0.833, 0.33], [1.193, 0.3]]) for (let z = t0 + 0.05; z < t1 - 0.12;) { const t = R(), x = cx + sx * (y > 1.1 ? 0.15 : 0.24), w = 0.09 + R() * 0.12;
    if (t < 0.5) { const h = Math.min(room - 0.05, 0.09 + R() * 0.15), C = ['#b2402c', '#c9a13a', '#385a80', '#cfc4a4', '#4a6a48', '#8a5a34'][Math.floor(R() * 6)], run = 1 + Math.floor(R() * 3); for (let q = 0; q < run && z < t1 - w - 0.04; q++, z += w + 0.004) { k.box(x - 0.085, y, z, x + 0.085, y + h, z + w, tint(M.paper, C), { occlude: false }); if (!k.low && y > 0.3) leaf(k, side(x, sx), z + w * 0.12, z + w * 0.88, y + h * 0.28, y + h * 0.74, 0.0865, tint(M.paper, '#ece2c6')); } }
    else if (t < 0.68) { const h = 0.12; if (z < t1 - 0.14) k.cyl(x, y, z + 0.055, 0.05, h, tint(M.paper, ['#c8902a', '#3a6a5a', '#a8342a'][Math.floor(R() * 3)]), seg); z += 0.12; }
    else if (t < 0.8 && room > 0.3) { if (z < t1 - 0.3) { k.cyl(x, y, z + 0.13, 0.055, 0.13, tint(M.chrome, '#b8b6ac'), seg, { r1: 0.1 }); } z += 0.27; } else z += 0.06 + R() * 0.12; if (k.low) z += 0.16; }
  for (let u = 0; u < 4; u++) for (let q = 0; q < 4 - u; q++) for (let v = 0; v < (k.low ? 1 : 2); v++) paintCan(k, cx - 0.255 + q * 0.17 + u * 0.085, u * 0.19, t0 - 0.12 - v * 0.17, 0.082, 0.19, (q - 1.5) * 0.15, (u + 1) % 6, k.low ? 7 : 12);
  k.collider({ c: [cx, 0.38, t0 - 0.2], h: [0.34, 0.38, 0.18], yaw: 0, cover: true });
  for (const [bx, bz, kind] of [[ox - n * 1.0, s.z1 - 1.0, 0], [wx + n * 1.05, s.z1 - 0.7, 1]] as [number, number, number][]) if (clear(s, bx - 0.3, bx + 0.3, bz - 0.3, bz + 0.3)) { turned(k, bx, bz, [[0.2, 0], [0.245, 0.16], [0.255, 0.3], [0.245, 0.44], [0.21, 0.6]], tint(M.wood, '#7a5a34'), 12, false); for (const y of [0.09, 0.5]) k.cyl(bx, y, bz, y < 0.2 ? 0.236 : 0.242, 0.03, BLUED, 16, { top: false }); k.collider({ c: [bx, 0.4, bz], h: [0.24, 0.4, 0.24], yaw: 0 });
    for (let q = 0; q < (k.low ? 5 : 9); q++) { const a = q * 0.7 + 0.2, x1 = bx + Math.cos(a) * 0.2, z1 = Math.min(s.z1 - 0.1, bz + Math.sin(a) * 0.2), h = 1.35 + (q % 3) * 0.09; k.tube([bx + Math.cos(a) * 0.11, 0.06, bz + Math.sin(a) * 0.11], [x1, h, z1], 0.014, HANDLE, 4); if (kind) { k.cyl(x1, h, z1, 0.03, 0.05, tint(M.wood, '#8a2a1e'), 6); k.obox(x1, h + 0.14, z1, 0.13, 0.1, 0.025, a, tint(M.fabricCamel, '#c8a858'), { occlude: false }); } else k.obox(x1, h + 0.12, z1, 0.1, 0.13, 0.008, a, q % 2 ? BLUED : RED, { occlude: false }); } }
  { const B = back(s.z1), free = s.backDoorX === null ? 0 : s.backDoorX < (s.x0 + s.x1) / 2 ? 1 : -1, la = free >= 0 ? s.x1 - 1.9 : s.x0 + 1.5;   // stepladders leaning, washtubs and stovepipe over them, a snow shovel or two
    for (let q = 0; q < 3; q++) { const a = la + q * 0.16; for (const e of [-0.2, 0.2]) rod(k, B, [a + e * 1.2, 0, 0.42 - q * 0.08], [a + e * 0.8, 1.9 + q * 0.12, 0.05 + q * 0.01], 0.019, HANDLE, 4); for (let y = 0.3; y < 1.8; y += 0.3) slab(k, B, a - 0.21, a + 0.21, y, y + 0.02, 0.36 - q * 0.08 - y * 0.19, 0.43 - q * 0.08 - y * 0.19, HANDLE); }
    if (s.backDoorX !== null) { const a = s.backDoorX + free * 1.7; slab(k, B, a - 0.72, a + 0.72, 1.18, 2.52, 0, 0.02, OAK_DK); card(k, a, 1.85, s.z1 - 0.022, 1.38, 1.28, 0, -1, 'shop_pegboard', id + 'b'); } }
  // hung from the ceiling along the counter: pails, washtubs, baskets, coal scuttles
  for (let z = s.z0 + 2.5, q = 0; z < s.z1 - 1.6; z += 1.35, q++) { const x = q % 2 ? cx : wx + n * (face - 0.1), r = 0.15 + (q % 3) * 0.045, y = s.H - 0.42 - (q % 2) * 0.14; if (y < 2.5) continue; k.tube([x, s.H, z], [x, y + r * 1.3, z], 0.004, BLUED, 3); pail(k, x, y, z, r, r * 1.35, q % 3 === 1 ? tint(M.fabricCamel, '#a88a54') : GALV, true); }
  // light: three enamel shades down the counter and two over the floor, a tube at the window end
  const g = tint(M.enamelGreen, '#2f5a40'); for (const z of [s.z0 + 2.2, s.z0 + 4.4, s.z0 + 7.2]) P.pendant(k, wx + n * 1.2, z, s.H, 0.95, 2.9, g); for (const z of [s.z0 + 2.4, s.z0 + 5.6, s.z0 + 8.6]) P.pendant(k, ox - n * 1.35, z, s.H, 0.95, 2.8, g);
  k.light(cx, s.H - 0.4, s.z0 + 1.2, [0.94, 1.0, 0.94], 1.4, 'tube', undefined, 2, true); P.fluorescent(k, cx, s.z0 + 1.2, s.H, 1.22, 1.6);
  useWear(k, s, id, { ledges: [[Math.min(wx, wx + n * 0.3), 2.252, d0, Math.max(wx, wx + n * 0.3), d1]] }); void L;
  rowLight(k, s.cell, 1.6); backRoom(c, s, 'storage');
}
/** a pail or tub: flared, rolled rim, bail; `up` = seen from below, hung by its bail */
export function pail(k: Kit, x: number, y: number, z: number, r: number, h: number, m: Mat, up = false) {
  turned(k, x, z, up ? [[0.001, y], [r * 0.74, y], [r, y + h], [r * 1.05, y + h]] : [[r * 0.74, y], [r, y + h], [r * 1.05, y + h + 0.004]], m, 14, false); if (!up) k.cyl(x, y + h * 0.55, z, r * 0.86, 0.002, tint(m, m.c.map((v) => v * 0.35) as V3), 12);
  if (k.low) return; for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI, b = (q + 1) / 6 * Math.PI, s = up ? 1 : 0.35; k.tube([x + Math.cos(a) * r, y + h + Math.sin(a) * r * s, z], [x + Math.cos(b) * r, y + h + Math.sin(b) * r * s, z], 0.004, BLUED, 3); }
}
/** the key-cutting machine: cast bed, motor, wheel under its guard, two clamps, a lamp on a gooseneck */
function keyMachine(k: Kit, x: number, y: number, z: number, n: number) {
  k.box(x - 0.13, y, z - 0.24, x + 0.13, y + 0.045, z + 0.24, CAST, { collide: 'cover' }); k.tube([x, y + 0.13, z - 0.22], [x, y + 0.13, z - 0.02], 0.075, CAST, 14); k.tube([x, y + 0.13, z - 0.02], [x, y + 0.13, z + 0.16], 0.012, STEEL, 6); k.tube([x, y + 0.13, z + 0.05], [x, y + 0.13, z + 0.062], 0.055, STEEL, 16); k.tube([x, y + 0.15, z + 0.045], [x, y + 0.15, z + 0.07], 0.064, RED, 12);
  for (const d of [0.0, 0.13]) { k.box(x + n * 0.06 - 0.03, y + 0.045, z + d - 0.02, x + n * 0.06 + 0.03, y + 0.12, z + d + 0.02, STEEL, { occlude: false }); k.cyl(x + n * 0.06, y + 0.12, z + d, 0.016, 0.03, M.black, 8); }
  k.tube([x - n * 0.09, y + 0.04, z + 0.18], [x - n * 0.05, y + 0.32, z + 0.16], 0.007, BLUED, 5); k.tube([x - n * 0.05, y + 0.32, z + 0.16], [x + n * 0.03, y + 0.36, z + 0.1], 0.007, BLUED, 5); turned(k, x + n * 0.05, z + 0.08, [[0.055, y + 0.29], [0.03, y + 0.36], [0.012, y + 0.38]], tint(M.enamelGreen, '#3a5a48'), 10); k.light(x + n * 0.05, y + 0.26, z + 0.08, [1, 0.82, 0.56], 0.5, 'bulb', undefined, 2, true);
}

// ---------------------------------------------------------------- shoes
/** one shoe, toe along the heading `yaw` (local -z), sole on y: a last-shaped upper, a welted sole and heel, the topline and its dark mouth */
export function shoe(k: Kit, x: number, y: number, z: number, yaw: number, m: Mat, t: 'oxford' | 'pump' | 'boot' | 'loafer', s = 1, hand = 1) {
  const c = Math.cos(yaw), w = Math.sin(yaw), at = (lx: number, ly: number, lz: number): V3 => [x + (lx * c + lz * w) * s, y + ly * s, z + (-lx * w + lz * c) * s], N = k.low ? 5 : 8, lift = t === 'pump' ? 0.05 : 0.018, top = t === 'boot' ? 0.17 : t === 'pump' ? 0.055 : 0.085;
  const R: [number, number, number, number, number][] = [[-0.145, 0.012, 0.024, 0, 0.004], [-0.13, 0.036, 0.04, 0, 0.002], [-0.085, 0.049, 0.05, 0, 0], [-0.02, 0.043, t === 'pump' ? 0.045 : 0.07, lift * 0.3, 0], [0.05, 0.035, top, lift * 0.8, 0], [0.115, 0.034, top * 0.97, lift, 0], [0.135, 0.02, top * 0.8, lift, 0]];   // z, half width, height, floor, -
  const ring = ([zz, hw, h, f]: number[]) => Array.from({ length: N }, (_, j) => { const a = j / N * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), bend = Math.sin((zz + 0.145) / 0.28 * Math.PI) * 0.006 * hand; return at(bend + Math.sign(cs) * Math.pow(Math.abs(cs), 0.7) * hw * (sn > 0 ? 1 - 0.28 * sn : 1), f + 0.006 + (sn > 0 ? h * (0.35 + 0.65 * sn) : 0.35 * h * (1 + sn)), zz); });
  k.loft((k.low ? R.filter((_, i) => i % 2 === 0) : R).map(ring), m, { capStart: true, capEnd: true });
  const sole = tint(M.vinylBrown, '#1c1512'), SL: [number, number, number][] = [[-0.15, 0.014, 0], [-0.125, 0.043, 0], [-0.07, 0.053, 0], [0.0, 0.037, lift * 0.4], [0.07, 0.037, lift * 0.9], [0.138, 0.03, lift]];
  if (!k.low) k.loft(SL.map(([zz, hw, f]) => [at(-hw, f, zz), at(hw, f, zz), at(hw, f + 0.011, zz), at(-hw, f + 0.011, zz)]), sole, { capStart: true, capEnd: true });
  { const h0 = t === 'pump' ? 0.018 : 0.034, a = at(0, lift / 2, t === 'pump' ? 0.115 : 0.1); k.obox(a[0], a[1], a[2], h0 * s, lift / 2 * s, h0 * 0.95 * s, yaw, sole, { occlude: false }); }
  if (k.low) return;
  { const h = lift + 0.006 + top * 0.985, L = t === 'pump' ? 0.075 : 0.05, zc = t === 'pump' ? 0.05 : 0.085, ringT = (e: number, dy: number) => Array.from({ length: 8 }, (_, j) => { const a = j / 8 * Math.PI * 2; return at(Math.cos(a) * (0.026 + e), h + dy - (Math.sin(a) < 0 ? -Math.sin(a) * (t === 'pump' ? 0.016 : 0.012) : 0), zc + Math.sin(a) * (L + e)); }); k.loft([ringT(0.003, 0.0), ringT(-0.022, 0.001)], tint(M.black, '#120e0c')); }   // the mouth
  if (t === 'oxford') for (let q = 0; q < 4; q++) { const zz = -0.03 + q * 0.018, yy = 0.012 + 0.07 + q * 0.006 + lift * 0.3; const p = at(-0.014, yy, zz), q2 = at(0.014, yy, zz), e = at(-0.014, yy + 0.004, zz + 0.007); k.quad(p, [q2[0] - p[0], q2[1] - p[1], q2[2] - p[2]], [e[0] - p[0], e[1] - p[1], e[2] - p[2]], [0, 1, 0], tint(M.fabricCamel, '#2a2018'), { tess: 99 }); }
  if (t === 'loafer') { const a = at(0, 0.082, -0.005); k.obox(a[0], a[1], a[2], 0.03 * s, 0.004 * s, 0.009 * s, yaw, BRASS, { occlude: false }); }
}
const LEATHER = ['#1a1310', '#3a1f12', '#5a2c18', '#7a4a28', '#241a16', '#6a1f1c', '#c8b48c', '#4a3a2a'].map((c) => tint(M.vinylBrown, c, { wear: 0.35 }));
const KINDS4 = ['oxford', 'pump', 'loafer', 'boot'] as const;
export function pair(k: Kit, x: number, y: number, z: number, yaw: number, R: () => number, max = 0.3) { let t = KINDS4[Math.floor(R() * 4)]; if (t === 'boot' && max < 0.24) t = 'oxford'; const m = LEATHER[Math.floor(R() * LEATHER.length)], c = Math.cos(yaw) * 0.056, w = Math.sin(yaw) * 0.056, s = t === 'pump' ? 0.9 : 1; for (const h of [-1, 1]) shoe(k, x + c * h, y, z - w * h, yaw + h * 0.05 + (R() - 0.5) * 0.08, m, t, s, -h); }

/** No. 16 W 23rd St: shoe repair, a deep narrow shop. */
export function shoeHero(c: GenCtx) {
  const { k } = c, s = shopShell(c, 'shoe_repair', { floor: tint(M.lino, '#8a7355', { wear: 0.9 }), wall: tint(M.plasterCream, '#c4b48c', { wear: 0.9 }) }); k.use(s.cell);
  const id = c.unit.id, R = rng(id + 'sh'), n = s.doorX < (s.x0 + s.x1) / 2 ? -1 : 1, wx = n > 0 ? s.x0 : s.x1, ox = n > 0 ? s.x1 : s.x0, A = side(wx, n), O = side(ox, -n), seg = SEG(k), yOut = n > 0 ? -Math.PI / 2 : Math.PI / 2;
  finish(k, s, tint(M.paneling, '#6a4a30'), OAK_DK);
  // ticketed pairs in cubbyholes behind a short counter
  const c0 = s.z0 + 1.7, c1 = s.z0 + 4.3, face = 1.12, cw = 0.32, rh = 0.215, nc = Math.floor((c1 - c0) / cw), nr = 8;
  slab(k, A, c0, c0 + nc * cw, 0.5, 0.5 + nr * rh, 0, 0.012, tint(M.paneling, '#3a2a1c')); for (let q = 0; q <= nc; q++) slab(k, A, c0 + q * cw - 0.008, c0 + q * cw + 0.008, 0, 0.5 + nr * rh, 0, 0.32, OAK, { occlude: false }); for (let r = 0; r <= nr; r++) slab(k, A, c0, c0 + nc * cw, 0.5 + r * rh - 0.008, 0.5 + r * rh + 0.008, 0, 0.325, OAK, { occlude: false });
  slab(k, A, c0, c0 + nc * cw, 0, 0.5, 0.0, 0.31, OAK_DK, { collide: true }); { const p = A(c0 + nc * cw / 2, 1.3, 0.16); k.collider({ c: p, h: [0.16, 0.9, nc * cw / 2], yaw: 0 }); k.record('shelves', wx, 0.5, c0, wx + n * 0.32, 0.5 + nr * rh, c0 + nc * cw); }
  k.variant('pairs', NEAR, () => { for (let q = 0; q < nc; q++) for (let r = 0; r < nr; r++) { const t = R(), a = c0 + (q + 0.5) * cw, y = 0.508 + r * rh, p = A(a, y, 0.17); if (t < 0.12) continue; if (t < 0.55 || (k.low && (q + r) % 3)) { k.obox(p[0], y + 0.055, p[2], 0.13, 0.055, 0.1, (R() - 0.5) * 0.25, tint(M.paper, R() < 0.6 ? '#a88a5c' : '#8a9aa0'), { occlude: false }); k.obox(p[0], y + 0.111, p[2], 0.131, 0.001, 0.006, 0, tint(M.fabricCamel, '#d8d0bc'), { occlude: false }); }   // done and wrapped in brown paper
    else pair(k, p[0], y, p[2], yOut, R, rh - 0.02); leaf(k, A, a - 0.03, a + 0.03, y + 0.004, y + 0.05, 0.3275, tint(M.paper, R() < 0.3 ? '#d8a848' : '#ece2c4')); } });
  slab(k, A, c0 - 0.1, c1, 0, 0.92, face - 0.42, face - 0.03, tint(M.paneling, '#7a5434'), { collide: true }); slab(k, A, c0 - 0.14, c1 + 0.04, 0.92, 0.955, face - 0.47, face, tint(M.lino, '#6a2f24', { wear: 0.9 }), { collide: true }); slab(k, A, c0 - 0.14, c1 + 0.04, 0.925, 0.95, face, face + 0.006, STEEL); slab(k, A, c0 - 0.1, c1, 0, 0.08, face - 0.03, face - 0.015, M.black);
  { const p = A(c1 - 0.5, 0, face - 0.24); P.register(k, { x: p[0], z: p[2], yaw: n > 0 ? Math.PI / 2 : -Math.PI / 2 }, 0.955); k.slot('shopkeeper', wx + n * 0.5, 0, c0 + 1.0, n > 0 ? Math.PI / 2 : -Math.PI / 2); k.marker('shop', wx + n * (face + 0.45), 0, c0 + 1.0, 'counter'); }
  k.variant('counter', NEAR, () => { const p = A(c0 + 0.25, 0.955, face - 0.2); pair(k, p[0], 0.955, p[2], yOut + 0.4, R); const t = A(c0 + 0.62, 0.955, face - 0.18); k.obox(t[0], 0.962, t[2], 0.07, 0.007, 0.05, 0.2, tint(M.paper, '#d8a848')); k.tube([t[0] - 0.03, 0.985, t[2]], [t[0] + 0.05, 0.965, t[2] + 0.02], 0.004, M.black, 4);
    for (let q = 0; q < 12; q++) { const a = c0 + 0.95 + (q % 6) * 0.095, w = A(a, 0.955, face - 0.1 - Math.floor(q / 6) * 0.1); k.cyl(w[0], w[1], w[2], 0.04, 0.026, tint(M.paintRed, ['#1a1614', '#5a2c18', '#8a1f1c', '#a8803a'][q % 4]), seg); k.cyl(w[0], w[1] + 0.026, w[2], 0.03, 0.001, tint(M.paper, '#d8c9a0'), seg); } });   // polish tins
  card(k, wx + n * 0.03, 2.66, (c0 + c1) / 2, 2.1, 0.62, n, 0, 'shop_board', '#SHOES REBUILT|HALF SOLES~3.75|HEELS MEN~1.50|LADIES LIFTS~.75|DYED ANY COLOR~2.50');
  // laces and insoles on cards at the street end
  { const a0 = s.z0 + 0.55; slab(k, A, a0, a0 + 0.95, 1.2, 2.2, 0, 0.018, tint(M.paneling, '#a88a60')); for (let r = 0; r < 2; r++) for (let q = 0; q < 8; q++) { const a = a0 + 0.08 + q * 0.112, y = 2.12 - r * 0.48, m = tint(M.fabricCamel, ['#1c1814', '#5a3420', '#e0d8c4', '#8a5a30'][Math.floor(R() * 4)]); slab(k, A, a - 0.022, a + 0.022, y - 0.06, y, 0.024, 0.026, tint(M.paper, q % 2 ? '#c83a2a' : '#2a4a78')); for (const e of [-0.012, 0, 0.012]) leaf(k, A, a + e - 0.004, a + e + 0.004, y - 0.4, y - 0.05, 0.026, m); } }
  // the workshop line behind the counter: the finisher with its brushes and sanding wheels under a hood, the stitcher, the last stand
  const f0 = c1 + 0.55, fl = 2.7, FIN = tint(M.steel, '#4d6456', { wear: 0.8 });
  if (f0 + fl < s.z1 - 0.3) {
    slab(k, A, f0, f0 + fl, 0, 0.78, 0.08, 0.56, FIN, { collide: true }); slab(k, A, f0 - 0.02, f0 + fl + 0.02, 0.78, 0.81, 0.06, 0.6, STEEL); slab(k, A, f0, f0 + fl, 0.81, 1.5, 0.05, 0.16, FIN); { const p = A(f0 + fl / 2, 0.75, 0.32); k.collider({ c: p, h: [0.26, 0.75, fl / 2], yaw: 0 }); }
    for (let q = 0; q < 4; q++) slab(k, A, f0 + 0.08 + q * fl / 4, f0 + fl / 4 * (q + 1) - 0.08, 0.12, 0.68, 0.56, 0.568, tint(FIN, '#43584c')); rod(k, A, [f0 + 0.1, 1.12, 0.42], [f0 + fl - 0.1, 1.12, 0.42], 0.016, STEEL, 8);
    const W: [number, number, string][] = [[0.13, 0.08, '#1a1512'], [0.13, 0.08, '#3a2416'], [0.12, 0.1, '#6a3c20'], [0.09, 0.09, '#a8743c'], [0.09, 0.09, '#8a5a34'], [0.1, 0.05, '#7a7a74'], [0.075, 0.12, '#b0aa98']]; W.forEach(([r, w, col], q) => { const a = f0 + 0.26 + q * (fl - 0.5) / 6; rod(k, A, [a - w / 2, 1.12, 0.42], [a + w / 2, 1.12, 0.42], r, tint(q < 3 ? M.fur : M.fabricCamel, col), k.low ? 8 : 18); for (const e of [-1, 1]) rod(k, A, [a + e * (w / 2 + 0.006), 1.12, 0.42], [a + e * (w / 2), 1.12, 0.42], 0.035, STEEL, 8);
      const h = (yy: number, o: number, e: number) => A(a + e * (w / 2 + 0.03), yy, o); k.loft([[h(1.3, 0.14, -1), h(1.3, 0.14, 1), h(1.02, 0.14, 1), h(1.02, 0.14, -1)], [h(1.29, 0.42, -1), h(1.29, 0.42, 1), h(1.27, 0.42, 1), h(1.27, 0.42, -1)]], FIN, { flip: n < 0 }); });   // dust cowls
    rod(k, A, [f0 + 0.3, 1.5, 0.12], [f0 + 0.3, s.H - 0.02, 0.12], 0.075, GALV, 12); rod(k, A, [f0 + 0.05, 1.62, 0.12], [f0 + fl - 0.1, 1.62, 0.12], 0.06, GALV, 12); k.light(...A(f0 + fl / 2, 1.75, 0.6), [1, 0.86, 0.62], 1.0, 'bulb', undefined, 2, true);
    k.slot('cobbler', wx + n * 0.62, 0, f0 - 0.28, Math.PI);   // between the counter and the machines, looking up the shop
    k.variant('bench', NEAR, () => { for (let q = 0; q < (k.low ? 3 : 7); q++) { const p = A(f0 + 0.2 + q * 0.36, 0.81, 0.3 + (q % 2) * 0.12); if (q % 3 === 2) k.cyl(p[0], 0.81, p[2], 0.035, 0.12, tint(M.glass, '#5a3018'), 8); else { shoe(k, p[0], 0.81, p[2], R() * 6, LEATHER[q % 8], q % 2 ? 'oxford' : 'pump', q % 2 ? 1 : 0.9); } } });
    stitcher(k, wx + n * 0.5, Math.min(s.z1 - 0.75, f0 + fl + 0.6), n);
  }
  // the other wall: a shine stand of two chairs, then finished shoes on a slanted rack, hides rolled and hung at the back
  const sh = s.z0 + 2.35; if (Math.abs(ox - s.doorX) > 1.2) {
    slab(k, O, sh - 0.75, sh + 0.75, 0, 0.36, 0, 0.72, OAK_DK, { collide: true }); slab(k, O, sh - 0.75, sh + 0.75, 0.36, 0.38, 0, 0.74, tint(M.lino, '#4a3a2c')); slab(k, O, sh - 0.75, sh + 0.75, 0.355, 0.382, 0.74, 0.752, BRASS);
    for (const e of [-0.37, 0.37]) { const p = O(sh + e, 0, 0.32), f = { x: p[0], z: p[2], yaw: n > 0 ? Math.PI / 2 : -Math.PI / 2 }, V = tint(M.vinylRed, '#7a2a20'); P.pbox(k, f, -0.25, 0.38, -0.2, 0.25, 0.66, 0.22, OAK, { occlude: false, collide: 'cover' }); pad(k, f, 0, -0.01, 0.48, 0.42, 0.66, 0.77, V, { pipe: 0.5, r: 0.06 }); pad(k, f, 0, 0.22, 0.46, 0.1, 0.8, 1.42, V, { lean: 0.12, r: 0.045 }); for (const q of [-1, 1]) { P.pbox(k, f, q * 0.27 - 0.025, 0.66, -0.2, q * 0.27 + 0.025, 0.94, -0.16, OAK, { occlude: false }); P.pbox(k, f, q * 0.27 - 0.035, 0.94, -0.24, q * 0.27 + 0.035, 0.965, 0.22, OAK, { occlude: false }); }
      for (const q of [-0.09, 0.09]) { const b = O(sh + e + q, 0, 0.62); k.cyl(b[0], 0.38, b[2], 0.012, 0.17, BRASS, 6); k.obox(b[0], 0.558, b[2], 0.1, 0.008, 0.035, 0, BRASS, { occlude: false }); } }
    card(k, ox - n * 0.03, 1.95, sh, 1.0, 0.5, -n, 0, 'shop_board', '#SHOE SHINE|REGULAR~.35|BOOTS~.60'); }
  const r0 = sh + 1.05, r1 = Math.min(s.z1 - 1.5, r0 + 3.4); if (r1 - r0 > 1) {
    for (let a = r0; a <= r1 + 0.01; a += (r1 - r0) / 3) slab(k, O, a - 0.012, a + 0.012, 0, 1.75, 0, 0.34, OAK, { occlude: false }); { const p = O((r0 + r1) / 2, 0.87, 0.17); k.collider({ c: p, h: [0.17, 0.87, (r1 - r0) / 2], yaw: 0 }); const q = O(r0, 0, 0), w = O(r1, 0, 0.34); k.record('shelves', q[0], 0, q[2], w[0], 1.75, w[2]); }
    for (let l = 0; l < 6; l++) { const y = 0.14 + l * 0.29; slab(k, O, r0, r1, y - 0.014, y, 0.02, 0.33, OAK, { occlude: false }); }
    k.variant('rack', NEAR, () => { for (let l = 0; l < 6; l++) for (let a = r0 + 0.16; a < r1 - 0.12; a += 0.35 + R() * 0.09) { if (R() < 0.15 || (k.low && R() < 0.62)) continue; const p = O(a, 0.14 + l * 0.29, 0.17); pair(k, p[0], p[1], p[2], -yOut, R, 0.27); if (!k.low) { const g = O(a, 0, 0.335); k.obox(g[0], 0.14 + l * 0.29 - 0.03, g[2], 0.0015, 0.025, 0.02, 0, tint(M.paper, '#d8a848'), { occlude: false }); } } });
    card(k, ox - n * 0.03, 2.2, (r0 + r1) / 2, 1.9, 0.44, -n, 0, 'shop_board', 'NOT RESPONSIBLE FOR SHOES|LEFT OVER 30 DAYS'); }
  for (let q = 0; q < 6; q++) { const x = ox - n * (0.16 + (q % 3) * 0.17), z = s.z1 - 0.24 - Math.floor(q / 3) * 0.2; if (clear(s, x - 0.1, x + 0.1, z - 0.1, z + 0.1)) k.cyl(x, 0, z, 0.075, 1.0 + (q % 3) * 0.13, tint(M.vinylBrown, ['#8a5a34', '#5a3420', '#1e1814', '#a87848'][q % 4]), 12); }   // rolled hides
  const g = tint(M.enamelGreen, '#2f5a40'); for (const z of [s.z0 + 1.9, s.z0 + 4.3, s.z0 + 6.6, s.z0 + 9]) if (z < s.z1 - 0.6) P.pendant(k, (s.x0 + s.x1) / 2 + n * -0.15, z, s.H, 0.95, 2.7, g);
  useWear(k, s, id, {}); rowLight(k, s.cell, 1.6); backRoom(c, s, 'storage');
}
/** the outsole stitcher: a cast column on a splayed foot, the head with its horn, a handwheel, the thread cone */
function stitcher(k: Kit, x: number, z: number, n: number) {
  turned(k, x, z, [[0.26, 0], [0.24, 0.05], [0.11, 0.14], [0.085, 0.5], [0.1, 0.86]], CAST, 16); k.box(x - 0.06, 0, z - 0.06, x + 0.06, 1.0, z + 0.06, CAST, { collide: true });
  k.box(x - 0.1, 0.9, z - 0.17, x + 0.1, 1.32, z + 0.17, CAST, { occlude: false }); k.bbox(x, 1.02, z, 0.13, 0.17, 0.2, 0, CAST, 0.04); k.box(Math.min(x, x + n * 0.34), 1.22, z - 0.09, Math.max(x, x + n * 0.34), 1.38, z + 0.09, CAST, { occlude: false }); k.box(Math.min(x, x + n * 0.33), 0.93, z - 0.03, Math.max(x, x + n * 0.33), 1.0, z + 0.03, STEEL, { occlude: false }); k.tube([x + n * 0.2, 0.96, z], [x + n * 0.36, 1.05, z], 0.03, STEEL, 8); k.tube([x + n * 0.3, 1.08, z], [x + n * 0.3, 1.24, z], 0.008, STEEL, 5);
  const N = k.low ? 10 : 18; for (let q = 0; q < N; q++) { const a = q / N * 6.2832, b = (q + 1) / N * 6.2832; k.tube([x + Math.cos(a) * 0.17, 1.1 + Math.sin(a) * 0.17, z + 0.25], [x + Math.cos(b) * 0.17, 1.1 + Math.sin(b) * 0.17, z + 0.25], 0.014, BLUED, 5); } for (let q = 0; q < 4; q++) { const a = q * 1.571 + 0.3; k.tube([x, 1.1, z + 0.25], [x + Math.cos(a) * 0.17, 1.1 + Math.sin(a) * 0.17, z + 0.25], 0.009, BLUED, 4); } k.tube([x, 1.1, z + 0.18], [x, 1.1, z + 0.27], 0.025, STEEL, 8);
  k.cyl(x - n * 0.02, 1.38, z, 0.045, 0.14, tint(M.fabricCamel, '#d8ccb0'), 10, { r1: 0.02 });
}

// ---------------------------------------------------------------- the coffee shop
/** a second pass over the counter layout of genDiner (food.ts) for the slice's coffee shops: `side` is the counter's wall,
 *  `cz` where the counter starts, `booths` whether the far wall has booths */
export function coffeeHero(c: GenCtx, s: ShopShell, sd: 'x0' | 'x1', cz: number, zEnd: number, booths: boolean) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'cf'), n = sd === 'x0' ? 1 : -1, wx = n > 0 ? s.x0 : s.x1, ox = n > 0 ? s.x1 : s.x0, A = side(wx, n), O = side(ox, -n), seg = SEG(k), face = 2.09, CH = tint(M.chrome, '#b8b4a8'), PINK = tint(M.formicaCream, '#d8c8ac');
  finish(k, s, tint(M.subway, '#5d8478'), CH);
  // the counter: cake stands under glass, a doughnut tray, straws, the check spike; small cereal boxes and a stack of plates on the back shelf
  const stand = (a: number, o: number, y: number, kind: number) => { const p = A(a, y, o); turned(k, p[0], p[2], [[0.07, y], [0.02, y + 0.02], [0.018, y + 0.09], [0.15, y + 0.105], [0.152, y + 0.115]], M.porcelain, 16);
    if (kind === 0) { k.cyl(p[0], y + 0.117, p[2], 0.115, 0.075, tint(M.paper, '#5a3220'), 14); k.cyl(p[0], y + 0.192, p[2], 0.117, 0.012, tint(M.paper, '#e8d8b8'), 14); }
    else for (let q = 0; q < (k.low ? 4 : 8); q++) { const w = q * 0.9, rr = q < 5 ? 0.075 : 0.035, yy = y + 0.135 + (q < 5 ? 0 : 0.035), N = 6; for (let e = 0; e < N; e++) { const u = e / N * 6.2832, v = (e + 1) / N * 6.2832, cx = p[0] + Math.cos(w) * rr, cc = p[2] + Math.sin(w) * rr; k.tube([cx + Math.cos(u) * 0.026, yy, cc + Math.sin(u) * 0.026], [cx + Math.cos(v) * 0.026, yy, cc + Math.sin(v) * 0.026], 0.015, tint(M.paper, q % 3 ? '#a8703a' : '#d8c090'), 4); if (k.low) break; } }
    k.cyl(p[0], y + 0.117, p[2], 0.138, 0.13, tint(M.glass, '#e4ece8'), 14, { glass: true, top: false }); k.cyl(p[0], y + 0.247, p[2], 0.138, 0.035, tint(M.glass, '#e4ece8'), 14, { glass: true, r1: 0.06 }); k.cyl(p[0], y + 0.28, p[2], 0.016, 0.03, CH, 8); };
  for (const [a, q] of [[1.12, 0], [2.9, 1]]) if (cz + a < zEnd - 0.3) stand(cz + a, face - 0.34, 1.0, q);
  k.variant('counter', NEAR, () => { for (const a of [cz + 1.75, cz + 4.4]) { if (a > zEnd - 0.3) continue; const p = A(a, 1.0, face - 0.36); k.cyl(p[0], 1.0, p[2], 0.04, 0.17, tint(M.glass, '#dfe6e2'), 10, { glass: true }); for (let q = 0; q < 7; q++) { const w = q * 0.9; k.tube([p[0] + Math.cos(w) * 0.018, 1.01, p[2] + Math.sin(w) * 0.018], [p[0] + Math.cos(w) * 0.034, 1.23, p[2] + Math.sin(w) * 0.034], 0.004, tint(M.paper, q % 2 ? '#e8e0d0' : '#d84a3a'), 3); } }
    for (let q = 0; q < 9; q++) { const a = cz + 1.0 + q * 0.13; if (a > zEnd - 0.6) break; const p = A(a, 1.49, 0.12); k.box(p[0] - 0.02, 1.565, p[2] - 0.05, p[0] + 0.02, 1.7, p[2] + 0.05, tint(M.paper, ['#c83a2a', '#d8a832', '#2a5a94', '#3a7a4a', '#e0d4b4'][q % 5]), { occlude: false }); leaf(k, A, a - 0.035, a + 0.035, 1.61, 1.67, 0.142, tint(M.paper, '#f0e8d0')); } });
  // takeout by the door: a pastry case, waxed bags and cups on it, the board over it
  const t0 = s.z0 + 0.45, tl = Math.min(1.7, cz - t0 - 0.15);
  if (tl > 0.9 && clear(s, Math.min(wx, wx + n * 0.62), Math.max(wx, wx + n * 0.62), t0, t0 + tl)) { P.displayCase(k, { x: wx + n * 0.62, z: n > 0 ? t0 : t0 + tl, yaw: n > 0 ? -Math.PI / 2 : Math.PI / 2 }, tl, { goods: 'pastry', d: 0.6 });
    for (let q = 0; q < 3; q++) for (let u = 0; u < 5; u++) { const p = A(t0 + 0.2 + q * 0.1, 1.0 + u * 0.028, 0.25); k.cyl(p[0], 1.0 + u * 0.028, p[2], 0.036, 0.09, tint(M.paper, '#e8e4d6'), seg, { r1: 0.043, top: u === 4 }); }
    { const p = A(t0 + 0.75, 1.0, 0.26); for (let u = 0; u < 4; u++) k.obox(p[0], 1.012 + u * 0.022, p[2], 0.09, 0.01, 0.15, (R() - 0.5) * 0.12, tint(M.paper, '#b8986a'), { occlude: false }); }
    card(k, wx + n * 0.03, 1.95, t0 + tl / 2, tl, 0.62, n, 0, 'shop_board', '#ORDERS TO GO|COFFEE~.25|DANISH~.35|BUTTERED ROLL~.20|EGG SALAD ON RYE~.85'); k.light(wx + n * 0.7, 1.5, t0 + tl / 2, [1, 0.9, 0.74], 0.8, 'tube', undefined, 2, true); }
  // the narrow side: a stand-up shelf under a long mirror, stools tucked away, photographs and coat hooks above
  if (!booths) { const a0 = s.z0 + 2.7, a1 = s.z1 - 1.9; if (a1 - a0 > 2) {
    slab(k, O, a0, a1, 1.02, 1.055, 0, 0.27, PINK); slab(k, O, a0, a1, 1.025, 1.05, 0.27, 0.276, CH); { const p = O((a0 + a1) / 2, 1.03, 0.13); k.collider({ c: p, h: [0.13, 0.03, (a1 - a0) / 2], yaw: 0 }); const q = O(a0, 0, 0), w = O(a1, 0, 0.27); k.record('shelf', q[0], 1.02, q[2], w[0], 1.055, w[2]); }
    for (let a = a0 + 0.2; a < a1; a += 0.95) { rod(k, O, [a, 0.78, 0.01], [a, 1.02, 0.23], 0.011, CH, 6); slab(k, O, a - 0.012, a + 0.012, 0.74, 1.02, 0, 0.012, CH); }
    // the day's specials lettered on paper and tacked up in a row, a soda fountain's worth of them, sun-yellowed
    { const SP = ['MEAT LOAF|WITH 2 VEG|1.65', 'CHICKEN SOUP|CUP .35|BOWL .55', 'LIVER|& ONIONS 1.75', 'BLT|ON TOAST~.95', 'EGG CREAM|OUR OWN SYRUP~.35', 'TODAY|SPLIT PEA SOUP~.45', 'FRESH PIE|A LA MODE~.75', 'GRILLED CHEESE|W/ TOMATO~.80', 'NO CHECKS|PLEASE', 'WESTERN|OMELET 1.35', 'RICE|PUDDING .40', 'HOT PASTRAMI|ON RYE 1.60'];
      for (let a = a0 + 0.3, q = 0; a < a1 - 0.2; a += 0.56 + (q % 3) * 0.04, q++) { const y = 1.74 + ((q * 5) % 3 - 1) * 0.05, w = q % 4 === 2 ? 0.5 : 0.44, h = q % 4 === 2 ? 0.26 : 0.32; card(k, ox - n * 0.004, y, a, w, h, -n, 0, 'shop_board', SP[q % SP.length]); for (const e of [-1, 1]) leaf(k, O, a + e * w * 0.44 - 0.012, a + e * w * 0.44 + 0.012, y + h / 2 - 0.02, y + h / 2 + 0.025, 0.006, tint(M.paper, '#d8cfa8')); } }
    for (let a = a0 + 0.35, q = 0; a < a1 - 0.2; a += 0.62, q++) { const p = O(a, 1.055, 0.14); if (q % 3 === 0) { k.box(p[0] - 0.05, 1.055, p[2] - 0.06, p[0] + 0.05, 1.17, p[2] + 0.06, CH, { occlude: false }); const g = O(a + 0.15, 1.055, 0.13); k.cyl(g[0], 1.055, g[2], 0.03, 0.1, tint(M.glass, '#efeade'), 8); k.cyl(g[0], 1.155, g[2], 0.031, 0.03, CH, 8, { r1: 0.01 }); } else if (R() < 0.7) { k.cyl(p[0], 1.055, p[2], 0.07, 0.008, M.porcelain, 12); k.cyl(p[0], 1.063, p[2], 0.034, 0.065, M.porcelain, 10, { r1: 0.042, top: false }); k.cyl(p[0], 1.115, p[2], 0.037, 0.003, tint(M.paper, '#3a2214'), 10); } else { const g = O(a, 1.055, 0.15); k.obox(g[0], 1.06, g[2], 0.13, 0.006, 0.1, 0.2, tint(M.newsprint, '#d4ccb6'), { occlude: false }); } }
    for (let a = a0 + 0.3, q = 0; a < a1 - 0.2; a += 0.78, q++) { const w = q % 3 === 1 ? 0.5 : 0.36, h = q % 3 === 1 ? 0.36 : 0.44, y = 2.5 + (q % 2) * 0.05; slab(k, O, a - w / 2 - 0.025, a + w / 2 + 0.025, y - h / 2 - 0.025, y + h / 2 + 0.025, 0, 0.02, q % 2 ? OAK_DK : M.black); const p = O(a, y, 0.022); k.artSlot('photo', p[0], y, p[2], w, h, -n, 0); } } }
  // the back counter: brushed steel up the wall behind it, in sheets with a cap and screws; plates in stacks, glasses upside down on a rack, soup in its warmers
  { const SS = tint(M.mirror, '#9fa09a'), a0 = cz, a1 = zEnd, n0 = Math.max(1, Math.round((a1 - a0) / 1.22)), sw = (a1 - a0) / n0, STL = tint(M.steel, '#b0b2ad');
    for (let q = 0; q < n0; q++) { slab(k, A, a0 + q * sw + 0.004, a0 + (q + 1) * sw - 0.004, 0.94, 1.44, 0, 0.04, SS); slab(k, A, a0 + (q + 1) * sw - 0.014, a0 + (q + 1) * sw + 0.014, 0.94, 1.44, 0.04, 0.043, STL); if (!k.low) for (const y of [1.0, 1.2, 1.4]) rod(k, A, [a0 + (q + 1) * sw, y, 0.042], [a0 + (q + 1) * sw, y, 0.046], 0.005, CH, 5); }
    slab(k, A, a0, a1, 1.43, 1.445, 0, 0.046, STL); slab(k, A, a0, a1, 0.92, 0.95, 0, 0.055, STL);
    // the range at the kitchen end: a broiler and open burners with stock pots, under a hood that has seen twenty years of bacon
    const c1 = zEnd - 0.12, c0 = Math.max(cz + (zEnd - cz) * 0.66, c1 - 1.9), IRN = tint(M.steel, '#2b2927', { wear: 0.8 }), GR = tint(M.paper, '#5a4220', { wear: 0.9 });
    slab(k, A, c0, c1, 0.92, 1.09, 0.04, 0.6, tint(M.steel, '#8f918c')); slab(k, A, c0 + 0.03, c1 - 0.03, 1.09, 1.1, 0.07, 0.57, IRN); for (let q = 0; q < 6; q++) rod(k, A, [c0 + 0.14 + q * (c1 - c0 - 0.28) / 5, 1.0, 0.6], [c0 + 0.14 + q * (c1 - c0 - 0.28) / 5, 1.0, 0.628], 0.02, BLACKISH, 8);
    const half = c0 + (c1 - c0) * 0.52; for (let a = c0 + 0.06; a < half - 0.04; a += k.low ? 0.09 : 0.042) rod(k, A, [a, 1.115, 0.1], [a, 1.115, 0.54], 0.007, IRN, 4); for (const [a, o] of [[0.24, 0.2], [0.24, 0.43], [0.7, 0.2], [0.7, 0.43]] as [number, number][]) { const p = A(half + a, 1.1, o); k.tube(A(half + a - 0.13, 1.115, o), A(half + a + 0.13, 1.115, o), 0.007, IRN, 4); k.tube(A(half + a, 1.115, o - 0.1), A(half + a, 1.115, o + 0.1), 0.007, IRN, 4); k.cyl(p[0], 1.1, p[2], 0.05, 0.008, IRN, 10); }
    for (const [a, o, rr, h] of [[0.24, 0.24, 0.13, 0.2], [0.7, 0.42, 0.1, 0.12]] as [number, number, number, number][]) { const p = A(half + a, 1.123, o); turned(k, p[0], p[2], [[rr * 0.96, 1.123], [rr, 1.14], [rr, 1.123 + h], [rr * 1.04, 1.128 + h], [rr * 0.7, 1.15 + h]], tint(M.steel, '#a8a9a4'), 14); k.cyl(p[0], 1.15 + h, p[2], 0.018, 0.02, BLACKISH, 8); }
    k.variant('grill', NEAR, () => { for (let q = 0; q < 4; q++) { const p = A(c0 + 0.16 + (q % 2) * 0.2, 1.125, 0.2 + Math.floor(q / 2) * 0.2); k.cyl(p[0], 1.122, p[2], 0.05, 0.014, tint(M.paper, q === 3 ? '#8a4a30' : '#4a2a1a'), 10); } const e = A(c0 + 0.55, 1.13, 0.5); k.obox(e[0], 1.128, e[2], 0.045, 0.003, 0.05, 0.4, tint(M.steel, '#b0b2ad'), { occlude: false }); k.tube([e[0] + n * 0.04, 1.13, e[2]], [e[0] + n * 0.2, 1.17, e[2] + 0.05], 0.009, OAK_DK, 5); });
    // the hood: a lip, sloping sides to the wall, slatted filters under it, its duct, and what has run down and hardened
    const h0 = c0 - 0.08, h1 = c1 + 0.08, V = (a: number, y: number, o: number) => A(a, y, o), HD = tint(M.steel, '#8a8a82', { wear: 0.9 }); slab(k, A, h0, h1, 1.74, 1.9, 0, 0.72, HD);
    k.loft([[V(h0, 1.9, 0.004), V(h0, 1.9, 0.72), V(h1, 1.9, 0.72), V(h1, 1.9, 0.004)], [V(h0 + 0.3, 2.42, 0.004), V(h0 + 0.3, 2.42, 0.36), V(h1 - 0.3, 2.42, 0.36), V(h1 - 0.3, 2.42, 0.004)]], HD, { capEnd: true, flip: n < 0 }); { const p = A((h0 + h1) / 2, 2.42, 0.19); k.cyl(p[0], 2.4, p[2], 0.13, s.H - 2.4, tint(M.steel, '#7c7d77', { wear: 0.9 }), 12, { top: false }); }
    for (let a = h0 + 0.05; a < h1 - 0.05; a += k.low ? 0.16 : 0.07) slab(k, A, a, a + 0.03, 1.732, 1.742, 0.08, 0.66, IRN); const RB = rng(id + 'hood'); for (let q = 0; q < (k.low ? 8 : 26); q++) { const a = h0 + 0.03 + RB() * (h1 - h0 - 0.1), w = 0.006 + RB() * 0.02, d = 0.03 + RB() * 0.11; leaf(k, A, a, a + w, 1.9 - d, 1.9, 0.7215 + q * 0.00005, tint(GR, RB() < 0.5 ? '#4a3418' : '#6a4c22')); } slab(k, A, h0, h1, 1.735, 1.755, 0.715, 0.728, GR); { const p = A((h0 + h1) / 2, 1.82, 0.3); k.light(p[0] + n * 0.1, 1.68, p[2], [1, 0.86, 0.62], 0.9, 'bulb', undefined, 2, true); }
    // plates and bowls in stacks along the free counter, the glass rack over the sink end
    const PL = (a: number, o: number, cnt: number, rr: number) => { const p = A(a, 0.94, o); if (k.low) { k.cyl(p[0], 0.94, p[2], rr, cnt * 0.013, M.porcelain, 10); return; } for (let u = 0; u < cnt; u++) k.cyl(p[0] + (RB() - 0.5) * 0.004, 0.94 + u * 0.013, p[2] + (RB() - 0.5) * 0.004, rr * 0.62, 0.011, M.porcelain, 14, { r1: rr }); };
    for (let a = c0 - 0.2, q = 0; a > cz + (zEnd - cz) * 0.56 && q < 5; a -= 0.27, q++) PL(a, 0.4 - (q % 2) * 0.13, 7 + Math.floor(RB() * 9), q % 3 === 2 ? 0.085 : 0.125); }
  // light over the counter: a row of small enamel shades
  for (let a = cz + 0.6; a < zEnd - 0.2; a += 1.45) { const p = A(a, 0, face - 0.3); P.pendant(k, p[0], p[2], s.H, Math.max(0.6, s.H - 2.55), 1.7, tint(M.enamelGreen, '#7a2e22')); }
  useWear(k, s, id, { tiles: tint(M.subway, '#5d8478') }); rowLight(k, s.cell, 1.6);
}
