/**
 * Props for the Madison Square slice rooms (oversight mad_v1: "modelled props, not boxes"). Modelled at real detail from
 * the kit's primitives, with CC0 Poly Haven models (src/interiors/props/manifest.json) where one fits: the cash register,
 * lighter, wall clock, notepads, stationery, toys. Frames follow props.ts (local -z faces the customer / the room).
 */
import { M, tint, type Mat } from './materials';
import type { Kit } from './Kit';
import { type Frame, pbox, toWorld } from './props';

type V3 = [number, number, number];
const W = (f: Frame, x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
/** A quad in a prop frame: origin (x, y, z), edges a and b in frame axes, normal n in frame axes. */
function fquad(k: Kit, f: Frame, o: V3, a: V3, b: V3, n: V3, m: Mat, glass = false) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), rot = (v: V3): V3 => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  k.quad(W(f, o[0], o[1], o[2]), rot(a), rot(b), rot(n), m, glass ? { glass: true } : undefined);
}
const BRASS = tint(M.chrome, '#a8884a');

/** A customers' writing stand (telegraph office, bank): oak, four turned legs, a slanted top with a lip, a back gallery
 *  of three form cubbies holding pads of blanks, a ballpoint on a brass chain; len along local x, 0.62 deep. */
export function writingStand(k: Kit, f: Frame, len: number, oak: Mat) {
  const d = 0.62, h0 = 1.0, h1 = 1.1;   // front and back edge of the slant
  for (const [lx, lz] of [[0.06, 0.06], [len - 0.06, 0.06], [0.06, d - 0.06], [len - 0.06, d - 0.06]]) {
    const [wx, wz] = toWorld(f, lx, lz);
    k.cyl(wx, 0, wz, 0.028, 0.08, oak, 8); k.cyl(wx, 0.08, wz, 0.02, 0.5, oak, 8, { r1: 0.026 }); k.cyl(wx, 0.58, wz, 0.032, 0.06, oak, 8); k.cyl(wx, 0.64, wz, 0.026, h0 - 0.74, oak, 8, { r1: 0.02 });
  }
  pbox(k, f, 0.03, h0 - 0.16, 0.03, len - 0.03, h0 - 0.04, d - 0.03, oak, { collide: true });   // apron
  pbox(k, f, 0.06, 0.16, 0.06, len - 0.06, 0.19, d - 0.06, oak, { occlude: false });               // the shelf stretcher
  pbox(k, f, 0.03, h0 - 0.04, d - 0.24, len - 0.03, h1 - 0.004, d - 0.03, oak, { occlude: false });   // the block under the slant's back edge (carries the gallery)
  const tl = Math.hypot(d, h1 - h0);
  fquad(k, f, [0, h0, 0], [len, 0, 0], [0, h1 - h0, d], [0, d / tl, -(h1 - h0) / tl], tint(oak, '#6a4626'));   // the slant (writing surface)
  fquad(k, f, [0, h0 - 0.04, 0], [len, 0, 0], [0, 0.04, 0], [0, 0, -1], oak);
  pbox(k, f, 0, h0 - 0.04, -0.02, len, h0 + 0.025, 0.035, oak, { occlude: false });                 // the pen lip, on the apron
  { const c = [toWorld(f, 0, 0), toWorld(f, len, 0), toWorld(f, 0, d), toWorld(f, len, d)]; k.glassContacts.push([Math.min(...c.map((q) => q[0])), 0, Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), h0 + 0.05, Math.max(...c.map((q) => q[1]))]); }   // the slant carries pens and blanks (validator)
  // the back gallery: three cubbies of blanks
  pbox(k, f, 0, h1, d - 0.2, len, h1 + 0.02, d, oak, { occlude: false });
  pbox(k, f, 0, h1 + 0.02, d - 0.02, len, h1 + 0.3, d, oak, { occlude: false });
  for (let q = 0; q <= 3; q++) pbox(k, f, q * (len / 3) - (q === 3 ? 0.02 : 0), h1 + 0.02, d - 0.2, q * (len / 3) + (q === 0 ? 0.02 : q === 3 ? 0 : 0.01), h1 + 0.3, d, oak, { occlude: false });
  pbox(k, f, 0, h1 + 0.28, d - 0.2, len, h1 + 0.3, d, oak, { occlude: false });
  if (!k.low) for (let q = 0; q < 3; q++) { const [wx, wz] = toWorld(f, (q + 0.5) * (len / 3), d - 0.1); k.model('notepads', wx, h1 + 0.02, wz, f.yaw, 0.18); k.model('notepads', wx, h1 + 0.03, wz, f.yaw + 0.04, 0.18); }
  // loose blanks on the slant and a pen on its chain
  if (!k.low) for (let q = 0; q < Math.max(1, Math.round(len / 0.6)); q++) { const lx = 0.2 + q * 0.55, tz = 0.15 + (q % 2) * 0.08, ty = h0 + (h1 - h0) * (tz / d) + 0.003; fquad(k, f, [lx, ty, tz], [0.21, 0, 0], [0, (h1 - h0) * (0.28 / d), 0.28], [0, 1, -0.16], tint(M.paper, '#efe6c8')); k.tube(W(f, lx + 0.32, ty + 0.01, tz + 0.05), W(f, lx + 0.45, ty + 0.012, tz + 0.12), 0.005, M.black, 4); }
}

