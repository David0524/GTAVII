/**
 * The Hotel Chelsea, 222 West 23rd Street (Hubert, Pirsson & Co., 1884). Record: docs/research/buildings/772.json, confidence B above the shops.
 * Heights and window places are read off a Wurts Bros. plate of the 1920s with its perspective taken out, scaled by the 175 ft front; the middle chimney comes out
 * at 52.0 m (surveyed 52.5). The ironwork, colors of stone and sign follow pictures of 1936 and 2022-25. NOT KNOWN for 1974, so plain here: the shops' signs, the
 * canopy's cloth, the paint of the attic.
 * s runs west from the wall of No. 214: pavilion, eight windows, middle pavilion with its bay, eight windows, pavilion.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { letters } from '../props';
import { GLYPHS } from '../glyphs';
import { script, soot, balcony, begin, chimney, cornice, fit, flowerRail, OUT, paint, plain, ring, rnd, sub, wallWith, win, type Lod, type P2, type V3, type Win } from './parts';

const X0 = -678.6, X1 = -731.97, Z0 = -15.8, LEN = X0 - X1;
const RING: P2[] = [[-678.6, -15.8], [-678.5, 10.56], [-686.44, 10.57], [-686.44, 9.6], [-707.65, 9.62], [-707.63, 13.85], [-724.38, 13.86], [-724.39, 10.51], [-731.93, 10.51], [-732.02, -15.8]];
const PAV = 8.12, REC = 14.3, MID = LEN - 2 * PAV - 2 * REC, M0 = PAV + REC, M1 = M0 + MID, MC = (M0 + M1) / 2, W0 = M1 + REC;
/** the runs between the pavilions stand this far back */
const D = -1.0, OUTB = 1.12;
const F2 = 4.6, FL = 3.66, F = (n: number) => F2 + (n - 2) * FL; // a storey's floor; 12 ft
const CORN = 29.75, TOP = 30.7, EAVE = 37.2, RIDGE = 43.3;
const PAIRS = [1.165, 2.695, 4.665, 6.195, 8.135, 9.665, 11.635, 13.165];
const IRON: V3 = [0.036, 0.04, 0.04], ATTIC: V3 = [0.125, 0.14, 0.145], RED: V3 = [0.33, 0.028, 0.02], PALE_IRON: V3 = [0.4, 0.375, 0.31], BONE: V3 = [0.62, 0.57, 0.45];
/** real reflectances over the sets' own clean ones (materials.ts): brick (0.245, 0.127, 0.09), 15%: with more blue than this it looked pink under the morning sky; stone (0.5, 0.45, 0.39) under fifty
 *  years of soot; terra cotta a shade darker than the brick */
const TINT: BuildingSpec['tint'] = { brick: [0.61, 0.5, 0.55], stone: [2.0, 2.1, 2.2], terracotta: [0.42, 0.4, 0.5], slate: [1.0, 1.0, 1.04], wire: [0.8, 0.8, 0.8] };

const lintel = (k: Kit, l: Lod, a: number, b: number, y: number, d: number) => { if (l < 2) { paint(null, 0.72 + rnd() * 0.26); k.box('stone', a, b, y, y + 0.3, d, d + 0.035, ['back', 'left', 'right'], 1, 0.62); soot(a + 0.05, b - 0.05, y + 0.3, 0.42, 0.75, d + 0.032, 0.95); soot(a - 0.1, b + 0.1, y, 0.95, 0.8, d, 1.1); } };
const door = (c: number, n: number, w = 1.02): Win => ({ c, w, y0: F(n) + 0.02, y1: F(n) + 2.86, door: true });
const sash = (c: number, y0: number, y1: number, w = 1.0): Win => ({ c, w, y0, y1 });

/** an end pavilion from its left edge at s = a: flat wall, the tall recess under its arch, seven plain windows, the gabled house on top */
function endPavilion(k: Kit, l: Lod, a: number, inner: 1 | -1) {
  const c = a + PAV / 2, at = [c - 1.65, c, c + 1.65], b = a + PAV, n0 = c - 2.41, n1 = c + 2.41, nd = l === 2 ? 0 : -0.34;
  for (const n of [2, 3]) { const w = at.map((s) => door(s, n)); paint(null, 0.95); wallWith('brick', a, b, F(n), F(n + 1), w); for (const q of w) win(q, 'brick'); lintel(k, l, c - 2.4, c + 2.4, F(n) + 2.88, 0); }
  // floors 4 to 6: the recess, a flat arch of pale stone over it
  const sp = F(6) + 3.02, rise = 0.55; paint(null, 0.95);
  k.wall('brick', a, n0, F(4), F(7), 0); k.wall('brick', n1, b, F(4), F(7), 0);
  const seg = l === 2 ? 6 : 12, arc: V3[] = Array.from({ length: seg + 1 }, (_, i) => { const u = i / seg; return [n0 + (n1 - n0) * u, sp + rise * (1 - (2 * u - 1) ** 2), 0]; });
  k.strip('brick', arc, arc.map((p): V3 => [p[0], F(7), 0]));
  for (const n of [4, 5, 6]) { const w = at.map((s) => door(s, n)); paint(null, 0.85); wallWith('brick', n0, n1, F(n), n === 6 ? sp + rise : F(n + 1), w, nd); for (const q of w) win(q, 'brick', nd); if (n < 6) lintel(k, l, n0, n1, F(n) + 2.88, nd); }
  if (l < 2) { k.poly('stone', [[n0, F(4), nd], [n0, F(4), 0], [n1, F(4), 0], [n1, F(4), nd]], [0, 1, 0], 0.7); k.poly('brick', [[n0, F(4), 0], [n0, F(4), nd], [n0, sp, nd], [n0, sp, 0]], [1, 0, 0], [0.8, 0.45, 0.45, 0.8]); k.poly('brick', [[n1, F(4), nd], [n1, F(4), 0], [n1, sp, 0], [n1, sp, nd]], [-1, 0, 0], [0.45, 0.8, 0.8, 0.45]); k.grime = 0.5; k.strip('stone', arc, arc.map((p): V3 => [p[0], p[1], nd]), true); }
  paint(null, 1); k.strip('stone', arc.map((p): V3 => [p[0], p[1], 0.1]), arc.map((p, i): V3 => [p[0] + (i / seg - 0.5) * 0.7, p[1] + 0.66, 0.1])); if (l < 2) k.strip('stone', arc.map((p, i): V3 => [p[0] + (i / seg - 0.5) * 0.7, p[1] + 0.66, 0.1]), arc.map((p, i): V3 => [p[0] + (i / seg - 0.5) * 0.7, p[1] + 0.66, 0]));
  for (const [p, q] of [[a, n0], [n1, b]]) { paint(null, 0.95); k.box('stone', p - 0.02, q + 0.02, sp - 0.12, sp + 0.12, 0, 0.16, ['back'], 1, 0.6); paint(null, 0.6); k.box('terracotta', p, q, sp - 0.48, sp - 0.12, 0, 0.08, ['back', 'top'], 0.9, 0.7); if (l === 0) for (let s = p + 0.12; s < q - 0.08; s += 0.24) k.box('terracotta', s, s + 0.1, sp - 0.42, sp - 0.18, 0.08, 0.13, ['back']); }
  // floor 7 has windows and no balcony, floor 8 doors again
  const w7 = at.map((s) => sash(s, F(7) + 0.76, F(7) + 2.84)); paint(null, 0.95); wallWith('brick', a, b, F(7), F(8), w7); for (const q of w7) win(q, 'brick'); lintel(k, l, c - 2.4, c + 2.4, F(7) + 2.88, 0); paint(null, 1); k.box('stone', a, b, F(7) + 0.42, F(7) + 0.62, 0, 0.05, ['back'], 1, 0.7);
  const w8 = at.map((s) => door(s, 8)); paint(null, 0.95); wallWith('brick', a, b, F(8), TOP, w8); for (const q of w8) win(q, 'brick'); paint(null, 1); k.wall('stone', a, b, CORN - 0.28, CORN, 0.03);
  if (l < 2) { paint(null, 0.8); for (const [s, n] of [[a, 1], [b, -1]]) k.poly('brick', n > 0 ? [[s, F(2), D], [s, F(2), 0], [s, TOP, 0], [s, TOP, D]] : [[s, F(2), 0], [s, F(2), D], [s, TOP, D], [s, TOP, 0]], [-n, 0, 0], 0.8); } else { k.poly('brick', [[a, F(2), D], [a, F(2), 0], [a, TOP, 0], [a, TOP, D]], [-1, 0, 0], 0.7); k.poly('brick', [[b, F(2), 0], [b, F(2), D], [b, TOP, D], [b, TOP, 0]], [1, 0, 0], 0.7); }
  for (const n of [3, 4, 8]) balcony(a - 0.05, b + 0.05, F(n), 0, OUTB); for (const n of [5, 6]) balcony(n0 - 0.05, n1 + 0.05, F(n), 0, 0.95);
  cornice('paint', ATTIC, a, b, CORN, TOP, 0, 0.78, 0.55, 0.06); soot(a, b, CORN - 0.28, 1.4, 0.8, 0); soot(a, n0, F(7) - 1.2, 3.5, 0.6, 0); soot(n1, b, F(7) - 1.2, 3.5, 0.6, 0);

  // over the cornice: a narrower brick house with a pointed window, sloped stone at its shoulders
  const p = c - 2.92, q = c + 2.92, eave = 42.1, apex = 45.35, half = (q - p) / 2, dw = -0.08;
  const w9 = at.map((s) => sash(s, 31.0, 33.05)), w10: Win[] = [{ c: c - 1.1, w: 0.72, y0: 33.98, y1: 36.72 }, { c, w: 1.12, y0: 33.98, y1: 36.72, door: true }, { c: c + 1.1, w: 0.72, y0: 33.98, y1: 36.72 }], big: Win = { c, w: 3.0, y0: 38.5, y1: 40.95, rise: 1.95 };
  paint(null, 0.95); wallWith('brick', p, q, TOP - 0.1, 33.4, w9, dw); for (const s of w9) win(s, 'brick', dw); wallWith('brick', p, q, 33.4, 37.0, w10, dw); for (const s of w10) win(s, 'brick', dw);
  wallWith('brick', p, q, 37.0, eave, [], dw); // (cut below)
  k.poly('brick', [[p, eave, dw], [q, eave, dw], [c, apex, dw]], OUT, 0.92);
  // the pointed window stands on the wall: a dark pane, its bars and the broad pale arch
  const arch = (r: number, h: number, d: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [c + r * u, big.y1 + h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.1)), 0.62), d]; }), nn = l === 2 ? 8 : 16, gd = dw + 0.02;
  k.rgb = [0.3 * rnd(), 1.5, 0]; const lit = rnd() < 0.4; k.rgb = [(lit ? 0.5 : 0) + 0.2, 1.5, 0.98]; k.uvMap = (s, y) => [s - c, y - big.y0]; k.wall('glass', c - 1.5, c + 1.5, big.y0, big.y1, gd); const ar = arch(1.5, 1.95, gd, nn); k.strip('glass', ar.map((v): V3 => [v[0], big.y1, gd]), ar); k.rgb = null; k.uvMap = null;
  paint(null, 1); k.strip('stone', arch(1.5, 1.95, dw + 0.12, nn), arch(2.12, 2.6, dw + 0.12, nn)); if (l < 2) { k.strip('stone', arch(2.12, 2.6, dw + 0.12, nn), arch(2.12, 2.6, dw, nn)); k.grime = 0.5; k.strip('stone', arch(1.5, 1.95, dw, nn), arch(1.5, 1.95, dw + 0.12, nn)); }
  paint(null, 1); for (const [s0, s1] of [[p, c - 2.12], [c + 2.12, q]]) k.wall('stone', s0, s1, big.y1 - 0.02, big.y1 + 0.38, dw + 0.05); k.box('stone', c - 1.6, c + 1.6, big.y0 - 0.14, big.y0, dw, dw + 0.12, ['back'], 1, 0.6);
  if (l < 2) { const e = gd + 0.04; paint(null, 1); for (const s of [c - 0.62, c + 0.62]) k.wall('sash', s - 0.07, s + 0.07, big.y0, big.y1 + 1.5, e); for (const y of [big.y0 + 1.25, big.y1 + 0.05]) k.wall('sash', c - 1.5, c + 1.5, y - 0.06, y + 0.06, e); paint([0.1, 0.1, 0.095], 0.9); for (let i = 0; i < 6; i++) k.wall('roofkit', c - 1.12 + i * 0.1, c + 1.12 - i * 0.1, big.y1 + 0.45 + i * 0.2, big.y1 + 0.58 + i * 0.2, e + 0.005); }
  // mullions, lintel and the balcony of floor 10, a panel of laid-back brick over it
  paint(null, 1); if (l < 2) { for (const s of [c - 0.65, c + 0.65]) k.box('stone', s - 0.09, s + 0.09, 33.98, 36.72, dw - 0.1, dw + 0.06, ['back', 'top', 'bottom']); k.box('stone', c - 1.62, c + 1.62, 36.72, 37.0, dw, dw + 0.07, ['back'], 1, 0.6); paint(null, 0.6); for (let i = 0; i < (l ? 4 : 7); i++) k.wall('brick', c - 1.5, c + 1.5, 37.2 + i * (l ? 0.28 : 0.16), 37.3 + i * (l ? 0.28 : 0.16), dw + 0.02); lintel(k, l, c - 2.3, c + 2.3, 33.08, dw); }
  balcony(c - 2.45, c + 2.45, 33.95, dw, 0.9); if (l < 2) for (const s of [-2.2, -0.75, 0.75, 2.2]) { paint(null, 0.95); k.box('stone', c + s - 0.13, c + s + 0.13, 33.35, 33.82, dw, dw + 0.5, ['back', 'top'], 1, 0.5); }
  // shoulders: brick below, a steep stone slope against the wall
  for (const e of [-1, 1]) { const s0 = e < 0 ? a + 0.12 : q, s1 = e < 0 ? p : b - 0.12, hi = 37.9, lo = 34.4, P: V3[] = e < 0 ? [[s0, TOP, dw - 0.15], [s1, TOP, dw - 0.15], [s1, hi, dw - 0.15], [s0, lo, dw - 0.15]] : [[s0, TOP, dw - 0.15], [s1, TOP, dw - 0.15], [s1, lo, dw - 0.15], [s0, hi, dw - 0.15]]; paint(null, 0.9); k.poly('brick', P, OUT); paint(null, 1); const T0: V3 = e < 0 ? P[3] : P[3], T1: V3 = P[2], up = 0.24; k.poly('stone', [[T0[0], T0[1] - up, dw - 0.1], [T1[0], T1[1] - up, dw - 0.1], [T1[0], T1[1] + up, dw - 0.1], [T0[0], T0[1] + up, dw - 0.1]], OUT); k.poly('stone', e < 0 ? [[s0, lo + up, dw - 0.1], [s1, hi + up, dw - 0.1], [s1, hi + up, -0.8], [s0, lo + up, -0.8]] : [[s0, hi + up, dw - 0.1], [s1, lo + up, dw - 0.1], [s1, lo + up, -0.8], [s0, hi + up, -0.8]], [e * -0.95, 0.3, 0]); paint(null, 0.7); const so = e < 0 ? s0 : s1; k.poly('brick', e < 0 ? [[so, TOP, -0.8], [so, TOP, dw - 0.15], [so, lo + up, dw - 0.15], [so, lo + up, -0.8]] : [[so, TOP, dw - 0.15], [so, TOP, -0.8], [so, lo + up, -0.8], [so, lo + up, dw - 0.15]], [e, 0, 0]); }
  const side = inner > 0 ? q : p, rim = inner > 0 ? b : a; chimney(Math.min(side, rim) + 0.04, Math.max(side, rim) - 0.02, -3.7, -0.86, TOP - 0.1, 45.7);
  paint(null, 0.6); k.poly('roof', [[a, TOP - 0.02, 0], [b, TOP - 0.02, 0], [b, TOP - 0.02, -4.2], [a, TOP - 0.02, -4.2]], [0, 1, 0]); paint(null, 0.75); k.wall('brick_soot', a, b, TOP - 0.1, RIDGE - 0.3, -4.1);
  // side walls and the slate roof running back, the raked cornice
  paint(null, 0.8); k.poly('brick', [[p, TOP, -9], [p, TOP, dw], [p, eave, dw], [p, eave, -9]], [-1, 0, 0]); k.poly('brick', [[q, TOP, dw], [q, TOP, -9], [q, eave, -9], [q, eave, dw]], [1, 0, 0]);
  const over = 0.35, ny = half / Math.hypot(half, apex - eave), ns = (apex - eave) / Math.hypot(half, apex - eave), low = eave - over * (apex - eave) / half, front = dw + 0.42; paint(null, 1);
  for (const e of [-1, 1]) { const so = c + e * (half + over), A: V3 = [so, low + 0.32, front], B: V3 = [c, apex + 0.32, front], C: V3 = [c, apex + 0.32, -9], E: V3 = [so, low + 0.32, -9]; k.poly('slate', e < 0 ? [A, B, C, E] : [B, A, E, C], [e * ns, ny, 0]); k.poly('slate', e < 0 ? [B, A, E, C] : [A, B, C, E], [-e * ns, -ny, 0], 0.35); paint(ATTIC, 1); const dn = (v: V3): V3 => [v[0], v[1] - 0.42, v[2]]; k.poly('paint', e < 0 ? [dn(A), dn(B), B, A] : [dn(B), dn(A), A, B], OUT); if (l < 2) k.poly('paint', e < 0 ? [[A[0], A[1] - 0.42, dw], [B[0], B[1] - 0.42, dw], dn(B), dn(A)] : [[B[0], B[1] - 0.42, dw], [A[0], A[1] - 0.42, dw], dn(A), dn(B)], [-e * ns, -ny, 0], 0.4); paint(null, 1); }
  if (l < 2) { paint(null, 0.6); k.poly('terracotta', [[c - 0.62, apex - 1.15, dw + 0.03], [c + 0.62, apex - 1.15, dw + 0.03], [c, apex - 0.45, dw + 0.03]], OUT); }
}

