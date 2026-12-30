/**
 * Hanyang House, W 32nd St between Fifth and Broadway (content: interior.hanyang_house; M23, M31, the kye's Sunday meetings). A family
 * restaurant of twelve tables' worth of trade in what was a luncheonette until 1971: the tin ceiling, the hex floor and the globes are the
 * old tenant's, the birch-veneer paneling, the brown grill tables and the brush paintings are the Baeks'. In back a storeroom with the crocks,
 * rice in sacks, and the round table where twelve families count one pot.
 * References: docs/refs/interiors.md, "Hanyang House" (no photograph of a Korean dining room in Manhattan of 1974 was found: what is own reading says so).
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as G from '../../kit/propsGap';
import * as S70 from '../../kit/seventies';
import { pleatedCurtain } from '../../kit/soft';
import { wornLane } from './pennDress';
import { type GenCtx, shopShell, doorPath } from '../common';

type V3 = [number, number, number];
const BIRCH = tint(M.panelingLight, '#a07a4a', { wear: 0.5 }), WOOD = tint(M.wood, '#6a4326', { wear: 0.6 }), DARK = tint(M.woodDark, '#3e2616'), TOP = tint(M.wood, '#7a4e2c', { wear: 0.5 }), SEAT = tint(M.vinylBrown, '#7a2a1e'),
  STEEL = tint(M.chrome, '#a8a69e'), BRASS = tint(M.chrome, '#b8954a'), IRON = tint(M.black, '#24211e'), CHINA = tint(M.enamelWhite, '#eeeae0'), CELADON = tint(M.enamelWhite, '#9fb8a4'), ONGGI = tint(M.vinylBrown, '#4a2616', { p: 1 }), ONGGI_D = tint(M.vinylBrown, '#32190f', { p: 1 });
const h2 = (a: number, b: number) => { const s = Math.sin(a * 78.3 + b * 191.9) * 43758.5453; return s - Math.floor(s); };

/** a turned piece: [radius, height above y], bottom to top (a hollow one comes back down inside) */
function turned(k: Kit, x: number, y: number, z: number, prof: [number, number][], m: Mat, seg = 16) {
  const n = k.low ? Math.max(8, seg >> 1) : seg; k.loft(prof.map(([r, h]) => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z - Math.sin(a) * r]; })), m, { capEnd: true });
}
const bowl = (k: Kit, x: number, y: number, z: number, r: number, h: number, m: Mat, food?: Mat) => { turned(k, x, y, z, [[r * 0.5, 0], [r * 0.55, h * 0.12], [r * 0.9, h * 0.6], [r, h], [r * 0.94, h], [r * 0.82, h * 0.55]], m, 14); if (food) turned(k, x, y, z, [[r * 0.8, h * 0.6], [r * 0.5, h * 0.78], [r * 0.12, h * 0.85]], food, 9); };
/** an earthenware crock with its lid */
function crock(k: Kit, x: number, z: number, h: number, r: number, seed: number) {
  turned(k, x, 0, z, [[r * 0.62, 0], [r * 0.72, h * 0.08], [r * 0.95, h * 0.38], [r, h * 0.58], [r * 0.93, h * 0.78], [r * 0.74, h * 0.92], [r * 0.78, h * 0.96], [r * 0.7, h * 0.97]], ONGGI, 22);
  turned(k, x + 0.01 * (h2(seed, 1) - 0.5), h * 0.965, z, [[r * 0.84, 0], [r * 0.86, 0.02], [r * 0.66, 0.05], [r * 0.2, 0.07], [r * 0.16, 0.095], [r * 0.05, 0.1]], ONGGI_D, 22);
  if (!k.low) for (const e of [0.56, 0.7]) turned(k, x, h * e, z, [[r * 1.0, 0], [r * 1.012, 0.006], [r * 0.99, 0.013]], ONGGI_D, 22); k.collider({ c: [x, h / 2, z], h: [r * 0.8, h / 2, r * 0.8], yaw: 0 });
}
/** spoon and a pair of flat steel sticks on a folded napkin, pointing along +z from (x, z) */
const setting = (k: Kit, x: number, y: number, z: number, s: 1 | -1) => { if (k.low) return; k.box(x + 0.13, y, z - 0.09, x + 0.2, y + 0.003, z + 0.09, tint(M.paper, '#f2ece0'), { occlude: false }); for (const [dx, w] of [[0.145, 0.004], [0.157, 0.004]]) k.box(x + dx, y + 0.003, z - 0.1, x + dx + w, y + 0.006, z + 0.1, STEEL, { occlude: false }); k.box(x + 0.178, y + 0.003, z - 0.09, x + 0.184, y + 0.006, z + 0.07, STEEL, { occlude: false }); turned(k, x + 0.181, y + 0.003, z + s * 0.085, [[0.004, 0], [0.018, 0.002], [0.015, 0.005]], STEEL, 10); };

