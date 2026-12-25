/**
 * Loew's State building, W 45th to 46th Street, 1921 (timessq.json 'state': color photographs of 1973, 1974 and the winter of 1976; the corner in the
 * 1980s). On the lower part, over a two-storey foot, engaged columns three storeys high stand between the windows on Broadway and round the corner of
 * W 45th Street, a bracketed ledge under them and a deep cornice over them. Where each column stands is by eye; the wall and its windows are houses.ts's.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { begin, paint } from '../herald/mercys';
import type { P2, V3 } from '../midtown42/theater';

const M: MatKey = 'limestone_smooth', STONE: V3 = [0.8, 0.77, 0.71], FOOT = 9.7, HEAD = 22.6, TOP = 32;
const FACES: [P2, P2][] = [[[-594.7, -1863.6], [-594.7, -1803]], [[-594.7, -1803], [-557, -1803]]];
export const stateColumns = (base: BuildingSpec): BuildingSpec => ({ id: 'ts_state_columns', name: "Loew's State building, columns", address: base.address, gameId: base.gameId, bbox: base.bbox, seat: base.seat, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0, faces: [],
  build: (k, oy, lod, t) => FACES.forEach(([a, b], fi) => { begin(k, lod, t, 1921 + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; paint(STONE, 0.9);
    // the ledge the columns stand on, on brackets
    k.box(M, -0.6, L + 0.6, FOOT - 1.1, FOOT - 0.5, 0, 0.75, ['back'], 1, 0.6); k.box(M, -0.8, L + 0.8, FOOT - 0.5, FOOT, 0, 1.05, ['back'], 1, 0.7);
    const n = Math.round((L - 5) / 6.1), w = (L - 5) / n; if (lod < 2) { const m = n * 5; paint(STONE, 0.8); for (let i = 0; i <= m; i++) { const s = 1 + ((L - 2) * i) / m; k.box(M, s - 0.17, s + 0.17, FOOT - 1.75, FOOT - 1.1, 0, 0.6, ['back', 'top'], 1, 0.7); } }
    // broad piers at both ends, columns between them: a block, the shaft a little narrower at the top, a flared head
    for (const s of [1.25, L - 1.25]) { paint(STONE, 0.95); k.box(M, s - 1.25, s + 1.25, FOOT, HEAD, 0, 0.55, ['back', 'bottom'], 1, 0.92); }
    for (let i = 0; i <= n; i++) { const s = 2.5 + i * w, r = 0.82; if (i === 0 || i === n) continue; paint(STONE, 1); k.box(M, s - 1.0, s + 1.0, FOOT, FOOT + 0.45, 0, 1.0, ['back', 'bottom'], 1, 0.85); k.cyl(M, s, 0.12, FOOT + 0.45, lod === 2 ? HEAD - 0.45 : HEAD - 1.5, r, r * 0.86, lod === 2 ? 6 : lod ? 10 : 18); if (lod < 2) k.cyl(M, s, 0.12, HEAD - 1.5, HEAD - 0.45, r * 0.86, r * 1.2, lod ? 10 : 18); k.box(M, s - 1.0, s + 1.0, HEAD - 0.45, HEAD, 0, 1.05, ['back'], 1, 0.7); }
    // what they carry, and the cornice closing the lower part of the house
    paint(STONE, 0.95); k.box(M, -0.55, L + 0.55, HEAD, HEAD + 1.5, 0, 0.75, ['back'], 1, 0.8); k.box(M, -1.1, L + 1.1, HEAD + 1.5, HEAD + 2.1, 0, 1.45, ['back'], 1, 0.6);
    if (lod < 2) { const m = Math.round(L / 1.05); paint(STONE, 0.85); for (let i = 0; i <= m; i++) { const s = 0.2 + ((L - 0.4) * i) / m; k.box(M, s - 0.2, s + 0.2, HEAD + 1.05, HEAD + 1.5, 0.75, 1.25, ['back', 'top']); } }
    paint(STONE, 0.92); k.box(M, -0.9, L + 0.9, TOP - 0.9, TOP - 0.2, 0, 1.15, ['back'], 1, 0.65);
    k.resetState(); }) });
