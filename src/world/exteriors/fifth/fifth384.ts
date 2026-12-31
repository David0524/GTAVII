/**
 * 384 Fifth Avenue, west side, between 372-382 and the Gorham Building: a house of 1906 nine meters wide behind an all-glass front, six panes across, eight
 * floors of a tall pane over a short one in thin light metal, a black sign band two stories up over a record shop. After the city's 1980s tax photograph
 * (block 837, lot 45). Outline and 32.3 m from the city data. Assumed: that the glass was there in 1974 (it looks like the 1960s, but the records have an
 * alteration of 1984), the trade in 1974, the sign's words, colors (the photograph is small and washed out).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { P, begin, board, face, onGlass, paint, pane, pool, shop, sign } from './fifth277';
import { lend, wide } from './fifth292';
import { gloss, h1, masonry } from './masonry';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -37.4, XW = -68.0, ZS = -1033.25, ZN = -1042.2, TOP = 32.3, LOW = 6.3, N = 8, H = (TOP - 0.35 - LOW) / N;
const ALU: V3 = [0.4, 0.42, 0.41], BLACK: V3 = [0.022, 0.022, 0.024], PANEL: V3[] = [[0.1, 0.13, 0.14], [0.085, 0.115, 0.13], [0.12, 0.145, 0.15], [0.2, 0.21, 0.2]];
let K: Kit, L: Lod;
function front(len: number) {
  const a = 0.32, b = len - 0.32, D = L === 2 ? 0.012 : -0.06, w = (b - a) / 6, at = [1, 2, 3, 4, 5].map((i) => i / 6);
  paint([0.28, 0.28, 0.27], 0.9); for (const [p, q] of [[0, a], [b, len]]) K.box(P(), p, q, -0.8, TOP, -0.4, 0.05, ['back', 'top', 'bottom']);
  for (let f = 0; f < N; f++) { const y = LOW + f * H, m = y + H * 0.36; // the short row: glass painted on the back, no two panes quite alike, some changed since
    if (L === 2) { paint(PANEL[1], 1); K.wall('paint', a, b, y, m, 0.012); for (let i = 0; i < 3; i++) pane(a + i * 2 * w, a + (i + 1) * 2 * w, m, y + H, 0.012, 0.25); } else { for (let i = 0; i < 6; i++) { const h = h1(f * 7.3 + i * 3.1); paint(gloss(PANEL[h > 0.88 ? 3 : Math.floor(h * 3.4) % 3]), 0.8 + h1(f + i * 9.7) * 0.4); K.wall('sash', a + i * w, a + (i + 1) * w, y, m, D); } wide(a, b, m, y + H, at, ALU, D, 0.35); }
    if (L < 2) { paint(ALU, 1.05); K.box('bronze', a, b, y - 0.035, y + 0.035, D, D + 0.09, ['back', 'left', 'right']); } else { paint(ALU, 0.8); K.wall('paint', a, b, y - 0.05, y + 0.05, 0.02); } }
  if (L < 2) { paint(ALU, 1.1); for (let i = 0; i <= 6; i++) K.box('bronze', a + i * w - 0.03, a + i * w + 0.03, LOW, TOP - 0.35, D + 0.1, D + 0.15, ['bottom']); }
  paint([0.3, 0.31, 0.3], 1); K.box(P(), 0, len, TOP - 0.38, TOP + 0.05, -0.35, 0.1, [], 1.1, 0.7);
  // the sign band and the shop
  paint(BLACK, 1); K.box(P(), 0.05, len - 0.05, 3.5, LOW, L === 2 ? 0 : -0.3, 0.16, ['back'], 1.6, 0.9); shop(a, b, 3.5, len / 2 + 0.6, 7, BLACK, ALU); pool(a, b);
  if (L < 2) { board(0.05, len - 0.05, 3.5, LOW, 0.16, [0.34, 0.35, 0.34]); sign('SKIPS', len / 2, 4.95, 0.165, 0.82, [0.5, 0.52, 0.5], FEDERO, 0.05, 0.22, 'roofkit', [0.01, 0.01, 0.01], len - 2); sign('A LITTLE', len / 2, 3.85, 0.165, 0.7, [0.5, 0.52, 0.5], FEDERO, 0.05, 0.22, 'roofkit', [0.01, 0.01, 0.01], len - 3); onGlass('RECORDS · TAPES / SO DOES LIFE', 2, 2.3, 2.2); }
}
const S0: P2 = [X, ZS], S1: P2 = [X, ZN], B0: P2 = [XW, ZS], B1: P2 = [XW, ZN];
export const FIFTH384: BuildingSpec = {
  id: 'fifth384', name: '384 Fifth Avenue', address: '384 Fifth Avenue', gameId: 1441, bbox: [XW, X, ZN, ZS], collapse: 'faces', floors: [{ kind: 'single', h: TOP }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.2, ownSigns: true,
  cut: { ring: [-37.0, ZS + 0.03, -68.2, ZS + 0.15, -68.2, ZN - 0.05, -37.0, ZN - 0.05], h: 44 }, seat: [S0, S1, B1, B0], faces: [{ a: S0, b: S1, kind: 'street' }], ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; L = part ? 2 : lod; begin(k, t, L, oy, 384); lend(k, t, L); masonry(k, t, L);
    if (part) { const l = face(S0, S1), c: V3 = [0.14, 0.165, 0.175], F = farOnly(k, c); k.col = [0.03, 0.03, 0.03]; k.wall('paint', 0, l, 0, LOW); k.col = c; F.windows(0, l, LOW, TOP, N, 6, false); } else front(face(S0, S1));
    for (const [a, b] of [[S1, B1], [B1, B0], [B0, S0]] as [P2, P2][]) { const l = face(a, b); if (part) { k.col = [0.27, 0.18, 0.13]; k.wall('paint', 0, l, 0, TOP); } else { paint([0.75, 0.8, 0.8], 0.85); k.wall('brick', 0, l, -0.8, TOP); } }
    k.resetState(0.8); const y = oy + TOP - 0.2; k.worldPoly(part ? 'paint' : 'roof', [[XW, y, ZN], [XW, y, ZS], [X, y, ZS], [X, y, ZN]], [0, 1, 0]); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const { fr, L: l } = t.frameFor(S0, S1, oy); k.f = fr; k.box('shadow', 0.02, l - 0.02, -0.8, TOP - 0.05, XW - X + 0.1, -0.1, ['bottom']); k.box('shadow', 0, l, 3.5, LOW, -0.3, 0.16, []); },
};
