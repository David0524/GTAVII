/**
 * Entrance halls of the lead homes and Lisle's building (the per-room pictures of 23 Dec showed 100-180 m2 of bare floor):
 * columns and a beamed ceiling break the span, the floor gets a bordered field and a runner from the street door to the
 * elevator, and people have somewhere to wait. Every piece keeps clear of the walks door -> elevator and door -> stair.
 * Called last in each generator, so no roll of the flats above moves.
 */
import { M, type Mat, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as DM from '../../kit/domestic';
import * as CV from '../../kit/civic';
import { bb } from '../../kit/propsGap';
import { WALL_T } from '../common';

export interface LobbyBox { cell: number; x0: number; x1: number; zl: number; H: number; door: number; lift: number; stair: number }
const BRASS = tint(M.chrome, '#a88848');

/** distance from a spot to the two walks */
function clearOf(b: LobbyBox) {
  const seg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  return (x: number, z: number) => Math.min(seg(x, z, b.door, WALL_T, b.lift, b.zl), seg(x, z, b.door, WALL_T, b.stair, b.zl));
}
/** square columns on two lines, with a base, a cap and beams between them across the ceiling */
function bays(k: Kit, b: LobbyBox, face: Mat, beam: Mat, base: Mat, w = 0.24, drop = 0.28) {
  const far = clearOf(b), W = b.x1 - b.x0, D = b.zl - WALL_T, zs = [1, 2].map((q) => WALL_T + (D * q) / 3), xs = [b.x0 + W * 0.27, b.x1 - W * 0.27];
  for (const z of zs) {
    k.box(b.x0, b.H - drop, z - w, b.x1, b.H, z + w, beam, { occlude: false });
    for (const x of xs) if (far(x, z) > w + 0.62) {
      k.box(x - w, 0, z - w, x + w, b.H - drop, z + w, face, { collide: true });
      k.box(x - w - 0.02, 0, z - w - 0.02, x + w + 0.02, 0.18, z + w + 0.02, base, { occlude: false });
      k.box(x - w - 0.03, b.H - drop - 0.12, z - w - 0.03, x + w + 0.03, b.H - drop, z + w + 0.03, base, { occlude: false });
    }
  }
  for (const x of xs) k.box(x - w * 0.8, b.H - drop * 0.8, WALL_T, x + w * 0.8, b.H, b.zl, beam, { occlude: false });
}
/** a floor strip drawn along z then x, from the street door to the elevator */
function runner(k: Kit, b: LobbyBox, w: number, mat: Mat, edge?: Mat, up = 0) {
  const z1 = b.zl - 1.1, q = (x0: number, z0: number, x1: number, zz: number, y: number, m: Mat) => k.box(x0, 0.001, z0, x1, y + up, zz, m, { occlude: false });
  const e = edge ? 0.09 : 0;
  if (edge) { q(b.door - w - e, WALL_T + 0.35, b.door + w + e, z1 + e, 0.006, edge); q(Math.min(b.door, b.lift) - w - e, z1 - 2 * w - e, Math.max(b.door, b.lift) + w + e, z1 + e, 0.0062, edge); }
  q(b.door - w, WALL_T + 0.35, b.door + w, z1, 0.009, mat); q(Math.min(b.door, b.lift) - w, z1 - 2 * w, Math.max(b.door, b.lift) + w, z1, 0.0093, mat);
}
function border(k: Kit, b: LobbyBox, o: number, w: number, m: Mat, y = 0.0022) {
  for (const [ax, az, bx, bz] of [[b.x0 + o, WALL_T + o, b.x1 - o, WALL_T + o + w], [b.x0 + o, b.zl - o - w, b.x1 - o, b.zl - o], [b.x0 + o, WALL_T + o, b.x0 + o + w, b.zl - o], [b.x1 - o - w, WALL_T + o, b.x1 - o, b.zl - o]]) k.quad([ax, y, az], [bx - ax, 0, 0], [0, 0, bz - az], [0, 1, 0], m);
}
function ashStand(k: Kit, x: number, z: number, m: Mat = BRASS) { k.cyl(x, 0, z, 0.13, 0.02, m, 12); k.cyl(x, 0.02, z, 0.015, 0.55, m, 6); k.cyl(x, 0.56, z, 0.07, 0.05, m, 12, { r1: 0.1 }); k.cyl(x, 0.6, z, 0.085, 0.012, tint(M.concrete, '#b8ae98'), 10); }
function magazines(k: Kit, x: number, y: number, z: number) { const c = ['#b8503a', '#c8a850', '#3a5a78', '#e0d8c0']; for (let q = 0; q < 4; q++) k.obox(x + (q % 2) * 0.16 - 0.08, y + 0.004 + q * 0.004, z + (q > 1 ? 0.06 : -0.05), 0.105, 0.003, 0.14, q * 0.7 - 0.6, tint(M.paper, c[q])); }

/** 1962 co-op: glazed columns, a mosaic wall, planters, vinyl settees, the tenants' board, laundry carts, a rubber runner. */
export function dressCoopLobby(k: Kit, b: LobbyBox) {
  k.use(b.cell); const far = clearOf(b), D = b.zl - WALL_T, W = b.x1 - b.x0;
  k.fillOf(b.cell, 0.45, 0.7);
  bays(k, b, tint(M.subway, '#4f7f7a'), tint(M.ceilingPlaster, '#cfc8b4'), tint(M.steel, '#8a8a84'), 0.22, 0.24);
  border(k, b, 0.55, 0.3, tint(M.terrazzo, '#5a6a62')); for (let q = 1; q < 6; q++) k.box(b.x0 + 0.85, 0.0004, WALL_T + (D * q) / 6 - 0.004, b.x1 - 0.85, 0.0024, WALL_T + (D * q) / 6 + 0.004, BRASS, { occlude: false });
  runner(k, b, 0.55, tint(M.rubber, '#2a2a28'));
  // a glazed band round the walls at wainscot height, darker than the tile above it
  for (const [x, n] of [[b.x0, 1], [b.x1, -1]]) { k.box(Math.min(x, x + n * 0.012), 0.12, WALL_T + 0.1, Math.max(x, x + n * 0.012), 1.15, b.zl - 0.05, tint(M.subway, '#7f9a8c'), { occlude: false }); k.box(Math.min(x, x + n * 0.02), 1.15, WALL_T + 0.1, Math.max(x, x + n * 0.02), 1.2, b.zl - 0.05, tint(M.subway, '#3a4a44'), { occlude: false }); }
  // the mosaic: a woven pattern of glazed squares in the trade's colors, 3.6 x 1.5 m on the long wall
  { const cols = ['#b8543a', '#d8a848', '#2f6a78', '#e4dcc4', '#3a4a5a', '#7a9a6a'], s = k.low ? 0.3 : 0.15, z0 = WALL_T + D * 0.42, nz = Math.round(3.6 / s), ny = Math.round(1.5 / s);
    k.box(b.x1 - 0.03, 1.27, z0 - 0.04, b.x1, 1.27 + ny * s + 0.06, z0 + nz * s + 0.04, tint(M.steel, '#6a6a62'), { occlude: false });
    for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) { const warp = (i * 3 + j * 5) % 7, c = (Math.floor(i / 4) + Math.floor(j / 3)) % 2 ? [0, 1, 3][warp % 3] : [2, 4, 5][(warp + (i >> 3)) % 3]; k.quad([b.x1 - 0.034, 1.3 + j * s + 0.006, z0 + i * s + s - 0.006], [0, 0, -(s - 0.012)], [0, s - 0.012, 0], [-1, 0, 0], tint(M.porcelain, cols[c])); } }
  k.at(0, () => {
    // waiting: two settees and a chair round a low table, off the walk
    const sx = b.x0 + 0.62, sz = WALL_T + D * 0.5, seat = tint(M.vinylGreen, '#3f5f54');
    if (far(sx + 1.6, sz) > 0.5 || far(sx, sz) > 1.2) {
      P.sofa(k, { x: sx, z: sz, yaw: -Math.PI / 2 }, 1.9, seat);
      if (far(sx + 1.25, sz) > 1.0) { P.table(k, { x: sx + 1.05, z: sz, yaw: Math.PI / 2 }, 1.0, 0.5, M.woodLight, 0.42, M.woodLight); magazines(k, sx + 1.05, 0.42, sz - 0.2); }
      P.armchair(k, { x: sx + 0.35, z: sz + 1.75, yaw: 0 }, tint(M.vinylOrange, '#a8603a')); ashStand(k, sx - 0.1, sz - 1.25, tint(M.chrome, '#a8a49a'));
    }
    // brick planters with snake plants and ferns: under the window, and at the foot of the mosaic
    for (const [px, pz, len] of [[b.x1 - 0.34, WALL_T + D * 0.42 + 1.8, 2.6], [b.x0 + 0.34, WALL_T + D * 0.5 - 3.0, 1.5]] as number[][]) if (far(px, pz) > 1.1) {
      k.box(px - 0.26, 0, pz - len / 2, px + 0.26, 0.46, pz + len / 2, tint(M.brick, '#a88a70'), { collide: 'cover' }); k.box(px - 0.2, 0.46, pz - len / 2 + 0.06, px + 0.2, 0.47, pz + len / 2 - 0.06, tint(M.concrete, '#3a2a1c'), { occlude: false });
      for (let q = 0; q < len / 0.22; q++) for (let h = 0; h < 3; h++) { const zz = pz - len / 2 + 0.16 + q * 0.21, a = q * 2.4 + h * 2.1, L = 0.32 + ((q * 7 + h * 3) % 5) * 0.07; k.tube([px + Math.cos(a) * 0.06, 0.46, zz], [px + Math.cos(a) * 0.14, 0.46 + L, zz + Math.sin(a) * 0.09], 0.017, tint(M.enamelGreen, h % 2 ? '#4a6a3a' : '#6a8248'), 4); }
    }
    // the tenants' corner by the mail: a parcel table with the sign-in book, a wastebasket, two laundry carts, a stroller's worth of clutter
    { const z = WALL_T + 3.0; if (far(b.x0 + 0.35, z) > 1.0) { P.table(k, { x: b.x0 + 0.36, z, yaw: -Math.PI / 2 }, 1.1, 0.5, tint(M.formicaCream, '#d8ccb0'), 0.78); for (const [dz, s, c] of [[-0.3, 0.16, '#b89868'], [0.02, 0.11, '#c8a878'], [0.32, 0.13, '#a88858']] as [number, number, string][]) k.box(b.x0 + 0.24, 0.78, z + dz - s, b.x0 + 0.5, 0.78 + s * 1.4, z + dz + s, tint(M.paper, c)); P.trashCan(k, b.x0 + 0.35, z + 0.95); } }
    for (const [q, cz] of [b.zl - 0.75, b.zl - 1.55].entries()) { const cx = b.x0 + 0.42; if (far(cx, cz) < 1.0) continue;
      const wire = tint(M.chrome, '#9a9a94'); for (const y of [0.3, 0.62, 0.92]) for (const [ax, az, bx, bz] of [[-0.24, -0.28, 0.24, -0.28], [0.24, -0.28, 0.24, 0.28], [0.24, 0.28, -0.24, 0.28], [-0.24, 0.28, -0.24, -0.28]]) k.tube([cx + ax, y, cz + az], [cx + bx, y, cz + bz], 0.008, wire, 4);
      for (const [ax, az] of [[-0.24, -0.28], [0.24, -0.28], [0.24, 0.28], [-0.24, 0.28]]) { k.tube([cx + ax, 0.06, cz + az], [cx + ax, 0.92, cz + az], 0.009, wire, 4); k.cyl(cx + ax, 0, cz + az, 0.03, 0.06, M.rubber, 8); }
      k.box(cx - 0.22, 0.31, cz - 0.26, cx + 0.22, q ? 0.7 : 0.55, cz + 0.26, tint(M.fabricCamel, q ? '#d8d0c0' : '#8a9ab0'), { collide: 'cover' }); }
    for (const rx of [b.x0 + 1.6, b.x1 - 1.6]) if (Math.abs(rx - b.door) > 1.6) P.radiator(k, { x: rx, z: WALL_T + 0.14, yaw: Math.PI }, 1.1, tint(M.enamelCream, '#b8b098'));
    // fire hose cabinet, house rules in a frame, the wall phone to the porter
    k.box(b.x1 - 0.13, 0.95, b.zl - 1.5, b.x1, 1.75, b.zl - 0.95, tint(M.paintRed, '#a02018'), { occlude: false }); k.box(b.x1 - 0.135, 1.02, b.zl - 1.43, b.x1 - 0.13, 1.68, b.zl - 1.02, tint(M.steel, '#3a3a36'), { occlude: false });
  });
  k.box(b.x1 - 0.03, 1.35, WALL_T + 1.2, b.x1, 1.95, WALL_T + 1.65, M.woodDark, { occlude: false }); k.artSlot('notice', b.x1 - 0.035, 1.65, WALL_T + 1.425, 0.38, 0.52, -1, 0);
  P.wallClock(k, (b.x0 + b.lift) / 2 - 0.6, Math.min(b.H - 0.5, 2.7), b.zl - 0.03, 0, -1);
  if (W > 6) for (const x of [b.x0 + W * 0.13, b.x1 - W * 0.13]) for (const q of [1, 3, 5]) { const z = WALL_T + (D * q) / 6; k.cyl(x, b.H - 0.1, z, 0.16, 0.1, tint(M.bulb, '#ffe8c0', { e: 0.8 }), 14); k.cyl(x, b.H - 0.03, z, 0.18, 0.03, tint(M.chrome, '#a8a49a'), 14); k.light(x, b.H - 0.3, z, [1, 0.88, 0.68], 0.9, 'bulb'); }
}

