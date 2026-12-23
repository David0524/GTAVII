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

/** A rounded box in a prop frame as a loft (bevelled top and bottom edges, superellipse corners): toys' bodies and heads. */
function roundBox(k: Kit, f: Frame, cx: number, y0: number, y1: number, cz: number, hx: number, hz: number, r: number, m: Mat, seg = 4) {
  const ring = (y: number, inset: number) => { const pts: V3[] = [], ax = hx - inset, az = hz - inset, rr = Math.max(0.0005, Math.min(r, ax, az) - 0); 
    for (const [qx, qz, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]] as number[][]) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); pts.push(W(f, cx + qx * (ax - rr) + Math.cos(a) * rr, y, cz + qz * (az - rr) + Math.sin(a) * rr)); }
    return pts; };
  const b = Math.min(r, (y1 - y0) * 0.3);
  k.loft([ring(y0, b * 0.6), ring(y0 + b, 0), ring(y1 - b, 0), ring(y1, b * 0.6)], m, { capStart: true, capEnd: true, flip: true });
}
/** A tin wind-up robot (1950s-60s Japanese lithographed tin, the showroom's sample): bevelled body and head, a domed crown,
 *  jointed arms with claws, chest dials, ear bolts, a lit visor, an antenna with a ball; glossy enamel. */
export function tinRobot(k: Kit, x: number, y: number, z: number, yaw: number, col: string, s = 1) {
  const f: Frame = { x, z, yaw }, m = tint(M.chrome, col), dk = tint(M.black, '#1a1a1a'), sv = tint(M.chrome, '#c8ccd0'), seg = k.low ? 1 : 3;
  for (const sx of [-1, 1]) { pbox(k, f, sx * 0.022 * s - 0.016 * s, y, -0.028 * s, sx * 0.022 * s + 0.016 * s, y + 0.014 * s, 0.022 * s, dk, { occlude: false }); k.tube(W(f, sx * 0.022 * s, y + 0.014 * s, 0), W(f, sx * 0.022 * s, y + 0.036 * s, 0), 0.011 * s, sv, 8); }   // feet, legs
  roundBox(k, f, 0, y + 0.034 * s, y + 0.118 * s, 0, 0.046 * s, 0.034 * s, 0.012 * s, m, seg);    // body
  roundBox(k, f, 0, y + 0.118 * s, y + 0.124 * s, 0, 0.02 * s, 0.018 * s, 0.006 * s, sv, seg);     // neck
  roundBox(k, f, 0, y + 0.124 * s, y + 0.176 * s, 0, 0.036 * s, 0.031 * s, 0.01 * s, m, seg);      // head
  if (!k.low) { const dome: V3[][] = []; for (let i = 0; i <= 3; i++) { const ph = (i / 3) * Math.PI / 2, rr = Math.cos(ph) * 0.022 * s; dome.push(Array.from({ length: 10 }, (_, j) => { const a = (j / 10) * Math.PI * 2; return W(f, Math.cos(a) * rr, y + 0.176 * s + Math.sin(ph) * 0.014 * s, Math.sin(a) * rr); })); } k.loft(dome, tint(M.glass, '#b8d8e0'), { capEnd: true }); }
  pbox(k, f, -0.026 * s, y + 0.138 * s, -0.0322 * s, 0.026 * s, y + 0.158 * s, -0.03 * s, tint(M.chrome, '#f0d860', { e: 0.6 }), { occlude: false });   // visor
  pbox(k, f, -0.03 * s, y + 0.05 * s, -0.0355 * s, 0.03 * s, y + 0.104 * s, -0.0335 * s, sv, { occlude: false });    // chest plate
  if (!k.low) for (const [dx, dc] of [[-0.016, '#d02a20'], [0, '#2a6ad0'], [0.016, '#30a040']] as [number, string][]) k.tube(W(f, dx * s, y + 0.088 * s, -0.035 * s), W(f, dx * s, y + 0.088 * s, -0.04 * s), 0.0055 * s, tint(M.chrome, dc, { e: 0.3 }), 8);   // dials
  for (const sx of [-1, 1]) {
    k.tube(W(f, sx * 0.046 * s, y + 0.106 * s, 0), W(f, sx * 0.06 * s, y + 0.075 * s, -0.012 * s), 0.008 * s, sv, 6);   // upper arm
    k.tube(W(f, sx * 0.06 * s, y + 0.075 * s, -0.012 * s), W(f, sx * 0.062 * s, y + 0.055 * s, -0.03 * s), 0.0075 * s, m, 6);   // forearm
    pbox(k, f, sx * 0.062 * s - 0.006 * s, y + 0.045 * s, -0.04 * s, sx * 0.062 * s + 0.006 * s, y + 0.056 * s, -0.026 * s, dk, { occlude: false });   // claw
    if (!k.low) k.tube(W(f, sx * 0.036 * s, y + 0.15 * s, 0), W(f, sx * 0.044 * s, y + 0.15 * s, 0), 0.007 * s, sv, 8);   // ear bolts
  }
  if (!k.low) { k.tube(W(f, 0.012 * s, y + 0.176 * s, 0.01 * s), W(f, 0.016 * s, y + 0.212 * s, 0.012 * s), 0.0018 * s, sv, 4); k.tube(W(f, 0.0155 * s, y + 0.211 * s, 0.012 * s), W(f, 0.0165 * s, y + 0.214 * s, 0.012 * s), 0.004 * s, tint(M.chrome, '#e03020', { e: 0.4 }), 6); }
}
/** A tin friction sedan (1960s, lithographed and glossy): a lofted body (bumper, hood, glasshouse, roof, trunk), a dark
 *  glass band, chrome bumpers and trim, whitewall wheels with hubcaps. */