/** a table with a gas ring let into the middle under a ribbed iron dome; laid for `n`, or bare with the caddy */
function grillTable(k: Kit, x: number, z: number, w: number, d: number, used: number, seed: number) {
  const y = 0.75, f = { x: 0, z: 0, yaw: 0 }; G.bb(k, f, x - w / 2, y - 0.035, z - d / 2, x + w / 2, y, z + d / 2, TOP, 0.012, { collide: 'cover' }); k.box(x - w / 2 + 0.06, y - 0.1, z - d / 2 + 0.06, x + w / 2 - 0.06, y - 0.035, z + d / 2 - 0.06, DARK, { occlude: false });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.tube([x + a * (w / 2 - 0.07), 0, z + b * (d / 2 - 0.07)], [x + a * (w / 2 - 0.09), y - 0.05, z + b * (d / 2 - 0.09)], 0.02, DARK, 7);
  // the burner box hangs under the top, its rubber hose runs down the wall side leg
  k.cyl(x, y - 0.2, z, 0.15, 0.17, tint(M.steel, '#6a665e'), 14); turned(k, x, y, z, [[0.185, 0], [0.185, 0.008], [0.16, 0.01], [0.155, 0.002]], STEEL, 24);
  turned(k, x, y + 0.004, z, [[0.165, 0.01], [0.168, 0.018], [0.15, 0.024], [0.11, 0.042], [0.06, 0.055], [0.0, 0.06]], IRON, 24); if (!k.low) for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5, c = Math.cos(a), s = Math.sin(a); k.tube([x + c * 0.148, y + 0.031, z + s * 0.148], [x + c * 0.03, y + 0.064, z + s * 0.03], 0.0035, IRON, 4); }
  // the caddy: soy, pepper flakes, toothpicks; a tin ashtray
  const cx = x - w / 2 + 0.11, cz = z + d / 2 - 0.12; D.bottle(k, cx, y, cz, 0.17, 0.028, tint(M.glass, '#3a1c10')); k.cyl(cx + 0.075, y, cz + 0.02, 0.022, 0.06, tint(M.glass, '#b04a2a'), 10); k.cyl(cx + 0.075, y + 0.06, cz + 0.02, 0.023, 0.012, STEEL, 10); turned(k, cx + 0.02, y, cz - 0.1, [[0.045, 0], [0.05, 0.02], [0.044, 0.02], [0.038, 0.006]], tint(M.chrome, '#b09a5a'), 14);
  if (!used) return;
  // small dishes round the fire: white cabbage and radish in red pepper, bean sprouts, spinach, dried fish; rice in lidded steel bowls, soup in brass
  const RED = tint(M.paintRed, '#a8341c'), side = [RED, tint(M.enamelCream, '#e4d9a8'), tint(M.paintDarkGreen, '#3f5a2a'), tint(M.enamelCream, '#d8b070'), RED];
  for (let q = 0; q < 5; q++) { const a = q * 1.2566 + 0.5 + h2(seed, q) * 0.3, r = 0.275; bowl(k, x + Math.cos(a) * r * 1.15, y, z + Math.sin(a) * r * 0.78, 0.05, 0.024, q % 2 ? CHINA : CELADON, side[(q + seed) % 5]); }
  for (let q = 0; q < used; q++) { const s = q % 2 ? 1 : -1, px = x + (q < 2 ? -1 : 1) * w * 0.25 * (used > 2 ? 1 : 0), pz = z + s * (d / 2 - 0.13); setting(k, px, y, pz, -s as 1 | -1); turned(k, px - 0.08, y, pz, [[0.04, 0], [0.052, 0.01], [0.054, 0.05], [0.05, 0.056], [0.015, 0.064], [0.012, 0.074], [0.0, 0.075]], STEEL, 16); bowl(k, px + 0.045, y, pz + s * 0.01, 0.056, 0.055, BRASS, tint(M.glass, '#6a4a22')); k.cyl(px + 0.02, y, pz - s * 0.12, 0.03, 0.1, tint(M.glass, '#c8a868'), 10, { glass: true, r1: 0.034 }); }
}