/** Prewar: marble piers and beams, a bordered floor, a Persian runner, a fireside settee group, console, sconces, the desk's kit. */
export function dressPrewarLobby(k: Kit, b: LobbyBox) {
  k.use(b.cell); const far = clearOf(b), D = b.zl - WALL_T;
  k.fillOf(b.cell, 0.6, 0.7);
  bays(k, b, tint(M.marble, '#b8a88e'), tint(M.ceilingPlaster, '#d8ccb0'), tint(M.marble, '#4a3a30'), 0.3, 0.4);
  border(k, b, 0.6, 0.32, tint(M.marble, '#3a4a40')); border(k, b, 1.1, 0.05, BRASS, 0.0026);
  runner(k, b, 0.7, tint(M.carpetRed, '#6a2a24'), tint(M.carpetGreen, '#2a3428'));
  for (const [x, n] of [[b.x0, 1], [b.x1, -1]]) { k.box(Math.min(x, x + n * 0.05), 0, WALL_T, Math.max(x, x + n * 0.05), 0.22, b.zl, tint(M.marble, '#4a3a30'), { occlude: false }); k.box(Math.min(x, x + n * 0.09), b.H - 0.22, WALL_T, Math.max(x, x + n * 0.09), b.H, b.zl, tint(M.ceilingPlaster, '#d8ccb0'), { occlude: false });
    for (const q of [1, 2]) { const z = WALL_T + (D * q) / 3, s = x + n * 0.14; k.box(Math.min(x, x + n * 0.06), 1.75, z - 0.06, Math.max(x, x + n * 0.06), 2.15, z + 0.06, BRASS, { occlude: false }); for (const dz of [-0.13, 0.13]) { k.tube([x + n * 0.05, 1.85, z], [s, 1.9, z + dz], 0.01, BRASS, 5); k.cyl(s, 1.9, z + dz, 0.055, 0.13, tint(M.paper, '#f0dcb0', { e: 0.6 }), 10, { r1: 0.035 }); } k.light(x + n * 0.3, 2.05, z, [1, 0.8, 0.52], 1.0, 'shade'); } }
  k.at(0, () => {
    // fireside: a carved marble mantel on the left wall with a settee and two club chairs before it on a rug
    const fx = b.x0, fz = WALL_T + D * 0.5, stone = tint(M.marble, '#cabda4');
    k.box(fx, 0, fz - 0.95, fx + 0.22, 1.12, fz - 0.6, stone, { collide: true }); k.box(fx, 0, fz + 0.6, fx + 0.22, 1.12, fz + 0.95, stone, { collide: true }); k.box(fx, 0.88, fz - 0.6, fx + 0.22, 1.12, fz + 0.6, stone, { occlude: false }); k.box(fx, 1.12, fz - 1.08, fx + 0.32, 1.19, fz + 1.08, stone, { collide: true });
    k.box(fx + 0.01, 0, fz - 0.6, fx + 0.02, 0.88, fz + 0.6, tint(M.black, '#141210'), { occlude: false }); k.box(fx, 0, fz - 0.95, fx + 0.6, 0.03, fz + 0.95, tint(M.marble, '#4a3a30'), { occlude: false }); for (const dz of [-0.3, 0.3]) { k.tube([fx + 0.3, 0.03, fz + dz], [fx + 0.3, 0.42, fz + dz], 0.018, BRASS, 6); k.cyl(fx + 0.3, 0.42, fz + dz, 0.035, 0.06, BRASS, 8); }
    k.cyl(fx + 0.16, 1.19, fz, 0.1, 0.24, BRASS, 12, { r1: 0.07 }); for (const dz of [-0.75, 0.75]) k.cyl(fx + 0.16, 1.19, fz + dz, 0.05, 0.3, BRASS, 8, { r1: 0.02 });
    P.mirror(k, { x: fx + 0.02, z: fz, yaw: -Math.PI / 2 }, 1.5, 1.2, 1.35);
    CV.rug(k, fx + 0.75, fz - 1.5, fx + 3.3, fz + 1.5, 0, tint(M.carpetRed, '#7a3a2a'), tint(M.carpetGreen, '#2a3a44'), tint(M.paper, '#d8c8a0'));
    if (far(fx + 2.8, fz) > 1.2) P.sofa(k, { x: fx + 2.75, z: fz, yaw: Math.PI / 2 }, 1.9, tint(M.fabricBrown, '#5a4430'));
    for (const s of [-1, 1]) P.armchair(k, { x: fx + 1.35, z: fz + s * 1.55, yaw: s > 0 ? 0 : Math.PI }, tint(M.vinylBrown, '#6a3a24'));
    DM.floorLamp(k, fx + 0.45, fz - 1.75); ashStand(k, fx + 0.5, fz + 1.5);
    // palms at the piers, a console with a lamp and the evening papers on the desk side
    for (const [x, z] of [[b.x0 + 0.6, WALL_T + 2.0], [b.x1 - 0.6, b.zl - 2.0], [b.x0 + 0.6, b.zl - 2.0]]) if (far(x, z) > 1.1) CV.pottedPalm(k, x, z, BRASS, 1.7);
    { const cx = b.x1 - 0.24, cz = WALL_T + D * 0.62; if (far(cx, cz) > 1.0) { k.box(cx - 0.2, 0.78, cz - 0.7, cx + 0.2, 0.83, cz + 0.7, tint(M.marble, '#4a3a30'), { collide: 'cover' }); for (const dz of [-0.62, 0.62]) for (const dx of [-0.15, 0.15]) k.cyl(cx + dx, 0, cz + dz, 0.02, 0.78, M.woodDark, 8, { r1: 0.032 }); bb(k, { x: cx, z: cz, yaw: 0 }, -0.18, 0.66, -0.66, 0.18, 0.78, 0.66, M.woodDark, 0.01);
      k.cyl(cx, 0.83, cz - 0.42, 0.07, 0.3, tint(M.porcelain, '#3a5a6a'), 12, { r1: 0.04 }); k.cyl(cx, 1.13, cz - 0.42, 0.17, 0.2, tint(M.paper, '#f0dcb0', { e: 0.55 }), 14, { r1: 0.11 }); k.light(cx - 0.05, 1.25, cz - 0.42, [1, 0.8, 0.52], 0.9, 'shade'); magazines(k, cx, 0.83, cz + 0.25);
      P.mirror(k, { x: b.x1 - 0.02, z: cz, yaw: Math.PI / 2 }, 0.9, 1.1, 1.25); } }
    // on the doorman's desk: the house phone, the call log, a brass lamp; the parcel shelf behind
    { const dx = b.x1 - 0.8, dz = WALL_T + 1.8; k.box(dx - 0.14, 1.05, dz - 0.48, dx + 0.12, 1.13, dz - 0.26, M.black, { occlude: false }); k.obox(dx, 1.16, dz - 0.37, 0.03, 0.02, 0.11, 0.1, M.black); k.box(dx - 0.12, 1.05, dz - 0.1, dx + 0.14, 1.07, dz + 0.24, tint(M.paper, '#e4d8b8'), { occlude: false }); k.cyl(dx, 1.05, dz + 0.5, 0.06, 0.02, BRASS, 10); k.cyl(dx, 1.07, dz + 0.5, 0.01, 0.26, BRASS, 6); k.box(dx - 0.06, 1.31, dz + 0.36, dx + 0.06, 1.37, dz + 0.64, tint(M.enamelGreen, '#2a5a3a'), { occlude: false }); k.light(dx, 1.26, dz + 0.5, [1, 0.82, 0.55], 0.5, 'bulb');
      for (const y of [1.5, 1.85]) { k.box(b.x1 - 0.26, y, dz - 0.7, b.x1, y + 0.03, dz + 0.7, M.woodDark, { occlude: false }); for (let q = 0; q < 4; q++) { const s = 0.09 + ((q * 5 + Math.round(y * 10)) % 4) * 0.025; k.box(b.x1 - 0.22, y + 0.03, dz - 0.55 + q * 0.33 - s, b.x1 - 0.04, y + 0.03 + s * 1.6, dz - 0.55 + q * 0.33 + s, tint(M.paper, ['#b89868', '#d8ccb0', '#a88858', '#8a9ab0'][q])); } } }
    k.cyl(b.x1 - 0.3, 0, WALL_T + 0.4, 0.13, 0.5, BRASS, 12, { collide: true }); for (let q = 0; q < 3; q++) k.tube([b.x1 - 0.34 + q * 0.04, 0.1, WALL_T + 0.38], [b.x1 - 0.38 + q * 0.07, 0.86, WALL_T + 0.36 + q * 0.03], 0.02, M.black, 5);   // umbrellas
  });
  P.wallClock(k, (b.x0 + b.lift) / 2 - 0.9, 2.9, b.zl - 0.03, 0, -1);
}

