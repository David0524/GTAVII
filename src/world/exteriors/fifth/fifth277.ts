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
import { farOnly } from '../farKit';
import { noRelief, pen } from './windows';

type V3 = [number, number, number]; const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
type P2 = [number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', E = 25.95, X1 = -4.46, X2 = -5.16, N = -578.56, Z1 = -570.87, Z2 = -563.47, Z3 = -556.34, R = 1.5, H1 = 12.5, H2 = 18.9, H3 = 23.1;
const WALL: V3 = [0.92, 0.86, 0.7], METAL: V3 = [0.045, 0.047, 0.045], BRONZE: V3 = [0.09, 0.07, 0.045], ALU: V3 = [0.34, 0.35, 0.34], SILL: V3 = [0.16, 0.25, 0.24], WHITE: V3 = [1.12, 1.1, 1.02], RED: V3 = [0.36, 0.03, 0.025], CLOTH: V3 = [0.5, 0.47, 0.38], BRICK: V3 = [0.75, 0.78, 0.8], INK: V3 = [0.03, 0.03, 0.03];
let K: Kit, T: FacadeTools, L: Lod, oy = 0, n0 = 1;
const rnd = () => { n0 = (Math.imul(n0 ^ (n0 >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((n0 ^ (n0 >>> 13)) >>> 0) / 4294967296; };
export const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };
/** start drawing one house: the kit, the tools, the step, its foot */
export function begin(k: Kit, t: FacadeTools, l: Lod, y: number, seed: number) { K = k; T = t; L = l; oy = y; n0 = seed; k.resetState(); }
/** plain painted parts: the roof kit's flat color near by, 'paint' far off, where that set is not loaded */
export const P = (): MatKey => (L === 2 ? 'paint' : 'roofkit');
export const face = (a: P2, b: P2) => { const { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; return len; };
/** a window's glass: one single sheet, or with `sash` a double-hung pair (the shader draws its bars from the height it is given) */
export const pane = (a: number, b: number, y0: number, y1: number, d: number, lit = 0.16, sash = false) => { const m = (a + b) / 2, h = y1 - y0; K.rgb = T.glassRGB(rnd() < lit, rnd(), (b - a) / 2, rnd() < 0.35 ? h * (0.3 + rnd() * 0.5) : 99, sash ? h : 0); K.uvMap = (s, y) => [s - m, y - y0]; K.wall('glass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; };
export const goods = (a: number, b: number, y0: number, y1: number, d: number, kind: number, seed: number, c = (a + b) / 2, hw = (b - a) / 2) => { K.rgb = T.shopRGB(true, seed, hw, kind, y1 - 0.5); K.uvMap = (s, y) => [s - c, y - 0.5]; K.wall('shopglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; };
export const pool = (a: number, b: number) => { K.rgb = [0.9, (b - a) / 2 - 0.1, 0]; K.uvMap = (s, _y, d) => [s - (a + b) / 2, d]; T.pavePool(K, a - 1.6, b + 1.6, 0.02, 3.4); K.rgb = null; K.uvMap = null; };
export const pave = (s: number) => { const p = K.w(s, 0, 1.4), g = T.groundAt(p[0], p[2]); return g === null ? 0 : Math.max(-0.6, Math.min(0.6, g + 0.15 - p[1])); };

/** a shop front between a and b: foot, panes, a door at `door` set back 0.5 m */
export function shop(a: number, b: number, top: number, door: number | null, kind: number, foot: V3, frame: V3) {
  const y0 = 0.62, D = L === 2 ? 0 : -0.1, B0 = door === null ? D : -0.65, m = (a + b) / 2, hw = (b - a) / 2, seed = rnd(), f = door === null ? 0 : pave(door);
  const part = (p: number, q: number) => { if (q - p < 0.1) { if (q > p) { paint(frame, 0.8); K.wall(P(), p, q, -0.8, top, D); } return; } paint(foot, 0.9); K.wall(P(), p, q, -0.8, y0, D + 0.02); goods(p, q, y0, top, D, kind, seed, m, hw); if (L === 2) return; paint(frame, 1); K.box(P(), p, q, y0 - 0.02, y0 + 0.08, D, D + 0.09, ['back']); K.box(P(), p, q, top - 0.09, top, D, D + 0.08, ['back']); const n = Math.max(1, Math.round((q - p) / 2.3)); for (let i = 0; i <= n; i++) { const x = p + ((q - p) * i) / n; K.box(P(), x - 0.04, x + 0.04, y0, top, D, D + 0.08, ['back']); } };
  if (L < 2) { paint(frame, 0.55); K.poly(P(), [[a, -0.8, 0.02], [a, -0.8, D], [a, top, D], [a, top, 0.02]], [1, 0, 0]); K.poly(P(), [[b, -0.8, D], [b, -0.8, 0.02], [b, top, 0.02], [b, top, D]], [-1, 0, 0]); K.poly(P(), [[a, top, 0.02], [a, top, B0], [b, top, B0], [b, top, 0.02]], [0, -1, 0], 0.4); }
  if (door === null || L === 2) { part(a, b); return; }
  const d0 = door - 0.55, d1 = door + 0.55, B = -0.65, h = f + 2.25; part(a, d0); part(d1, b); goods(d0, d1, h + 0.1, top, D, kind, seed, m, hw);
  for (const [x, q] of [[d0, 1], [d1, -1]]) { paint(foot, 0.6); const w: V3[] = [[x, -0.8, D + 0.02], [x, -0.8, B], [x, top, B], [x, top, D + 0.02]]; K.poly(P(), q > 0 ? w : w.reverse(), [q, 0, 0], 0.6); }
  paint([0.25, 0.24, 0.22], 0.7); K.poly(P(), [[d0, f + 0.02, D + 0.02], [d1, f + 0.02, D + 0.02], [d1, f + 0.02, B], [d0, f + 0.02, B]], [0, 1, 0]); K.wall(P(), d0, d1, -0.8, f + 0.02, D + 0.02); K.poly(P(), [[d0, h + 0.1, B], [d1, h + 0.1, B], [d1, h + 0.1, D], [d0, h + 0.1, D]], [0, -1, 0], 0.4);
  goods(d0, d1, f + 0.02, h + 0.1, B, kind, seed, m, hw); paint(frame, 1); for (const x of [d0 + 0.05, d1 - 0.05]) K.box(P(), x - 0.05, x + 0.05, f, h + 0.1, B, B + 0.06, ['back']); K.box(P(), d0, d1, f, f + 0.28, B, B + 0.05, ['back']); K.box(P(), d0, d1, h, h + 0.1, B, B + 0.06, ['back']); K.box(P(), d0 + 0.16, d0 + 0.2, f + 0.9, f + 1.3, B + 0.05, B + 0.11, ['back']);
}
/** a run of soot on a wall, `w` wide, from y down `h` */
export const run = (c: number, w: number, y: number, h: number, d: number, dark: number) => { K.rgb = [dark, w, rnd()]; K.uvMap = (s, v) => [(s - c + w / 2) / w, (y - v) / h]; K.wall('streak', c - w / 2, c + w / 2, y - h, y, d); K.rgb = null; K.uvMap = null; };
/** a canvas awning: a slope and a valance in the second color */
export function awning(a: number, b: number, y: number, out: number, c: V3, edge: V3) {
  const M: MatKey = L === 2 ? 'paint' : 'awning', at: () => P2 = () => [0.08, 0.2]; K.grime = 1; K.uvMap = at; K.rgb = c; const z = 0.06, y1 = y - 0.5;
  K.strip(M, [[a, y, z], [b, y, z]], [[a, y1, out], [b, y1, out]], true); for (const [x, q] of [[a, -1], [b, 1]]) { const w: V3[] = [[x, y, z], [x, y1, out], [x, y1, z]]; K.poly(M, q > 0 ? [w[2], w[1], w[0]] : w, [q, 0, 0], 0.8); } K.rgb = edge; K.wall(M, a, b, y1 - 0.24, y1, out); K.rgb = null; K.uvMap = null;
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
    const len = face(q.a, q.b), n = q.k === 'n', w0 = n ? 3.1 : 0, w1 = q.k === 'w' ? len - 0.4 : len; paint(WALL, 0.95);
    // the bands of wall, the ribbons between them
    const wall = (y0: number, y1: number) => { if (q.k !== 'r') K.wall(LIME, 0, len, y0, y1); else if (q.s === 0) round(LIME, y0, y1, 0, mul(WALL, 0.95)); };
    let y = SIGN; for (const [y0, y1] of BAND) { wall(y, y0); if (n) K.wall(LIME, 0, w0, y0, y1); if (q.k === 'w') K.wall(LIME, w1, len, y0, y1); y = y1; } wall(y, H1);
    for (const [y0, y1] of BAND) {
      const xs: number[] = q.k === 'r' ? [0, len] : n ? Array.from({ length: 15 }, (_, i) => w0 + ((w1 - w0) * [0, 1.6, 2.6, 3.6, 5.4, 6.4, 8.2, 9.2, 11, 12, 13.8, 14.8, 16.6, 17.6, 19.6][i]) / 19.6) : [0, 1.35, 3.6, w1];
      if (L < 2) { paint(WALL, 0.45); K.poly(LIME, [[w0, y1, 0], [w0, y1, D], [w1, y1, D], [w1, y1, 0]], [0, -1, 0]); if (n) K.poly(LIME, [[w0, y0, 0], [w0, y0, D], [w0, y1, D], [w0, y1, 0]], [1, 0, 0]); if (q.k === 'w') K.poly(LIME, [[w1, y0, D], [w1, y0, 0], [w1, y1, 0], [w1, y1, D]], [-1, 0, 0]); }
      // (the round panes are one bent sheet with a curtain drawn behind it)
      if (q.k === 'r') { if (q.s === 0) round('glass', y0, y1, D, T.glassRGB(false, y0 > 8 ? 0.61 : 0.27, R * Math.SQRT1_2, y0 > 8 ? 0.02 : 99, 0)); } else for (let i = 0; i + 1 < xs.length; i++) pane(xs[i], xs[i + 1], y0, y1, D, 0.25);
      paint(SILL, 1); K.box(P(), w0, w1, y0 - 0.05, y0 + 0.03, D, 0.05, ['back', 'left', 'right', ...(L === 2 ? ['top', 'bottom'] : [])]); if (L === 2) continue; paint(BRONZE, 1); K.box(P(), w0, w1, y1 - 0.06, y1, D, D + 0.06, ['back', 'left', 'right']);
      if (q.k !== 'r') { xs.forEach((x, i) => { K.box(P(), x - 0.045, x + 0.045, y0, y1, D, D + 0.07, ['back', 'top', 'bottom']); if (xs[i + 1] && xs[i + 1] - x < 1.75) for (const v of [0.34, 0.67]) K.box(P(), x, xs[i + 1], y0 + (y1 - y0) * v - 0.02, y0 + (y1 - y0) * v + 0.02, D, D + 0.05, ['back', 'left', 'right']); 
        // a steel leaf pushed open here and there: hung at its head, its foot out over the street
        if (xs[i + 1] && xs[i + 1] - x < 1.75 && (i * 7 + Math.round(y0)) % 5 < 2) { const u = y0 + (y1 - y0) * 0.36, v = y0 + (y1 - y0) * 0.65, p = x + 0.07, r = xs[i + 1] - 0.07, z = D + 0.04, o = D + 0.3; paint(BRONZE, 1.2); for (const w of [[[p, v, z], [p, u, o]], [[r, v, z], [r, u, o]], [[p, u, o], [r, u, o]], [[p, v, z], [r, v, z]]] as [V3, V3][]) K.bar(P(), w[0], w[1], 0.035); } }); } else if (q.s === 0) K.box(P(), -0.03, 0.06, y0, y1, D, D + 0.07, ['back', 'top', 'bottom']);
    }
    // the parapet's flat metal edge
    paint(ALU, 0.8); K.box(P(), 0, len, H1 - 0.08, H1 + 0.04, -0.3, 0.05, ['back', 'left', 'right', ...(L === 2 ? ['bottom'] : [])]);
    if (n && L < 2) for (const [y0, y1] of BAND) { paint(WALL, 0.5); K.box(LIME, 1.05, 1.95, y0 + 0.1, y1 - 0.15, 0, 0.012, ['back']); pane(1.13, 1.87, y0 + 0.18, y1 - 0.23, 0.02, 0.16, true); paint(BRONZE, 1); K.box(P(), 1.13, 1.87, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, 0.02, 0.05, ['back']); }
    if (L < 2 && q.k !== 'r') for (let i = 0; i < (n ? 9 : 2); i++) { const c = 1 + rnd() * (len - 2), w = 0.5 + rnd() * 1.1, [, y1] = [0, rnd() < 0.5 ? BAND[0][0] : BAND[1][0]]; K.rgb = [0.25 + rnd() * 0.3, w, rnd()]; K.uvMap = (s, v) => [(s - c + w / 2) / w, (y1 - 0.06 - v) / 1.2]; K.wall('streak', c - w / 2, c + w / 2, y1 - 1.26, y1 - 0.06, 0.008); K.rgb = null; K.uvMap = null; }
  }
  // the ground floor: the corner is cut off for the door, under the round wall's flat soffit
  const c0: P2 = [X1 + 2.5, N], c1: P2 = [X1, N + 2.5];
  const ln = face([E, N], c0); paint(WALL, 0.85); const piers: P2[] = [[0, 0.7], [6.6, 7.3], [13.6, 14.3], [20.6, 21.3], [ln - 0.45, ln]]; for (const [a, b] of piers) K.wall(LIME, a, b, -0.8, SIGN);
  const pay = (i: number): P2 => [piers[i][1], piers[i + 1][0]]; for (let i = 0; i < 4; i++) { const [a, b] = pay(i), deli = i > 1, h = 2.85; shop(a, b, h, i === 0 ? a + 1.1 : i === 1 ? b - 1.2 : null, deli ? 6 : i ? 16 : 17, deli ? RED : BRONZE, ALU); paint(deli ? CLOTH : [0.08, 0.12, 0.09], 0.95); K.wall(P(), a, b, h, SIGN + 0.05, L === 2 ? 0.01 : -0.02); if (deli) awning(a - 0.05, b + 0.05, h + 0.02, 1.25, CLOTH, RED); pool(a, b); }
  if (L < 2) { paint(RED, 1); letters(K, 'roofkit', 'RESTAURANT', 17.45, 2.96, -0.018, 0.36, 0.02, 2, 0.16); letters(K, 'roofkit', 'DELICATESSEN', (21.3 + ln - 0.45) / 2 - 0.1, 2.98, -0.018, 0.3, 0.02, 2, 0.1); paint([0.5, 0.47, 0.38], 1); letters(K, 'roofkit', 'SHOE REPAIR', 10.45, 2.99, -0.018, 0.3, 0.02, 2, 0.16); letters(K, 'roofkit', 'TAILOR', 3.65, 2.99, -0.018, 0.3, 0.02, 2, 0.2); }
  const lc = face(c0, c1); shop(0.35, lc - 0.35, 2.85, lc / 2, 6, RED, ALU); paint(WALL, 0.8); K.wall(LIME, 0, 0.35, -0.8, SIGN); K.wall(LIME, lc - 0.35, lc, -0.8, SIGN); paint(CLOTH, 0.7); K.wall(P(), 0.35, lc - 0.35, 2.85, SIGN + 0.05, -0.02);
  { const f = K.f, w = (x: number, z: number): V3 => [(x - f.ox) * f.tx + (z - f.oz) * f.tz, SIGN, (x - f.ox) * f.nx + (z - f.oz) * f.nz], rim = outline().filter((q) => q.k === 'r'); paint([0.5, 0.47, 0.4], 0.6); K.poly(P(), [w(...c0), ...rim.map((q) => w(...q.a)), w(...rim[rim.length - 1].b), w(...c1)].reverse(), [0, -1, 0]); }
  const lw = face(c1, [X1, Z1]); paint(WALL, 0.85); K.wall(LIME, 0, 0.35, -0.8, SIGN); K.wall(LIME, lw - 0.4, lw, -0.8, SIGN); shop(0.35, lw - 0.4, 2.85, null, 6, RED, ALU); paint(CLOTH, 0.95); K.wall(P(), 0.35, lw - 0.4, 2.85, SIGN + 0.05, L === 2 ? 0.01 : -0.02); awning(0.3, lw - 0.35, 2.87, 1.25, CLOTH, RED); pool(0.35, lw - 0.4); if (L < 2) { paint(RED, 1); letters(K, 'roofkit', 'DELICATESSEN', lw / 2, 2.98, -0.018, 0.3, 0.02, 2, 0.12); }
  if (L < 2) { const q = outline()[Math.ceil((outline().length - 1) / 2)], l = face(q.a, q.b); paint(INK, 1); pen(K, '281', l / 2, 4.1, 0.012, 0.34, 'roofkit'); }
}

// ---------------------------------------------------------------- No. 279, the metal front
/** floor lines measured off the 1980s photograph (its perspective fitted to evenly spaced sills): the first at 3.85 m, then one every 3.7 m */
function no279() {
  n0 = 279; const len = face([X2, Z1], [X2, Z2]), a = 0.3, b = len - 0.12, w = b - a, D = L === 2 ? 0.01 : -0.2, F = 3.85, st = 3.7;
  paint(WHITE, 0.95); K.wall(LIME, 0, a, -0.8, H2 - 0.2); K.wall(LIME, b, len, -0.8, H2 - 0.2); if (L < 2) { K.poly(LIME, [[a, F, 0], [a, F, D], [a, H2 - 0.9, D], [a, H2 - 0.9, 0]], [1, 0, 0], 0.5); K.poly(LIME, [[b, F, D], [b, F, 0], [b, H2 - 0.9, 0], [b, H2 - 0.9, D]], [-1, 0, 0], 0.5); }
  const cols = [[0, 0.21, 0.47, 0.72, 1], [0, 0.21, 0.47, 0.72, 1], [0, 0.24, 0.7, 1], [0, 0.25, 0.5, 0.75, 1]];
  for (let f = 0; f < 4; f++) {
    const y0 = F + f * st + 0.06, g1 = F + f * st + [2.05, 2.15, 1.95, 1.55][f], y1 = f < 3 ? F + (f + 1) * st + 0.06 : H2 - 0.9, xs = cols[f].map((q) => a + q * w); for (let i = 0; i + 1 < xs.length; i++) pane(xs[i], xs[i + 1], y0, g1, D);
    const stone = f === 0; paint(stone ? [0.3, 0.27, 0.21] : METAL, 1); K.wall(P(), a, b, g1, y1, D + 0.04); if (L === 2) continue;
    // over the second floor a stone-colored band under a molding; higher up, dark metal bands with moldings top and bottom
    if (stone) { K.box('roofkit', a, b, y1 - 0.62, y1 - 0.05, D, D + 0.2, ['back', 'left', 'right'], 1.25, 1.05); K.box('roofkit', a, b, y1 - 0.75, y1 - 0.62, D, D + 0.13, ['back', 'left', 'right'], 1, 0.7); } else { paint(METAL, 1.3); K.box('roofkit', a, b, y1 - 0.2, y1 - 0.02, D, D + 0.22, ['back', 'left', 'right']); K.box('roofkit', a, b, g1 + 0.12, g1 + 0.24, D, D + 0.15, ['back', 'left', 'right']); }
    paint(METAL, 1.25); xs.forEach((x, i) => { const t = i === 0 || i === xs.length - 1 ? 0.07 : f < 2 && i === 2 ? 0.04 : 0.075; K.box('roofkit', x - t, x + t, y0, g1 + 0.04, D, D + 0.13, ['back', 'top', 'bottom']); }); K.box('roofkit', a, b, g1 - 0.03, g1 + 0.06, D, D + 0.12, ['back', 'left', 'right']); K.box('roofkit', a, b, y0 - 0.02, y0 + 0.07, D, D + 0.16, ['back', 'left', 'right']);
  }
  // the head: out of the photograph; a plain dark metal cornice, low confidence
  paint(METAL, 1); K.box(P(), -0.02, len + 0.02, H2 - 0.35, H2, -0.2, 0.42, ['back'], 1.1, 0.6); K.box(P(), 0, len, H2 - 0.95, H2 - 0.35, -0.2, 0.12, ['back'], 1, 0.7);
  shop(a, b - 1.85, 2.75, null, 11, METAL, ALU); shop(b - 1.6, b, 2.75, b - 0.8, 0, [0.28, 0.26, 0.22], BRONZE); paint([0.32, 0.3, 0.26], 0.9); K.wall(P(), b - 1.85, b - 1.6, -0.8, 2.75); paint(WHITE, 0.95); K.box(P(), 0.02, len - 0.02, 2.75, F + 0.06, L === 2 ? 0 : -0.2, 0.1, ['back'], 0.62, 0.5); pool(a, b);
  if (L < 2) { paint([0.05, 0.05, 0.06], 1); letters(K, 'roofkit', 'IMPORTED LINENS', len / 2, 3.12, 0.105, 0.4, 0.02, 2, 0.1); awning(a, b - 1.9, 2.8, 0.7, [0.55, 0.53, 0.47], [0.2, 0.02, 0.04]); }
}

// ---------------------------------------------------------------- No. 277, a white frame round a metal bay
/** floor lines measured the same way: the first sill at 4.2 m, then one every 3.6 m; the frame closes at 18.6 m */
function no277() {
  n0 = 277; const len = face([X2, Z2], [X2, Z3]), s0 = 1.0, s1 = len - 0.95, Y0 = 4.25, st = 3.6, Y1 = 17.1, HEAD = 18.6, D = L === 2 ? 0.01 : -0.62;
  paint(WHITE, 0.95); K.wall(LIME, 0, s0, 3.95, Y1); K.wall(LIME, s1, len, 3.95, Y1); K.wall(LIME, s0, s1, 3.95, Y0); K.wall(LIME, 0, len, Y1, HEAD);
  if (L < 2) {
    K.poly(LIME, [[s0, Y0, 0], [s0, Y0, D], [s0, Y1, D], [s0, Y1, 0]], [1, 0, 0], [0.8, 0.45, 0.45, 0.8]); K.poly(LIME, [[s1, Y0, D], [s1, Y0, 0], [s1, Y1, 0], [s1, Y1, D]], [-1, 0, 0], [0.45, 0.8, 0.8, 0.45]); K.poly(LIME, [[s0, Y1, 0], [s0, Y1, D], [s1, Y1, D], [s1, Y1, 0]], [0, -1, 0], 0.4);
    // the frame is three plain steps, the outermost turning into the ledge at its head
    for (const [e, d] of [[0.66, 0.1], [0.34, 0.06]] as P2[]) { paint(WHITE, 1); K.box(LIME, s0 - e, s0 - e + 0.2, Y0, Y1 + e, 0, d, ['back', 'bottom'], 1, 1); K.box(LIME, s1 + e - 0.2, s1 + e, Y0, Y1 + e, 0, d, ['back', 'bottom'], 1, 1); K.box(LIME, s0 - e + 0.2, s1 + e - 0.2, Y1 + e - 0.2, Y1 + e, 0, d, ['back', 'left', 'right'], 1, 0.7); }
    K.box(LIME, -0.02, len + 0.02, HEAD - 0.4, HEAD, 0, 0.24, ['back'], 1, 0.6); K.box(LIME, len / 2 - 0.2, len / 2 + 0.2, HEAD - 0.66, HEAD - 0.06, 0, 0.32, ['back'], 1, 0.7); // (a boss at the middle of the ledge)
    // rain runs: from under the ledge down both piers, from the frame's head, and below the lowest sill
    for (const [p, q] of [[0.05, 0.62], [len - 0.6, len - 0.05]] as P2[]) for (let i = 0; i < 4; i++) { const w = 0.16 + rnd() * 0.3, c = p + w / 2 + rnd() * (q - p - w), y = i < 2 ? HEAD - 0.42 : 6 + rnd() * 9; run(c, w, y, 1.6 + rnd() * 3, 0.007, 0.24 + rnd() * 0.24); } for (let i = 0; i < 5; i++) { const w = 0.3 + rnd() * 0.6; run(0.8 + rnd() * (len - 1.6), w, HEAD - 0.42, 0.5 + rnd() * 0.45, 0.007, 0.3 + rnd() * 0.2); }
    paint(WHITE, 0.72); for (let y = Y0 + 0.4; y < Y1; y += 0.62) for (const [p, q] of [[0.02, s0 - 0.68], [s1 + 0.68, len - 0.02]] as P2[]) if (q - p > 0.1) K.wall(LIME, p, q, y, y + 0.025, 0.004); // (joints of the glazed blocks)
  }
  const plan: P2[] = L === 2 ? [[s0, 0.01], [s1, 0.01]] : [[s0, D], [s0 + 1.15, -0.1], [s1 - 1.15, -0.1], [s1, D]], base = K.f;
  for (let i = 0; i + 1 < plan.length; i++) {
    const w = (q: P2): P2 => [base.ox + base.tx * q[0] + base.nx * q[1], base.oz + base.tz * q[0] + base.nz * q[1]], l = face(w(plan[i]), w(plan[i + 1])), n = L === 2 ? 3 : 1;
    for (let f = 0; f < 4; f++) { const y0 = Y0 + f * st, g1 = y0 + 2.08, y1 = f < 3 ? y0 + st : Y1; for (let j = 0; j < n; j++) pane((l * j) / n, (l * (j + 1)) / n, y0, g1, 0, 0.18); paint(METAL, 1); K.wall(P(), 0, l, g1, y1); if (L === 2) continue;
      paint(METAL, 1.3); K.box('roofkit', 0, l, y0 - 0.06, y0 + 0.06, 0, 0.19, ['back', 'left', 'right'], 1.25, 0.8); K.box('roofkit', 0, l, g1 - 0.04, g1 + 0.1, 0, 0.15, ['back', 'left', 'right'], 1.25, 0.7); if (f < 3) { K.box('roofkit', 0, l, y1 - 0.42, y1 - 0.3, 0, 0.09, ['back', 'left', 'right']); K.box('roofkit', 0.14, l - 0.14, g1 + 0.28, y1 - 0.56, 0, 0.055, ['back'], 1.2, 0.8); paint(METAL, 0.7); K.box('roofkit', 0.26, l - 0.26, g1 + 0.38, y1 - 0.66, 0.055, 0.062, ['back']); paint(METAL, 1.3); } for (const x of [0, l]) K.box('roofkit', x - 0.065, x + 0.065, y0, g1, -0.02, 0.09, ['back', 'top', 'bottom']); }
  }
  K.f = base; if (L < 2) { paint(METAL, 0.8); K.poly('roofkit', [[s0, Y0 + 0.01, 0], [s1, Y0 + 0.01, 0], [s1, Y0 + 0.01, D], [s0, Y0 + 0.01, D]], [0, 1, 0]); }
  // the top floor, set back over the ledge: three plain windows in a pale wall under a smooth panel
  paint([0.2, 0.19, 0.17], 0.7); K.poly(P(), [[0, HEAD, 0.05], [len, HEAD, 0.05], [len, HEAD, -BACK - 0.05], [0, HEAD, -BACK - 0.05]], [0, 1, 0]); K.f = { ...base, ox: base.ox - base.nx * BACK, oz: base.oz - base.nz * BACK };
  const t0 = 18.95, t1 = 21.0, PALE: V3 = [0.72, 0.78, 0.82]; paint(PALE, 0.95); const hs = [[0.75, 2.0], [2.55, 4.6], [5.15, 6.4]].map(([p, q]) => ({ s0: p, s1: q, y0: t0, y1: t1, arch: false }));
  if (L === 2) { K.wall(LIME, 0, len, HEAD, H3); for (const h of hs) pane(h.s0, h.s1, h.y0, h.y1, 0.015); } else { T.wallWithHoles(K, LIME, 0, len, HEAD, H3, hs); for (const h of hs) { const d = -0.22; paint(PALE, 0.6); K.poly(LIME, [[h.s0, t0, 0], [h.s0, t0, d], [h.s0, t1, d], [h.s0, t1, 0]], [1, 0, 0]); K.poly(LIME, [[h.s1, t0, d], [h.s1, t0, 0], [h.s1, t1, 0], [h.s1, t1, d]], [-1, 0, 0]); K.poly(LIME, [[h.s0, t1, 0], [h.s0, t1, d], [h.s1, t1, d], [h.s1, t1, 0]], [0, -1, 0]); K.poly(LIME, [[h.s0, t0, d], [h.s0, t0, 0], [h.s1, t0, 0], [h.s1, t0, d]], [0, 1, 0]); pane(h.s0, h.s1, t0, t1, d + 0.02); } paint(ALU, 0.8); K.box('roofkit', 0, len, H3 - 0.06, H3 + 0.05, -0.3, 0.06, []); paint(PALE, 0.8); K.box(LIME, 0, len, t1 + 0.28, t1 + 0.36, 0, 0.05, ['back']); }
  K.f = base; arcade(len); pool(0.4, len - 0.4);
}
/** how far 277's top floor stands back */
const BACK = 1.2;
/** 277's ground floor: a cream front with four round arches, the sign on the band over them */
function arcade(len: number) {
  const CREAM: V3 = [0.95, 0.92, 0.78], n = 4, m = 0.42, w = (len - 2 * m) / n, r = w / 2 - 0.15, y1 = 2.15, seed = rnd(), f = pave(m + w / 2), D = -0.32, top = y1 + r, H = 3.95; paint(CREAM, 0.95);
  const hs = Array.from({ length: n }, (_, i) => { const c = m + (i + 0.5) * w; return { s0: c - r, s1: c + r, y0: i ? 0.5 : f + 0.02, y1, arch: true }; });
  if (L === 2) { K.wall(LIME, 0, len, -0.8, H); hs.forEach((h) => goods(h.s0, h.s1, 0.5, top - 0.15, 0.015, 5, seed, len / 2, len / 2)); return; }
  T.wallWithHoles(K, LIME, 0, len, -0.8, H, hs);
  hs.forEach((h, i) => { const c = (h.s0 + h.s1) / 2, N = L ? 8 : 14, arc = (d: number): V3[] => Array.from({ length: N + 1 }, (_, q) => { const t = Math.PI * (1 - q / N); return [c + r * Math.cos(t), y1 + r * Math.sin(t), d]; });
    paint(CREAM, 0.6); K.poly(LIME, [[h.s0, h.y0, 0], [h.s0, h.y0, D], [h.s0, y1, D], [h.s0, y1, 0]], [1, 0, 0]); K.poly(LIME, [[h.s1, h.y0, D], [h.s1, h.y0, 0], [h.s1, y1, 0], [h.s1, y1, D]], [-1, 0, 0]); K.poly(LIME, [[h.s0, h.y0, D], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, D]], [0, 1, 0]); K.strip(LIME, arc(0), arc(D), true);
    goods(h.s0, h.s1, h.y0, y1, D + 0.02, 5, seed, len / 2, len / 2); K.rgb = T.shopRGB(true, seed, len / 2, 5, y1 - 0.5); K.uvMap = (s, y) => [s - len / 2, y - 0.5]; const A = arc(D + 0.02); K.strip('shopglass', A.map((p) => [p[0], y1, p[2]] as V3), A); K.rgb = null; K.uvMap = null;
    paint(BRONZE, 1); K.box('roofkit', h.s0, h.s1, y1 - 0.04, y1 + 0.04, D + 0.02, D + 0.09, ['back']); for (const x of [h.s0 + 0.04, h.s1 - 0.04]) K.box('roofkit', x - 0.04, x + 0.04, h.y0, y1, D + 0.02, D + 0.09, ['back']); if (!i) { K.box('roofkit', h.s0, h.s1, h.y0, h.y0 + 0.28, D + 0.02, D + 0.07, ['back']); K.box('roofkit', h.s1 - 0.2, h.s1 - 0.16, h.y0 + 0.9, h.y0 + 1.3, D + 0.07, D + 0.13, ['back']); } });
  paint(BRONZE, 0.9); K.box('roofkit', -0.02, len + 0.02, H - 0.1, H + 0.12, 0, 0.3, ['back'], 1, 0.6); paint([0.2, 0.02, 0.06], 1); letters(K, 'roofkit', 'HOSIERY & GLOVES', len / 2, 3.36, 0.004, 0.36, 0.03, 2, 0.12);
}

// ---------------------------------------------------------------- walls between neighbors, roofs, what stands on them
function rest() {
  const B: MatKey = 'brick', plain = (a: P2, b: P2, y0: number, y1: number, col: V3 = BRICK) => { const l = face(a, b); paint(col, 0.85); K.wall(B, 0, l, y0, y1); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); K.box('roofkit', 0, l, y1 - 0.02, y1 + 0.1, -0.3, 0.05, []); } };
  plain([E, Z1], [X1 + 0.01, Z1], H1 - 1, H2 - 0.1); plain([E, Z2], [X2 + BACK, Z2], H2 - 1, H3 - 0.02, [1.0, 0.98, 0.95]); plain([X2 + BACK, Z3], [E, Z3], 14.5, H3 - 0.02, [1.0, 0.98, 0.95]);
  plain([E, Z3], [E, Z2], 0, H3 - 0.2); plain([E, Z2], [E, Z1], 0, H2 - 0.25); plain([E, Z1], [E, N], 0, H1); paint(WHITE, 0.9); for (const [z, h] of [[Z1, H2 - 0.08]] as P2[]) { const l = face([X1, z], [X2, z]); K.wall(LIME, 0, l, -0.8, h); } // (the returns where 279 stands out past 281 ...)
  { const l = face([X2, Z3], [X2 + BACK + 0.02, Z3]); paint(WHITE, 0.9); K.wall(LIME, 0, l, -0.8, 18.6); } // (... and 277 past 275)
  K.resetState(0.8); const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => K.worldPoly('roof', [[x0, oy + y, z0], [x0, oy + y, z1], [x1, oy + y, z1], [x1, oy + y, z0]], [0, 1, 0]), rim = outline().filter((q) => q.k === 'r').map((q) => q.a);
  K.worldPoly('roof', [[E, oy + H1 - 0.35, N], ...rim.map((q): V3 => [q[0], oy + H1 - 0.35, q[1]]), [X1, oy + H1 - 0.35, N + R], [X1, oy + H1 - 0.35, Z1], [E, oy + H1 - 0.35, Z1]], [0, 1, 0]); flat(X2, E, Z1, Z2, H2 - 0.6); flat(X2 + BACK, E, Z2, Z3, H3 - 0.6);
  // the low upper storey set back on 281's roof, stair houses on the others
  const house = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, m: MatKey, col: V3) => { for (const [a, b] of [[[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]]] as [P2, P2][]) { const l = face(a, b); paint(col, 0.85); K.wall(m, 0, l, y0, y1); } K.resetState(0.8); flat(x0, x1, z0, z1, y1); };
  house(1.5, 17, N + 2.6, Z1 - 0.02, H1 - 0.4, H1 + 1.9, LIME, [0.7, 0.62, 0.47]); house(15, 19.5, Z1 + 2, Z2 - 2, H2 - 0.7, H2 + 2.2, B, BRICK); house(12, 17, Z2 + 2, Z3 - 2, H3 - 0.7, H3 + 2.3, B, BRICK);
}

const RING = [-4.35, -578.52, -4.31, -556.3, 25.38, -556.33, 25.37, -568.69, 21.72, -568.6, 21.78, -574.77, 13.17, -574.62, 13.25, -578.42];
export const FIFTH277: BuildingSpec = {
  id: 'fifth277', name: '277 to 281 Fifth Avenue', address: '277 Fifth Avenue', gameId: 4030, bbox: [X2 - 0.05, E, N - 0.05, Z3], collapse: 'faces', floors: [{ kind: 'single', h: H1 }], cornice: { h: 0, proj: 0 }, roofH: 15.2, reveal: 0.2, ownSigns: true,
  cut: { ring: RING, h: 15.2 }, seat: [[-4.35, -578.52], [-4.31, -556.3], [25.38, -556.33], [13.25, -578.42]], faces: [{ a: [-4.35, -578.52], b: [-4.31, -556.3], kind: 'street' }, { a: [13.25, -578.42], b: [-4.35, -578.52], kind: 'street' }], ownFar: true,
  build: (k, y, lod, t, part) => {
    K = k; T = t; L = part ? 2 : lod; oy = y; k.resetState();
    if (part) { const W = farOnly(k, [0.4, 0.37, 0.28]), side = (a: P2, b: P2, h: number, c: V3, rows: [number, number, number, number][]) => { const l = face(a, b); K.col = c; let q = 0; for (const [y0, y1, r, n] of rows) { K.wall('paint', 0, l, q, y0); W.windows(0, l, y0, y1, r, n, true); q = y1; } K.wall('paint', 0, l, q, h); };
      side([E, N], [X1, N], H1, [0.4, 0.37, 0.28], [[0.6, 2.9, 1, 4], [5.1, 7.2, 1, 1], [8.7, 10.7, 1, 1]]); side([X1, N], [X1, Z1], H1, [0.4, 0.37, 0.28], [[0.6, 2.9, 1, 1], [5.1, 7.2, 1, 1], [8.7, 10.7, 1, 1]]); side([X2, Z1], [X2, Z2], H2, [0.05, 0.05, 0.05], [[0.6, 2.8, 1, 1], [3.9, 18, 4, 1]]); side([X2, Z2], [X2, Z3], H3, [0.45, 0.43, 0.38], [[0.6, 3.1, 1, 4], [4.2, 17.1, 4, 1], [18.9, 21, 1, 3]]);
      for (const [a, b, y0, y1] of [[[E, Z1], [X2, Z1], H1, H2], [[E, Z2], [X2, Z2], H2, H3], [[X2, Z3], [E, Z3], 14, H3], [[E, Z3], [E, Z2], 12, H3], [[E, Z2], [E, Z1], 12, H2]] as [P2, P2, number, number][]) { const l = face(a, b); K.col = [0.24, 0.17, 0.12]; K.wall('paint', 0, l, y0, y1); } K.col = null; return; }
    no281(); no279(); noRelief(k, no277); rest(); k.resetState();
  },
  proxy: (k, y, t) => { k.resetState(); const box = (x0: number, z0: number, z1: number, h: number) => { const { fr, L: l } = t.frameFor([E, z0], [x0, z0], y); k.f = fr; k.box('shadow', 0, l, -0.8, h, -(z1 - z0), 0, ['bottom']); }; box(X1 + 0.05, N + 0.5, Z1, H1); box(X2 + 0.7, Z1, Z2, H2 - 0.1); box(X2 + BACK, Z2, Z3, H3 - 0.1); box(X2 + 0.7, Z2, Z3, 18.5); const { fr, L: l } = t.frameFor([X2, Z1], [X2, Z3], y); k.f = fr; k.box('shadow', 0, l / 2, H2 - 0.35, H2, -0.8, 0.4, []); k.box('shadow', 0, l / 2, 4.3, H2 - 0.5, -0.9, -0.24, []); k.box('shadow', l / 2, l, 17.1, 18.6, -0.9, 0.2, []); },
};
