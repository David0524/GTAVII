/**
 * The closed footbridge over West 24th Street between the two toy buildings, 200 Fifth Avenue and 1107 Broadway, at the ninth storey (alteration 1132 of
 * 1968; docs/research 825). Outline from the city's footprints. Seen in the city's 1980s photograph only as a dark band with windows at the picture's edge:
 * the panels, the window rhythm and the beams under it are PLAUSIBLE.
 */
import type { BuildingSpec } from './facade';
type P2 = [number, number];
/** its long sides, wound so that each looks outward; the ends go into both buildings' walls */
const E0: P2 = [-66.9, -106.4], E1: P2 = [-66.9, -126.7], W1: P2 = [-72.9, -126.7], W0: P2 = [-72.9, -106.4];
const H = 3.9, DARK: [number, number, number] = [0.075, 0.07, 0.065], FRAME: [number, number, number] = [0.16, 0.155, 0.145];
export const FOOTBRIDGE: BuildingSpec = {
  id: 'bridge24', name: 'Toy Center footbridge', address: 'West 24th Street', gameId: 4354, bbox: [-73, -66.8, -126.7, -106.4], base: 32.9,
  floors: [{ kind: 'single', h: H }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0, faces: [], ownFar: true,
  build(k, oy, lod, t, part) {
    const far = lod === 2 || !!part, N = 7;
    for (const [a, b] of [[E0, E1], [W1, W0]] as [P2, P2][]) {
      const { fr, L } = t.frameFor(a, b, oy), bw = L / N; k.f = fr; k.resetState(0.95); k.col = DARK;
      k.wall('roofkit', 0, L, 0, 1.05, 0); k.wall('roofkit', 0, L, 2.95, H, 0);
      for (let i = 0; i < N; i++) { const c = (i + 0.5) * bw, w = bw / 2 - 0.09; k.rgb = t.glassRGB(false, ((i * 37 + (a === E0 ? 11 : 53)) % 97) / 97, w, 99, far ? 0 : 1.9); k.uvMap = (s, y) => [s - c, y - 1.05]; k.wall('glass', c - w, c + w, 1.05, 2.95, -0.08); k.rgb = null; k.uvMap = null; }
      k.col = FRAME;
      if (far) for (let i = 0; i <= N; i++) k.wall('roofkit', Math.max(0, i * bw - 0.09), Math.min(L, i * bw + 0.09), 1.05, 2.95, 0);
      else {
        for (let i = 0; i <= N; i++) k.box('roofkit', Math.max(0, i * bw - 0.09), Math.min(L, i * bw + 0.09), 0.1, H - 0.1, -0.1, 0.07, ['back', 'top', 'bottom'], 0.95, 0.7);
        for (const [y0, y1, d] of [[0, 0.32, 0.12], [1, 1.1, 0.09], [2.9, 3.0, 0.07], [H - 0.18, H, 0.14]]) k.box('roofkit', 0, L, y0, y1, -0.1, d, ['back', 'left', 'right'], 1, 0.75);
      }
    }
    k.resetState(0.8); k.col = [0.09, 0.09, 0.088]; k.worldPoly('roofkit', [[W0[0], oy + H, W0[1]], [E0[0], oy + H, E0[1]], [E1[0], oy + H, E1[1]], [W1[0], oy + H, W1[1]]], [0, 1, 0]);
    k.grime = 0.6; k.worldPoly('roofkit', [[W0[0], oy, W0[1]], [W1[0], oy, W1[1]], [E1[0], oy, E1[1]], [E0[0], oy, E0[1]]], [0, -1, 0]);
    if (!far) { // the two girders it rests on and the ribs between, seen from the street
      const { fr } = t.frameFor(E0, E1, oy); k.f = fr; k.col = [0.06, 0.058, 0.055]; const L = 20.3;
      for (const d of [-0.9, -5.1]) k.box('roofkit', 0, L, -0.42, 0, d - 0.12, d + 0.12, ['top', 'left', 'right'], 0.9, 0.6);
      for (let i = 1; i < 8; i++) k.box('roofkit', (i * L) / 8 - 0.06, (i * L) / 8 + 0.06, -0.2, 0, -5, -1, ['top', 'front', 'back'], 0.8, 0.6);
    }
    k.resetState();
  },
};
