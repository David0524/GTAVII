/** 1500 Broadway's low floors, W 43rd to W 44th Street (research 2, TIMES_SQUARE_46_48.md: color photograph of 1978, the house was new in 1972): over the shops
 *  about five floors as one black wall, close upright ribs with dark glass between them, no signs. The tower above is ../midtown42/modern.ts's. */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import type { P2, V3 } from '../midtown42/theater';

const R: MatKey = 'roofkit', BLACK: V3 = [0.022, 0.022, 0.024], Y0 = 5.4, Y1 = 24.5, FLOORS = 5;
const FACES: [P2, P2][] = [[[-562.3, -1643.7], [-528, -1643.9]], [[-536.9, -1705.4], [-576.6, -1705.3]], [[-576.6, -1705.3], [-562.3, -1643.7]]];
export const foot1500 = (base: BuildingSpec): BuildingSpec => ({ id: 'ts_1500_foot', name: '1500 Broadway, low floors', address: base.address, gameId: base.gameId, bbox: base.bbox, seat: base.seat, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: Y1, reveal: 0, faces: [],
  build: (k, oy, lod, t) => FACES.forEach(([a, b], fi) => { begin(k, lod, t, 1972 + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const fh = (Y1 - Y0 - 1) / FLOORS, seg = Math.max(1, Math.round(L / 5));
    for (let f = 0; f < FLOORS; f++) { const y = Y0 + f * fh; paint(BLACK, 1); k.wall(R, 0, L, y, y + fh * 0.3, 0.3); const late = rnd() < 0.3 ? 0.5 : 0.12; for (let i = 0; i < seg; i++) { const s0 = (i * L) / seg, s1 = ((i + 1) * L) / seg, c = (s0 + s1) / 2; k.rgb = t.glassRGB(rnd() < late, rnd(), (s1 - s0) / 2, 99, fh * 0.7); k.uvMap = (s, v) => [s - c, v - y - fh * 0.3]; k.wall('glass', s0, s1, y + fh * 0.3, y + fh, 0.3); k.rgb = null; k.uvMap = null; } }
    paint(BLACK, 1.4); k.box(R, 0, L, Y1 - 1, Y1, 0, 0.62, ['back'], 1, 0.8); k.box(R, 0, L, Y0 - 0.2, Y0 + 0.15, 0, 0.62, ['back'], 1, 0.8); const step = lod === 2 ? 2.4 : 0.8, n = Math.round(L / step), w = lod === 2 ? 0.34 : 0.13; for (let i = 0; i <= n; i++) { const s = Math.min(L - w, Math.max(w, (i * L) / n)); paint(BLACK, 1.2 + rnd() * 0.3); k.box(R, s - w, s + w, Y0, Y1 - 1, 0.3, 0.6, ['back', 'top', 'bottom'], 1, 0.9); } k.resetState(); }) });
