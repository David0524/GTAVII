/**
 * The American Radiator Building, 40 West 40th Street across from Bryant Park (1923-24, Raymond Hood; landmark report LP-0878), with its five-story neighbor
 * of 1937: black brick, the tops of every step in gilded stone, a crown like a coal with a fire on it.
 * Outline and the steps' heights (68, 70, 80, 103 m; extension 13, 17, 26 m): the map's survey pieces. Look: two recent photographs in Brown University's
 * exhibition "Raymond Hood and the American Skyscraper" (the tower by Pavel Bendov, the extension's base by Hassan Bagheri; studied, not copied), the
 * steps over 70 m scaled on the first. By night in 1974: its own windows only; it was floodlit when new, for 1974 no source says so. Guessed: how dull the
 * gold was, the showroom floor, the back.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { face, paint, pane, pool } from '../fifth/fifth277';
import { noRelief } from '../fifth/windows';
import { FAR, K, L, M, around, flat, rect, start, surface, top, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X0 = -208.4, X1 = -190.05, Z0 = -1375.3, Z1 = -1355.2, XB = -233.6, ZB = -1376.12;
const BRICK: V3 = [0.066, 0.06, 0.056], WARM: V3 = [0.1, 0.085, 0.074], GOLD: V3 = [0.47, 0.335, 0.14], PALE: V3 = [0.55, 0.42, 0.21], STONE: V3 = [0.028, 0.028, 0.03], GREEN: V3 = [0.09, 0.19, 0.15], BRONZE: V3 = [0.16, 0.105, 0.05];
surface(BRICK, 'brick');
const G = (): MatKey => M();
/** a gilded finial on a pier: a stepped block, a slimmer one, a blunt point; `h` high, `w` wide */
function finial(s: number, d: number, y: number, w: number, h: number) {
  const b = (q: number, y0: number, y1: number, g: number) => { paint(GOLD, g); K.box(G(), s - q, s + q, y0, y1, d - q, d + q, FAR ? ['bottom', 'back'] : ['bottom'], g * 1.2, g * 0.65); };
  if (FAR) { b(w * 0.5, y, y + h, 1); return; } b(w * 0.5, y, y + h * 0.35, 1); b(w * 0.38, y + h * 0.35, y + h * 0.75, 1.05); b(w * 0.2, y + h * 0.75, y + h, 1.15); if (L < 2) for (const e of [-1, 1]) { paint(GOLD, 0.9); K.box(G(), s + e * w * 0.42 - w * 0.12, s + e * w * 0.42 + w * 0.12, y - h * 0.2, y + h * 0.5, d, d + w * 0.55, ['back', 'bottom'], 1.1, 0.6); }
}
/** walls round `P` from y0 to y1: piers with recessed window strips between them, gold where they end. `n`: windows on side i */
function step(P: P2[], y0: number, y1: number, fl: number, n: (len: number, i: number) => number, o: { gold?: number; fin?: [number, number]; from?: number; base?: V3 } = {}) {
  const c0 = o.base ?? BRICK; around(P, (l, i) => { if (l < 0.4) return; flat(c0, 0, l, y0, y1); const m = n(l, i), gold = o.gold ?? 0, from = o.from ?? y0; if (m > 0) { windows(0.35, l - 0.35, from, y1 - gold - 0.5, fl, m, 0.5, 0.56, 0.02, c0); if (!FAR && L < 2 && m > 1) { const w = (l - 0.7) / m; for (let j = 0; j <= m; j++) { const s = 0.35 + j * w; paint(j % 2 ? c0 : WARM, j % 2 ? 1.1 : 1.05); K.box(M(), Math.max(0, s - (j % 2 ? 0.14 : 0.26)), Math.min(l, s + (j % 2 ? 0.14 : 0.26)), y0, y1 + 0.35, 0, j % 2 ? 0.1 : 0.2, ['back', 'bottom']); } } }
    if (gold) { flat(GOLD, 0, l, y1 - gold, y1, 0.045); if (!FAR && L < 2) { flat(PALE, 0, l, y1 - 0.16, y1 + 0.05, 0.12, 1.05); const q = Math.max(2, Math.round(l / 0.7)); paint(BRICK, 0.6); for (let j = 0; j < q; j++) { const s = ((j + 0.5) * l) / q; K.wall(M(), s - 0.13, s + 0.13, y1 - gold + 0.1, y1 - 0.2, 0.05); } } }
    if (o.fin) { const [w, h] = o.fin, k = Math.max(1, Math.round((m || Math.round(l / 2.6)) / (FAR ? 2 : 1))); for (let j = 0; j <= k; j++) finial(Math.max(w * 0.4, Math.min(l - w * 0.4, (j * l) / k)), 0.02, y1 - h * 0.4, w, h); } }); top(P, y1, [0.07, 0.065, 0.06]);
}
const bevel = (x0: number, x1: number, z0: number, z1: number, b: number, back = 0): P2[] => [[x0 + b, z0], [x1 - b, z0], [x1, z0 + b], ...(back ? [[x1, z1 - back], [x1 - back, z1], [x0 + back, z1], [x0, z1 - back]] as P2[] : [[x1, z1], [x0, z1]] as P2[]), [x0, z0 + b]];
const wins = (w: number) => (l: number, i: number) => (i > 90 ? 0 : Math.max(l > 1.6 ? 1 : 0, Math.round(l / w)));

