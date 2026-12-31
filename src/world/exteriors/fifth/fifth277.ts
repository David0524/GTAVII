/**
 * 277, 279 and 281 Fifth Avenue, the southeast corner of E 30th St, as they stood from 1949 until the tower of 2017 took their place.
 *  281 (1949, 3 stories, 12.5 m): streamlined, pale wall, two ribbon windows round a rounded corner, a restaurant and delicatessen below;
 *  279 (1915, 5 stories, 18.9 m): a dark metal front, nearly all glass; 277 (1910, 6 stories, 23.1 m): a white frame round a metal bay window, arches below.
 * Outlines, heights and years: the city's footprints of demolished buildings (BUILDING_HISTORIC, block 859, lots 85 to 87). Looks: the city's color
 * tax photographs of the 1980s, lots 85 to 87. Shop names are plain trades: those of 1974 are not known. Not in those pictures, so guessed: the top
 * edge of 279, the middle of 281's E 30th St ground floor, all backs and roofs.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { YESTERYEAR } from './lettersYesteryear';
import { deli as deliRoom, towels } from './stock';
import { EXT_MATS } from '../materials';
import { farOnly } from '../farKit';
import { noRelief, pen } from './windows';

type V3 = [number, number, number]; const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
type P2 = [number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', E = 25.95, X1 = -4.46, X2 = -5.16, N = -578.56, Z1 = -570.87, Z2 = -563.47, Z3 = -556.34, R = 1.5, H1 = 12.5, H2 = 18.9, H3 = 23.1;
const WALL: V3 = [0.98, 0.87, 0.65], METAL: V3 = [0.019, 0.02, 0.0185], BRONZE: V3 = [0.09, 0.07, 0.045], ALU: V3 = [0.34, 0.35, 0.34], SILL: V3 = [0.16, 0.25, 0.24], WHITE: V3 = [1.24, 1.17, 1.03], RED: V3 = [0.36, 0.03, 0.025], CLOTH: V3 = [0.5, 0.47, 0.38], BRICK: V3 = [0.75, 0.78, 0.8], INK: V3 = [0.03, 0.03, 0.03];
let K: Kit, T: FacadeTools, L: Lod, oy = 0, n0 = 1;
const rnd = () => { n0 = (Math.imul(n0 ^ (n0 >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((n0 ^ (n0 >>> 13)) >>> 0) / 4294967296; };
/** the detail step being drawn */
export const level = () => L;
export const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };
/** start drawing one house: the kit, the tools, the step, its foot */
export function begin(k: Kit, t: FacadeTools, l: Lod, y: number, seed: number) { K = k; T = t; L = l; oy = y; n0 = seed; k.resetState(); }
/** plain painted parts: the roof kit's flat color near by, 'paint' far off, where that set is not loaded */
export const P = (): MatKey => (L === 2 ? 'paint' : 'roofkit');
/** the panes of the shops on the face being drawn, for the lettering on them */
const PANES: P2[] = [];
export const face = (a: P2, b: P2) => { const { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; PANES.length = 0; return len; };
const fr1 = (v: number) => v - Math.floor(v);
/** the kit from 1.4 on lays smooth limestone in blocks and clears a built room with a raised red (KIT.md) */
export const K14 = 'grain' in (EXT_MATS.brick as object), CLEAR = K14 ? 2 : 0;
/** three.js' hash() as the shader computes it, and whether a single sheet with this number leans the way that shows the open sky (nodes.ts `flash`, one in five) */
const gpuHash = (n: number) => { const st = (Math.imul(n >>> 0, 747796405) + 2891336453) >>> 0, w = Math.imul(((st >>> ((st >>> 28) + 4)) ^ st) >>> 0, 277803737) >>> 0; return (((w >>> 22) ^ w) >>> 0) / 4294967296; };
const mirrors = (v: number) => gpuHash((Math.floor(v * 997) * 2 + 1) * 3 + 21) < 0.2;
/** A pane's number, picked for a business house: the glass shader reads from it what hangs behind (nodes.ts). Offices and lofts have plain shades and
 *  blinds in white, cream or gray, pale nets, or nothing; no colored drapes. `shaded`: one that does show its shade */
export const office = (shaded: boolean, sky = false) => { let v = 0.31; for (let i = 0; i < 240; i++) { v = Math.floor(rnd() * 997) / 997 + 0.0005; if (v < 0.99 && mirrors(v) !== sky && i < 200) continue; const clad = fr1(v * 131.7) >= 0.565, ck = fr1(v * 7.3) * 0.75 + 0.25, bk = fr1(v * 3.1), pale = bk < 0.39 || (bk > 0.66 && bk < 0.84); if (fr1(v * 83.1) < 0.06 || ck > 0.98) continue; if (shaded ? clad && pale && ck < 0.44 : !clad || (ck > 0.79 && ck < 0.89) || (pale && ck < 0.44)) break; } return v; };
/** a window's glass: one single sheet, or with `sash` a double-hung pair (the shader draws its bars from the height it is given); drop: the share of it a shade covers */
export const pane = (a: number, b: number, y0: number, y1: number, d: number, lit = 0.16, sash = false, drop?: number) => { const m = (a + b) / 2, h = y1 - y0, on = rnd() < lit, dr = drop ?? (rnd() < 0.42 ? 0.18 + rnd() * 0.5 : 0); K.rgb = T.glassRGB(on, office(dr > 0, !sash && dr < 0.3 && rnd() < 0.55), (b - a) / 2, dr ? h * (1 - dr) : 99, sash ? h : 0); K.uvMap = (s, y) => [s - m, y - y0]; K.wall('glass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; };
export const goods = (a: number, b: number, y0: number, y1: number, d: number, kind: number, seed: number, c = (a + b) / 2, hw = (b - a) / 2) => { K.rgb = T.shopRGB(true, seed, hw, kind, y1 - 0.5); K.uvMap = (s, y) => [s - c, y - 0.5]; K.wall('shopglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; };
export const pool = (a: number, b: number) => { K.rgb = [0.9, (b - a) / 2 - 0.1, 0]; K.uvMap = (s, _y, d) => [s - (a + b) / 2, d]; T.pavePool(K, a - 1.6, b + 1.6, 0.02, 3.4); K.rgb = null; K.uvMap = null; };
export const pave = (s: number) => { const p = K.w(s, 0, 1.4), g = T.groundAt(p[0], p[2]); return g === null ? 0 : Math.max(-0.6, Math.min(0.6, g + 0.15 - p[1])); };

/** a shop front between a and b: foot, panes, a door at `door` set back 0.5 m */
export function shop(a: number, b: number, top: number, door: number | null, kind: number, foot: V3, frame: V3, /** stock of its own behind clear glass, in place of the shader's room */ stand?: (a: number, b: number, y0: number, y1: number, d: number) => void) {
  const y0 = 0.62, D = L === 2 ? 0 : -0.1, B0 = door === null ? D : -0.65, m = (a + b) / 2, hw = (b - a) / 2, seed = rnd(), f = door === null ? 0 : pave(door);
  const part = (p: number, q: number) => { if (q - p < 0.1) { if (q > p) { paint(frame, 0.8); K.wall(P(), p, q, -0.8, top, D); } return; } paint(foot, 0.9); K.wall(P(), p, q, -0.8, y0, D + 0.02); if (stand && L < 2) indoors(D, () => stand(p, q, y0, top, D)); else goods(p, q, y0, top, D, kind, seed, m, hw); if (L === 2) return; paint(frame, 1); K.box(P(), p, q, y0 - 0.02, y0 + 0.08, D, D + 0.09, ['back']); K.box(P(), p, q, top - 0.09, top, D, D + 0.08, ['back']); const n = Math.max(1, Math.round((q - p) / 2.3)); for (let i = 0; i < n; i++) PANES.push([p + ((q - p) * i) / n, p + ((q - p) * (i + 1)) / n]); for (let i = 0; i <= n; i++) { const x = p + ((q - p) * i) / n; K.box(P(), x - 0.04, x + 0.04, y0, top, D, D + 0.08, ['back']); } };
  if (L < 2) { paint(frame, 0.55); K.poly(P(), [[a, -0.8, 0.02], [a, -0.8, D], [a, top, D], [a, top, 0.02]], [1, 0, 0]); K.poly(P(), [[b, -0.8, D], [b, -0.8, 0.02], [b, top, 0.02], [b, top, D]], [-1, 0, 0]); K.poly(P(), [[a, top, 0.02], [a, top, B0], [b, top, B0], [b, top, 0.02]], [0, -1, 0], 0.4); }
  if (door === null || L === 2) { part(a, b); return; }
  const d0 = door - 0.55, d1 = door + 0.55, B = -0.65, h = f + 2.25; part(a, d0); part(d1, b); if (stand) pane(d0, d1, h + 0.1, top, D, 0, false, 0); else goods(d0, d1, h + 0.1, top, D, kind, seed, m, hw);
  for (const [x, q] of [[d0, 1], [d1, -1]]) { paint(foot, 0.6); const w: V3[] = [[x, -0.8, D + 0.02], [x, -0.8, B], [x, top, B], [x, top, D + 0.02]]; K.poly(P(), q > 0 ? w : w.reverse(), [q, 0, 0], 0.6); }
  paint([0.25, 0.24, 0.22], 0.7); K.poly(P(), [[d0, f + 0.02, D + 0.02], [d1, f + 0.02, D + 0.02], [d1, f + 0.02, B], [d0, f + 0.02, B]], [0, 1, 0]); K.wall(P(), d0, d1, -0.8, f + 0.02, D + 0.02); K.poly(P(), [[d0, h + 0.1, B], [d1, h + 0.1, B], [d1, h + 0.1, D], [d0, h + 0.1, D]], [0, -1, 0], 0.4);
  if (stand) { pane(d0, d1, f + 0.02, h + 0.1, B, 0, false, 0); } else goods(d0, d1, f + 0.02, h + 0.1, B, kind, seed, m, hw); paint(frame, 1); for (const x of [d0 + 0.05, d1 - 0.05]) K.box(P(), x - 0.05, x + 0.05, f, h + 0.1, B, B + 0.06, ['back']); K.box(P(), d0, d1, f, f + 0.28, B, B + 0.05, ['back']); K.box(P(), d0, d1, h, h + 0.1, B, B + 0.06, ['back']); K.box(P(), d0 + 0.16, d0 + 0.2, f + 0.9, f + 1.3, B + 0.05, B + 0.11, ['back']);
}
// ---------------------------------------------------------------- windows with a room behind them
/** daylight inside a room behind the glass at d: two thirds at the pane, a fifth 1.5 m in, a twentieth at the back wall (estimates, engine's) */
export const indoors = (d: number, f: () => void) => { const was = K.day; K.day = (z) => 0.72 * Math.exp(-Math.max(0, d - z) / 1.25); f(); K.day = was; };
/** One clear sheet of old plate: the street and the sky lie on it, each pane its own piece of them (the clear glass shader takes a number a pane) */
export function clear(a: number, b: number, y0: number, y1: number, d: number) { const c = T.shopRGB(true, 0.03 + rnd() * 0.94, (b - a) / 2, 11, y1 - y0), m = (a + b) / 2; c[0] = Math.min(0.99, c[0]) + CLEAR; K.rgb = c; K.uvMap = (s, y) => [s - m, y - y0]; K.wall('clearglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; }
/** what hangs close behind a pane, as cloth and slats of its own: a holland shade on its roller, a venetian blind, or nothing; `drop`: the share it covers */
export function shade(a: number, b: number, y0: number, y1: number, d: number, drop: number, on: boolean) { indoors(d, () => shade0(a, b, y0, y1, d, drop, on)); }
function shade0(a: number, b: number, y0: number, y1: number, d: number, drop: number, on: boolean) {
  if (drop < 0.03) return; const z = d - 0.07, y = y1 - (y1 - y0) * Math.min(0.97, drop), C: V3[] = [[0.62, 0.57, 0.45], [0.66, 0.65, 0.6], [0.5, 0.47, 0.38], [0.42, 0.43, 0.4], [0.58, 0.5, 0.36]], c = C[Math.floor(rnd() * 5)], glow: MatKey = on ? 'globe' : 'roofkit', g = (q: V3, k: number): V3 => (on ? [q[0] * k * 1.1, q[1] * k * 0.9, q[2] * k * 0.62] : mul(q, k));
  const quad = (P4: V3[], n: V3, k0: number, k1: number) => K.lit(glow, P4, P4.map(() => n), [g(c, k0), g(c, k0), g(c, k1), g(c, k1)]);
  if (rnd() < 0.24) { const n = Math.max(4, Math.round((y1 - y) / (L ? 0.075 : 0.05))); for (let i = 0; i < n; i++) { const v = y1 - ((i + 0.5) * (y1 - y)) / n, h = (y1 - y) / n; quad([[a, v - h * 0.42, z + 0.012], [b, v - h * 0.42, z + 0.012], [b, v + h * 0.36, z - 0.014], [a, v + h * 0.36, z - 0.014]], [0, 0.45, 0.89], 0.72, 1.02); } return; }
  const crook = (rnd() - 0.5) * 0.05 * (rnd() < 0.3 ? 1 : 0.2), k = Math.max(2, Math.round((b - a) / 0.35)); for (let i = 0; i < k; i++) { const p = a + ((b - a) * i) / k, q = a + ((b - a) * (i + 1)) / k, e = (x: number) => y + crook * ((x - a) / (b - a) - 0.5) * 2, w = (x: number) => 0.92 + 0.1 * Math.sin(x * 5.3 + a * 7); K.lit(glow, [[p, e(p), z], [q, e(q), z], [q, y1, z], [p, y1, z]], [[-0.04, 0, 1], [0.04, 0, 1], [0.04, 0, 1], [-0.04, 0, 1]], [g(c, w(p) * 0.86), g(c, w(q) * 0.86), g(c, w(q)), g(c, w(p))]); }
  K.lit(glow, [[a, y + crook * -1, z + 0.004], [b, y + crook, z + 0.004], [b, y + crook + 0.05, z + 0.004], [a, y - crook + 0.05, z + 0.004]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [g(c, 0.6), g(c, 0.6), g(c, 0.7), g(c, 0.7)]);
}
/** A room from a to b behind the wall, seen from the street: walls, ceiling with its lamps, a few dark shapes of furniture. `on`: burning after dusk */
export function room(a: number, b: number, y0: number, y1: number, d: number, deep: number, on: boolean, use: 'office' | 'loft' | 'flat' = 'office') { indoors(d, () => room0(a, b, y0, y1, d, deep, on, use)); }
function room0(a: number, b: number, y0: number, y1: number, d: number, deep: number, on: boolean, use: 'office' | 'loft' | 'flat' = 'office') {
  const M: MatKey = on ? 'globe' : 'roofkit', fl = y0 - 0.55, top = y1 + 0.3, z = d - deep, /* no two offices painted alike: cream, two institutional greens, gray, tan, a tired pink, pale blue, ocher, white; and tubes of different age, or bulbs */ lamp: V3 = ([[1, 1, 1], [1.05, 0.97, 0.82], [0.92, 1.02, 0.95], [1.1, 0.94, 0.7], [0.95, 1, 1.08]] as V3[])[Math.floor(rnd() * 5)], W: V3 = ([[0.4, 0.38, 0.31], [0.24, 0.32, 0.25], [0.3, 0.31, 0.32], [0.36, 0.28, 0.19], [0.4, 0.29, 0.26], [0.24, 0.31, 0.38], [0.4, 0.31, 0.14], [0.45, 0.44, 0.42], [0.2, 0.27, 0.24]] as V3[])[Math.floor(rnd() * 9)], q = (P4: V3[], n: V3, k0: number, k1 = k0, c = W) => K.lit(M, P4, P4.map(() => n), [mul(tone(c), k0), mul(tone(c), k0), mul(tone(c), k1), mul(tone(c), k1)]), g = on ? 1.15 : 0.55, tone = (c: V3): V3 => (on ? [c[0] * lamp[0], c[1] * lamp[1], c[2] * lamp[2]] : c);
  q([[a, fl, z], [b, fl, z], [b, top, z], [a, top, z]], [0, 0, 1], g * 0.55, g * 0.8); q([[a, fl, d - 0.03], [a, fl, z], [a, top, z], [a, top, d - 0.03]], [1, 0, 0], g * 0.4, g * 0.62); q([[b, fl, z], [b, fl, d - 0.03], [b, top, d - 0.03], [b, top, z]], [-1, 0, 0], g * 0.4, g * 0.62); q([[a, top, z], [b, top, z], [b, top, d - 0.03], [a, top, d - 0.03]], [0, -1, 0], g * 0.75, g * 0.95, [0.5, 0.49, 0.45]); q([[a, fl, d - 0.03], [b, fl, d - 0.03], [b, fl, z], [a, fl, z]], [0, 1, 0], g * 0.5, g * 0.4, [0.2, 0.15, 0.1]);
  q([[a, fl, d - 0.03], [b, fl, d - 0.03], [b, fl, d - 0.032], [a, fl, d - 0.032]], [0, 1, 0], 0.1);
  const box = (p: number, e: number, u: number, v: number, z0: number, z1: number, c: V3) => { q([[p, u, z1], [e, u, z1], [e, v, z1], [p, v, z1]], [0, 0, 1], g * 0.6, g * 0.75, c); q([[p, v, z1], [e, v, z1], [e, v, z0], [p, v, z0]], [0, 1, 0], g * 1.05, g * 1.05, c); q([[p, u, z0], [p, u, z1], [p, v, z1], [p, v, z0]], [-1, 0, 0], g * 0.45, g * 0.5, c); q([[e, u, z1], [e, u, z0], [e, v, z0], [e, v, z1]], [1, 0, 0], g * 0.45, g * 0.5, c); };
  const w = b - a, n = Math.max(1, Math.round(w / 2.4)); for (let i = 0; i < n; i++) { const c = a + ((i + 0.5) * w) / n; if (use === 'flat') box(c - 0.1, c + 0.1, top - 0.45, top - 0.27, d - deep / 2 - 0.1, d - deep / 2 + 0.1, on ? [1.9, 1.5, 0.9] : [0.5, 0.48, 0.42]); else box(c - 0.6, c + 0.6, top - 0.1, top - 0.03, d - deep / 2 - 0.08, d - deep / 2 + 0.08, on ? [2.4, 2.4, 2.2] : [0.6, 0.6, 0.56]); }
  if (use === 'loft' && L < 2) for (let i = 0; i < 3; i++) { const x = a + 0.1 + rnd() * Math.max(0.1, w - 1.1), t = 1 + Math.floor(rnd() * 3); for (let j = 0; j < t; j++) { const o = rnd() * 0.12; box(x + o, x + o + 0.42 + rnd() * 0.3, y0 - 0.06 + j * 0.3, y0 + 0.2 + j * 0.3, d - 0.75, d - 0.34, ([[0.4, 0.3, 0.18], [0.36, 0.28, 0.17], [0.3, 0.33, 0.36], [0.44, 0.36, 0.24]] as V3[])[Math.floor(rnd() * 4)]); } } // cartons stacked against the window
  // (what shows over a sill: file cabinets, a coat rack, shelves with cartons, a dresser)
  for (let x = a + 0.15 + rnd() * 0.6; x < b - 0.5; ) { const e = Math.min(b - 0.1, x + (use === 'loft' ? 1.0 : 0.5) + rnd() * 0.6), h = 1.0 + rnd() * (use === 'loft' ? 1.1 : 0.6), c: V3 = ([[0.2, 0.22, 0.19], [0.24, 0.17, 0.1], [0.3, 0.29, 0.26], [0.35, 0.27, 0.16]] as V3[])[Math.floor(rnd() * 4)]; box(x, e, fl, fl + h, z + 0.02, z + 0.5, c); if (use === 'loft') for (let u = x + 0.05; u < e - 0.25; u += 0.34) box(u, u + 0.28, fl + h, fl + h + 0.2 + rnd() * 0.2, z + 0.05, z + 0.42, [0.36, 0.28, 0.17]); x = e + 0.3 + rnd() * 1.2; }
  if (use !== 'flat') for (let i = 0; i < n; i++) { const x = a + 0.4 + rnd() * Math.max(0.1, w - 1.9); box(x, x + 1.3, fl, fl + 0.76, d - deep * 0.55, d - deep * 0.3, [0.26, 0.17, 0.09]); box(x + 0.2, x + 0.55, fl + 0.76, fl + 0.96, d - deep * 0.5, d - deep * 0.42, [0.5, 0.48, 0.4]); }
}
/** a floor's worth of window: one room, then a pane and what hangs behind it between each two of `xs`; drops: how far each is covered */
export function lights(xs: number[], y0: number, y1: number, d: number, drops: number[], on: boolean, use: 'office' | 'loft' | 'flat' = 'office', deep = 2.8) {
  if (L === 2) { xs.slice(1).forEach((x, i) => pane(xs[i], x, y0, y1, 0.012, on ? 0.6 : 0.1, false, drops[i])); return; }
  room(xs[0], xs[xs.length - 1], y0, y1, d, deep, on, use); xs.slice(1).forEach((x, i) => { shade(xs[i], x, y0, y1, d, drops[i] ?? 0, on); clear(xs[i], x, y0, y1, d); });
}
/** a plastic box sign with tubes in it: brighter along each tube, dimmer at the ends, one tube going */
export function litBox(a: number, b: number, y0: number, y1: number, d: number, col: V3 = [0.62, 0.6, 0.52]) {
  if (L === 2) return; const n = Math.max(3, Math.round((b - a) / 0.6)), m = (y0 + y1) / 2, at = (i: number) => a + ((b - a) * i) / n, k = (i: number) => (i === 0 || i === n ? 0.62 : fr1(Math.sin(i * 12.9 + a) * 437.5) < 0.18 ? 0.72 : 0.97);
  for (let i = 0; i < n; i++) for (const [u, v, g0, g1] of [[y0, m, 0.78, 1.08], [m, y1, 1.08, 0.82]]) K.lit('globe', [[at(i), u, d], [at(i + 1), u, d], [at(i + 1), v, d], [at(i), v, d]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [mul(col, k(i) * g0), mul(col, k(i + 1) * g0), mul(col, k(i + 1) * g1), mul(col, k(i) * g1)]);
}
/** a painted board lit from above by small shades on an iron pipe; `d`: its face */
export function lampBar(a: number, b: number, y0: number, y1: number, d: number, col: V3, n: number) {
  if (L === 2) return; const xs = Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n), nx = n * 4, light = (x: number, y: number) => 0.2 + xs.reduce((s, q) => s + 0.95 / (1 + ((x - q) / 0.42) ** 2 + ((y1 + 0.12 - y) / 0.75) ** 2), 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < 3; j++) { const p = a + ((b - a) * i) / nx, q = p + (b - a) / nx, u = y0 + ((y1 - y0) * j) / 3, v = u + (y1 - y0) / 3; K.lit('globe', [[p, u, d], [q, u, d], [q, v, d], [p, v, d]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [mul(col, light(p, u)), mul(col, light(q, u)), mul(col, light(q, v)), mul(col, light(p, v))]); }
  paint([0.05, 0.055, 0.05], 1.2); K.bar('roofkit', [a + 0.1, y1 + 0.3, d + 0.42], [b - 0.1, y1 + 0.3, d + 0.42], 0.03); for (const x of [a + 0.3, b - 0.3]) K.bar('roofkit', [x, y1 + 0.02, d - 0.02], [x, y1 + 0.3, d + 0.42], 0.025);
  for (const x of xs) { paint([0.04, 0.07, 0.05], 1.3); K.cyl('roofkit', x, d + 0.42, y1 + 0.12, y1 + 0.28, 0.13, 0.04, L ? 7 : 12, [false, true]); paint([2.4, 2.1, 1.5], 1); K.cyl('globe', x, d + 0.42, y1 + 0.1, y1 + 0.17, 0.035, 0.045, 6, [true, false]); }
}
/** a line painted on the inside of a shop's glass, cream or gold, small enough to be read from the sidewalk */
export function onGlass(text: string, c: number, y: number, max: number, d = -0.085, h = 0.13, col: V3 = [0.62, 0.55, 0.38]) {
  if (L === 2) return; const p = PANES.find(([a, b]) => c > a - 0.01 && c < b + 0.01); if (p) { max = Math.min(max, p[1] - p[0] - 0.3); c = (p[0] + p[1]) / 2; } // one pane holds it, never a bar across it
  const wide = (q: string) => [...q].reduce((n, ch) => n + ((ch === ' ' ? 330 : JOSEFIN[ch]?.[0] ?? 0) / 1000 + 0.14) * h, 0), put = (q: string, v: number, m: number) => sign(q, c, v, d, h, col, JOSEFIN, 0.002, 0.14, 'roofkit', [0.03, 0.03, 0.03], m); if (!text.includes(' / ') && (wide(text) <= max * 1.1 || !text.includes(' '))) { put(text, y, max); return; }
  const bar = text.indexOf(' / ') /* (a line break as narrative writes it) */; if (bar > 0) text = text.replace(' / ', '  '); const cut = bar > 0 ? bar : [...text].map((ch, i) => (ch === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - text.length / 2) - (/[.,·]/.test(text[a - 1]) ? 4 : 0) - (Math.abs(b - text.length / 2) - (/[.,·]/.test(text[b - 1]) ? 4 : 0)))[0], A = text.slice(0, cut).replace(/ ·$/, ''), B = text.slice(cut + 1).trim().replace(/^· /, ''), k = Math.min(1, max / Math.max(wide(A), wide(B))); put(A, y + h * 0.75 * k, wide(A) * k); put(B, y - h * 0.75 * k, wide(B) * k);
}
/** one double-hung window: its own small room, a shade, two sheets that never lie in one plane */
export function hung(a: number, b: number, y0: number, y1: number, d: number, mid = 0.52) { if (L === 2) { pane(a, b, y0, y1, d, 0.2, true); return; } const u = rnd(), v = rnd(), m = y0 + (y1 - y0) * mid; room(a, b, y0, y1, d, 2.4, u < 0.2, 'flat'); shade(a, b, y0, y1, d, v < 0.3 ? 0 : v * 0.75, u < 0.2); clear(a, b, m, y1, d); clear(a, b, y0, m, d + 0.012); }
/** letters cut out or painted: the shadow they throw on the board first, thin and low to the right, then themselves */
export function sign(text: string, c: number, y: number, d: number, h: number, col: V3, G: Parameters<typeof letters>[10], thick = 0.022, track = 0.1, m: MatKey = 'roofkit', wall: V3 = [0.1, 0.09, 0.08], /** the room there is: longer texts are set smaller, their middle where it was */ max = 99) {
  if (L === 2) return; const wide = [...text].reduce((n, ch) => n + ((ch === ' ' ? 330 : G?.[ch]?.[0] ?? 0) / 1000 + track) * h, 0); if (wide > max) { const k = max / wide; y += (h * (1 - k)) / 2; h *= k; } const k0 = K.col; if (thick > 0.005 && (L === 0 || (h > 0.32 && !/[a-z]/.test(text)))) { paint(wall, 1); letters(K, 'roofkit', text, c + h * 0.045, y - h * 0.05, d - 0.001, h, 0.003, 2, track, G); } /* (gold leaf on a pane throws no shadow, and one would lie in the letters' own plane) */ K.col = col; K.grime = 1; letters(K, m, text, c, y, d, h, thick, L === 0 ? 0 : 2, track, G); K.col = k0;
}

/** what makes a painted board an object: a rim, a screw near each corner and along the edges, dirt washed down from the top edge */
export function board(a: number, b: number, y0: number, y1: number, d: number, rim: V3 = [0.2, 0.19, 0.17]) {
  if (L === 2) return; paint(rim, 1); for (const [p, q, u, v] of [[a, b, y1 - 0.035, y1], [a, b, y0, y0 + 0.035], [a, a + 0.035, y0, y1], [b - 0.035, b, y0, y1]]) K.box('roofkit', p, q, u, v, d, d + 0.018, ['back']);
  paint([0.1, 0.085, 0.07], 1); const n = Math.max(1, Math.round((b - a) / 1.4)); for (let i = 0; i <= n; i++) for (const y of [y0 + 0.09, y1 - 0.09]) { const x = a + 0.09 + ((b - a - 0.18) * i) / n; K.wall('roofkit', x - 0.014, x + 0.014, y - 0.014, y + 0.014, d + 0.004); run(x, 0.05, y - 0.01, 0.16, d + 0.003, 0.4); }
  for (let i = 0; i < Math.round((b - a) / 0.9); i++) { const w = 0.15 + rnd() * 0.5; run(a + w + rnd() * (b - a - 2 * w), w, y1 - 0.035, 0.25 + rnd() * (y1 - y0) * 0.6, d + 0.003, 0.26); }
}
/** A dealer in cloth, 1974: bolts on end along the back, more laid flat on a table with their ends hanging over, all behind one clear sheet a..b */
export function cloth(a: number, b: number, y0: number, y1: number, d: number) {
  const back = d - 1.5, { q, solid, form } = lamplit((y) => 0.5 + 0.45 * ((y - y0) / (y1 - y0))), m = (a + b) / 2, C: V3[] = [[0.26, 0.12, 0.06], [0.3, 0.23, 0.1], [0.14, 0.16, 0.08], [0.2, 0.12, 0.07], [0.07, 0.09, 0.14], [0.4, 0.36, 0.27], [0.19, 0.055, 0.055], [0.09, 0.15, 0.14], [0.31, 0.19, 0.11], [0.15, 0.1, 0.13]], pick = () => C[Math.floor(rnd() * C.length)];
  const see = T.shopRGB(true, 0.42, (b - a) / 2, 11, y1 - y0); see[0] += CLEAR; K.rgb = see; K.uvMap = (s, y) => [s - m, y - y0]; K.wall('clearglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; const w: V3 = [0.36, 0.32, 0.25];
  q([[a, y0, back], [b, y0, back], [b, y1, back], [a, y1, back]], [0, 0, 1], () => w); q([[a, y0, d], [a, y0, back], [a, y1, back], [a, y1, d]], [1, 0, 0], () => mul(w, 0.7)); q([[b, y0, back], [b, y0, d], [b, y1, d], [b, y1, back]], [-1, 0, 0], () => mul(w, 0.7)); q([[a, y1, back], [b, y1, back], [b, y1, d], [a, y1, d]], [0, -1, 0], () => [0.5, 0.47, 0.4]); q([[a, y0 + 0.01, d], [b, y0 + 0.01, d], [b, y0 + 0.01, back], [a, y0 + 0.01, back]], [0, 1, 0], () => [0.2, 0.13, 0.075]);
  for (let x = a + 0.13; x < b - 0.1; x += 0.2 + rnd() * 0.05) { const r = 0.07 + rnd() * 0.03, h = 1.25 + rnd() * 0.4, z = back + 0.14, c = pick(), e = (rnd() - 0.5) * 0.06; form([[x, y0, z, r], [x + e, y0 + h, z - 0.03, r], [x + e, y0 + h + 0.002, z - 0.03, 0.02], [x + e, y0 + h + 0.05, z - 0.03, 0.02]], c); }
  const t = y0 + 0.36; solid(a + 0.15, b - 0.15, t - 0.05, t, d - 0.95, d - 0.2, [0.3, 0.19, 0.1]); for (let x = a + 0.2; x < b - 0.5; x += 0.62) for (let k = 0, n = 2 + Math.floor(rnd() * 3); k < n; k++) { const c = pick(), h = 0.085, u = t + k * h, o = rnd() * 0.05; solid(x + o, x + 0.52 + o, u + 0.004, u + h, d - 0.9, d - 0.3 - k * 0.03, c); if (k === n - 1) q([[x + 0.06 + o, t - 0.24 - rnd() * 0.1, d - 0.17], [x + 0.46 + o, t - 0.2, d - 0.17], [x + 0.46 + o, u + h, d - 0.29], [x + 0.06 + o, u + h, d - 0.29]], [0, 0.3, 0.95], (p) => mul(c, p[1] > t ? 1.3 : 0.8)); if (k === n - 1 && rnd() < 0.5) { const e = pick(), check = rnd() < 0.5; for (let j = 0; j < 5; j++) { const w = x + 0.09 + o + j * 0.075; q([[w, t - 0.23, d - 0.166], [w + 0.022, t - 0.23, d - 0.166], [w + 0.022, u + h, d - 0.286], [w, u + h, d - 0.286]], [0, 0.3, 0.95], () => e); } if (check) for (let j = 0; j < 3; j++) { const v = t - 0.2 + j * 0.09; q([[x + 0.06 + o, v, d - 0.168], [x + 0.46 + o, v, d - 0.168], [x + 0.46 + o, v + 0.022, d - 0.172], [x + 0.06 + o, v + 0.022, d - 0.172]], [0, 0.3, 0.95], () => e); } } }
}
/** a run of soot on a wall, `w` wide, from y down `h` */
export const run = (c: number, w: number, y: number, h: number, d: number, dark: number) => { K.rgb = [dark, w, rnd()]; K.uvMap = (s, v) => [(s - c + w / 2) / w, (y - v) / h]; K.wall('streak', c - w / 2, c + w / 2, y - h, y, d); K.rgb = null; K.uvMap = null; };
/** a canvas awning: a slope and a valance in the second color */
export function awning(a: number, b: number, y: number, out: number, c: V3, edge: V3) {
  const M: MatKey = L === 2 ? 'paint' : 'awning', at: () => P2 = () => [0.08, 0.2]; K.grime = 1; K.uvMap = at; K.rgb = c; const z = 0.06, y1 = y - 0.5;
  K.strip(M, [[a, y, z], [b, y, z]], [[a, y1, out], [b, y1, out]], true); for (const [x, q] of [[a, -1], [b, 1]]) { const w: V3[] = [[x, y, z], [x, y1, out], [x, y1, z]]; K.poly(M, q > 0 ? [w[2], w[1], w[0]] : w, [q, 0, 0], 0.8); } K.rgb = edge; K.wall(M, a, b, y1 - 0.24, y1, out); K.rgb = null; K.uvMap = null;
}

// ---------------------------------------------------------------- rubbed limestone, drawn block by block
/** Smooth stone close by: the limestone set has the relief of a rough wall, which at arm's length reads as plaster. So near by the blocks are plain color at the
 *  set's own average, each its own tone, with joints and soot of their own; far off the set itself. */
export const SM = (): MatKey => (L === 2 ? LIME : 'roofkit'), smooth = (c: V3): V3 => (L === 2 ? c : [c[0] * 0.541, c[1] * 0.503, c[2] * 0.422]);
export const stone = (c: V3, g = 1) => paint(smooth(c), g);
/** joints between blocks half a meter high over a..b, y0..y1, `g` how dark; `free` false where there is no wall */
export function joints(a: number, b: number, y0: number, y1: number, tint: V3, d = 0, free: (s: number, y: number) => boolean = () => true) {
  if (L === 2) return; const H = 0.5, W = 1.1, w = 0.0026, c = smooth(tint); paint(c, 0.66); if (L === 1) y1 = Math.min(y1, 7.5); /* (5 mm lines higher up are far under a pixel from the street) */
  for (let r = Math.ceil(y0 / H - 1e-6); r * H < y1; r++) { const y = r * H, n = Math.max(1, Math.round((b - a) / 0.1)); if (y > y0 + 0.02) { let from = -1; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, ok = i < n && free(x + (b - a) / n / 2, y); if (ok && from < 0) from = x; if (!ok && from >= 0) { K.wall(SM(), from, x, y - w, y + w, d + 0.002); from = -1; } } } }
  for (let r = Math.floor(y0 / H); r * H < y1 - 1e-3; r++) { const u = Math.max(y0, r * H), v = Math.min(y1, (r + 1) * H), off = r % 2 ? 0 : W / 2; for (let k = Math.ceil((a - off + 0.05) / W); k * W + off < b - 0.05; k++) { const x = k * W + off; if (free(x, u + 0.05) && free(x, v - 0.05)) K.wall(SM(), x - w, x + w, u, v, d + 0.002); } }
}

// ---------------------------------------------------------------- No. 281, the corner
/** the wall's line in plan, seen from the street left to right: E 30th St, the round corner, Fifth */
function outline(): { a: P2; b: P2; k: 'n' | 'r' | 'w'; s: number }[] {
  const n = L === 2 ? 3 : L ? 8 : 16, arc = Array.from({ length: n + 1 }, (_, i): P2 => { const t = (i / n) * (Math.PI / 2); return [X1 + R - R * Math.sin(t), N + R - R * Math.cos(t)]; }), out: ReturnType<typeof outline> = [{ a: [E, N], b: arc[0], k: 'n', s: 0 }];
  for (let i = 0; i < n; i++) out.push({ a: arc[i], b: arc[i + 1], k: 'r', s: i / n }); out.push({ a: arc[n], b: [X1, Z1], k: 'w', s: 0 }); return out;
}
/** a band of the round corner from y0 to y1, `d` in or out of the wall, shaded as one smooth curve; glass gets its pane's own coordinates */
function round(m: MatKey, y0: number, y1: number, d: number, c: V3) {
  const n = L === 2 ? 3 : L ? 8 : 16, h = Math.SQRT1_2, f0 = K.f, cx = X1 + R, cz = N + R, r = R + d; K.f = { ...f0, ox: cx, oz: cz, oy: oy + y0, tx: -h, tz: h, nx: -h, nz: -h }; // (the frame looks out along the diagonal, its foot at y0)
  const at = (i: number): [number, number] => { const t = ((i / n) * 2 - 1) * (Math.PI / 4); return [Math.sin(t), Math.cos(t)]; };
  for (let i = 0; i < n; i++) { const [a, b] = at(i), [p, q] = at(i + 1); K.lit(m, [[a * r, 0, b * r], [p * r, 0, q * r], [p * r, y1 - y0, q * r], [a * r, y1 - y0, b * r]], [[a, 0, b], [p, 0, q], [p, 0, q], [a, 0, b]], [c, c, c, c]); } K.f = f0;
}
const BAND: [number, number][] = [[5.15, 7.2], [8.75, 10.7]], SIGN = 3.45;
function no281() {
  n0 = 281; const D = L === 2 ? 0.01 : -0.14;
  for (const q of outline()) {
    const len = face(q.a, q.b), n = q.k === 'n', w0 = n ? 3.1 : 0, w1 = q.k === 'w' ? len - 0.4 : len; stone(WALL, 0.95);
    // the bands of wall, the ribbons between them
    const wall = (y0: number, y1: number) => { if (q.k !== 'r') K.wall(SM(), 0, len, y0, y1); else if (q.s === 0) round(SM(), y0, y1, 0, mul(smooth(WALL), 0.95)); };
    let y = SIGN; for (const [y0, y1] of BAND) { wall(y, y0); if (n) K.wall(SM(), 0, w0, y0, y1); if (q.k === 'w') K.wall(SM(), w1, len, y0, y1); y = y1; } wall(y, H1);
    for (const [y0, y1] of BAND) {
      const xs: number[] = q.k === 'r' ? [0, len] : n ? Array.from({ length: 15 }, (_, i) => w0 + ((w1 - w0) * [0, 1.6, 2.6, 3.6, 5.4, 6.4, 8.2, 9.2, 11, 12, 13.8, 14.8, 16.6, 17.6, 19.6][i]) / 19.6) : [0, 1.35, 3.6, w1];
      if (L < 2) { stone(WALL, 0.45); K.poly(SM(), [[w0, y1, 0], [w0, y1, D], [w1, y1, D], [w1, y1, 0]], [0, -1, 0]); if (n) K.poly(SM(), [[w0, y0, 0], [w0, y0, D], [w0, y1, D], [w0, y1, 0]], [1, 0, 0]); if (q.k === 'w') K.poly(SM(), [[w1, y0, D], [w1, y0, 0], [w1, y1, 0], [w1, y1, D]], [-1, 0, 0]); }
      // (the round panes are one bent sheet with a curtain drawn behind it)
      if (q.k === 'r') { if (q.s === 0) round('glass', y0, y1, D, T.glassRGB(false, y0 > 8 ? 0.61 : 0.27, R * Math.SQRT1_2, y0 > 8 ? 0.02 : 99, 0)); } else { const e = n ? 0.2 : 0; lights(xs, y0, y1, D, xs.slice(1).map((_x, i) => [0, 0.3, 0, 0.55, 0.12, 0, 0.8][(i * 3 + (y0 > 8 ? 2 : 0)) % 7]), y0 > 8, 'office', 2.6 + e); }
      paint(SILL, 1); K.box(P(), w0, w1, y0 - 0.05, y0 + 0.03, D, 0.05, ['back', 'left', 'right', ...(L === 2 ? ['top', 'bottom'] : [])]); if (L === 2) continue; paint(BRONZE, 1); K.box(P(), w0, w1, y1 - 0.06, y1, D, D + 0.06, ['back', 'left', 'right']);
      if (q.k !== 'r') { xs.forEach((x, i) => { K.box(P(), x - 0.045, x + 0.045, y0, y1, D, D + 0.07, ['back', 'top', 'bottom']); if (xs[i + 1] && xs[i + 1] - x < 1.75) for (const v of [0.34, 0.67]) K.box(P(), x, xs[i + 1], y0 + (y1 - y0) * v - 0.02, y0 + (y1 - y0) * v + 0.02, D, D + 0.05, ['back', 'left', 'right']); 
        // a steel leaf pushed open here and there: hung at its head, its foot out over the street
        if (xs[i + 1] && xs[i + 1] - x < 1.75 && (i * 7 + Math.round(y0)) % 5 < 2) { const u = y0 + (y1 - y0) * 0.36, v = y0 + (y1 - y0) * 0.65, p = x + 0.07, r = xs[i + 1] - 0.07, z = D + 0.04, o = D + 0.3; paint(BRONZE, 1.2); for (const w of [[[p, v, z], [p, u, o]], [[r, v, z], [r, u, o]], [[p, u, o], [r, u, o]], [[p, v, z], [r, v, z]]] as [V3, V3][]) K.bar(P(), w[0], w[1], 0.035); } }); } else if (q.s === 0) K.box(P(), -0.03, 0.06, y0, y1, D, D + 0.07, ['back', 'top', 'bottom']);
    }
    // the parapet's flat metal edge
    paint(ALU, 0.8); K.box(P(), 0, len, H1 - 0.08, H1 + 0.04, -0.3, 0.05, ['back', 'left', 'right', ...(L === 2 ? ['bottom'] : [])]);
    if (n && L < 2) for (const [y0, y1] of BAND) { stone(WALL, 0.5); K.box(SM(), 1.05, 1.95, y0 + 0.1, y1 - 0.15, 0, 0.012, ['back']); pane(1.13, 1.87, y0 + 0.18, y1 - 0.23, 0.02, 0.16, true); paint(BRONZE, 1); K.box(P(), 1.13, 1.87, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, 0.02, 0.05, ['back']); }
    if (L < 2 && q.k !== 'r') for (let i = 0; i < (n ? 9 : 2); i++) { const c = 1 + rnd() * (len - 2), w = 0.5 + rnd() * 1.1, [, y1] = [0, rnd() < 0.5 ? BAND[0][0] : BAND[1][0]]; K.rgb = [0.25 + rnd() * 0.3, w, rnd()]; K.uvMap = (s, v) => [(s - c + w / 2) / w, (y1 - 0.06 - v) / 1.2]; K.wall('streak', c - w / 2, c + w / 2, y1 - 1.26, y1 - 0.06, 0.008); K.rgb = null; K.uvMap = null; }
  }
  // the ground floor: the corner is cut off for the door, under the round wall's flat soffit
  const c0: P2 = [X1 + 2.5, N], c1: P2 = [X1, N + 2.5];
  const ln = face([E, N], c0); stone(WALL, 0.85); const piers: P2[] = [[0, 0.7], [6.6, 7.3], [13.6, 14.3], [20.6, 21.3], [ln - 0.45, ln]]; for (const [a, b] of piers) K.wall(SM(), a, b, -0.8, SIGN);
  const pay = (i: number): P2 => [piers[i][1], piers[i + 1][0]]; for (let i = 0; i < 4; i++) { const [a, b] = pay(i), deli = i > 1, h = 2.85; shop(a, b, h, i === 0 ? a + 1.1 : i === 1 ? b - 1.2 : null, deli ? 6 : i ? 16 : 17, deli ? RED : BRONZE, ALU, deli ? deliRoom : undefined); paint(deli ? CLOTH : [0.08, 0.12, 0.09], 0.95); K.wall(P(), a, b, h, SIGN + 0.05, L === 2 ? 0.01 : -0.02); if (deli) awning(a - 0.05, b + 0.05, h + 0.02, 1.25, CLOTH, RED); pool(a, b); }
  if (L < 2) { paint(RED, 1); letters(K, 'roofkit', 'RESTAURANT', 17.45, 2.96, -0.018, 0.36, 0.02, 2, 0.16); letters(K, 'roofkit', 'DELICATESSEN', (21.3 + ln - 0.45) / 2 - 0.1, 2.98, -0.018, 0.3, 0.02, 2, 0.1); paint([0.5, 0.47, 0.38], 1); letters(K, 'roofkit', 'SHOE REPAIR', 10.45, 2.99, -0.018, 0.3, 0.02, 2, 0.16); letters(K, 'roofkit', 'TAILOR', 3.65, 2.99, -0.018, 0.3, 0.02, 2, 0.2); }
  const lc = face(c0, c1); shop(0.35, lc - 0.35, 2.85, lc / 2, 6, RED, ALU, deliRoom); stone(WALL, 0.8); K.wall(SM(), 0, 0.35, -0.8, SIGN); K.wall(SM(), lc - 0.35, lc, -0.8, SIGN); paint(CLOTH, 0.7); K.wall(P(), 0.35, lc - 0.35, 2.85, SIGN + 0.05, -0.02); if (L < 2) { K.col = [1.5, 0.2, 0.09]; K.grime = 1; letters(K, 'globe', 'Noshman', lc / 2, 3.0, 0.06, 0.4, 0.02, 2, -0.01, YESTERYEAR); K.col = null; } // (the name in red tube over the corner door)

  { const f = K.f, w = (x: number, z: number): V3 => [(x - f.ox) * f.tx + (z - f.oz) * f.tz, SIGN, (x - f.ox) * f.nx + (z - f.oz) * f.nz], rim = outline().filter((q) => q.k === 'r'); paint([0.5, 0.47, 0.4], 0.6); K.poly(P(), [w(...c0), ...rim.map((q) => w(...q.a)), w(...rim[rim.length - 1].b), w(...c1)].reverse(), [0, -1, 0]); }
  const lw = face(c1, [X1, Z1]); stone(WALL, 0.85); K.wall(SM(), 0, 0.35, -0.8, SIGN); K.wall(SM(), lw - 0.4, lw, -0.8, SIGN); shop(0.35, lw - 0.4, 2.85, null, 6, RED, ALU, deliRoom); paint(CLOTH, 0.95); K.wall(P(), 0.35, lw - 0.4, 2.85, SIGN + 0.05, L === 2 ? 0.01 : -0.02); awning(0.3, lw - 0.35, 2.87, 1.25, CLOTH, RED); pool(0.35, lw - 0.4); if (L < 2) { paint(RED, 1); letters(K, 'roofkit', 'DELICATESSEN', lw / 2, 2.98, -0.018, 0.3, 0.02, 2, 0.12); }
  if (L < 2) { const q = outline()[Math.ceil((outline().length - 1) / 2)], l = face(q.a, q.b); paint(INK, 1); pen(K, '281', l / 2, 4.1, 0.012, 0.34, 'roofkit'); }
}

// ---------------------------------------------------------------- No. 279, the metal front
/** floor lines measured off the 1980s photograph (its perspective fitted to evenly spaced sills): the first at 3.85 m, then one every 3.7 m */
function no279() {
  n0 = 279; const len = face([X2, Z1], [X2, Z2]), a = 0.3, b = len - 0.12, w = b - a, D = L === 2 ? 0.01 : -0.2, F = 3.85, st = 3.7;
  stone(WHITE, 0.95); K.wall(SM(), 0, a, -0.8, H2 - 0.2); K.wall(SM(), b, len, -0.8, H2 - 0.2); if (L < 2) { K.poly(SM(), [[a, F, 0], [a, F, D], [a, H2 - 0.9, D], [a, H2 - 0.9, 0]], [1, 0, 0], 0.5); K.poly(SM(), [[b, F, D], [b, F, 0], [b, H2 - 0.9, 0], [b, H2 - 0.9, D]], [-1, 0, 0], 0.5); }
  const cols = [[0, 0.21, 0.47, 0.72, 1], [0, 0.21, 0.47, 0.72, 1], [0, 0.24, 0.7, 1], [0, 0.25, 0.5, 0.75, 1]];
  for (let f = 0; f < 4; f++) {
    const y0 = F + f * st + 0.06, g1 = F + f * st + [2.05, 2.15, 1.95, 1.55][f], y1 = f < 3 ? F + (f + 1) * st + 0.06 : H2 - 0.9, xs = cols[f].map((q) => a + q * w); if (!f) onGlass('SOFTER ON ONE SIDE', a + 1.6, 1.95, 2.6); lights(xs, y0, g1, D + 0.03, [[0.3, 0, 0.12, 0.55], [0, 0.42, 0, 0.1], [0.62, 0.05, 0.3], [0, 0.5, 0.2, 0.9]][f], f === 1, f > 1 ? 'loft' : 'office');
    const stone = f === 0; paint(stone ? [0.3, 0.27, 0.21] : METAL, 1); K.wall(P(), a, b, g1, y1, D + 0.04); if (L === 2) continue;
    // over the second floor a stone-colored band under a molding; higher up, dark metal bands with moldings top and bottom
    if (stone) { K.box('roofkit', a, b, y1 - 0.62, y1 - 0.05, D, D + 0.2, ['back', 'left', 'right'], 1.25, 1.05); K.box('roofkit', a, b, y1 - 0.75, y1 - 0.62, D, D + 0.13, ['back', 'left', 'right'], 1, 0.7); } else { paint(METAL, 1.3); K.box('roofkit', a, b, y1 - 0.2, y1 - 0.02, D, D + 0.22, ['back', 'left', 'right']); K.box('roofkit', a, b, g1 + 0.12, g1 + 0.24, D, D + 0.15, ['back', 'left', 'right']);
      // sheet metal panels, each faded its own way, dust and rain on them, a row of screws at every seam
      const u = g1 + 0.27, v = y1 - 0.23, n = xs.length - 1; for (let i = 0; i < n; i++) { const p = xs[i] + 0.03, q = xs[i + 1] - 0.03, t = 1.15 + rnd() * 0.95, k = rnd(), c: V3 = [((METAL[0] * t) / 0.19) * (1 + k * 0.14), (METAL[1] * t) / 0.15, ((METAL[2] * t) / 0.11) * (1 - k * 0.12)]; K.lit('sash', [[p, u, D + 0.052], [q, u, D + 0.052], [q, v, D + 0.052], [p, v, D + 0.052]], [[-0.03, 0, 1], [0.03, 0, 1], [0.03, 0.02, 1], [-0.03, 0.02, 1]], [mul(c, 1.35), mul(c, 1.2), mul(c, 0.85), mul(c, 0.95)]); if (L === 0) { paint(METAL, 4); for (const x of [p + 0.05, q - 0.05]) for (const y of [u + 0.06, v - 0.06]) K.box('roofkit', x - 0.012, x + 0.012, y - 0.012, y + 0.012, D + 0.05, D + 0.06, ['back']); } }
      for (let i = 0; i < 4; i++) { const w = 0.2 + rnd() * 0.5; run(a + w + rnd() * (b - a - 2 * w), w, y1 - 0.22, 0.4 + rnd() * 0.9, D + 0.056, 0.4); } paint([0.1, 0.095, 0.08], 1); K.wall('roofkit', a, b, y1 - 0.02, y1 - 0.012, D + 0.225); }
    paint(METAL, 1.25); xs.forEach((x, i) => { const t = i === 0 || i === xs.length - 1 ? 0.07 : f < 2 && i === 2 ? 0.04 : 0.075; K.box('roofkit', x - t, x + t, y0, g1 + 0.04, D, D + 0.13, ['back', 'top', 'bottom']); }); K.box('roofkit', a, b, g1 - 0.03, g1 + 0.06, D, D + 0.12, ['back', 'left', 'right']); K.box('roofkit', a, b, y0 - 0.02, y0 + 0.07, D, D + 0.16, ['back', 'left', 'right']);
  }
  // the head: out of the photograph; a plain dark metal cornice, low confidence
  paint(METAL, 1); K.box(P(), -0.02, len + 0.02, H2 - 0.35, H2, -0.2, 0.42, ['back'], 1.1, 0.6); K.box(P(), 0, len, H2 - 0.95, H2 - 0.35, -0.2, 0.12, ['back'], 1, 0.7);
  shop(a, b - 1.85, 2.75, null, 11, METAL, ALU, towels); shop(b - 1.6, b, 2.75, b - 0.8, 0, [0.28, 0.26, 0.22], BRONZE); paint([0.32, 0.3, 0.26], 0.9); K.wall(P(), b - 1.85, b - 1.6, -0.8, 2.75); paint([0.62, 0.6, 0.53], 0.95); K.box(P(), 0.02, len - 0.02, 2.75, F + 0.06, L === 2 ? 0 : -0.2, 0.1, ['back'], 0.62, 0.5); pool(a, b);
  if (L < 2) { litBox(0.06, len - 0.06, 2.8, F + 0.02, 0.1015); sign('FLUFF & NAP TOWELS', len / 2, 3.13, 0.102, 0.36, [0.05, 0.07, 0.13], JOSEFIN, 0.025, 0.1, 'roofkit', [0.36, 0.34, 0.3], len - 1); board(0.02, len - 0.02, 2.75, F + 0.06, 0.1); awning(a, b - 1.9, 2.8, 0.7, [0.55, 0.53, 0.47], [0.2, 0.02, 0.04]); }
}

/** a wall of stone blocks half a meter high, no two of quite the same tone, dirt over them as `w` says (1: clean) */
function blocks(a: number, b: number, y0: number, y1: number, w: (s: number, y: number) => number, d = 0, tint: V3 = WHITE) {
  const H = 0.5, W = 1.1; for (let r = Math.floor(y0 / H); r * H < y1 - 1e-3; r++) { const u = Math.max(y0, r * H), v = Math.min(y1, (r + 1) * H), off = r % 2 ? 0 : W / 2; for (let c = Math.floor((a - off) / W); c * W + off < b - 1e-3; c++) { const p = Math.max(a, c * W + off), q = Math.min(b, (c + 1) * W + off); if (q - p < 1e-3 || v - u < 1e-3) continue; const h = fr1(Math.sin(r * 127.1 + c * 311.7 + a * 7) * 43758.5), t = 0.895 + h * 0.095, warm = (fr1(h * 57) - 0.5) * 0.045, C: V3 = [tint[0] * t * (1 + warm), tint[1] * t, tint[2] * t * (1 - warm)], SC = smooth(C);
      if (L === 2) { const P4: V3[] = [[p, u, d], [q, u, d], [q, v, d], [p, v, d]]; K.lit(LIME, P4, P4.map((): V3 => [0, 0, 1]), P4.map((e) => mul(SC, Math.max(0.28, w(e[0], e[1]))))); continue; }
      // near by: a dressed face, its edges just broken toward a joint 5 mm wide in mortar tone, its tone clouded: the joint is seen by its shadow, never as a line
      const e = 0.0025, z = d + 0.0018, A = [p + (p > a + 1e-3 ? e : 0), u + e, q - (q < b - 1e-3 ? e : 0), v - e] as const, nx = Math.max(1, Math.round((q - p) / 0.28)), cloud = (x: number, y: number) => 1 + 0.05 * Math.sin(x * 7.1 + h * 40 + Math.sin(y * 5.3 + h * 9) * 1.7) + 0.035 * Math.sin(y * 13.7 + x * 3.9 + h * 70), clean = (x: number) => 1 + 0.07 * Math.max(0, Math.sin(x * 3.1 + 1.3) * Math.sin(x * 11.3)), at = (x: number, y: number): V3 => mul(SC, Math.max(0.26, w(x, y) * cloud(x, y) * clean(x)));
      for (let i = 0; i < nx; i++) for (const [y2, y3] of [[A[1], (A[1] + A[3]) / 2], [(A[1] + A[3]) / 2, A[3]]] as P2[]) { const x0 = A[0] + ((A[2] - A[0]) * i) / nx, x1 = A[0] + ((A[2] - A[0]) * (i + 1)) / nx; K.lit('roofkit', [[x0, y2, z], [x1, y2, z], [x1, y3, z], [x0, y3, z]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [at(x0, y2), at(x1, y2), at(x1, y3), at(x0, y3)]); }
      const E4 = (P4: V3[], n: V3, k: number) => K.lit('roofkit', P4, P4.map(() => n), P4.map((o) => mul(SC, Math.max(0.2, w(o[0], o[1])) * (o[2] > d + 0.001 ? k : k * 0.72)))); E4([[p, u, d], [q, u, d], [A[2], A[1], z], [A[0], A[1], z]], [0, -0.7, 0.7], 0.78); E4([[A[0], A[3], z], [A[2], A[3], z], [q, v, d], [p, v, d]], [0, 0.7, 0.7], 1.06); if (A[0] > p) E4([[p, u, d], [A[0], A[1], z], [A[0], A[3], z], [p, v, d]], [-0.7, 0, 0.7], 0.9); if (A[2] < q) E4([[A[2], A[1], z], [q, u, d], [q, v, d], [A[2], A[3], z]], [0.7, 0, 0.7], 0.9);
} }
}

// ---------------------------------------------------------------- No. 277, a white frame round a metal bay
/** floor lines measured the same way: the first sill at 4.2 m, then one every 3.6 m; the frame closes at 18.6 m */
function no277() {
  n0 = 277; const len = face([X2, Z2], [X2, Z3]), s0 = 1.0, s1 = len - 0.95, Y0 = 4.25, st = 3.6, Y1 = 17.1, HEAD = 18.6, D = L === 2 ? 0.01 : -0.7;
  if (L === 2) { paint(WHITE, 0.88); K.wall(LIME, 0, s0, 3.95, Y1); K.wall(LIME, s1, len, 3.95, Y1); K.wall(LIME, s0, s1, 3.95, Y0); K.wall(LIME, 0, len, Y1, HEAD); }
  else { const near = (s: number) => Math.min(Math.abs(s - s0), Math.abs(s - s1)), w = (s: number, y: number) => 0.97 - 0.46 * Math.exp(-(HEAD - 0.4 - y) / 0.7) - 0.34 * Math.exp(-near(s) / 0.2) - 0.3 * Math.exp(-(y - 4.0) / 0.45) - 0.05 * Math.sin(y * 0.55 + s) - 0.12 * Math.max(0, 1 - y / 14); blocks(0, s0, 3.95, Y1, w); blocks(s1, len, 3.95, Y1, w); blocks(s0, s1, 3.95, Y0, w); blocks(0, len, Y1, HEAD, w); }
  if (L < 2) {
    stone(WHITE, 1); K.poly(SM(), [[s0, Y0, 0], [s0, Y0, D], [s0, Y1, D], [s0, Y1, 0]], [1, 0, 0], [0.8, 0.45, 0.45, 0.8]); K.poly(SM(), [[s1, Y0, D], [s1, Y0, 0], [s1, Y1, 0], [s1, Y1, D]], [-1, 0, 0], [0.45, 0.8, 0.8, 0.45]); K.poly(SM(), [[s0, Y1, 0], [s0, Y1, D], [s1, Y1, D], [s1, Y1, 0]], [0, -1, 0], 0.4);
    // the frame is three plain steps, the outermost turning into the ledge at its head
    for (const [e, d] of [[0.66, 0.1], [0.34, 0.06]] as P2[]) { stone(WHITE, 1); K.box(SM(), s0 - e, s0 - e + 0.2, Y0, Y1 + e, 0, d, ['back', 'bottom'], 1, 1); K.box(SM(), s1 + e - 0.2, s1 + e, Y0, Y1 + e, 0, d, ['back', 'bottom'], 1, 1); K.box(SM(), s0 - e + 0.2, s1 + e - 0.2, Y1 + e - 0.2, Y1 + e, 0, d, ['back', 'left', 'right'], 1, 0.7); }
    K.box(SM(), -0.02, len + 0.02, HEAD - 0.4, HEAD, 0, 0.24, ['back'], 1, 0.6); K.box(SM(), len / 2 - 0.2, len / 2 + 0.2, HEAD - 0.66, HEAD - 0.06, 0, 0.32, ['back'], 1, 0.7); // (a boss at the middle of the ledge)
    // the molding breaks at every course; soot lies under the keystone, along the inner frame and below the sill
    paint(smooth(WHITE), 0.55); for (const [e, d] of [[0.66, 0.1], [0.34, 0.06]] as P2[]) for (let y = 4.5 + (e > 0.5 ? 0 : 0.5); y < Y1; y += 1) for (const x of [s0 - e, s1 + e - 0.2]) K.wall(SM(), x, x + 0.2, y - 0.006, y + 0.006, d + 0.002);
    for (const [c, w, y, h, k] of [[len / 2, 1.1, HEAD - 0.62, 0.62, 0.5], [s0 - 0.07, 0.16, Y1 + 0.1, 4.2, 0.42], [s1 + 0.07, 0.16, Y1 + 0.1, 5.0, 0.42], [s0 - 0.42, 0.14, Y1 + 0.3, 3.2, 0.3], [s1 + 0.42, 0.14, Y1 + 0.3, 2.6, 0.3], [s0 - 0.05, 0.3, 6.4, 2.1, 0.34], [s1 + 0.05, 0.3, 5.9, 1.6, 0.34]]) run(c, w, y, h, 0.012, k);
    // rain runs: from under the ledge down both piers, from the frame's head, and below the lowest sill
    for (const [p, q] of [[0.05, 0.62], [len - 0.6, len - 0.05]] as P2[]) for (let i = 0; i < 4; i++) { const w = 0.16 + rnd() * 0.3, c = p + w / 2 + rnd() * (q - p - w), y = i < 2 ? HEAD - 0.42 : 6 + rnd() * 9; run(c, w, y, 1.6 + rnd() * 3, 0.007, 0.4 + rnd() * 0.3); } for (let i = 0; i < 5; i++) { const w = 0.3 + rnd() * 0.6; run(0.8 + rnd() * (len - 1.6), w, HEAD - 0.42, 0.5 + rnd() * 0.45, 0.007, 0.3 + rnd() * 0.2); }
  }
  const base = K.f;
  if (L === 2) for (let f = 0; f < 4; f++) { const y0 = Y0 + f * st, g1 = y0 + 2.08, y1 = f < 3 ? y0 + st : Y1; for (let j = 0; j < 3; j++) pane(s0 + ((s1 - s0) * j) / 3, s0 + ((s1 - s0) * (j + 1)) / 3, y0, g1, 0.012, 0.18); paint(METAL, 1); K.wall(P(), s0, s1, g1, y1, 0.012); }
  else { // the bay in plan: a flat middle, and at each side a bent wing that runs back into the frame
    const F0 = -0.08, W0 = 1.3, n = L ? 4 : 8, wing = Array.from({ length: n + 1 }, (_, i): P2 => { const t = i / n, a = (t * Math.PI) / 2; return [W0 * (0.45 * t + 0.55 * (1 - Math.cos(a))), D + (F0 - D) * (0.45 * t + 0.55 * Math.sin(a))]; }), left = wing.map(([x, d]): P2 => [s0 + x, d]), right = wing.map(([x, d]): P2 => [s1 - x, d]).reverse(), runs: P2[][] = [left, [left[n], right[0]], right];
    // how far a ledge steps out at each point of the plan: mitered where the wings meet the middle, so no gap opens at the corners
    const outward = new Map<P2, P2>(), all = [...left, ...right]; all.forEach((q, i) => { const u = all[Math.max(0, i - 1)], v = all[Math.min(all.length - 1, i + 1)], one = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, A = one(i ? u : q, i ? q : v), B = one(i < all.length - 1 ? q : u, i < all.length - 1 ? v : q), g = 1 + A[0] * B[0] + A[1] * B[1]; outward.set(q, [(A[0] + B[0]) / g, (A[1] + B[1]) / g]); });
    /** one bent sheet from y0 to y1, `o` out of the bay's face, shaded as a smooth curve; a pane gets its own coordinates */
    const sheet = (m: MatKey, Q: P2[], y0: number, y1: number, o: number, c: V3, top = 1) => { const a = Q[0], b = Q[Q.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ey: P2 = [-ex[1], ex[0]], mx: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k0 = K.f; // (local: s along the chord, d out of it)
      K.f = { ...k0, ox: k0.ox + k0.tx * mx[0] + k0.nx * mx[1], oz: k0.oz + k0.tz * mx[0] + k0.nz * mx[1], oy: k0.oy + y0, tx: k0.tx * ex[0] + k0.nx * ex[1], tz: k0.tz * ex[0] + k0.nz * ex[1], nx: k0.tx * ey[0] + k0.nx * ey[1], nz: k0.tz * ey[0] + k0.nz * ey[1] };
      const nn = Q.map((_, i): P2 => { const u = Q[Math.max(0, i - 1)], v = Q[Math.min(Q.length - 1, i + 1)], q = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / q, (v[0] - u[0]) / q]; }), at = (i: number, y: number): V3 => { const w = outward.get(Q[i])!, x = Q[i][0] + w[0] * o - mx[0], z = Q[i][1] + w[1] * o - mx[1]; return [x * ex[0] + z * ex[1], y, x * ey[0] + z * ey[1]]; }, no = (i: number): V3 => [nn[i][0] * ex[0] + nn[i][1] * ex[1], 0, nn[i][0] * ey[0] + nn[i][1] * ey[1]];
      for (let i = 0; i + 1 < Q.length; i++) K.lit(m, [at(i, 0), at(i + 1, 0), at(i + 1, y1 - y0), at(i, y1 - y0)], /glass/.test(m) ? [old(no(i), i, y0), old(no(i + 1), i + 1, y0), old(no(i + 1), i + 1, y1), old(no(i), i, y1)] : [no(i), no(i + 1), no(i + 1), no(i)], [c, c, mul(c, top), mul(c, top)]); K.f = k0; };
    const old = (n: V3, i: number, j: number): V3 => { const q = (k: number) => (fr1(Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 43758.5) - 0.5) * 0.05; return [n[0] + q(1), n[1] + q(2), n[2]]; };
    /** a ledge along the whole bay: its face, its top and its underside */
    const ledge = (y0: number, y1: number, o: number, c: V3, g = 1) => { for (const Q of runs) { sheet('sash', Q, y0, y1, o, mul(c, g), 1.25); for (const [y, s] of [[y0, -1], [y1, 1]]) for (let i = 0; i + 1 < Q.length; i++) { const e = (q: P2): P2 => { const w = outward.get(q)!; return [q[0] + w[0] * o, q[1] + w[1] * o]; }, p = e(Q[i]), q = e(Q[i + 1]), A: V3[] = [[Q[i][0], y, Q[i][1]], [Q[i + 1][0], y, Q[i + 1][1]], [q[0], y, q[1]], [p[0], y, p[1]]]; paint(s > 0 ? [c[0] * 0.6 + DUST[0] * 0.4, c[1] * 0.6 + DUST[1] * 0.4, c[2] * 0.6 + DUST[2] * 0.4] : c, s > 0 ? 1 : 0.35); K.poly('sash', s > 0 ? [...A].reverse() : A, [0, s, 0]); } } };
    const worn = (f: number, i: number): V3 => { const t = 0.85 + fr1(Math.sin(f * 37.7 + i * 91.3) * 4375.5) * 0.5; return [(METAL[0] * t * 1.25) / 0.19, (METAL[1] * t * 1.32) / 0.15, (METAL[2] * t * 1.25) / 0.11]; }, DUST: V3 = [0.42, 0.47, 0.5]; // (old green-black paint with a little gloss left, each piece faded its own way; dust on what lies flat)
    // as photographed: pale shades drawn in the wings, stock on shelves in one wide window, a shade in the next
    const hang: (number | 'stock')[][] = [[0, 'stock', 0.12], [0.94, 0.9, 0.4], [0.93, 'stock', 0.62], [0.9, 0.35, 0.95]];
    for (let f = 0; f < 4; f++) {
      const y0 = Y0 + f * st, g1 = y0 + (f ? 2.02 : 2.3), y1 = f < 3 ? y0 + st : Y1, B = y1 - g1; // (window to story on the photograph: 0.55, the lowest 0.61)
      runs.forEach((Q, r) => { const h = hang[f][r], l = Math.hypot(Q[Q.length - 1][0] - Q[0][0], Q[Q.length - 1][1] - Q[0][1]); if (h === 'stock') { stock(Q[0][0], Q[Q.length - 1][0], y0, g1, Q[0][1], f); return; } const dr = h as number; if (L < 2) { const c = T.shopRGB(true, 0.05 + rnd() * 0.9, l / 2, 11, g1 - y0); c[0] = Math.min(0.99, c[0]) + CLEAR; if (dr > 0.03) { const P = Q.map(([x, z]): P2 => [x, z - 0.07]), t = 0.85 + rnd() * 0.2; for (const p of [...Q]) outward.has(p) || outward.set(p, [0, 1]); P.forEach((p, i) => outward.set(p, outward.get(Q[i])!)); sheet('roofkit', P, g1 - (g1 - y0) * Math.min(0.97, dr), g1, 0, mul([[0.6, 0.55, 0.44], [0.64, 0.63, 0.58], [0.5, 0.47, 0.38]][(f + r) % 3] as V3, t), 1.05); } sheet('clearglass', Q, y0, g1, 0, c); } });
      if (L < 2) for (const [y, q] of [[y0 - 0.02, 1], [g1 + 0.03, -1]]) { const A: V3[] = [[s0, y, D - 0.06], ...all.map(([x, z]): V3 => [x, y, z]), [s1, y, D - 0.06]]; paint([0.3, 0.28, 0.24], q > 0 ? 0.8 : 0.6); K.poly('roofkit', q > 0 ? A : [...A].reverse(), [0, q, 0]); } // (the bay's own floor and ceiling)
      if (L < 2 && hang[f][1] !== 'stock') { const z = D - 0.02; room(s0 + 0.02, s1 - 0.02, y0, g1, z, 2.6, f === 3, 'office'); } else if (L < 2) for (const [p, q] of [[s0 + 0.02, left[n][0] - 0.02], [right[0][0] + 0.02, s1 - 0.02]] as P2[]) { room(p, q, y0, g1, D - 0.02, 1.4, false, 'flat'); }
      runs.forEach((Q, r) => sheet('sash', Q, g1, y1, 0.03, worn(f, r), 0.7)); // the band, darker under the sill above
      ledge(g1 - 0.05, g1 + 0.13, 0.17, worn(f, 5)); ledge(g1 + 0.13, g1 + 0.2, 0.1, worn(f, 6)); if (f < 3) { ledge(g1 + B * 0.45, g1 + B * 0.45 + 0.06, 0.075, worn(f, 7)); ledge(g1 + B * 0.62, g1 + B * 0.62 + 0.05, 0.065, worn(f, 8)); ledge(y1 - 0.2, y1 - 0.07, 0.13, worn(f, 9)); }
      ledge(y0 - 0.07, y0 + 0.07, 0.21, worn(f, 10)); // the sill
      // thick frames: a post at each corner of the bay, a thin inner frame round every pane
      for (const [q, e] of [[left[0], 0.05], [left[n], 0], [right[0], 0], [right[n], -0.05]] as [P2, number][]) { paint(worn(f, 11), 1.1); K.box('sash', q[0] + e - 0.075, q[0] + e + 0.075, y0 + 0.05, g1, q[1] - 0.02, q[1] + 0.13, ['back', 'top', 'bottom']); paint(worn(f, 12), 1.5); K.box('sash', q[0] + e - 0.03, q[0] + e + 0.03, y0 + 0.05, g1, q[1] + 0.13, q[1] + 0.16, ['back', 'top', 'bottom']); }
      for (const Q of runs) { sheet('sash', Q, y0 + 0.07, y0 + 0.14, 0.035, worn(f, 13)); sheet('sash', Q, g1 - 0.13, g1 - 0.05, 0.035, worn(f, 14), 0.4); }
      for (const q of [left[n], right[0]]) { paint(worn(f, 11), 0.85); K.box('sash', q[0] - 0.05, q[0] + 0.05, g1, y1, q[1] - 0.05, q[1] + 0.045, ['back', 'top', 'bottom']); }
      // rust runs from the ends of the ledges
      for (let i = 0; i < 3; i++) { const w = 0.1 + rnd() * 0.2; run(left[n][0] + 0.3 + rnd() * (right[0][0] - left[n][0] - 0.6), w, y0 - 0.1, 0.4 + rnd() * 0.7, F0 + 0.036, 0.35); }
    }
    ledge(Y1 - 0.12, Y1, 0.1, worn(4, 1));
  }
  K.f = base; if (L < 2) { paint(METAL, 0.8); K.poly('roofkit', [[s0, Y0 + 0.01, 0], [s1, Y0 + 0.01, 0], [s1, Y0 + 0.01, D], [s0, Y0 + 0.01, D]], [0, 1, 0]); K.box('roofkit', s0 - 0.02, s1 + 0.02, 4.05, Y0 + 0.02, 0, 0.13, ['back', 'bottom']); }
  // the top floor, set back over the ledge: three plain windows in a pale wall under a smooth panel
  paint([0.2, 0.19, 0.17], 0.7); K.poly(P(), [[0, HEAD, 0.05], [len, HEAD, 0.05], [len, HEAD, -BACK - 0.05], [0, HEAD, -BACK - 0.05]], [0, 1, 0]); K.f = { ...base, ox: base.ox - base.nx * BACK, oz: base.oz - base.nz * BACK };
  const t0 = 18.78, t1 = 21.95, PALE: V3 = [0.72, 0.78, 0.82]; paint(PALE, 0.95); const hs = [[0.42, 1.85], [2.2, 4.75], [5.1, 6.7]].map(([p, q]) => ({ s0: p, s1: q, y0: t0, y1: t1, arch: false }));
  if (L === 2) { K.wall(LIME, 0, len, HEAD, H3); for (const h of hs) pane(h.s0, h.s1, h.y0, h.y1, 0.015); } else { T.wallWithHoles(K, LIME, 0, len, HEAD, H3, hs); for (const h of hs) { const d = -0.22; paint(PALE, 0.6); K.poly(LIME, [[h.s0, t0, 0], [h.s0, t0, d], [h.s0, t1, d], [h.s0, t1, 0]], [1, 0, 0]); K.poly(LIME, [[h.s1, t0, d], [h.s1, t0, 0], [h.s1, t1, 0], [h.s1, t1, d]], [-1, 0, 0]); K.poly(LIME, [[h.s0, t1, 0], [h.s0, t1, d], [h.s1, t1, d], [h.s1, t1, 0]], [0, -1, 0]); K.poly(LIME, [[h.s0, t0, d], [h.s0, t0, 0], [h.s1, t0, 0], [h.s1, t0, d]], [0, 1, 0]); lights([h.s0, h.s1], t0, t1, d + 0.02, [[0, 0, 0.35][hs.indexOf(h)]], hs.indexOf(h) === 1, 'office', 3.2); } paint(ALU, 0.8); K.box('roofkit', 0, len, H3 - 0.06, H3 + 0.05, -0.3, 0.06, []); paint(PALE, 0.8); K.box(LIME, 0, len, t1 + 0.42, t1 + 0.5, 0, 0.05, ['back']); }
  K.f = base; arcade(len); pool(0.4, len - 0.4); if (L < 2) underfoot(len);
}
/** On the sidewalk before 277: a cellar hatch of two steel leaves, a fire standpipe out of the wall, trodden gum, dust along the wall. All of it follows the slope */
function underfoot(len: number) {
  const lay = (s: number, d: number, up: number): V3 => { const p = K.w(s, 0, d), g = T.groundAt(p[0], p[2]); return [s, (g === null ? 0 : g + 0.15 - p[1]) + up, d]; }, flat = (a: number, b: number, d0: number, d1: number, up: number, c: V3, g = 1, m: MatKey = 'roofkit') => { paint(c, g); K.poly(m, [lay(a, d1, up), lay(b, d1, up), lay(b, d0, up), lay(a, d0, up)], [0, 1, 0]); };
  // the hatch: a frame, two leaves with raised ribs, a ring in each
  const h0 = 3.3, h1 = 4.95; flat(h0 - 0.08, h1 + 0.08, 0.32, 1.72, 0.008, [0.1, 0.095, 0.085]); for (const [a, b] of [[h0, (h0 + h1) / 2 - 0.008], [(h0 + h1) / 2 + 0.008, h1]] as P2[]) { flat(a, b, 0.4, 1.64, 0.013, [0.2, 0.19, 0.175], 0.9 + rnd() * 0.25); for (let d = 0.5; d < 1.6; d += 0.11) flat(a + 0.05, b - 0.05, d, d + 0.03, 0.016, [0.3, 0.285, 0.26]); flat((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 0.98, 1.07, 0.018, [0.06, 0.055, 0.05]); }
  // the standpipe: a plate, a short pipe, two capped mouths of worn brass
  const x = len - 0.2, y = lay(x, 0.2, 0)[1] + 0.72; paint([0.3, 0.22, 0.09], 1); K.box('bronze', x - 0.13, x + 0.13, y - 0.1, y + 0.1, 0, 0.025, ['back']); K.bar('bronze', [x, y, 0.02], [x, y - 0.02, 0.17], 0.09); for (const q of [-1, 1]) { K.bar('bronze', [x, y - 0.02, 0.16], [x + q * 0.09, y - 0.06, 0.26], 0.075); paint([0.36, 0.05, 0.035], 1); K.bar('roofkit', [x + q * 0.088, y - 0.058, 0.255], [x + q * 0.105, y - 0.066, 0.285], 0.088); paint([0.3, 0.22, 0.09], 1); }
  // gum, thickest at the doors; dust and grit in the angle of the wall
  for (let i = 0; i < 70; i++) { const s = i % 3 ? rnd() * len : 0.83 + (rnd() - 0.5) * 1.6, d = 0.3 + rnd() * 3.2, r = 0.012 + rnd() * 0.018, n = 6; if (s > h0 - 0.1 && s < h1 + 0.1 && d < 1.8) continue; paint([0.05, 0.047, 0.044], 0.8 + rnd() * 0.9); K.poly('roofkit', Array.from({ length: n }, (_, k) => { const t = -(k / n) * 6.2832; return lay(s + Math.cos(t) * r * (1 + 0.3 * Math.sin(i)), d + Math.sin(t) * r, 0.005); }), [0, 1, 0]); }
  for (let i = 0; i < 26; i++) { const a = rnd() * (len - 0.5), w = 0.12 + rnd() * 0.5; flat(a, a + w, 0.005, 0.03 + rnd() * 0.05, 0.004, [0.16, 0.145, 0.12], 0.7 + rnd() * 0.5); }
}
/** how far 277's top floor stands back */
const BACK = 1.2;
/** 277's ground floor: a cream front with four round arches, the sign on the band over them */
function arcade(len: number) {
  const CREAM: V3 = [1.12, 1.03, 0.86], DARK: V3 = [0.05, 0.04, 0.032], n = 4, C0 = 0.83, w = 1.645, r = 0.62, y1 = 2.24, f = pave(C0), D = -0.34, top = y1 + r, H = 3.95, g = f + 0.02;
  const hs = Array.from({ length: n }, (_, i) => { const c = C0 + i * w; return { s0: c - r, s1: c + r, y0: i ? g + 0.14 : g, y1, arch: true }; });
  if (L === 2) { paint(CREAM, 0.9); K.wall(LIME, 0, len, -0.8, H); hs.forEach((h) => goods(h.s0, h.s1, 0.3, top - 0.12, 0.015, 5, 0.4, len / 2, len / 2)); return; }
  // the wall, dirtier toward the sidewalk where a hundred years of mops and shoulders have been
  { const low = [0, ...hs.flatMap((h) => [h.s0, h.s1]), len], hs2 = hs.map((h) => ({ ...h, y0: y1 - 0.01 })), Y2 = 3.0, w = (_s: number, y: number) => 0.9 - 0.42 * Math.exp(-(H - 0.1 - y) / 0.13) - 0.12 * Math.exp(-(H - 0.1 - y) / 0.5);
    for (let i = 0; i < low.length; i += 2) blocks(low[i], low[i + 1], 0.95, y1 - 0.01, (_s, y) => 0.66 + 0.2 * ((y - 0.95) / 1.3), 0, CREAM); stone(CREAM, 0.88); T.wallWithHoles(K, SM(), 0, len, y1 - 0.01, Y2, hs2); joints(0, len, y1, Y2, CREAM, 0, (s, y) => hs.every((h) => Math.hypot(s - (h.s0 + h.s1) / 2, y - y1) > r + 0.03)); blocks(0, len, Y2, H, w, 0, CREAM); } const foot = [0, ...hs.flatMap((h) => [h.s0, h.s1]), len]; for (let i = 0; i < foot.length; i += 2) blocks(foot[i], foot[i + 1], -0.8, 0.95, (_s, y) => 0.3 + 0.36 * Math.max(0, Math.min(1, (y - f) / 0.95)) ** 0.6, 0, CREAM); hs.slice(1).forEach((h) => { stone(CREAM, 0.5); K.wall(SM(), h.s0, h.s1, -0.8, h.y0); }); { const h = hs[0]; paint([0.2, 0.19, 0.17], 0.8); K.wall('roofkit', h.s0, h.s1, -0.8, h.y0); }
  for (let i = 0; i < 9; i++) { const c = 0.2 + rnd() * (len - 0.4), q = 0.12 + rnd() * 0.3; run(c, q, H - 0.12, 0.35 + rnd() * 0.6, 0.007, 0.3 + rnd() * 0.2); }
  hs.forEach((h, i) => { const c = (h.s0 + h.s1) / 2, N = L ? 10 : 18, arc = (R: number, d: number): V3[] => Array.from({ length: N + 1 }, (_, q) => { const t = Math.PI * (1 - q / N); return [c + R * Math.cos(t), y1 + R * Math.sin(t), d]; });
    stone(CREAM, 0.62); K.poly(SM(), [[h.s0, h.y0, 0], [h.s0, h.y0, D], [h.s0, y1, D], [h.s0, y1, 0]], [1, 0, 0]); K.poly(SM(), [[h.s1, h.y0, D], [h.s1, h.y0, 0], [h.s1, y1, 0], [h.s1, y1, D]], [-1, 0, 0]); K.poly(SM(), [[h.s0, h.y0, D], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, D]], [0, 1, 0]); K.strip(SM(), arc(r, 0), arc(r, D), true);
    // glass: one clear sheet below, the fan above; what is for sale stands behind it
    const see = T.shopRGB(true, 0.42, r, 5, y1); see[0] += CLEAR; const y0 = i ? h.y0 : g; K.rgb = see; K.uvMap = (s, y) => [s - c, y - y0]; if (i) K.wall('clearglass', h.s0, h.s1, y0, y1, D + 0.02); else K.wall('clearglass', h.s0, h.s1, g + 0.4, y1, D + 0.02); const A = arc(r, D + 0.02); K.strip('clearglass', A.map((p) => [p[0], y1, p[2]] as V3), A); K.rgb = null; K.uvMap = null;
    // a thin dark frame and nothing across it: in the photograph of the 1980s the arches are open mouths full of goods (their size, 1.25 m, and their spacing, 1.63 m, measured there)
    paint(DARK, 1.2); K.strip('roofkit', arc(r - 0.04, D + 0.07), arc(r, D + 0.07)); K.strip('roofkit', arc(r - 0.04, D + 0.02), arc(r - 0.04, D + 0.07), true); for (const [a, b] of [[h.s0, h.s0 + 0.04], [h.s1 - 0.04, h.s1]]) K.box('roofkit', a, b, y0, y1, D + 0.02, D + 0.1, ['back']); if (i) K.box('roofkit', h.s0, h.s1, y0, y0 + 0.06, D + 0.02, D + 0.08, ['back']); else K.box('roofkit', h.s0, h.s1, y1 - 0.05, y1 + 0.03, D + 0.02, D + 0.1, ['back']);
    if (!i) { paint(DARK, 1.3); K.box('roofkit', h.s0 + 0.08, h.s1 - 0.08, g, g + 0.4, D + 0.02, D + 0.09, ['back']); K.box('roofkit', c - 0.02, c + 0.02, g + 0.4, y1, D + 0.02, D + 0.08, ['back']); paint([0.45, 0.33, 0.15], 1.1); K.bar('roofkit', [h.s1 - 0.17, 0.95 + g, D + 0.16], [h.s1 - 0.17, 1.4 + g, D + 0.16], 0.035); }
    display(c, i, h.y0, y1, D, r); });
  paint(BRONZE, 0.9); K.box('roofkit', -0.02, len + 0.02, H - 0.1, H + 0.12, 0, 0.3, ['back'], 1, 0.6); sign('SALAD FORKS ONLY', len / 2, 3.09, 0.01, 0.36, [0.13, 0.014, 0.04], FEDERO, 0.02, 0.09, 'roofkit', [0.27, 0.23, 0.17], len - 1.2); onGlass('KNIVES IN THE BACK', (hs[3].s0 + hs[3].s1) / 2 + 0.06, 1.8, 1.0, D + 0.035, 0.062, [0.17, 0.025, 0.03]); onGlass('OF THE SHOP', (hs[3].s0 + hs[3].s1) / 2 + 0.06, 1.705, 1.0, D + 0.035, 0.062, [0.17, 0.025, 0.03]); // (measured: midway between the ledge and the arches, which nearly touch it)

}
/** things that stand in a lit window, their light in their colors (lamp glass: quiet by day, glowing after dusk). glow(y): how bright it is at that height */
export function lamplit(glow: (y: number) => number) {
  const G: MatKey = 'globe', q = (P4: V3[], nn: V3, col: (p: V3) => V3) => K.lit(G, P4, P4.map(() => nn), P4.map(col));
  const solid = (x0: number, x1: number, u: number, v: number, d0: number, d1: number, col: V3) => { const k = glow(v); q([[x0, u, d1], [x1, u, d1], [x1, v, d1], [x0, v, d1]], [0, 0, 1], () => mul(col, k * 0.85)); if (L === 0 || v < 2.1) q([[x0, v, d1], [x1, v, d1], [x1, v, d0], [x0, v, d0]], [0, 1, 0], () => mul(col, k * 1.25)); /* (nobody looks down on a shelf over his head) */ if (L && x1 - x0 < 0.1) return; /* (a can's or a card's flank, on High) */ q([[x0, u, d0], [x0, u, d1], [x0, v, d1], [x0, v, d0]], [-1, 0, 0], () => mul(col, k * 0.55)); q([[x1, u, d1], [x1, u, d0], [x1, v, d0], [x1, v, d1]], [1, 0, 0], () => mul(col, k * 0.55)); };
  /** a turned or cast form: rings of radius r at points along a line */
  const form = (R0: [number, number, number, number][], col: V3, sides = L ? (Math.max(...R0.map((e) => e[3])) < 0.07 ? 4 : Math.max(...R0.map((e) => e[3])) < 0.12 ? 5 : 6) : 14) => { const R = L && R0.length > 5 ? R0.filter((e, k) => !k || k === R0.length - 1 || (e[3] - R0[k - 1][3]) * (e[3] - R0[k + 1][3]) >= 0 || Math.abs(2 * e[3] - R0[k - 1][3] - R0[k + 1][3]) > 0.2 * e[3]) : R0; /* (on High a turned or cast thing keeps its waists, bulges and sharp bends; rings on a nearly straight run go) */ const at = (k: number, j: number) => { const [x, y, z, e] = R[k], t = (j / sides) * 6.2832; return { p: [x + Math.cos(t) * e, y, z + Math.sin(t) * e] as V3, n: [Math.cos(t), 0.12, Math.sin(t)] as V3 }; }; for (let k = 0; k + 1 < R.length; k++) for (let j = 0; j < sides; j++) { if (Math.sin(((j + 0.5) / sides) * 6.2832) < -0.35) continue; /* (its back is never seen from the street) */ const A = [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)]; K.lit(G, A.map((e) => e.p), A.map((e) => e.n), A.map((e) => mul(col, glow(e.p[1]) * (0.5 + 0.35 * e.n[2] + 0.28 * Math.max(0, e.n[0]))))); } };
  return { q, solid, form };
}
/** a stockroom behind one clear sheet: steel shelves with cartons and bolts of cloth, lit by the ceiling */
function stock(a: number, b: number, y0: number, y1: number, d: number, f = 1) { indoors(d, () => stock0(a, b, y0, y1, d, f)); }
function stock0(a: number, b: number, y0: number, y1: number, d: number, f = 1) {
  const back = d - 1.1, G: MatKey = 'globe', q = (P4: V3[], n: V3, c: V3) => K.lit(G, P4, P4.map(() => n), P4.map(() => c)), C: V3[] = [[0.42, 0.33, 0.2], [0.5, 0.45, 0.35], [0.33, 0.24, 0.14], [0.46, 0.44, 0.4], [0.2, 0.24, 0.28], [0.36, 0.14, 0.11]]; const see = T.shopRGB(true, 0.42, (b - a) / 2, 11, y1 - y0); see[0] += CLEAR; K.rgb = see; K.uvMap = (s, y) => [s - (a + b) / 2, y - y0]; K.wall('clearglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null;
  q([[a, y0, back], [b, y0, back], [b, y1, back], [a, y1, back]], [0, 0, 1], [0.2, 0.19, 0.16]); q([[a, y0, d - 0.02], [a, y0, back], [a, y1, back], [a, y1, d - 0.02]], [1, 0, 0], [0.13, 0.125, 0.11]); q([[b, y0, back], [b, y0, d - 0.02], [b, y1, d - 0.02], [b, y1, back]], [-1, 0, 0], [0.13, 0.125, 0.11]); q([[a, y1, back], [b, y1, back], [b, y1, d - 0.02], [a, y1, d - 0.02]], [0, -1, 0], [0.3, 0.29, 0.26]); q([[a, y0 + 0.01, d - 0.02], [b, y0 + 0.01, d - 0.02], [b, y0 + 0.01, back], [a, y0 + 0.01, back]], [0, 1, 0], [0.08, 0.07, 0.06]);
  if (!f) { // the showroom over the shop: a table with goods laid out, two lamps, a dress form at each side
    const { solid, form } = lamplit((y) => 0.6 + 0.4 * ((y - y0) / (y1 - y0))), m = (a + b) / 2; for (const s of [-1, 1]) { q([[m + s * 0.8 - 0.35, y0 + 1.45, back + 0.01], [m + s * 0.8 + 0.35, y0 + 1.45, back + 0.01], [m + s * 0.8 + 0.35, y0 + 2.05, back + 0.01], [m + s * 0.8 - 0.35, y0 + 2.05, back + 0.01]], [0, 0, 1], [0.5, 0.42, 0.26]); form([[m + s * 1.0, y0 + 0.02, d - 0.6, 0.1], [m + s * 1.0, y0 + 0.05, d - 0.6, 0.025], [m + s * 1.0, y0 + 0.5, d - 0.6, 0.025], [m + s * 1.0, y0 + 0.52, d - 0.6, 0.17], [m + s * 1.0, y0 + 0.72, d - 0.6, 0.12], [m + s * 1.0, y0 + 0.98, d - 0.6, 0.18], [m + s * 1.0, y0 + 1.12, d - 0.6, 0.07], [m + s * 1.0, y0 + 1.2, d - 0.6, 0.05]], s < 0 ? [0.5, 0.36, 0.2] : [0.36, 0.09, 0.08], 14); const dome = (e: [number, number][], c: V3) => form(e.map(([y, w]): [number, number, number, number] => [m + s * 0.38, y1 - y, d - 0.7, w]), c, 14); dome([[0.52, 0.19], [0.47, 0.18], [0.41, 0.145], [0.37, 0.09], [0.35, 0.035], [0.31, 0.03]], [0.3, 0.34, 0.27]); dome([[0.31, 0.007], [0, 0.007]], [0.06, 0.06, 0.06]); dome([[0.365, 0.03], [0.42, 0.135], [0.515, 0.185]], [1.1, 0.95, 0.62]); /* its lit inside, seen from the street */ dome([[0.545, 0.01], [0.535, 0.05], [0.49, 0.06]], [2.4, 2.0, 1.3]); }
    solid(m - 0.62, m + 0.62, y0 + 0.62, y0 + 0.68, d - 0.95, d - 0.3, [0.3, 0.17, 0.09]); for (let i = 0; i < 5; i++) solid(m - 0.55 + i * 0.23, m - 0.37 + i * 0.23, y0 + 0.68, y0 + 0.74 + (i % 3) * 0.05, d - 0.8, d - 0.45, C[i]); for (const e of [-0.55, 0.55]) solid(m + e - 0.03, m + e + 0.03, y0, y0 + 0.62, d - 0.4, d - 0.34, [0.2, 0.11, 0.06]); return; }
  for (const [i, u] of [0.05, 0.66, 1.27].entries()) { const y = y0 + u, z1 = back + 0.62; q([[a, y - 0.04, z1], [b, y - 0.04, z1], [b, y, z1], [a, y, z1]], [0, 0, 1], [0.1, 0.11, 0.1]); let x = a + 0.06; for (let j = 0; x < b - 0.3; j++) { const w = 0.24 + fr1(Math.sin(i * 17 + j * 5.7) * 913.7) * 0.34, h = 0.2 + fr1(Math.sin(i * 5 + j * 9.1) * 517.3) * 0.3, e = Math.min(b - 0.05, x + w), c = C[(i * 2 + j) % 6], z = z1 - 0.03 - fr1(j * 0.37 + i * 0.21) * 0.1; if (fr1(Math.sin(j * 3.3 + i) * 77.7) > 0.14) { q([[x, y, z], [e, y, z], [e, y + h, z], [x, y + h, z]], [0, 0, 1], c); q([[x, y + h, z], [e, y + h, z], [e, y + h, z - 0.4], [x, y + h, z - 0.4]], [0, 1, 0], mul(c, 1.4)); if (w > 0.4) q([[x + w * 0.3, y + h * 0.35, z + 0.003], [x + w * 0.7, y + h * 0.35, z + 0.003], [x + w * 0.7, y + h * 0.65, z + 0.003], [x + w * 0.3, y + h * 0.65, z + 0.003]], [0, 0, 1], [0.62, 0.6, 0.52]); } x = e + 0.03; } }
}
/** What stands in the window of a cutlery shop, 1974 (SALAD FORKS ONLY): silver plate on boards covered in cloth, open chests, flat boxes on glass shelves, the knives in the back.
 *  Lit by its own strip light: the light is in the colors (lamp glass), so it glows after dusk and stays quiet by day */
function display(c: number, i: number, y0: number, top: number, D: number, r: number) { indoors(D, () => display0(c, i, y0, top, D, r)); }
function display0(c: number, i: number, y0: number, top: number, D: number, r: number) {
  const back = D - 0.95, a = c - r - 0.16, b = c + r + 0.16, BOX: V3[] = [[0.62, 0.58, 0.46], [0.3, 0.05, 0.08], [0.5, 0.46, 0.4], [0.16, 0.2, 0.26], [0.55, 0.36, 0.34]];
  const glow = (y: number) => 0.45 + 0.5 * Math.max(0, (y - y0) / (top + r - y0)), wall: V3 = [0.4, 0.33, 0.25], up = top + r + 0.05;
  const { q, solid, form } = lamplit(glow);
  q([[a, y0, back], [b, y0, back], [b, up, back], [a, up, back]], [0, 0, 1], (p) => mul(wall, glow(p[1]))); q([[a, y0, D], [a, y0, back], [a, up, back], [a, up, D]], [1, 0, 0], (p) => mul(wall, 0.7 * glow(p[1]))); q([[b, y0, back], [b, y0, D], [b, up, D], [b, up, back]], [-1, 0, 0], (p) => mul(wall, 0.7 * glow(p[1]))); q([[a, up, back], [b, up, back], [b, up, D], [a, up, D]], [0, -1, 0], () => [0.5, 0.45, 0.34]); q([[a, y0 + 0.01, D], [b, y0 + 0.01, D], [b, y0 + 0.01, back], [a, y0 + 0.01, back]], [0, 1, 0], () => [0.2, 0.05, 0.065]);
  /** a fork or a knife seen from the front, its foot at (x, y), turned by `t`; plated: bright on one side, dark on the other */
  const piece = (x: number, y: number, z: number, h: number, t: number, knife: boolean) => { const C = Math.cos(t), S = Math.sin(t), at = (u: number, v: number): V3 => [x + u * C + v * S, y - u * S + v * C, z], bar = (u0: number, v0: number, w0: number, u1: number, v1: number, w1: number, k: number) => { for (const [e, f, g] of [[-1, 0, 0.62], [0, 1, 1.15]] as V3[]) q([at(u0 + e * w0, v0), at(u0 + f * w0, v0), at(u1 + f * w1, v1), at(u1 + e * w1, v1)], [0, 0, 1], (p) => { const l = k * g * (0.5 + 0.6 * glow(p[1])); return [l * 0.86, l * 0.85, l * 0.8]; }); };
    bar(0, 0, h * 0.045, 0, h * 0.42, h * 0.028, 0.8); bar(0, h * 0.42, h * 0.028, 0, h * 0.6, h * 0.02, 0.7); if (knife) { bar(0, h * 0.5, h * 0.03, 0, h * 0.85, h * 0.045, 1.0); bar(0, h * 0.85, h * 0.045, h * 0.012, h, h * 0.012, 1.05); return; } bar(0, h * 0.6, h * 0.02, 0, h * 0.72, h * 0.066, 0.95); for (let k = 0; k < 4; k++) { const e = (k - 1.5) * h * 0.037; bar(e, h * 0.72, h * 0.012, e * 1.05, h, h * 0.007, 0.95); } };
  /** a board covered in cloth, standing or leaning, `n` pieces in a row on it */
  const board2 = (a0: number, b0: number, u: number, v: number, z: number, col: V3, n: number, h: number, knife: boolean) => { solid(a0, b0, u, v, z - 0.03, z, col); for (let k = 0; k < n; k++) piece(a0 + ((k + 0.5) * (b0 - a0)) / n, u + (v - u - h) / 2, z + 0.006, h, 0, knife); };
  const stack = (x: number, z: number, y: number, k: number, e: number) => { for (let j = 0; j < k; j++) { const o = (fr1(Math.sin(e * 7 + j * 3.1) * 91.7) - 0.5) * 0.03, col = BOX[(e + j * 2) % 5]; solid(x - 0.13 + o, x + 0.13 + o, y + j * 0.042, y + j * 0.042 + 0.037, z - 0.09, z + 0.09, col); } }, card = (x: number, z: number, y: number) => solid(x - 0.055, x + 0.055, y, y + 0.075, z - 0.004, z, [0.75, 0.72, 0.62]);
  const shelf = (y: number) => { paint([0.3, 0.34, 0.33], 1); K.box('roofkit', c - r - 0.1, c + r + 0.1, y - 0.012, y, back + 0.05, back + 0.42, ['back']); }, z = D - 0.34, sh = back + 0.24;
  if (!i) { q([[a, y0, D - 0.3], [c, y0, D - 0.3], [c, up, D - 0.3], [a, up, D - 0.3]], [0, 0, 1], () => [0.035, 0.028, 0.022]); /* the unlit vestibule, stock to its right as in the photograph */ for (let k = 0; k < 5; k++) { shelf(y0 + 0.5 + k * 0.42); for (let j = 2; j < 4; j++) stack(c - 0.42 + j * 0.28, sh, y0 + 0.5 + k * 0.42, 3 + ((j + k) % 4), j + k * 3); } return; } // (the door: the shelves inside)
  const plinth = y0 + 0.28; solid(c - r - 0.1, c + r + 0.1, y0, plinth, D - 0.75, D - 0.12, [0.34, 0.07, 0.09]); shelf(1.62); shelf(2.05);
  const V: V3[] = [[0.05, 0.07, 0.15], [0.16, 0.03, 0.05], [0.05, 0.1, 0.075]];
  if (i === 1) { // forks in a fan on a tall blue board, a row of salad forks before it
    solid(c - 0.5, c + 0.5, plinth, plinth + 0.92, z - 0.1, z - 0.06, V[0]); for (let k = 0; k < 9; k++) { const t = (k - 4) * 0.27; piece(c + Math.sin(t) * 0.17, plinth + 0.24 + Math.cos(t) * 0.17, z - 0.05, 0.36, t, false); } board2(c - 0.42, c + 0.42, plinth, plinth + 0.2, z + 0.14, V[1], 7, 0.15, false); card(c + 0.44, z + 0.17, plinth); }
  else if (i === 2) { for (const [e, w] of [[-0.27, 0], [0.27, 2]] as P2[]) board2(c + e - 0.24, c + e + 0.24, plinth, plinth + 0.56, z - 0.08, V[w], 5, 0.4, false); for (let k = 0; k < 3; k++) board2(c - 0.44 + k * 0.31, c - 0.18 + k * 0.31, plinth, plinth + 0.22, z + 0.14, V[(k + 1) % 3], 4, 0.17, false); card(c - 0.02, z + 0.2, plinth); }
  else { // the knives, in the back; before them two open chests
    board2(c - 0.5, c + 0.5, plinth, plinth + 0.6, z - 0.28, V[2], 8, 0.42, true); for (const e of [-0.27, 0.27]) { solid(c + e - 0.22, c + e + 0.22, plinth, plinth + 0.09, z - 0.12, z + 0.16, [0.2, 0.1, 0.05]); solid(c + e - 0.22, c + e + 0.22, plinth + 0.09, plinth + 0.33, z - 0.14, z - 0.11, [0.2, 0.1, 0.05]); solid(c + e - 0.19, c + e + 0.19, plinth + 0.1, plinth + 0.31, z - 0.11, z - 0.1, V[0]); for (let k = 0; k < 6; k++) piece(c + e - 0.155 + k * 0.062, plinth + 0.115, z - 0.094, 0.18, 0, false); } }
  // the pale band across every window at eye level, and what hangs in the head of the arch above it: carving sets, ladles, a tray
  solid(c - r + 0.03, c + r - 0.03, 1.68, 1.9, D - 0.09, D - 0.075, [0.6, 0.55, 0.42]); { const n = [0, 7, 0, 6][i], y = 2.2; if (n) board2(c - 0.4, c + 0.4, y, y + 0.42, z - 0.3, V[i % 3], n, 0.33, i === 3); else { for (const e of [-0.24, 0.24]) form([[c + e, y + 0.24, z - 0.24, 0.17], [c + e, y + 0.25, z - 0.23, 0.18], [c + e, y + 0.26, z - 0.22, 0.02]], [0.6, 0.59, 0.55], 14); for (let k = 0; k < 3; k++) piece(c - 0.12 + k * 0.12, y + 0.12, z - 0.2, 0.34, 0, false); } solid(c - 0.5, c + 0.5, y - 0.02, y, z - 0.42, z - 0.16, [0.3, 0.26, 0.2]); }
  for (let k = 0; k < 4; k++) { stack(c - 0.42 + k * 0.28, sh, 1.62, 2 + ((k + i) % 3), k + i); if ((k + i) % 3) stack(c - 0.42 + k * 0.28, sh, 2.05, 3 - (k % 2), k + i * 2); }
}

// ---------------------------------------------------------------- walls between neighbors, roofs, what stands on them
function rest() {
  const B: MatKey = 'brick', plain = (a: P2, b: P2, y0: number, y1: number, col: V3 = BRICK) => { const l = face(a, b); paint(col, 0.85); K.wall(B, 0, l, y0, y1); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); K.box('roofkit', 0, l, y1 - 0.02, y1 + 0.1, -0.3, 0.05, []); } };
  plain([E, Z1], [X1 + 0.01, Z1], H1 - 1, H2 - 0.1); plain([E, Z2], [X2 + BACK, Z2], H2 - 1, H3 - 0.02, [1.0, 0.98, 0.95]); plain([X2 + BACK, Z3], [E, Z3], 14.5, H3 - 0.02, [1.0, 0.98, 0.95]);
  plain([E, Z3], [E, Z2], 0, H3 - 0.2); plain([E, Z2], [E, Z1], 0, H2 - 0.25); plain([E, Z1], [E, N], 0, H1); paint(WHITE, 0.9); for (const [z, h] of [[Z1, H2 - 0.08]] as P2[]) { const l = face([X1, z], [X2, z]); stone(WHITE, 0.9); K.wall(SM(), 0, l, -0.8, h); joints(0, l, 0, h, WHITE); } // (the returns where 279 stands out past 281 ...)
  { const l = face([X2, Z3], [X2 + BACK + 0.02, Z3]); stone(WHITE, 0.9); K.wall(SM(), 0, l, -0.8, 18.6); joints(0, l, 0, 18.6, WHITE); } // (... and 277 past 275)
  K.resetState(0.8); const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => K.worldPoly('roof', [[x0, oy + y, z0], [x0, oy + y, z1], [x1, oy + y, z1], [x1, oy + y, z0]], [0, 1, 0]), rim = outline().filter((q) => q.k === 'r').map((q) => q.a);
  K.worldPoly('roof', [[E, oy + H1 - 0.35, N], ...rim.map((q): V3 => [q[0], oy + H1 - 0.35, q[1]]), [X1, oy + H1 - 0.35, N + R], [X1, oy + H1 - 0.35, Z1], [E, oy + H1 - 0.35, Z1]], [0, 1, 0]); flat(X2, E, Z1, Z2, H2 - 0.6); flat(X2 + BACK, E, Z2, Z3, H3 - 0.6);
  // the low upper storey set back on 281's roof, stair houses on the others
  const house = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, m: MatKey, col: V3) => { for (const [a, b] of [[[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]]] as [P2, P2][]) { const l = face(a, b); paint(col, 0.85); K.wall(m, 0, l, y0, y1); } K.resetState(0.8); flat(x0, x1, z0, z1, y1); };
  house(1.5, 17, N + 2.6, Z1 - 0.02, H1 - 0.4, H1 + 1.9, LIME, [0.7, 0.62, 0.47]); house(15, 19.5, Z1 + 2, Z2 - 2, H2 - 0.7, H2 + 2.2, B, BRICK); house(12, 17, Z2 + 2, Z3 - 2, H3 - 0.7, H3 + 2.3, B, BRICK);
}

/** round the three lots as they stand in the city data from engine 9.4.6 on: 281 (4030), 279 (900005), 277 (900006) */
const RING = [26, -578.6, -3, -578.5, -3.7, -578.4, -3.8, -578.3, -4.2, -577.9, -4.5, -577.4, -4.4, -570.9, -5.2, -570.9, -5.1, -563.5, -5.1, -556.3, 26.1, -556.3, 26.1, -563.5, 26, -570.9];
export const FIFTH277: BuildingSpec = {
  id: 'fifth277', name: '277 to 281 Fifth Avenue', address: '277 Fifth Avenue', gameId: 4030, covers: [900005, 900006], bbox: [X2 - 0.05, E, N - 0.05, Z3], collapse: 'faces', floors: [{ kind: 'single', h: H1 }], cornice: { h: 0, proj: 0 }, roofH: 15.2, reveal: 0.2, ownSigns: true,
  cut: { ring: RING, h: H3 }, seat: [[-4.35, -578.52], [-4.31, -556.3], [25.38, -556.33], [13.25, -578.42]], faces: [{ a: [-4.35, -578.52], b: [-4.31, -556.3], kind: 'street' }, { a: [13.25, -578.42], b: [-4.35, -578.52], kind: 'street' }], ownFar: true,
  build: (k, y, lod, t, part) => {
    K = k; T = t; L = part ? 2 : lod; oy = y; k.resetState();
    if (part) { const W = farOnly(k, [0.4, 0.37, 0.28]), side = (a: P2, b: P2, h: number, c: V3, rows: [number, number, number, number][]) => { const l = face(a, b); K.col = c; let q = 0; for (const [y0, y1, r, n] of rows) { K.wall('paint', 0, l, q, y0); W.windows(0, l, y0, y1, r, n, true); q = y1; } K.wall('paint', 0, l, q, h); };
      side([E, N], [X1, N], H1, [0.4, 0.37, 0.28], [[0.6, 2.9, 1, 4], [5.1, 7.2, 1, 1], [8.7, 10.7, 1, 1]]); side([X1, N], [X1, Z1], H1, [0.4, 0.37, 0.28], [[0.6, 2.9, 1, 1], [5.1, 7.2, 1, 1], [8.7, 10.7, 1, 1]]); side([X2, Z1], [X2, Z2], H2, [0.05, 0.05, 0.05], [[0.6, 2.8, 1, 1], [3.9, 18, 4, 1]]); side([X2, Z2], [X2, Z3], H3, [0.45, 0.43, 0.38], [[0.6, 3.1, 1, 4], [4.2, 17.1, 4, 1], [18.9, 21, 1, 3]]);
      for (const [a, b, y0, y1] of [[[E, Z1], [X2, Z1], H1, H2], [[E, Z2], [X2, Z2], H2, H3], [[X2, Z3], [E, Z3], 14, H3], [[E, Z3], [E, Z2], 12, H3], [[E, Z2], [E, Z1], 12, H2]] as [P2, P2, number, number][]) { const l = face(a, b); K.col = [0.24, 0.17, 0.12]; K.wall('paint', 0, l, y0, y1); } K.col = null; return; }
    no281(); no279(); noRelief(k, no277); rest(); k.resetState();
  },
  proxy: (k, y, t) => { k.resetState(); const box = (x0: number, z0: number, z1: number, h: number) => { const { fr, L: l } = t.frameFor([E, z0], [x0, z0], y); k.f = fr; k.box('shadow', 0, l, -0.8, h, -(z1 - z0), 0, ['bottom']); }; box(X1 + 0.05, N + 0.5, Z1, H1); box(X2 + 0.7, Z1, Z2, H2 - 0.1); box(X2 + BACK, Z2, Z3, H3 - 0.1); box(X2 + 0.7, Z2, Z3, 18.5); const { fr, L: l } = t.frameFor([X2, Z1], [X2, Z3], y); k.f = fr; k.box('shadow', 0, l / 2, H2 - 0.35, H2, -0.8, 0.4, []); k.box('shadow', 0, l / 2, 4.3, H2 - 0.5, -0.9, -0.24, []); k.box('shadow', l / 2, l, 17.1, 18.6, -0.9, 0.2, []);
    // what throws a shadow on the street floor: 277's ledge, the awnings of 279 and 281
    k.box('shadow', 7.4, l, 3.86, 4.07, -0.2, 0.3, []); k.box('shadow', 0.3, 5.4, 2.35, 2.5, -0.1, 0.7, []); { const { fr: f2, L: l2 } = t.frameFor([X1, N + 2.5], [X1, Z1], y); k.f = f2; k.box('shadow', 0.3, l2 - 0.35, 2.4, 2.55, -0.1, 1.25, []); } },
};
