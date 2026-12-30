/**
 * Painted advertising boards round the foot of the Appalled Chemical Tower, as Times Square had them (docs/refs/exteriors.md, NARA 554298): sheet metal
 * painted flat, shapes cut out and standing clear of the board, lamps on long arms above. The words are narrative's (content/wall_ads.json). The paint
 * is in the kit's lamp glass set, so after dusk it shows as if the lamps lit it.
 */
import type { Kit, MatKey } from '../kit';
import { strokeWidth } from '../herald/strokes';
import { paint } from '../herald/mercys';
import { earclip } from '../mass';
import { glow, say, type Lod, type P2, type V3 } from './theater';

const G: MatKey = 'globe', R: MatKey = 'roofkit', IRON: V3 = [0.08, 0.075, 0.07];
export type Ad = 'crony' | 'kodger' | 'rhinegilt' | 'amity';
const FIELD: Record<Ad, V3> = { crony: [0.62, 0.5, 0.3], kodger: [0.1, 0.3, 0.32], rhinegilt: [0.5, 0.06, 0.05], amity: [0.2, 0.42, 0.62] };
/** how strongly the lamps light a point of the board in hand (s, y); everything painted on it takes it */
export const lamp: { at: ((s: number, y: number) => number) | null } = { at: null };
/** lamps on arms along one edge of a board: each throws as a lamp does, by its distance and its slant, so that the paint is brightest a step from it and dim at the far edge.
 *  [from, to, foot, head]; `below`: they stand at its foot. The arms are a fifth of the board's height long, never under two meters. Returns the light and the lamps [place, how bright] */
export function flood(x0: number, x1: number, y0: number, y1: number, below: boolean, r: () => number): { at: (s: number, y: number) => number; lamps: P2[]; arm: number } {
  const W = x1 - x0, H = y1 - y0, arm = Math.max(2, Math.min(4.2, H * 0.2)), n = Math.max(2, Math.round(W / (arm * 1.9))), lamps = Array.from({ length: n }, (_, i): P2 => [x0 + ((i + 0.5) * W) / n, r() > 0.067 ? 0.85 + r() * 0.3 : 0.05]), one = (v: number, u: number) => arm / Math.pow(arm * arm + (v + 0.7) ** 2 + u * u, 1.5), top = one(0.4, 0);
  return { lamps, arm, at: (s, y) => { const v = Math.max(0, below ? y - y0 : y1 - y); let l = 0; for (const [p, on] of lamps) l += on * one(v, s - p); return 0.3 + Math.min(1.75, (l / top) * 1.55); } };
}
/** a flat painted shape, points in board metres from (s, y) */
export const flat = (k: Kit, s: number, y: number, p: P2[], d: number, c: V3, g = 1) => { paint(c, g); for (const t of earclip(p)) { const [A, B, C] = t.map((i) => p[i]), a = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(a) > 1e-7) { const q = (a > 0 ? [A, B, C] : [A, C, B]).map(([u, v]) => [s + u, y + v, d] as V3); k.poly(G, q, [0, 0, 1], lamp.at ? q.map(([u, v]) => lamp.at!(u, v) * k.grime) : undefined); } } };
/** a cut-out with its sawn edge: the shape again behind, dark, and struts to the board */
const cutout = (k: Kit, s: number, y: number, p: P2[], d: number, c: V3) => { flat(k, s, y, p, d, c); const a = p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0), q = a > 0 ? p : [...p].reverse(); paint([0.12, 0.11, 0.1], 1); q.forEach((u, i) => { const v = q[(i + 1) % q.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; k.poly(R, [[s + u[0], y + u[1], d - 0.3], [s + v[0], y + v[1], d - 0.3], [s + v[0], y + v[1], d], [s + u[0], y + u[1], d]], [(v[1] - u[1]) / l, -(v[0] - u[0]) / l, 0]); }); };
export const oval = (x: number, y: number, a: number, b: number, n: number, t = 0): P2[] => Array.from({ length: n }, (_, i) => { const h = (i / n) * 2 * Math.PI, u = a * Math.cos(h), v = b * Math.sin(h); return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; });
export const turn = (p: P2[], x: number, y: number, t: number): P2[] => p.map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]);
export const words = (k: Kit, t: string, s: number, y: number, h: number, room: number, c: V3, pen: number, d = 0.05) => { paint(c, 1); say(k, G, t, s, y, d, h, h * pen, Math.min(1, room / strokeWidth(t, h)), [0, 0]); };