/** a run of eight windows from s = a, floors 2 to 8, then the attic: hoods over pairs, boarded storey, slate with two dormers */
function run(k: Kit, l: Lod, a: number) {
  const b = a + REC, at = PAIRS.map((v) => a + v), duo = [0, 2, 4, 6].map((i) => (at[i] + at[i + 1]) / 2);
  for (let n = 2; n <= 8; n++) { const w = at.map((s, i) => (rnd() < 0.12 && i % 2 === 0 ? sash(s, F(n) + 0.62, F(n) + 2.86, 1.02) : door(s, n))); paint(null, 0.8 + rnd() * 0.16); wallWith('brick', a, b, n === 2 ? F(2) - 0.06 : F(n), n === 8 ? TOP : F(n + 1), w, D); for (const q of w) win(q, 'brick', D); if (n < 8) for (const c of duo) lintel(k, l, c - 1.42, c + 1.42, F(n) + 2.88, D); }
  paint(null, 1); k.wall('stone', a, b, CORN - 0.28, CORN, D + 0.03);
  for (let n = 3; n <= 8; n++) balcony(a, b, F(n), D, OUTB, [false, false]);
  cornice('paint', ATTIC, a, b, CORN, TOP, D, 0.78, 0.55); soot(a, b, CORN - 0.28, 1.2, 0.8, D);
  // floor 9: brick, segment-headed windows in pairs under curved wooden hoods
  const w9 = at.map((s): Win => ({ c: s, w: 0.95, y0: 31.05, y1: 32.72, rise: 0.22 })); paint(null, 0.95); wallWith('brick', a, b, TOP - 0.1, 33.9, w9, D); for (const q of w9) win(q, 'brick', D);
  for (const c of duo) { const n = l === 2 ? 5 : 10, lo: V3[] = [], hi: V3[] = []; for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, y = 32.72 + 0.62 * (1 - u * u); lo.push([c + u * 1.62, y, D + 0.3]); hi.push([c + u * 1.74, y + 0.4, D + 0.3]); } paint(ATTIC, 1); k.strip('paint', lo, hi); if (l < 2) { k.strip('paint', hi, hi.map((p): V3 => [p[0], p[1], D])); k.grime = 0.45; k.strip('paint', lo.map((p): V3 => [p[0], p[1], D]), lo); k.grime = 0.6; k.poly('paint', Array.from({ length: l ? 6 : 10 }, (_, e): V3 => { const g = (e * 2 * Math.PI) / (l ? 6 : 10); return [c + 0.17 * Math.cos(g), 33.32 + 0.17 * Math.sin(g), D + 0.31]; }), OUT); } }
  if (l < 2) for (const s of [a + 0.2, (duo[0] + duo[1]) / 2, (duo[1] + duo[2]) / 2, (duo[2] + duo[3]) / 2, b - 0.2]) { paint(ATTIC, 0.9); k.box('paint', s - 0.1, s + 0.1, 32.1, 33.2, D, D + 0.34, ['back'], 1, 0.6); }
  // floor 10: painted boards between the sash, a small cornice
  const d10 = D - 0.12, w10 = at.map((s) => sash(s, 34.35, 36.3, 1.0)); paint(ATTIC, 0.95); wallWith('paint', a, b, 33.9, EAVE, w10, d10); k.poly('paint', [[a, 33.9, D], [b, 33.9, D], [b, 33.9, d10], [a, 33.9, d10]], [0, 1, 0]); for (const q of w10) win(q, 'paint', d10, 0.16);
  if (l < 2) { const xs = [a, ...w10.flatMap((q) => [q.c - 0.5, q.c + 0.5]), b]; paint(ATTIC, 0.45); for (let i = 0; i < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.7) for (let y = 34.35; y < 36.3; y += l ? 0.28 : 0.16) k.wall('paint', xs[i] + 0.12, xs[i + 1] - 0.12, y, y + 0.035, d10 + 0.006); }
  cornice('paint', ATTIC, a, b, EAVE - 0.5, EAVE, d10, 0.4, 0.42);
  // the slate, two gabled dormers, the chimneys
  const run2 = 3.3, ds = d10 - 0.05, slope = (y: number) => ds - ((y - EAVE) / (RIDGE - EAVE)) * run2, nl = Math.hypot(run2, RIDGE - EAVE); paint(null, 0.95);
  k.poly('slate', [[a, EAVE, ds], [b, EAVE, ds], [b, RIDGE, ds - run2], [a, RIDGE, ds - run2]], [0, run2 / nl, (RIDGE - EAVE) / nl]);
  if (l < 2) for (let i = 0; i < (l ? 14 : 26); i++) { const w = 0.5 + rnd() * 1.8, h = 0.2 + rnd() * 0.7, s0 = a + 0.2 + rnd() * (REC - w - 0.4), y0 = EAVE + 0.2 + rnd() * (RIDGE - EAVE - h - 0.4), up = 0.012; paint(null, [0.55, 0.68, 0.78, 1.2, 1.35][Math.floor(rnd() * 5)]); k.poly('slate', [[s0, y0, slope(y0) + up], [s0 + w, y0, slope(y0) + up], [s0 + w, y0 + h, slope(y0 + h) + up], [s0, y0 + h, slope(y0 + h) + up]], [0, run2 / nl, (RIDGE - EAVE) / nl]); } // mended and slipped slates
  paint(ATTIC, 1); k.box('paint', a, b, RIDGE - 0.05, RIDGE + 0.22, ds - run2 - 0.12, ds - run2 + 0.1, ['bottom']);
  for (const c of [a + 3.4, b - 3.4]) { const p = c - 1.25, q = c + 1.25, dy0 = 37.75, dy1 = 40.75, ap = 42.35, df = slope(dy0) + 0.35, bk = slope(ap) - 0.1; paint(ATTIC, 1);
    k.wall('paint', p, q, dy0 - 0.3, dy1, df); k.poly('paint', [[p, dy1, df], [q, dy1, df], [c, ap, df]], OUT); k.poly('paint', [[p, dy0 - 0.3, bk], [p, dy0 - 0.3, df], [p, dy1, df], [p, dy1, bk]], [-1, 0, 0], 0.8); k.poly('paint', [[q, dy0 - 0.3, df], [q, dy0 - 0.3, bk], [q, dy1, bk], [q, dy1, df]], [1, 0, 0], 0.8);
    for (const e of [-1, 1]) { const u = 0.32, so = c + e * (1.25 + u), yl = dy1 - u * 1.28, A: V3 = [so, yl, df + 0.32], B: V3 = [c, ap + 0.12, df + 0.32], C: V3 = [c, ap + 0.12, bk], E: V3 = [so, yl, bk]; paint(null, 1); k.poly('slate', e < 0 ? [A, B, C, E] : [B, A, E, C], [e * 0.78, 0.62, 0]); k.poly('slate', e < 0 ? [B, A, E, C] : [A, B, C, E], [-e * 0.78, -0.62, 0], 0.35); paint(ATTIC, 1); const dn = (v: V3): V3 => [v[0], v[1] - 0.26, v[2]]; k.poly('paint', e < 0 ? [dn(A), dn(B), B, A] : [dn(B), dn(A), A, B], OUT); }
    paint(null, 1); for (const e of [-0.48, 0.48]) { k.rgb = [(rnd() < 0.35 ? 0.5 : 0) + rnd() * 0.49, 0.44, Math.round(2.3 * 20) + 0.98]; k.uvMap = (s, y) => [s - c - e, y - 38.05]; k.wall('glass', c + e - 0.43, c + e + 0.43, 38.05, 40.35, df + 0.02); k.rgb = null; k.uvMap = null; } if (l < 2) { paint(ATTIC, 1.15); for (const [s0, s1, y0, y1] of [[-1.05, 1.05, 37.9, 38.05], [-1.05, 1.05, 40.35, 40.5], [-1.05, -0.91, 38.05, 40.35], [0.91, 1.05, 38.05, 40.35], [-0.05, 0.05, 38.05, 40.35]]) k.box('paint', c + s0, c + s1, y0, y1, df, df + 0.08, ['back']); }
    paint(null, 1); }
  const m = a + REC / 2; chimney(m - 0.52, m + 0.52, -3.9, -1.0, TOP + 2.6, 45.6);
  if (l < 2) { paint(null, 1); k.poly('stone', [[m - 0.56, 33.4, -0.86], [m + 0.56, 33.4, -0.86], [m + 0.56, 34.3, -1.0], [m - 0.56, 34.3, -1.0]], [0, 0.15, 0.98]); k.box('brick', m - 0.5, m + 0.5, TOP, 33.4, D, -0.88, ['back', 'top']); }
}

