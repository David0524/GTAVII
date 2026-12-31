/**
 * The Graybar Building, 420 Lexington Avenue between the lines of E 43rd and E 44th Streets (1925-27, Sloan & Robertson; landmark report LP-2554): thirty
 * stories of buff brick with black brick between the windows of the middle rows, a deep court over the avenue, a gray limestone foot with three portals.
 * Outline and heights: the map's survey pieces. The front's measures: the report's photographs (2016, studied, not copied), scaled on the lot's width.
 * South of it the covered line of E 43rd Street, which the map has as a loft of nine stories: the report calls it a low structure. Guessed: that
 * structure's front in 1974, the shops' trades, the courts' and rear walls' window spacing, which lamps burned.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { awning, face, joints, paint, pane, pool } from '../fifth/fifth277';
import { noRelief } from '../fifth/windows';
import { BRONZE, FAR, K, L, M, doors, facet, flat, shopWindow, start, terraces, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2; type Box = [number, number, number, number, number];
const F = 431.85, S1 = -1641.5, S0 = -1661, N1 = -1690.6, N0 = -1710.1, NN = -1717, W = 349.6, MID = (S0 + N1) / 2, G = 3.62, SILL = 12.4, LOW = 12.6;
const BRICK: V3 = [0.34, 0.245, 0.175], BLACK: V3 = [0.035, 0.035, 0.04], LIME: V3 = [0.4, 0.375, 0.34], DIRTY: V3 = [0.31, 0.29, 0.26], GOLD: V3 = [0.6, 0.42, 0.13], GREEN: V3 = [0.2, 0.22, 0.14], IRON: V3 = [0.05, 0.055, 0.055];
/* (`joints` darkens its color for a textured stone) */ const JOINT: V3 = [LIME[0] / 0.541, LIME[1] / 0.503, LIME[2] / 0.422];
const wing = (o: 1 | -1): Box[] => { /* o = 1: the south one; heights and lines as surveyed */ const z = (a: number, b: number): P2 => (o === 1 ? [a, b] : [2 * MID - b, 2 * MID - a]); return ([[385, F, S0, S1, 55], [385, F, -1657.4, -1645.3, 63], [385, 425.6, S0, S1, 84], [385, 420.7, S0, S1, 106], [385, 412.3, -1659, S1, 109], [385, 420.7, -1657.3, -1645.3, 109], [385, 420.7, -1655, -1647.7, 112], [385, 406.8, -1666.4, -1644.6, 112], [391, 416.3, -1655, -1647.7, 117.5]] as Box[]).map(([a, b, c, d, h]) => [a, b, ...z(c, d), h] as Box); };
const MASS: Box[] = [[W, F, NN, N0, LOW], [368, F, N0, S1, LOW], [W, 368.4, N0, S1, 106], ...wing(1), ...wing(-1), [368.4, 389.8, -1685.5, -1666.3, 106], [381.3, 389.8, -1685.5, -1666.3, 120], [385, 401.3, -1691.8, -1660.1, 121], [398, 406.8, -1685.3, -1666.4, 119], [398, 412.2, N1, S0, 69], [398, 412.2, -1682.5, -1670.1, 74]];
const lime = (a: number, b: number, y0: number, y1: number, d = 0, g = 1, c = LIME) => { flat(c, a, b, y0, y1, d, g); };
const block = (a: number, b: number, y0: number, y1: number, d0: number, d1: number, c: V3 = LIME, g = 1) => { paint(c, g); K.box(M(), a, b, y0, y1, d0, d1, ['back'], 1.1, 0.6); };

