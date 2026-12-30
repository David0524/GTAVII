/**
 * 1514-1530 Broadway, Times Square, after two color photographs from W 44th Street, one in the sun of autumn 1974, one on a gray day of 1975 (vintag.es, 'Times
 * Square, 1974' and '1975'; docs/research/buildings/997.json, confidence A): a low block of 1938 from W 44th to W 45th Street, shops under a pale sign band,
 * above them windowless tan panels between thin dark red uprights, a band of turquoise enamel along their foot and their head; the north end on Broadway,
 * over the movie house, is a wall of its own in dark red-brown; over all of it a dark band the length of the block for the running lamps. The signs on it
 * are timessq/signs.ts. The cream panels of the 1980s came later.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { even, runs } from './deuce';
import { single } from './eighth';
import { ink, neon } from './lettering';
import { glow, TUBE, type Lod, type P2, type V3 } from './theater';

const R: MatKey = 'roofkit', H = 18.7, G = 5, P0 = 6.1, P1 = 13.9, TAN: V3 = [0.33, 0.225, 0.125], OX: V3 = [0.075, 0.04, 0.034], TURQUOISE: V3 = [0.055, 0.32, 0.4], PALE: V3 = [0.4, 0.365, 0.36], NORTH = 18.6, DARK: V3 = [0.03, 0.03, 0.034];
/** [from, to, doors: along the face, kind; the name's place along the face and its height; `plain`: the short corner pieces] */
const FACES: { a: P2; b: P2; doors: P2[]; north?: boolean; /** what stands in each bay (interiors' numbers): the movie lobby, the five-and-ten under white tubes, cameras, the clothier */ shops?: number[]; name?: [number, number]; small?: [string, number][] }[] = [
  { a: [-519.09, -1784.89], b: [-587.51, -1784.9], doors: [[1.45, 0], [58.67, 15], [49.86, 2], [45.68, 14], [39.18, 21], [32.68, 15], [28.52, 12], [19.69, 2], [13.19, 4], [6.69, 2]], small: [["MEN'S WEAR", 58]] },
  { a: [-587.51, -1784.9], b: [-589.91, -1781.75], doors: [] },
  { a: [-589.91, -1781.75], b: [-581.91, -1733.76], doors: [[44.6, 9], [36.49, 2], [31.51, 7], [17.15, 8], [9.04, 12], [7.19, 11]], north: true, shops: [23, 13, 13, 13, 23, 23, 23, 22, 5, 5] },
  { a: [-581.91, -1733.76], b: [-573.86, -1723.95], doors: [[11.77, 1]] },
  { a: [-573.86, -1723.95], b: [-523.95, -1723.94], doors: [[48.99, 1], [37.43, 8], [25.88, 4], [20.8, 1], [12.48, 2]], name: [9, 2.6], small: [['TWO PAIRS OF PANTS', 24], ['ONE REGRET', 38]] },
  { a: [-513.39, -1784.89], b: [-519.09, -1784.89], doors: [[2.58, 4]] },
];
function wall(k: Kit, t: FacadeTools, F: (typeof FACES)[number], len: number, lod: Lod) {
  const n = Math.max(1, Math.round(len / 5)), e = Array.from({ length: n + 1 }, (_, i) => 0.35 + ((len - 0.7) * i) / n);
  if (len > 4.5) { t.shopFloor(k, len, e, G, 'brick_paint', e.slice(1).map((b, i) => { const d = F.doors.find((q) => q[0] >= e[i] && q[0] < b); return { unit: null, door: d ? { s: Math.min(b - 0.85, Math.max(e[i] + 0.85, d[0])), w: 0.95, h: 2.25 } : null, kindId: F.shops ? F.shops[Math.min(i, F.shops.length - 1)] : d?.[1] || [5, 23, 7, 21, 6][(i * 3 + F.doors.length) % 5] }; }), false, 0.6, 0, null); k.resetState(); paint(null, 0.8); k.wall('brick_paint', 0, 0.13, -1.2, G); k.wall('brick_paint', len - 0.13, len, -1.2, G); }
  else { paint([0.05, 0.05, 0.05], 1); k.wall(R, 0, len, -1.2, G); }
  paint(PALE, 1); k.wall(R, 0, len, G, P0, 0); if (lod < 2) { paint([0.4, 0.4, 0.38], 1); k.box(R, -0.01, len + 0.01, P0 - 0.14, P0, 0, 0.16, ['back'], 1, 0.8); }
  // the skin: panels a shade apart from one another, a thin upright between each two, enamel along foot and head; the movie house's own wall has neither
  const own = F.north ? NORTH : 0, m = Math.max(1, Math.round((len - own) / 2.4)), w = (len - own) / m; if (own) { paint(OX, 1); k.wall(R, 0, own, P0, P1, 0); if (lod < 2) { paint([0.05, 0.028, 0.025], 1); k.box(R, own - 0.12, own, P0, P1, 0, 0.1, ['back', 'top', 'bottom'], 1, 0.8); for (let i = 1; i < 6; i++) k.wall(R, (own * i) / 6 - 0.015, (own * i) / 6 + 0.015, P0, P1, 0.008); } }
  for (let i = 0; i < m; i++) { const v = 0.93 + rnd() * 0.12, x = own + i * w; paint([TAN[0] * v, TAN[1] * v, TAN[2] * v], 1); k.wall(R, x, x + w, P0, P1, 0); if (lod < 2) { if (i) { paint([0.2, 0.035, 0.028], 1); k.box(R, x - 0.03, x + 0.03, P0, P1, 0, 0.05, ['back', 'top', 'bottom'], 1, 0.9); } paint([TAN[0] * 0.72, TAN[1] * 0.7, TAN[2] * 0.68], 1); k.wall(R, x, x + w, P0 + 3.9, P0 + 3.92, 0.006); } }
  paint(TURQUOISE, 1); for (const y of [P0, P1 - 0.55]) if (lod < 2) k.box(R, own + (own ? 0 : -0.01), len + 0.01, y, y + 0.55, 0, 0.06, ['back'], 1, 0.9); else k.wall(R, own, len, y, y + 0.55, 0.04);
  // short lengths of turquoise tube along both bands, a third of them dead, one of them white
  if (lod < 2) { k.uvMap = () => [0, 0]; for (const y of [P0 + 0.62, P1 - 0.62]) for (let i = 0, n = Math.round((len - own) / 1.8); i < n; i++) { const q = rnd(), x = own + ((len - own) * i) / n; paint(q < 0.33 ? [0.05, 0.07, 0.07] : q > 0.985 ? [1.2, 1.15, 1.05] : [0.1, 0.85, 0.8], 1); k.wall('globe', x + 0.06, x + (len - own) / n - 0.06, y - 0.025, y + 0.025, 0.09); } k.uvMap = null; }
  if (lod < 2) runs(k, even(0, len, Math.max(1, Math.round(len / 5))).map((s): P2 => [s - 1.6, s + 1.6]), P1, 3.4, 0.6, lod);
  paint(DARK, 1); k.box(R, -0.02, len + 0.02, P1, H, -0.4, 0.34, ['back'], 1, 0.9); if (lod < 2) { paint([0.07, 0.07, 0.075], 1); for (let s = 2.4; s < len - 1; s += 2.4) k.wall(R, s - 0.02, s + 0.02, P1 + 0.05, H, 0.345); }
  if (F.name) { const [s, h] = F.name, y = P0 + (P1 - P0 - h) / 2, L = h * 4.6; if (lod === 2) { paint([0.05, 0.035, 0.03], 1); for (const q of even(s - L / 2, s + L / 2, 5)) k.wall(R, q - h * 0.3, q + h * 0.3, y, y + h, 0.14); } else neon(k, 'BLAND', s, y, 0.3, h, L + 2, 'gothic', [1.5, 0.12, 0.05], lod, 0.16); glow(k, [s, y + h / 2, 0.3], [L / 2, 0, 0], [0, h / 2, 0], [0, 0, 1], TUBE.red, 0.9); }
  for (const [text, s] of F.small ?? []) if (lod < 2) ink(k, text, s, P0 + 2.9, 0.2, 1.5, 14, { face: 'gothic', ink: [0.3, 0.03, 0.025] }, lod);
}
const pts = FACES.slice(0, 5).flatMap((f) => [f.a, f.b]);
export const CLOTHIER: BuildingSpec = { ...single('row1440', "Bland's, the clothier", '1514 Broadway', 1440, H, [-589.91, -513.39, -1784.9, -1723.94], pts, {}), faces: FACES.map(({ a, b }) => ({ a, b, kind: 'street' as const })), lots: [{ a: [-513.31, -1754.17], b: [-513.39, -1784.89], from: 4.7 }],
  build: (k, oy, lod, t) => { FACES.forEach((F, i) => { begin(k, lod, t, 1440 + i); const { fr, L } = t.frameFor(F.a, F.b, oy); k.f = fr; wall(k, t, F, L, lod); k.resetState(); }); },
  proxy: (k, oy, t) => { for (const F of FACES) { const { fr, L } = t.frameFor(F.a, F.b, oy); k.f = fr; k.wall('shadow', 0, L, -1, H, -0.1); } } };