/** A Teletype-style page printer on its steel stand (the Model 28 shape): a rounded cabinet, a sloped keyboard, the platen
 *  with paper rising from it and curling over the back, a tape reel on the side. Faces local -z. */
export function teleprinter(k: Kit, f: Frame, body: Mat = tint(M.steel, '#7a8072'), paper = true) {
  const dark = tint(M.steel, '#3a3e36');
  for (const [lx, lz] of [[-0.3, -0.22], [0.3, -0.22], [-0.3, 0.22], [0.3, 0.22]]) { const [wx, wz] = toWorld(f, lx, lz); k.cyl(wx, 0, wz, 0.02, 0.66, dark, 6); }
  pbox(k, f, -0.33, 0.6, -0.25, 0.33, 0.68, 0.25, dark, { collide: true });
  pbox(k, f, -0.31, 0.68, -0.08, 0.31, 1.02, 0.24, body, { collide: true });                      // the cabinet
  pbox(k, f, -0.3, 1.02, -0.02, 0.3, 1.1, 0.2, body, { occlude: false });                         // the hood
  const kl = Math.hypot(0.18, 0.1);
  fquad(k, f, [-0.29, 0.74, -0.26], [0.58, 0, 0], [0, 0.1, 0.18], [0, 0.18 / kl, -0.1 / kl], body);   // the keyboard slope
  pbox(k, f, -0.29, 0.68, -0.26, 0.29, 0.74, -0.08, body, { occlude: false });
  { const c = [toWorld(f, -0.3, -0.27), toWorld(f, 0.3, -0.27), toWorld(f, -0.3, 0.25), toWorld(f, 0.3, 0.25)]; k.glassContacts.push([Math.min(...c.map((q) => q[0])), 0, Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), 0.84, Math.max(...c.map((q) => q[1]))]); }   // the keyboard slope carries the keys (validator)
  if (!k.low) for (let row = 0; row < 4; row++) for (let q = 0; q < 10 - (row % 2); q++) { const lx = -0.24 + q * 0.05 + (row % 2) * 0.025, lz = -0.235 + row * 0.04, ly = 0.75 + row * 0.022; pbox(k, f, lx - 0.015, ly, lz - 0.013, lx + 0.015, ly + 0.012, lz + 0.013, row === 3 && q === 4 ? tint(M.paper, '#d8d0b0') : tint(M.black, '#1a1a18'), { occlude: false }); }
  const [px0, pz0] = toWorld(f, -0.22, 0.05), [px1, pz1] = toWorld(f, 0.22, 0.05);
  k.tube([px0, 1.12, pz0], [px1, 1.12, pz1], 0.04, M.black, 10);                                  // the platen
  if (paper) {
    fquad(k, f, [-0.2, 1.14, 0.05], [0.4, 0, 0], [0, 0.32, 0.06], [0, 0.18, -0.98], tint(M.paper, '#ece4c6'));   // the sheet rising
    fquad(k, f, [-0.2, 1.46, 0.11], [0.4, 0, 0], [0, -0.06, 0.18], [0, 0.95, 0.3], tint(M.paper, '#e4dcbc'));   // curling over the back
  }
  const [rx, rz] = toWorld(f, 0.36, 0.1); k.cyl(rx, 0.95, rz, 0.07, 0.03, tint(M.paper, '#d8d0b4'), 12);   // tape reel
  pbox(k, f, 0.31, 0.96, 0.06, 0.36, 0.98, 0.14, dark, { occlude: false });
}