/** the middle: an iron porch, the canted bay of floors 3 to 7, a tower with two cornices, three arches in a gable, a steep roof and the great chimney */
const BAY: P2[] = [[MC - 2.95, 0], [MC - 2.05, 1.12], [MC + 2.05, 1.12], [MC + 2.95, 0]], PORCH = 1.2;
function middle(k: Kit, l: Lod) {
  const f0 = k.f, a = M0, b = M1; paint(null, 0.95);
  k.wall('brick', a, BAY[0][0], F(3), F(8), 0); k.wall('brick', BAY[3][0], b, F(3), F(8), 0);
  for (let n = 3; n <= 7; n++) for (let i = 0; i < 3; i++) { const { fr, len } = sub(f0, BAY[i], BAY[i + 1]); k.f = fr; const at = i === 1 ? [len / 2 - 1.22, len / 2 + 1.22] : [len / 2], w = at.map((s) => sash(s, F(n) + 0.72, F(n) + 2.86, i === 1 ? 0.95 : 0.8)); paint(null, 0.95); wallWith('brick', 0, len, F(n), F(n + 1), w); for (const q of w) win(q, 'brick'); paint(null, 1); k.box('stone', -0.02, len + 0.02, F(n) + 0.5, F(n) + 0.72, 0, 0.07, ['back'], 1, 0.7); k.wall('stone', 0, len, F(n) + 2.86, F(n) + 3.1, 0.03); if (i === 1 && l < 2) carved(k, l, len / 2, F(n) + 0.72, F(n) + 2.86, 0.02); }
  k.f = f0;
  // floors 8 to 10: the same two windows and carved panel, flat
  for (let n = 8; n <= 10; n++) { const y0 = n === 8 ? F(8) : n === 9 ? 30.2 : 33.85, y1 = n === 8 ? 30.2 : n === 9 ? 33.85 : 36.7, s0 = n === 8 ? F(8) + 0.05 : n === 9 ? 30.85 : 34.45, s1 = n === 8 ? F(8) + 2.75 : n === 9 ? 32.95 : 36.45, w = [-1.42, 1.42].map((e): Win => ({ c: MC + e, w: 1.0, y0: s0, y1: s1, door: n === 8 })); paint(null, 0.95); wallWith('brick', a, b, y0, y1, w); for (const q of w) win(q, 'brick'); if (l < 2) carved(k, l, MC, s0, s1, 0.02); if (n > 8) { paint(null, 1); k.box('stone', a, b, s0 - 0.24, s0, 0, 0.05, ['back'], 1, 0.7); k.wall('stone', a + 1.5, b - 0.2, s1, s1 + 0.2, 0.03); } }
  cornice('paint', ATTIC, a + 1.45, b, 36.7, 37.8, 0, 0.7, 0.55, 0.05); paint(null, 0.95); k.wall('brick', a, b, 36.7, 37.8, 0);
  const w11 = [-1.25, 0, 1.25].map((e) => sash(MC + e, 38.08, 41.0, 0.86)); wallWith('brick', a, b, 37.8, 41.95, w11); for (const q of w11) win(q, 'brick'); cornice('paint', ATTIC, a + 1.45, b, 41.3, 41.95, 0, 0.5, 0.42, 0.05);
  // the sides over the runs' roofs
  paint(null, 0.8); for (const [d1, d0] of [[0, -2], [-2, -8.4]]) { k.poly('brick', [[a, F(2), d0], [a, F(2), d1], [a, 41.95, d1], [a, 41.95, d0]], [-1, 0, 0]); k.poly('brick', [[b, F(2), d1], [b, F(2), d0], [b, 41.95, d0], [b, 41.95, d1]], [1, 0, 0]); } k.poly('brick', [[b, 41.95, -8.4], [b, RIDGE - 2, -8.4], [a, RIDGE - 2, -8.4], [a, 41.95, -8.4]].map((v) => v as V3), [0, 0, -1]);
  // the steep slate, truncated, an iron cresting
  const yb = 41.95, yt = 50.4, r: V3[] = [[a, yb, 0], [b, yb, 0], [b, yb, -8.4], [a, yb, -8.4]], s0 = MC - 0.75, s1 = MC + 0.75, u: V3[] = [[s0, yt, -3.7], [s1, yt, -3.7], [s1, yt, -4.7], [s0, yt, -4.7]]; paint(null, 0.95);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, e1 = [r[j][0] - r[i][0], 0, r[j][2] - r[i][2]], e2 = [u[i][0] - r[i][0], yt - yb, u[i][2] - r[i][2]], n: V3 = [-e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1]], m = Math.hypot(...n); k.poly('slate', [r[i], r[j], u[j], u[i]], [n[0] / m, n[1] / m, n[2] / m]); }
  paint(ATTIC, 0.9); k.box('paint', s0 - 0.12, s1 + 0.12, yt - 0.1, yt + 0.2, -4.85, -3.55, ['bottom']); if (l < 2) for (let i = 0; i < 6; i++) { const s = s0 + (i * (s1 - s0)) / 5; k.poly('iron', [[s - 0.09, yt + 0.2, -3.6], [s + 0.09, yt + 0.2, -3.6], [s, yt + 0.75, -3.6]], OUT); }
  // three round arches in a gable standing on the second cornice
  const g0 = MC - 2.35, g1 = MC + 2.35, gy = 44.1, ga = 47.6, w = [-1.2, 0, 1.2].map((e): Win => ({ c: MC + e, w: 0.8, y0: 42.15, y1: 43.65, rise: 0.4 })); paint(null, 0.95); wallWith('brick', g0, g1, yb, gy + 0.35, w); for (const q of w) win(q, 'brick', 0, 0.2); k.poly('brick', [[g0, gy + 0.35, 0], [g1, gy + 0.35, 0], [MC, ga, 0]], OUT);
  for (const q of w) { paint(null, 1); ring(q.c, 0.4, 43.65, 0.4, 0.27, 'stone', 0, 0.07); } if (l < 2) { paint(null, 0.6); k.poly('terracotta', [[MC - 1.2, 45.1, 0.03], [MC + 1.2, 45.1, 0.03], [MC, 46.75, 0.03]], OUT); }
  paint(null, 0.8); k.poly('brick', [[g0, yb, -3.6], [g0, yb, 0], [g0, gy + 0.35, 0], [g0, gy + 0.35, -3.6]], [-1, 0, 0]); k.poly('brick', [[g1, yb, 0], [g1, yb, -3.6], [g1, gy + 0.35, -3.6], [g1, gy + 0.35, 0]], [1, 0, 0]);
  for (const e of [-1, 1]) { const so = MC + e * 2.75, yl = 44.0, A: V3 = [so, yl, 0.35], B: V3 = [MC, ga + 0.25, 0.35], C: V3 = [MC, ga + 0.25, -3.6], E: V3 = [so, yl, -3.6]; paint(null, 1); k.poly('slate', e < 0 ? [A, B, C, E] : [B, A, E, C], [e * 0.81, 0.58, 0]); k.poly('slate', e < 0 ? [B, A, E, C] : [A, B, C, E], [-e * 0.81, -0.58, 0], 0.35); paint(ATTIC, 1); const dn = (v: V3): V3 => [v[0], v[1] - 0.34, v[2]]; k.poly('paint', e < 0 ? [dn(A), dn(B), B, A] : [dn(B), dn(A), A, B], OUT); }
  // the broad chimney by the bay's east side comes out of the wall on corbels over floor 8; the smaller one stands behind the west edge
  for (let i = 0; i < 4; i++) { paint(null, 0.9 - i * 0.08); k.box('brick', a, a + 1.5, F(8) + 1.15 + i * 0.3, F(8) + 1.45 + i * 0.3, 0, 0.09 + i * 0.09, ['back', 'top']); } chimney(a, a + 1.5, -4.6, 0.38, F(8) + 2.35, 52.0); chimney(b - 1.25, b - 0.05, -5.4, -2.6, 41.6, 48.3);
  // the balcony of floor 8 follows the bay under it; brackets at its corners
  const out: P2[] = [[a - 0.02, 0], [a + 0.5, 1.75], [b - 0.5, 1.75], [b + 0.02, 0]], y = F(8); k.col = null; k.grime = 0.7; for (const [n, yy, fl] of [[1, y, 0], [-1, y - 0.15, 1]]) { const p = out.map(([s, d]): V3 => [s, yy, d]); k.poly('iron', fl ? [...p].reverse() : p.slice().reverse().reverse(), [0, n, 0], fl ? 0.35 : 0.9); }
  for (let i = 0; i < 3; i++) { flowerRail(out[i], out[i + 1], y); const { fr, len } = sub(f0, out[i], out[i + 1]); k.f = fr; k.grime = 0.8; k.wall('iron', 0, len, y - 0.15, y, 0.01); k.f = f0; } if (l < 2) for (let i = 0; i <= 5; i++) { const s = a + 0.6 + (i * (MID - 1.2)) / 5; k.poly('iron', [[s, y - 0.7, i === 0 || i === 5 ? 0 : 1.1], [s, y - 0.15, i === 0 || i === 5 ? 0 : 1.1], [s, y - 0.15, 1.7]], [1, 0, 0], 0.5); }
  k.grime = 1;
}
/** the terra cotta panel between the middle windows: sprays of leaves in low relief */
function carved(k: Kit, l: Lod, c: number, y0: number, y1: number, d: number) {
  paint(null, 0.55); k.wall('terracotta', c - 0.42, c + 0.42, y0, y1, d); if (l) { paint(null, 0.95); const n = 5, h = (y1 - y0) / n; for (let i = 0; i < n; i++) for (const e of [-0.2, 0.2]) k.poly('terracotta', [[c + e, y0 + i * h + 0.04, d + 0.02], [c + e + 0.15, y0 + (i + 0.5) * h, d + 0.02], [c + e, y0 + (i + 1) * h - 0.04, d + 0.02], [c + e - 0.15, y0 + (i + 0.5) * h, d + 0.02]], OUT); return; }
  const n = 8, h = (y1 - y0) / n; for (let i = 0; i < n; i++) for (const e of [-0.27, 0, 0.27]) { paint(null, 0.8 + 0.25 * ((i + (e ? 1 : 0)) % 2)); const y = y0 + (i + 0.5) * h, m = 7; k.poly('terracotta', Array.from({ length: m }, (_, q): V3 => { const g = (q * 2 * Math.PI) / m + i; return [c + e + 0.12 * Math.cos(g), y + h * 0.44 * Math.sin(g), d + 0.03]; }), OUT); }
}

