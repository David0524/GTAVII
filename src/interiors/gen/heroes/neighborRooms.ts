/**
 * Three rooms of people the player keeps meeting at the door (narrative's places.json):
 *   interior.seoul_star     Seoul Star Imports, W 29th St: Mr. and Mrs. Baek's wig and handbag wholesale (M4, M10, M16, M30).
 *   interior.kafeneio       Kafeneio Kastoria, W 29th St & 8th Ave: the furriers' coffeehouse, tavli and union talk (M14).
 *   interior.lucky_quarter  Lucky Quarter Amusements, W 42nd St & 8th Ave: pinball, the change booth, and Ray Bauer's office over it (M11).
 * All are made from shop units already standing at those addresses (tools/interiors/addRooms.ts). Own hash for the dressing.
 */
import type { Kit } from '../../kit/Kit';
import { M, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as DM from '../../kit/domestic';
import * as G from '../../kit/propsGap';
import { type GenCtx, shopShell, backRoom } from '../common';
import { wallFrame } from '../food';

type V3 = [number, number, number];
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = <T>(l: T[], h: number) => l[Math.floor(h * l.length) % l.length];
/** a frame's local point in the room (furniture: local -z is the front) */
const at3 = (x: number, z: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (lx: number, y: number, lz: number): V3 => [x + lx * c + lz * s, y, z - lx * s + lz * c]; };
const card = (k: Kit, x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string, text: string) => { k.artSlot('notice', x, y, z, w, h, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text; };

// ------------------------------------------------------------------------------------------------ Seoul Star Imports
const HAIR = ['#17120f', '#2a1c14', '#3c2617', '#5a3820', '#7c5530', '#b08a4e', '#6e2c1c', '#8f8c86'], SKIN = ['#e8dcc6', '#d8c0a0', '#8a6246', '#5a3c2a'];
/** a foam head on a turned stand with a wig on it: cut 0 a bob, 1 shoulder length, 2 an afro, 3 a set with curls out at the ends */
function wigHead(k: Kit, x: number, y: number, z: number, yaw: number, seed: number) {
  const W = at3(x, z, yaw), N = k.low ? 6 : 10, cut = Math.floor(h2(seed, 3) * 4), hair = tint(M.fur, pick(HAIR, h2(seed, 1)), { wear: 0.1 }), skin = tint(M.paper, pick(SKIN, h2(seed, 2)), { wear: 0.1 });
  const ring = (yy: number, r: number, d = r, cz = 0): V3[] => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return W(Math.cos(a) * r, y + yy, cz - Math.sin(a) * d); });
  if (!k.low) k.cyl(x, y, z, 0.06, 0.02, M.black, 8, { r1: 0.05 });
  k.loft([ring(0.015, 0.05), ring(0.09, 0.046), ring(0.12, 0.052, 0.062, -0.008), ring(0.17, 0.066, 0.084, -0.012), ring(0.23, 0.072, 0.092, -0.004)], skin);
  if (!k.low) k.bbox(...(W(0, y + 0.175, -0.096) as V3), 0.009, 0.018, 0.012, yaw, skin, 0.006);   // the nose
  const back = 0.014;   // the hair sits back off the face
  if (cut === 2) k.loft([ring(0.13, 0.1, 0.08, 0.045), ring(0.17, 0.135, 0.12, 0.035), ring(0.24, 0.155, 0.15, 0.012), ring(0.31, 0.135, 0.13, 0.008), ring(0.355, 0.075, 0.075, 0.008), ring(0.365, 0.01, 0.01, 0.008)], hair);
  else { const low = cut === 1 ? 0.0 : cut === 3 ? 0.055 : 0.085, fl = cut === 3 ? 0.03 : 0.005;
    k.loft([ring(low, 0.082 + fl, 0.05, back + 0.055), ring(low + 0.03, 0.084 + fl * 0.6, 0.055, back + 0.05), ring(0.17, 0.088, 0.066, back + 0.036), ring(0.222, 0.09, 0.098, back - 0.004), ring(0.27, 0.08, 0.092, back), ring(0.302, 0.045, 0.055, back), ring(0.31, 0.006, 0.006, back)], hair); }
}
/** a vinyl handbag: a soft body wider at the base, a flap and clasp, a strap up to (hx, hy) or standing on its own */
function handbag(k: Kit, x: number, y: number, z: number, yaw: number, seed: number, hang = false) {
  const W = at3(x, z, yaw), w = 0.11 + h2(seed, 1) * 0.06, h = 0.17 + h2(seed, 2) * 0.09, d = 0.045, m = tint(M.vinylBrown, pick(['#1b1715', '#5a3420', '#7e2a22', '#c8b48a', '#e4dccb', '#2e3f55', '#8a5a2c', '#3f4a30'], h2(seed, 3)), { wear: 0.05 });
  const sq = (yy: number, a: number, b: number): V3[] => [W(-a, y + yy, -b), W(a, y + yy, -b), W(a, y + yy, b), W(-a, y + yy, b)];
  k.loft([sq(0, w * 0.96, d), sq(h * 0.35, w, d * 1.12), sq(h * 0.9, w * 0.9, d * 0.6), sq(h, w * 0.86, d * 0.25)], m);
  if (k.low) return;
  { const a = W(-w * 0.9, y + h * 0.95, -d * 0.7), b = W(w * 0.9, y + h * 0.95, -d * 0.7), c = W(-w * 0.8, y + h * 0.45, -d * 1.22), n = W(0, 0, -1); k.quad(a, [b[0] - a[0], 0, b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]], [n[0] - x, 0.3, n[2] - z], tint(m, m.c.map((v) => v * 0.8) as V3), { tess: 99 }); }
  k.bbox(...(W(0, y + h * 0.5, -d * 1.25) as V3), 0.014, 0.01, 0.005, yaw, tint(M.chrome, '#c8a850'), 0.004);
  const top = h + (hang ? 0.2 : 0.12); k.tube(W(-w * 0.75, y + h * 0.95, 0), W(-w * 0.2, y + top, 0), 0.006, m, 4); k.tube(W(-w * 0.2, y + top, 0), W(w * 0.2, y + top, 0), 0.006, m, 4); k.tube(W(w * 0.2, y + top, 0), W(w * 0.75, y + h * 0.95, 0), 0.006, m, 4);
}
export function genSeoulStar(c: GenCtx) {
  const { k } = c, s = shopShell(c, 'clothing', { wall: tint(M.plasterCream, '#cfd0c4', { wear: 0.35 }), floor: tint(M.lino, '#8b8676', { wear: 0.6 }) });
  const D0 = s.z1 - s.z0, WOOD = tint(M.woodLight, '#a5825a', { wear: 0.3 }), PEG = tint(M.wood, '#8a6a48', { wear: 0.4 }), W = s.x1 - s.x0;
  for (let z = s.z0 + 1.6; z < s.z1 - 0.8; z += 2.3) P.fluorescent(k, (s.x0 + s.x1) / 2, z, s.H, 1.22, 2.4, 0);
  // the window: wigs on their stands on stepped boxes, bags between them
  let q = 0; for (const [w0, w1] of s.windows) { k.box(w0 + 0.1, 0.55, 0.68, w1 - 0.1, 0.78, 0.95, tint(M.fabricCamel, '#7e2a30'), { occlude: false });
    for (let x = w0 + 0.28; x < w1 - 0.18; x += 0.36, q++) { wigHead(k, x, 0.78, 0.8, 0, q + 1); if (q % 2) handbag(k, x + 0.05, 0.56, 0.5, 0.2, q + 30); } }
  // left wall: steps of wigs over drawers, four levels
  const len = Math.min(D0 - 3.4, 6.4), wf = wallFrame(s, 'x0', 1.5, 0.42);
  P.pbox(k, wf, 0, 0, 0, len, 0.72, 0.42, WOOD, { collide: 'cover' });
  for (let a = 0.03; a < len - 0.5; a += 0.53) for (const y of [0.1, 0.4]) { P.pbox(k, wf, a, y, -0.012, a + 0.49, y + 0.27, 0, tint(WOOD, WOOD.c.map((v) => v * 0.92) as V3), { occlude: false }); P.pbox(k, wf, a + 0.2, y + 0.17, -0.03, a + 0.29, y + 0.185, -0.012, M.chrome, { occlude: false }); }
  for (const [n, y] of [0.72, 1.17, 1.62, 2.07].entries()) { if (n) P.pbox(k, wf, 0, y - 0.022, 0.12, len, y, 0.42, WOOD, { collide: false });
    for (let a = 0.2 + (n % 2) * 0.12; a < len - 0.12; a += k.low ? 0.5 : 0.37) { const [x, z] = P.toWorld(wf, a, 0.26); wigHead(k, x, y, z, wf.yaw + (h2(a, n) - 0.5) * 0.7, 100 + n * 40 + Math.round(a * 10)); } }
  for (const a of [0, len / 2, len]) P.pbox(k, wf, a - 0.012, 0.72, 0.12, a + 0.012, 2.1, 0.42, WOOD, { occlude: false });
  // right wall: a pegboard of handbags in rows
  const plen = Math.min(D0 - 4.6, 5.2), pf = wallFrame(s, 'x1', D0 - 1.5 - plen, 0.03);
  P.pbox(k, pf, 0, 0.75, 0, plen, 2.35, 0.03, PEG, { occlude: false });
  for (let row = 0; row < 3; row++) for (let a = 0.22 + (row % 2) * 0.1; a < plen - 0.15; a += k.low ? 0.52 : 0.36) { const [x, z] = P.toWorld(pf, a, -0.075), sd = 300 + row * 50 + Math.round(a * 10); handbag(k, x, 0.85 + row * 0.5, z, pf.yaw + (h2(sd, 5) - 0.5) * 0.25, sd, true); if (!k.low) { const [px, pz] = P.toWorld(pf, a, 0), [ex, ez] = P.toWorld(pf, a, -0.1); k.tube([px, 1.25 + row * 0.5, pz], [ex, 1.27 + row * 0.5, ez], 0.004, M.chrome, 3); } }
  for (let a = 0.05, i = 0; a < plen - 0.5; i++) { const w = 0.42 + h2(i, 61) * 0.18, h = 0.34 + h2(i, 62) * 0.22; if (h2(i, 63) < 0.8) { P.pbox(k, wallFrame(s, 'x1', D0 - 1.5 - plen, 0.46), a, 0, 0.02, a + w, h, 0.42, tint(M.paper, pick(['#b08c58', '#a37f4c', '#bb9a68'], h2(i, 64)), { wear: 0.3 }), { collide: 'cover' }); P.pbox(k, wallFrame(s, 'x1', D0 - 1.5 - plen, 0.46), a + 0.06, h * 0.4, 0.014, a + w * 0.6, h * 0.8, 0.02, tint(M.paper, '#e4dcc6'), { occlude: false }); } a += w + 0.05; }   // cartons from the pier, under the bags
  // the middle: an open packing table, bags half unwrapped
  const tx = (s.x0 + s.x1) / 2 + 0.05, tz = s.z0 + 3.4; P.table(k, { x: tx, z: tz, yaw: 0 }, 0.8, 1.7, WOOD, 0.78, M.woodDark);
  for (let i = 0; i < 5; i++) handbag(k, tx - 0.18 + (i % 2) * 0.36, 0.78, tz - 0.62 + i * 0.3, h2(i, 9) * 3, 500 + i);
  // the counter across the back, clear of the back-room door: calculator, receipt book, register, phone
  const left = s.backDoorX === null || s.backDoorX > (s.x0 + s.x1) / 2, cl = Math.min(W - 2.0, 3.4), cx = left ? s.x0 + 0.05 : s.x1 - 0.05 - cl, cz = s.z1 - 1.75;
  P.displayCase(k, { x: cx, z: cz, yaw: 0 }, cl, { goods: 'watches', d: 0.6 });
  P.register(k, { x: cx + 0.45, z: cz + 0.3, yaw: 0 }, 1.0);
  { const x = cx + cl * 0.6, y = 1.0, z = cz + 0.3; G.bb(k, { x, z, yaw: Math.PI }, -0.075, y, -0.11, 0.075, y + 0.032, 0.11, tint(M.paper, '#d8d2c0'), 0.008); k.box(x - 0.055, y + 0.032, z + 0.05, x + 0.055, y + 0.036, z + 0.085, tint(M.black, '#3a0c0a', { e: 0.5 }), { occlude: false });   // the new electronic calculator, his pride
    if (!k.low) for (let i = 0; i < 16; i++) k.box(x - 0.055 + (i % 4) * 0.029, y + 0.032, z - 0.08 + Math.floor(i / 4) * 0.028, x - 0.035 + (i % 4) * 0.029, y + 0.039, z - 0.062 + Math.floor(i / 4) * 0.028, i % 4 === 3 ? tint(M.paper, '#c8702c') : tint(M.black, '#3a3834'), { occlude: false });
    k.box(x + 0.2, y, z - 0.08, x + 0.36, y + 0.02, z + 0.12, tint(M.paper, '#e8e2cc'), { occlude: false }); k.box(x + 0.2, y + 0.02, z - 0.08, x + 0.36, y + 0.022, z - 0.05, tint(M.paper, '#7e8aa0'), { occlude: false });
    k.marker('prop', x, y, z, "Mr. Baek's calculator and receipt book"); }
  // over the counter: his drawing of a bridge, framed, and the trade notices
  { const bx = cx + cl / 2, by = 1.75, bz = s.z1 - 0.012, pen = tint(M.paper, '#dfe8ee'); k.box(bx - 0.62, by - 0.33, bz - 0.02, bx + 0.62, by + 0.33, bz, M.woodDark, { occlude: false }); k.box(bx - 0.58, by - 0.29, bz - 0.024, bx + 0.58, by + 0.29, bz - 0.02, tint(M.paper, '#2c4f7c'), { occlude: false });
    const L = (a: [number, number], b: [number, number], r = 0.0022) => k.tube([bx + a[0], by + a[1], bz - 0.026], [bx + b[0], by + b[1], bz - 0.026], r, pen, 3), n = k.low ? 6 : 12, cb = (u: number) => -0.02 + 0.2 * u * u;
    L([-0.55, -0.06], [0.55, -0.06], 0.003); L([-0.55, -0.075], [0.55, -0.075]); for (const t of [-0.3, 0.3]) { L([t - 0.008, -0.22], [t - 0.008, 0.19], 0.003); L([t + 0.008, -0.22], [t + 0.008, 0.19], 0.003); }
    for (let i = 0; i < n; i++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1; L([u0 * 0.3, cb(u0)], [u1 * 0.3, cb(u1)]); if (i) L([u0 * 0.3, cb(u0)], [u0 * 0.3, -0.06], 0.0012); } L([-0.3, 0.18], [-0.55, -0.05]); L([0.3, 0.18], [0.55, -0.05]); L([0.2, -0.24], [0.54, -0.24]); L([0.2, -0.26], [0.44, -0.26]);
    k.marker('prop', bx, by, bz - 0.4, 'a framed drawing of a bridge in Seoul'); }
  card(k, s.x1 - 0.012, 1.95, s.z0 + 1.0, 0.7, 0.42, -1, 0, 'int.seoul_star.notice', 'WHOLESALE ONLY|MINIMUM ONE DOZEN|NO RETURNS ON WIGS');
  DM.wallCalendar(k, s.x0 + 0.012, 1.6, s.z0 + 0.9, 1, 0, '#5a7a9a');
  D.litter(k, s.x0 + 0.5, s.z0 + 1.2, s.x1 - 0.5, s.z1 - 2, 0, 6);
  k.slot('jung_ho_baek', cx + cl * 0.55, 0, cz + 1.05, Math.PI); k.slot('mi_sook_baek', s.x0 + 1.05, 0, s.z0 + 2.6, Math.PI / 2);
  k.slot('baek_doorway', s.doorX, 0, s.z0 + 0.75, Math.PI); k.slot('baek_inside_door', s.doorX + (s.doorX < (s.x0 + s.x1) / 2 ? 0.75 : -0.75), 0, s.z0 + 1.55, Math.PI);   // the door scenes (M4, M10, M16, M30)
  k.shop = 'shop.seoul_star'; k.marker('shop', cx + cl * 0.55, 0, cz - 0.7, 'wholesale counter', { yaw: 0 });
  backRoom(c, s, 'storage');
}