/** A standing ashtray: a weighted chrome base, a column, a bowl with a few butts. */
export function standAshtray(k: Kit, x: number, z: number) {
  const ch = M.chrome;
  k.cyl(x, 0, z, 0.15, 0.03, tint(M.black, '#1a1a18'), 12); k.cyl(x, 0.03, z, 0.025, 0.58, ch, 8); k.cyl(x, 0.61, z, 0.13, 0.04, ch, 14, { r1: 0.15 });
  if (!k.low) for (let q = 0; q < 4; q++) { const a = q * 1.7; k.tube([x + Math.cos(a) * 0.05, 0.655, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.09, 0.66, z + Math.sin(a) * 0.09], 0.005, tint(M.paper, '#e8dcc0'), 4); }
}
/** A glass ashtray on a counter or desk. */
export function ashtray(k: Kit, x: number, y: number, z: number) { k.cyl(x, y, z, 0.06, 0.02, M.glass, 10, { r1: 0.07 }); if (!k.low) k.tube([x - 0.02, y + 0.022, z], [x + 0.03, y + 0.024, z + 0.01], 0.005, tint(M.paper, '#e0d4b8'), 4); }

/** A cigar box: cedar-coloured wood, a paper label on the lid (a coloured field in a gold border), open with its lid swung
 *  back and a row of cigars showing, or shut. Origin at the box's front-left corner, its bottom at y0; 0.22 x 0.14 x 0.05. */
export function cigarBox(k: Kit, f: Frame, open: boolean, label: string, field: string, y0 = 0) {
  const L = 0.22, D = 0.14, H = 0.05 + y0, B = y0, wood = tint(M.wood, '#8a5a32');
  pbox(k, f, 0, B, 0, L, H, D, wood, { occlude: false });
  if (!open) {
    pbox(k, f, -0.002, H, -0.002, L + 0.002, H + 0.008, D + 0.002, wood, { occlude: false });
    pbox(k, f, 0.02, H + 0.008, 0.02, L - 0.02, H + 0.0095, D - 0.02, tint(M.paper, label), { occlude: false });
    if (!k.low) pbox(k, f, 0.05, H + 0.0095, 0.045, L - 0.05, H + 0.0105, D - 0.045, tint(M.paper, field), { occlude: false });
    return;
  }
  // open: the cigars in a row, a paper liner, the lid swung up past vertical with its inside label
  pbox(k, f, 0.006, H - 0.004, 0.006, L - 0.006, H - 0.002, D - 0.006, tint(M.paper, '#f0e8d0'), { occlude: false });
  if (!k.low) for (let q = 0; q < 9; q++) { const lx = 0.018 + q * 0.0235; k.tube(W(f, lx, H - 0.006, 0.012), W(f, lx, H - 0.006, D - 0.012), 0.0105, tint(M.wood, q % 3 === 1 ? '#5a3418' : '#6e4220'), 6); }
  fquad(k, f, [0, H, D], [L, 0, 0], [0, 0.135, 0.03], [0, -0.22, -0.97], tint(M.paper, label));   // lid, inside face toward the customer
  fquad(k, f, [0, H, D + 0.004], [L, 0, 0], [0, 0.135, 0.03], [0, 0.22, 0.97], wood);
  if (!k.low) fquad(k, f, [0.035, H + 0.025, D - 0.006], [L - 0.07, 0, 0], [0, 0.08, 0.018], [0, -0.22, -0.97], tint(M.paper, field));
}
/** Label palettes for cigar boxes (lithographed labels: a field colour and a border/ground colour). */
export const CIGAR_LABELS: [string, string][] = [['#c8a040', '#8a1e18'], ['#e0c890', '#1e3a6a'], ['#d8b860', '#2a5a2a'], ['#efe0b0', '#7a1a40'], ['#c89848', '#3a2a18'], ['#e8d090', '#a03018']];

