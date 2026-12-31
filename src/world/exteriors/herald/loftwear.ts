/**
 * What keeps a loft from reading as one printed sheet: brick laid at different times and rebuilt in patches, soot under every ledge (brickTones), and windows
 * with something in them (loftPane): shades pulled to every height and not quite level, the far side's windows small and bright across a deep dark floor, tubes over the
 * tables, cartons, bolts of cloth, dresses on a rail. All of it stands by day as well as at night. (Helpers shown the pictures named "windows without depth" first.)
 */
import type { Kit, MatKey } from '../kit';
import { paint, rnd } from './mercys';

type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
/** a stretch of wall: left, right, foot, head, how far it stands out */
export type Stretch = [number, number, number, number, number];
/** patches of slightly other brick with toothed ends, laid 3 mm over the wall in its own courses; about one in nine a plain later repair, lighter or redder */
export function brickTones(k: Kit, lod: Lod, m: MatKey, col: V3, walls: Stretch[], much = 1) {
  if (lod === 2) return; const row = lod ? 0.45 : 0.225;
  for (const [a, b, y0, y1, d] of walls) { const W = b - a, H = y1 - y0, n = Math.max(1, Math.round(((W * H) / 1.5) * much));
    for (let i = 0; i < n; i++) { const w = Math.min(W, 0.5 + rnd() ** 1.5 * 2.3), h = Math.min(H, 0.45 + rnd() ** 1.4 * 2), s = a + rnd() * (W - w), y = y0 + Math.floor((rnd() * (H - h)) / row) * row, late = rnd() < 0.11, v = late ? 1.16 + rnd() * 0.16 : 0.8 + rnd() * 0.33, t = (rnd() - 0.5) * (late ? 0.16 : 0.08), e = d + 0.003 + i * 0.0002;
      paint([col[0] * v * (1 + t), col[1] * v, col[2] * v * (1 - t)], 0.95); for (let q = 0, r = Math.max(1, Math.round(h / row)); q < r; q++) { const l = s + (w < W ? rnd() * 0.14 : 0), z = s + w - (w < W ? rnd() * 0.14 : 0); if (z - l > 0.12) k.wall(m, Math.max(a, l), Math.min(b, z), y + q * row, Math.min(y1, y + (q + 1) * row), e); } }
  }
}
const SHADE: V3[] = [[0.5, 0.45, 0.33], [0.42, 0.39, 0.32], [0.56, 0.54, 0.47], [0.2, 0.27, 0.2], [0.33, 0.27, 0.18], [0.47, 0.41, 0.27]], GOODS: V3[] = [[0.3, 0.2, 0.11], [0.26, 0.18, 0.1], [0.3, 0.06, 0.05], [0.07, 0.11, 0.24], [0.4, 0.37, 0.3], [0.1, 0.2, 0.15], [0.42, 0.3, 0.09]];
/** hangs in one pane, a hand behind the glass (`hang` of mercys.ts dress()) */
export const loftPane = (k: Kit) => (s0: number, s1: number, y0: number, y1: number, d: number, lit: boolean, _seed: number, l: Lod) => {
  const R = Array.from({ length: 12 }, () => rnd()), W = s1 - s0, H = y1 - y0, a = s0 + 0.06, b = s1 - 0.06, foot = y0 + 0.06, top = y1 - 0.06, rail = y0 + 0.52 * H; if (W < 0.4 || H < 0.8) return;
  const flat = (P: [number, number][], c: V3, z: number) => { paint(c, 1); k.poly('roofkit', P.map(([s, y]): V3 => [Math.min(b, Math.max(a, s)), y, d + z]), [0, 0, 1]); }, box = (p: number, q: number, h0: number, h1: number, c: V3, z = 0.002) => { if (Math.min(b, q) - Math.max(a, p) > 0.02 && h1 - h0 > 0.01) flat([[p, h0], [q, h0], [q, h1], [p, h1]], c, z); };
  const shut = R[0] < 0.13, shaded = R[0] < 0.62, drop = shut ? 1 : shaded ? 0.12 + R[1] ** 1.3 * 0.62 : 0, edge = top - (top - foot) * drop, tilt = shaded && !shut ? (R[2] - 0.5) * (R[2] > 0.88 ? 0.22 : 0.05) : 0, c = SHADE[Math.floor(R[3] * SHADE.length)], f = (lit ? 1.15 : 0.62) + R[4] * 0.4;
  if (l < 2 && !shut) {
    // across the floor: the windows of the other side, small and pale, one or two panes of them; tubes in rows between
    if (R[5] < 0.36) { const n = 1 + Math.floor(R[6] * 2.4), w = W * 0.13, h = H * (0.13 + R[7] * 0.05), y = y0 + H * (0.36 + R[7] * 0.12), v = lit ? 0.1 : 0.34 + R[8] * 0.2; for (let i = 0; i < n; i++) { const s = a + (b - a) * (0.08 + R[6] * 0.3) + i * w * 1.7; if (y + h < edge) { box(s, s + w, y, y + h, [v * 0.86, v * 0.95, v]); box(s, s + w, y + h * 0.48, y + h * 0.54, [0.05, 0.05, 0.05], 0.004); } } }
    if (R[8] < (lit ? 0.9 : 0.34)) for (let i = 0; i < 3; i++) { const y = top - H * (0.07 + i * 0.085), w = W * (0.7 - i * 0.19), s = (a + b) / 2 + (R[9] - 0.5) * W * 0.5 * (1 - i * 0.3), v = 0.95 - i * 0.2; if (y > edge && shaded) continue; if (lit) { const um = k.uvMap; k.uvMap = () => [0, 2500]; paint([1.25, 1.36, 1.25], 1); const p = Math.max(a, s - w / 2), q = Math.min(b, s + w / 2); if (q - p > 0.05) k.poly('globe', [[p, y, d + 0.003], [q, y, d + 0.003], [q, y + 0.035 - i * 0.008, d + 0.003], [p, y + 0.035 - i * 0.008, d + 0.003]], [0, 0, 1]); k.uvMap = um; } else box(s - w / 2, s + w / 2, y, y + 0.03 - i * 0.007, [v * 0.8, v * 0.86, v * 0.78]); }
    // against the glass
    const g = (i: number): V3 => { const q = GOODS[Math.floor(((R[10] * 7.3 + i * 0.618) % 1) * GOODS.length)], v = 0.34 + ((R[11] + i * 0.37) % 1) * 0.42, m = (q[0] + q[1] + q[2]) / 3; return [(q[0] * 0.7 + m * 0.3) * v, (q[1] * 0.7 + m * 0.3) * v, (q[2] * 0.7 + m * 0.3) * v]; }, x = a + (b - a) * R[9] * 0.5;
    if (R[10] < 0.2) { let y = foot; for (let i = 0; i < 2 + Math.floor(R[11] * 3); i++) { const h = H * (0.07 + ((R[11] * 5 + i * 0.4) % 1) * 0.05), w = W * (0.3 + ((R[9] * 3 + i * 0.7) % 1) * 0.22); if (y + h > edge) break; box(x + i * 0.02, x + w, y, y + h - 0.008, g(0), 0.006); box(x + w * 0.4, x + w * 0.52, y, y + h - 0.008, [0.3, 0.25, 0.16], 0.008); y += h; } } // cartons, taped
    else if (R[10] < 0.38) for (let i = 0; i < 7; i++) { const w = W * 0.075, h = H * (0.2 + ((R[11] * 9 + i * 0.618) % 1) * 0.12), s = a + (b - a) * 0.04 + i * w * 1.12 + (R[9] > 0.5 ? W * 0.32 : 0); if (foot + h < edge) box(s, s + w, foot, foot + h, g(i), 0.006); } // bolts of cloth on end
    else if (R[10] < 0.54) { const y = y0 + H * 0.4; if (y < edge) { box(a, b, y, y + 0.018, [0.2, 0.2, 0.2], 0.006); for (let i = 0; i < 8; i++) { const w = W * 0.09, s = a + (b - a) * (0.03 + i * 0.12), h = H * (0.2 + ((R[11] * 7 + i * 0.37) % 1) * 0.1); flat([[s + w * 0.05, y - h], [s + w * 0.98, y - h], [s + w * 0.72, y - 0.01], [s + w * 0.3, y - 0.01]], g(i), 0.007); } } } // a rail of dresses
    else if (R[10] < 0.62) box(x, x + W * 0.32, foot, foot + H * 0.27, [0.05, 0.06, 0.055], 0.006); // a cabinet's back
  }
  if (!drop) return; // the shade, in the two sashes: brighter where it has faded, a hem at its foot, a cord
  for (const [lo, hi] of l === 2 ? [[foot, top]] : [[foot, rail - 0.035], [rail + 0.035, top]]) { const e0 = Math.max(lo, edge - tilt), e1 = Math.max(lo, edge + tilt); if (Math.min(hi - e0, hi - e1) < 0.03) continue; const n = l ? 1 : 3; for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, y = (s: number) => e0 + ((e1 - e0) * (s - a)) / (b - a), v = f * (1 + 0.09 * Math.sin(i * 2.4 + R[1] * 9)); flat([[p, y(p)], [q, y(q)], [q, hi], [p, hi]], [c[0] * v, c[1] * v, c[2] * v], 0.009); }
    if (l < 2 && e0 > lo + 0.01) { flat([[a, e0], [b, e1], [b, e1 + 0.035], [a, e0 + 0.035]], [c[0] * f * 0.6, c[1] * f * 0.6, c[2] * f * 0.6], 0.011); if (!l) { const m = (a + b) / 2, y = (e0 + e1) / 2; box(m - 0.004, m + 0.004, y - 0.16, y, [0.5, 0.47, 0.4], 0.011); box(m - 0.018, m + 0.018, y - 0.195, y - 0.16, [0.5, 0.47, 0.4], 0.011); } } }
};
