/** 341 Ninth Avenue, W 29th to W 30th: the parcel post building of 1931-33, a whole block of pale limestone, upright strips of dark metal and glass between plain piers.
 *  After the city's 1980s photograph (https://80snyc.bdon.org/photos/1/00727/0001.jpg) and building research 2's sheet, confidence B: the two-storey foot with its own windows, five or six floors in one strip,
 *  a row of small windows over them, loading bays on W 29th. Assumed: the walls toward W 30th and Tenth are like these. */
import { paint, soot, wallWith, win, type P2, type V3, type Win } from './parts';
import { coping, drawn } from './pending';

const RING: P2[] = [[-1168.22, -518.07], [-1168.72, -577.75], [-1411.91, -578.06], [-1411.4, -518.02], [-1392.95, -518.02], [-1392.92, -508.66], [-1216.45, -508.72], [-1216.48, -518.06]];
const H = 61.6, FOOT = 12.6, STRIP = 48.5, METAL: V3 = [0.045, 0.05, 0.047], FL = 6;
export const PARCEL = drawn(4864, '341 Ninth Avenue', H, RING.map((a, i) => [a, RING[(i + 1) % RING.length]]), { stone: [1.75, 1.92, 2.0], limestone_smooth: [0.72, 0.7, 0.63] }, (k, l, _t, L, n) => {
  const dock = n === 5, short = L < 25, bays = Math.max(1, Math.round((L - 3) / 5.4)), m0 = short ? 1.2 : 2.4, u = (L - 2 * m0) / bays, W = Math.min(3.3, u - 1.4), at = Array.from({ length: bays }, (_, i) => m0 + (i + 0.5) * u), m = 'limestone_smooth' as const, p = 'paint' as const, fine = l === 0 || (l === 1 && (n === 0 || n === 7)), D = l === 2 ? 0 : -0.5, h = (STRIP - FOOT - 1.2) / FL;
  // the foot: a tall ground floor and a second row, or steel gates under a flat canopy where the trucks stand
  const row = (y0: number, y1: number, a: number, b: number) => { const w = at.map((c): Win => ({ c, w: W, y0: a, y1: b })); paint(null, 0.94); wallWith(m, 0, L, y0, y1, w); for (const q of w) { paint(null, 0.9); win(q, m, 0, 0.35, 0.25); if (fine) { paint(METAL, 1.4); for (const s of [-W / 6, W / 6]) k.box(p, q.c + s - 0.05, q.c + s + 0.05, a, b, -0.35, -0.24, ['back']); k.wall(p, q.c - W / 2, q.c + W / 2, a + (b - a) * 0.55, a + (b - a) * 0.55 + 0.1, -0.28); } } };
  if (dock) { paint(null, 0.9); wallWith(m, 0, L, -3, 6.4, at.map((c) => ({ c, w: W + 0.6, y0: 0, y1: 4.4 }))); for (const [i, c] of at.entries()) { paint([0.2, 0.22, 0.2], 0.9); k.wall(p, c - W / 2 - 0.3, c + W / 2 + 0.3, 0, 4.4, l === 2 ? 0.01 : -0.35); if (l < 2) { paint([0.11, 0.12, 0.11], 1); for (let y = 0.3; y < 4.3; y += 0.45) k.wall(p, c - W / 2 - 0.3, c + W / 2 + 0.3, y, y + 0.03, -0.34); paint(null, 0.45); for (const e of [-1, 1]) { const s = c + e * (W / 2 + 0.3); k.poly(m, e < 0 ? [[s, 0, 0], [s, 0, -0.35], [s, 4.4, -0.35], [s, 4.4, 0]] : [[s, 0, -0.35], [s, 0, 0], [s, 4.4, 0], [s, 4.4, -0.35]], [-e, 0, 0]); } k.poly(m, [[c - W / 2 - 0.3, 4.4, 0], [c - W / 2 - 0.3, 4.4, -0.35], [c + W / 2 + 0.3, 4.4, -0.35], [c + W / 2 + 0.3, 4.4, 0]], [0, -1, 0]); } void i; } paint(METAL, 1.6); k.box(p, 0.5, L - 0.5, 4.75, 5.0, 0, 2.6, ['back'], 1, 0.4); }
  else row(-3, 6.4, 1.1, 5.2);
  row(6.4, FOOT - 0.6, 7.2, 10.9); paint(null, 1); k.box(m, -0.05, L + 0.05, FOOT - 0.6, FOOT, D, 0.28, ['back'], 1, 0.5);
  // the strips: glass and dark panels run behind, the piers stand before them
  const lo = FOOT, hi = STRIP; paint(METAL, 1); for (let r = 0; r < FL; r++) { const y0 = lo + r * h; k.wall(p, m0, L - m0, y0 + h * 0.66, y0 + h, D + (l === 2 ? 0.012 : 0.06)); for (const c of at) win({ c, w: W, y0, y1: y0 + h * 0.72 }, m, D, 0, 0.3); } k.wall(p, m0, L - m0, lo + FL * h, hi, D + (l === 2 ? 0.012 : 0.06));
  if (fine) for (const c of at) { paint(METAL, 1.5); for (const s of [-W / 6, W / 6]) k.box(p, c + s - 0.06, c + s + 0.06, lo, hi, D, D + 0.14, ['back', 'top', 'bottom']); }
  const edge = [0, ...at.flatMap((c) => [c - W / 2, c + W / 2]), L]; for (let i = 0; i < edge.length; i += 2) { paint(null, 0.96); if (l === 2) k.wall(m, edge[i], edge[i + 1], lo, hi, 0.03); else k.box(m, edge[i], edge[i + 1], lo, hi, D, 0, ['back', 'top', 'bottom'], 1, 0.8); }
  // the ledge, small windows over it, a plain wall to the top
  paint(null, 1); if (l < 2) k.poly(m, [[0, hi, 0], [0, hi, D], [L, hi, D], [L, hi, 0]], [0, -1, 0], 0.45); k.box(m, -0.08, L + 0.08, hi, hi + 0.7, D, 0.4, ['back'], 1, 0.4); row(hi + 0.7, 56.5, 50.6, 54.2); paint(null, 0.95); k.wall(m, 0, L, 56.5, H - 0.1, 0); paint(null, 1); k.box(m, -0.04, L + 0.04, 56.5, 56.9, 0, 0.2, ['back'], 1, 0.5);
  soot(0.3, L - 0.3, H - 0.3, 5, 0.4, 0, 3.4); soot(0.3, L - 0.3, hi, 0.1, 0.1, 0.4, 20); soot(0.3, L - 0.3, FOOT - 0.6, 2.2, 0.35, 0, 3.6); coping(k, L, H - 0.12, [0.4, 0.38, 0.33]);
});
// the block falls toward Tenth Avenue: it is seated as the map's own house is, by the mean of that outline's points; the walls reach 3 m under it
PARCEL.seat = [[-1387.17, -578.03], [-1360.74, -578], [-1334.25, -577.96], [-1307.79, -577.93], [-1281.32, -577.89], [-1254.85, -577.86], [-1228.41, -577.82], [-1201.91, -577.79], [-1179.16, -577.76], [-1175.25, -577.76], [-1168.72, -577.75], [-1168.68, -572.27], [-1168.59, -562.62],
  [-1168.55, -557.66], [-1168.52, -553.98], [-1168.36, -535.61], [-1168.26, -523.52], [-1168.22, -518.07], [-1174.99, -518.07], [-1201.4, -518.06], [-1216.48, -518.06], [-1216.48, -516.97], [-1216.47, -514.43], [-1216.47, -513.65], [-1216.46, -510.08], [-1216.45, -508.72], [-1264.7, -508.71],
  [-1392.92, -508.66], [-1392.93, -513.55], [-1392.95, -518.02], [-1411.4, -518.02], [-1411.91, -578.06]];