export function tinCar(k: Kit, x: number, y: number, z: number, yaw: number, col: string) {
  const f: Frame = { x, z, yaw }, m = { ...tint(M.chrome, col), wear: 0.45 } as Mat, ch = tint(M.chrome, '#d8d8d0');   // worn tin: the paint rubbed at the high points
  // stations along the car: [x, body top, half width]
  const ST: [number, number, number][] = [[-0.115, 0.032, 0.03], [-0.108, 0.044, 0.038], [-0.07, 0.048, 0.042], [-0.035, 0.05, 0.043], [0.04, 0.05, 0.043], [0.085, 0.047, 0.042], [0.11, 0.04, 0.038], [0.116, 0.03, 0.03]];
  const ring = (lx: number, top: number, hw: number, bot: number): V3[] => { const pts: V3[] = []; const n = k.low ? 6 : 10; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, yy = (top + bot) / 2 + Math.sin(a) * (top - bot) / 2, cs = Math.cos(a); pts.push(W(f, lx, y + yy, Math.sign(cs) * Math.pow(Math.abs(cs), 0.4) * hw)); } return pts; };
  k.loft(ST.map(([lx, t, hw]) => ring(lx, t, hw, 0.014)), m, { capStart: true, capEnd: true });
  // the glasshouse: dark glass on a narrower loft, the roof in body colour
  const GH: [number, number, number][] = [[-0.042, 0.05, 0.039], [-0.025, 0.074, 0.034], [0.03, 0.076, 0.034], [0.05, 0.05, 0.038]];
  k.loft(GH.map(([lx, t, hw]) => ring(lx, t, hw, 0.046)), tint(M.glass, '#3a4a50'), { capStart: true, capEnd: true });
  roundBox(k, f, 0.003, y + 0.074, y + 0.08, 0, 0.03, 0.035, 0.008, m, k.low ? 1 : 3);   // the roof
  for (const ex of [-0.118, 0.118]) k.tube(W(f, ex, y + 0.024, -0.034), W(f, ex, y + 0.024, 0.034), 0.006, ch, 6);   // bumpers
  if (!k.low) for (const sz of [-1, 1]) k.tube(W(f, -0.1, y + 0.034, sz * 0.0425), W(f, 0.1, y + 0.034, sz * 0.0425), 0.0018, ch, 4);   // side trim
  if (!k.low) {
    // tin lithograph: a cream coachline under the windows and a darker sill band, headlamps and tail lamps, a grille
    for (const sz of [-1, 1]) { k.tube(W(f, -0.095, y + 0.043, sz * 0.0435), W(f, 0.095, y + 0.043, sz * 0.0435), 0.0014, tint(M.paper, '#f0e4c0'), 4); k.tube(W(f, -0.105, y + 0.021, sz * 0.041), W(f, 0.105, y + 0.021, sz * 0.041), 0.0035, tint(M.chrome, '#2a2622'), 4); }
    for (const sz of [-0.022, 0.022]) { k.tube(W(f, 0.114, y + 0.032, sz), W(f, 0.119, y + 0.032, sz), 0.0055, tint(M.bulb, '#fff4d0', { e: 0.15 }), 8); k.tube(W(f, -0.119, y + 0.03, sz), W(f, -0.114, y + 0.03, sz), 0.004, tint(M.paintRed, '#c01a14'), 6); }
    for (let q = -2; q <= 2; q++) k.tube(W(f, 0.1185, y + 0.022, q * 0.006), W(f, 0.1185, y + 0.03, q * 0.006), 0.0012, ch, 4);   // grille bars
  }
  for (const [lx, lz] of [[-0.072, -0.04], [0.07, -0.04], [-0.072, 0.04], [0.07, 0.04]]) {
    const out = Math.sign(lz) * 0.008;
    k.tube(W(f, lx, y + 0.017, lz - out), W(f, lx, y + 0.017, lz + out), 0.017, M.black, k.low ? 6 : 12);
    if (!k.low) { k.tube(W(f, lx, y + 0.017, lz + out), W(f, lx, y + 0.017, lz + out * 1.15), 0.012, tint(M.paper, '#f0ece0'), 12); k.tube(W(f, lx, y + 0.017, lz + out * 1.15), W(f, lx, y + 0.017, lz + out * 1.3), 0.007, ch, 10); }
  }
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
/** An alphabet block (oversight: "low-poly primitives"): a bevelled, worn maple cube with a raised painted letter panel
 *  and a painted border on each of its four sides, the corners rubbed pale. */