/** A hanging scroll: a mounted brush painting of hills in mist and a pine, ink on paper, painted from rounded washes */
function scroll(k: Kit, x: number, z: number, nx: number, y0: number, h: number, w: number, seed: number) {
  const X = (d: number) => x + nx * d, q = (a: number, b: number, c: number, d: number, off: number, m: Mat) => k.box(Math.min(X(off), X(off + 0.002)), c, z + a, Math.max(X(off), X(off + 0.002)), d, z + b, m, { occlude: false });
  q(-w / 2, w / 2, y0, y0 + h, 0.004, tint(M.fabricCamel, seed ? '#8a9a94' : '#a08a5a')); q(-w / 2 + 0.035, w / 2 - 0.035, y0 + h * 0.14, y0 + h * 0.86, 0.007, tint(M.paper, '#e6dcc2'));
  const wash = (cy: number, cz: number, rz: number, ry: number, c: string, off: number) => { const n = k.low ? 8 : 18, pts: V3[] = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([X(off), y0 + cy + Math.sin(a) * ry * (0.86 + 0.14 * Math.sin(a * 5 + seed * 2 + cz * 9)), z + cz + Math.cos(a) * rz]); }
    for (let i = 0; i < n; i++) k.quad(pts[i], [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]], [0, y0 + cy - pts[i][1], z + cz + (pts[i][2] - z - cz) * 0.9 - pts[i][2]].map((v) => v * 0.98) as V3, [nx, 0, 0], tint(M.paper, c), { tess: 99 }); };
  const W2 = w / 2 - 0.045; wash(h * 0.5, W2 * 0.3, W2 * 0.55, h * 0.27, '#bdb8a6', 0.0095); wash(h * 0.42, -W2 * 0.4, W2 * 0.5, h * 0.2, '#9a9a8c', 0.0105); wash(h * 0.24, W2 * 0.35, W2 * 0.6, h * 0.13, '#6f7268', 0.0115); wash(h * 0.18, -W2 * 0.55, W2 * 0.4, h * 0.09, '#4a4d46', 0.0125);
  k.tube([X(0.014), y0 + h * 0.24, z - W2 * 0.6], [X(0.014), y0 + h * 0.4, z - W2 * 0.42], 0.004, tint(M.black, '#2c2a26'), 5); for (const [a, b, r] of [[0.41, -0.42, 0.24], [0.37, -0.62, 0.2], [0.45, -0.3, 0.16]]) wash(h * a, W2 * b, W2 * r, h * 0.022, '#33382f', 0.0145);
  for (const e of [y0, y0 + h]) k.tube([X(0.016), e, z - w / 2 - 0.03], [X(0.016), e, z + w / 2 + 0.03], 0.012, DARK, 8); k.tube([X(0.012), y0 + h, z - w * 0.3], [X(0.006), y0 + h + 0.13, z], 0.0025, DARK, 4); k.tube([X(0.012), y0 + h, z + w * 0.3], [X(0.006), y0 + h + 0.13, z], 0.0025, DARK, 4);
}

const card = (k: Kit, use: 'notice' | 'sign' | 'calendar', x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string) => k.artSlot(use, x, y, z, w, h, nx, nz, undefined, undefined, art);

