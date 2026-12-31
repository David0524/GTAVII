/**
 * The Shamrock Rail, W 31st St & 8th Ave (content: interior.shamrock_rail; M7 o7, o8: Carl Mayhew on the last stool). A
 * 1910s saloon that never got money for a new front room: a paneled mahogany bar and an arched back bar, wooden booths,
 * a worn hex floor, nicotine over a dark wainscot, forty years of framed fighters. By day the window and the tube over the
 * bottles light it; by night the amber shades over the bar, the booth lamps and the neon do.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as G from '../../kit/propsGap';
import * as W from '../../kit/wear';
import { type GenCtx, shopShell, backRoom, doorPath } from '../common';
import { grime } from '../grime';

const OAK = tint(M.woodDark, '#5a3420', { wear: 0.7 }), OAK_D = tint(M.woodDark, '#3c2214', { wear: 0.6 }), OAK_L = tint(M.wood, '#7d5230', { wear: 0.8 }), BRASS = tint(M.chrome, '#b0904c'), LEATHER = tint(M.vinylBrown, '#4c2519');
const h2 = (a: number, b: number) => { const s = Math.sin(a * 91.7 + b * 247.3) * 43758.5453; return s - Math.floor(s); };

/** raised panels on a vertical face: `along` runs +z from z0 to z1 at plane x, facing nx */
function panels(k: Kit, x: number, nx: number, z0: number, z1: number, y0: number, y1: number, n: number) {
  const w = (z1 - z0) / n; for (let q = 0; q < n; q++) { const a = z0 + q * w + 0.07, b = z0 + (q + 1) * w - 0.07, X = (d: number) => x + nx * d;
    k.bbox(X(0.012), (y0 + y1) / 2, (a + b) / 2, 0.012, (y1 - y0) / 2, (b - a) / 2, 0, OAK_L, 0.008); k.bbox(X(0.022), (y0 + y1) / 2, (a + b) / 2, 0.012, (y1 - y0) / 2 - 0.05, (b - a) / 2 - 0.05, 0, OAK, 0.01); }
}

/** a wooden booth against the x1 wall: two high-backed settles facing each other along z over a scarred table */
function settle(k: Kit, x0: number, x1: number, z: number, len: number, seed: number) {
  const f = { x: 0, z: 0, yaw: 0 };
  for (const [zb, s] of [[z, 1], [z + len, -1]] as [number, number][]) {
    G.bb(k, f, x0, 0, Math.min(zb, zb + s * 0.05), x1, 1.28, Math.max(zb, zb + s * 0.05), OAK, 0.012, { collide: true }); G.bb(k, f, x0 - 0.03, 1.28, zb - 0.04 + s * 0.025, x1, 1.34, zb + 0.04 + s * 0.025, OAK_D, 0.015);
    G.bb(k, f, x0, 0, Math.min(zb, zb + s * 0.5), x0 + 0.045, 0.62, Math.max(zb, zb + s * 0.5), OAK_D, 0.015); k.box(x0 + 0.05, 0, Math.min(zb + s * 0.42, zb + s * 0.46), x1, 0.4, Math.max(zb + s * 0.42, zb + s * 0.46), OAK_D);
    G.bb(k, f, x0 + 0.05, 0.4, Math.min(zb + s * 0.05, zb + s * 0.5), x1, 0.48, Math.max(zb + s * 0.05, zb + s * 0.5), LEATHER, 0.035); for (let q = 0; q < 3; q++) { const w = (x1 - x0 - 0.1) / 3, a = x0 + 0.05 + q * w; G.bb(k, f, a + 0.04, 0.56, Math.min(zb + s * 0.05, zb + s * 0.075), a + w - 0.04, 1.18, Math.max(zb + s * 0.05, zb + s * 0.075), OAK_L, 0.01); }
    k.tube([x0 + 0.1, 1.34, zb + s * 0.025], [x0 + 0.1, 1.72, zb + s * 0.025], 0.014, BRASS, 6); k.tube([x0 + 0.1, 1.72, zb + s * 0.025], [x0 + 0.03, 1.76, zb + s * 0.025], 0.01, BRASS, 5);   // a coat hook on every settle
  }
  const zm = z + len / 2; G.bb(k, f, x0 + 0.06, 0.72, zm - 0.34, x1, 0.76, zm + 0.34, OAK_L, 0.014, { collide: 'cover' }); k.cyl(x0 + 0.45, 0, zm, 0.2, 0.03, M.black, 12); k.cyl(x0 + 0.45, 0.03, zm, 0.035, 0.69, M.black, 8);
  k.cyl(x1 - 0.18, 0.76, zm + 0.05, 0.06, 0.022, tint(M.glass, '#6a4a2a'), 10); if (h2(seed, 1) < 0.7) { k.cyl(x0 + 0.3, 0.76, zm - 0.18, 0.033, 0.14, tint(M.glass, '#b08038'), 10, { glass: true, r1: 0.04 }); k.cyl(x0 + 0.42, 0.76, zm + 0.2, 0.033, 0.14, M.glass, 10, { glass: true, r1: 0.04 }); }
  k.box(x1 - 0.3, 0.76, zm - 0.24, x1 - 0.18, 0.86, zm - 0.14, M.chrome); for (const dz of [0.16, 0.22]) k.cyl(x1 - 0.12, 0.76, zm + dz, 0.02, 0.08, M.glass, 8);
}