export function alphaBlock(k: Kit, x: number, y: number, z: number, col: string) {
  const f: Frame = { x, z, yaw: 0 }, wood = { ...tint(M.wood, '#d8c49a'), wear: 0.5 } as Mat, ink = tint(M.paintRed, col);
  if (k.low) { k.box(x - 0.02, y, z - 0.02, x + 0.02, y + 0.04, z + 0.02, wood, { occlude: false }); return; }
  roundBox(k, f, 0, y, y + 0.04, 0, 0.02, 0.02, 0.004, wood, 3);
  for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const cx = x + nx * 0.0202, cz = z + nz * 0.0202, hx = nz ? 0.013 : 0.0006, hz = nx ? 0.013 : 0.0006;
    k.box(cx - hx, y + 0.007, cz - hz, cx + hx, y + 0.033, cz + hz, ink, { occlude: false });                                       // the painted border
    k.box(cx - hx * 0.62 + nx * 0.0006, y + 0.012, cz - hz * 0.62 + nz * 0.0006, cx + hx * 0.62 + nx * 0.0006, y + 0.028, cz + hz * 0.62 + nz * 0.0006, tint(M.paper, '#efe2c0'), { occlude: false });   // the panel
    k.box(cx - hx * 0.25 + nx * 0.0012, y + 0.015, cz - hz * 0.25 + nz * 0.0012, cx + hx * 0.25 + nx * 0.0012, y + 0.025, cz + hz * 0.25 + nz * 0.0012, ink, { occlude: false });   // the raised letter
  }
}
const TOY_COLS = ['#c03020', '#2a5ab0', '#d8a020', '#2a8a4a', '#d06a20', '#7a3aa0', '#a0a8b0', '#e0e0d0'];
/** A full showcase assortment (oversight mad_v2: 15-25 period toys on risers, with price cards): three felt risers across
 *  [x0, x0 + len] x [z0, z0 + depth] from floor y; robots and friction cars, boxed sets, tops, yo-yos, soldiers in a
 *  line, alphabet blocks, the CC0 duck, elephant, ukulele and balls; a red-ruled price card in front of every other one. */