/** each tenant's own paint on his door and frames, as multiples of the kit's green enamel: brown, black, blue, oxblood, worn cream, ochre (no colors of 1974 are known) */
const SHOP_PAINT: V3[] = [[1.25, 0.46, 0.36], [0.36, 0.23, 0.29], [0.5, 0.58, 1.25], [1.55, 0.34, 0.33], [3.3, 1.95, 1.75], [2.9, 1.35, 0.6]];
/** what tenants keep on the balconies. A photograph for each thing there is not: people lived here for years, and the National Register pictures show plants on the rails */
type Thing = 'pot' | 'pots' | 'chair' | 'line' | 'towel' | 'bike' | 'curtain' | 'canvas' | 'crates';
function thing(k: Kit, l: Lod, what: Thing, s: number, y: number, d0: number, out: number) {
  const m = plain(), rail = d0 + out - 0.05, mid = d0 + out * 0.6;
  const pot = (x: number, d: number, h: number, w: number) => { paint([0.2, 0.085, 0.045], 0.9); k.box(m, x - 0.13, x + 0.13, y, y + 0.24, d - 0.13, d + 0.13, ['bottom']); const G: V3[] = [[0.045, 0.085, 0.025], [0.06, 0.1, 0.03], [0.035, 0.065, 0.02]];
    for (let i = 0; i < (l ? 7 : 14); i++) { const a = i * 2.4, q = w * (0.5 + rnd() * 0.5), t = y + 0.24 + h * (0.35 + rnd() * 0.65); paint(G[i % 3], 0.8 + rnd() * 0.4); const e: V3 = [x + Math.cos(a) * q, t, d + Math.sin(a) * q * 0.6], b: V3 = [x + Math.cos(a) * 0.03, y + 0.24, d]; for (const z of [1, -1]) k.poly(m, z > 0 ? [b, [e[0] + 0.07, e[1] - h * 0.3, e[2]], e, [e[0] - 0.07, e[1] - h * 0.25, e[2]]] : [b, [e[0] - 0.07, e[1] - h * 0.25, e[2]], e, [e[0] + 0.07, e[1] - h * 0.3, e[2]]], [0, 0.4 * z, 0.92 * z]); } };
  const cloth = (x: number, w: number, y1: number, h: number, d: number, c: V3) => { paint(c, 0.9); const n = 3; for (let i = 0; i < n; i++) { const a = x + (i * w) / n, b = a + w / n, z = (i % 2 ? 0.02 : -0.02); k.poly(m, [[a, y1 - h, d + z], [b, y1 - h, d - z], [b, y1, d], [a, y1, d]], OUT); k.poly(m, [[b, y1 - h, d - z], [a, y1 - h, d + z], [a, y1, d], [b, y1, d]], [0, 0, -1]); } };
  if (what === 'curtain') {
    // an open window's curtain drawn out by the wind: held at the head, thrown out over the sill, folds across it; seen from both sides
    const nx = l ? 4 : 8, ny = l ? 4 : 7, w = 0.62, y1 = y + 2.1, h = 1.55 + rnd() * 0.3, reach = 0.42 + rnd() * 0.3, lean = (rnd() - 0.5) * 0.5, c = ([[0.5, 0.48, 0.42], [0.46, 0.38, 0.22], [0.42, 0.44, 0.42], [0.4, 0.16, 0.1]] as V3[])[Math.floor(rnd() * 4)];
    const at = (i: number, j: number): V3 => { const u = i / nx, v = j / ny, out = reach * Math.sin(Math.min(1, v * 1.12) * 1.75) * (0.55 + 0.45 * Math.sin(u * 3.0 + 0.3)); return [s + (u - 0.5) * w * (1 + 0.25 * v) + lean * v * v, y1 - h * v * (1 - 0.12 * v) + 0.05 * Math.sin(u * 5) * v, d0 - 0.16 + out + 0.035 * Math.sin(u * 19) * (0.3 + v)]; };
    const cloths = m; paint(c, 0.95);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const A = at(i, j + 1), B = at(i + 1, j + 1), C = at(i + 1, j), E = at(i, j), p = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], m = Math.hypot(...n) || 1, N: V3 = [n[0] / m, n[1] / m, n[2] / m]; k.poly(cloths, [A, B, C, E], N); k.poly(cloths, [B, A, E, C], [-N[0], -N[1], -N[2]]); }
  } else if (what === 'canvas') {
    // a painter's canvas put out to dry against the wall
    const w = 0.9, h = 1.15, z = (v: number) => d0 + 0.3 - 0.24 * v, C: V3[] = [[0.42, 0.33, 0.12], [0.1, 0.16, 0.3], [0.4, 0.1, 0.05], [0.09, 0.09, 0.09]]; paint([0.52, 0.5, 0.45], 1); k.poly(m, [[s - w / 2, y, z(0)], [s + w / 2, y, z(0)], [s + w / 2, y + h, z(1)], [s - w / 2, y + h, z(1)]], [0, 0.2, 0.98]);
    for (let i = 0; i < 5; i++) { const a = s - w / 2 + 0.08 + rnd() * 0.4, b = a + 0.14 + rnd() * 0.26, u = 0.08 + rnd() * 0.45, v = u + 0.12 + rnd() * 0.3; paint(C[(i + Math.floor(rnd() * 2)) % 4], 1); k.poly(m, [[a, y + u * h, z(u) + 0.006 + i * 0.002], [b, y + u * h * 1.05, z(u) + 0.006 + i * 0.002], [b - 0.03, y + v * h, z(v) + 0.006 + i * 0.002], [a + 0.05, y + v * h, z(v) + 0.006 + i * 0.002]], [0, 0.2, 0.98]); }
  } else if (what === 'crates') {
    // two milk crates and a coffee can of cigarette ends: a seat for the evening
    for (const [x, d, c] of [[s, mid, [0.16, 0.05, 0.03]], [s + 0.46, mid - 0.08, [0.05, 0.09, 0.17]]] as [number, number, V3][]) { paint(c, 0.9); k.box(m, x - 0.17, x + 0.17, y, y + 0.28, d - 0.17, d + 0.17, ['bottom']); paint([0.02, 0.02, 0.02], 1); for (const q of [0.07, 0.17]) k.wall(m, x - 0.13, x + 0.13, y + q, y + q + 0.055, d + 0.173); }
    paint([0.4, 0.06, 0.03], 1); k.box(m, s + 0.72, s + 0.86, y, y + 0.16, rail - 0.2, rail - 0.06, ['bottom']);
  }
  else if (what === 'pot') pot(s, rail - 0.2, 0.75, 0.32);
  else if (what === 'pots') { pot(s - 0.45, rail - 0.2, 0.5, 0.26); pot(s, rail - 0.24, 0.95, 0.36); pot(s + 0.42, rail - 0.2, 0.42, 0.24); }
  else if (what === 'towel') cloth(s, 0.62, y + 1.1, 0.72, rail + 0.03, [[0.34, 0.12, 0.08], [0.42, 0.4, 0.34], [0.1, 0.18, 0.26]][Math.floor(rnd() * 3)] as V3);
  else if (what === 'line') { paint([0.3, 0.29, 0.26], 1); k.bar(m, [s - 1.3, y + 1.72, mid], [s + 1.3, y + 1.72, mid], 0.012); const C: V3[] = [[0.5, 0.49, 0.45], [0.14, 0.2, 0.3], [0.45, 0.4, 0.3], [0.36, 0.1, 0.08]]; let x = s - 1.15; for (let i = 0; i < 4; i++) { const w = 0.36 + rnd() * 0.24; cloth(x, w, y + 1.71, 0.5 + rnd() * 0.4, mid, C[(i + Math.floor(s)) % 4]); x += w + 0.1; } }
  else if (what === 'chair') { const T: V3 = [0.4, 0.4, 0.38], C: V3 = [0.09, 0.2, 0.12], a = s - 0.27, b = s + 0.27, d = mid; paint(T, 1); for (const x of [a, b]) { k.bar(m, [x, y, d - 0.25], [x, y + 0.42, d + 0.22], 0.025); k.bar(m, [x, y, d + 0.25], [x, y + 0.92, d - 0.32], 0.025); } paint(C, 1); k.box(m, a, b, y + 0.38, y + 0.41, d - 0.2, d + 0.22, []); for (const z of [1, -1]) k.poly(m, z > 0 ? [[a, y + 0.45, d - 0.12], [b, y + 0.45, d - 0.12], [b, y + 0.9, d - 0.31], [a, y + 0.9, d - 0.31]] : [[b, y + 0.45, d - 0.13], [a, y + 0.45, d - 0.13], [a, y + 0.9, d - 0.32], [b, y + 0.9, d - 0.32]], [0, 0.38 * z, 0.92 * z]); }
  else { const R = 0.32, w0 = s - 0.5, w1 = s + 0.5, d = d0 + 0.2, seg = l ? 10 : 18; paint([0.05, 0.05, 0.05], 1); for (const c of [w0, w1]) for (let i = 0; i < seg; i++) { const p = (i * 2 * Math.PI) / seg, q = ((i + 1) * 2 * Math.PI) / seg; k.bar(m, [c + R * Math.cos(p), y + R + R * Math.sin(p), d], [c + R * Math.cos(q), y + R + R * Math.sin(q), d], 0.025); } paint([0.3, 0.05, 0.03], 1); const bar = (a: [number, number], b: [number, number]) => k.bar(m, [s + a[0], y + a[1], d], [s + b[0], y + b[1], d], 0.03); bar([-0.5, R], [-0.05, 0.28]); bar([-0.05, 0.28], [-0.17, 0.85]); bar([-0.17, 0.78], [0.36, 0.8]); bar([-0.05, 0.28], [0.38, 0.8]); bar([0.36, 0.92], [0.5, R]); bar([-0.5, R], [-0.17, 0.78]); }
}
/** where: place along the front, storey, wall and depth of the balcony */
const THINGS: [Thing, number, number][] = [['pots', PAV + 2.2, 2], ['chair', PAV + 9.6, 3], ['pot', PAV + 5.4, 3], ['towel', PAV + 12.1, 4], ['line', PAV + 4.6, 5], ['pots', PAV + 11.2, 5], ['bike', PAV + 7.8, 6], ['pot', PAV + 1.6, 7], ['towel', PAV + 6.4, 8], ['pot', M1 + 3.4, 2], ['line', M1 + 9.2, 3], ['pots', M1 + 5.1, 4], ['chair', M1 + 11.7, 4], ['towel', M1 + 2.6, 5], ['pots', M1 + 8.8, 6], ['pot', M1 + 12.6, 7], ['bike', M1 + 4.2, 8],
  ['curtain', PAV + 9.665, 2], ['curtain', PAV + 2.695, 3], ['curtain', PAV + 11.635, 4], ['curtain', PAV + 8.135, 5], ['curtain', PAV + 1.165, 6], ['curtain', PAV + 9.665, 7], ['curtain', M1 + 6.195, 2], ['curtain', M1 + 2.695, 3], ['curtain', M1 + 4.665, 4], ['curtain', M1 + 11.635, 5], ['curtain', M1 + 2.695, 6], ['curtain', M1 + 8.135, 7],
  ['chair', PAV + 3.4, 2], ['pots', PAV + 12.6, 2], ['canvas', PAV + 7.2, 3], ['pots', PAV + 1.9, 4], ['crates', PAV + 8.7, 4], ['pot', PAV + 9.0, 5], ['pot', PAV + 12.4, 6], ['chair', PAV + 10.8, 7], ['pots', M1 + 7.2, 2], ['chair', M1 + 10.6, 2], ['pot', M1 + 2.0, 3], ['crates', M1 + 5.3, 3], ['canvas', M1 + 10.7, 5], ['pots', M1 + 5.4, 5], ['towel', M1 + 11.0, 6], ['chair', M1 + 7.1, 7]];
