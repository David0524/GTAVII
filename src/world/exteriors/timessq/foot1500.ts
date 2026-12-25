/** Two office houses of 1970 to 1972 at the sidewalk.
 *  1515 Broadway's low front, W 44th to W 45th: a wall of glass between slender black uprights from the shops to the roof, no boards (color photographs of 1972
 *  and 1975, timessq.json 'b1515').
 *  1500 Broadway's low floors, W 43rd to W 44th Street (research 2, TIMES_SQUARE_46_48.md: color photograph of 1978, the house was new in 1972): over the shops
 *  about five floors as one black wall, close upright ribs with dark glass between them, no signs. The tower above is ../midtown42/modern.ts's. */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import type { P2, V3 } from '../midtown42/theater';

const R: MatKey = 'roofkit', BLACK: V3 = [0.022, 0.022, 0.024];
interface Ribs { id: string; seed: number; faces: [P2, P2][]; y0: number; y1: number; floors: number; /** between two uprights, m */ step: number; w: number; /** the dark band at each floor, share of its height */ band: number; lit: number; out: number }
const ribs = (base: BuildingSpec, Q: Ribs): BuildingSpec => ({ id: Q.id, name: `${base.name}, street front`, address: base.address, gameId: base.gameId, bbox: base.bbox, seat: base.seat, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: Q.y1, reveal: 0, faces: [],
  build: (k, oy, lod, t) => Q.faces.forEach(([a, b], fi) => { begin(k, lod, t, Q.seed + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const { y0, y1 } = Q, D = Q.out, fh = (y1 - y0 - 1) / Q.floors, seg = Math.max(1, Math.round(L / (lod === 2 ? 8 : 5)));
    for (let f = 0; f < Q.floors; f++) { const y = y0 + f * fh, g = y + fh * Q.band; paint(BLACK, 1); k.wall(R, 0, L, y, g, D); const late = rnd() < 0.35 ? Q.lit * 2.4 : Q.lit; for (let i = 0; i < seg; i++) { const s0 = (i * L) / seg, s1 = ((i + 1) * L) / seg, c = (s0 + s1) / 2; k.rgb = t.glassRGB(rnd() < late, rnd(), (s1 - s0) / 2, 99, y + fh - g); k.uvMap = (s, v) => [s - c, v - g]; k.wall('glass', s0, s1, g, y + fh, D); k.rgb = null; k.uvMap = null; } }
    paint(BLACK, 1.4); k.box(R, 0, L, y1 - 1, y1, 0, D + 0.32, ['back'], 1, 0.8); k.box(R, 0, L, y0 - 0.2, y0 + 0.15, 0, D + 0.32, ['back'], 1, 0.8); const step = lod === 2 ? Math.max(4, Q.step * 3) : Q.step, n = Math.round(L / step), w = lod === 2 ? Q.w * 2.4 : Q.w; for (let i = 0; i <= n; i++) { const s = Math.min(L - w, Math.max(w, (i * L) / n)); paint(BLACK, 1.2 + rnd() * 0.3); k.box(R, s - w, s + w, y0, y1 - 1, D, D + 0.3, ['back', 'top', 'bottom'], 1, 0.9); } k.resetState(); }) });
export const foot1500 = (base: BuildingSpec) => ribs(base, { id: 'ts_1500_foot', seed: 1972, faces: [[[-562.3, -1643.7], [-528, -1643.9]], [[-536.9, -1705.4], [-576.6, -1705.3]], [[-576.6, -1705.3], [-562.3, -1643.7]]], y0: 5.4, y1: 24.5, floors: 5, step: 0.8, w: 0.13, band: 0.3, lit: 0.12, out: 0.3 });
export const front1515 = (base: BuildingSpec) => ribs(base, { id: 'ts_1515_front', seed: 1515, faces: [[[-624.3, -1721.9], [-624.3, -1784.3]]], y0: 5.4, y1: 26.4, floors: 4, step: 2.6, w: 0.09, band: 0.12, lit: 0.3, out: 0.3 });