/** A brass mail chute receiving box on a lobby wall with the glass-fronted chute running up to the ceiling (200 Fifth). */
export function mailChute(k: Kit, x: number, z: number, nx: number, nz: number, H: number) {
  const tx = -nz, tz = nx, P = (s: number, y: number, d: number): V3 => [x + tx * s + nx * d, y, z + tz * s + nz * d];
  const box = (s0: number, y0: number, d0: number, s1: number, y1: number, d1: number, m: Mat, glass = false) => { const a = P(s0, y0, d0), b = P(s1, y1, d1); k.box(Math.min(a[0], b[0]), y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1, Math.max(a[2], b[2]), m, glass ? { glass: true, occlude: false } : { occlude: false }); };
  box(-0.26, 0.9, 0, 0.26, 1.55, 0.16, BRASS);                         // the receiving box
  box(-0.3, 1.55, 0, 0.3, 1.62, 0.19, BRASS); box(-0.28, 0.86, 0, 0.28, 0.9, 0.18, BRASS);
  box(-0.16, 1.32, 0.16, 0.16, 1.36, 0.165, tint(M.black, '#121210'));   // the letter slot
  if (!k.low) box(-0.18, 1.0, 0.16, 0.18, 1.24, 0.163, tint(BRASS, '#c8a860'));   // the eagle plate (a polished panel)
  box(-0.09, 1.62, 0, -0.07, H, 0.1, BRASS); box(0.07, 1.62, 0, 0.09, H, 0.1, BRASS);   // the chute's brass stiles
  box(-0.07, 1.62, 0.085, 0.07, H, 0.09, M.glass, true);
  if (!k.low) for (let y = 2.4; y < H - 0.3; y += 1.6) box(-0.1, y, 0, 0.1, y + 0.05, 0.11, BRASS);
}
/** A half-round elevator floor dial over a car door: a brass fan with a dark face, ticks and a needle (floor n of N). */
export function elevatorDial(k: Kit, x: number, y: number, z: number, nx: number, nz: number, n: number, N: number) {
  const tx = -nz, tz = nx, R = 0.24, seg = k.low ? 6 : 14, d0 = 0.012;
  const ring = (r: number, d: number) => Array.from({ length: seg + 1 }, (_, i) => { const a = Math.PI * (i / seg); return [x + tx * Math.cos(a) * r + nx * d, y + Math.sin(a) * r, z + tz * Math.cos(a) * r + nz * d] as V3; });
  k.loft([ring(R + 0.04, 0.0), ring(R + 0.04, d0 + 0.01), ring(R, d0 + 0.01)], BRASS);
  k.loft([ring(R, d0), ring(0.004, d0)], tint(M.black, '#1a1814'));
  if (!k.low) for (let q = 0; q <= N; q += Math.max(1, Math.round(N / 8))) { const a = Math.PI * (1 - q / N), c = Math.cos(a), s = Math.sin(a); k.tube([x + tx * c * R * 0.78 + nx * (d0 + 0.004), y + s * R * 0.78, z + tz * c * R * 0.78 + nz * (d0 + 0.004)], [x + tx * c * R * 0.92 + nx * (d0 + 0.004), y + s * R * 0.92, z + tz * c * R * 0.92 + nz * (d0 + 0.004)], 0.004, tint(M.paper, '#e8dcb8'), 4); }
  const a = Math.PI * (1 - n / N);
  k.tube([x + nx * (d0 + 0.008), y, z + nz * (d0 + 0.008)], [x + tx * Math.cos(a) * R * 0.85 + nx * (d0 + 0.008), y + Math.sin(a) * R * 0.85, z + tz * Math.cos(a) * R * 0.85 + nz * (d0 + 0.008)], 0.006, BRASS, 4);
}