// ------------------------------------------------------------------------------------------------ Kafeneio Kastoria
/** a bentwood café chair: round seat, splayed legs, a hoop back with an inner loop; the sitter faces local -z */
function cafeChair(k: Kit, x: number, z: number, yaw: number, m: Mat) {
  const W = at3(x, z, yaw), N = k.low ? 6 : 10, n = k.low ? 4 : 8, S = k.low ? 3 : 5;
  k.record('chair', x - 0.21, 0, z - 0.21, x + 0.21, 0.88, z + 0.21); k.collider({ c: [x, 0.25, z], h: [0.21, 0.25, 0.21], yaw, breakable: 'chair' });
  const ring = (y: number, r: number): V3[] => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return W(Math.cos(a) * r, y, -Math.sin(a) * r); });
  k.loft([ring(0.43, 0.19), ring(0.445, 0.205), ring(0.465, 0.2), ring(0.462, 0.14), ring(0.458, 0.02)], m);
  for (const [lx, lz] of [[-1, -1], [1, -1]]) k.tube(W(lx * 0.19, 0, lz * 0.19), W(lx * 0.13, 0.44, lz * 0.13), 0.014, m, S);
  const hoop = (w: number, top: number, r: number, y0: number) => { let p = W(-w, y0, 0.16); for (let i = 1; i <= n; i++) { const a = Math.PI * (1 - i / n), q = W(Math.cos(a) * w, y0 + 0.25 + Math.sin(a) * (top - y0 - 0.25), 0.16 + 0.05 * Math.sin(a) + 0.03); k.tube(p, q, r, m, S); p = q; } k.tube(p, W(w, y0, 0.16), r, m, S); };
  for (const s of [-1, 1]) k.tube(W(s * 0.17, 0, 0.23), W(s * 0.16, 0.44, 0.16), 0.014, m, S);
  hoop(0.17, 0.88, 0.013, 0.44); if (!k.low) hoop(0.1, 0.78, 0.009, 0.46);
}
/** an open backgammon board with a game on it */
function tavli(k: Kit, x: number, y: number, z: number, yaw: number, seed: number) {
  const f = { x, z, yaw }, A = tint(M.woodLight, '#b58a52'), B = tint(M.woodDark, '#4a2a18'), C = tint(M.paper, '#e6dcc0');
  P.pbox(k, f, -0.26, y, -0.22, 0.26, y + 0.012, 0.22, A, { occlude: false }); for (const [a, b, c, d] of [[-0.27, -0.23, 0.27, -0.21], [-0.27, 0.21, 0.27, 0.23], [-0.27, -0.23, -0.25, 0.23], [0.25, -0.23, 0.27, 0.23], [-0.012, -0.22, 0.012, 0.22]]) P.pbox(k, f, a, y, b, c, y + 0.035, d, B, { occlude: false });
  if (k.low) return; const W = at3(x, z, yaw);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const px = -0.225 + i * 0.036 + (i > 5 ? 0.052 : 0), a = W(px - 0.015, y + 0.0135, s * 0.205), b = W(px + 0.015, y + 0.0135, s * 0.205), t = W(px, y + 0.0135, s * 0.05); k.polyFloor(s < 0 ? [a[0], a[2], b[0], b[2], t[0], t[2]] : [b[0], b[2], a[0], a[2], t[0], t[2]], y + 0.0135, (i + (s > 0 ? 1 : 0)) % 2 ? B : tint(M.wood, '#8a3a24'));
    const n = h2(seed, i * 2 + s) < 0.38 ? 1 + Math.floor(h2(seed, i + 40) * 4) : 0, m = h2(seed, i * 5 + s) < 0.5 ? C : B; for (let q = 0; q < n; q++) { const p = W(px, 0, s * (0.19 - q * 0.031)); k.cyl(p[0], y + 0.013, p[2], 0.0145, 0.009, m, 8); } }
}
/** a small cup of coffee on its saucer and the glass of water that comes with it */
function coffee(k: Kit, x: number, y: number, z: number, seed: number) {
  const CUP = tint(M.porcelain, '#ece6d8'); k.cyl(x, y, z, 0.052, 0.008, CUP, k.low ? 6 : 10); k.cyl(x, y + 0.008, z, 0.022, 0.05, CUP, k.low ? 6 : 9, { r1: 0.031 }); if (!k.low) k.cyl(x, y + 0.05, z, 0.027, 0.002, tint(M.woodDark, '#24140c'), 9);
  const a = h2(seed, 1) * 6.28; k.cyl(x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, 0.028, 0.11, M.glass, 8, { glass: true, r1: 0.032, occlude: false } as never);
}
export function genKafeneio(c: GenCtx) {
  const { k } = c, BLUE = tint(M.paneling, '#5d7f92', { wear: 0.6 });
  const s = shopShell(c, 'coffee_shop', { back: false, wall: tint(M.plasterCream, '#cbbf9c', { wear: 0.7 }), floor: tint(M.hexWhite, '#c4bca8', { wear: 0.7 }), ceil: tint(M.tin, '#c9bd9c', { wear: 0.7 }) });
  k.haze = 0.03;   // thirty years of cigarettes
  const W = s.x1 - s.x0, mid = (s.x0 + s.x1) / 2, OAK = tint(M.wood, '#6b4226', { wear: 0.5 });
  P.ceilingFan(k, mid, (s.z0 + s.z1) / 2, s.H); for (const z of [s.z0 + 2.0, s.z1 - 3.0]) P.globeLight(k, mid, z, s.H, 2.3); P.pendant(k, s.x1 - 1.7, s.z1 - 1.2, s.H, 1.2, 1.5, M.enamelGreen);
  // blue boards to chair height round the room, a rail over them
  for (const [f, L] of [[wallFrame(s, 'x0', 0.6, 0.03), s.z1 - s.z0 - 0.7], [wallFrame(s, 'x1', 0.1, 0.03), s.z1 - s.z0 - 0.7]] as [P.Frame, number][]) { P.pbox(k, f, 0, 0.12, -0.02, L, 1.16, 0.03, BLUE, { occlude: false }); P.pbox(k, f, 0, 1.16, -0.04, L, 1.2, 0.03, OAK, { occlude: false }); }
  // the counter at the back: gas ring with the long-handled pots, cups racked on a shelf, bottles, the register
  const cl = Math.min(W - 1.3, 3.4), cx = s.x1 - 0.05 - cl, cz = s.z1 - 1.6;
  P.counter(k, { x: cx, z: cz, yaw: 0 }, cl, { h: 1.02, d: 0.55, top: M.marble, front: BLUE, kick: M.woodDark, overhang: 0.05 }); P.register(k, { x: cx + 0.4, z: cz + 0.3, yaw: 0 }, 1.02);
  P.pbox(k, wallFrame(s, 'z1', cx - s.x0, 0.5), 0, 0, 0, cl, 0.88, 0.5, OAK, { collide: 'cover' }); P.pbox(k, wallFrame(s, 'z1', cx - s.x0, 0.5), 0, 0.88, -0.02, cl, 0.91, 0.5, M.marble, { occlude: false });
  { const gx = cx + cl * 0.62, gz = s.z1 - 0.3; k.box(gx - 0.34, 0.91, gz - 0.17, gx + 0.34, 0.985, gz + 0.17, M.black, { occlude: false }); for (const dx of [-0.17, 0.17]) { k.cyl(gx + dx, 0.985, gz, 0.085, 0.014, M.steel, 10); if (!k.low) k.cyl(gx + dx, 0.99, gz, 0.05, 0.02, tint(M.neonBlue, '#4a80ff', { e: 0.9 }), 8); }
    for (const [dx, r] of [[-0.17, 0.05], [0.17, 0.04]]) { k.cyl(gx + dx, 1.005, gz, r, r * 1.7, tint(M.chrome, '#b8803c'), 10, { r1: r * 0.72 }); k.tube([gx + dx, 1.005 + r * 1.5, gz], [gx + dx + 0.05, 1.03 + r * 1.9, gz - 0.24], 0.007, M.woodDark, 5); } k.marker('prop', gx, 1.0, gz - 0.5, 'coffee pots on the gas ring'); }
  for (const [n, y] of [1.45, 1.8].entries()) { const f = wallFrame(s, 'z1', cx - s.x0, 0.22); P.pbox(k, f, 0, y - 0.025, 0, cl, y, 0.22, OAK, { occlude: false }); for (let a = 0.12; a < cl - 0.08; a += k.low ? 0.3 : 0.15) { const [x, z] = P.toWorld(f, a, 0.11); if (n) D.bottle(k, x, y, z, 0.24 + h2(a, 2) * 0.07, 0.034); else k.cyl(x, y, z, 0.024, 0.052, tint(M.porcelain, '#ece6d8'), k.low ? 6 : 8, { r1: 0.032 }); } }
  P.wallClock(k, s.x0 + 0.75, 2.3, s.z1 - 0.02, 0, -1); P.tableRadio(k, cx + cl - 0.35, 0.91, s.z1 - 0.28, 0);
  // the tables: marble tops on iron, two against each wall and one in the window, chairs pulled round, two games going
  const T: [number, number, number][] = [[s.x0 + 0.62, s.z0 + 2.15, 1], [s.x1 - 0.62, s.z0 + 2.5, 0], [s.x0 + 0.62, s.z0 + 4.3, 0], [s.x1 - 0.62, s.z0 + 4.75, 1], [mid + 0.1, s.z0 + 3.45, 1], [s.x0 + 0.62, s.z0 + 6.4, 0]];
  for (const [n, [tx, tz, game]] of T.entries()) { if (tz > cz - 0.95 && tx > cx - 0.6) continue;
    k.cyl(tx, 0.73, tz, 0.36, 0.025, tint(M.marble, '#d6d0c2'), k.low ? 10 : 18, { collide: 'cover' }); k.cyl(tx, 0.02, tz, 0.028, 0.71, M.black, 8); for (let q = 0; q < 3; q++) { const a = q * 2.09 + n; k.tube([tx, 0.12, tz], [tx + Math.cos(a) * 0.27, 0.015, tz + Math.sin(a) * 0.27], 0.016, M.black, 4); }
    if (game) tavli(k, tx, 0.755, tz, 0, n + 3); for (const [q, s2] of [-1, 1].entries()) coffee(k, tx + (game ? 0.29 : 0.13) * (q ? 1 : -1) * (game ? 1 : 1), 0.755, tz + s2 * (game ? 0.12 : 0.15), n * 7 + q);
    k.cyl(tx + (game ? -0.29 : 0), 0.755, tz + (game ? 0.14 : 0), 0.045, 0.022, tint(M.glass, '#8a5a2a'), 8, { r1: 0.055 });
    for (const [q, a] of [0, Math.PI].entries()) { const dx = Math.sin(a) * 0.62, dz = Math.cos(a) * 0.62, yaw = a + (h2(n, q + 5) - 0.5) * 0.3; cafeChair(k, tx + dx, tz + dz, yaw, tint(M.wood, '#5a3018'));
      const role = n === 1 && q === 1 ? 'yiannis_doukas' : n === 1 && q === 0 ? 'carl_mayhew' : 'public_guest'; k.slot(role, tx + dx, 0, tz + dz, a + Math.PI, { pose: 'sit', seat: 0.46, ...(role === 'public_guest' ? { tag: game ? 'reading' : 'drinking' } : {}) }); } }
  // on the walls: photographs from home, a union notice, a calendar, the price board; the coats by the door
  D.wallFrames(k, wallFrame(s, 'x0', 1.4, 0.02), 4.6, 1.62, 7); D.wallFrames(k, wallFrame(s, 'x1', 2.6, 0.02), 1.5, 2.15, 2);
  P.mirror(k, wallFrame(s, 'x1', 5.1, 0.005), 1.5, 0.8, 1.35);
  { const lx = s.x0 + 1.75, ly = 1.98, lz = s.z1 - 0.012, w = 0.62, h = 0.36, sky = tint(M.paper, '#a9c3cf', { wear: 0.2 });   // the lake town they all came from, painted by somebody's cousin
    k.box(lx - w - 0.05, ly - h - 0.05, lz - 0.03, lx + w + 0.05, ly + h + 0.05, lz, tint(M.chrome, '#9a7c40'), { occlude: false }); k.box(lx - w, ly - h, lz - 0.034, lx + w, ly + h, lz - 0.03, sky, { occlude: false }); k.box(lx - w, ly - h, lz - 0.038, lx + w, ly - 0.09, lz - 0.034, tint(M.paper, '#3f6d86'), { occlude: false });
    const tri = (cx: number, y0: number, hw: number, hh: number, m: Mat, z: number) => k.quad([lx + cx + hw, ly + y0, lz - z], [-2 * hw, 0, 0], [hw * (0.9 + h2(cx, 1) * 0.2), hh, 0], [0, 0, -1], m, { tess: 99 });
    for (const [cx, hw, hh] of [[-0.3, 0.3, 0.17], [0.2, 0.36, 0.22]]) k.loft([[[lx + cx - hw, ly - 0.09, lz - 0.0365], [lx + cx + hw, ly - 0.09, lz - 0.0365], [lx + cx + hw, ly - 0.09, lz - 0.036], [lx + cx - hw, ly - 0.09, lz - 0.036]], [[lx + cx - hw * 0.25, ly - 0.09 + hh, lz - 0.0365], [lx + cx + hw * 0.3, ly - 0.09 + hh * 0.9, lz - 0.0365], [lx + cx + hw * 0.3, ly - 0.09 + hh * 0.9, lz - 0.036], [lx + cx - hw * 0.25, ly - 0.09 + hh, lz - 0.036]]], tint(M.paper, cx < 0 ? '#5f7a58' : '#7a8a6a'), { capStart: true, capEnd: true }); void tri;
    for (let q = 0; q < (k.low ? 7 : 16); q++) { const x = -0.5 + q * (k.low ? 0.15 : 0.066), hh = 0.05 + h2(q, 71) * 0.07; k.box(lx + x, ly - 0.1, lz - 0.041, lx + x + 0.05, ly - 0.1 + hh, lz - 0.038, tint(M.paper, pick(['#e6d8b8', '#d8b890', '#cfa078', '#e8e2d2'], h2(q, 72))), { occlude: false }); k.box(lx + x - 0.004, ly - 0.1 + hh, lz - 0.042, lx + x + 0.054, ly - 0.085 + hh, lz - 0.038, tint(M.paper, '#a8482c'), { occlude: false }); } k.marker('prop', lx, ly, lz - 0.6, 'a painting of Kastoria on its lake'); }
  // half curtains on the street window, a newspaper rack, a potted basil on the sill
  for (const [w0, w1] of s.windows) { k.tube([w0 - 0.06, 1.62, 0.31], [w1 + 0.06, 1.62, 0.31], 0.009, tint(M.chrome, '#b08a44'), 5); const n = k.low ? 6 : 16; k.surface(n, 1, (i, j) => [w0 + 0.03 + (w1 - w0 - 0.06) * i / n, 1.61 - j * 0.62, 0.33 + (i % 2 ? 0.022 : -0.022)], [(w0 + w1) / 2, 1.3, 5], tint(M.fabricCamel, '#d9cfb4', { wear: 0.4 })); for (const u of [0.25, 0.7]) { const px = w0 + (w1 - w0) * u; k.cyl(px, s.windows.length ? 0.57 : 0, 0.55, 0.07, 0.13, tint(M.brick, '#a85a38', { wear: 0 }), 10, { r1: 0.09 }); k.bbox(px, 0.8, 0.55, 0.13, 0.11, 0.13, u * 3, tint(M.fabricOlive, '#4a6a34'), 0.1); } }
  DM.wallCalendar(k, s.x1 - 0.012, 1.62, s.z0 + 1.0, -1, 0, '#3a78a8');
  card(k, s.x0 + 0.012, 1.75, s.z1 - 2.2, 0.62, 0.46, 1, 0, 'int.kafeneio.notice', 'ΕΛΛΗΝΙΚΟΣ ΚΑΦΕΣ 35¢|ΟΥΖΟ 75¢|ΟΧΙ ΣΥΖΗΤΗΣΕΙΣ|ΓΙΑ ΠΟΛΙΤΙΚΗ'); card(k, s.x1 - 0.012, 1.75, s.z0 + 5.6, 0.5, 0.36, -1, 0, 'int.kafeneio.notice', 'FURRIERS|MEETING WEDNESDAY 6 PM|BACK TABLE');
  P.coatRack(k, s.doorX < mid ? s.x1 - 0.35 : s.x0 + 0.35, s.z0 + 0.55); D.litter(k, s.x0 + 0.4, s.z0 + 0.8, s.x1 - 0.4, cz - 0.4, 0, 14);
  k.slot('kafeneio_owner', cx + cl * 0.45, 0, cz + 0.85, Math.PI); k.slot('mayhew_doorway', s.doorX, 0, s.z0 + 0.75, Math.PI);   // M14 o6: at the coffeehouse door with a coffee
  k.shop = 'shop.kafeneio'; k.marker('shop', cx + cl * 0.45, 0, cz - 0.6, 'coffee counter', { yaw: 0 }); k.marker('wait', T[0][0], 0.46, T[0][1] - 0.62, 'café chair');
}

