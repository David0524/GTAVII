/**
 * The Socony-Mobil Building, 150 East 42nd Street, the whole block between Lexington and Third Avenues (1954-56, Harrison & Abramovitz with John B. Peterkin):
 * a slab and two wings covered in stainless steel sheets pressed into pyramids, over four stories of dark blue glass in a steel grid.
 * Outline and heights: the map's survey pieces. Look: three photographs by Gottscho-Schleisner of February 1957 in the Library of Congress (gsc.5a24930,
 * 5a29937, 5a29938), studied, not copied; the arches over the doors after the building research's words (block 1296). Guessed: arch sizes, shop windows,
 * how dull the steel was in 1974.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { face, goods, paint, pane, pool } from '../fifth/fifth277';
import { FAR, K, L, M, doors, facet, flat, start, terraces, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2; type Box = [number, number, number, number, number];
const X0 = 456.25, X1 = 583.7, N = -1533.25, S = -1473.65, TOP = 22, G = 3.66, H = 174.3;
const STEEL: V3 = [0.36, 0.37, 0.385], BLUE: V3 = [0.022, 0.032, 0.055], TRIM: V3 = [0.5, 0.51, 0.52], GRANITE: V3 = [0.17, 0.15, 0.145];
const MASS: Box[] = [[X0, X1, N, S, TOP], [461.3, 481.3, -1528.7, -1478.1, 54], [468.3, 488, -1517.6, -1485.6, 60], [481.3, 555.7, -1486, -1478.1, 32], [555.7, 575.7, -1528.75, -1478.1, 54], [551, 568.7, -1517.7, -1485.6, 60], [487.3, 551.7, -1517.7, -1485.6, H]];

function steel() {
  terraces(MASS, -1.5, (l, lo, hi) => {
    if (hi === TOP || l < 0.3) return; const tower = hi === H, cap = tower ? 160.5 : hi - 1.2; flat(STEEL, 0, l, lo, hi); const n = Math.max(1, Math.round(l / 2.92)), w = l / n, y0 = TOP + 0.4, rows0 = Math.max(0, Math.round((lo - TOP) / G)), rows = Math.floor((cap - y0) / G) - rows0; if (rows < 1) return; const base = y0 + rows0 * G;
    windows(0, l, base, base + rows * G, rows, n, 0.46, 0.56, 0.03, STEEL); if (tower) { flat([0.05, 0.05, 0.055], 0.8, l - 0.8, 158.6, 160.4, 0.05); if (!FAR && L < 2) for (let i = 0; i <= Math.round(l / 9); i++) flat(STEEL, Math.max(0, (i * l) / Math.round(l / 9) - 0.45), Math.min(l, (i * l) / Math.round(l / 9) + 0.45), 158.5, 160.5, 0.06); }
    if (FAR || L === 2) return; // sheets: a seam round each, two pyramids beside every window, one lying under it (up to where a pyramid is still a few pixels)
    paint(STEEL, 0.72); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const s = i * w + e * w * 0.27; if (s > 0 && s < l) K.wall(M(), s - 0.02, s + 0.02, lo, tower ? H : hi, 0.012); } if (tower) { paint(STEEL, 0.8); for (let i = 0; i < n * 2; i++) K.wall(M(), ((i + 0.5) * l) / n / 2 - 0.035, ((i + 0.5) * l) / n / 2 + 0.035, 161, H - 0.4, 0.014); }
    const seen = Math.min(rows, Math.ceil(((L === 0 ? 62 : 46) - base) / G)); for (let r = 0; r < seen; r++) { const u = base + r * G; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; pyramid(c - w * 0.23, c + w * 0.23, u + G * 0.86, u + G * 1.26); if (i < n - 1) { pyramid(c + w * 0.27, c + w * 0.73, u + 0.04, u + G * 0.5); pyramid(c + w * 0.27, c + w * 0.73, u + G * 0.5, u + G - 0.04); } } } });
}
/** a pressed pyramid: four slopes, each with the light its lean would give it on a dull day too */
function pyramid(a: number, b: number, y0: number, y1: number) { const m: V3 = [(a + b) / 2, (y0 + y1) / 2, 0.09], C: V3[] = [[a, y0, 0.014], [b, y0, 0.014], [b, y1, 0.014], [a, y1, 0.014]]; [0.7, 0.95, 1.22, 1.04].forEach((g, i) => { paint(STEEL, g); facet(M(), [C[i], C[(i + 1) % 4], m]); }); }
/** four stories of blue glass; an arch of steel over the doors in the middle where `gate` */
function glass(a: P2, b: P2, gate: boolean, sells: number) {
  const l = face(a, b); flat(BLUE, 0, l, -1.5, TOP); if (FAR) { windows(0.4, l - 0.4, 0.4, 5, 1, Math.round(l / 6), 0.85, 0.8, 0.02, BLUE); windows(0.4, l - 0.4, 5.6, 21.6, 4, Math.round(l / 3.1), 0.46, 0.55, 0.02, BLUE); flat(TRIM, 0, l, TOP - 0.5, TOP + 0.3, 0.04); flat(TRIM, 0, l, 5.1, 5.6, 0.04); return; }
  const n = 2 * Math.round(l / 3.1), w = l / n, m = l / 2, R = gate ? 7.2 : 0, free = (s: number, y: number) => !gate || Math.abs(s - m) > R || y > 5.6 + 4.6 * Math.sqrt(Math.max(0, 1 - ((s - m) / R) ** 2)); for (let r = 0; r < 4; r++) for (let i = 1; i < n; i += 2) { const s = (i + 0.5) * w; if (free(s - w / 2, 6.2 + r * 4) && free(s + w / 2, 6.2 + r * 4)) pane(s - w * 0.44, s + w * 0.44, 6.7 + r * 4, 9 + r * 4, 0.012, 0.25, false); }
  if (L < 2) { paint(TRIM, 1); for (let i = 0; i <= n; i++) { const s = i * w, y = gate && Math.abs(s - m) < R ? 5.6 + 4.6 * Math.sqrt(1 - ((s - m) / R) ** 2) : 5.5; K.wall(M(), Math.max(0, s - 0.045), Math.min(l, s + 0.045), y, TOP, 0.03); } for (let r = 0; r < 4; r++) for (const y of [6.6 + r * 4, 9.1 + r * 4]) if (gate && y < 10.3) { const q = y < 5.6 ? R : R * Math.sqrt(1 - ((y - 5.6) / 4.6) ** 2); K.wall(M(), 0, m - q, y - 0.045, y + 0.045, 0.028); K.wall(M(), m + q, l, y - 0.045, y + 0.045, 0.028); } else K.wall(M(), 0, l, y - 0.045, y + 0.045, 0.028); }
  flat(TRIM, 0, l, TOP - 0.45, TOP + 0.35, 0.05); const parts: P2[] = gate ? [[0, m - R], [m + R, l]] : [[0, l]]; for (const [p, q] of parts) { flat(TRIM, p, q, 5.05, 5.6, 0.05, 0.9); flat(GRANITE, p, q, -1.5, 0.45, 0.04); const k = Math.max(1, Math.round((q - p) / 6)), v = (q - p) / k; for (let i = 0; i < k; i++) { goods(p + i * v + 0.25, p + (i + 1) * v - 0.25, 0.45, 4.2, 0.03, (sells + i * 2) % 8, 0.05 + ((i * 0.37 + sells * 0.13) % 0.9)); flat(TRIM, p + i * v + 0.2, p + (i + 1) * v - 0.2, 4.2, 5.05, 0.035, 0.62); if (L < 2) { paint(TRIM, 1.05); for (const s of [p + i * v + 0.14, p + (i + 0.5) * v, p + (i + 1) * v - 0.14]) K.box(M(), s - 0.05, s + 0.05, 0.45, 4.2, 0.02, 0.12, ['back']); } } pool(p + 0.5, q - 0.5); }
  if (!gate) return; paint([0.03, 0.03, 0.034], 1); K.wall(M(), m - R, m + R, -1.5, 5.6, 0.034); const q = 12, A = (r: number, h: number, d: number): V3[] => Array.from({ length: q + 1 }, (_, i) => { const t = Math.PI * (1 - i / q); return [m + Math.cos(t) * r, 5.6 + Math.sin(t) * h, d]; }), flatRow = A(R, 4.6, 0.034).map((p): V3 => [p[0], 5.6, 0.034]); K.strip(M(), flatRow, A(R, 4.6, 0.034)); paint(TRIM, 1.05); K.strip(M(), A(R, 4.6, 1.5), A(R + 0.7, 5.25, 1.5)); K.strip(M(), A(R + 0.7, 5.25, 1.5), A(R + 0.7, 5.25, 0)); paint(TRIM, 0.55); K.strip(M(), A(R, 4.6, 0.034), A(R, 4.6, 1.5));
  for (const e of [-1, 1]) { paint(GRANITE, 1.1); K.box(M(), m + e * (R + 0.35) - 0.75, m + e * (R + 0.35) + 0.75, -1.2, 5.6, 0, 1.55, ['back', 'bottom']); } for (const s of [-1, 0, 1]) doors(m + s * 4.3 - 1.95, m + s * 4.3 + 1.95, 4, 3.4, 0.05); for (let i = 0; i < 6; i++) { const s = m - R + 1.2 + (i + 0.5) * ((2 * R - 2.4) / 6), h = 5.6 + 4.1 * Math.sqrt(1 - ((Math.abs(s - m) + 1) / R) ** 2); pane(s - 0.9, s + 0.9, 3.7, h, 0.05, 1, false, 0); } pool(m - R, m + R);
}
const seat: P2[] = [[X0, S], [X1, S], [X1, N], [X0, N]];
export const MOBIL: BuildingSpec = {
  id: 'mobil', name: 'Socony-Mobil Building', address: '150 East 42nd Street', gameId: 5824, covers: [5825, 5826, 5827, 5828, 5829, 5830], bbox: [X0 - 0.2, X1 + 0.2, N - 0.1, S + 0.1], floors: [{ kind: 'single', h: TOP }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.1, ownSigns: true, seat: [seat[3], seat[2]], roof: seat,
  cut: { ring: [X0 - 0.2, N - 0.1, X1 + 0.15, N - 0.1, X1 + 0.15, S + 0.1, X0 - 0.2, S + 0.1], h: 180 }, faces: [{ a: seat[3], b: seat[0], kind: 'street' }], distant: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, 150, STEEL); steel(); glass([X1, N], [X0, N], true, 1); glass([X0, N], [X0, S], true, 3); glass([X0, S], [X1, S], false, 2); glass([X1, S], [X1, N], false, 5); k.resetState(); },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [x0, x1, z0, z1, h] of MASS) { const { fr, L: l } = t.frameFor([x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], oy); k.f = fr; k.box('shadow', 0, l, -1, h - 0.3, z0 - z1 + 0.4, 0, ['bottom']); } },
};