export function genHanyang(c: GenCtx) {
  const { k } = c, low = k.low, s = shopShell(c, 'diner', { wall: tint(M.plasterCream, '#cdb98e', { wear: 0.8 }), floor: tint(M.hexWhite, '#b0a68e', { wear: 1.1 }), ceil: tint(M.tin, '#c9bd9c', { wear: 0.8 }) });
  k.haze = 0.01; k.fillOf(s.cell, 0.6); k.use(s.cell); k.shop = 'shop.hanyang_house';
  const { x0, x1, z1, H } = s, path = doorPath(s, 1.6), f0 = { x: 0, z: 0, yaw: 0 };
  // birch veneer to shoulder height on both long walls, grooved boards, a rail with a shadow line
  for (const [x, n] of [[x0, 1], [x1, -1]] as const) { const X = (d: number) => x + n * d, a = Math.min(X(0), X(0.014)), b = Math.max(X(0), X(0.014)); k.box(a, 0.1, s.z0 + 0.1, b, 1.36, z1, BIRCH, { occlude: false }); G.bb(k, f0, Math.min(X(0), X(0.032)), 1.36, s.z0 + 0.1, Math.max(X(0), X(0.032)), 1.41, z1, WOOD, 0.008);
    k.box(Math.min(X(0), X(0.022)), 0, s.z0 + 0.1, Math.max(X(0), X(0.022)), 0.11, z1, DARK, { occlude: false }); if (!low) for (let z = s.z0 + 0.35; z < z1; z += 0.41) k.box(Math.min(X(0.013), X(0.016)), 0.11, z, Math.max(X(0.013), X(0.016)), 1.36, z + 0.007, DARK, { occlude: false }); }
  // ---------------------------------------------------------------- tables: four with a grill down the left wall, small ones on the right behind the counter
  const tz0 = Math.max(s.z0 + 1.75, x0 + 1.4 > path.x0 ? path.z + 0.6 : 0), wall = (z1 - 0.95 - tz0), n = Math.min(4, Math.max(2, Math.floor(wall / 1.95) + 1)), pitch = n > 1 ? Math.min(2.1, wall / (n - 1)) : 0;
  for (let q = 0; q < n; q++) { const z = tz0 + q * pitch, x = x0 + 0.76; grillTable(k, x, z, 1.24, 0.8, q === 1 ? 4 : q === 2 ? 2 : 0, q); 
    for (const [dx, dz] of [[-0.3, -1], [0.32, -1], [-0.3, 1], [0.32, 1]]) { const out = h2(q, dx * 7 + dz) * 0.07, cz = z + dz * (0.63 + out); P.chair(k, { x: x + dx, z: cz, yaw: dz < 0 ? Math.PI : 0 }, WOOD, SEAT); k.slot('customer_booth', x + dx, 0, cz, dz < 0 ? 0 : Math.PI, { pose: 'sit', seat: 0.49, hours: ['11:30', '02:00'], tag: 'eating' }); }
    // a tin hood on a pipe over each fire
    { const y = 1.86; turned(k, x, y, z, [[0.3, 0], [0.302, 0.012], [0.24, 0.1], [0.09, 0.2], [0.07, 0.24]], tint(M.steel, '#8a867a'), 20); if (!low) turned(k, x, y - 0.001, z, [[0.06, 0.2], [0.23, 0.098], [0.298, 0.001]], tint(M.steel, '#4a463e'), 20); k.cyl(x, y + 0.22, z, 0.065, H - y - 0.22, tint(M.steel, '#9a968a'), 12, { top: false }); } }
  // ---------------------------------------------------------------- the counter by the door: register, the phone, mints, a row of ginseng jars behind
  const cx1 = x1 - 0.05, cz0 = Math.max(s.z0 + 1.55, cx1 - 1.6 < path.x1 ? path.z + 0.15 : 0), cL = 1.75, fx = cx1 - 1.36;
  G.bb(k, f0, fx, 0, cz0, fx + 0.5, 1.0, cz0 + cL, BIRCH, 0.01, { collide: 'cover' }); k.box(fx - 0.006, 0, cz0, fx, 0.1, cz0 + cL, DARK, { occlude: false }); G.bb(k, f0, fx - 0.06, 1.0, cz0 - 0.04, fx + 0.54, 1.04, cz0 + cL + 0.04, tint(M.formicaCream, '#d6c7a4'), 0.012); if (!low) for (let z = cz0 + 0.29; z < cz0 + cL - 0.1; z += 0.29) k.box(fx - 0.004, 0.1, z, fx, 1.0, z + 0.007, DARK, { occlude: false });
  P.register(k, { x: fx + 0.26, z: cz0 + 0.42, yaw: -Math.PI / 2 }, 1.04);
  turned(k, fx + 0.2, 1.04, cz0 + 0.92, [[0.05, 0], [0.075, 0.03], [0.08, 0.1], [0.07, 0.13], [0.074, 0.13]], tint(M.glass, '#c8d0c4'), 16); D.paperStacks(k, fx + 0.26, 1.04, cz0 + 1.22, 1); card(k, 'notice', fx - 0.008, 0.72, cz0 + 0.42, 0.3, 0.2, -1, 0, 'int.hanyang.hours');
  { const sx = cx1 - 0.27; for (const y of [1.55, 1.95]) { G.bb(k, f0, sx, y, cz0, cx1, y + 0.028, cz0 + cL, WOOD, 0.006); for (const z of [cz0 + 0.15, cz0 + cL - 0.15]) k.tube([cx1 - 0.01, y - 0.14, z], [sx + 0.05, y, z], 0.008, IRON, 5); }
    for (let q = 0; q < 6; q++) { const z = cz0 + 0.17 + q * 0.28; if (q % 3 !== 2) { k.cyl(sx + 0.13, 1.578, z, 0.075, 0.24, tint(M.glass, '#c89a48'), 14); k.tube([sx + 0.13, 1.6, z - 0.02], [sx + 0.13, 1.79, z + 0.015], 0.02, tint(M.wood, '#cba873'), 7); k.cyl(sx + 0.13, 1.818, z, 0.078, 0.022, tint(M.paintRed, '#8a2418'), 14); } else turned(k, sx + 0.13, 1.578, z, [[0.045, 0], [0.09, 0.07], [0.1, 0.13], [0.05, 0.2], [0.028, 0.23], [0.036, 0.26]], CELADON, 18);
      const bh = 0.2 + h2(q, 3) * 0.08; D.bottle(k, sx + 0.13, 1.978, z, bh, 0.034, tint(M.glass, q % 2 ? '#3f5a3a' : '#a8b8a0')); } }
  k.slot('waitress', fx + 0.92, 0, cz0 + 0.75, -Math.PI / 2, { hours: ['08:00', '03:00'], prio: 2 }); k.marker('shop', fx - 0.5, 0, cz0 + 0.75, 'counter', { yaw: Math.PI / 2, shop: 'shop.hanyang_house' }); k.marker('register', fx + 0.26, 1.04, cz0 + 0.42, 'cash register');
  P.wallClock(k, x1 - 0.02, 2.35, cz0 + cL + 0.4, -1, 0);
  // two small tables beyond the counter
  for (let z = cz0 + cL + 1.0, q = 0; z < z1 - 1.5 && q < 2; z += 1.75, q++) { const x = x1 - 0.45; G.bb(k, f0, x - 0.36, 0.715, z - 0.36, x + 0.36, 0.75, z + 0.36, TOP, 0.012, { collide: 'cover' }); S70.ironPedestal(k, { x, z, yaw: 0 }, 0.72, IRON); D.bottle(k, x + 0.28, 0.75, z + 0.1, 0.16, 0.026, tint(M.glass, '#3a1c10')); k.cyl(x + 0.27, 0.75, z - 0.02, 0.035, 0.1, STEEL, 12, { top: false }); if (!low) for (let i = 0; i < 5; i++) k.tube([x + 0.27 + h2(i, 1) * 0.02, 0.77, z - 0.02], [x + 0.25 + h2(i, 2) * 0.05, 0.95, z - 0.04 + h2(i, 3) * 0.05], 0.0025, STEEL, 4);
    k.marker('food', x - 0.03, 0.75, z + 0.1, `place ${q + 1}, 0.6 x 0.5 m free`, { yaw: 0 }); for (const dz of [-1, 1]) { const cz = z + dz * 0.6; P.chair(k, { x, z: cz, yaw: dz < 0 ? Math.PI : 0 }, WOOD, SEAT); k.slot('customer_booth', x, 0, cz, dz < 0 ? 0 : Math.PI, { pose: 'sit', seat: 0.49, hours: ['11:30', '02:00'], tag: 'eating' }); } }
  // two square tables down the middle, once the door is behind one; one has been cleared to its caddy, one waits for the check
  for (let q = 0, z = Math.max(path.z + 1.0, 4.4); q < 2 && z < z1 - 2.1; q++, z += 2.35) { const x = (x0 + fx) / 2 + 0.62; grillTable(k, x, z, 0.92, 0.92, q ? 0 : 2, 5 + q);
    for (const [dx, dz, a] of [[0, -0.7, Math.PI], [0, 0.72, 0], [-0.72, 0.03, Math.PI / 2 * 3], [0.7, -0.02, Math.PI / 2]]) { P.chair(k, { x: x + dx, z: z + dz, yaw: a }, WOOD, SEAT); k.slot('customer_booth', x + dx, 0, z + dz, a + Math.PI, { pose: 'sit', seat: 0.49, hours: ['12:00', '01:00'], tag: 'eating', prio: 3 }); } }
  // by the door: a coat tree, umbrellas; at the back the soda cooler, beside the hatch a tea urn on its cart
  P.coatRack(k, x0 + 0.38, s.z0 + 0.45); D.hangingCoat(k, x0 + 0.38 + 0.17, 1.62, s.z0 + 0.45, 0.4, { mat: tint(M.fabricCamel, '#5a4a38') });
  P.tableRadio(k, cx1 - 0.18, 1.04, cz0 + 0.95, -Math.PI / 2); k.box(cx1 - 0.36, 0, cz0 + 0.7, cx1, 1.04, cz0 + 1.2, BIRCH, { collide: true });
  // ---------------------------------------------------------------- the back wall: the kitchen's hatch with its bell and warm light, the door to the storeroom beside it
  const right = (s.backDoorX ?? 0) < (x0 + x1) / 2, hx0 = right ? x1 - 2.7 : x0 + 1.55, hx1 = hx0 + 1.5, hz = z1 - 0.02;
  { const y0 = 1.06, y1 = 1.86, INK = tint(M.steel, '#6e6a60'); k.box(hx0, y0, hz - 0.004, hx1, y1, hz, tint(M.subway, '#d8cdb0'), { occlude: false }); // (tile of the kitchen seen through it)
    for (const [a, b, e, g] of [[hx0 - 0.07, hx0, y0 - 0.02, y1 + 0.07], [hx1, hx1 + 0.07, y0 - 0.02, y1 + 0.07], [hx0 - 0.07, hx1 + 0.07, y1, y1 + 0.07]]) G.bb(k, f0, a, e, hz - 0.3, b, g, hz, WOOD, 0.008); G.bb(k, f0, hx0 - 0.1, y0 - 0.05, hz - 0.44, hx1 + 0.1, y0, hz, tint(M.steel, '#9a968c'), 0.01); k.box(hx0 - 0.07, 0, hz - 0.3, hx1 + 0.07, y0 - 0.05, hz, BIRCH, { collide: true });
    k.box(hx0, y1 - 0.34, hz - 0.12, hx1, y1 - 0.32, hz, INK, { occlude: false }); for (let q = 0; q < 6; q++) { const x = hx0 + 0.14 + q * 0.24; for (let i = 0; i < (low ? 1 : 3 + q % 3); i++) bowl(k, x, y1 - 0.32 + i * 0.022, hz - 0.075, 0.06, 0.04, q % 2 ? STEEL : BRASS); }
    for (let q = 0; q < 3; q++) { const x = hx0 + 0.25 + q * 0.42; bowl(k, x, y0, hz - 0.2, 0.085, 0.06, q === 1 ? CELADON : CHINA, tint(M.enamelCream, q ? '#c8a050' : '#e8dcb0')); } turned(k, hx1 - 0.16, y0, hz - 0.36, [[0.045, 0], [0.045, 0.01], [0.036, 0.03], [0.012, 0.042], [0.008, 0.052], [0.0, 0.053]], BRASS, 16);
    k.box(hx0 + 0.1, y1 - 0.02, hz - 0.1, hx1 - 0.1, y1, hz - 0.06, M.tube, { occlude: false }); k.light((hx0 + hx1) / 2, y1 - 0.12, hz - 0.35, [1, 0.88, 0.66], 1.1, 'tube');
    // half curtains on a rod, dyed indigo
    if (!low) { k.tube([hx0, y1 + 0.02, hz - 0.31], [hx1, y1 + 0.02, hz - 0.31], 0.008, WOOD, 6); for (let q = 0; q < 3; q++) pleatedCurtain(k, hx0 + 0.02 + q * 0.49, hz - 0.31, hx0 + 0.48 + q * 0.49, hz - 0.31, 0, -1, y1 + 0.015, y1 - 0.27, tint(M.fabricBrown, '#2c3a5a'), { pleat: 0.06, off: 0.012, sag: 0.01, rod: false }); }
    k.slot('counterman', (hx0 + hx1) / 2, 0, hz - 0.75, 0, { hours: ['11:00', '01:00'], prio: 3 }); }
  { const ux = right ? hx0 - 0.62 : hx1 + 0.62, uz = z1 - 0.34; if (Math.abs(ux - (s.backDoorX ?? 99)) > 0.95) { G.bb(k, f0, ux - 0.36, 0.72, uz - 0.24, ux + 0.36, 0.75, uz + 0.24, STEEL, 0.008, { collide: 'cover' }); G.bb(k, f0, ux - 0.34, 0.24, uz - 0.22, ux + 0.34, 0.26, uz + 0.22, STEEL, 0.006); for (const a of [-1, 1]) for (const b of [-1, 1]) { k.tube([ux + a * 0.33, 0.06, uz + b * 0.21], [ux + a * 0.33, 0.75, uz + b * 0.21], 0.012, STEEL, 6); k.cyl(ux + a * 0.33, 0, uz + b * 0.21, 0.03, 0.06, M.rubber, 8); }
      turned(k, ux - 0.14, 0.75, uz, [[0.12, 0], [0.13, 0.03], [0.13, 0.36], [0.115, 0.4], [0.05, 0.44], [0.02, 0.47], [0.0, 0.475]], STEEL, 20); k.tube([ux - 0.14, 0.83, uz - 0.13], [ux - 0.14, 0.83, uz - 0.19], 0.01, BRASS, 6); for (let q = 0; q < 9; q++) k.cyl(ux + 0.1 + (q % 3) * 0.085, 0.75, uz - 0.12 + Math.floor(q / 3) * 0.1, 0.032, 0.09, tint(M.glass, '#d8c090'), 10, { glass: true }); for (let q = 0; q < 6; q++) bowl(k, ux - 0.1 + (q > 2 ? 0.22 : 0), 0.26 + (q % 3) * 0.03, uz, 0.1, 0.06, q > 2 ? STEEL : CHINA); } }
  card(k, 'sign', (hx0 + hx1) / 2, 2.42, hz - 0.03, 1.5, 0.86, 0, -1, 'int.hanyang.menu'); G.bb(k, f0, (hx0 + hx1) / 2 - 0.79, 1.96, hz - 0.026, (hx0 + hx1) / 2 + 0.79, 2.88, hz, DARK, 0.01);
  // ---------------------------------------------------------------- the walls: two scrolls, a bank's calendar, a wedding photograph; the lamps
  for (let q = 0; q < Math.min(2, n - 1); q++) scroll(k, x0, tz0 + (q + 0.5) * pitch, 1, 1.52, 1.05, 0.42, q); if (n > 2) S70.framed(k, x0 + 0.004, 1.86, tz0 + 2.5 * pitch, 0.5, 0.4, 1, 0, DARK);
  card(k, 'calendar', x1 - 0.006, 1.86, cz0 + cL + 1.0, 0.34, 0.5, -1, 0, 'int.hanyang.calendar'); card(k, 'notice', x1 - 0.006, 1.8, cz0 + cL + 2.4, 0.3, 0.38, -1, 0, 'int.hanyang.kye');
  S70.framed(k, x1 - 0.004, 1.9, cz0 + cL + 1.7, 0.62, 0.48, -1, 0, DARK); S70.framed(k, x1 - 0.004, 1.84, z1 - 1.5, 0.4, 0.5, -1, 0, WOOD); { const z0 = z1 - 0.95; k.box(x1 - 0.03, 1.62, z0, x1, 1.7, z1 - 0.15, WOOD, { occlude: false }); for (let q = 0; q < 4; q++) k.tube([x1 - 0.03, 1.66, z0 + 0.1 + q * 0.2], [x1 - 0.1, 1.69, z0 + 0.1 + q * 0.2], 0.008, BRASS, 6); D.hangingCoat(k, x1 - 0.14, 1.6, z0 + 0.3, 0, { mat: tint(M.fabricBrown, '#3a4450') }); }
  for (let z = s.z0 + 1.8, q = 0; z < z1 - 0.8; z += 2.5, q++) P.globeLight(k, (x0 + x1) / 2 + 0.35, z, H, q === 2 ? 2.4 : 3); for (let q = 0; q < n; q++) k.light(x0 + 0.76, 1.8, tz0 + q * pitch, [1, 0.76, 0.48], 0.8, 'shade');
  // the window: a jade plant, plastic dishes of the house's food, the sign that says so
  for (const [w0, w1] of s.windows.slice(0, 2)) { const m = (w0 + w1) / 2; if (w1 - w0 < 0.7) continue; const y = 0.62, z = 0.42; turned(k, w0 + 0.28, y, z, [[0.09, 0], [0.13, 0.2], [0.14, 0.21], [0.12, 0.2]], CELADON, 18); for (let i = 0; i < (low ? 8 : 26); i++) { const a = i * 2.4, r = 0.03 + (i % 5) * 0.026, yy = y + 0.24 + (i % 7) * 0.035; k.obox(w0 + 0.28 + Math.cos(a) * r, yy, z + Math.sin(a) * r, 0.03, 0.004, 0.018, a, tint(M.paintDarkGreen, i % 3 ? '#4c6a38' : '#5f7f42')); }
    for (let i = 0; i < 3; i++) { const x = m - 0.05 + i * 0.24; if (x < w1 - 0.12) bowl(k, x, y, z, 0.09, 0.055, i % 2 ? BRASS : CHINA, tint(M.enamelCream, ['#d8a850', '#b8482a', '#e8e0c0'][i])); } }
  wornLane(k, s.doorX, s.z0 + 0.6, s.doorX, z1 - 1.0, 1.0, 0.004);
  backRoom(c, k, s.backCell, s.backDoorX, low);
  k.use(s.cell);
}