/** A tin wind-up robot (1950s-60s Japanese tin, the showroom's sample): body, head, visor, antenna, arms, on a base. */
export function tinRobot(k: Kit, x: number, y: number, z: number, yaw: number, col: string, s = 1) {
  const f: Frame = { x, z, yaw }, m = tint(M.chrome, col), dk = tint(M.black, '#1a1a1a');
  pbox(k, f, -0.04 * s, y, -0.03 * s, 0.04 * s, y + 0.03 * s, 0.03 * s, dk, { occlude: false });                 // feet
  pbox(k, f, -0.045 * s, y + 0.03 * s, -0.035 * s, 0.045 * s, y + 0.12 * s, 0.035 * s, m, { occlude: false });   // body
  pbox(k, f, -0.035 * s, y + 0.12 * s, -0.03 * s, 0.035 * s, y + 0.175 * s, 0.03 * s, m, { occlude: false });    // head
  pbox(k, f, -0.028 * s, y + 0.14 * s, -0.032 * s, 0.028 * s, y + 0.16 * s, -0.03 * s, tint(M.chrome, '#e0d060', { e: 0.4 }), { occlude: false });   // visor
  pbox(k, f, -0.03 * s, y + 0.05 * s, -0.037 * s, 0.03 * s, y + 0.1 * s, -0.035 * s, tint(M.chrome, '#c8c8c8'), { occlude: false });   // chest plate
  for (const sx of [-1, 1]) pbox(k, f, sx * 0.045 * s, y + 0.06 * s, -0.012 * s, sx * 0.062 * s, y + 0.115 * s, 0.012 * s, m, { occlude: false });
  if (!k.low) k.tube(W(f, 0, y + 0.175 * s, 0), W(f, 0, y + 0.21 * s, 0), 0.003 * s, BRASS, 4);
}
/** A tin friction car (a 1960s sedan in lithographed tin) with its box behind it. */
export function tinCar(k: Kit, x: number, y: number, z: number, yaw: number, col: string) {
  const f: Frame = { x, z, yaw }, m = tint(M.chrome, col);
  pbox(k, f, -0.11, y + 0.015, -0.04, 0.11, y + 0.05, 0.04, m, { occlude: false });
  pbox(k, f, -0.055, y + 0.05, -0.035, 0.05, y + 0.08, 0.035, m, { occlude: false });
  pbox(k, f, -0.05, y + 0.052, -0.036, 0.045, y + 0.076, -0.034, tint(M.glass, '#a0b8c0'), { occlude: false });
  for (const [lx, lz] of [[-0.07, -0.042], [0.07, -0.042], [-0.07, 0.042], [0.07, 0.042]]) k.tube(W(f, lx, y + 0.017, lz - Math.sign(lz) * 0.004), W(f, lx, y + 0.017, lz + Math.sign(lz) * 0.006), 0.016, M.black, 8);
}
/** A boxed toy: a printed carton (a coloured lid, a pale picture panel, a band of lettering). */
export function toyBox(k: Kit, f: Frame, w: number, h: number, d: number, col: string) {
  pbox(k, f, 0, 0, 0, w, h, d, tint(M.paper, col), { occlude: false });
  pbox(k, f, w * 0.1, h * 0.2, -0.002, w * 0.9, h * 0.75, 0, tint(M.paper, '#f0e6cc'), { occlude: false });
  if (!k.low) pbox(k, f, w * 0.12, h * 0.8, -0.002, w * 0.88, h * 0.9, 0, tint(M.paper, '#f8e080'), { occlude: false });
}

/** A wooden spinning top, a yo-yo, a toy soldier, an alphabet block: small turned and printed toys for showcases. */
export function spinTop(k: Kit, x: number, y: number, z: number, col: string) { k.cyl(x, y, z, 0.002, 0.03, tint(M.wood, '#6a4428'), 8, { r1: 0.035 }); k.cyl(x, y + 0.03, z, 0.035, 0.012, tint(M.paintRed, col), 10, { r1: 0.02 }); k.cyl(x, y + 0.042, z, 0.006, 0.03, tint(M.wood, '#6a4428'), 6); }
export function yoyo(k: Kit, x: number, y: number, z: number, col: string) { k.tube([x - 0.012, y + 0.028, z], [x + 0.012, y + 0.028, z], 0.028, tint(M.paintRed, col), 10); }
export function toySoldier(k: Kit, x: number, y: number, z: number, col: string) { k.cyl(x, y, z, 0.01, 0.004, tint(M.paintDarkGreen, '#2a3a2a'), 6); k.cyl(x, y + 0.004, z, 0.007, 0.035, tint(M.paintRed, col), 6); k.cyl(x, y + 0.039, z, 0.006, 0.01, tint(M.paper, '#e0c0a0'), 6); k.cyl(x, y + 0.049, z, 0.007, 0.012, tint(M.black, '#121212'), 6); }
export function alphaBlock(k: Kit, x: number, y: number, z: number, col: string) { k.box(x - 0.02, y, z - 0.02, x + 0.02, y + 0.04, z + 0.02, tint(M.paper, '#efe2c0'), { occlude: false }); k.box(x - 0.014, y + 0.008, z - 0.0205, x + 0.014, y + 0.032, z - 0.02, tint(M.paintRed, col), { occlude: false }); }
const TOY_COLS = ['#c03020', '#2a5ab0', '#d8a020', '#2a8a4a', '#d06a20', '#7a3aa0', '#a0a8b0', '#e0e0d0'];
/** A full showcase assortment (oversight mad_v2: 15-25 period toys on risers, with price cards): three felt risers across
 *  [x0, x0 + len] x [z0, z0 + depth] from floor y; robots and friction cars, boxed sets, tops, yo-yos, soldiers in a
 *  line, alphabet blocks, the CC0 duck, elephant, ukulele and balls; a red-ruled price card in front of every other one. */