export function board(k: Kit, ad: Ad, a: number, b: number, y0: number, y1: number, d: number, lod: Lod) {
  const f = k.f; k.f = { ...f, ox: f.ox + f.nx * d, oz: f.oz + f.nz * d }; const L = b - a, H = y1 - y0, c = (a + b) / 2, n = lod === 2 ? 8 : lod ? 14 : 24, X = (v: number) => a + v * L, Y = (v: number) => y0 + v * H;
  paint(IRON, 1); k.box(R, a - 0.12, b + 0.12, y0 - 0.12, y1 + 0.12, -d + 0.02, 0, [], 1, 0.7); k.uvMap = () => [0, 0]; paint(FIELD[ad], 1); k.wall(G, a, b, y0, y1, 0.02);
  if (ad === 'crony') { // a bottle tipped over a tumbler, both sawn out of sheet and standing off the board
    const DARK: V3 = [0.09, 0.03, 0.015], AMBER: V3 = [0.62, 0.24, 0.04], t = -2.15, x = X(0.68), y = Y(0.66), U = H / 7; flat(k, 0, 0, [[a, y0], [b, y0], [b, y0 + 0.16 * H], [a, y0 + 0.16 * H]], 0.03, [0.2, 0.05, 0.03]);
    cutout(k, 0, 0, turn([[-1.05, -2.6], [1.05, -2.6], [1.15, -2.3], [1.15, 0.7], [0.45, 1.5], [0.4, 2.7], [-0.4, 2.7], [-0.45, 1.5], [-1.15, 0.7], [-1.15, -2.3]].map(([u, v]) => [u * U, v * U] as P2), x, y, t), 0.75, DARK); flat(k, 0, 0, turn([[-0.95, -1.9], [0.95, -1.9], [0.95, 0.3], [-0.95, 0.3]].map(([u, v]) => [u * U, v * U] as P2), x, y, t), 0.76, [0.72, 0.64, 0.45]); flat(k, 0, 0, turn([[-0.7, -1.6], [0.7, -1.6], [0.7, -0.1], [-0.7, -0.1]].map(([u, v]) => [u * U, v * U] as P2), x, y, t), 0.77, [0.5, 0.08, 0.05]);
    const gx = x + Math.sin(-t) * 0 + 2.55 * U, gy = y0 + 0.1 * H, m = turn([[0, 2.7 * U]], x, y, t)[0]; cutout(k, gx, gy, [[-0.85 * U, 0], [0.85 * U, 0], [1.05 * U, 2.1 * U], [-1.05 * U, 2.1 * U]], 0.95, [0.62, 0.66, 0.66]); flat(k, gx, gy, [[-0.8 * U, 0.12 * U], [0.8 * U, 0.12 * U], [0.95 * U, 1.35 * U], [-0.95 * U, 1.35 * U]], 0.96, AMBER); for (const [u, v, r] of [[-0.35, 1.2, 0.3], [0.35, 1.05, 0.5]] as [number, number, number][]) flat(k, gx + u * U, gy + v * U, turn([[-0.32 * U, -0.32 * U], [0.32 * U, -0.32 * U], [0.32 * U, 0.32 * U], [-0.32 * U, 0.32 * U]], 0, 0, r), 0.97, [0.75, 0.78, 0.76]); // two cubes
    flat(k, 0, 0, [[m[0] - 0.25 * U, m[1]], [m[0] + 0.1 * U, m[1] + 0.05 * U], [gx + 0.16 * U, gy + 1.4 * U], [gx - 0.12 * U, gy + 1.4 * U]], 0.9, AMBER); words(k, 'OLD CRONY', X(0.25), Y(0.55), H * 0.27, L * 0.44, DARK, 0.2); words(k, 'BOURBON', X(0.25), Y(0.33), H * 0.15, L * 0.32, [0.5, 0.08, 0.05], 0.18); words(k, 'IT KNOWS SOMEBODY DOWNTOWN', X(0.29), Y(0.045), H * 0.075, L * 0.52, [0.75, 0.68, 0.5], 0.15);
  } else if (ad === 'kodger') { // a snapshot with a white border, too bright a sunset, two flat palms
    const p0 = X(0.52), p1 = X(0.96), q0 = Y(0.1), q1 = Y(0.9), w = p1 - p0, h = q1 - q0; flat(k, 0, 0, [[p0 - 0.2, q0 - 0.2], [p1 + 0.2, q0 - 0.2], [p1 + 0.2, q1 + 0.2], [p0 - 0.2, q1 + 0.2]], 0.2, [0.78, 0.76, 0.7]); const bands: [number, V3][] = [[0, [0.05, 0.12, 0.3]], [0.3, [0.85, 0.3, 0.06]], [0.45, [0.9, 0.5, 0.1]], [0.62, [0.75, 0.25, 0.3]], [0.8, [0.35, 0.12, 0.4]]];
    bands.forEach(([v, c2], i) => flat(k, 0, 0, [[p0, q0 + v * h], [p1, q0 + v * h], [p1, q0 + (bands[i + 1]?.[0] ?? 1) * h], [p0, q0 + (bands[i + 1]?.[0] ?? 1) * h]], 0.21, c2)); flat(k, 0, 0, oval(p0 + w * 0.6, q0 + h * 0.46, h * 0.16, h * 0.16, n).filter(([, v]) => v >= q0 + h * 0.3 - 0.01), 0.22, [1.1, 0.95, 0.4]);
    for (const [u, t] of [[0.16, 0.12], [0.27, -0.1]]) { flat(k, p0 + u * w, q0, turn([[-0.09, 0], [0.09, 0], [0.05, h * 0.62], [-0.05, h * 0.62]], 0, 0, t), 0.23, [0.03, 0.03, 0.04]); for (let i = 0; i < 6; i++) { const top = turn([[0, h * 0.62]], 0, 0, t)[0], g = 0.35 + i * 0.5; flat(k, p0 + u * w + top[0], q0 + top[1], turn([[0, -0.05], [h * 0.12, 0.08], [h * 0.22, -0.12], [h * 0.12, 0.0]], 0, 0, g), 0.24, [0.03, 0.03, 0.04]); } }
    words(k, 'KODGER', X(0.25), Y(0.6), H * 0.27, L * 0.42, [0.9, 0.55, 0.12], 0.22); words(k, 'COLOR', X(0.25), Y(0.32), H * 0.2, L * 0.34, [0.85, 0.82, 0.74], 0.2); words(k, 'LOOKS BETTER THAN IT WAS', X(0.25), Y(0.12), H * 0.085, L * 0.44, [0.85, 0.82, 0.74], 0.15);
  } else if (ad === 'rhinegilt') { // a tall glass, all head, sweating
    const x = X(0.8), U = H / 7; cutout(k, x, Y(0.08), [[-1.0 * U, 0], [1.0 * U, 0], [1.35 * U, 4.3 * U], [-1.35 * U, 4.3 * U]], 0.6, [0.85, 0.55, 0.1]); cutout(k, x, Y(0.08) + 4.2 * U, [[-1.38 * U, 0], [1.38 * U, 0], [1.6 * U, 0.7 * U], [1.1 * U, 1.35 * U], [0.3 * U, 1.2 * U], [-0.4 * U, 1.5 * U], [-1.2 * U, 1.2 * U], [-1.6 * U, 0.6 * U]], 0.75, [0.88, 0.85, 0.76]); for (let i = 0; i < 7; i++) flat(k, x + (((i * 0.37) % 1) - 0.5) * 1.7 * U, Y(0.1) + (0.3 + ((i * 0.61) % 1) * 3.4) * U, oval(0, 0, 0.09 * U, 0.15 * U, 6), 0.61, [0.95, 0.8, 0.45]);
    words(k, 'RHINEGILT', X(0.33), Y(0.55), H * 0.3, L * 0.58, [0.92, 0.72, 0.25], 0.2); words(k, 'EXTRA DRY', X(0.33), Y(0.3), H * 0.17, L * 0.4, [0.88, 0.84, 0.74], 0.18); words(k, 'THE GLASS ASKS FOR WATER', X(0.33), Y(0.1), H * 0.085, L * 0.56, [0.88, 0.84, 0.74], 0.15);
  } else { // a jet over a small bent skyline
    const U = H / 7, y = Y(0.72), x = X(0.76); for (let i = 0; i < 9; i++) flat(k, X(0.02 + i * 0.108), y0, [[0, 0], [L * 0.09, 0], [L * 0.09, (0.7 + ((i * 0.53) % 1) * 1.1) * U], [0, (0.7 + ((i * 0.53) % 1) * 1.1) * U]], 0.03, [0.08, 0.13, 0.22]);
    cutout(k, x, y, turn([[-3.1, -0.05], [-2.4, 0.35], [2.0, 0.42], [2.9, 0.15], [3.1, -0.1], [2.6, -0.32], [-2.2, -0.3]].map(([u, v]) => [u * U, v * U] as P2), 0, 0, 0.22), 0.7, [0.86, 0.86, 0.84]); flat(k, x, y, turn([[-2.6, 0.02], [2.6, 0.1], [2.6, -0.04], [-2.6, -0.1]].map(([u, v]) => [u * U, v * U] as P2), 0, 0, 0.22), 0.71, [0.08, 0.2, 0.5]); cutout(k, x, y, turn([[0.5, -0.1], [-0.9, -1.5], [-1.4, -1.5], [-0.5, -0.1]].map(([u, v]) => [u * U, v * U] as P2), 0, 0, 0.22), 0.95, [0.72, 0.73, 0.74]); cutout(k, x, y, turn([[-2.2, 0.3], [-3.2, 1.35], [-2.7, 1.35], [-1.5, 0.35]].map(([u, v]) => [u * U, v * U] as P2), 0, 0, 0.22), 0.72, [0.08, 0.2, 0.5]);
    words(k, 'PAN AMITY', X(0.28), Y(0.62), H * 0.23, L * 0.48, [0.9, 0.9, 0.87], 0.2); words(k, "LEAVE NEW YORK. EVERYBODY'S DOING IT", X(0.36), Y(0.36), H * 0.095, L * 0.66, [0.9, 0.9, 0.87], 0.15);
  }
  k.uvMap = null; if (lod < 2) { const m = Math.max(3, Math.round(L / 3.4)); for (let i = 0; i < m; i++) { const s = a + ((i + 0.5) * L) / m; paint(IRON, 1); k.bar(R, [s, y1 + 0.05, -0.1], [s, y1 + 0.75, 1.9], 0.05); k.box(R, s - 0.3, s + 0.3, y1 + 0.6, y1 + 0.78, 1.75, 2.1, ['bottom'], 1, 0.8); paint([1.2, 1.1, 0.9], 1); k.poly(G, [[s - 0.27, y1 + 0.6, 1.78], [s + 0.27, y1 + 0.6, 1.78], [s + 0.27, y1 + 0.6, 2.07], [s - 0.27, y1 + 0.6, 2.07]], [0, -1, 0]); } }
  glow(k, [c, (y0 + y1) / 2, 0.1], [L / 2, 0, 0], [0, H / 2, 0], [0, 0, 1], FIELD[ad].map((v) => v + 0.12) as V3, 0.35); k.f = f; paint(null, 1);
}
