/**
 * The deep cornices of the 1890s to 1920s, which close a building against the sky: a molded band, brackets under a slab that stands 0.8 to 2 m out, a curved lip,
 * on some a balustrade over it. And the giant arches two storeys high that go under them. After the Park Service's photographs of the Flatiron, 1979.
 */
import type { Kit, MatKey } from './kit';
export interface DeepCornice { /** between bracket centers, m */ pitch?: number; /** a balustrade this high on the lip, a pedestal every `bay` m */ rail?: number; bay?: number }
/** `y` its foot, `h` its height without the balustrade; `e0`, `e1` how much farther the lip runs than the wall at either end (a miter) */
export function deepCornice(k: Kit, L: number, y: number, h: number, proj: number, e0: number, e1: number, M: MatKey, o: DeepCornice, lod: 0 | 1 | 2, short = false) {
  const at = (q: number) => y + h * q, part = (q: number): [number, number] => [-e0 * q, L + e1 * q], slab0 = at(0.6), slab1 = at(0.78), [a, b] = part(1), [f0, f1] = part(0.12 / proj);
  k.grime = 0.85; k.box(M, f0, f1, y, at(0.13), 0, 0.12, ['back'], 1, 0.6); k.grime = 0.72; k.wall(M, 0, L, at(0.13), slab0, 0.02, [0.8, 0.8, 0.5, 0.5]);
  // the slab, its underside in its own shade, the lip
  k.grime = 0.95; k.box(M, a, b, slab0, slab1, 0, proj, ['back', 'bottom'], 1, 0.8); k.poly(M, [[0, slab0, 0], [L, slab0, 0], [b, slab0, proj], [a, slab0, proj]], [0, -1, 0], [0.3, 0.3, 0.42, 0.42]);
  const lip = 0.16 * proj, x0 = -e0 * (1 + lip / proj), x1 = L + e1 * (1 + lip / proj);
  k.grime = 0.9; k.poly(M, [[a, slab1, proj], [b, slab1, proj], [x1, at(1), proj + lip], [x0, at(1), proj + lip]], [0, -0.35, 0.94]); k.grime = 0.8; k.poly(M, [[x0, at(1), proj + lip], [x1, at(1), proj + lip], [L, at(1), 0], [0, at(1), 0]], [0, 1, 0]);
  if (lod < 2) {
    const n = short ? 1 : Math.max(1, Math.round(L / (o.pitch ?? 1.15))), w = short ? Math.min(0.26, L * 0.5) : 0.34;
    for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n; k.grime = 0.72; k.box(M, s - w / 2, s + w / 2, at(0.42), slab0, 0.02, proj * 0.82, ['back', 'top'], 0.9, 0.5); k.box(M, s - w / 2, s + w / 2, at(0.2), at(0.42), 0.02, proj * 0.36, ['back', 'top'], 0.8, 0.55); }
    if (!short) for (let s = 0.2; s < L - 0.2; s += lod ? 0.8 : 0.4) { k.grime = 0.85; k.box(M, s, s + (lod ? 0.4 : 0.2), at(0.145), at(0.2), 0.02, 0.16, ['back', 'top'], 1, 0.6); } // dentils
  }
  if (o.rail) {
    const d1 = proj * 0.86, d0 = d1 - 0.42, t = at(1), H = o.rail, q0 = -e0 * (d1 / proj), q1 = L + e1 * (d1 / proj), N = short ? 0 : Math.max(1, Math.round(L / (o.bay ?? 5)));
    k.grime = 0.92; k.box(M, q0, q1, t, t + H * 0.2, d0, d1, ['bottom'], 1, 0.8); k.box(M, q0, q1, t + H * 0.8, t + H, d0 - 0.04, d1 + 0.05, [], 1, 0.7);
    if (short) k.box(M, q0, q1, t + H * 0.2, t + H * 0.8, d0 + 0.04, d1 - 0.04, ['top', 'bottom'], 0.95, 0.85);
    else {
      for (let i = 0; i <= N; i++) { const s = Math.min(q1 - 0.5, Math.max(q0 + 0.5, q0 + ((q1 - q0) * i) / N)); k.box(M, s - 0.5, s + 0.5, t + H * 0.2, t + H + 0.06, d0 - 0.06, d1 + 0.08, ['bottom'], 1, 0.85); }
      if (lod === 2) { k.grime = 0.5; k.wall(M, q0, q1, t + H * 0.2, t + H * 0.8, (d0 + d1) / 2); } // (from afar the balusters are a gray band)
      else for (let i = 0; i < N; i++) { const s0 = q0 + ((q1 - q0) * i) / N + 0.6, s1 = q0 + ((q1 - q0) * (i + 1)) / N - 0.6, c = Math.max(1, Math.round((s1 - s0) / 0.4)); for (let j = 0; j < c; j++) { const s = s0 + ((j + 0.5) * (s1 - s0)) / c; k.grime = 0.85; k.box(M, s - 0.1, s + 0.1, t + H * 0.2, t + H * 0.8, d1 - 0.3, d1 - 0.1, ['top', 'bottom', ...(lod ? ['back'] : [])], 0.9, 0.75); } }
    }
  }
  k.grime = 1;
}
/** between giant arches: a pilaster with a capital, a round medallion and a cartouche under it. `s` its middle, `w` its width */
export function giantPier(k: Kit, s: number, w: number, y0: number, y1: number, M: MatKey, lod: 0 | 1 | 2) {
  const H = y1 - y0, d = 0.24; k.grime = 0.95; k.box(M, s - w / 2, s + w / 2, y0, y1, 0, d, ['back', 'top', 'bottom'], 1, 0.85); if (lod === 2) return;
  k.grime = 0.9; k.box(M, s - w / 2 - 0.1, s + w / 2 + 0.1, y1 - H * 0.07, y1, 0, d + 0.12, ['back', 'top'], 1, 0.5); k.box(M, s - w / 2 - 0.06, s + w / 2 + 0.06, y0, y0 + H * 0.05, 0, d + 0.08, ['back', 'bottom'], 1, 0.7);
  k.grime = 0.8; k.lathe(M, [s, y0 + H * 0.66, d], [0, 0, 1], [[w * 0.36, 0], [w * 0.36, 0.07], [w * 0.27, 0.1], [w * 0.24, 0.05], [w * 0.1, 0.12]], lod ? 10 : 16, [false, true]);
  k.box(M, s - w * 0.26, s + w * 0.26, y0 + H * 0.2, y0 + H * 0.46, d, d + 0.08, ['back'], 0.95, 0.6); k.box(M, s - w * 0.14, s + w * 0.14, y0 + H * 0.12, y0 + H * 0.2, d, d + 0.06, ['back'], 0.9, 0.6);
}
/** the metalwork of a giant arch: two mullions and a dark panel where the floor between its two storeys is */
export function giantSash(k: Kit, s0: number, s1: number, y0: number, spring: number, d: number, lod: 0 | 1 | 2) {
  const w = s1 - s0, m = (y0 + spring) / 2 + 0.35, r = w / 2; k.col = [0.05, 0.05, 0.048]; k.grime = 0.95;
  k.wall('paint', s0, s1, m - 0.55, m + 0.55, d); k.wall('paint', s0, s1, spring - 0.09, spring + 0.09, d + 0.01);
  for (const q of [1 / 3, 2 / 3]) { const s = s0 + w * q, h = spring + Math.sqrt(Math.max(0, r * r - (s - (s0 + r)) ** 2)) - 0.02; if (lod < 2) k.box('paint', s - 0.06, s + 0.06, y0, h, d - 0.02, d + 0.05, ['back', 'top', 'bottom']); else k.wall('paint', s - 0.06, s + 0.06, y0, h, d + 0.01); }
  k.col = null; k.grime = 1;
}