function mass() {
  terraces(MASS, -1.5, (l, lo, hi, side, at) => {
    const front = side === 1 && at === F; if (front && hi <= LOW + 0.01) return; if (front) lo = SILL + 3 * G - 0.75; if (l < 0.3) return;
    const court = side === 1 && at === 412.2, rear = side === 3 && at === W, low = lo < 0; flat(BRICK, 0, l, lo, hi, 0, 0.93 + ((at * 7) % 1) * 0.05);
    const first = Math.max(0, Math.ceil((lo + 0.7 - SILL) / G)), last = Math.floor((hi - 3 - SILL) / G), rows = last - first + 1, n = Math.round(l / (court ? 2.95 : 3.25));
    if (low && hi <= LOW + 0.01) { lime(0, l, lo, hi, 0.01, 0.8, DIRTY); if (n > 0) windows(0.4, l - 0.4, 4.6, 11.8, 2, n, 0.42, 0.55, 0.03, DIRTY); return; }
    if (low) { lime(0, l, lo, rear ? 5.2 : 11.8, 0.012, 0.75, DIRTY); if (n > 0) windows(0.4, l - 0.4, SILL - 2 * G - 1, SILL - 1, 2, n, 0.42, 0.56, 0.03, DIRTY); }
    if (rows > 0 && l > 1.7) { const m = Math.max(1, n), w = l / m, y0 = SILL - 0.28 * G + first * G; if (!FAR) { const dark = court ? Array.from({ length: m }, (_, i) => i) : m >= 4 && m % 2 === 0 ? [m / 2 - 1, m / 2] : m >= 5 ? [(m - 1) / 2] : []; if (rows > 3) for (const i of dark) flat(BLACK, (i + 0.5) * w - w * 0.24, (i + 0.5) * w + w * 0.24, y0 + 0.4, y0 + rows * G - 1.4, 0.01); }
      windows(0, l, y0, y0 + rows * G, rows, m, court ? 0.48 : 0.45, 0.58, 0.02, court ? [BRICK[0] * 0.55, BRICK[1] * 0.55, BRICK[2] * 0.56] : BRICK); }
    if (hi > 50) { lime(0, l, hi - 0.75, hi + 0.9, FAR ? 0.03 : 0.05, 0.97); if (L < 2) { block(0, l, hi + 0.75, hi + 0.95, 0, 0.14, LIME, 1.05); lime(0, l, hi - 2.1, hi - 1.85, 0.04, 0.9); } } });
  // four water spouts high over the middle of the court
  if (!FAR && L < 2) { face([406.8, -1666.4], [406.8, -1685.3]); for (const i of [0, 1, 2, 3]) { const s = 9.45 + (i - 1.5) * 2.95; block(s - 0.35, s + 0.35, 113.6, 116.4, 0, 0.5, LIME, 0.95); block(s - 0.22, s + 0.22, 114.4, 115, 0.5, 1.7, LIME, 0.9); } }
}
/** the carved man in profile beside a portal: a sunk panel with rays, a gown ending in long points; drawn as flat relief */
function relief(c: number, y0: number, y1: number, look: 1 | -1) {
  const h = y1 - y0; lime(c - 1.15, c + 1.15, y0, y1, 0.076, 0.7); if (L === 2) return; const q = (a: P2[], d: number, g: number) => { paint(LIME, g); facet(M(), a.map(([s, y]): V3 => [c + look * s, y1 - y * h, d + 0.045])); };
  noRelief(K, () => { for (let i = 0; i < 9; i++) { const t = Math.PI * (i / 8), ex = Math.cos(t) * 0.95, ey = 0.15 - Math.sin(t) * 0.13; q([[0.1 + Math.cos(t) * 0.36, 0.15 - Math.sin(t) * 0.05], [ex - 0.04, ey], [ex + 0.04, ey]], 0.034, i % 2 ? 1.05 : 0.68); }
    q([[-0.14, 0.17], [0.2, 0.17], [0.36, 0.115], [0.27, 0.06], [0.0, 0.045], [-0.2, 0.08]] as P2[], 0.085, 1.02); q([[-0.2, 0.08], [0.0, 0.045], [0.27, 0.06], [0.2, 0.075], [-0.1, 0.1], [-0.22, 0.15]] as P2[], 0.092, 0.7);
    q([[-0.85, 0.38], [-0.3, 0.5], [0.45, 0.42], [0.6, 0.24], [0.2, 0.17], [-0.45, 0.18], [-0.8, 0.24]] as P2[], 0.07, 1); q([[0.0, 0.36], [0.95, 0.32], [0.98, 0.27], [0.0, 0.28]] as P2[], 0.1, 1.06); q([[0.68, 0.3], [0.98, 0.3], [0.95, 0.2], [0.72, 0.2]] as P2[], 0.11, 0.92);
    for (const [a, b, e] of [[-0.85, -0.55, 0.97], [-0.5, -0.22, 0.8], [-0.18, 0.12, 0.66], [0.16, 0.42, 0.56]]) q([[a, 0.36], [a + 0.05, e - 0.06], [(a + b) / 2, e], [b, e - 0.08], [b, 0.36]] as P2[], 0.075, 0.96); for (const s of [-0.53, -0.2, 0.14]) q([[s - 0.03, 0.4], [s - 0.03, 0.62], [s + 0.03, 0.62], [s + 0.03, 0.4]] as P2[], 0.079, 0.55); });
}
/** a flat canopy: green-gold edge with dark panels, lamps under it */
function canopy(a: number, b: number, y0: number, y1: number, out: number) {
  paint(GREEN, 1); K.box(M(), a, b, y0, y1, 0, out, ['back'], 1.1, 0.5); if (L === 2) return; noRelief(K, () => { const n = Math.round((b - a) / 0.8); for (let i = 0; i < n; i++) { const s = a + ((i + 0.5) * (b - a)) / n; paint([0.07, 0.075, 0.07], 1); K.wall(M(), s - 0.27, s + 0.27, y0 + 0.2, y1 - 0.12, out + 0.012); } paint(GOLD, 0.6); K.wall(M(), a, b, y0, y0 + 0.1, out + 0.014); });
  paint([1, 0.75, 0.42], 1); for (let i = 0; i < Math.round((b - a) / 1.3); i++) { const s = a + 0.65 + i * 1.3; if (s < b - 0.2) K.box('globe', s - 0.13, s + 0.13, y0 - 0.03, y0, out * 0.5 - 0.13, out * 0.5 + 0.13, ['back', 'top']); }
}
/** one wing's front to 23 m: everything measured from its middle `c`. `rats`: the south portal with the three ship's ropes */
function portal(c: number, rats: boolean) {
  const x = (s: number) => c + s, Y = SILL + 3 * G - 0.75, E = 9.75; flat(BRICK, x(-E), x(-2.95), SILL - 0.2, Y); flat(BRICK, x(2.95), x(E), SILL - 0.2, Y); flat(BRICK, x(-3), x(3), 19, Y);
  if (L < 2) { for (const e of [-1, 1]) { const a = e < 0 ? x(-E) : x(6.1), b = e < 0 ? x(-6.1) : x(E); lime(a, b, SILL - 0.2, SILL + 0.45, 0.004); lime(a, b, 14.2, 15.2, 0.004, 0.96); /* patches of brick left among the blocks */ paint(BRICK, 1.02); for (const [s0, s1, y0, y1] of [[7.1, 9.75, 9.2, 11.1], [7.3, 9.3, 8.3, 9.2]]) K.wall(M(), Math.min(x(e * s0), x(e * s1)), Math.max(x(e * s0), x(e * s1)), y0, y1, 0.006); } }
  const R = 2.95, D = 2.1; for (const e of [-1, 1]) lime(e < 0 ? x(-E) : x(R), e < 0 ? x(-R) : x(E), -1.5, SILL - 0.2); lime(x(-R), x(R), 10.25, 19.1); for (const e of [-1, 1]) { const a = e < 0 ? x(-6.1) : x(3.1), b = e < 0 ? x(-3.1) : x(6.1); lime(a, b, SILL - 0.2, 19.7, 0.07); if (L < 2) block(a, b, 19.45, 19.75, 0, 0.13); relief(x(e * 4.6), 12.7, 19.2, -e as 1 | -1); }
  // the tall opening: splayed cheeks, a carved ceiling sloping in, a grid of dark windows
  const c4 = (P4: V3[], g: number, k: V3 = LIME) => { paint(k, g); facet(M(), P4); }, r = 2.25; c4([[x(-R), -1.5, 0], [x(-r), -1.5, -D], [x(-r), 8.5, -D], [x(-R), 10.25, 0]], 0.72); c4([[x(r), -1.5, -D], [x(R), -1.5, 0], [x(R), 10.25, 0], [x(r), 8.5, -D]], 0.8); c4([[x(-r), 8.5, -D], [x(r), 8.5, -D], [x(R), 10.25, 0], [x(-R), 10.25, 0]], 0.62);
  paint([0.045, 0.045, 0.05], 1); K.wall(M(), x(-r), x(r), -1.5, 8.5, -D); if (L < 2) { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) pane(x(-2.1 + i * 0.7 + 0.03), x(-2.1 + (i + 1) * 0.7 - 0.03), 4.9 + j * 0.7 + 0.03, 4.9 + (j + 1) * 0.7 - 0.03, -D + 0.015, 0.55); noRelief(K, () => { for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const t = (j + 0.5) / 3, half = r + (R - r) * t - 0.2, s = x(-half + ((i + 0.5) * 2 * half) / 14), y = 8.5 + 1.75 * t, d = -D + D * t; paint(LIME, (i + j) % 2 ? 0.78 : 0.45); facet(M(), [[s - 0.13, y - 0.17, d - 0.19 + 0.02], [s + 0.13, y - 0.17, d - 0.19 + 0.02], [s + 0.13, y + 0.13, d + 0.15 + 0.02], [s - 0.13, y + 0.13, d + 0.15 + 0.02]]); } }); } else pane(x(-2.1), x(2.1), 4.9, 8.4, -D + 0.02, 0.5);
  doors(x(-2.15), x(2.15), 4, 3.3, -D + 0.05); canopy(x(-3.7), x(3.7), 3.95, 4.75, 2.6);
  for (const s of rats ? [-1.75, 0, 1.75] : [-1.75, 1.75]) { if (L === 2) break; const p = (t: number): V3 => [x(s * (1 + 0.16 * t)), 9.4 - 4.65 * t, -0.95 + 3.0 * t]; paint([0.62, 0.58, 0.5], 1); K.bar(M(), p(0), p(1), 0.11); if (!rats) continue; /* the cone that keeps rats off a ship's rope, and the rats */ const q = p(0.4); paint([0.25, 0.23, 0.2], 1); K.cyl(M(), q[0], q[2], q[1] - 0.22, q[1] + 0.3, 0.27, 0.09, 8, [true, true]); paint([0.55, 0.53, 0.48], 1); for (let i = 0; i < 4; i++) { const o = p(0.47 + i * 0.03), e = i % 2 ? 0.1 : -0.1; K.box(M(), o[0] + e - 0.05, o[0] + e + 0.05, o[1] - 0.12, o[1] + 0.12, o[2] + 0.02, o[2] + 0.16, ['back']); } }
  // three slots, and over them the row of gilded tile between three windows
  for (const s of [-1.45, 0, 1.45]) { if (L < 2) lime(x(s - 0.4), x(s + 0.4), 12.1, 14.55, 0.004, 0.5); pane(x(s - 0.33), x(s + 0.33), 12.35, 14.3, 0.01, 0.25, true); } paint([0.045, 0.05, 0.07], 1); K.wall(M(), x(-3.05), x(3.05), 15.95, 18.15, 0.012);
  for (const s of [-1.8, 0, 1.8]) pane(x(s - 0.44), x(s + 0.44), 16.05, 18.05, 0.03, 0.25, true); for (const s of [-2.7, -0.9, 0.9, 2.7]) { paint(GOLD, 1); K.wall(M(), x(s - 0.31), x(s + 0.31), 16.08, 18.02, 0.03); if (L < 2) noRelief(K, () => { paint([0.12, 0.08, 0.03], 1); for (let i = 0; i < 4; i++) for (const j of [0, 1, 2, 6, 7, 8]) { const u = x(s - 0.225 + i * 0.15), y = 16.2 + j * 0.2; K.wall(M(), u - 0.04, u + 0.04, y - 0.055, y + 0.055, 0.034); } paint([0.3, 0.29, 0.27], 1); K.cyl(M(), x(s), 0.03, 17.05, 17.051, 0.2, 0.2, 8); }); }
  // brick windows at the sides, three floors
  for (let j = 0; j < 3; j++) for (const s of [-8.12, 8.12]) pane(x(s - 0.75), x(s + 0.75), SILL + j * G, SILL + j * G + 2.1, 0.02, 0.2, true);
  if (rats) for (const e of [-1, 1]) { // side ways into the passage: canopies hung from beasts' heads
    const m = x(e * 7), a = m - 2.2, b = m + 2.2; paint([0.03, 0.028, 0.025], 1); K.wall(M(), a, b, -0.6, 3.4, 0.01); doors(a + 0.05, b - 0.05, 4, 3.2, 0.015); canopy(m - 2.6, m + 2.6, 3.6, 4.35, 2); if (L < 2) { for (const s of [-1.9, 0, 1.9]) { block(m + s - 0.33, m + s + 0.33, 6.2, 6.7, 0, 0.5, LIME, 0.95); block(m + s - 0.26, m + s + 0.26, 5.6, 6.2, 0, 0.42, LIME, 0.8); paint(LIME, 0.4); for (const u of [-0.12, 0.12]) K.wall(M(), m + s + u - 0.05, m + s + u + 0.05, 5.98, 6.08, 0.43); K.wall(M(), m + s - 0.13, m + s + 0.13, 5.7, 5.78, 0.43); paint([0.6, 0.4, 0.28], 1); K.bar(M(), [m + s, 5.6, 0.35], [m + s + e * 0.25, 4.35, 1.7], 0.09); } } }
  else for (const e of [-1, 1]) { const m = x(e * 6.6); shopWindow(m - 1.9, m + 1.9, 4.6, e < 0 ? 3 : 5); for (const s of [-1.1, 0, 1.1]) pane(m + s - 0.3, m + s + 0.3, 5.6, 7.7, 0.012, 0.3, true); if (e > 0) awning(m - 1.95, m + 1.95, 3.5, 1.4, [0.16, 0.05, 0.05], [0.5, 0.47, 0.4]); }
  joints(x(3), x(E), 0, SILL - 0.3, JOINT, 0.0, rats ? (s, y) => !(Math.abs(s - x(7)) < 2.65 && y < 4.5) && !(y > 8.2 && y < 11.2) : (s, y) => !(Math.abs(s - x(6.6)) < 2 && y < 7.9) && !(y > 8.2 && y < 11.2)); joints(x(-E), x(-3), 0, SILL - 0.3, JOINT, 0.0, rats ? (s, y) => !(Math.abs(s - x(-7)) < 2.65 && y < 4.5) && !(y > 8.2 && y < 11.2) : (s, y) => !(Math.abs(s - x(-6.6)) < 2 && y < 7.9) && !(y > 8.2 && y < 11.2));
  if (L < 2) { paint(BRONZE, 1.3); block(x(-E), x(-R), -1.2, 0.35, 0, 0.05, [0.12, 0.11, 0.105]); block(x(R), x(E), -1.2, 0.35, 0, 0.05, [0.12, 0.11, 0.105]); } pool(x(-3), x(3));
}
/** the middle, 12.6 m high under the court: four shops, the office door, slots in brick, and a flagpole as tall as a house on its own block */
function middle(c: number) {
  const x = (s: number) => c + s, E = 14.8; lime(x(-E), x(-2.35), -1.5, LOW); lime(x(2.35), x(E), -1.5, LOW); lime(x(-2.35), x(2.35), 6.9, 13.6); if (L < 2) { block(x(-E), x(E), -1.2, 0.35, 0, 0.05, [0.12, 0.11, 0.105]); block(x(-E), x(-4.7), LOW - 0.35, LOW + 0.05, 0, 0.16); block(x(4.7), x(E), LOW - 0.35, LOW + 0.05, 0, 0.16); noRelief(K, () => { for (let s = 4.9; s < E; s += 0.32) for (const e of [-1, 1]) { paint(LIME, 0.62); K.wall(M(), x(e * s) - 0.08, x(e * s) + 0.08, LOW - 0.27, LOW - 0.05, 0.163); } }); block(x(-E), x(-4.7), 8.0, 8.2, 0, 0.08); block(x(4.7), x(E), 8.0, 8.2, 0, 0.08); }
  const T: [number, number, string, string][] = [[-12, 3, 'LUGGAGE', 'IT FOLLOWED YOU'], [-6.07, 5, 'CIGARS', 'NO MATCHES'], [6.07, 1, 'SHIRTS', 'ONE COLLAR EACH'], [12.05, 7, 'DRUGS', 'ASK FOR WATER']]; for (const [s, k, name, line] of T) shopWindow(x(s - 2.5), x(s + 2.5), 6.6, k, name, line, 6.6);
  for (const e of [-1, 1]) { flat(BRICK, x(e < 0 ? -14.3 : 4.95), x(e < 0 ? -4.95 : 14.3), 8.4, 10.9, 0.012, 0.98); for (let i = 0; i < 6; i++) { const s = x(e * (5.95 + i * 1.48)); if (L < 2) lime(s - 0.27, s + 0.27, 8.75, 10.25, 0.014, 0.55); pane(s - 0.2, s + 0.2, 8.82, 10.18, 0.02, 0.3); } }
  for (const e of [-1, 1]) { lime(e < 0 ? x(-4.75) : x(2.6), e < 0 ? x(-2.6) : x(4.75), 8, 13.3, 0.07); if (L < 2) block(e < 0 ? x(-4.75) : x(2.6), e < 0 ? x(-2.6) : x(4.75), 13.05, 13.3, -1, 0.14); relief(x(e * 3.65), 8.15, 13.0, -e as 1 | -1); }
  // the block's back and top, seen from the court's windows
  const bx = F - 1.2; face([bx, c1 - 4.75], [bx, c1 + 4.75]); lime(0, 9.5, LOW - 0.2, 13.6, 0, 0.8); face([F, S1], [F, N0]); if (L < 2) block(x(-2.7), x(2.7), 13.4, 13.7, -1.2, 0.1);
  // the door: three deep slots with bronze lattice over a bronze lintel
  paint([0.03, 0.028, 0.026], 1); K.wall(M(), x(-2.45), x(2.45), -1, 9, -0.66); K.box(M(), x(-2.45), x(2.45), 6.88, 7.0, -0.68, -0.002, ['front', 'back', 'top']);
  for (const s of [-1.55, 0, 1.55]) { pane(x(s - 0.55), x(s + 0.55), 4.5, 6.9, -0.6, 0.8, false, 0); paint(BRONZE, 0.9); if (L < 2) noRelief(K, () => { for (let i = 0; i < 6; i++) { const y = 4.6 + i * 0.4; K.bar(M(), [x(s - 0.52), y, -0.56], [x(s + 0.52), y + 0.4, -0.56], 0.03); K.bar(M(), [x(s + 0.52), y, -0.56], [x(s - 0.52), y + 0.4, -0.56], 0.03); } }); } for (const s of [-2.23, -0.775, 0.775, 2.23]) block(x(s) - 0.2, x(s) + 0.2, 4.2, 6.9, -0.7, 0.0, LIME, 0.95); doors(x(-2.35), x(2.35), 4, 3.7, -0.6); for (const e of [-1, 1]) block(e < 0 ? x(-2.45) : x(2.3), e < 0 ? x(-2.3) : x(2.45), -1, 4.2, -0.65, 0, LIME, 0.8);
  paint(BRONZE, 1.2); K.box(M(), x(-2.45), x(2.45), 3.75, 4.3, -0.65, 1.2, ['back'], 1.15, 0.5); if (L < 2) { paint(GOLD, 0.8); K.wall(M(), x(-2.45), x(2.45), 4.15, 4.27, 1.21); }
  for (const e of [-1, 1]) { if (L < 2) { paint(IRON, 1); K.bar(M(), [x(e * 2.95), 4.4, 0.3], [x(e * 2.95), 8.1, 0.2], 0.03); K.cyl(M(), x(e * 2.95), 0.3, 4.2, 4.45, 0.2, 0.06, 6, [true, true]); } paint([1, 0.86, 0.6], 1); K.cyl('globe', x(e * 2.95), 0.3, 3.05, 4.2, 0.15, 0.17, 6, [true, true]); }
  // flagpole: stone bracket, black fluted foot, the colored lantern, the white pole
  block(x(-0.45), x(0.45), 7.6, 8.0, 0, 0.75); const seg = L === 2 ? 5 : 8, cy = (y0: number, y1: number, r0: number, r1: number, k: V3) => { paint(k, 1); K.cyl(M(), c, 0.42, y0, y1, r0, r1, seg, [true, true]); }; cy(8, 8.5, 0.34, 0.3, IRON); cy(8.5, 11.5, 0.22, 0.4, IRON); cy(11.5, 13.3, 0.52, 0.52, [0.42, 0.36, 0.22]); cy(13.3, 14.9, 0.3, 0.16, IRON); cy(14.9, 32, 0.13, 0.07, [0.62, 0.62, 0.6]); cy(32, 32.4, 0.2, 0.2, GOLD);
  if (L < 2) noRelief(K, () => { for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + Math.PI / 8, s = c + Math.sin(t) * 0.5, d = 0.42 + Math.cos(t) * 0.5; if (d < 0.1) continue; const col: V3[] = [[0.35, 0.05, 0.04], [0.05, 0.16, 0.13], [0.6, 0.55, 0.42]]; for (let j = 0; j < 4; j++) { paint(col[(i + j) % 3], 1); K.box(M(), s - 0.1, s + 0.1, 11.7 + j * 0.4, 11.95 + j * 0.4, d - 0.05, d + 0.05, ['back']); } } });
  joints(x(-E), x(-4.8), 0, 8, JOINT, 0, (s, y) => y > 6.7 || (Math.abs(s - x(-12)) > 2.52 && Math.abs(s - x(-6.07)) > 2.52)); joints(x(4.8), x(E), 0, 8, JOINT, 0, (s, y) => y > 6.7 || (Math.abs(s - x(12.05)) > 2.52 && Math.abs(s - x(6.07)) > 2.52)); joints(x(-2.3), x(2.3), 7, 13.4, JOINT);
}
const c1 = MID;
function street() {
  const l = face([F, S1], [F, N0]); void l; if (FAR) { for (const m of [9.75, l - 9.75]) { lime(m - 9.75, m + 9.75, -1.5, SILL, 0); flat(BRICK, m - 9.75, m + 9.75, SILL, SILL + 3 * G - 0.75); lime(m - 6.1, m + 6.1, SILL, 19.4, 0.04); flat(BLACK, m - 2.6, m + 2.6, 0, 9.4, 0.05); windows(m - 9.75, m + 9.75, SILL - 0.28 * G, SILL + 2 * G - 0.28 * G, 2, 6, 0.45, 0.58, 0.06, BRICK); lime(m - 6.1, m + 6.1, SILL - 1, 19.4, 0.08); } lime(19.4, l - 19.4, -1.5, LOW); windows(20, l - 20, 0.4, 6.8, 2, 8, 0.6, 0.6, 0.03, LIME); lime(l / 2 - 4.7, l / 2 + 4.7, 7, 13.5, 0.06); paint([0.6, 0.6, 0.58], 1); K.box(M(), l / 2 - 0.15, l / 2 + 0.15, 13, 32, 0.2, 0.5, ['bottom']); }
  else { portal(9.75, true); middle(l / 2); face([F, S1], [F, N0]); portal(l - 9.75, false); }
  // the low piece at the north end
  const n = face([F, N0], [F, NN]); lime(0, n, -1.5, LOW); if (FAR) windows(0.8, n - 0.8, 0.4, 6.8, 2, 2, 0.6, 0.6, 0.02, LIME); else { shopWindow(1, n - 1, 6.6, 2, 'HATS', undefined, 6.6); for (const s of [-1.6, 0, 1.6]) pane(n / 2 + s - 0.25, n / 2 + s + 0.25, 8.9, 10.3, 0.012, 0.3); if (L < 2) block(0, n, LOW - 0.35, LOW + 0.05, 0, 0.16); }
  // the covered line of E 43rd St: a stone frame round a tall dark window, doors under it
  const X0 = 371.7, Z = -1628; terraces([[X0, F - 0.15, S1 - 0.02, Z, 10.8]], -1.5, (w, lo, hi, side) => { if (side === 0) return; lime(0, w, lo, hi, 0, side === 1 ? 0.95 : 0.7, DIRTY); if (side !== 1) { windows(1, w - 1, 4, 10, 2, Math.max(1, Math.round(w / 4)), 0.5, 0.5, 0.02, DIRTY); return; } if (FAR) { windows(1.2, w - 1.2, 0.2, 9.2, 3, 5, 0.8, 0.8, 0.02, BLACK); return; }
    paint([0.05, 0.045, 0.04], 1); K.wall(M(), 1.2, w - 1.2, -0.6, 9.2, 0.01); const m = 8, q = (w - 2.6) / m; for (let i = 0; i < m; i++) for (let j = 0; j < (L === 2 ? 2 : 4); j++) { const h = L === 2 ? 2.4 : 1.2; pane(1.3 + i * q + 0.05, 1.3 + (i + 1) * q - 0.05, 4.2 + j * h + 0.05, 4.2 + (j + 1) * h - 0.05, 0.02, 0.6, false, 0); } doors(1.3, w - 1.3, 8, 3.2, 0.015); paint([0.05, 0.05, 0.05], 1); K.box(M(), 1.2, w - 1.2, 3.3, 4.1, 0.01, 0.3, ['back']); if (L < 2) block(0, w, 10.4, 10.85, 0, 0.2, DIRTY); pool(1.5, w - 1.5); });
}
const ids = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i), seat: P2[] = [[F, S1], [F, NN], [W, NN], [W, S1]];
export const GRAYBAR: BuildingSpec = {
  id: 'graybar', name: 'Graybar Building', address: '420 Lexington Avenue', gameId: 5575, covers: [...ids(5549, 5585).filter((i) => i !== 5575 && i !== 5574), 5574, 396], bbox: [349.3, 432.2, -1717.2, -1627.8], floors: [{ kind: 'single', h: LOW }], cornice: { h: 0, proj: 0 }, roofH: LOW, reveal: 0.1, ownSigns: true, seat, roof: seat,
  cut: { ring: [349.3, -1717.2, 432.15, -1717.2, 432.2, -1627.85, 371.55, -1627.85, 371.5, -1640.7, 349.3, -1640.7], h: 130 }, faces: [{ a: seat[0], b: seat[1], kind: 'street' }], distant: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, 420, BRICK); mass(); street(); k.resetState(); },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [x0, x1, z0, z1, h] of [...MASS, [371.8, F - 0.4, S1, -1628.2, 10.7] as Box]) { const { fr, L: l } = t.frameFor([x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], oy); k.f = fr; k.box('shadow', 0, l, -1, h - 0.3, z0 - z1 + 0.4, 0, ['bottom']); } },
};
