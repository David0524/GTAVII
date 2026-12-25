/**
 * 1514-1530 Broadway, Times Square (docs/research/buildings/997.json; photograph of the 1980s: 80snyc.bdon.org/photos/1/00997/0001.jpg): a low block of 1938
 * from W 44th to W 45th Street, shops under a dark sign band, above them a wall of cream upright panels with the clothier's name in large dark letters on
 * both streets, a deep dark band and a thin blue line over it, roof signs on top. The store closed in 1977, so it was open in 1974; that the panels were the
 * same then is likely, not proven. BLAND is my stand-in for its name until narrative gives one.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { even, runs } from './deuce';
import { single } from './eighth';
import { ink } from './lettering';
import { glow, TUBE, type Lod, type P2, type V3 } from './theater';

const R: MatKey = 'roofkit', H = 18.7, G = 5, P0 = 6.1, P1 = 13.9, CREAM: V3 = [0.5, 0.43, 0.29], DARK: V3 = [0.03, 0.03, 0.034];
/** [from, to, doors: along the face, kind; the name's place along the face and its height; `plain`: the short corner pieces] */
const FACES: { a: P2; b: P2; doors: P2[]; name?: [number, number]; small?: [string, number][] }[] = [
  { a: [-519.09, -1784.89], b: [-587.51, -1784.9], doors: [[1.45, 0], [58.67, 15], [49.86, 2], [45.68, 14], [39.18, 21], [32.68, 15], [28.52, 12], [19.69, 2], [13.19, 4], [6.69, 2]], small: [["MEN'S WEAR", 58]] },
  { a: [-587.51, -1784.9], b: [-589.91, -1781.75], doors: [] },
  { a: [-589.91, -1781.75], b: [-581.91, -1733.76], doors: [[44.6, 9], [36.49, 2], [31.51, 7], [17.15, 8], [9.04, 12], [7.19, 11]], name: [40.6, 2.9] },
  { a: [-581.91, -1733.76], b: [-573.86, -1723.95], doors: [[11.77, 1]] },
  { a: [-573.86, -1723.95], b: [-523.95, -1723.94], doors: [[48.99, 1], [37.43, 8], [25.88, 4], [20.8, 1], [12.48, 2]], name: [9, 2.2], small: [['TWO PAIRS OF PANTS', 24], ['ONE REGRET', 38]] },
  { a: [-513.39, -1784.89], b: [-519.09, -1784.89], doors: [[2.58, 4]] },
];
function wall(k: Kit, t: FacadeTools, F: (typeof FACES)[number], len: number, lod: Lod) {
  const n = Math.max(1, Math.round(len / 5)), e = Array.from({ length: n + 1 }, (_, i) => 0.35 + ((len - 0.7) * i) / n);
  if (len > 4.5) { t.shopFloor(k, len, e, G, 'brick_paint', e.slice(1).map((b, i) => { const d = F.doors.find((q) => q[0] >= e[i] && q[0] < b); return { unit: null, door: d ? { s: Math.min(b - 0.85, Math.max(e[i] + 0.85, d[0])), w: 0.95, h: 2.25 } : null, kindId: d?.[1] ?? 14 }; }), false, 0.6, 0, null); k.resetState(); paint(null, 0.8); k.wall('brick_paint', 0, 0.13, -1.2, G); k.wall('brick_paint', len - 0.13, len, -1.2, G); }
  else { paint([0.05, 0.05, 0.05], 1); k.wall(R, 0, len, -1.2, G); }
  paint(DARK, 1); k.wall(R, 0, len, G, P0, 0); if (lod < 2) { paint([0.4, 0.4, 0.38], 1); k.box(R, -0.01, len + 0.01, P0 - 0.14, P0, 0, 0.16, ['back'], 1, 0.8); }
  // the panels: folded sheet, a rib between each two, a shade apart from one another
  const m = Math.max(1, Math.round(len / 1.25)), w = len / m; for (let i = 0; i < m; i++) { const v = 0.9 + rnd() * 0.16; paint([CREAM[0] * v, CREAM[1] * v, CREAM[2] * v], 1); k.wall(R, i * w, (i + 1) * w, P0, P1, 0); if (lod < 2) { paint([CREAM[0] * 0.62, CREAM[1] * 0.6, CREAM[2] * 0.55], 1); k.box(R, i * w - 0.05, i * w + 0.05, P0, P1, 0, 0.1, ['back', 'top', 'bottom'], 1, 0.8); } }
  if (lod < 2) runs(k, even(0, len, Math.max(1, Math.round(len / 5))).map((s): P2 => [s - 1.6, s + 1.6]), P1, 3.4, 0.6, lod);
  paint([0.04, 0.2, 0.36], 1); k.box(R, -0.01, len + 0.01, P1, P1 + 0.22, 0, 0.14, ['back'], 1, 0.9); paint(DARK, 1); k.box(R, -0.02, len + 0.02, P1 + 0.22, H, -0.4, 0.34, ['back'], 1, 0.9); if (lod < 2) { paint([0.07, 0.07, 0.075], 1); for (let s = 2.4; s < len - 1; s += 2.4) k.wall(R, s - 0.02, s + 0.02, P1 + 0.3, H, 0.345); }
  if (F.name) { const [s, h] = F.name, y = P0 + (P1 - P0 - h) / 2, L = h * 4.6; if (lod === 2) { paint([0.05, 0.035, 0.03], 1); for (const q of even(s - L / 2, s + L / 2, 5)) k.wall(R, q - h * 0.3, q + h * 0.3, y, y + h, 0.14); } else [...'BLAND'].forEach((q, i) => { const c = s + ((i - 2) * L) / 5; ink(k, q, c, y, 0.24, h, h, { face: 'gothic', ink: [0.05, 0.03, 0.028], shade: [CREAM[0] * 0.45, CREAM[1] * 0.42, CREAM[2] * 0.4] }, lod); }); glow(k, [s, y + h / 2, 0.3], [L / 2, 0, 0], [0, h / 2, 0], [0, 0, 1], TUBE.gold, 0.25); }
  for (const [text, s] of F.small ?? []) if (lod < 2) ink(k, text, s, P0 + 2.9, 0.2, 1.5, 14, { face: 'gothic', ink: [0.32, 0.05, 0.03] }, lod);
}
const pts = FACES.slice(0, 5).flatMap((f) => [f.a, f.b]);
export const CLOTHIER: BuildingSpec = { ...single('row1440', "Bland's, the clothier", '1514 Broadway', 1440, H, [-589.91, -513.39, -1784.9, -1723.94], pts, {}), faces: FACES.map(({ a, b }) => ({ a, b, kind: 'street' as const })), lots: [{ a: [-513.31, -1754.17], b: [-513.39, -1784.89], from: 4.7 }],
  build: (k, oy, lod, t) => { FACES.forEach((F, i) => { begin(k, lod, t, 1440 + i); const { fr, L } = t.frameFor(F.a, F.b, oy); k.f = fr; wall(k, t, F, L, lod); k.resetState(); }); },
  proxy: (k, oy, t) => { for (const F of FACES) { const { fr, L } = t.frameFor(F.a, F.b, oy); k.f = fr; k.wall('shadow', 0, L, -1, H, -0.1); } } };