export function toyAssortment(k: Kit, x0: number, y: number, z0: number, len: number, depth: number, seed: number) {
  const felt = tint(M.fabricBrown, '#5a1e1a'), rows = 3, rd = depth / rows;
  for (let r = 1; r < rows; r++) k.box(x0, y, z0 + r * rd, x0 + len, y + r * 0.1, z0 + depth, felt, { occlude: false });
  k.box(x0, y, z0, x0 + len, y + 0.004, z0 + rd, felt, { occlude: false });
  if (k.low) return 0;
  const col = (i: number) => TOY_COLS[(i + seed) % TOY_COLS.length];
  const kinds = ['robot', 'car', 'box', 'tops', 'yoyo', 'soldiers', 'blocks', 'model'];
  const models = seed % 2 ? ['toy_duck', 'ukulele', 'baseball'] : ['toy_elephant', 'football', 'baseball'];
  let n = 0, mi = 0;
  for (let r = 0; r < rows; r++) {
    const yy = y + r * 0.1 + (r === 0 ? 0.004 : 0), zc = z0 + (r + 0.5) * rd, per = Math.max(3, Math.floor(len / 0.3));
    for (let q = 0; q < per; q++) {
      const x = x0 + (q + 0.5) * (len / per), kd = kinds[(q * 3 + r * 5 + seed) % kinds.length], c = col(q + r * 3);
      if (kd === 'robot') tinRobot(k, x, yy, zc, (q - per / 2) * 0.12, c, 1.3);
      else if (kd === 'car') tinCar(k, x, yy, zc - 0.02, 0.4 - q * 0.2, c);
      else if (kd === 'box') toyBox(k, { x: x - 0.11, z: zc - 0.04, yaw: 0 }, 0.22, 0.16 + (q % 2) * 0.06, 0.1, c);
      else if (kd === 'tops') { spinTop(k, x - 0.05, yy, zc, c); spinTop(k, x + 0.05, yy, zc + 0.03, col(q + 4)); }
      else if (kd === 'yoyo') { yoyo(k, x - 0.04, yy, zc, c); yoyo(k, x + 0.04, yy, zc, col(q + 2)); }
      else if (kd === 'soldiers') for (let s2 = 0; s2 < 5; s2++) toySoldier(k, x - 0.08 + s2 * 0.04, yy, zc, c);
      else if (kd === 'blocks') { alphaBlock(k, x - 0.03, yy, zc, c); alphaBlock(k, x + 0.025, yy, zc, col(q + 1)); alphaBlock(k, x, yy + 0.04, zc, col(q + 5)); }
      else { const key = models[mi++ % models.length], s = key === 'toy_duck' ? 0.4 : key === 'football' ? 0.6 : key === 'toy_elephant' ? 1.4 : 1; k.model(key, x, yy + (key === 'baseball' ? 0.038 : key === 'football' ? 0.08 : 0), zc, 0.3, s); }
      n++;
      if ((q + r) % 2 === 0) { k.artSlot('sign', x, yy + 0.025, zc - rd * 0.42, 0.075, 0.045, 0, -1, undefined, undefined, 'int.mad.price'); const a = k.art[k.art.length - 1]; if (a) a.text = `$${[1.29, 1.98, 2.49, 2.98, 3.98, 4.95, 0.79, 5.98][(q + r * 2 + seed) % 8].toFixed(2)}`; }
    }
  }
  return n;
}
