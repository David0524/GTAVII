/** The Palace's big board, 14 by 20 m, for an invented musical (narrative, signs_times_square.json, realHouses): a white-gloved hand from the upper corner lets a
 *  silver dollar fall into an upturned top hat, gold rays on deep red, bills in the air. Drawn here in flat paint, after no poster. */
import type { Kit } from '../kit';
import { flat, oval, turn } from '../midtown42/boards';
import { ink } from '../midtown42/lettering';
import type { Lod, P2, V3 } from '../midtown42/theater';

const RED: V3 = [0.36, 0.022, 0.028], RAY: V3 = [0.56, 0.28, 0.05], GLOVE: V3 = [0.78, 0.76, 0.7], SHADE: V3 = [0.44, 0.44, 0.5], BLACK: V3 = [0.016, 0.015, 0.018], SILVER: V3 = [0.66, 0.68, 0.7], CREAM: V3 = [0.86, 0.78, 0.56], GOLD: V3 = [0.62, 0.36, 0.05], GREEN: V3 = [0.24, 0.36, 0.2];
/** a finger's length from p to q, round at both ends, r thick at the one and s at the other */
const limb = (p: P2, q: P2, r: number, s: number, n: number): P2[] => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]); return [...Array.from({ length: n + 1 }, (_, i): P2 => { const h = a - Math.PI / 2 + (Math.PI * i) / n; return [q[0] + s * Math.cos(h), q[1] + s * Math.sin(h)]; }), ...Array.from({ length: n + 1 }, (_, i): P2 => { const h = a + Math.PI / 2 + (Math.PI * i) / n; return [p[0] + r * Math.cos(h), p[1] + r * Math.sin(h)]; })]; };
export function tipper(k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, lod: Lod) {
  const n = lod === 2 ? 3 : 8; let e = d; const F = (p: P2[], c: V3) => { e += 0.003; k.uvMap = () => [0, 0]; flat(k, 0, 0, p, e, c); k.uvMap = null; }, cx = (x0 + x1) / 2 - 0.4, hat = y0 + 4.1;
  { const q = lod === 2 ? 7 : 1.3, a = Math.round((x1 - x0) / q), b = Math.round((y1 - y0) / q); e = d; k.uvMap = () => [0, 0]; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const u = x0 + ((x1 - x0) * i) / a, v = x0 + ((x1 - x0) * (i + 1)) / a, p = y0 + ((y1 - y0) * j) / b, r = y0 + ((y1 - y0) * (j + 1)) / b; flat(k, 0, 0, [[u, p], [v, p], [v, r], [u, r]], d, RED); } k.uvMap = null; }
  // rays out of the hat to the edges, in lengths, so that they take the lamps' light
  const edge = (h: number): P2 => { const u = Math.cos(h), v = Math.sin(h), t = Math.min(u > 1e-4 ? (x1 - cx) / u : u < -1e-4 ? (x0 - cx) / u : 1e9, v > 1e-4 ? (y1 - hat) / v : 1e9); return [cx + u * t, hat + v * t]; }, rays = 9, m = lod === 2 ? 1 : 7;
  for (let i = 0; i < rays; i++) { const h0 = 0.06 + (i * (Math.PI - 0.12)) / (rays - 0.5), h1 = h0 + (Math.PI - 0.12) / (rays - 0.5) / 2, A = edge(h0), B = edge(h1), corner = [[x0, y1], [x1, y1]].find(([u, v]) => { const h = Math.atan2(v - hat, u - cx); return h > h0 && h < h1; }) as P2 | undefined, at = (Q: P2, t: number): P2 => [cx + (Q[0] - cx) * t, hat + (Q[1] - hat) * t]; e = d + 0.004; for (let j = 0; j < m; j++) { const s = j / m, t = (j + 1) / m; F(s ? [at(A, s), at(A, t), ...(corner ? [at(corner, t)] : []), at(B, t), at(B, s), ...(corner ? [at(corner, s)] : [])] : [[cx, hat], at(A, t), ...(corner ? [at(corner, t)] : []), at(B, t)], RAY); e = d + 0.004; } }
  e = d + 0.012;
  if (lod < 2) for (const [u, v, t] of [[2.1, 11.2, 0.5], [3.4, 7.6, -0.4], [12.0, 9.6, 0.7], [11.6, 6.2, -0.25], [1.9, 16.4, -0.7], [4.6, 13.6, 0.25]]) { const p = (q: P2[]) => turn(q, x0 + u, y0 + v, t); F(p([[-0.95, -0.42], [0.95, -0.42], [0.95, 0.42], [-0.95, 0.42]]), GREEN); F(p([[-0.84, -0.32], [0.84, -0.32], [0.84, 0.32], [-0.84, 0.32]]), [0.5, 0.56, 0.38]); F(p(oval(0, 0, 0.26, 0.25, 14)), GREEN); }
  // the hat, upside down
  F([[cx - 2.3, y0 + 0.35], [cx + 2.3, y0 + 0.35], [cx + 2.75, hat], [cx - 2.75, hat]], BLACK); if (lod < 2) { F([[cx - 1.9, y0 + 0.5], [cx - 1.45, y0 + 0.5], [cx - 1.75, hat - 0.2], [cx - 2.25, hat - 0.2]], [0.16, 0.16, 0.19]); F([[cx - 2.65, hat - 0.95], [cx + 2.65, hat - 0.95], [cx + 2.72, hat - 0.3], [cx - 2.72, hat - 0.3]], [0.2, 0.19, 0.2]); }
  F(oval(cx, hat, 4.1, 0.72, n * 4), BLACK); F(oval(cx, hat + 0.06, 3.95, 0.6, n * 4), [0.07, 0.07, 0.085]); F(oval(cx, hat + 0.05, 2.75, 0.42, n * 4), [0.2, 0.012, 0.016]);
  // the hand: sleeve, cuff, palm, fingers just opened; each with its shaded side under it
  const X = (u: number) => x1 - 14 + u, Y = (v: number) => y1 - 20.5 + v, P = (u: number, v: number): P2 => [X(u), Y(v)];
  F([P(14, 20.5), P(10.6, 20.5), P(9.7, 18.2), P(12.6, 15.7), P(14, 16.6)], BLACK); F([P(10.0, 18.7), P(9.2, 17.6), P(11.9, 15.2), P(12.8, 16.2)], [0.86, 0.85, 0.8]); if (lod < 2) { F(oval(X(11.8), Y(16.35), 0.2, 0.2, 14), GOLD); }
  const fingers: [P2, P2, P2, number][] = [[P(10.4, 14.2), P(10.0, 12.3), P(10.3, 11.4), 0.46], [P(9.8, 14.3), P(9.0, 12.2), P(9.3, 11.0), 0.52], [P(9.1, 14.7), P(7.95, 12.6), P(8.1, 11.2), 0.55], [P(8.5, 15.4), P(6.95, 13.5), P(6.95, 12.0), 0.55]];
  F(limb(P(10.7, 16.6), P(9.4, 14.9), 1.62, 1.5, n), SHADE); for (const [a, b, c, r] of fingers) { const o = ([u, v]: P2): P2 => [u + 0.16, v - 0.1]; F(limb(o(a), o(b), r * 1.12, r, n), SHADE); F(limb(o(b), o(c), r, r * 0.8, n), SHADE); }
  F(limb(P(10.6, 16.75), P(9.25, 15.1), 1.55, 1.42, n), GLOVE); for (const [a, b, c, r] of fingers) { F(limb(a, b, r * 1.08, r * 0.95, n), GLOVE); F(limb(b, c, r * 0.95, r * 0.74, n), GLOVE); }
  F(limb(P(9.0, 16.1), P(6.4, 15.3), 0.74, 0.58, n), SHADE); F(limb(P(9.0, 16.2), P(6.35, 15.4), 0.7, 0.54, n), GLOVE); F(limb(P(6.35, 15.4), P(5.65, 13.8), 0.54, 0.42, n), GLOVE);
  if (lod < 2) for (const [a, b] of [[P(10.8, 16.5), P(9.9, 15.0)], [P(10.4, 17.0), P(9.3, 15.6)], [P(9.95, 17.35), P(8.85, 16.1)]] as [P2, P2][]) F(limb(a, b, 0.05, 0.05, 3), SHADE);
  // the dollar on its way
  F(oval(X(6.3), Y(10.35), 0.98, 0.94, n * 3), [0.34, 0.35, 0.38]); F(oval(X(6.27), Y(10.4), 0.86, 0.82, n * 3), SILVER); if (lod < 2) { ink(k, '$1', X(6.27), Y(9.98), e + 0.01, 0.84, 1.3, { face: 'slab', ink: [0.32, 0.33, 0.36] }, lod); for (const [u, v, h] of [[5.0, 11.6, 0.8], [4.75, 10.9, 0.55], [7.55, 11.6, 0.6]]) F([P(u, v), P(u + 0.07, v), P(u + 0.07, v + h), P(u, v + h)], SILVER); }
  if (lod < 2) { ink(k, 'BIG TIPPER', (x0 + x1) / 2, y0 + 6.5, e + 0.02, 2.5, x1 - x0 - 0.7, { face: 'block', ink: CREAM, line: GOLD, shade: [0.09, 0.01, 0.012] }, lod); ink(k, 'SHE LEAVES THEM TWENTY PER CENT', (x0 + x1) / 2, y0 + 5.35, e + 0.02, 0.72, x1 - x0 - 1.6, { face: 'gothic', ink: CREAM }, lod); }
}