/** the street floor: dark cast iron with clustered columns between the shops, a continuous cornice that carries the first balcony; the porch in the middle */
const SHOPS: [number, number][] = [[0.75, 7.35], [8.35, 14.95], [15.95, 22.1], [M1 + 0.35, 37.35], [38.35, 45.0], [46.0, LEN - 0.75]];
function street(k: Kit, l: Lod, t: FacadeTools) {
  const f0 = k.f, H = 3.72;
  SHOPS.forEach(([a, b], i) => { const kinds = [0, 21, 21, 6, 21, 0]; /* interiors' kinds: hardware under white tubes; the restaurant */ k.resetState(); k.tint = { ...TINT, shopfront: SHOP_PAINT[i] }; t.shopFloor(k, LEN, [a, (a + b) / 2, b], H, 'shopfront', [0, 1].map((q) => ({ unit: null, door: q === (i % 2) ? { s: (a + b) / 2 + (q ? 1 : -1) * 0.95, w: 1.0, h: 2.2 } : null, kindId: kinds[i], board: undefined })) as never, false, 0.17 * i, i); });
  k.tint = TINT ?? null; k.resetState();
  // solid iron behind and between
  const edges = [0, ...SHOPS.slice(0, 3).flat(), ...SHOPS.slice(3).flat(), LEN]; paint(IRON, 0.8);
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; if (b - a > 4) continue; k.wall('paint', a - 0.3, b + 0.3, -1.2, H + 0.1, 0.02); }
  k.wall('paint', SHOPS[2][1] - 0.3, M0 + 0.05, -1.2, H + 0.1, 0.02); k.wall('paint', M1 - 0.05, SHOPS[3][0] + 0.3, -1.2, H + 0.1, 0.02);
  k.wall('paint', 0, M0, H - 0.05, F2, 0.05); k.wall('paint', M1, LEN, H - 0.05, F2, 0.05);
  // columns: three shafts on a tall pedestal before every pier
  const cluster = (s: number, d: number, y0: number, y1: number, foot = 1.1, n = 3) => { paint(IRON, 1); k.box('paint', s - 0.36, s + 0.36, y0 - foot, y0 + 0.95, d, d + 0.42, ['back', 'bottom'], 1, 0.6); k.box('paint', s - 0.42, s + 0.42, y0 + 0.95, y0 + 1.07, d, d + 0.48, ['back'], 1, 0.6); for (let i = 0; i < n; i++) { const c = s + (i - (n - 1) / 2) * 0.22; if (l === 2) { k.box('paint', c - 0.07, c + 0.07, y0 + 1.07, y1 - 0.42, d, d + 0.3, ['back', 'top', 'bottom']); continue; } k.lathe('paint', [c, y0 + 1.07, d + 0.2], [0, 1, 0], [[0.12, 0], [0.085, 0.1], [0.08, y1 - y0 - 1.62], [0.15, y1 - y0 - 1.4]], l ? 6 : 12, [false, false]); } k.box('paint', s - 0.4, s + 0.4, y1 - 0.4, y1, d, d + 0.44, ['back', 'top'], 1, 0.5); };
  for (const s of [0.38, 7.85, 15.45, 37.85, 45.5, LEN - 0.38]) cluster(s, 0.05, 0, H);
  for (const [a, b] of [[-0.02, M0], [M1, LEN + 0.02]]) { paint(IRON, 1); k.box('paint', a, b, H, H + 0.14, 0, 0.5, ['back'], 1, 0.4); k.box('paint', a, b, H + 0.14, F2 - 0.3, 0, 0.36, ['back', 'top'], 1, 0.7); k.box('paint', a, b, F2 - 0.3, F2 - 0.12, 0, 0.95, ['back'], 1, 0.35); }
  balcony(0, M0, F2, 0, OUTB, [true, false]); balcony(M1, LEN, F2, 0, OUTB, [false, true]);
  // the recessed runs step back over the shops: the ledge
  paint(null, 0.6); for (const a of [PAV, M1]) k.poly('roof', [[a, F2 - 0.01, D], [a, F2 - 0.01, 0], [a + REC, F2 - 0.01, 0], [a + REC, F2 - 0.01, D]], [0, 1, 0]);

  // the porch: four clusters at the walk, an iron wall with two arched windows and the doors; over it the storey of columns and arches
  const p0 = M0 + 0.1, p1 = M1 - 0.1; paint(IRON, 0.75); const wins: Win[] = [{ c: M0 + 1.75, w: 1.7, y0: 1.0, y1: 2.7, rise: 0.62 }, { c: M1 - 1.45, w: 1.3, y0: 1.0, y1: 2.8, rise: 0.5 }];
  const da = MC - 0.75, db = MC + 1.75, dt = 3.05, G = t.groundAt(f0.ox + f0.tx * MC, f0.oz + 0.2), g = G === null ? 0.3 : G + 0.45 - f0.oy; wallWith('paint', M0, da, -1.2, F2, [wins[0]]); wallWith('paint', db, M1, -1.2, F2, [wins[1]]); k.wall('paint', da, db, dt, F2, 0); if (l === 2) k.wall('paint', da, db, -1.2, g, 0); for (const q of wins) win(q, 'paint', 0, 0.2, 0.9);
  k.rgb = t.shopRGB(true, 0.31, (db - da) / 2, 13, dt - g); k.uvMap = (s, y) => [s - (da + db) / 2, y - g]; k.wall('shopglass', da - 0.02, db + 0.02, g - 0.02, dt + 0.02, l === 2 ? 0.02 : -0.7); k.rgb = null; k.uvMap = null;
  if (l < 2) { paint([0.15, 0.085, 0.045], 0.9); for (let i = 0; i <= 4; i++) { const s = da + (i * (db - da)) / 4; k.box('roofkit', s - 0.06, s + 0.06, g, dt, -0.7, -0.6, ['back', 'top', 'bottom']); } for (const y of [g, g + 2.2, dt - 0.14]) k.box('roofkit', da, db, y, y + 0.14, -0.7, -0.61, ['back', 'left', 'right']); paint(IRON, 0.7); k.poly('paint', [[da, g - 0.8, 0], [da, g - 0.8, -0.72], [da, dt, -0.72], [da, dt, 0]], [1, 0, 0], 0.6); k.poly('paint', [[db, g - 0.8, -0.72], [db, g - 0.8, 0], [db, dt, 0], [db, dt, -0.72]], [-1, 0, 0], 0.6); k.poly('paint', [[da, dt, 0], [da, dt, -0.72], [db, dt, -0.72], [db, dt, 0]], [0, -1, 0], 0.4); }
  paint(null, 0.6); k.poly('stone', [[da, g, -0.75], [da, g, 0.42], [db, g, 0.42], [db, g, -0.75]], [0, 1, 0]); k.box('stone', da - 0.35, db + 0.35, -1.2, g - 0.15, 0, 0.78, ['back'], 0.7, 0.5); k.wall('stone', da - 0.02, db + 0.02, g - 0.15, g, 0.42); k.wall('paint', da - 0.05, db + 0.05, -1.2, g + 0.01, -0.72);
  // the porch's columns by the picture of 1983: pale slender shafts in threes with leafy capitals, on tall dark paneled pedestals, a dark curve from each group out under the balcony
  for (const s of [p0 + 0.35, da - 0.42, db + 0.42, p1 - 0.35]) {
    const d = PORCH - 0.42, y1 = H + 0.1, PEDESTAL = 1.32; paint(IRON, 1); k.box('paint', s - 0.36, s + 0.36, -1.1, PEDESTAL - 0.12, d, d + 0.42, ['back', 'bottom'], 1, 0.6); k.box('paint', s - 0.42, s + 0.42, PEDESTAL - 0.12, PEDESTAL, d - 0.03, d + 0.48, ['back'], 1, 0.6); if (l < 2) { paint(IRON, 1.9); k.wall('paint', s - 0.24, s + 0.24, 0.3, PEDESTAL - 0.28, d + 0.426); paint(IRON, 0.7); k.wall('paint', s - 0.2, s + 0.2, 0.34, PEDESTAL - 0.32, d + 0.43); }
    for (const [x, z] of [[-0.23, 0.14], [0, 0.29], [0.23, 0.14]]) { const top = y1 - 0.2; paint(PALE_IRON, 1); if (l === 2) { k.box('paint', s + x - 0.055, s + x + 0.055, PEDESTAL, top, d + z - 0.05, d + z + 0.05, ['back', 'top', 'bottom']); continue; }
      k.lathe('paint', [s + x, PEDESTAL, d + z], [0, 1, 0], [[0.1, 0], [0.1, 0.05], [0.062, 0.1], [0.055, top - PEDESTAL - 0.36], [0.08, top - PEDESTAL - 0.34], [0.062, top - PEDESTAL - 0.3], [0.13, top - PEDESTAL - 0.04], [0.13, top - PEDESTAL]], l ? 7 : 12, [false, false]);
      for (let i = 0; i < (l ? 4 : 7); i++) { const a = (i * 2 * Math.PI) / (l ? 4 : 7) + 0.5, X = s + x, Z = d + z, ca = Math.cos(a), sa = Math.sin(a), r0 = 0.075, r1 = 0.165, q = 0.045; if (sa < -0.5) continue; paint(PALE_IRON, 0.8 + 0.2 * (i % 2)); k.poly('paint', [[X + r0 * ca + q * sa, top - 0.3, Z + r0 * sa - q * ca], [X + r0 * ca - q * sa, top - 0.3, Z + r0 * sa + q * ca], [X + r1 * ca - q * 0.6 * sa, top - 0.07, Z + r1 * sa + q * 0.6 * ca], [X + r1 * ca + q * 0.6 * sa, top - 0.07, Z + r1 * sa - q * 0.6 * ca]], [ca * 0.9, -0.3, sa * 0.9]); } }
    paint(IRON, 1); k.box('paint', s - 0.4, s + 0.4, y1 - 0.2, y1, d, d + 0.46, ['back', 'top'], 1, 0.5);
    if (l < 2) { const N = l ? 5 : 9, R = 0.62, inner: V3[] = [], outer: V3[] = []; for (let i = 0; i <= N; i++) { const a = (Math.PI / 2) * (i / N); inner.push([s, F2 - 0.3 - R + R * Math.sin(a), PORCH + 0.05 + R - R * Math.cos(a)]); outer.push([s, F2 - 0.3 - (i === N ? 0 : 0), PORCH + 0.05 + R - R * Math.cos(a)]); } paint(IRON, 0.9); for (const [x, e] of [[-0.05, -1], [0.05, 1]]) for (let i = 0; i < N; i++) { const g = (v: V3): V3 => [s + x, v[1], v[2]], P = [g(inner[i]), g(inner[i + 1]), g(outer[i + 1]), g(outer[i])]; k.poly('paint', e > 0 ? [...P].reverse() : P, [e, 0, 0]); } }
  }
  paint(IRON, 1); k.box('paint', M0 - 0.05, M1 + 0.05, H + 0.1, F2 - 0.3, 0, PORCH + 0.1, ['back', 'top'], 1, 0.35); k.box('paint', M0 - 0.45, M1 + 0.45, F2 - 0.3, F2 - 0.12, 0, PORCH + 0.75, ['back'], 1, 0.35);
  balcony(M0 - 0.4, M1 + 0.4, F2, 0, PORCH + 0.95);
  const bulb = (s: number, y: number, d: number, r: number) => { paint([1.25, 0.82, 0.42], 1); k.lathe('globe', [s, y, d], [0, -1, 0], [[r * 0.5, 0], [r, r * 0.7], [r * 0.8, r * 1.5], [0, r * 1.9]], l === 2 ? 4 : l ? 7 : 12, [false, false]); };
  for (const s of [M0 + 1.5, MC - 0.55, MC + 1.55, M1 - 1.5]) bulb(s, H + 0.09, 0.55, 0.13);
  const mid = MC + 0.5; k.rgb = [1.7, 2.6, 0]; k.uvMap = (q, _y, d) => [q - mid, 0.5 + Math.abs(d - 1.9)]; t.pavePool(k, M0 - 1.4, M1 + 1.4, 0.02, 4.8); k.rgb = null; k.uvMap = null;
  // floor 2 of the porch
  const w2 = [-2.55, -0.85, 0.85, 2.55].map((e): Win => ({ c: MC + e, w: 1.05, y0: F2 + 0.35, y1: F2 + 2.1, rise: 0.45 })); paint(IRON, 0.8); wallWith('paint', M0, M1, F2, F(3), w2, 0.35); for (const q of w2) win(q, 'paint', 0.35, 0.2, 0.5); k.poly('paint', [[M0, F2, -1], [M0, F2, 0.35], [M0, F(3), 0.35], [M0, F(3), -1]], [-1, 0, 0], 0.7); k.poly('paint', [[M1, F2, 0.35], [M1, F2, -1], [M1, F(3), -1], [M1, F(3), 0.35]], [1, 0, 0], 0.7);
  for (const s of [M0 + 0.42, MC - 1.7, MC + 1.7, M1 - 0.42]) cluster(s, PORCH - 0.5, F2 - 0.55, F(3) - 0.55, 0); paint(IRON, 1); k.box('paint', M0 - 0.05, M1 + 0.05, F(3) - 0.55, F(3) - 0.15, 0, PORCH + 0.1, ['back', 'top'], 1, 0.35); balcony(M0 - 0.4, M1 + 0.4, F(3), 0, PORCH + 0.95);
  // narrative's names: the vacuum cleaner man, and LA QUIJADA in script (its neon: an italic of the slab letters until a script is drawn) over its trade
  for (const [i, text, bg, ink, h] of [[1, 'VACUUM CLEANERS REPAIRED', [0.03, 0.06, 0.13], [0.62, 0.58, 0.46], 0.235], [4, 'THROWN BACK TACKLE · KNIVES', [0.03, 0.03, 0.032], [0.55, 0.5, 0.36], 0.15], [3, 'SPANISH RESTAURANT · PAELLA · LOBSTER', [0.05, 0.02, 0.016], [0.6, 0.47, 0.2], 0.12]] as [number, string, V3, V3, number][]) {
    const [a, b] = SHOPS[i], c = (a + b) / 2, food = i === 3, fish = i === 4; k.resetState(); paint(bg, 0.9); k.box('paint', a + 0.35, b - 0.35, H - 0.95, H - 0.04, 0.1, 0.24, ['back'], 1, 0.7); paint(ink, 1); if (l < 2 || h > 0.2) fit(k, plain(), text, c, food ? H - 0.91 : fish ? H - 0.9 : H - 0.63, 0.242, h, b - a - 1.1, l === 0 ? 1 : 2);
    if (fish) { paint([1.0, 0.5, 0.16], 1); k.uvMap = () => [0, 2500]; fit(k, 'globe', 'THROWN BACK', c, H - 0.55, 0.246, 0.38, b - a - 1.0, 2, 0.75); k.uvMap = null; } // (the sign of 1974 was 24 feet of neon: here it runs along the board)
    if (food) script(k, 'La Quijada', c, H - 0.55, 0.245, 0.205, [1.7, 0.14, 0.07], [0.3, 0.035, 0.025], l);
  }
  k.resetState();
  if (l < 2) { for (const [what, s, n] of THINGS) thing(k, l, what, s, F(n), n === 2 ? 0 : D, OUTB);
    // two bronze tablets by the door, too small to read from the walk
    const x = db + 0.98; for (const [y0, h] of [[1.75, 0.42], [1.2, 0.42]]) { paint([0.15, 0.095, 0.04], 1); k.box('roofkit', x - 0.24, x + 0.24, y0, y0 + h, 0, 0.035, ['back'], 1, 0.7); paint([0.36, 0.25, 0.12], 1); for (let i = 0; i < 5; i++) k.wall('roofkit', x - 0.18 + (i === 0 ? 0.05 : 0), x + 0.18 - (i % 2 ? 0.04 : 0) - (i === 0 ? 0.05 : 0), y0 + h - 0.09 - i * 0.065, y0 + h - 0.09 - i * 0.065 + (i ? 0.018 : 0.035), 0.037); } k.resetState(); }
}
/** cloth canopy from the porch to the curb. The nearest picture is of November 1983 (https://www.flickr.com/photos/paulwrightuk/7865651030, black and white, study only): broad dark and white
 *  stripes over the top, a dark hanging edge with the name in large white letters with feet, small scallops, thin poles in a cluster at the curb, no bulbs. The dark one's color is a guess */