/** the storeroom: crocks along the back wall, rice sacks and cartons, the steel cabinet, the kye's round table under one lamp, a low table with cushions */
function backRoom(c: GenCtx, k: Kit, cell: number | null, doorX: number | null, low: boolean) {
  if (cell === null) return; k.use(cell); k.fillOf(cell, 0.6); const [x0, , z0, x1, H, z1] = k.cells[cell].box, f0 = { x: 0, z: 0, yaw: 0 }, dl = (doorX ?? x0) < (x0 + x1) / 2;
  // the table: Mrs. Baek's side to the cabinet; two books, an adding machine with its tape, a soroban, tea. The middle is left free for the pot and three bowls
  const tx = (x0 + x1) / 2 + (dl ? 0.35 : -0.35), tz = z0 + Math.max(1.55, (z1 - z0) * 0.44), y = 0.74, R = 0.56;
  turned(k, tx, y - 0.03, tz, [[R - 0.02, 0], [R, 0.006], [R, 0.026], [R - 0.012, 0.03]], tint(M.formicaCream, '#c9b78c'), 30); k.cyl(tx, y - 0.004, tz, R - 0.01, 0.004, tint(M.formicaCream, '#c9b78c'), 30); S70.ironPedestal(k, { x: tx, z: tz, yaw: 0 }, y - 0.03, IRON); k.collider({ c: [tx, y / 2, tz], h: [0.4, y / 2, 0.4], yaw: 0 });
  const seats: [string, number][] = [['mi_sook_baek', Math.PI], ['kye_guest', 0], ['customer_booth', Math.PI / 2], ['customer_booth', -Math.PI / 2]];
  for (const [role, a] of seats) { const cx = tx + Math.cos(a) * 0.86, cz = tz + Math.sin(a) * 0.86, yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); P.chair(k, { x: cx, z: cz, yaw: yaw + Math.PI }, WOOD); k.slot(role, cx, 0, cz, yaw, { pose: 'sit', seat: 0.49, ...(role === 'customer_booth' ? { hours: ['13:00', '17:00'] as [string, string], prio: 3 as const } : {}) }); }
  G.bb(k, f0, tx - 0.42, y, tz - 0.12, tx - 0.24, y + 0.018, tz + 0.12, tint(M.paper, '#2f4a3a'), 0.004); G.bb(k, f0, tx - 0.41, y + 0.018, tz - 0.11, tx - 0.25, y + 0.03, tz + 0.1, tint(M.paper, '#5a2a22'), 0.004);
  { const mx = tx - 0.2, mz = tz + 0.3; G.bb(k, f0, mx - 0.09, y, mz - 0.1, mx + 0.09, y + 0.07, mz + 0.1, tint(M.paintGrey, '#8c8c80'), 0.015); if (!low) for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) k.cyl(mx - 0.06 + q * 0.035, y + 0.07, mz - 0.075 + r * 0.03, 0.011, 0.008, q === 3 ? tint(M.paintRed, '#a03020') : CHINA, 8); k.quad([mx - 0.03, y + 0.005, mz + 0.1], [0.06, 0, 0], [0, 0, 0.14], [0, 1, 0], tint(M.paper, '#f4eede')); }
  { const sx = tx - 0.02, sz = tz - 0.36; for (const dz of [-0.045, 0.045]) k.box(sx - 0.15, y, sz + dz - 0.005, sx + 0.15, y + 0.022, sz + dz + 0.005, DARK, { occlude: false }); if (!low) for (let q = 0; q < 13; q++) { const x = sx - 0.14 + q * 0.0233; k.tube([x, y + 0.012, sz - 0.045], [x, y + 0.012, sz + 0.045], 0.0014, STEEL, 4); for (let b = 0; b < 4; b++) k.cyl(x, y + 0.006, sz - 0.032 + b * 0.017 + (b > 2 ? 0.012 : 0), 0.0085, 0.011, WOOD, 7); } }
  for (const [dx, dz] of [[-0.36, -0.27], [0.4, 0.18]]) turned(k, tx + dx, y, tz + dz, [[0.022, 0], [0.032, 0.02], [0.036, 0.06], [0.033, 0.06], [0.028, 0.03]], CELADON, 14);
  P.pendant(k, tx, tz, H, Math.max(0.6, H - 1.98), 3, tint(M.enamelGreen, '#3f5f4a')); P.bareBulb(k, dl ? x0 + 1.9 : x1 - 1.9, z1 - 1.15, H, 2.4);
  // crocks in a row along the back, two small ones on a board above them
  { let x = x0 + 0.34; const rs = [0.3, 0.26, 0.33, 0.22, 0.29, 0.25, 0.31]; for (let q = 0; q < rs.length && x + rs[q] < x1 - (c.unit.roofAccess ? 2.1 : 1.62); q++) { crock(k, x + rs[q] * 0.2, z1 - 0.42, rs[q] * 2.35, rs[q], q); x += rs[q] + (rs[q + 1] ?? 0) + 0.05; } }
  // the steel cabinet with the kye's pot, behind the last crock, a hasp and a padlock on it
  { const mx = x1 - 1.15, mz = z1 - 0.3, G2 = tint(M.paintGrey, '#7c8078', { wear: 0.6 }); if (!c.unit.roofAccess) { G.bb(k, f0, mx - 0.4, 0.04, mz - 0.22, mx + 0.4, 1.78, mz + 0.24, G2, 0.012, { collide: true }); k.box(mx - 0.003, 0.08, mz - 0.224, mx + 0.003, 1.74, mz - 0.219, M.black, { occlude: false }); for (const e of [-1, 1]) for (let q = 0; q < 3; q++) k.box(mx + e * 0.2 - 0.07, 1.5 + q * 0.05, mz - 0.223, mx + e * 0.2 + 0.07, 1.512 + q * 0.05, mz - 0.219, M.black, { occlude: false });
      k.box(mx - 0.05, 0.94, mz - 0.232, mx + 0.05, 0.965, mz - 0.22, STEEL, { occlude: false }); G.bb(k, f0, mx - 0.022, 0.885, mz - 0.25, mx + 0.022, 0.935, mz - 0.23, BRASS, 0.005); k.tube([mx - 0.014, 0.935, mz - 0.24], [mx - 0.014, 0.965, mz - 0.24], 0.004, STEEL, 5); k.tube([mx + 0.014, 0.935, mz - 0.24], [mx + 0.014, 0.965, mz - 0.24], 0.004, STEEL, 5); k.marker('prop', mx, 0.95, mz - 0.6, 'the steel cabinet (the kye ledger)'); k.marker('stash', mx, 1.0, mz - 0.55, 'the steel cabinet'); }
  }
  // rice in hundred-pound sacks, spaghetti and soy by the carton on the wall away from the door
  { const sx = dl ? x1 - 0.42 : x0 + 0.42; for (let q = 0; q < 5; q++) { const z = z0 + 0.75 + (q % 2) * 0.56, yy = Math.floor(q / 2) * 0.19; S70.cushion(k, { x: sx, z, yaw: 0.05 * (h2(q, 5) - 0.5) }, -0.36, yy, -0.26, 0.36, yy + 0.2, 0.26, tint(M.fabricCamel, q % 2 ? '#d8cba4' : '#cfc094'), 'y', 0.03); } k.collider({ c: [sx, 0.28, z0 + 1.03], h: [0.36, 0.28, 0.52], yaw: 0 });
    for (let q = 0; q < 4; q++) { const z = z0 + 1.92, yy = q * 0.23; k.obox(sx, yy + 0.115, z, 0.21, 0.113, 0.16, (h2(q, 8) - 0.5) * 0.16, tint(M.paper, '#b8925c')); if (q > 1) card(k, 'notice', sx + (dl ? -0.225 : 0.225), yy + 0.115, z, 0.24, 0.12, dl ? -1 : 1, 0, q === 3 ? 'int.hanyang.spaghetti' : 'int.hanyang.soy'); } k.collider({ c: [sx, 0.46, z0 + 1.92], h: [0.22, 0.46, 0.17], yaw: 0 }); }
  // a low lacquer table and two floor cushions on a straw mat, for whoever sits as at home
  { const mx = dl ? x0 + 1.0 : x1 - 1.0, mz = z1 - 1.5; if (z1 - z0 > 3.6 && Math.abs(mx - tx) > 1.3) { k.box(mx - 0.75, 0.001, mz - 0.5, mx + 0.75, 0.012, mz + 0.5, tint(M.fabricCamel, '#b8a468'), { occlude: false }); G.bb(k, f0, mx - 0.32, 0.27, mz - 0.22, mx + 0.32, 0.3, mz + 0.22, tint(M.vinylBrown, '#2a120c', { p: 1 }), 0.012, { collide: 'cover' }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.tube([mx + a * 0.27, 0.012, mz + b * 0.17], [mx + a * 0.25, 0.27, mz + b * 0.16], 0.016, DARK, 6); for (const e of [-1, 1]) S70.cushion(k, { x: mx + e * 0.55, z: mz, yaw: 0 }, -0.19, 0.012, -0.19, 0.19, 0.075, 0.19, tint(M.fabricRust, e < 0 ? '#7a2438' : '#2f4a6a'), 'y', 0.02); } }
  const wx = dl ? x0 : x1, wn = dl ? 1 : -1; card(k, 'calendar', wx + wn * 0.006, 1.62, z0 + 1.7, 0.34, 0.5, wn, 0, 'int.hanyang.calendar'); card(k, 'notice', wx + wn * 0.006, 1.6, z0 + 2.2, 0.26, 0.34, wn, 0, 'int.hanyang.kye');
  k.marker('wait', tx, 0.5, tz + 1.35, 'back room (kye meetings)'); k.marker('hide', dl ? x1 - 1.3 : x0 + 1.3, 0, z1 - 1.0, 'back room');
}
