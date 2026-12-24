/**
 * The two giant signs on roofs beside the square (narrative's content/times_square.json, giantSigns): Chock Full o' Nerves on the low roof west of
 * Seventh Avenue, Zephyrtone Color TV on the wedge east of Broadway. Painted sheet metal on iron frames, with neon and bulbs in the kit's 'globe'
 * material; what moves is lit by turns in nodes.ts (marks 4000 and 5000), no lights and no extra draws. Each belongs to a neighbor's group.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { strokeWidth } from '../herald/strokes';
import { begin, paint } from '../herald/mercys';
import { board } from './shadows';
import { bulbs, glow, say, TUBE, type Lod, type P2, type V3 } from './theater';

const NERVES: [P2, P2] = [[-627.6, -1603.2], [-627.6, -1624.8]], ZEPHYR: [P2, P2] = [[-556.4, -1613.4], [-550, -1590.4]];
const R: MatKey = 'roofkit', IRON: V3 = [0.075, 0.07, 0.065];
/** a neon tube through points, `w` thick; `mark` is its switch */
function line(k: Kit, p: P2[], d: number, w: number, mark: P2) {
  k.uvMap = () => mark; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / l) * w * 0.5, y = ((b[0] - a[0]) / l) * w * 0.5; k.poly('globe', [[a[0] - x, a[1] - y, d], [b[0] - x, b[1] - y, d], [b[0] + x, b[1] + y, d], [a[0] + x, a[1] + y, d]], [0, 0, 1]); } k.uvMap = null;
}
/** the iron frame: legs from the roof, rails, braces behind, and the painted board */
export function frame(k: Kit, L: number, roof: number, y0: number, y1: number, field: V3, lod: Lod) {
  paint(field, 1); k.box(R, 0, L, y0, y1, -0.3, 0, [], 1, 0.75); paint(IRON, 1); const n = Math.round(L / 4); for (let i = 0; i <= n; i++) { const s = 0.2 + (i * (L - 0.4)) / n; k.box(R, s - 0.13, s + 0.13, roof - 0.3, y0, -0.28, -0.02, ['top', 'bottom']); if (lod < 2) { k.bar(R, [s, y1 - 1, -0.35], [s, roof, -5.5], 0.2); k.bar(R, [s, (y0 + y1) / 2, -0.35], [s, roof, -2.8], 0.14); if (i) { const p = 0.2 + ((i - 1) * (L - 0.4)) / n; k.bar(R, [p, roof, -0.15], [s, y0, -0.15], 0.1); } } }
  for (const y of [y0, y1 - 0.25]) k.box(R, -0.1, L + 0.1, y, y + 0.25, -0.35, 0.14, ['back']); for (const s of [-0.1, L - 0.15]) k.box(R, s, s + 0.25, y0, y1, -0.35, 0.14, ['back']);
  if (lod < 2) { k.box(R, 0, L, y0 - 0.95, y0 - 0.85, 0, 1, []); k.box(R, 0, L, y0 - 0.02, y0 + 0.04, 0.95, 1, []); for (let i = 0; i <= n; i++) k.bar(R, [(i * L) / n, y0 - 0.9, 0.97], [(i * L) / n, y0 + 0.02, 0.97], 0.05); } // the bulb changer's catwalk
}
const fit = (t: string, h: number, room: number) => Math.min(1, room / strokeWidth(t, h));
/** a word: painted metal letters with the tube along their middle */
export function word(k: Kit, t: string, s: number, y: number, h: number, room: number, body: V3, tube: V3, pen: number, lod: Lod, mark?: P2) { const z = fit(t, h, room); paint(body, 1); say(k, R, t, s, y, 0.03, h, h * pen, z); paint(tube, 1); say(k, 'globe', t, s, y, 0.09, h, h * pen * (lod === 2 ? 0.75 : 0.42), z, mark); }