const FEET: Record<string, [number, number][]> = { H: [[202, 0], [847, 0], [202, 915], [847, 915]], T: [[444, 0]], E: [[202, 0], [202, 915]], L: [[202, 0], [202, 915]], A: [[130, 0], [917, 0]] };
function canopy(k: Kit, l: Lod) {
  const c = MC + 0.5, w = 1.25, d0 = PORCH + 0.05, d1 = 4.35, y = 2.5, e0 = 0.4, h = 1.05, n = l === 2 ? 4 : 10, DARK: V3 = [0.07, 0.013, 0.015], LIGHT: V3 = [0.5, 0.48, 0.42], m = plain(), f0 = k.f;
  const A = (d: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const g = Math.PI * (1 - i / n); return [c + w * Math.cos(g), y + e0 + (h - e0) * Math.sin(g), d]; }), bands = 9;
  for (let i = 0; i < bands; i++) { const a = d0 + ((d1 - d0) * i) / bands, b = d0 + ((d1 - d0) * (i + 1)) / bands; paint(i % 2 ? LIGHT : DARK, 1); k.strip(m, A(b), A(a)); }
  paint([0.12, 0.1, 0.09], 0.5); k.strip(m, A(d0), A(d1));
  paint(DARK, 1); k.poly(m, [[c - w, y + e0, d1], ...A(d1).slice(1, -1), [c + w, y + e0, d1]].reverse() as V3[], OUT);
  // the hanging edge on three sides, scalloped, the name on it
  for (const [p, q, text] of [[[c - w, d0], [c - w, d1], 'HOTEL CHELSEA'], [[c - w, d1], [c + w, d1], ''], [[c + w, d1], [c + w, d0], 'HOTEL CHELSEA']] as [P2, P2, string][]) {
    const { fr, len } = sub(f0, p, q); k.f = fr; paint(DARK, 1); k.wall(m, 0, len, y, y + e0, 0.004); k.grime = 0.35; k.poly(m, [[len, y, -0.004], [0, y, -0.004], [0, y + e0, -0.004], [len, y + e0, -0.004]], [0, 0, -1]);
    if (l === 2) { paint(LIGHT, 0.9); k.wall(m, len * 0.12, len * 0.88, y + 0.16, y + 0.26, 0.012); continue; }
    const u = Math.round(len / 0.2), v = len / u; for (let i = 0; i < u; i++) { const x = (i + 0.5) * v, half = [0, 1, 2, 3, 4].map((z): V3 => [x - (v / 2) * Math.cos((z * Math.PI) / 4), y - 0.075 * Math.sin((z * Math.PI) / 4), 0.004]); paint(DARK, 1); k.poly(m, half, OUT); k.poly(m, half.map((z): V3 => [z[0], z[1], -0.004]).reverse(), [0, 0, -1], 0.4); }
    if (!text) continue; paint(BONE, 1); const need = [...text].reduce((z, ch) => z + (ch === ' ' ? 330 : GLYPHS[ch]?.[0] ?? 0), 0) / 1000 + 0.05 * (text.length - 1), size = Math.min(0.29, (len - 0.2) / need); letters(k, m, text, len / 2, y + 0.05, 0.008, size, 0.004, 2, 0.05);
    const z = size / 1000; let x = len / 2 - (need * size) / 2; for (const ch of text) { for (const [foot, at] of FEET[ch] ?? []) k.wall(m, x + (foot - 175) * z, x + (foot + 175) * z, y + 0.05 + at * z, y + 0.05 + (at + 85) * z, 0.0125); x += (ch === ' ' ? 330 : GLYPHS[ch]?.[0] ?? 0) * z + 0.05 * size; }
  }
  k.f = f0; k.col = null; k.grime = 0.9; for (const e of [-1, 1]) for (const [x, z] of (l === 2 ? [[0.06, 0.08]] : [[0.05, 0.07], [0.17, 0.07], [0.05, 0.19]])) k.cyl('iron', c + e * (w - x), d1 - z, -0.6, y + e0, 0.021, 0.021, l === 2 ? 4 : 6);
  k.resetState();
}
/** the bent glass of each letter, as strokes in the glyphs' own units (a thousandth of the height): `twin` strokes run as two tubes side by side */
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const q = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)]; });
const TUBES: Record<string, P2[][]> = {
  H: [[[202, 70], [202, 930]], [[847, 70], [847, 930]], [[250, 515], [800, 515]]], O: [arc(565, 500, 400, 415, 0, 360, 14)], T: [[[90, 919], [798, 919]], [[444, 70], [444, 850]]],
  E: [[[840, 81], [202, 81], [202, 919], [815, 919]], [[250, 506], [770, 506]]], L: [[[202, 930], [202, 81], [775, 81]]], C: [arc(550, 500, 385, 415, 42, 318, 12)], A: [[[130, 60], [524, 900], [917, 60]], [[290, 335], [757, 335]]],
  S: [[[828, 750], [735, 880], [565, 932], [370, 912], [240, 830], [208, 700], [290, 590], [480, 525], [690, 460], [815, 370], [820, 220], [720, 110], [510, 68], [300, 100], [170, 200], [130, 290]]],
};
/** the glow a tube throws on what is behind it: a soft fan, bright in the middle and gone at the rim, in the gas's own color (the window-neon material at a solid spot of its mask) */
function glow(k: Kit, c: V3, power: number, at: (x: number, y: number) => V3, n: V3, seg = 10) {
  const R = [[0, 1], [0.3, 0.62], [0.62, 0.2], [1, 0]]; k.rgb = null; k.col = c; k.uvMap = () => [132 / 1024, 1 - 638 / 1024];
  for (let r = 0; r < 3; r++) for (let i = 0; i < seg; i++) { const p = (i * 2 * Math.PI) / seg, q = ((i + 1) * 2 * Math.PI) / seg, [r0, g0] = R[r], [r1, g1] = R[r + 1], v = (o: number, a: number) => at(o * Math.cos(a), o * Math.sin(a));
    if (r) k.poly('neon', [v(r0, p), v(r1, p), v(r1, q), v(r0, q)], n, [g0, g1, g1, g0].map((g) => g * power) as never); else k.poly('neon', [v(0, 0), v(r1, p), v(r1, q)], n, [g0, g1, g1].map((g) => g * power) as never); }
  k.uvMap = null; k.col = null;
}
const WHITE_GAS: V3 = [1.0, 0.82, 0.6], RED_GAS: V3 = [1.0, 0.1, 0.035];
/** the same light once the brick has thrown it back */
const ONBRICK_WHITE: V3 = [1.0, 0.5, 0.3], ONBRICK_RED: V3 = [1.0, 0.06, 0.02];
/** the neon sign of 1949: a dark box edge-on to the street, HOTEL stacked in white, CHELSEA in red across a wider foot; painted letters with bent tubes standing on them */
function sign(k: Kit, l: Lod) {
  const s = MC + 1.95, t = 0.2, d0 = 1.55, d1 = 2.85, y0 = 13.2, y1 = 25.2, f0 = k.f, dark: V3 = [0.022, 0.026, 0.032]; paint(dark, 1);
  k.box('paint', s - t, s + t, y0, y1, d0, d1, []); paint(RED, 0.8); k.box('paint', s - t - 0.06, s + t + 0.06, y0 - 1.3, y0, d0 - 0.25, d1 + 0.85, []);
  if (l < 2) { k.col = null; for (const y of [y0 + 0.6, y0 + 4.2, y0 + 7.8, y1 - 0.6]) { k.bar('iron', [s, y, 1.1], [s, y, d0], 0.07); k.bar('iron', [s - 0.9, y + 0.1, 1.1], [s, y, d0 + 0.3], 0.035); k.bar('iron', [s + 0.1, y + 0.9, 1.1], [s, y, d0 + 0.3], 0.035); } }
  for (const e of [-1, 1]) for (const foot of [false, true]) {
    const o = foot ? t + 0.06 : t, q0 = foot ? d0 - 0.25 : d0, q1 = foot ? d1 + 0.85 : d1, { fr, len } = e < 0 ? sub(f0, [s - o, q0], [s - o, q1]) : sub(f0, [s + o, q1], [s + o, q0]);
    const put = (text: string, y: number, h: number, body: V3, gas: V3, tube: V3, track: number, narrow: number, twin: number) => {
      k.f = { ...fr, tx: fr.tx * narrow, tz: fr.tz * narrow }; const mid = len / 2 / narrow, q = h / 1000; paint(body, 1); letters(k, plain(), text, mid, y, 0.004, h, 0.03, 2, track);
      const wide = [...text].reduce((n, ch) => n + GLYPHS[ch][0] * q + track * h, 0) - track * h; let x = mid - wide / 2;
      for (const ch of text) {
        // the light lies along the tubes and is gone a hand's width from them
        if (l < 2) { const r = foot ? 0.085 : 0.15, g = foot ? 0.13 : 0.1; k.rgb = null; k.col = gas; k.uvMap = () => [132 / 1024, 1 - 638 / 1024]; for (const run of TUBES[ch]) for (let i = 0; i + 1 < run.length; i++) { const A = [x + run[i][0] * q, y + run[i][1] * q], B = [x + run[i + 1][0] * q, y + run[i + 1][1] * q], m = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (-(B[1] - A[1]) / m) * r, ny = ((B[0] - A[0]) / m) * r; k.poly('neon', [[A[0], A[1], 0.037], [B[0], B[1], 0.037], [B[0] + nx, B[1] + ny, 0.037], [A[0] + nx, A[1] + ny, 0.037]], OUT, [g, g, 0, 0]); k.poly('neon', [[B[0], B[1], 0.037], [A[0], A[1], 0.037], [A[0] - nx, A[1] - ny, 0.037], [B[0] - nx, B[1] - ny, 0.037]], OUT, [g, g, 0, 0]); } k.uvMap = null; k.col = null; }
        k.rgb = null; k.col = tube; k.grime = 1; k.uvMap = () => [0, 2500];
        for (const run of TUBES[ch]) for (const off of twin ? [-twin, twin] : [0]) {
          // each point moves along the mean normal of its two pieces, so the pair stays parallel round the bends
          const closed = run.length > 3 && Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) < 1, N = run.length;
          const P = run.map((p, i): V3 => { const a = run[i ? i - 1 : closed ? N - 2 : 0], b = run[i < N - 1 ? i + 1 : closed ? 1 : N - 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (p[0] - ((b[1] - a[1]) / m) * off) * q, y + (p[1] + ((b[0] - a[0]) / m) * off) * q, 0.075]; });
          for (let i = 0; i < N - 1; i++) if (l < 2) k.bar('globe', P[i], P[i + 1], foot ? 0.03 : 0.034); else { const [A, B] = [P[i], P[i + 1]], m = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (-(B[1] - A[1]) / m) * 0.03, ny = ((B[0] - A[0]) / m) * 0.03; k.poly('globe', [[A[0] - nx, A[1] - ny, 0.05], [B[0] - nx, B[1] - ny, 0.05], [B[0] + nx, B[1] + ny, 0.05], [A[0] + nx, A[1] + ny, 0.05]], OUT); }
        }
        k.uvMap = null; k.col = null; x += GLYPHS[ch][0] * q + track * h;
      }
    };
    if (foot) put('CHELSEA', y0 - 0.99, 0.68, [0.5, 0.42, 0.32], RED_GAS, [2.6, 0.24, 0.1], 0.04, 0.5, 0); else [...'HOTEL'].forEach((ch, i) => put(ch, y1 - 2.25 - i * 2.33, 1.62, [0.24, 0.225, 0.19], WHITE_GAS, [2.4, 2.1, 1.65], 0.06, 1, 46));
  }
  k.f = f0;
  // the light on the brick beside it: white the height of the shaft, red low down by the foot, on both sides of the bay and on the bay itself
  if (l < 2) {
    for (const [c, p, sm, ym, w, h] of [[ONBRICK_WHITE, 0.055, M1 + 1.5, 19.4, 4.2, 7.4], [ONBRICK_RED, 0.055, M1 + 1.1, 12.7, 3.6, 3.2]] as [V3, number, number, number, number, number][]) { glow(k, c, p, (a, b) => [Math.max(M1 + 0.02, sm + a * w), ym + b * h, D + 0.03], OUT, 14); glow(k, c, p, (a, b) => [Math.min(M1 - 0.02, Math.max(BAY[3][0] + 0.02, BAY[3][0] + 0.4 + a * 3)), ym + b * h, 0.03], OUT, 14); }
    const { fr, len } = sub(f0, BAY[2], BAY[3]); k.f = fr; for (const [c, p, ym, h] of [[ONBRICK_WHITE, 0.085, 19.4, 7.2], [ONBRICK_RED, 0.06, 12.8, 2.8]] as [V3, number, number, number][]) glow(k, c, p, (a, b) => [Math.min(len, Math.max(0, len / 2 + a * 1.6)), ym + b * h, 0.075], OUT, 14); k.f = f0;
    const g = sub(f0, BAY[1], BAY[2]); k.f = g.fr; for (const [c, p, ym, h] of [[ONBRICK_WHITE, 0.05, 19.4, 7.2], [ONBRICK_RED, 0.045, 12.8, 2.8]] as [V3, number, number, number][]) glow(k, c, p, (a, b) => [Math.min(g.len, Math.max(0, g.len - 0.3 + a * 2.6)), ym + b * h, 0.075], OUT, 14); k.f = f0;
  }
  k.resetState();
}