// ------------------------------------------------------------------------------------------------ Lucky Quarter Amusements
const GLASS = ['#c8402c', '#e0a828', '#2f6fae', '#3f8a52', '#b04a8a', '#d8703a'];
/** a pinball machine: a tapered cabinet on splayed legs, the sloped glass, the back box with its lit art glass and score windows. Player at local -z */
function pinball(k: Kit, x: number, z: number, yaw: number, seed: number, lit: boolean) {
  const W = at3(x, z, yaw), a = tint(M.enamelCream, pick(['#c23a2c', '#d8b040', '#2f5a86', '#d9cfb4', '#3a6a4a'], h2(seed, 1)), { wear: 0.5 }), b = tint(M.enamelCream, pick(GLASS, h2(seed, 2)), { wear: 0.4 }), w = 0.28, L = 0.66;
  k.record('pinball', x - 0.3, 0, z - 0.7, x + 0.3, 1.75, z + 0.7); k.collider({ c: [x, 0.5, z], h: [0.29, 0.5, 0.68], yaw, cover: true }); { const p = W(0, 1.35, 0.56); k.collider({ c: p, h: [0.33, 0.4, 0.12], yaw }); }
  const sec = (lz: number, y0: number, y1: number): V3[] => [W(-w, y0, lz), W(w, y0, lz), W(w, y1, lz), W(-w, y1, lz)];
  k.loft([sec(-L, 0.58, 0.86), sec(L, 0.62, 1.02)], a, { capStart: true, capEnd: true, flip: true });
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.tube(W(lx * (w + 0.02), 0, lz * (L - 0.02)), W(lx * (w - 0.01), 0.66, lz * (L - 0.05)), 0.018, M.chrome, k.low ? 3 : 5);
  { const p = W(-w + 0.02, 0.866, -L + 0.03), q = W(w - 0.02, 0.866, -L + 0.03), r = W(-w + 0.02, 1.026, L - 0.16), n: V3 = [0, 1, 0]; k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n, tint(M.formicaCream, pick(['#24605a', '#5a2a56', '#1f3f6a', '#6a2a20'], h2(seed, 3)), lit ? { e: 0.35 } : {}), { tess: 99 });
    if (!k.low) for (let i = 0; i < 9; i++) { const u = (h2(seed, i + 10) - 0.5) * 0.4, v = -0.3 + h2(seed, i + 30) * 0.75, y = 0.87 + (v + L - 0.03) / (2 * L) * 0.165, c = W(u, 0, v); k.cyl(c[0], y, c[2], i < 3 ? 0.035 : 0.014, 0.02, i < 3 ? tint(M.enamelCream, pick(GLASS, h2(seed, i)), lit ? { e: 1.1 } : {}) : tint(M.bulb, '#ffd890', lit ? { e: 1.4 } : { e: 0 }), i < 3 ? 8 : 5); } }
  P.pbox(k, { x, z, yaw }, -w - 0.005, 0.83, -L - 0.02, w + 0.005, 0.89, -L + 0.03, M.chrome, { occlude: false }); if (!k.low) { P.pbox(k, { x, z, yaw }, -0.1, 0.6, -L - 0.008, 0.1, 0.78, -L, M.chrome, { occlude: false }); k.tube(W(w - 0.04, 0.78, -L - 0.09), W(w - 0.04, 0.78, -L), 0.011, M.chrome, 5); for (const s of [-1, 1]) k.tube(W(s * (w + 0.018), 0.79, -L + 0.12), W(s * w, 0.79, -L + 0.12), 0.013, b, 6); }
  const bx = { x, z, yaw }; P.pbox(k, bx, -0.32, 1.02, 0.46, 0.32, 1.7, 0.68, b, {}); P.pbox(k, bx, -0.29, 1.12, 0.455, 0.29, 1.66, 0.462, lit ? tint(M.bulb, pick(['#ff9a5a', '#ffd070', '#8ab8ff', '#a8e09a', '#ff8ab0'], h2(seed, 4)), { e: 0.85 }) : tint(M.formicaCream, '#5a4a44'), { occlude: false });
  if (!k.low) { for (let p = 0; p < 4; p++) P.pbox(k, bx, -0.25 + (p % 2) * 0.27, 1.15 + (p > 1 ? 0.38 : 0), 0.448, -0.02 + (p % 2) * 0.27, 1.205 + (p > 1 ? 0.38 : 0), 0.456, M.black, { occlude: false }); for (let i = 0; i < 4; i++) { const c = W((h2(seed, i + 50) - 0.5) * 0.4, 1.3 + h2(seed, i + 60) * 0.18, 0.45); k.bbox(c[0], c[1], c[2], 0.05 + h2(seed, i + 70) * 0.05, 0.035 + h2(seed, i + 80) * 0.04, 0.003, yaw + 0, tint(M.enamelCream, pick(GLASS, h2(seed, i + 90)), lit ? { e: 0.5 } : {}), 0.02); } }
  if (!lit) { const p = W(0, 1.0, 0.02); k.obox(p[0], 0.965, p[2] - 0.0, 0.11, 0.001, 0.075, yaw + 0.2, tint(M.paper, '#e8e0c8'), { occlude: false }); }   // the OUT OF ORDER slip lies on the glass
}
export function genLuckyQuarter(c: GenCtx) {
  const { k } = c, s = shopShell(c, 'pawn', { back: false, wall: tint(M.plasterYellow, '#c09a52', { wear: 0.75 }), floor: tint(M.terrazzo, '#8a7e6c', { wear: 0.8 }), ceil: tint(M.acoustic, '#8f887a', { wear: 0.7 }) });
  k.haze = 0.03; const H = s.H, W = s.x1 - s.x0, zo = s.z1 - 4.3, YO = 2.25, mid = (s.x0 + s.x1) / 2, TRIM = tint(M.paintRed, '#a02a20', { wear: 0.4 }), DARK = tint(M.paintBrown, '#33221a'), sw = 0.95, x1s = s.x1 - sw - 0.02;
  // chasing bulbs round the ceiling at the front, tubes over the games
  for (let q = 0; q < (k.low ? 10 : 26); q++) { const x = s.x0 + 0.2 + q * (W - 0.4) / (k.low ? 9 : 25); k.cyl(x, H - 0.17, s.z0 + 0.55, 0.026, 0.05, q % 3 ? tint(M.bulb, '#ffd890', { e: 2.2 }) : tint(M.bulb, '#ff8a50', { e: 1.2 }), 6); } k.box(s.x0, H - 0.12, s.z0 + 0.45, s.x1, H - 0.02, s.z0 + 0.65, TRIM, { occlude: false }); k.light(mid, H - 0.3, s.z0 + 0.6, [1, 0.72, 0.42], 1.2, 'bulb');
  for (let z = s.z0 + 2.4; z < zo - 1.5; z += 3.1) P.fluorescent(k, mid, z, H, 1.22, 3.0, 0, z > zo - 4.5 ? 1 : 0);
  // ten games, nine broken, one fixed (barks/deuce.json): a row down each side; the one that works is the second on the left
  for (const [f, L] of [[wallFrame(s, 'x0', 0.6, 0.02), zo - s.z0 - 0.7], [wallFrame(s, 'x1', s.z1 - zo + 0.1, 0.02), zo - s.z0 - 0.7]] as [P.Frame, number][]) { P.pbox(k, f, 0, 0.12, 0, L, 1.3, 0.02, TRIM, { occlude: false }); P.pbox(k, f, 0, 1.3, -0.02, L, 1.36, 0.02, DARK, { occlude: false }); }   // red boards, a dark rail
  let g = 0; for (const [side, z0, n] of [[-1, s.z0 + 2.4, 6], [1, s.z0 + 2.9, 4]] as [number, number, number][]) for (let i = 0; i < n; i++, g++) { const z = z0 + i * (side < 0 ? 1.35 : 1.6); if (z > zo - (side < 0 ? 0.9 : 3.3)) break; k.light(side < 0 ? s.x0 + 0.5 : s.x1 - 0.5, 1.75, z, [1, 0.7, 0.45], g % 3 === 1 ? 0.75 : 0.0001, 'neon'); const works = side < 0 && i === 1, x = side < 0 ? s.x0 + 0.76 : s.x1 - 0.76, yaw = side < 0 ? -Math.PI / 2 : Math.PI / 2; pinball(k, x, z, yaw, g * 13 + 5, works || g % 4 === 3);
      if (works) { k.marker('prop', x + 1.0, 0.9, z, 'the pinball machine that works'); k.slot('public_guest', x + 1.0, 0, z, -Math.PI / 2, { tag: 'pinball' }); k.light(x + 0.2, 1.7, z, [1, 0.75, 0.5], 0.7, 'neon'); } else if (h2(g, 7) < 0.25) k.slot('public_guest', x - side * 1.0, 0, z, side * Math.PI / 2, { tag: 'pinball' }); }
  // on the walls over the games: posters, a mirror to watch the back by, prize shelf with the bears nobody wins
  for (const [q, [side, z, t]] of ([[-1, s.z0 + 3.6, 'RHINEGILT|So dry the glass asks for water|bottle'], [-1, s.z0 + 6.6, 'COLA-COMA|Wake up later|bottle'], [1, s.z0 + 5.4, "NADINE'S|Infamous hot dogs · since 1931|frank"]] as [number, number, string][]).entries()) { void q; k.artSlot('poster', side < 0 ? s.x0 + 0.012 : s.x1 - 0.012, 2.45, z, 0.72, 1.0, side < 0 ? 1 : -1, 0, undefined, undefined, 'int.lucky.poster'); k.art[k.art.length - 1].text = t; }
  P.neonSign(k, s.x0 + 0.05 + 1.2, 2.75, zo - 0.03, 1.5, M.neonPink);
  { const f = wallFrame(s, 'x1', s.z1 - (s.z0 + 2.1), 0.28); for (const y of [1.75, 2.2]) { P.pbox(k, f, 0, y, 0, 1.2, y + 0.02, 0.28, M.woodDark, { occlude: false }); for (let a = 0.16; a < 1.15; a += 0.26) { const [x, z] = P.toWorld(f, a, 0.14), m = tint(M.fur, pick(['#8a5a34', '#c89a5a', '#d8a0a8', '#6a7aa0'], h2(a, y))); k.bbox(x, y + 0.11, z, 0.065, 0.085, 0.06, 0, m, 0.055); k.bbox(x, y + 0.235, z, 0.055, 0.05, 0.05, 0, m, 0.045); if (!k.low) for (const e of [-1, 1]) k.bbox(x, y + 0.285, z + e * 0.04, 0.012, 0.018, 0.018, 0, m, 0.012); } } }
  // the change booth under the office: a paneled box, a brass grille, CHANGE over the window; a workbench of gutted games beside it
  { const bx0 = s.x0 + 0.02, bx1 = bx0 + 2.3, bz = zo + 0.15, bz1 = zo + 2.1; k.box(bx0, 0, bz, bx1, 1.05, bz + 0.08, DARK, { collide: true }); k.box(bx0 - 0, 1.05, bz - 0.14, bx1, 1.09, bz + 0.3, M.woodDark, { occlude: false }); k.box(bx0, 1.95, bz, bx1, YO - 0.12, bz + 0.08, TRIM, { collide: true }); k.box(bx1 - 0.08, 0, bz, bx1, YO - 0.12, bz1, DARK, { collide: true });
    k.collider({ c: [(bx0 + bx1) / 2, 1.5, bz + 0.04], h: [(bx1 - bx0) / 2, 0.45, 0.03], yaw: 0 }); for (let x = bx0 + 0.08; x < bx1 - 0.04; x += k.low ? 0.24 : 0.09) if (Math.abs(x - (bx0 + 1.15)) > 0.17) k.tube([x, 1.09, bz + 0.04], [x, 1.95, bz + 0.04], 0.005, tint(M.chrome, '#b08a44'), 4); k.tube([bx0, 1.5, bz + 0.04], [bx1, 1.5, bz + 0.04], 0.006, tint(M.chrome, '#b08a44'), 4);
    k.artSlot('sign', bx0 + 1.1, 2.03, bz - 0.012, 1.3, 0.16, 0, -1, undefined, undefined, 'int.lucky.litsign'); k.art[k.art.length - 1].text = 'CHANGE'; P.stool(k, bx0 + 1.15, bz + 0.75, M.vinylBrown, 0.66); k.light(bx0 + 1.1, 1.9, bz + 0.6, [1, 0.78, 0.5], 1.1, 'bulb'); if (!k.low) for (let q = 0; q < 6; q++) k.cyl(bx0 + 0.5 + q * 0.05, 1.09, bz + 0.2, 0.0125, 0.03 + h2(q, 3) * 0.05, M.chrome, 8);
    k.slot('change_clerk', bx0 + 1.15, 0, bz + 0.72, Math.PI, { tag: 'counting' }); k.marker('shop', bx0 + 1.15, 0, bz - 0.7, 'change booth', { yaw: 0 }); k.shop = 'shop.lucky_quarter';
    P.table(k, { x: bx1 + 1.0, z: s.z1 - 0.5, yaw: 0 }, 1.5, 0.7, M.planksWorn, 0.86, M.woodDark); for (let q = 0; q < 4; q++) G.bb(k, { x: bx1 + 0.5 + q * 0.32, z: s.z1 - 0.5 + (h2(q, 4) - 0.5) * 0.2, yaw: q }, -0.1, 0.86, -0.07, 0.1, 0.92 + h2(q, 5) * 0.08, 0.07, q % 2 ? M.steel : tint(M.vinylBrown, '#6a3a20'), 0.01); D.workLight(k, bx1 + 1.0, s.z1 - 0.6, YO - 0.12, 0.5, 1.1); k.marker('stash', bx1 + 1.0, 0.86, s.z1 - 0.5, 'repair bench: gutted pinball machines'); }
  // the office floor over it, the stair up the right wall, the windowed front
  k.box(s.x0, YO - 0.12, zo, x1s, YO, s.z1, M.planksWorn, { collide: true }); k.box(x1s, YO - 0.12, zo + 0.9, s.x1, YO, s.z1, M.planksWorn, { collide: true });
  { const n = 12, run = 0.235, zs = zo + 0.9 - n * run; k.stair(s.x1, zs, 0, 1, sw, 0, YO, M.woodDark, { run, stringer: DARK, rail: 'none' }); const n2 = zo - 0.05; k.tube([x1s, 0.9, zs + 0.1], [x1s, 0.9 + (n2 - zs) / (n * run) * YO, n2], 0.02, OAK_(k), 6); for (let q = 0; q < 5; q++) { const t = q / 4, zz = zs + 0.1 + (n2 - zs - 0.1) * t, yy = (zz - zs) / (n * run) * YO; k.tube([x1s, yy, zz], [x1s, yy + 0.9, zz], 0.014, DARK, 4); } k.collider({ c: [x1s, 1.6, (zs + zo) / 2 + 0.3], h: [0.02, 1.6, (zo - zs) / 2 - 0.3], yaw: 0 }); }
  const wy0 = YO + 0.85, wy1 = Math.min(H - 0.25, YO + 1.85), ox1 = x1s; k.box(s.x0, YO - 0.12, zo, ox1, wy0, zo + 0.08, DARK, { collide: true }); k.box(s.x0, wy1, zo, ox1, H, zo + 0.08, DARK, { collide: true }); for (const x of [s.x0, s.x0 + (ox1 - s.x0) / 2 - 0.04, ox1 - 0.08]) k.box(x, wy0, zo, x + 0.08, wy1, zo + 0.08, DARK, { occlude: false }); k.box(s.x0, wy0, zo + 0.035, ox1, wy1, zo + 0.045, M.glass, { glass: true, occlude: false, collide: true });
  for (let q = 0; q < (k.low ? 3 : 8); q++) k.box(s.x0 + 0.1, wy1 - 0.05 - q * (k.low ? 0.12 : 0.045), zo + 0.1, s.x0 + (ox1 - s.x0) / 2 - 0.08, wy1 - 0.045 - q * (k.low ? 0.12 : 0.045), zo + 0.13, tint(M.enamelCream, '#b8ae94'), { occlude: false });   // a blind half down over one pane
  k.box(x1s - 0.03, YO, zo + 0.9, x1s + 0.03, YO + 0.95, zo + 0.96, DARK, { occlude: false }); k.box(ox1 - 0.08, YO, zo + 0.08, ox1, H, zo + 0.1, DARK, { occlude: false });
  k.at(YO, () => { const oh = H - YO, dx = s.x0 + 2.2, dz = zo + 1.3; P.desk(k, { x: dx, z: dz, yaw: 0 }, 1.5, 0.75, M.woodDark); P.chair(k, { x: dx, z: dz + 1.1, yaw: 0 }, M.woodDark, M.vinylBrown); P.chair(k, { x: dx - 0.3, z: dz - 0.42, yaw: Math.PI }, M.woodDark); DM.tableLamp(k, dx + 0.55, 0.76, dz + 0.55, tint(M.chrome, '#8a7040'), undefined, 1.5);
    if (!k.low) for (let q = 0; q < 9; q++) k.cyl(dx + 0.28 + (q % 3) * 0.045, 0.76, dz + 0.2 + Math.floor(q / 3) * 0.05, 0.0125, 0.05 + h2(q, 9) * 0.06, M.chrome, 8);   // quarters in stacks
    P.fileCabinet(k, { x: s.x0 + 0.35, z: s.z1 - 0.4, yaw: 0 }); P.sofa(k, { x: s.x0 + 2.3, z: s.z1 - 0.5, yaw: 0 }, 1.9, M.vinylBrown);
    { const fx = s.x0 + 4.0, fz = s.z1 - 0.42; G.bb(k, { x: fx, z: fz, yaw: 0 }, -0.33, 0, -0.32, 0.33, 0.95, 0.3, tint(M.paintDarkGreen, '#26302a'), 0.03, { collide: true }); G.bb(k, { x: fx, z: fz, yaw: 0 }, -0.27, 0.08, -0.345, 0.27, 0.87, -0.32, tint(M.paintDarkGreen, '#303c34'), 0.02); k.tube([fx - 0.05, 0.52, fz - 0.37], [fx - 0.05, 0.52, fz - 0.34], 0.045, M.chrome, 10); k.tube([fx + 0.12, 0.45, fz - 0.37], [fx + 0.12, 0.59, fz - 0.37], 0.012, M.chrome, 5); }
    P.pendant(k, dx, dz + 0.4, oh, 0.55, 2.6, M.enamelGreen); P.globeLight(k, s.x0 + 3.6, s.z1 - 1.1, oh, 1.3); D.wallFrames(k, wallFrame(s, 'x0', zo - s.z0 + 0.5, 0.02), 2.4, 1.45, 3); DM.wallCalendar(k, s.x0 + 3.3, 1.5, s.z1 - 0.012, 0, -1, '#a85a3a'); });
  k.marker('safe', s.x0 + 4.0, YO + 0.5, s.z1 - 0.8, "Bauer's safe"); k.marker('prop', s.x0 + 2.2, YO + 0.77, zo + 1.2, "Bauer's desk: the concession book");
  k.slot('ray_bauer', s.x0 + 2.2, YO, zo + 2.4, Math.PI, { pose: 'sit', seat: 0.46 }); k.slot('bauer_visitor', s.x0 + 1.9, YO, zo + 0.88, 0, { pose: 'sit', seat: 0.46 }); k.slot('bauer_doorway', s.doorX, 0, s.z0 + 0.75, Math.PI);   // M11 o5: at the arcade door
  card(k, s.x1 - 0.012, 2.1, s.z0 + 1.2, 0.72, 0.5, -1, 0, 'int.lucky.notice', 'NO ONE UNDER 18|AFTER 10 PM|NO SLUGS|WE KNOW THE TRICK'); card(k, x1s - 1.0, 1.75, zo - 0.012, 0.5, 0.3, 0, -1, 'int.lucky.notice', 'OFFICE|KNOCK FIRST');
  P.cigaretteMachine(k, wallFrame(s, 'x0', 1.2, 0.3)); P.trashCan(k, s.x1 - 0.4, s.z0 + 1.7); D.litter(k, s.x0 + 1.5, s.z0 + 1.0, s.x1 - 1.5, zo - 0.5, 0, 34);
}
const OAK_ = (k: Kit) => { void k; return tint(M.wood, '#6b4226'); };