function nerves(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 1932); const { fr, L } = t.frameFor(...NERVES, oy); k.f = fr; const y0 = 11.2, y1 = 25.5, c = 5.1; frame(k, L, 8.2, y0, y1, [0.055, 0.03, 0.022], lod);
  const CREAM: V3 = [0.72, 0.66, 0.52], SKIN: V3 = [0.5, 0.33, 0.22], YEL: V3 = [0.62, 0.42, 0.05], F = (p: P2[], d: number) => { const a = p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0); k.poly(R, (a > 0 ? p : [...p].reverse()).map(([u, v]) => [c + u, y0 + v, d] as V3), [0, 0, 1]); };
  // the saucer, the cup with its coffee and ear, the hand round it with a cuff
  const N = lod ? 14 : 24, oval = (x: number, y: number, rx: number, ry: number): P2[] => Array.from({ length: N }, (_, i) => [x + rx * Math.cos((i / N) * 2 * Math.PI), y + ry * Math.sin((i / N) * 2 * Math.PI)]);
  paint(CREAM, 0.8); F(oval(0, 3.2, 3.5, 0.62), 0.04); paint(CREAM, 0.55); F(oval(0, 3.3, 2.3, 0.34), 0.05);
  paint(CREAM, 1); F([[-1.3, 3.3], [1.3, 3.3], [2.1, 4.9], [2.5, 8.2], [-2.5, 8.2], [-2.1, 4.9]], 0.08); paint(CREAM, 0.85); F(oval(0, 8.2, 2.5, 0.55), 0.09); paint([0.07, 0.032, 0.014], 1); F(oval(0, 8.17, 2.2, 0.4), 0.1); paint(YEL, 1); F([[-2.2, 5.4], [2.2, 5.4], [2.37, 7], [-2.37, 7]], 0.1); paint([0.05, 0.03, 0.02], 1); say(k, R, 'NERVES', c - 0.42, y0 + 5.88, 0.12, 0.7, 0.13, fit('NERVES', 0.7, 2.3));
  paint(SKIN, 0.92); F([[2.6, 3.6], [4.3, 2.2], [4.7, 4.6], [4.1, 7.4], [3.2, 7.9], [2.3, 6.4]], 0.06); for (let i = 0; i < 4; i++) { paint(SKIN, 0.98 - i * 0.07); F([[1.2 + i * 0.12, 6.9 - i * 0.85], [3.3, 7.3 - i * 0.85], [3.5, 6.6 - i * 0.85], [1.3 + i * 0.12, 6.2 - i * 0.85]], 0.14); } paint(SKIN, 1); F([[2.1, 7.5], [3.1, 6.9], [3.4, 7.7], [2.7, 9.1], [2.1, 9.0]], 0.15); paint([0.6, 0.6, 0.58], 1); F([[3.5, 1.0], [5.0, 1.9], [4.8, 3.4], [3.2, 2.6]], 0.13);
  // two drawings in neon, a hand's shake apart, lit by turns
  for (const m of [0, 1]) { const a = m ? 0.05 : -0.05, dx = m ? 0.26 : -0.1, dy = m ? 0.16 : 0, T = (p: P2[]): P2[] => p.map(([u, v]) => { const y = v - 5.5; return [c + u * Math.cos(a) - y * Math.sin(a) + dx, y0 + 5.5 + u * Math.sin(a) + y * Math.cos(a) + dy]; }), w = lod === 2 ? 0.26 : 0.15, d = 0.2 + m * 0.015, mk: P2 = [m, 5001];
    paint([1.35, 1.25, 1.0], 1); line(k, T([[-2.5, 8.2], [-2.1, 4.9], [-1.3, 3.4], [1.3, 3.4], [2.1, 4.9], [2.5, 8.2]]), d, w, mk); const rim = oval(0, 8.2, 2.5, 0.55); line(k, T([...rim, rim[0]]), d, w, mk);
    paint(TUBE.red, 1); for (let i = 0; i < 4; i++) line(k, T([[3.3, 7.35 - i * 0.85], [1.2 + i * 0.12, 6.95 - i * 0.85], [1.25 + i * 0.12, 6.25 - i * 0.85], [3.4, 6.6 - i * 0.85]]), d, w * 0.85, mk); line(k, T([[2.1, 8.9], [2.8, 9.1], [4.2, 7.3], [4.7, 4.6], [4.3, 2.6]]), d, w, mk);
    paint([1.0, 0.85, 0.4], 1); const sa = oval(0, 3.2, 3.5, 0.62).map(([u, v]): P2 => [c + u, y0 + v + (m ? 0.14 : 0)]); line(k, [...sa, sa[0]], d, w, mk); }
  const m = (10.4 + L) / 2, room = L - 11.2; word(k, 'CHOCK FULL', m, y0 + 9.9, 2.6, room, [0.6, 0.5, 0.3], [1.5, 0.95, 0.2], 0.2, lod); word(k, "O' NERVES", m, y0 + 6.1, 2.9, room, [0.6, 0.5, 0.3], [1.5, 0.95, 0.2], 0.2, lod); word(k, 'SLEEP IS FOR JERSEY', m, y0 + 3.3, 1.35, room, [0.5, 0.48, 0.45], TUBE.red, 0.17, lod);
  for (const y of [y0 + 0.7, y1 - 0.7]) bulbs(k, 0.6, L - 0.6, y, 0.05, lod ? 0.7 : 0.5, 0.12, lod); k.resetState();
  // for the light bake: what the sign gives off on average (tubes on a dark board: about a third of each word's field shines)
  glow(k, [m, y0 + 9.3, 0.1], [room / 2, 0, 0], [0, 3.3, 0], [0, 0, 1], [1.5, 0.95, 0.2], 1.8); glow(k, [m, y0 + 3.9, 0.1], [room / 2, 0, 0], [0, 0.7, 0], [0, 0, 1], TUBE.red, 1.4); glow(k, [c, y0 + 5.8, 0.2], [2.6, 0, 0], [0, 3, 0], [0, 0, 1], [1.35, 0.9, 0.7], 0.7);
}
function zephyrtone(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 1967); const { fr, L } = t.frameFor(...ZEPHYR, oy); k.f = fr; const y0 = 24.6, y1 = 40.6; frame(k, L, 22.2, y0, y1, [0.03, 0.045, 0.08], lod);
  // the set: a walnut cabinet, a gold trim, the screen of bulbs, knobs and a speaker; the words beside and above it
  const a = 0.9, b = 13.7, s0 = 1.7, s1 = 11.3, v0 = y0 + 1.9, v1 = v0 + 6.9, D = 0.9; paint([0.17, 0.085, 0.04], 1); k.box(R, a, b, y0 + 1.1, v1 + 0.8, 0, D, ['back'], 1, 0.75); paint([0.5, 0.4, 0.2], 1); for (const [p, q, u, w] of [[s0 - 0.25, s1 + 0.25, v0 - 0.25, v0], [s0 - 0.25, s1 + 0.25, v1, v1 + 0.25], [s0 - 0.25, s0, v0, v1], [s1, s1 + 0.25, v0, v1]]) k.box(R, p, q, u, w, D, D + 0.12, ['back']);
  paint([0.3, 0.3, 0.29], 1); k.uvMap = (s, y) => [((s - s0) / (s1 - s0)) * 56, 4000 + ((y - v0) / (v1 - v0)) * 39.98 + 0.01]; k.wall('globe', s0, s1, v0, v1, D + 0.03); k.uvMap = null;
  for (const y of [v1 - 0.9, v1 - 2.5]) { paint([0.55, 0.5, 0.4], 1); k.lathe(R, [12.65, y, D], [0, 0, 1], [[0.55, 0], [0.5, 0.25], [0.02, 0.27]], lod ? 8 : 14, [false, false]); } paint([0.06, 0.045, 0.03], 1); for (let i = 0; i < (lod === 2 ? 1 : 7); i++) k.wall(R, 12.05, 13.25, v0 + 0.2 + i * 0.4, v0 + (lod === 2 ? 2.8 : 0.42 + i * 0.4), D + 0.012);
  word(k, 'ZEPHYRTONE', L / 2, y1 - 3.7, 2.5, L - 2, [0.45, 0.5, 0.55], TUBE.blue, 0.2, lod); const m = (b + L) / 2 + 0.1, room = L - b - 1.4; word(k, 'COLOR', m, y0 + 7.4, 2.3, room, [0.6, 0.55, 0.5], [1.5, 0.35, 0.15], 0.2, lod); word(k, 'TV', m, y0 + 4.2, 2.5, room, [0.6, 0.55, 0.5], [0.25, 1.2, 0.4], 0.2, lod);
  word(k, "IT'S NOT", m, y0 + 2.5, 0.95, room, [0.5, 0.5, 0.48], [1.2, 1.1, 0.9], 0.17, lod); word(k, 'YOUR EYES', m, y0 + 1.0, 0.95, room, [0.5, 0.5, 0.48], [1.2, 1.1, 0.9], 0.17, lod); bulbs(k, 0.5, L - 0.5, y1 - 0.6, 0.05, lod ? 0.7 : 0.5, 0.12, lod); k.resetState();
  glow(k, [(s0 + s1) / 2, (v0 + v1) / 2, D], [(s1 - s0) / 2, 0, 0], [0, (v1 - v0) / 2, 0], [0, 0, 1], [0.7, 0.3, 0.3], 0.9); glow(k, [L / 2, y1 - 2.5, 0.1], [L / 2 - 1, 0, 0], [0, 1.25, 0], [0, 0, 1], TUBE.blue, 1.2); glow(k, [m, y0 + 8.5, 0.1], [room / 2, 0, 0], [0, 1.2, 0], [0, 0, 1], [1.5, 0.35, 0.15], 1.2); glow(k, [m, y0 + 5.4, 0.1], [room / 4, 0, 0], [0, 1.2, 0], [0, 0, 1], [0.25, 1.2, 0.4], 1.2); // (the picture's own average: it rolls, its light hardly changes)
}
const giant = (id: string, name: string, bbox: BuildingSpec['bbox'], gameId: number, seat: P2[], roofH: number, build: NonNullable<BuildingSpec['build']>, at: Parameters<typeof board>): BuildingSpec => ({ id, name, address: '', gameId, bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH, reveal: 0, seat, faces: [], build, proxy: board(...at), keepFar: true });
// (their boxes lie inside the neighbor's whose group they join: a group's box is also what the loader cuts away)
export const GIANTS: Record<string, BuildingSpec> = {
  nerves: giant('nerves', "Chock Full o' Nerves sign", [-640, -630, -1580, -1570], 1970, [[-625, -1615]], 25.5, nerves, [...NERVES, 11.2, 25.5]),
  zephyrtone: giant('zephyrtone', 'Zephyrtone sign', [-588, -582, -1580, -1570], 3910, [[-556, -1608]], 40.6, zephyrtone, [...ZEPHYR, 24.6, 40.6]),
};