/** the west wall over the synagogue and the back, common brick with a few windows; the flat roof */
function rest(k: Kit, l: Lod, t: FacadeTools, oy: number) {
  for (let i = 0; i < RING.length - 1; i++) {
    const { fr, L: len } = t.frameFor(RING[i + 1], RING[i], oy), west = i === RING.length - 2; k.f = fr; k.resetState(); paint(null, 0.85);
    if (i === 0) { k.wall('brick_soot', 0, len - 4.1, -1.2, RIDGE - 0.3); k.wall('brick_soot', len - 4.1, len, -1.2, TOP); continue; } // (against No. 214's higher wall)
    if (west) { k.wall('brick_soot', 0, 4.1, -1.2, TOP); k.wall('brick_soot', 4.1, len, -1.2, RIDGE - 0.3); } else k.wall('brick_soot', 0, len, -1.2, RIDGE - 0.3);
    if (len < 4) continue;
    const n = Math.max(1, Math.floor(len / 4.4)); for (let fl = west ? 7 : 2; fl <= 11; fl++) for (let j = 0; j < n; j++) { const c = ((j + 0.5) * len) / n; if (west && fl > 8 && c < 5) continue; if (west && j % 2 && fl % 2) continue; const y = F(fl) + 0.8; k.rgb = t.glassRGB(rnd() < 0.25, rnd(), 0.48, rnd() < 0.4 ? 1.1 : 99, 1.9); k.uvMap = (s, v) => [s - c, v - y]; k.wall('glass', c - 0.48, c + 0.48, y, y + 1.9, 0.012); k.rgb = null; k.uvMap = null; if (l < 2) { paint(null, 0.8); k.wall('stone', c - 0.58, c + 0.58, y - 0.14, y, 0.03); paint(null, 0.85); } } }
  k.resetState();
}
const farBox = (k: Kit, a: number, b: number, y0: number, y1: number, d: number, bays: number, rows: number, seed: number, c: V3) => { k.col = c; k.grime = 1; k.uvMap = (s, y) => [64 * seed + ((s - a) / (b - a)) * bays, 400 + ((y - y0) / (y1 - y0)) * rows]; k.wall('farwall', a, b, y0, y1, d); k.uvMap = null; k.col = null; };
const BRICK: V3 = [0.12, 0.06, 0.042];
function distant(k: Kit, oy: number, t: FacadeTools) {
  const flat = () => { k.uvMap = () => [0, -5]; }, dark: V3 = [0.045, 0.02, 0.017], slate: V3 = [0.075, 0.08, 0.085]; k.f = t.frameFor([X0, Z0], [X1, Z0], oy).fr;
  farBox(k, 0, LEN, 0, F2, 0, 10, 1, 3, [0.05, 0.045, 0.04]); [[0, PAV, 0, 3], [PAV, M0, D, 8], [M0, M1, 0, 3], [M1, W0, D, 8], [W0, LEN, 0, 3]].forEach(([a, b, d, n], i) => farBox(k, a, b, F2, i === 2 ? 41.95 : TOP, d, n, i === 2 ? 10 : 7, 5 + i, BRICK));
  flat(); k.col = [0.11, 0.034, 0.024]; for (const [q, e] of [[PAV, 1], [M0, -1], [M1, 1], [W0, -1]]) k.poly('farwall', e > 0 ? [[q, F2, 0], [q, F2, D], [q, TOP, D], [q, TOP, 0]] : [[q, F2, D], [q, F2, 0], [q, TOP, 0], [q, TOP, D]], [e, 0, 0]);
  k.col = dark; for (let n = 2; n <= 8; n++) k.wall('farwall', 0, LEN, F(n), F(n) + 0.95, 0.12); k.wall('farwall', 0, LEN, CORN, TOP, 0.3); k.uvMap = null;
  for (const a of [PAV, M1]) { farBox(k, a, a + REC, TOP, EAVE, D, 8, 2, 11, [0.1, 0.075, 0.07]); flat(); k.col = slate; k.poly('farwall', [[a, EAVE, D], [a + REC, EAVE, D], [a + REC, RIDGE, D - 3.3], [a, RIDGE, D - 3.3]], [0, 0.48, 0.88]); k.col = BRICK; k.box('farwall', a + REC / 2 - 0.5, a + REC / 2 + 0.5, EAVE, 45.6, -3.9, -1, ['bottom']); k.uvMap = null; }
  for (const a of [0, W0]) { const c = a + PAV / 2; farBox(k, c - 2.92, c + 2.92, TOP, 42.1, 0, 3, 3, 13, BRICK); flat(); k.col = BRICK; k.poly('farwall', [[c - 2.92, 42.1, 0], [c + 2.92, 42.1, 0], [c, 45.4, 0]], OUT); k.box('farwall', c - 2.92, c + 2.92, TOP, 42.1, -9, 0, ['front', 'top', 'bottom']); k.col = slate; for (const e of [-1, 1]) k.poly('farwall', e < 0 ? [[c - 3.2, 42, 0.3], [c, 45.6, 0.3], [c, 45.6, -9], [c - 3.2, 42, -9]] : [[c, 45.6, 0.3], [c + 3.2, 42, 0.3], [c + 3.2, 42, -9], [c, 45.6, -9]], [e * 0.75, 0.66, 0]); k.uvMap = null; }
  flat(); k.col = BRICK; k.box('farwall', M0, M1, TOP, 41.95, -8.4, 0, ['front', 'top', 'bottom']); k.box('farwall', M0, M0 + 1.5, F(8) + 2, 52, -4.6, 0.38, ['bottom']); k.box('farwall', M1 - 1.25, M1, 41.9, 48.3, -5.4, -2.6, ['bottom']); k.col = slate; const v: V3 = [MC, 50.6, -4.2], r: V3[] = [[M0, 41.95, 0], [M1, 41.95, 0], [M1, 41.95, -8.4], [M0, 41.95, -8.4]], ns: V3[] = [[0, 0.44, 0.9], [0.9, 0.44, 0], [0, 0.44, -0.9], [-0.9, 0.44, 0]]; for (let i = 0; i < 4; i++) k.poly('farwall', [r[i], r[(i + 1) % 4], v], ns[i]);
  k.col = [0.13, 0.1, 0.085]; k.box('farwall', 0.02, LEN - 0.02, -1, RIDGE - 0.4, -25.4, D - 3.3, ['front', 'top', 'bottom', 'right']); k.uvMap = null; farBox(k, 0, LEN, 0, 1, -30, 1, 1, 1, BRICK); k.col = null; k.uvMap = null;
}
const roof = (k: Kit, oy: number, far: boolean) => { const y = oy + RIDGE - 0.35, zf = Z0 + 4.1, zb = 9.6, tris: V3[][] = [[[X1, y, zf], [X1, y, zb], [X0, y, zb]], [[X1, y, zf], [X0, y, zb], [X0, y, zf]]]; for (const [x0, x1, z1] of [[-724.38, -707.63, 13.85], [-686.44, X0, 10.56], [-731.93, -724.39, 10.5]]) tris.push([[x0, y, zb], [x0, y, z1], [x1, y, z1]], [[x0, y, zb], [x1, y, z1], [x1, y, zb]]); for (const q of tris) if (far) k.farRoof(q, [0.06, 0.058, 0.055]); else k.worldPoly('roof', q, [0, 1, 0]); };