export function toyAssortment(k: Kit, x0: number, y: number, z0: number, len: number, depth: number, seed: number) {
  const felt = tint(M.fabricBrown, '#5a1e1a'), rows = 3, rd = depth / rows;
  for (let r = 1; r < rows; r++) k.box(x0, y, z0 + r * rd, x0 + len, y + r * 0.1, z0 + depth, felt, { occlude: false });
  k.box(x0, y, z0, x0 + len, y + 0.004, z0 + rd, felt, { occlude: false });
  const col = (i: number) => TOY_COLS[(i + seed) % TOY_COLS.length];
  if (k.low) {   // Low (oversight reshoot v2: "an empty case is a regression"): one box per toy, boxed sets and tin robots in silhouette
    let n = 0;
    // a painted impostor per riser row (artCards toyRowTexture, alpha-cut), facing front and back: two quads a row
    for (let r = 0; r < rows; r++) { const yy = y + r * 0.1 + (r === 0 ? 0.004 : 0), zc = z0 + (r + 0.5) * rd, hh = 0.24;
      for (const nz of [-1, 1]) { k.artSlot('sign', x0 + len / 2, yy + hh / 2, zc + nz * 0.002, len, hh, 0, nz, undefined, undefined, 'int.mad.toyrow'); const a = k.art[k.art.length - 1]; if (a) a.text = `${seed}:${r}`; n++; } }
    return n;
  }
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

/** A glass-doored humidor cabinet (oversight mad_v3: "an empty box"): a mahogany carcass on a plinth with a cornice, two
 *  glazed doors in frames with brass pulls, three shelves of cigar boxes (open and shut) and a hygrometer dial inside.
 *  Faces local -z; w wide, d deep, h tall, origin at its front-left foot. */
export function humidor(k: Kit, f: Frame, w: number, d: number, h: number, wood: Mat) {
  const dk = tint(wood, '#2a140c');
  pbox(k, f, -0.02, 0, -0.02, w + 0.02, 0.12, d + 0.01, dk, { collide: true });                       // plinth
  pbox(k, f, 0, 0.12, 0.02, 0.03, h - 0.1, d, wood, { occlude: false }); pbox(k, f, w - 0.03, 0.12, 0.02, w, h - 0.1, d, wood, { occlude: false });   // sides
  pbox(k, f, 0, 0.12, d - 0.03, w, h - 0.1, d, tint(wood, '#4a2414'), { occlude: false });            // back
  pbox(k, f, -0.03, h - 0.1, -0.03, w + 0.03, h - 0.04, d + 0.02, wood, { occlude: false }); pbox(k, f, -0.05, h - 0.04, -0.05, w + 0.05, h, d + 0.03, dk, { occlude: false });   // cornice
  pbox(k, f, 0.03, 0.12, 0.02, w - 0.03, 0.16, d - 0.03, wood, { occlude: false });                   // floor of the case
  const shelves = [0.55, 1.0, 1.45].filter((y) => y < h - 0.3);
  for (const y of shelves) pbox(k, f, 0.03, y - 0.015, 0.03, w - 0.03, y, d - 0.03, tint(wood, '#5a2c18'), { occlude: false });
  for (const y of [0.16, ...shelves]) { const n = Math.floor((w - 0.1) / 0.24); for (let q = 0; q < n; q++) { if (k.low && q % 2) continue; const [lab, fld] = CIGAR_LABELS[(q * 3 + Math.round(y * 10)) % CIGAR_LABELS.length]; cigarBox(k, { x: toWorld(f, 0.06 + q * 0.24, 0.06)[0], z: toWorld(f, 0.06 + q * 0.24, 0.06)[1], yaw: f.yaw }, (q + Math.round(y * 10)) % 3 === 0, lab, fld, y); } }
  // the doors: frames, glass, brass pulls; a hygrometer on the back wall
  for (const [a, b] of [[0, w / 2], [w / 2, w]]) {
    pbox(k, f, a, 0.16, -0.03, b, 0.21, 0.0, wood, { occlude: false }); pbox(k, f, a, h - 0.15, -0.03, b, h - 0.1, 0.0, wood, { occlude: false });
    pbox(k, f, a, 0.21, -0.03, a + 0.045, h - 0.15, 0.0, wood, { occlude: false }); pbox(k, f, b - 0.045, 0.21, -0.03, b, h - 0.15, 0.0, wood, { occlude: false });
    pbox(k, f, a + 0.045, 0.21, -0.018, b - 0.045, h - 0.15, -0.012, M.glass, { glass: true, occlude: false });
  }
  pbox(k, f, w / 2 - 0.06, h * 0.5, -0.05, w / 2 - 0.045, h * 0.5 + 0.12, -0.03, BRASS, { occlude: false }); pbox(k, f, w / 2 + 0.045, h * 0.5, -0.05, w / 2 + 0.06, h * 0.5 + 0.12, -0.03, BRASS, { occlude: false });
  if (!k.low) { const [hx, hz] = toWorld(f, w / 2, d - 0.032); k.tube([hx, h - 0.4, hz], [hx + Math.sin(f.yaw) * 0.01, h - 0.4, hz + Math.cos(f.yaw) * -0.01], 0.05, BRASS, 14); }
}
/** A showcase base (oversight mad_v3: "a flat box"): a recessed black kick plate, panelled sides with raised fields, a
 *  bronze edge band and lip round the top; x0..x1 by z0..z1, h tall. Axis-aligned. */
export function showcaseBase(k: Kit, x0: number, z0: number, x1: number, z1: number, h: number, wood: Mat, metal: Mat) {
  k.box(x0 + 0.05, 0, z0 + 0.05, x1 - 0.05, 0.1, z1 - 0.05, tint(M.black, '#141210'), { collide: 'cover' });   // kick plate, set back
  k.box(x0, 0.1, z0, x1, h - 0.04, z1, wood, { collide: 'cover' });
  k.box(x0 - 0.012, h - 0.04, z0 - 0.012, x1 + 0.012, h, z1 + 0.012, metal, { occlude: false });                // the edge band
  k.box(x0 - 0.006, 0.1, z0 - 0.006, x1 + 0.006, 0.13, z1 + 0.006, metal, { occlude: false });                  // a bronze shoe over the kick
  if (k.low) return;
  const fld = tint(wood, '#5a3a1e'), mould = tint(wood, '#7a5a34');
  const panels = (ax: number, bx: number, z: number, nz: number) => { const n = Math.max(1, Math.round((bx - ax) / 0.55)), pw = (bx - ax) / n;
    for (let q = 0; q < n; q++) { const a = ax + q * pw + 0.06, b = ax + (q + 1) * pw - 0.06; k.box(a, 0.2, z + nz * 0.004 - (nz < 0 ? 0.012 : 0), b, h - 0.14, z + nz * 0.004 + (nz > 0 ? 0.012 : 0), mould, { occlude: false }); k.box(a + 0.03, 0.23, z + nz * 0.012 - (nz < 0 ? 0.01 : 0), b - 0.03, h - 0.17, z + nz * 0.012 + (nz > 0 ? 0.01 : 0), fld, { occlude: false }); } };
  panels(x0, x1, z0, -1); panels(x0, x1, z1, 1);
  for (const [x, nx] of [[x0, -1], [x1, 1]] as [number, number][]) { k.box(x + (nx < 0 ? -0.012 : 0), 0.2, z0 + 0.06, x + (nx > 0 ? 0.012 : 0), h - 0.14, z1 - 0.06, mould, { occlude: false }); k.box(x + (nx < 0 ? -0.02 : 0.004), 0.23, z0 + 0.09, x + (nx > 0 ? 0.02 : -0.004), h - 0.17, z1 - 0.09, fld, { occlude: false }); }
}
/** Shelf stock for a tobacconist: a pipe-tobacco tin (round, a printed band), a pouch, a cigarette carton (no brands). */
export function tobaccoTin(k: Kit, x: number, y: number, z: number, col: string) { k.cyl(x, y, z, 0.045, 0.07, tint(M.chrome, '#b0a890'), 12); k.cyl(x, y + 0.02, z, 0.0455, 0.03, tint(M.paper, col), 12); k.cyl(x, y + 0.07, z, 0.047, 0.008, tint(M.chrome, '#c8c0a8'), 12); }
export function cigCarton(k: Kit, f: Frame, y: number, col: string) { pbox(k, f, 0, y, 0, 0.27, y + 0.055, 0.09, tint(M.paper, col), { occlude: false }); pbox(k, f, 0.02, y + 0.012, -0.002, 0.25, y + 0.042, 0, tint(M.paper, '#f4ecd8'), { occlude: false }); }

/** An elevator car entrance (oversight mad_v5: "flat black voids"): a stone architrave standing proud of the wall, two
 *  bronze leaves set back in it with three raised panels each and a polished meeting stile, a brass sill on the floor and
 *  a call-button plate. Frame as props.elevatorDoors: the wall face at z 0, the room toward -z, x across the opening.
 *  The floor dial goes over it separately (elevatorDial at y h + 0.36). */
export function carDoors(k: Kit, f: Frame, w: number, h: number, bronze: Mat, stone: Mat) {
  const hw = w / 2, lit = tint(bronze, '#d0aa6c'), dark = tint(bronze, '#8a6a40'), leaf = tint(bronze, '#a8854e');   // metal reads dark indoors: keep the patina mid-toned
  // the architrave: jambs and head 9 cm proud, a fillet at the reveal, a cornice block over the head
  pbox(k, f, -hw - 0.24, 0, -0.09, -hw, h + 0.24, 0, stone, { occlude: false }); pbox(k, f, hw, 0, -0.09, hw + 0.24, h + 0.24, 0, stone, { occlude: false });
  pbox(k, f, -hw, h, -0.09, hw, h + 0.24, 0, stone, { occlude: false });
  pbox(k, f, -hw - 0.3, h + 0.24, -0.12, hw + 0.3, h + 0.3, 0, stone, { occlude: false });
  pbox(k, f, -hw - 0.005, 0, -0.095, -hw + 0.015, h, -0.06, lit, { occlude: false }); pbox(k, f, hw - 0.015, 0, -0.095, hw + 0.005, h, -0.06, lit, { occlude: false });   // bronze reveal strips
  pbox(k, f, -hw, h - 0.02, -0.095, hw, h, -0.06, lit, { occlude: false });
  // the leaves, 5 cm back from the architrave face, each with three raised panels in a darker patina and a lit rim
  for (const s of [-1, 1]) {
    const a = s < 0 ? -hw + 0.015 : 0.004, b = s < 0 ? -0.004 : hw - 0.015;
    pbox(k, f, a, 0, -0.045, b, h - 0.02, -0.02, leaf, { occlude: false });
    if (!k.low) for (const [y0, y1] of [[0.12, 0.62], [0.74, 1.52], [1.64, h - 0.14]]) {
      pbox(k, f, a + 0.07, y0, -0.052, b - 0.07, y1, -0.045, lit, { occlude: false });
      pbox(k, f, a + 0.09, y0 + 0.02, -0.058, b - 0.09, y1 - 0.02, -0.052, dark, { occlude: false });
    }
    pbox(k, f, s < 0 ? -0.02 : 0.004, 0, -0.056, s < 0 ? -0.004 : 0.02, h - 0.02, -0.045, lit, { occlude: false });   // the meeting stiles
  }
  pbox(k, f, -hw - 0.02, 0, -0.16, hw + 0.02, 0.008, -0.02, tint(BRASS, '#9a7a40'), { occlude: false });   // the sill
  // the call plate: a brass escutcheon with up and down buttons (the up one lit)
  pbox(k, f, hw + 0.36, 1.0, -0.012, hw + 0.46, 1.32, 0, BRASS, { occlude: false });
  pbox(k, f, hw + 0.39, 1.2, -0.02, hw + 0.43, 1.24, -0.012, tint(M.bulb, '#ffc070', { e: 0.9 }), { occlude: false });
  pbox(k, f, hw + 0.39, 1.08, -0.02, hw + 0.43, 1.12, -0.012, tint(M.enamelWhite, '#e8e0cc'), { occlude: false });
  const [cx, cz] = toWorld(f, 0, -0.05); k.collider({ c: [cx, h / 2, cz], h: [hw + 0.24, h / 2, 0.06], yaw: f.yaw });
}
/** A stair or office door in a casing on the wall face (same frame): an oak leaf with two fielded lower panels, a reeded
 *  glass light above lettered by the caller's art slot, a brass knob and kick plate. Returns the glass centre (local). */
export function officeDoor(k: Kit, f: Frame, w: number, h: number, wood: Mat, glass: Mat) {
  const hw = w / 2, dk = tint(wood, '#3a2414');
  pbox(k, f, -hw - 0.1, 0, -0.04, -hw, h + 0.1, 0, wood, { occlude: false }); pbox(k, f, hw, 0, -0.04, hw + 0.1, h + 0.1, 0, wood, { occlude: false });
  pbox(k, f, -hw - 0.14, h, -0.05, hw + 0.14, h + 0.16, 0, wood, { occlude: false });
  pbox(k, f, -hw, 0, -0.03, hw, h, -0.005, wood, { occlude: false });
  const gy0 = h * 0.5, gy1 = h - 0.14;
  pbox(k, f, -hw + 0.1, gy0, -0.034, hw - 0.1, gy1, -0.03, glass, { occlude: false });
  if (!k.low) for (const [y0, y1] of [[0.16, gy0 * 0.45], [gy0 * 0.52, gy0 - 0.1]]) for (const s of [-1, 1]) {
    const a = s < 0 ? -hw + 0.1 : 0.04, b = s < 0 ? -0.04 : hw - 0.1;
    pbox(k, f, a, y0, -0.036, b, y1, -0.03, dk, { occlude: false }); pbox(k, f, a + 0.03, y0 + 0.03, -0.042, b - 0.03, y1 - 0.03, -0.036, wood, { occlude: false });
  }
  pbox(k, f, -hw + 0.02, 0.02, -0.034, hw - 0.02, 0.22, -0.03, tint(BRASS, '#9a7a40'), { occlude: false });   // kick plate
  pbox(k, f, hw - 0.12, 0.96, -0.036, hw - 0.08, 1.12, -0.03, BRASS, { occlude: false });                    // escutcheon
  const [kx, kz] = toWorld(f, hw - 0.1, -0.07); k.cyl(kx, 1.01, kz, 0.028, 0.05, BRASS, 10);
  return { y: (gy0 + gy1) / 2, w: w - 0.2, h: gy1 - gy0 };
}
/** A 1970s steel "tanker" desk (oversight mad_v6: the clerk desks read as flat grey boxes): two pedestals with rounded
 *  edges (box-file drawers on the left, a shallow and a deep one on the right), a pencil drawer between, a modesty panel,
 *  a heavy top with a black rubber edge band and an inset linoleum surface, recessed chrome pulls, scuffed kick bases.
 *  2.0 x 0.94 m, top at 0.79; frame as props (local -z faces the sitter). */
export function tankerDesk(k: Kit, f: Frame, paint: Mat = tint(M.steel, '#7e867c'), lino: Mat = tint(M.linoGreen, '#5e6e60')) {
  const body = { ...paint, wear: 0.45 } as Mat, dark = tint(M.black, '#2a2c28'), chromeP = tint(M.chrome, '#c8c8c0'), seg = k.low ? 2 : 4;
  const hx = 1.0, hz = 0.47, pw = 0.42;
  for (const s of [-1, 1]) {
    const cx = s * (hx - pw / 2 - 0.02);
    roundBox(k, f, cx, 0.06, 0.74, 0, pw / 2, hz - 0.03, 0.025, body, seg);
    pbox(k, f, cx - pw / 2 + 0.03, 0, -hz + 0.07, cx + pw / 2 - 0.03, 0.06, hz - 0.06, dark, { occlude: false });   // recessed kick base
    if (!k.low) pbox(k, f, cx - pw / 2 + 0.06, 0.012, -hz + 0.069, cx - pw / 2 + 0.22, 0.05, -hz + 0.07, tint(M.steel, '#9a9a90'), { occlude: false });   // a toe scuff worn to bare metal
    const rows = s < 0 ? [[0.08, 0.3], [0.32, 0.52], [0.54, 0.72]] : [[0.08, 0.46], [0.48, 0.72]];
    for (const [y0, y1] of rows) {
      pbox(k, f, cx - pw / 2 + 0.025, y0 + 0.006, -hz + 0.02, cx + pw / 2 - 0.025, y1 - 0.006, -hz + 0.032, body, { occlude: false });   // drawer front, a shade proud
      pbox(k, f, cx - 0.09, y1 - 0.075, -hz + 0.012, cx + 0.09, y1 - 0.055, -hz + 0.02, chromeP, { occlude: false });             // the pull
      if (!k.low) pbox(k, f, cx - 0.035, y1 - 0.045, -hz + 0.017, cx + 0.035, y1 - 0.025, -hz + 0.02, tint(M.paper, '#e8e0c8'), { occlude: false });   // label holder card
    }
  }
  const ix = hx - pw - 0.02;
  pbox(k, f, -ix, 0.64, -hz + 0.04, ix, 0.735, hz - 0.04, body, { occlude: false });                                  // pencil drawer housing
  pbox(k, f, -ix + 0.03, 0.648, -hz + 0.028, ix - 0.03, 0.727, -hz + 0.04, body, { occlude: false });
  pbox(k, f, -0.12, 0.67, -hz + 0.02, 0.12, 0.685, -hz + 0.028, chromeP, { occlude: false });
  pbox(k, f, -ix, 0.22, hz - 0.06, ix, 0.64, hz - 0.035, body, { occlude: false });                                    // modesty panel
  // the top: a steel slab, the rubber edge band, the inset lino
  roundBox(k, f, 0, 0.74, 0.765, 0, hx, hz, 0.035, body, seg);
  roundBox(k, f, 0, 0.765, 0.788, 0, hx, hz, 0.03, tint(M.rubber, '#161614'), seg);
  pbox(k, f, -hx + 0.025, 0.788, -hz + 0.025, hx - 0.025, 0.79, hz - 0.025, { ...lino, wear: 0.6 } as Mat, { occlude: false });
}
/** A clear glass display case over a base (oversight mad_v7: "a foggy translucent cube"): four single side panes (no doubled box faces, no top pane), bronze corner posts, a bronze rim round the top and the bottom, so it reads as a framed
 *  case and the glass stays clear. Box [x0..x1, y0..y1, z0..z1] is the glazed volume. */
export function glassCase(k: Kit, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, frame: Mat) {
  const g = M.glass, h = y1 - y0, o = { glass: true } as const;
  k.quad([x0, y0, z0], [x1 - x0, 0, 0], [0, h, 0], [0, 0, -1], g, o); k.quad([x1, y0, z1], [x0 - x1, 0, 0], [0, h, 0], [0, 0, 1], g, o);
  k.quad([x0, y0, z1], [0, 0, z0 - z1], [0, h, 0], [-1, 0, 0], g, o); k.quad([x1, y0, z0], [0, 0, z1 - z0], [0, h, 0], [1, 0, 0], g, o);
  // no glass top pane: seen at grazing angles it read as haze over the toys (oversight reshoot v2); the bronze rim marks the top
  const t = 0.018;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) k.box(x - t, y0, z - t, x + t, y1, z + t, frame, { occlude: false });
  for (const y of [y0, y1 - t]) { k.box(x0 - t, y, z0 - t, x1 + t, y + t, z0 + t, frame, { occlude: false }); k.box(x0 - t, y, z1 - t, x1 + t, y + t, z1 + t, frame, { occlude: false });
    k.box(x0 - t, y, z0 + t, x0 + t, y + t, z1 - t, frame, { occlude: false }); k.box(x1 - t, y, z0 + t, x1 + t, y + t, z1 - t, frame, { occlude: false }); }
}