function tower() {
  step(bevel(X0, X1, Z0, Z1, 1.9), 13.4, 68, 14, wins(2.35), { gold: 0.35, fin: [0.62, 2.4] });
  step(bevel(X0 + 0.7, X1 - 0.7, Z0 + 2.1, Z1 - 0.8, 2.4), 68, 77.5, 2, wins(2.6), { gold: 0.4, fin: [0.72, 3.6] });
  step(bevel(X0 + 1.7, X1 - 1.7, Z0 + 3.2, Z1 - 1.9, 2.8, 2.2), 77.5, 87.5, 2, wins(2.8), { gold: 0.5, fin: [0.8, 4.2] });
  step(bevel(X0 + 2.9, X1 - 2.9, Z0 + 4.4, Z1 - 3.1, 2.6, 2.6), 87.5, 95.4, 1, wins(3.2), { gold: 0.8, fin: [0.85, 4.2] });
  // the crown itself: an arched lantern of gold, its corners stepping up to it
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2 + 0.6; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as P2[]) { const P = rect(cx + e * 3.9 - 1, cx + e * 3.9 + 1, cz + f * 3.9 - 1, cz + f * 3.9 + 1); around(P, (l) => { flat(BRICK, 0, l, 95, 97.2); flat(GOLD, 0, l, 97.2, 98.9, 0.02); }); top(P, 98.9, GOLD); }
  const P = bevel(cx - 4, cx + 4, cz - 4, cz + 4, 1.5, 1.5); around(P, (l) => { flat(GOLD, 0, l, 95, 101.4, 0, 0.95); if (l > 3) { const m = 3, w = l / m; for (let j = 0; j < m; j++) { const c = (j + 0.5) * w; paint([0.035, 0.03, 0.025], 1); K.wall(M(), c - w * 0.27, c + w * 0.27, 96, 98.9, 0.03); const r = w * 0.27, n = FAR ? 3 : 6, A = Array.from({ length: n + 1 }, (_, i): V3 => { const t = Math.PI * (1 - i / n); return [c + Math.cos(t) * r, 98.9 + Math.sin(t) * r * 1.5, 0.03]; }); K.strip(M(), A.map((p): V3 => [p[0], 98.9, 0.03]), A); } } flat(PALE, 0, l, 100.9, 101.5, 0.12, 1.1); for (let j = 0; j <= (l > 3 ? 3 : 1); j++) finial(Math.max(0.3, Math.min(l - 0.3, (j * l) / (l > 3 ? 3 : 1))), -0.1, 101.2, 0.8, 1.9); }); top(P, 101.4, GOLD);
}
/** the street: polished black granite, a showroom behind bronze, six pairs of windows, a gold balcony on carved blocks, a floor of gold pinnacles */
function base() {
  // tower's foot and extension run in one line along W 40th St
  const FRONT: P2[] = rect(XB, X1, ZB, Z1); around(FRONT, (l, i) => { flat(i ? BRICK : STONE, 0, l, -1.5, 13.4); if (i) { if (i !== 2) windows(1, l - 1, 1, 13, 4, Math.round(l / 3), 0.4, 0.5, 0.02, BRICK); return; }
    const T = X1 - X0, E = l; /* (left as one looks at it is the tower) */ if (FAR) { windows(0.5, l - 0.5, 0.5, 8, 2, 14, 0.5, 0.5, 0.02, STONE); flat(GOLD, 0, l, 8.4, 9.6, 0.05); windows(0.5, l - 0.5, 9.7, 12.2, 1, 24, 0.5, 0.5, 0.02, BRICK); flat(GOLD, 0, l, 12.2, 13.5, 0.05); return; }
    const bays: P2[] = [...Array.from({ length: 4 }, (_, j): P2 => [0.5 + (j * (T - 1)) / 4, 0.5 + ((j + 1) * (T - 1)) / 4]), ...Array.from({ length: 6 }, (_, j): P2 => [T + 0.4 + (j * (E - T - 0.8)) / 6, T + 0.4 + ((j + 1) * (E - T - 0.8)) / 6])];
    bays.forEach(([a, b], j) => { const c = (a + b) / 2, w = b - a, door = j === 1 || j === 2; // showroom panes of plate glass, bronze shafts; the middle of the tower is its doorway
      if (!door) { pane(a + 0.35, b - 0.35, 0.35, 4.6, 0.04, 0.8); paint(BRONZE, 1.2); if (L < 2) for (const s of [a + 0.3, c, b - 0.3]) K.box('bronze', s - 0.06, s + 0.06, 0.2, 4.7, 0.02, 0.14, ['back', 'bottom']); }
      if (L < 2) { for (const e of [-0.24, 0.24]) pane(c + e * w - w * 0.17, c + e * w + w * 0.17, 5.9, 7.9, 0.03, 0.3, true); } else pane(a + 0.6, b - 0.6, 5.9, 7.9, 0.03, 0.3);
      for (const e of [-0.24, 0.24]) pane(c + e * w - w * 0.18, c + e * w + w * 0.18, 9.9, 12.2, 0.03, 0.3, true);
      if (L === 2) return; noRelief(K, () => { paint(GREEN, 1); for (const y of [9.75, 10.55]) K.box('sash', a + 0.35, b - 0.35, y, y + 0.05, 0.42, 0.47, ['back', 'left', 'right']); const n = Math.round(w / 0.42); for (let q = 0; q < n; q++) { const s = a + 0.35 + ((q + 0.5) * (w - 0.7)) / n; K.bar('sash', [s - 0.12, 9.78, 0.445], [s + 0.12, 10.55, 0.445], 0.03); K.bar('sash', [s + 0.12, 9.78, 0.445], [s - 0.12, 10.55, 0.445], 0.03); } }); });
    if (L < 2) { paint(BRONZE, 1.3); K.box('bronze', 0.4, l - 0.4, 4.7, 5.0, 0.02, 0.2, ['back']); const m = T / 2; // the arched doorway in gold stone
      const r = 2.2, A = (q: number, d: number): V3[] => Array.from({ length: 13 }, (_, j) => { const t = Math.PI * (1 - j / 12); return [m + Math.cos(t) * q, 3.4 + Math.sin(t) * q * 0.8, d]; }); paint(PALE, 0.9); K.strip(M(), A(r, 0.06), A(r + 0.7, 0.06)); for (const e of [-1, 1]) K.wall(M(), e < 0 ? m - r - 0.7 : m + r, e < 0 ? m - r : m + r + 0.7, -0.8, 3.4, 0.06); paint([0.02, 0.018, 0.016], 1); K.wall(M(), m - r, m + r, -0.8, 3.4, 0.03); K.strip(M(), A(r, 0.03).map((p): V3 => [p[0], 3.4, 0.03]), A(r, 0.03)); for (const e of [-1.1, 0, 1.1]) { paint(BRONZE, 1.6); K.box('bronze', m + e - 0.5, m + e + 0.5, 0.05, 2.6, 0.03, 0.09, ['back']); pane(m + e - 0.36, m + e + 0.36, 0.5, 2.4, 0.1, 1); } paint([1.0, 0.85, 0.55], 1); for (const e of [-1, 1]) K.cyl('globe', m + e * (r + 0.35), 0.28, 3.0, 3.6, 0.13, 0.18, 6, [true, true]);
      for (let j = 0; j < 4; j++) finial(m + (j - 1.5) * 1.1, 0.12, 5.05, 0.4, 0.9 - Math.abs(j - 1.5) * 0.2); }
    // the gold balcony on carved blocks, the pierced band, a pinnacle on every pier
    paint(GOLD, 1); K.box(M(), 0, l, 9.0, 9.7, 0, 0.55, ['back'], 1.15, 0.6); if (L === 2) { flat(GOLD, 0, l, 12.4, 13.5, 0.05); return; } const n = Math.round(l / 0.45); noRelief(K, () => { for (let j = 0; j < n; j++) { const s = ((j + 0.5) * l) / n; paint(GOLD, 0.95); K.box(M(), s - 0.1, s + 0.1, 8.72, 9.0, 0, 0.36, ['back', 'top'], 1, 0.6); } });
    flat(GOLD, 0, l, 12.45, 13.45, 0.05); flat(PALE, 0, l, 13.3, 13.6, 0.12, 1.05); paint(BRICK, 0.7); for (let j = 0; j < n; j++) { const s = ((j + 0.5) * l) / n; K.wall(M(), s - 0.09, s + 0.09, 12.65, 13.15, 0.06); }
    for (const s of [0.45, ...bays.map(([, b]) => b)]) { const x = Math.min(l - 0.45, s); paint(WARM, 1); K.box(M(), x - 0.36, x + 0.36, 9.7, 12.7, 0, 0.3, ['back', 'bottom']); paint(GOLD, 1); K.box(M(), x - 0.46, x + 0.46, 9.7, 10.6, 0, 0.56, ['back'], 1.1, 0.7); K.box(M(), x - 0.34, x + 0.34, 8.0, 9.0, 0, 0.5, ['back', 'top'], 1.05, 0.5); K.cyl(M(), x, 0.34, 8.1, 8.8, 0.2, 0.32, 7, [true, false]); finial(x, 0.2, 12.5, 0.6, 1.9); }
    pool(1, T - 1); pool(T + 1, l - 1); }); top(FRONT, 13.4, [0.07, 0.065, 0.06]);
  // the extension's upper floors, a step behind
  const X = rect(XB, X0 - 0.05, -1371.6, -1352.1); around(X, (l, i) => { flat(BRICK, 0, l, 13, 24.6); windows(0.6, l - 0.6, 13.6, 23, 2, i ? Math.round(l / 2.6) : 12, 0.6, 0.7, 0.02, BRICK); if (i === 1) return; flat(GOLD, 0, l, 24.6, 26, 0.02); if (FAR) return; flat(PALE, 0, l, 25.7, 26.1, 0.12, 1.05); if (L < 2) { const m = i ? 4 : 7; for (let j = 0; j < m; j++) { const s = 0.4 + (j * (l - 0.8)) / (m - 1); paint(WARM, 1); K.box(M(), s - 0.32, s + 0.32, 13.4, 25.4, 0, 0.24, ['back', 'bottom']); paint(GOLD, 1); K.box(M(), s - 0.38, s + 0.38, 25.4, 26.9, -0.2, 0.32, ['bottom'], 1.15, 0.7); } } }); top(X, 26, [0.07, 0.065, 0.06]);
  const R = rect(X0, X1, Z1, -1345.9); around(R, (l) => { flat(BRICK, 0, l, -1.5, 25); windows(0.8, l - 0.8, 1, 24, 7, Math.round(l / 2.8), 0.45, 0.5, 0.02, BRICK); }); top(R, 25, [0.07, 0.065, 0.06]);
}
const seat: P2[] = [[XB, ZB], [X1, ZB], [X1, -1345.9], [XB, -1352.1]];
export const RADIATOR: BuildingSpec = {
  id: 'radiator', name: 'American Radiator Building', address: '40 West 40th Street', gameId: 4375, covers: [4571, 4574, 4576, 4577, 4581, 4582, 4583, 4584, 4376, 4377, 4378, 4379], bbox: [XB - 0.1, X1 + 0.1, ZB - 0.1, -1345.8], floors: [{ kind: 'single', h: 13.4 }], cornice: { h: 0, proj: 0 }, roofH: 103, reveal: 0.1, ownSigns: true, seat: [seat[0], seat[1]], roof: seat,
  cut: { ring: [XB - 0.03, -1376.35, X1 - 0.02, -1376.35, X1 + 0.2, -1345.85, X0 + 0.02, -1345.8, X0 - 0.02, -1352, -229.8, -1352, XB - 0.03, -1352.2], h: 112 }, faces: [{ a: seat[1], b: seat[0], kind: 'street' }], distant: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, 40, BRICK); base(); tower(); k.resetState(); },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => { const { fr, L: l } = t.frameFor([x0, z1], [x1, z1], oy); k.f = fr; k.box('shadow', 0, l, y0, y1, z0 - z1, 0, ['bottom']); }; box(XB + 0.2, X1 - 0.2, ZB + 0.3, -1352.4, -1, 13.2); box(XB + 0.2, X0, -1371.3, -1352.4, 13, 25.8); box(X0 + 0.3, X1 - 0.3, Z0 + 0.4, Z1 - 0.2, 13, 67.8); box(X0 + 1, X1 - 1, Z0 + 2.5, Z1 - 1.1, 67, 77.3); box(X0 + 2, X1 - 2, Z0 + 3.6, Z1 - 2.2, 77, 87.3); box(X0 + 3.2, X1 - 3.2, Z0 + 4.8, Z1 - 3.4, 87, 95.2); box(-203, -195.4, -1368.5, -1361, 95, 101.2); },
};
void face;