export const HOTEL_CHELSEA: BuildingSpec = {
  id: 'hotelchelsea', name: 'Hotel Chelsea', address: '222 West 23rd Street', gameId: 3752, bbox: [-732.05, -678.45, -15.85, 13.9], collapse: 'faces',
  floors: [{ kind: 'single', h: F2 }, ...Array.from({ length: 7 }, () => ({ kind: 'single' as const, h: FL }))], cornice: { h: 0, proj: 0 }, roofH: RIDGE, reveal: 0.26, tint: TINT, blades: [], ownSigns: true, ownFar: true,
  faces: [{ a: [X0, Z0], b: [X1, Z0], kind: 'street', bay: 2.1, margin: 0.4 }], cut: { ring: RING.flat(), h: 52.5 },
  build: (k, oy, lod, t, part) => {
    begin(k, part === 'distant' ? 2 : lod, t, 222); if (part === 'distant') { distant(k, oy, t); roof(k, oy, true); return; }
    k.tint = TINT ?? null; k.f = t.frameFor([X0, Z0], [X1, Z0], oy).fr; const f = k.f;
    street(k, lod, t); endPavilion(k, lod, 0, 1); run(k, lod, PAV); middle(k, lod); run(k, lod, M1); endPavilion(k, lod, W0, -1); canopy(k, lod); sign(k, lod); rest(k, lod, t, oy); k.f = f; roof(k, oy, false); k.resetState();
  },
  proxy: (k, oy, t) => { k.f = t.frameFor([X0, Z0], [X1, Z0], oy).fr; const S = 'shadow' as const;
    for (const [a, b, d, y] of [[0, PAV, -0.5, TOP], [PAV, M0, D - 0.5, TOP], [M0, M1, -0.5, 41.9], [M1, W0, D - 0.5, TOP], [W0, LEN, -0.5, TOP]]) k.wall(S, a, b, -0.6, y, d); for (const q of [PAV, M0, M1, W0]) k.poly(S, [[q, -0.6, -0.5], [q, -0.6, D - 0.5], [q, TOP, D - 0.5], [q, TOP, -0.5]], [1, 0, 0]); for (const n of [2, 3, 4, 5, 6, 7, 8]) k.wall(S, 0, LEN, F(n) - 0.13, F(n), 0.02);
    for (const a of [PAV, M1]) { k.poly(S, [[a, TOP, D - 0.5], [a + REC, TOP, D - 0.5], [a + REC, EAVE, D - 0.5], [a, EAVE, D - 0.5]], OUT); k.poly(S, [[a, EAVE, D - 0.5], [a + REC, EAVE, D - 0.5], [a + REC, RIDGE, D - 3.6], [a, RIDGE, D - 3.6]], [0, 0.48, 0.88]); k.box(S, a + REC / 2 - 0.45, a + REC / 2 + 0.45, EAVE, 45.5, -3.8, -1.2, ['bottom']); }
    for (const a of [0, W0]) { const c = a + PAV / 2; k.box(S, c - 2.7, c + 2.7, TOP, 42, -9, -0.5, ['bottom']); k.poly(S, [[c - 2.7, 42, -0.5], [c + 2.7, 42, -0.5], [c, 45.2, -0.5]], OUT); for (const e of [-1, 1]) k.poly(S, [[c + e * 3.1, 42, 0.2], [c, 45.4, 0.2], [c, 45.4, -9], [c + e * 3.1, 42, -9]], [e, 0.6, 0]); }
    k.box(S, M0 + 0.1, M0 + 1.4, 30, 51.8, -4.4, 0.2, ['bottom']); k.box(S, M1 - 1.2, M1 - 0.1, 41.9, 48.2, -5.3, -2.7, ['bottom']); const v: V3 = [MC, 50.4, -4.2], r: V3[] = [[M0, 41.9, -0.4], [M1, 41.9, -0.4], [M1, 41.9, -8], [M0, 41.9, -8]]; for (let i = 0; i < 4; i++) k.poly(S, [r[i], r[(i + 1) % 4], v], OUT);
    k.box(S, 0, LEN, -0.6, RIDGE - 0.6, -25.2, D - 3.6, ['front', 'bottom']); k.box(S, MC + 1.75, MC + 2.15, 12, 25.2, 1.55, 2.85, []); k.box(S, MC - 0.7, MC + 1.7, 3, 3.5, PORCH, 4.3, []); },
};
export const HOTEL_GROUPS: Record<string, string[]> = { hotelchelsea: ['hotelchelsea'] };