/** The office lobby: the same marble order at a bigger scale, a runner, the starter's podium, urns and settles by the piers. */
export function dressOfficeHall(k: Kit, b: LobbyBox) {
  k.use(b.cell); const far = clearOf(b), D = b.zl - WALL_T, W = b.x1 - b.x0;
  k.fillOf(b.cell, 0.4, 0.55);
  bays(k, b, tint(M.marble, '#a8957c'), tint(M.ceilingPlaster, '#d8ccb0'), tint(M.marble, '#3f342c'), 0.34, 0.42);
  border(k, b, 1.15, 0.3, tint(M.marble, '#3a4a40'), 0.0095); border(k, b, 1.55, 0.04, BRASS, 0.0098);
  runner(k, b, 0.75, tint(M.rubber, '#2c2826'), tint(M.rubber, '#4a2420'), 0.006);   // over the field already laid
  k.at(0, () => {
    const far2 = (x: number, z: number) => far(x, z) > 0.95;
    for (const q of [1, 2]) for (const x of [b.x0 + W * 0.27, b.x1 - W * 0.27]) { const z = WALL_T + (D * q) / 3; if (!far2(x, z)) continue;   // a settle against each pier, a sand urn at its corner
      if (far2(x, z - 0.62)) { P.bench(k, { x: x - 0.6, z: z - 0.58, yaw: 0 }, 1.2, tint(M.woodDark, '#4a2e1a')); k.cyl(x + 0.78, 0, z - 0.5, 0.15, 0.55, BRASS, 12, { collide: true, r1: 0.18 }); k.cyl(x + 0.78, 0.55, z - 0.5, 0.16, 0.012, tint(M.concrete, '#c8b890'), 10); } }
    { const px = Math.min(b.x1 - 1.0, b.lift + 1.7), pz = b.zl - 1.7; if (far2(px, pz)) { bb(k, { x: px, z: pz, yaw: 0 }, -0.3, 0, -0.24, 0.3, 1.02, 0.24, tint(M.woodDark, '#5a3820'), 0.015, { collide: 'cover' }); for (const y of [0.1, 0.86]) k.box(px - 0.31, y, pz - 0.25, px + 0.31, y + 0.03, pz + 0.25, BRASS, { occlude: false }); k.box(px - 0.2, 1.02, pz - 0.15, px + 0.12, 1.035, pz + 0.12, tint(M.paper, '#e4d8b8'), { occlude: false }); k.cyl(px + 0.22, 1.02, pz, 0.03, 0.09, tint(M.enamelWhite, '#e8e4d8'), 10); } }
    for (const [x, z] of [[b.x0 + W * 0.27, WALL_T + D / 2], [b.x1 - W * 0.27, WALL_T + D / 2]]) if (far(x, z) > 1.3) CV.pottedPalm(k, x, z, BRASS, 1.9);
  });
  for (const x of [b.x0 + W * 0.135, (b.x0 + b.x1) / 2, b.x1 - W * 0.135]) for (const q of [1, 5]) { const z = WALL_T + (D * q) / 6, y = b.H - 1.0; k.cyl(x, y + 0.3, z, 0.01, 0.7, BRASS, 5, { top: false }); k.cyl(x, y, z, 0.18, 0.3, tint(M.paper, '#f0dcb0', { e: 0.7 }), 14, { r1: 0.13 }); for (const yy of [y - 0.02, y + 0.29]) k.cyl(x, yy, z, 0.2, 0.03, BRASS, 14); k.light(x, y - 0.1, z, [1, 0.8, 0.52], 1.5, 'shade'); }
}