export function genShamrock(c: GenCtx) {
  const { k } = c, low = k.low;
  const s = shopShell(c, 'bar', { wall: tint(M.plasterCream, '#a88a5a', { wear: 1.1 }), floor: tint(M.hexWhite, '#8f8168', { wear: 1.3 }), ceil: tint(M.tin, '#8a7450', { wear: 1.2 }) });
  k.haze = 0.018; k.fillOf(s.cell, 0.2); k.use(s.cell);
  const x0 = s.x0, x1 = s.x1, H = s.H, bz0 = Math.max(s.z0 + 1.5, doorPath(s).x0 < x0 + 2.8 ? doorPath(s).z + 0.1 : 0), bz1 = s.z1 - 1.9, L = bz1 - bz0, barX = x0 + 1.95, sx = barX + 0.45;
  // ---------------------------------------------------------------- the bar: paneled front, rounded rail, brass foot rail, taps
  k.box(barX - 0.58, 0, bz0, barX - 0.02, 1.02, bz1, OAK, { collide: true }); k.box(barX - 0.02, 0, bz0, barX + 0.012, 0.16, bz1, OAK_D, { occlude: false }); panels(k, barX - 0.02, 1, bz0, bz1, 0.22, 0.94, Math.max(4, Math.round(L / 0.95)));
  k.bbox(barX - 0.22, 1.055, (bz0 + bz1) / 2, 0.42, 0.033, L / 2 + 0.05, 0, tint(M.woodDark, '#6b3d22', { wear: 0.9 }), 0.02); k.tube([barX + 0.2, 1.065, bz0 - 0.05], [barX + 0.2, 1.065, bz1 + 0.05], 0.036, LEATHER, low ? 6 : 12);
  k.tube([barX + 0.24, 0.19, bz0 + 0.1], [barX + 0.24, 0.19, bz1 - 0.1], 0.025, BRASS, low ? 6 : 12); for (let z = bz0 + 0.3; z < bz1; z += 1.2) { k.tube([barX + 0.24, 0.19, z], [barX, 0.26, z], 0.012, BRASS, 5); k.tube([barX + 0.24, 0.19, z], [barX + 0.24, 0, z], 0.012, BRASS, 5); }
  { const z = bz0 + L * 0.36; k.bbox(barX - 0.36, 1.2, z, 0.05, 0.115, 0.26, 0, M.chrome, 0.02); for (let q = 0; q < 4; q++) { const zz = z - 0.18 + q * 0.12; k.tube([barX - 0.3, 1.26, zz], [barX - 0.26, 1.22, zz], 0.011, M.chrome, 6); k.cyl(barX - 0.36, 1.31, zz, 0.013, 0.17, [M.paintRed, tint(M.paintDarkGreen, '#2f5a34'), M.enamelWhite, M.black][q], 8, { r1: 0.021 }); } k.box(barX - 0.33, 1.088, z - 0.28, barX - 0.17, 1.094, z + 0.28, M.steel, { occlude: false }); }
  D.barTopClutter(k, { x: barX, z: bz0 + 0.2, yaw: -Math.PI / 2 }, L - 0.4, 1.088);
  for (let z = bz0 + 0.45, q = 0; z < bz1 - 0.3; z += 0.68, q++) {
    P.stool(k, sx, z, LEATHER, 0.78); const last = z + 0.68 >= bz1 - 0.3;
    if (h2(q, 3) < 0.55 || last) { k.cyl(barX + 0.02, 1.088, z, 0.05, 0.003, tint(M.paper, '#e4dcc4'), 12); k.cyl(barX + 0.02, 1.091, z, 0.032, 0.15, tint(M.glass, last ? '#a8702c' : '#c09040'), 10, { glass: true, r1: 0.039 }); }
    if (last) { k.cyl(barX - 0.1, 1.088, z + 0.16, 0.026, 0.07, tint(M.glass, '#b07a30'), 8, { glass: true }); D.paperStacks(k, barX - 0.05, 1.088, z - 0.24, 1); }
    k.slot(last ? 'carl_mayhew' : 'public_bar', sx, 0, z, -Math.PI / 2, { pose: 'sit', seat: 0.78, tag: 'drinking', ...(last ? {} : { hours: ['11:00', '04:00'] as [string, string] }) });
  }
  // ---------------------------------------------------------------- the back bar: cabinets, three mirrored arches, cornice
  { const z0 = bz0 + 0.1, z1 = bz1 - 0.1, n = 3, w = (z1 - z0) / n; k.box(x0, 0, z0, x0 + 0.46, 0.94, z1, OAK_D, { collide: true }); k.bbox(x0 + 0.24, 0.965, (z0 + z1) / 2, 0.26, 0.025, (z1 - z0) / 2 + 0.03, 0, OAK, 0.012);
    for (let q = 0; q < n * 2; q++) { const a = z0 + q * w / 2 + 0.05, steel = q === 2 || q === 3; k.bbox(x0 + 0.465, 0.5, a + w / 4 - 0.05, 0.014, 0.36, w / 4 - 0.07, 0, steel ? M.chrome : OAK, 0.012); k.tube([x0 + 0.5, 0.72, a + w / 2 - 0.22], [x0 + 0.5, 0.86, a + w / 2 - 0.22], 0.01, steel ? M.chrome : BRASS, 6); }
    k.box(x0, 0.99, z0, x0 + 0.03, 2.75, z1, OAK_D, { occlude: false });
    for (let q = 0; q < n; q++) { const a = z0 + q * w + 0.14, b = z0 + (q + 1) * w - 0.14; k.box(x0 + 0.03, 1.02, a, x0 + 0.036, 2.42, b, tint(M.mirror, '#5a4c3c'), { occlude: false });
      const N = low ? 6 : 12; for (let i = 0; i < N; i++) { const t = (v: number) => [x0 + 0.06, 2.12 + Math.sin(Math.PI * v) * 0.34, a + (b - a) * v] as [number, number, number]; k.tube(t(i / N), t((i + 1) / N), 0.035, OAK, 6); } }
    for (let q = 0; q <= n; q++) { const z = z0 + q * w, zz = Math.min(z1 - 0.07, Math.max(z0 + 0.07, z)); k.cyl(x0 + 0.13, 0.99, zz, 0.055, 1.6, OAK, 12); k.cyl(x0 + 0.13, 0.99, zz, 0.08, 0.1, OAK_D, 12); k.cyl(x0 + 0.13, 2.49, zz, 0.06, 0.12, BRASS, 12, { r1: 0.09 }); }
    k.bbox(x0 + 0.16, 2.72, (z0 + z1) / 2, 0.17, 0.09, (z1 - z0) / 2 + 0.05, 0, OAK, 0.02); k.bbox(x0 + 0.19, 2.84, (z0 + z1) / 2, 0.21, 0.035, (z1 - z0) / 2 + 0.09, 0, OAK_D, 0.02);
    D.backBar(k, { x: x0 + 0.14, z: z0 + 0.25, yaw: -Math.PI / 2 }, z1 - z0 - 0.5, 3); P.register(k, { x: x0 + 0.24, z: (z0 + z1) / 2 + 0.2, yaw: -Math.PI / 2 }, 0.99);
    k.artSlot('sign', x0 + 0.335, 2.72, (z0 + z1) / 2, 2.2, 0.15, 1, 0, undefined, undefined, 'int.shamrock.cornice'); k.art[k.art.length - 1].text = 'THE SHAMROCK RAIL';
    k.box(x0 + 0.3, 2.6, z0 + 0.3, x0 + 0.33, 2.63, z1 - 0.3, M.tube, { occlude: false }); for (let q = 0; q < n; q++) k.light(x0 + 0.42, 2.45, z0 + (q + 0.5) * w, [0.95, 1.0, 0.82], 1.25, 'tube', undefined, undefined, true); }
  k.at(2.1, () => { k.box(x0, -0.05, bz1 + 0.5, x0 + 0.55, 0, bz1 + 1.3, OAK_D, { occlude: false }); P.consoleTV(k, { x: x0 + 0.3, z: bz1 + 0.9, yaw: -Math.PI / 2 }, true); });
  // ---------------------------------------------------------------- booths down the other wall, a table in the window, the back
  const bx = x1 - 1.35; let zb = s.z0 + 2.15, nb = 0; for (; zb + 1.75 < s.z1 - 2.7; zb += 1.83, nb++) { settle(k, bx, x1 - 0.02, zb, 1.75, nb); k.slot('customer_booth', bx + 0.55, 0, zb + 0.32, 0, { pose: 'sit', seat: 0.48, hours: ['12:00', '03:00'] });
    G.bb(k, { x: 0, z: 0, yaw: 0 }, x1 - 0.12, 1.72, zb + 0.8, x1, 1.78, zb + 0.95, BRASS, 0.01); k.cyl(x1 - 0.13, 1.78, zb + 0.875, 0.085, 0.13, tint(M.bulb, '#d88a3a', { e: 0.85 }), 12, { r1: 0.05 }); k.light(x1 - 0.32, 1.72, zb + 0.875, P.TUNGSTEN, 1.15, 'bulb', undefined, undefined, true); }
  { const f = { x: x1 - 0.95, z: s.z0 + 1.15, yaw: 0.1 }; if (f.x - 0.8 > s.doorX + 0.8) { k.at(0, () => { P.table(k, f, 0.62, 0.62, OAK_L, 0.74, M.black); W.tableDressing(k, f, 0.62, 0.62, 0.74); for (const a of [-0.6, 0.6]) P.chair(k, { x: f.x + a, z: f.z, yaw: a < 0 ? -Math.PI / 2 : Math.PI / 2 }, OAK_L); }); } }
  const pz = s.z1 - 1.0; P.jukebox(k, { x: x1 - 0.36, z: s.z1 - 1.72, yaw: Math.PI / 2 }); P.cigaretteMachine(k, { x: x1 - 2.05, z: s.z1 - 0.32, yaw: 0 }); P.payphone(k, { x: x1 - 2.8, z: s.z1 - 0.02, yaw: 0 });   // (clear of the back room's door)
  // the dartboard in its cupboard, the chalk scores beside it, on the bar-side back wall
  { const X = x0 + 1.35, z = s.z1 - 0.02; k.bbox(X, 1.72, z - 0.02, 0.36, 0.36, 0.02, 0, OAK_D, 0.01); k.tube([X, 1.72, z - 0.04], [X, 1.72, z - 0.075], 0.225, tint(M.black, '#1c1a18'), low ? 12 : 24); for (const [r, m] of [[0.17, tint(M.paper, '#c8b88a')], [0.1, tint(M.paintDarkGreen, '#2f5a34')], [0.06, tint(M.paper, '#c8b88a')], [0.018, M.paintRed]] as [number, Mat][]) k.tube([X, 1.72, z - 0.076], [X, 1.72, z - 0.078 - (0.2 - r) * 0.01], r, m, low ? 10 : 20);
    k.box(X + 0.5, 1.4, z - 0.015, X + 0.95, 2.05, z, M.black, { occlude: false }); k.artSlot('notice', X + 0.725, 1.72, z - 0.02, 0.42, 0.6, 0, -1, undefined, undefined, 'int.shamrock.darts'); k.art[k.art.length - 1].text = 'DARTS|GARDEN 501|RAIL 301'; }
  // ---------------------------------------------------------------- wainscot, frames, notices
  for (const [x, nx] of [[x1, -1], [x0, 1]] as [number, number][]) { const a = s.z0 + 0.05, b = s.z1; k.box(Math.min(x, x + nx * 0.02), 0.14, a, Math.max(x, x + nx * 0.02), 1.42, b, OAK_D, { occlude: false }); k.bbox(x + nx * 0.03, 1.45, (a + b) / 2, 0.035, 0.03, (b - a) / 2, 0, OAK, 0.012); if (nx < 0) panels(k, x + nx * 0.02, nx, a, b, 0.24, 1.34, Math.round((b - a) / 0.8)); }
  // the same boards across the back, round the door
  { const z = s.z1, d = s.backDoorX, segs: [number, number][] = d === null ? [[x0, x1]] : [[x0, d - 0.52], [d + 0.52, x1]]; for (const [a, b] of segs) if (b - a > 0.1) { k.box(a, 0.14, z - 0.045, b, 1.42, z, OAK_D, { occlude: false }); k.bbox((a + b) / 2, 1.45, z - 0.04, (b - a) / 2, 0.03, 0.035, 0, OAK, 0.012); } }
  { const n = low ? 6 : 15; for (let q = 0; q < n; q++) { const z = s.z0 + 0.7 + (q + 0.5) * ((s.z1 - s.z0 - 1.2) / n), y = 2.02 + (q % 2 ? 0.34 : 0) + (h2(q, 5) - 0.5) * 0.1, w = 0.13 + h2(q, 6) * 0.1, h = 0.17 + h2(q, 7) * 0.08; k.bbox(x1 - 0.012, y, z, 0.012, h + 0.03, w + 0.03, 0, h2(q, 8) < 0.5 ? M.black : OAK_L, 0.006); k.artSlot('photo', x1 - 0.026, y, z, w * 2, h * 2, -1, 0); } }
  const card = (use: 'sign' | 'notice', x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string, text: string) => { k.artSlot(use, x, y, z, w, h, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text; };
  card('notice', x0 + 0.05, 2.0, bz1 + 0.18, 0.3, 0.4, 1, 0, 'int.shamrock.tab', 'NO CHECKS|NO TABS|NO POLITICS'); card('sign', s.backDoorX !== null ? s.backDoorX : (x0 + x1) / 2, 2.35, s.z1 - 0.03, 0.8, 0.16, 0, -1, 'int.shamrock.men', 'REST ROOMS');
  P.wallClock(k, (x0 + x1) / 2 + 0.6, 2.75, s.z1 - 0.02, 0, -1);
  // ---------------------------------------------------------------- light
  for (let z = bz0 + 0.8; z < bz1; z += 1.75) { P.pendant(k, barX - 0.05, z, H, H - 2.25, 0.6, tint(M.enamelGreen, '#3c5a34')); k.light(barX + 0.05, 2.0, z, P.TUNGSTEN, 2.7, 'shade', undefined, undefined, true); }
  for (const z of [s.z0 + 2.4, s.z1 - 2.2]) { P.ceilingFan(k, (barX + bx) / 2 + 0.2, z, H); P.globeLight(k, (barX + bx) / 2 + 0.2, z + 1.4, H, 1.3); }
  for (const [w0, w1] of s.windows) { P.neonSign(k, (w0 + w1) / 2, 2.0, 0.35, Math.min(1.4, w1 - w0 - 0.2), tint(M.neonBlue, '#5fe07a'), -1, w0 === s.windows[0][0] ? 'BAR' : 'OPEN', c.unit.ux * c.unit.nz - c.unit.uz * c.unit.nx < 0 ? 1 : -1); G.bb(k, { x: 0, z: 0, yaw: 0 }, w0, 0.9, 0.5, w1, 1.45, 0.52, tint(M.fabricCamel, '#7a5a3a'), 0.008); k.tube([w0 - 0.03, 1.46, 0.51], [w1 + 0.03, 1.46, 0.51], 0.012, BRASS, 6); }   // cafe curtains on a brass rod
  // ---------------------------------------------------------------- wear: the path, soot, sticky floor, butts at the rail
  W.smokeStain(k, x1, s.z1, x1, s.z0, -1, 0, 1.6, H); grime(k, [barX + 0.02, 0.004, bz0], [0, 0, L], [0.75, 0, 0], [0, 1, 0]);
  for (const [x, n] of [[x0 + 0.03, 1], [x1 - 0.045, -1]] as [number, number][]) grime(k, [x + n * 0.7, 0.0045, s.z0 + 0.05], [0, 0, s.z1 - s.z0 - 0.1], [-n * 0.68, 0, 0], [0, 1, 0]);
  for (let q = 0; q < (low ? 10 : 60); q++) { const x = barX + 0.1 + h2(q, 11) ** 2 * (bx - barX - 0.2), z = s.z0 + 0.4 + h2(q, 12) * (s.z1 - s.z0 - 0.8), a = h2(q, 13) * 3.1; k.obox(x, 0.006, z, 0.018, 0.004, 0.004, a, q % 3 ? tint(M.paper, '#e0d4b4') : tint(M.paper, '#b88a4a'), { occlude: false }); }
  k.marker('shop', sx + 0.6, 0, (bz0 + bz1) / 2, 'the bar', { yaw: -Math.PI / 2 }); k.marker('register', x0 + 0.6, 1.2, (bz0 + bz1) / 2 + 0.2, 'cash register'); k.marker('wait', sx, 0.78, bz0 + 1.1, 'bar stool'); k.marker('hide', x1 - 1.0, 0, pz, 'the back by the jukebox');
  k.slot('bartender', x0 + 0.92, 0, bz0 + L * 0.5, Math.PI / 2, ['11:00', '04:00']);
  backRoom(c, s, 'office');
}
