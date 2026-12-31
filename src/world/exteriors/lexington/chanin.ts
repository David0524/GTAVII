/**
 * The Chanin Building, 122 East 42nd Street at Lexington Avenue (1927-29, Sloan & Robertson; landmark report LP-0993): shops under a bronze frieze, a story
 * of terracotta plants, buff brick stepping back from the 17th floor to a plain slab, its top a comb of buttresses with dark gaps.
 * Outline and heights: the map's survey pieces up to 190 m. Look: the report's text and three photographs in the Library of Congress (cph.3c07691, about
 * 1929; cph.3a52858, 1929; gsc.5a29937, 1957), studied, not copied. Guessed: bay widths at the street, the plants' drawing, the shops' trades of 1974.
 * The crown had 212 floodlights when new; no source yet for 1974, so it is dark.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { face, paint, pane, pool } from '../fifth/fifth277';
import { noRelief } from '../fifth/windows';
import { BRONZE, FAR, K, L, M, doors, facet, flat, shopWindow, lift, start, surface, terraces, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2; type Box = [number, number, number, number, number];
const X = 432.75, N = -1533.3, S = -1473.45, W = 379.75, SILL = 19.4, G = 3.6, CROWN = 173.5;
const BRICK: V3 = [0.355, 0.285, 0.2], LIME: V3 = [0.4, 0.37, 0.32], TERRA: V3 = [0.38, 0.32, 0.25], MARBLE: V3 = [0.03, 0.03, 0.032], GAP: V3 = [0.055, 0.05, 0.048];
surface(BRICK, 'brick'); surface(LIME, 'limestone_smooth');
const MASS: Box[] = [[395.4, X, N, -1518, 54], [423, X, -1488, S, 54], [W, 423, -1481, S, 48], [W, 395.4, -1508.9, -1494, 25], [395, X, -1519, -1487, 18.2], [398, 430.4, -1530.4, -1518, 61], [386.7, 430.4, -1484.8, -1476.1, 61], [399.5, 428.3, -1528.6, -1518, 68], [386.7, 428.3, -1488, -1478.2, 68], [W, 387, -1484.8, -1481, 81], [403.9, 424, -1525.1, -1518, 85], [405, 422.8, -1528.6, -1524, 85], [420, 428.3, -1518.5, -1488, 85], [386.7, 424.1, -1488, -1481.1, 85], [W, 406, -1494.7, -1484.8, 92], [420, 425.3, -1518.5, -1488, 100], [386.7, 406, -1493.2, -1486, 107], [420, 425.3, -1512.5, -1493.8, 105], [405.1, 422.8, -1524.2, -1482.2, CROWN], [406.7, 421.2, -1522.6, -1483.8, 186], [408, 420, -1520.5, -1486, 189.5]];

function mass() {
  terraces(MASS, -1.5, (l, lo, hi, side, at) => {
    const street = (side === 1 && at === X) || (side === 0 && at === N) || (side === 2 && at === S); if (l < 0.3) return; if (street) { if (hi < 19) { flat(TERRA, 0, l, 14, hi); return; } lo = 18.2; }
    if (lo >= CROWN - 1) { crown(l, lo, hi); return; } const tower = hi === CROWN; flat(BRICK, 0, l, lo, hi, 0, tower ? 1 : 0.95 + ((at * 7) % 1) * 0.04);
    const n = Math.round(l / 2.95), first = Math.max(0, Math.ceil((lo + 0.8 - SILL) / G)), rows = Math.floor((hi - 3 - SILL) / G) - first + 1; if (rows > 0 && l > 1.7) { const m = Math.max(1, n), y0 = SILL - 0.28 * G + first * G; windows(0, l, y0, y0 + rows * G, rows, m, 0.47, 0.56, 0.02, BRICK);
      // the slab's walls: a shallow pier between every pair of windows, thicker ones at the corners
      if (tower && !FAR && L < 2 && l > 6) { const w = l / m; for (let i = 0; i <= m; i++) { const e = i === 0 || i === m, s = i * w, q = e ? 0.55 : 0.2; paint(BRICK, e ? 1.05 : 1.02); K.box(M(), Math.max(0, s - q), Math.min(l, s + q), lo, hi + (e ? 1.4 : 0), 0, e ? 0.4 : 0.12, ['back', 'bottom']); } } }
    if (hi > 40 && !tower) { flat(LIME, 0, l, hi - 0.6, hi + 0.8, FAR ? 0.03 : 0.05); if (L < 2 && !FAR) { paint(LIME, 1.05); K.box(M(), 0, l, hi + 0.65, hi + 0.85, 0, 0.12, ['back']); if (l > 5) for (let i = 0; i <= Math.round(l / 5.9); i++) { const s = (i * l) / Math.round(l / 5.9); paint(LIME, 0.95); K.box(M(), Math.max(0, s - 0.3), Math.min(l, s + 0.3), hi - 2.6, hi + 1.3, 0, 0.22, ['back']); } } } });
}
/** the comb: buttresses a bay apart, each stepping in twice on its way up, dark hollows with windows between them */
function crown(l: number, lo: number, hi: number) {
  flat(GAP, 0, l, lo, hi); const m = Math.max(3, Math.round(l / 3.05)), w = l / m, low = hi < 187; for (let i = 0; i <= m; i++) { const s = i * w, a = Math.max(0, s - 0.55), b = Math.min(l, s + 0.55); paint(LIME, 1.05); if (FAR) { K.box(M(), a, b, lo, hi + 0.9, 0, 0.7, ['bottom']); continue; } K.box(M(), a, b, lo, lo + (low ? 7 : 2), 0, low ? 1.5 : 0.8, ['back', 'bottom']); K.box(M(), a + 0.08, b - 0.08, lo + (low ? 7 : 2), hi - 1.5, 0, low ? 1.0 : 0.55, ['back', 'bottom']); K.box(M(), a + 0.16, b - 0.16, hi - 1.5, hi + 1.3, -0.4, low ? 0.6 : 0.35, ['bottom']); }
  if (low) { flat(LIME, 0, l, lo, lo + 1.1, 0.05); if (L < 2 && !FAR) for (let i = 0; i < m; i++) { const c = (i + 0.5) * w; pane(c - 0.75, c + 0.75, lo + 1.7, lo + 4, 0.02, 0.2, true); pane(c - 0.75, c + 0.75, lo + 5.2, lo + 7.4, 0.02, 0.2, true); paint(TERRA, 0.9); for (const [q, u, v] of [[0.8, 4.2, 4.5], [0.55, 4.5, 4.8], [0.3, 4.8, 5.05]]) K.wall(M(), c - q, c + q, lo + u, lo + v, 0.03); } }
}
/** the fourth story's plants: scrolls, leaves and stalks, two mirrored halves to a panel 1.5 m wide */
function plants(a: number, b: number, y0: number, y1: number) {
  flat(TERRA, a, b, y0, y1, 0.02, 0.62); if (L === 2) return; const m = Math.round((b - a) / 1.5), w = (b - a) / m, h = y1 - y0; noRelief(K, () => { for (let i = 0; i < m; i++) { const c = a + (i + 0.5) * w; for (const e of [-1, 1]) { const q = (P: P2[], d: number, g: number) => { paint(TERRA, g); facet(M(), P.map(([s, y]): V3 => [c + e * s * w, y0 + y * h, d])); };
    q([[0.0, 0.02], [0.05, 0.02], [0.035, 0.9], [0.0, 0.98]], 0.07, 1.1); q([[0.03, 0.1], [0.3, 0.22], [0.46, 0.44], [0.3, 0.4], [0.12, 0.27]], 0.06, 1.05); q([[0.03, 0.4], [0.24, 0.5], [0.36, 0.7], [0.2, 0.68], [0.08, 0.56]], 0.065, 1); q([[0.02, 0.7], [0.14, 0.76], [0.2, 0.93], [0.08, 0.9]], 0.07, 1.12);
    q([[0.32, 0.03], [0.48, 0.08], [0.49, 0.3], [0.38, 0.22]], 0.05, 0.9); const R = 0.13; for (const [x, y] of L === 0 ? [[0.38, 0.6], [0.34, 0.86]] : [[0.36, 0.8]]) q(Array.from({ length: 6 }, (_, k): P2 => [x + Math.cos((k * Math.PI) / 3) * R * 0.85, y + (Math.sin((k * Math.PI) / 3) * R * w) / h]), 0.055, 1.08); } } });
}
/** one street front up to 18.2 m; `door`: the bay with the lobby's entrance, `shops`: what the others sell */
function front(a: P2, b: P2, n: number, door: number, shops: [number, string?, string?][]) {
  const l = face(a, b), w = l / n; flat(LIME, 0, l, 5.2, 18.2); flat(MARBLE, 0, l, -1.5, 5.2); if (FAR) { windows(0.3, l - 0.3, 0.3, 4.8, 1, n, 0.85, 0.75, 0.03, MARBLE); windows(0.3, l - 0.3, 6.4, 13.6, 2, n, 0.72, 0.8, 0.03, LIME); flat(TERRA, 0, l, 14, 18, 0.04, 0.85); return; }
  if (L < 2) { paint(BRONZE, 0.75); K.box(M(), 0, l, 5.2, 6.4, 0, 0.12, ['back']); noRelief(K, () => { for (let s = 0.5, i = 0; s < l - 0.4; s += 0.9, i++) { paint(BRONZE, 1.35); const f = i % 3, q = (P: P2[]) => facet(M(), P.map(([x, y]): V3 => [s + x, 5.8 + y, 0.135])); /* fish, bird, weed in turn */ if (f === 0) q([[-0.3, 0], [-0.1, 0.2], [0.2, 0.05], [0.35, 0.2], [0.35, -0.2], [0.2, -0.05], [-0.1, -0.2]]); else if (f === 1) { q([[-0.32, 0.25], [0, 0.02], [0.3, 0.3], [0.05, -0.12]]); q([[-0.12, 0], [0.12, 0.02], [0.02, -0.28]]); } else { q([[-0.05, -0.4], [0.05, -0.4], [0.12, 0.1], [0, 0.42], [-0.06, 0.1]]); q([[0.05, -0.2], [0.3, 0.05], [0.25, 0.25]]); } } }); }
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; if (i === door) { paint(BRONZE, 1); K.wall(M(), c - w * 0.42, c + w * 0.42, -0.5, 5.1, 0.02); doors(c - w * 0.38, c + w * 0.38, 4, 3.3, 0.03); for (let j = 0; j < 4; j++) pane(c - w * 0.36 + j * w * 0.18 + 0.05, c - w * 0.36 + (j + 1) * w * 0.18 - 0.05, 3.9, 4.95, 0.03, 1); paint(BRONZE, 1.2); K.box(M(), c - w * 0.46, c + w * 0.46, 3.35, 3.8, 0, 2.2, ['back'], 1.1, 0.5); paint([1, 0.8, 0.5], 1); for (const s of [-1.4, 0, 1.4]) K.box('globe', c + s - 0.16, c + s + 0.16, 3.32, 3.35, 0.9, 1.3, ['back', 'top']); pool(c - w * 0.4, c + w * 0.4); } else { const j = i > door ? i - 1 : i, [k, name, line] = shops[j % shops.length], once = j < shops.length; shopWindow(c - w * 0.44, c + w * 0.44, 4.9, once ? k : (k + 3) % 8, once ? name : undefined, once ? line : undefined); if (L < 2) for (const s of [-0.44, 0.44]) { paint(BRONZE, 1.3); K.box(M(), c + s * w - 0.05, c + s * w + 0.05, 4, 4.95, 0.01, 0.1, ['back']); } }
    // two stories of triple windows in bronze between limestone piers with leafy heads
    paint(BRONZE, 0.7); K.wall(M(), c - w * 0.37, c + w * 0.37, 6.7, 13.5, 0.012); for (const [u, v] of [[6.95, 9.4], [10.6, 13.3]]) for (const [s0, s1] of [[-0.35, -0.15], [-0.13, 0.13], [0.15, 0.35]]) pane(c + s0 * w, c + s1 * w, u, v, 0.025, 0.3, true); if (L < 2) { paint(BRONZE, 1.15); for (const s of [-0.25, 0, 0.25]) for (const e of [-1, 1]) facet(M(), [[c + s * w, 9.6, 0.03], [c + s * w + e * 0.45, 10, 0.03], [c + s * w, 10.45, 0.03]]); }
  }
  if (L < 2) for (let i = 0; i <= n; i++) { const s = i * w, p = Math.max(0, s - w * 0.115), q = Math.min(l, s + w * 0.115); paint(LIME, 1.03); K.box(M(), p, q, 6.4, 12.4, 0, 0.22, ['back', 'bottom']); paint(TERRA, 1.05); K.box(M(), p, q, 12.4, 13.7, 0, 0.32, ['back']); paint(TERRA, 0.6); for (let j = 0; j < 3; j++) K.wall(M(), p + (q - p) * (0.14 + j * 0.28), p + (q - p) * (0.3 + j * 0.28), 12.6, 13.5, 0.325); }
  flat(LIME, 0, l, 13.6, 14.1, 0.05); plants(0, l, 14.1, 17.8); if (L < 2) { paint(LIME, 1.05); K.box(M(), 0, l, 17.8, 18.3, 0, 0.18, ['back']); }
}
const ids = [4484, 4485, 4486, 4487, 4488, 4489, 4490, 4491, 4492, 4493, 4494, 4495, 4497, 4498, 4499, 4500, 4496, 4502, 4503, 4504, 4505, 4506, 4507, 4508, 4509, 4510, 4511, 4512], seat: P2[] = [[X, S], [X, N], [395.4, N], [W, S]];
export const CHANIN: BuildingSpec = {
  id: 'chanin', name: 'Chanin Building', address: '122 East 42nd Street', gameId: 4501, covers: ids, bbox: [W - 0.1, X + 0.1, N - 0.1, S + 0.1], floors: [{ kind: 'single', h: 18.2 }], cornice: { h: 0, proj: 0 }, roofH: 18.2, reveal: 0.1, ownSigns: true, seat: [seat[0], seat[1]], roof: seat,
  cut: { ring: [395.25, N - 0.1, X + 0.1, N - 0.1, X + 0.1, S + 0.1, W - 0.08, S + 0.1, W - 0.08, -1505.95, 384.25, -1505.95, 384.25, -1508.95, 395.25, -1508.95], h: 210 }, faces: [{ a: seat[0], b: seat[1], kind: 'street' }], distant: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, 122, BRICK); mass();
    front([X, S], [X, N], 10, 5, [[2, 'OTHER SHOE', 'SHOES / SOLD IN PAIRS'], [5], [3, 'FLOWERS', 'SAY IT YOURSELF'], [1], [4, 'OPTICIAN', 'YOU FOUND US']]); front([X, N], [395.4, N], 6, 3, [[1, 'TICKETS', 'NO REFUNDS'], [6], [5, 'ALMOST QUIT', 'PIPES / TOBACCO']]); lift(0.65, t, () => front([W, S], [X, S], 9, 99, [[3], [2, 'STATIONERY'], [5], [7, 'LUNCH']]));
    if (L < 2 || FAR) { face([416, -1503], [412, -1503]); paint([0.4, 0.4, 0.4], 1); K.cyl(M(), 2, 0, 189.5, 207, 0.16, 0.05, 5, [false, true]); } k.resetState(); },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [x0, x1, z0, z1, h] of MASS) { const { fr, L: l } = t.frameFor([x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], oy); k.f = fr; k.box('shadow', 0, l, -1, h - 0.3, z0 - z1 + 0.4, 0, ['bottom']); } },
};
