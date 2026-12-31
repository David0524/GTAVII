/**
 * The Lincoln Building, 60 East 42nd Street, through to E 41st and Madison Avenue (1929-30, J. E. R. Carpenter): two pairs of stepped wings round open
 * courts, a broad slab over them with light piers from bottom to top, tall pointed windows under its parapet.
 * Outline and heights: the map's survey pieces. Look: Library of Congress cph.3b30580 (about 1930, from the northwest), studied, not copied; the street
 * floors after the building research's words (block 1276). Color: building research (1276.md, a present-day color picture, taken duller here). Guessed: the doorways, the shops' trades.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { face, joints, paint, pane, pool } from '../fifth/fifth277';
import { BRONZE, FAR, K, L, M, doors, flat, shopWindow, lift, start, surface, terraces, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2; type Box = [number, number, number, number, number];
const N = -1536.4, S = -1473.9, A = 186.1, B = 238.1, C0 = 203.45, C1 = 220.75, FOOT = 14.6, G = 3.62, SILL = 16.2;
const BRICK: V3 = [0.29, 0.205, 0.13], PIER: V3 = [0.43, 0.395, 0.335], PANEL: V3 = [0.075, 0.06, 0.05], COPPER: V3 = [0.13, 0.25, 0.2], LIME: V3 = [0.41, 0.385, 0.34], DARK: V3 = [0.04, 0.038, 0.036], JOINT: V3 = [LIME[0] / 0.541, LIME[1] / 0.503, LIME[2] / 0.422];
surface(BRICK, 'brick'); surface(LIME, 'limestone_smooth');
const leg = (a: number, b: number): Box[] => [[a, b, N, -1517, 50], [a, b, -1530.2, -1517, 70], [a, b, -1523.8, -1517, 90], [a, b, -1499, -1492.7, 90], [a, b, -1499, -1486.4, 70], [a, b, -1499, -1480.2, 50], [a, b, -1499, S, 30]];
const MASS: Box[] = [...leg(A, C0), ...leg(C1, B), [C0 - 1, C1 + 1, N, -1517, 15], [C0 - 1, C1 + 1, -1499, S, 15], [180.8, A + 1, -1534.4, -1507, 15], [180.8, A + 1, -1491, S, 15], [160, A + 1, -1507.3, -1490, 70], [152.9, 161, -1507.3, -1490, 60], [145.2, 154, -1507.3, -1490, 40], [A, B, -1517.8, -1498.8, 197.5]];

function mass() {
  terraces(MASS, -1.5, (l, lo, hi, side, at) => {
    if (l < 0.3) return; const slab = hi > 190, street = (side === 0 && at === N) || (side === 2 && at === S); if (street && hi < 16) return; if (street) lo = FOOT; if (hi < 16) { flat(LIME, 0, l, lo, hi, 0, 0.8); return; }
    const low = lo < 0; flat(BRICK, 0, l, lo, hi, 0, 0.97); if (low) flat(LIME, 0, l, lo, FOOT, 0.01, 0.8); const first = Math.max(0, Math.ceil((lo + 0.8 - SILL) / G)), end = slab ? 163 : hi - 2.2, rows = Math.floor((end - SILL) / G) - first, n = Math.max(1, Math.round(l / 2.9)), w = l / n; if (rows < 1 || l < 1.7) return; const y0 = SILL - 0.28 * G + first * G;
    windows(0, l, y0, y0 + rows * G, rows, n, 0.44, 0.56, 0.02, BRICK); if (!FAR) for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, h = w * 0.22; flat(PANEL, c - h, c + h, y0 + G * 0.28, y0 + rows * G - G * 0.16, 0.012); } if (!FAR && L < 2) for (let i = 0; i <= n; i++) if (i % 3 === 0 || i === n) { const s = i * w; paint(BRICK, 1.06); K.box(M(), Math.max(0, s - 0.45), Math.min(l, s + 0.45), low ? FOOT : lo, end + 1, 0, 0.14, ['back', 'bottom']); }
    if (slab) { top(l, end, hi); return; } flat(PIER, 0, l, hi - 1.5, hi + 0.9, 0.05); if (FAR || L === 2) return; paint(PIER, 1.06); K.box(M(), 0, l, hi + 0.5, hi + 0.9, 0, 0.35, ['back'], 1.05, 0.6); flat(DARK, 0.3, l - 0.3, hi - 0.5, hi - 0.1, 0.06, 3); });
}
/** the slab's head: groups of tall pointed windows, five stories in one, a corbeled parapet */
function top(l: number, y0: number, y1: number) {
  const m = l > 30 ? 3 : 1, w = l / m; flat(PIER, 0, l, y0 + 0.8, y0 + 1.6, 0.06); for (let i = 0; i < m; i++) { const c = (i + 0.5) * w, r = 1.15; if (L < 2 && !FAR) flat(PIER, c - 5.2, c + 5.2, y0 + 1.6, y0 + 27.5, 0.02, 1.02); for (const s of [-3, 0, 3]) { const u = y0 + 2.4, v = y0 + 21 + (s ? 0 : 2); flat(DARK, c + s - r, c + s + r, u, v, 0.04); const q = FAR || L === 2 ? 3 : 7, arch = Array.from({ length: q + 1 }, (_, j): V3 => { const t = (j / q) * 2 - 1; return [c + s + t * r, v + 2.2 * (1 - Math.abs(t) ** 1.7), 0.04]; }); paint(DARK, 1); K.strip(M(), arch.map((p): V3 => [p[0], v, 0.04]), arch);
      if (FAR) continue; for (let j = 0; j < 5; j++) for (const e of [-0.53, 0.53]) pane(c + s + e - 0.4, c + s + e + 0.4, u + 0.3 + j * 3.75, u + 2.9 + j * 3.75, 0.055, 0.12, true); if (L < 2) { paint(PIER, 1.08); K.box(M(), c + s - 0.09, c + s + 0.09, u, v + 1.8, 0.04, 0.2, ['back']); } }
    if (L < 2 && !FAR) for (const s of [-4.6, -1.5, 1.5, 4.6]) { paint(PIER, 1.08); K.box(M(), c + s - 0.28, c + s + 0.28, y0 + 1.6, y0 + 25, 0, 0.35, ['back']); K.box(M(), c + s - 0.18, c + s + 0.18, y0 + 25, y0 + 27.6, 0, 0.3, ['back']); } }
  for (const y of [y0 + 28.4, y1 - 0.9]) flat(PIER, 0, l, y - 0.5, y + 0.6, 0.1, 1.05); if (FAR || L === 2) return; for (let i = 0, q = Math.round(l / 1.3); i < q; i++) { const s = ((i + 0.5) * l) / q; paint(PIER, 0.95); K.box(M(), s - 0.24, s + 0.24, y1 - 3.4, y1 - 1.3, 0, 0.3, ['back', 'top'], 1, 0.6); } paint(PIER, 1.05); K.box(M(), 0, l, y1 - 1.3, y1 + 0.9, 0, 0.45, ['back'], 1.05, 0.6);
}
/** a street front between two lines: shops under two rows of small square windows; the middle between the wings has the lobby's arch */
function front(a: P2, b: P2, shops: [number, string?, string?][]) {
  const l = face(a, b); if (FAR) { flat(LIME, 0, l, -1.5, FOOT + 0.4); windows(0.4, l - 0.4, 0.3, 7.6, 1, Math.round(l / 5.8), 0.75, 0.85, 0.03, LIME); windows(0.4, l - 0.4, 8.2, 13.8, 2, Math.round(l / 2.9), 0.42, 0.5, 0.03, LIME); return; }
  flat(LIME, 0, l, -1.5, FOOT + 0.4); const mid = l / 2, H = 4.1, r = 3.2, n = 3, side = mid - 8.65, w = side / n; let j = 0; for (const s0 of [0, mid + 8.65]) for (let i = 0; i < n; i++, j++) { const [k, name, line] = shops[j % shops.length]; shopWindow(s0 + i * w + 0.55, s0 + (i + 1) * w - 0.55, 7.2, k, j < shops.length ? name : undefined, j < shops.length ? line : undefined, 7.2); }
  for (let i = 0, q = Math.round(l / 2.9), v = l / q; i < q; i++) { const c = (i + 0.5) * v, inArch = Math.abs(c - mid) < r + 1.4; for (const y of [8.6, 11.5]) if (!inArch || y > 11) pane(c - 0.6, c + 0.6, y, y + 1.35, 0.015, 0.25, true); }
  for (const s of [-6.1, 6.1]) shopWindow(mid + s - 1.7, mid + s + 1.7, 6, s < 0 ? 4 : 6); paint(DARK, 1); K.wall(M(), mid - r, mid + r, -0.8, H + 2, 0.012); const q = L === 2 ? 6 : 14, A2 = (R: number, d: number): V3[] => Array.from({ length: q + 1 }, (_, i) => { const t = Math.PI * (1 - i / q); return [mid + Math.cos(t) * R, H + 2 + Math.sin(t) * R * 1.05, d]; }); K.strip(M(), A2(r, 0.012).map((p): V3 => [p[0], H + 2, 0.012]), A2(r, 0.012));
  doors(mid - r + 0.3, mid + r - 0.3, 6, 3.4, 0.02); for (let i = 0; i < 6; i++) { const c = mid - 2.35 + i * 0.94, h = H + 2 + 1.05 * Math.sqrt(Math.max(0, r * r - (Math.abs(c - mid) + 0.45) ** 2)); pane(c - 0.42, c + 0.42, 3.8, h - 0.15, 0.03, 1, false, 0); } if (L < 2) { paint(PIER, 1.05); K.strip(M(), A2(r, 0.14), A2(r + 0.75, 0.14)); for (const e of [-1, 1]) K.box(M(), mid + e * (r + 0.375) - 0.375, mid + e * (r + 0.375) + 0.375, -0.8, H + 2, 0, 0.14, ['back', 'bottom']); paint(BRONZE, 1.2); K.box(M(), mid - r, mid + r, 3.4, 3.8, 0.02, 0.4, ['back']); paint(PIER, 1.05); K.box(M(), 0, l, 7.6, 8.0, 0, 0.2, ['back']); K.box(M(), 0, l, FOOT - 0.3, FOOT + 0.4, 0, 0.35, ['back'], 1.05, 0.6); }
  joints(0, l, 7.9, FOOT - 0.4, JOINT, 0, (s, y) => { const v = l / Math.round(l / 2.9), o = Math.abs((s / v) % 1 - 0.5) * v; return !(o < 0.72 && ((y > 8.4 && y < 10.1) || (y > 11.3 && y < 13))) && Math.abs(s - mid) > r + 1; }); pool(mid - r, mid + r);
}
/** the low copper roof behind the slab's parapet */
function hip(oy: number) { const y = oy + 197.5, h = oy + 203.5, a: V3[] = [[A + 2, y, -1516], [B - 2, y, -1516], [B - 2, y, -1500.6], [A + 2, y, -1500.6]], r: V3[] = [[A + 9, h, -1508.3], [B - 9, h, -1508.3]]; const f = (p: V3[], n: V3) => { if (FAR) { for (let i = 1; i + 1 < p.length; i++) K.farRoof([p[0], p[i], p[i + 1]], COPPER); } else { K.rgb = COPPER; K.worldPoly(M(), p, n); } }; f([a[1], a[0], r[0], r[1]], [0, 0.8, -0.6]); f([a[3], a[2], r[1], r[0]], [0, 0.8, 0.6]); f([a[2], a[1], r[1]], [0.7, 0.7, 0]); f([a[0], a[3], r[0]], [-0.7, 0.7, 0]); K.resetState(); }
const ids = [4185, 4177, 4178, 4179, 4180, 4181, 4182, 4183, 4184, 4186, 5693, 5695, 5703, 5704, 5705, 5709, 5710, 5711, 5728, 5729, 5730, 5735, 5736], seat: P2[] = [[B, N], [A, N], [A, S], [B, S]];
export const LINCOLN: BuildingSpec = {
  id: 'lincoln', name: 'Lincoln Building', address: '60 East 42nd Street', gameId: 5694, covers: ids, bbox: [145.0, 238.35, -1536.7, -1473.6], floors: [{ kind: 'single', h: FOOT }], cornice: { h: 0, proj: 0 }, roofH: 197.5, reveal: 0.1, ownSigns: true, seat: [seat[0], seat[1]], roof: seat,
  cut: { ring: [185.95, -1536.65, 238.3, -1536.65, 238.3, -1534.15, 234.6, -1534.15, 234.6, -1530.35, 238.2, -1530.35, 238.2, -1480.3, 234.65, -1480.3, 234.65, -1473.65, 180.6, -1473.65, 180.6, -1489.9, 145, -1489.9, 145, -1507.45, 180.65, -1507.45, 180.65, -1534.6, 185.95, -1534.6], h: 210 }, faces: [{ a: seat[0], b: seat[1], kind: 'street' }], distant: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, 60, BRICK); mass(); hip(oy); front([B, N], [A, N], [[1, 'NEARLY YOURS', 'SHIRTMAKER / TWO FITTINGS'], [5, 'TOBACCO'], [3, 'LUNCH', 'BRIEFLY'], [6, 'GO ON THEN', 'TRAVEL / ONE WAY OR BOTH'], [2]]); lift(1.5, t, () => front([A, S], [B, S], [[4, 'BARBER'], [7], [2, 'STAMPS', 'GOING NOWHERE'], [5]])); k.resetState(); },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [x0, x1, z0, z1, h] of MASS) { const { fr, L: l } = t.frameFor([x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], oy); k.f = fr; k.box('shadow', 0, l, -1, h - 0.3, z0 - z1 + 0.4, 0, ['bottom']); } },
};
