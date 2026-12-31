/**
 * W 34th St's north side from Seventh to Eighth, after the city's tax photographs of block 784 (1983 to 1988; docs/refs/exteriors.md) and building research 2's
 * records. Five of the map's buildings here are tall boxes invented for lots that are empty today: they come down to the low houses that stood there.
 * As in real34.ts: shape, storeys, bays and wall from the picture, no shop names; GUESS marks what no picture settles for 1974.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { GLYPHS_SLAB } from '../glyphsSlab';
import { fireEscape } from '../fireEscape';
import { letters, lettersWidth } from '../props';
import { farOnly } from '../farKit';
import { archRing, begin, paint, rnd, storey, type Group } from './mercys';
import { at, bracketed, coping, lights, METAL, onPaint, onStone, sq, streaks, type C, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const BP: MatKey = 'brick_paint', LS: MatKey = 'limestone_smooth';
const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const ring = (x0: number, x1: number, z0: number, z1: number) => rect(x0, x1, z0, z1).flat();

/** Nos. 261-263 (lot 8) and 265 (lot 7): two-storey stores, the upper floor a blank panel. The panels may be later than 1974: GUESS; the letters are trade words */
const panel = (col: V3, word: string, ink: V3): Real => ({ far: () => ({ c: col }), draw: (c) => {
  const { k, L, H, lod } = c; paint(col, 0.96); k.wall('paint', 0, L, 0, H, 0, [0.88, 0.88, 1, 1]);
  if (lod < 2) { paint([col[0] * 0.55, col[1] * 0.55, col[2] * 0.55], 1); const n = Math.max(3, Math.round(L / 1.2)); for (let i = 1; i < n; i++) k.wall('paint', (i * L) / n - 0.01, (i * L) / n + 0.01, 1.1, H - 0.1, 0.004); streaks(c, H - 0.1, 2.2, 0.008); }
  paint([0.08, 0.08, 0.08], 1); k.box('paint', 0, L, H - 0.14, H + 0.1, -0.3, 0.12, ['bottom'], 1, 0.6); for (const s of [0, L - 0.1]) k.box('paint', s, s + 0.1, 0, H - 0.14, 0, 0.1, ['back', 'top'], 1, 0.7);
  if (L < 5) return; const G = [...word].every((ch) => GLYPHS_SLAB[ch]) ? GLYPHS_SLAB : undefined /* (the slab set holds only a few letters) */, h = Math.min(1.15, (1.15 * (L - 1.6)) / lettersWidth(word, 1.15, 0.12, G)); paint(ink, 1); letters(k, 'roofkit', word, L / 2, 1.35, 0.03, h, 0.16, lod ? 2 : 0, 0.12, G);
} });

/** No. 255 (lot 12) and its neighbor to the east: two old lofts: a white one of six storeys, one long window group a floor; a tan one of four, three windows a floor over a glazed second floor */
const HW = 17.3, HT = 11.0, MID = -797.0;
const tan257: Real = { h: HT, faces: [{ a: [MID, -922.07], b: [-784.87, -922.07] }], lots: [{ a: [-784.87, -922.07], b: [-784.87, -952.16], from: 0 }, { a: [-784.87, -952.16], b: [MID, -952.16], from: 0 }], roofs: [{ r: rect(MID, -784.87, -952.16, -922.07), h: HT }],
  far: () => ({ c: [0.4, 0.34, 0.23], rows: 2, cols: 3, y0: 3.4, y1: 9.4 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onPaint(0.42, 0.355, 0.24), cs = at(L, 3, 1.1); paint(W, 0.95); storey(BP, L, 0, 3.4, [{ c: L / 2, w: L - 1.0, n: 5, y0: 1.05, y1: 2.95 }], 0.2, { lit: 0.4, mull: 'paint' });
    for (const f of [0, 1]) { const y = 3.4 + f * 3.1; storey(BP, L, y, f ? H : y + 3.1, sq(cs, 1.35, y + 0.6, y + 2.55), 0.2, { lit: 0.25, blinds: 0.6, sill: 'stone' }); paint(W, 0.95); }
    if (lod < 2) { paint(W, 1); k.box(BP, 0, L, H - 1.15, H - 0.95, 0, 0.12, ['back'], 1, 0.4); k.box(BP, 0, L, 3.2, 3.4, 0, 0.1, ['back'], 1, 0.4); } streaks(c, H - 0.1, 1.5, 0.012); coping(c, W);
  } };
const white255: Real = { h: HW, also: tan257, faces: [{ a: [-809.2, -922.07], b: [MID, -922.07] }], box: { x0: -809.2, x1: MID, z0: -952.16, z1: -922.07, street: 's' }, cut: { h: 41, ring: ring(-809.2, -784.87, -952.16, -922.07) }, roofs: [{ r: rect(-809.2, MID, -952.16, -922.07), h: HW }],
  far: () => ({ c: [0.5, 0.49, 0.45], rows: 5, cols: 4, y1: 16.3 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onPaint(0.53, 0.515, 0.47), h = (H - 0.9) / 5; for (let f = 0; f < 5; f++) { const y = f * h; paint(W, 0.96); storey(BP, L, y, f === 4 ? H : y + h, [{ c: L / 2, w: f ? 7.2 : 8.6, n: f ? 6 : 4, y0: y + (f ? 0.95 : 1.15), y1: y + h - 0.45 }], 0.2, { lit: 0.3, blinds: 0.35, mull: 'paint', sill: 'stone' }); }
    if (lod < 2) { paint(W, 1); k.box(BP, 0, L, H - 0.6, H - 0.45, 0, 0.09, ['back'], 1, 0.5); } streaks(c, H, 2, 0.012); coping(c, W);
  } };

/** No. 249 (lot 15): a gray seven-storey loft, three broad window groups a floor between slim piers, a plain top under a small cornice */
const loft249: Real = { out: 0.4, far: () => ({ c: [0.3, 0.3, 0.27], rows: 6, cols: 3, y1: 19 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.31, 0.305, 0.27), top = H - 1.0, h = top / 6, n = 3, e = 0.35, b = (L - 2 * e) / n;
  for (let f = 0; f < 6; f++) { const y = f * h; paint(W, 0.93); storey(BP, L, y, y + h, Array.from({ length: n }, (_, i): Group => ({ c: e + (i + 0.5) * b, w: b - 0.24, n: 2, y0: y + (f ? 0.85 : 1.1), y1: y + h - 0.35 })), 0.22, { lit: 0.3, blinds: 0.4, mull: 'paint' }); if (lod < 2) { paint(W, 1); k.box(BP, e, L - e, y + 0.66, y + 0.85, 0, 0.14, ['back'], 1, 0.4); } }
  if (lod < 2) for (let i = 0; i <= n; i++) { const s = i === 0 ? 0.175 : i === n ? L - 0.175 : e + i * b, w = i % n ? 0.09 : 0.17; paint(W, 1); k.box(BP, s - w, s + w, 0, top, 0, 0.17, ['back', 'top', 'bottom'], 1, 0.8); } bracketed(c, 1.0, 0.4, [0.26, 0.255, 0.23], 0.7);
} };

/** Nos. 245-247 (lot 17): three storeys: on the left a flat tan front with a dark strip of windows, on the right a stone-colored one with a stepped gable */
const low245: Real = { h: 7.6, faces: [{ a: [-777.53, -922.11], b: [-763.62, -922.11] }], box: { x0: -777.53, x1: -763.62, z0: -952.21, z1: -922.11, street: 's' }, cut: { h: 34, ring: ring(-777.53, -763.6, -952.21, -922.11).map((v, i) => (i % 2 ? v : v > -764 ? -763.7 : v)) }, roofs: [{ r: rect(-777.53, -763.62, -952.21, -922.11), h: 7.6 }],
  far: () => ({ c: [0.35, 0.31, 0.23], rows: 2, cols: 4, y1: 6.6 }), draw: (c) => {
    const { k, L, H, lod } = c, m = L * 0.52, W = onPaint(0.38, 0.32, 0.22), G = onStone(0.36, 0.33, 0.26);
    paint(W, 0.95); storey(BP, m, 0, H, [{ c: m / 2, w: m - 1.2, n: 4, y0: 4.35, y1: 6.2 }], 0.15, { lit: 0.35, mull: 'paint' }); if (lod < 2) { paint(onPaint(0.3, 0.26, 0.19), 1); k.box(BP, 0.6, m - 0.6, 1.4, 3.6, 0, 0.06, ['back'], 1, 0.8); }
    paint(G, 0.95); storey(LS, L, 0, 3.7, [{ c: (m + L) / 2, w: 3.9, n: 2, y0: 1.2, y1: 3.0 }], 0.18, { lit: 0.35, mull: 'paint', sill: 'stone' }, 0, m); storey(LS, L, 3.7, H, [{ c: (m + L) / 2, w: 4.6, n: 3, y0: 4.4, y1: 6.2 }], 0.18, { lit: 0.35, mull: 'paint', sill: 'stone' }, 0, m);
    // the gable: three steps up to a flat peak
    paint(G, 1); for (const [q, y0, y1] of [[0, H - 0.02, H + 0.45], [0.18, H + 0.45, H + 0.85], [0.33, H + 0.85, H + 1.15]] as const) { const w = L - m; k.box(LS, m + w * q, L - w * q, y0, y1, -0.35, 0.05, ['bottom'], 1, 0.8); }
    paint(onStone(0.5, 0.47, 0.4), 1); k.box('stone', 0, m, H - 0.02, H + 0.18, -0.4, 0.06, ['bottom'], 1, 0.7); streaks(c, H, 1.8, 0.02);
  } };

/** No. 223 (lot 28): a narrow white front, one grid of steel windows a floor, pressed between its tall neighbors */
const HX0 = -704.9, HX1 = -674.6, SH = 4.5, HB = -950.1;
const white223: Real = { shopH: SH, far: () => ({ c: [0.5, 0.49, 0.46], rows: 3, cols: 2, y1: 12.4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.56, 0.55, 0.52), h = (H - 1.1) / 3;
  for (let f = 0; f < 3; f++) { const y = f * h, g: Group = { c: L / 2, w: L - 1.5, n: 3, y0: y + (f ? 0.75 : 1.15), y1: y + h - 0.45 }, m = (g.y0 + g.y1) / 2; paint(W, 0.96); storey(BP, L, y, f === 2 ? H : y + h, [g], 0.16, { lit: 0.35, blinds: 0.25, mull: 'paint' }); if (lod < 2) { paint([0.42, 0.42, 0.4], 1); k.box('paint', g.c - g.w / 2, g.c + g.w / 2, m - 0.04, m + 0.04, -0.15, -0.07, ['back', 'left', 'right']); } }
  streaks(c, H, 1.8, 0.02); coping(c, METAL);
} };

/** The Penn Terminal Hotel, 215-221 W 34th (lot 29, a photograph of the whole front): 30 m of white paint over two of the map's buildings. Six rows of windows over
 *  the shops: a tall second floor under a band; four alike, the fourth with round heads; a band; the top row; gold letters under the coping; corner blocks; two
 *  black fire escapes, the outer windows of each half and a slot of a bathroom window beside them; a tall sign on the left */
const HOTEL_H = 23.2 - SH - 0.3;
const pennTerminal: Real = { shopH: SH, h: HOTEL_H, out: 0.2, faces: [{ a: [HX0, -923.6], b: [HX1, -923.7] }], roofs: [{ r: rect(HX0, HX1, HB, -923.62), h: HOTEL_H }],
  lots: [{ a: [HX1, -923.7], b: [HX1, HB], from: 0 }, { a: [HX1, HB], b: [HX0, HB], from: 0 }, { a: [HX0, HB], b: [HX0, -923.6], from: 15.2 - SH - 0.3 }], far: () => ({ c: [0.5, 0.49, 0.46], rows: 6, cols: 8, y1: 17.2 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onPaint(0.55, 0.54, 0.505), B: V3 = [0.04, 0.04, 0.042], half = [0.075, 0.2, 0.31, 0.425], big = [...half, ...half.map((q) => 1 - q)].map((q) => q * L), slots = [0.135, 0.37, 0.63, 0.865].map((q) => q * L), y1 = 3.25, top = H - 1.35, h = (top - y1) / 5, floors: number[] = [];
    paint(W, 0.96); storey(BP, L, 0, y1, big.map((s): Group => ({ c: s, w: 1.7, n: 1, y0: 1.1, y1: 2.75 })), 0.2, { lit: 0.4, blinds: 0.4 });
    for (let f = 0; f < 5; f++) { const y = y1 + f * h, arch = f === 3, ya = y + 0.6, yb = y + h - (arch ? 0.4 : 0.6); floors.push(ya - 0.12);
      paint(W, 0.96); storey(BP, L, y, y + h, [...big.map((s): Group => ({ c: s, w: 1.05, n: 1, y0: ya, y1: yb, arch })), ...slots.map((s): Group => ({ c: s, w: 0.42, n: 1, y0: ya + 0.55, y1: ya + 1.5 }))].sort((a, b) => a.c - b.c), 0.18, { lit: 0.45, blinds: 0.55, sill: 'stone' });
      if (arch) { paint(W, 1); for (const s of big) archRing({ c: s, w: 1.05, n: 1, y0: ya, y1: yb, arch }, BP, 0.13, 0.05); } }
    paint(W, 0.96); k.wall(BP, 0, L, top, H); streaks(c, y1 + 4 * h - 0.1, 3, 0.012);
    if (lod < 2) { paint(W, 1); for (const [y, p] of [[y1 - 0.16, 0.16], [y1 + 4 * h - 0.02, 0.2], [top + 0.02, 0.1]]) k.box(BP, 0, L, y, y + 0.2, 0, p, ['back'], 1, 0.45); for (let y = 0.1, q = 0; y < y1 + 4 * h - 0.5; y += 0.42, q++) for (const e of [0, 1]) { const w = q % 2 ? 0.55 : 0.8; k.wall(BP, e ? L - w : 0, e ? L : w, y, y + 0.37, 0.03); }
      k.resetState(); for (const s of [0.255 * L, 0.745 * L]) fireEscape(k, s, 0.2 * L, floors, y1, lod === 1); k.resetState(); }
    { const t = 'PENN TERMINAL HOTEL', w = lettersWidth(t, 0.8, 0.5); paint([0.5, 0.33, 0.08], 1); letters(k, 'roofkit', t, L / 2, top + 0.36, 0.04, Math.min(0.8, (0.8 * L * 0.8) / w), 0.06, lod ? 2 : 0, 0.5); }
    // the upright sign: a dark box on two arms, its letters lit after dusk
    const s = L * 0.372 + 0.62, a = y1 + 0.7, z = a + 6.3; paint(B, 1); k.box('roofkit', s - 0.17, s + 0.17, a, z, 0.45, 1.75, [], 1, 0.75); if (lod < 2) for (const y of [a + 0.4, z - 0.4]) k.bar('iron', [s, y, 0], [s, y, 0.45], 0.06);
    for (const sd of [1, -1]) { const p = k.w(s + sd * 0.175, 0, sd > 0 ? 1.75 : 0.45), keep = k.f; k.f = { ox: p[0], oy: keep.oy, oz: p[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; paint([1, 0.42, 0.1], 1); [...'HOTEL'].forEach((ch, i) => letters(k, 'globe', ch, 0.65, z - 1.2 - i * 1.22, 0.012, 0.92, 0.04, 2)); k.f = keep; }
    coping(c, W);
  } };
/** No. 213 beside it: a low bar behind a plain black board (right in the same picture) */
const bar213: Real = { shopH: SH, h: 3.1, lots: [{ a: [-667, -923.6], b: [-667, -947.2], from: 0 }, { a: [-667, -947.2], b: [-674.5, -947.2], from: 0 }], roofs: [{ r: rect(-674.5, -667, -947.2, -923.6), h: 3.1 }], far: () => ({ c: [0.05, 0.05, 0.052] }), draw: (c) => {
  const { k, L, H, lod } = c, B: V3 = [0.05, 0.05, 0.053]; paint(B, 1); k.wall('paint', 0, L, 0, H); if (lod < 2) { paint([0.02, 0.02, 0.02], 1); for (let y = 0.6; y < H; y += 0.6) k.wall('paint', 0, L, y - 0.01, y + 0.01, 0.005); } paint([0.12, 0.12, 0.12], 1); k.box('paint', 0, L, H - 0.12, H + 0.1, -0.3, 0.1, ['bottom'], 1, 0.6);
  { const t = 'BAR · STEAKS · CHOPS', h = Math.min(0.75, (0.75 * (L - 0.9)) / lettersWidth(t, 0.75, 0.12)); paint([0.95, 0.12, 0.06], 1); letters(k, 'globe', t, L / 2, 0.75, 0.02, h, 0.05, lod ? 2 : 0, 0.12); }
} };

/** 442-444 Seventh Avenue, the corner (lot 39): four storeys of smooth pale stone, wide paired windows between flat piers, a thin band at each floor */
const stone442: Real = { out: 0.2, far: (i) => ({ c: [0.45, 0.42, 0.36], rows: 3, cols: i ? 6 : 10, y1: 14.4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.47, 0.44, 0.375), n = L < 14 ? 2 : 4, e = 0.75, b = (L - 2 * e) / n, h = (H - 1.0) / 3;
  for (let f = 0; f < 3; f++) { const y = f * h; paint(W, 0.97); storey(LS, L, y, f === 2 ? H : y + h, Array.from({ length: n }, (_, i): Group => ({ c: e + (i + 0.5) * b, w: Math.min(3.9, b - 0.7), n: 2, y0: y + (f ? 0.95 : 1.2), y1: y + h - 0.55 })), 0.3, { lit: 0.4, blinds: 0.25 }); if (lod < 2) { paint(W, 1); k.box(LS, 0, L, y + h - 0.12, y + h + 0.1, 0, 0.1, ['back'], 1, 0.5); } }
  paint(W, 1); k.box(LS, 0, L, H - 0.35, H + 0.12, -0.35, 0.2, [], 1, 0.4); streaks(c, H - 0.36, 2, 0.02);
} };

/** Nos. 225-241, the Pennsylvania Building (lot 19, 1925): a carved pale stone base with one great arched entrance, then very dark brown brick with small paired windows */
const penn225: Real = { out: 0.6, far: (i) => ({ c: [0.13, 0.1, 0.082], rows: 21, cols: i ? 14 : 26, y0: 9 }), draw: (c) => {
  const { k, L, H, lod, i } = c, S = onStone(0.42, 0.385, 0.32), W: V3 = [0.36, 0.47, 0.6], M: MatKey = 'brick', n = Math.round(L / 3.55), e = 0.6, b = (L - 2 * e) / n, y1 = 9.2, top = H - 2.0, m = Math.round((top - y1) / 3.62), h = (top - y1) / m;
  const cs = Array.from({ length: n }, (_, q) => e + (q + 0.5) * b), mid = L / 2, great = i === 0 ? 2.6 : 0, clear = cs.filter((s) => Math.abs(s - mid) > great + 1.7 || !great);
  const wing = (a: number, z: number) => { for (const [ya, yb, w0, w1] of [[0, 4.5, 1.1, 4.0], [4.5, y1, 5.0, 7.6]]) { paint(S, 0.96); storey(LS, z, ya, yb, clear.filter((s) => s > a && s < z).map((s): Group => ({ c: s, w: 2.3, n: 2, y0: w0, y1: w1 })), 0.34, { lit: 0.35, mull: LS }, 0, a); } };
  if (great) { wing(0, mid - 3.1); wing(mid + 3.1, L); paint(S, 0.96); storey(LS, mid + 3.1, 0, y1, [{ c: mid, w: 4.6, n: 3, y0: 0.6, y1: 7.4, arch: true }], 0.34, { lit: 0.6, mull: LS }, 0, mid - 3.1); } else wing(0, L);
  if (great) { paint(S, 1); archRing({ c: mid, w: 4.6, n: 1, y0: 0.6, y1: 7.4, arch: true }, LS, 0.55, 0.16); }
  if (lod < 2) { paint(S, 1); k.box(LS, 0, L, y1 - 0.9, y1 - 0.65, 0, 0.18, ['back'], 1, 0.4); k.box(LS, 0, L, y1 - 0.2, y1 + 0.12, 0, 0.42, ['back'], 1, 0.35); k.box(LS, 0, L, 0.35, 0.6, 0, 0.14, ['back'], 1, 0.4); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.3, Math.max(0.3, e + q * b)); if (great && Math.abs(s - mid) < 3.1) continue; k.box(LS, s - 0.3, s + 0.3, 0.6, y1 - 0.9, 0, 0.13, ['back', 'top', 'bottom'], 1, 0.8); k.box(LS, s - 0.17, s + 0.17, y1 + 0.12, y1 + 1.0, 0, 0.3, ['back', 'bottom'], 1, 0.8); } }
  for (let f = 0; f < m; f++) { const y = y1 + f * h, loggia = f === m - 3; paint(W, 0.95); storey(M, L, y, y + h, cs.map((s): Group => ({ c: s, w: 2.05, n: 2, y0: y + 0.85, y1: y + h - 0.65 })), 0.22, { lit: 0.25, blinds: 0.5, sill: f < 5 && lod === 0 ? 'stone' : null });
    if (lod < 2 && (loggia || f === m - 5)) { paint(S, 1); k.box(LS, 0, L, y - 0.12, y + 0.22, 0, 0.35, ['back'], 1, 0.35); } if (lod < 2 && loggia) for (const s of cs) archRing({ c: s, w: 2.3, n: 1, y0: y, y1: y + h - 0.2, arch: true }, LS, 0.2, 0.08); }
  paint(W, 0.95); k.wall(M, 0, L, top, H); if (lod < 2) { paint(S, 1); k.box(LS, 0, L, top, top + 0.25, 0, 0.3, ['back'], 1, 0.35); for (let q = 0; q <= n * 2; q++) { const s = 0.2 + (q * (L - 0.4)) / (n * 2); paint(W, 0.9); k.box(M, s - 0.14, s + 0.14, top + 0.6, H - 0.5, 0, 0.35, ['back', 'top'], 0.9, 0.4); } } paint(W, 1); k.box(M, 0, L, H - 0.5, H + 0.15, -0.4, 0.6, [], 1, 0.35); streaks(c, top, 7, 0.02);
} };

/** 494-496 Eighth Avenue, the corner (lot 77, 1928): a slim tower of dark brick, windows in upright strips, stone at the lowest floors */
const dark494: Real = { out: 0.2, far: (i) => ({ c: [0.15, 0.115, 0.095], rows: 23, cols: i ? 5 : 10, y0: 4 }), draw: (c) => {
  const { k, L, H, lod } = c, S = onStone(0.36, 0.33, 0.275), W: V3 = [0.42, 0.56, 0.74], P: V3 = [0.33, 0.43, 0.55], M: MatKey = 'brick', n = Math.max(3, Math.round(L / 3.0)), e = 0.7, b = (L - 2 * e) / n, top = H - 2.4, y1 = 7.9, m = Math.round((top - y1) / 3.7), h = (top - y1) / m, cs = Array.from({ length: n }, (_, q) => e + (q + 0.5) * b);
  for (const f of [0, 1]) { paint(S, 0.95); storey(LS, L, f * 3.95, (f + 1) * 3.95, cs.map((s): Group => ({ c: s, w: b - 0.85, n: 2, y0: f * 3.95 + (f ? 0.75 : 1.1), y1: f * 3.95 + 3.4 })), 0.28, { lit: 0.35, mull: LS }); }
  for (let f = 0; f < m; f++) { const y = y1 + f * h; paint(P, 0.92); storey(M, L, y, y + h, cs.map((s): Group => ({ c: s, w: b - 0.9, n: 2, y0: y + 0.95, y1: y + h - 0.45 })), 0.24, { lit: 0.25, blinds: 0.45, mull: 'paint' }); }
  if (lod < 2) { paint(W, 1); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.36, Math.max(0.36, e + q * b)); k.box(M, s - 0.36, s + 0.36, y1, H - 0.2, 0, 0.26, ['back', 'bottom'], 1, 0.85); } paint(S, 1); k.box(LS, 0, L, y1 - 0.25, y1 + 0.05, 0, 0.32, ['back'], 1, 0.4); }
  paint(P, 0.95); k.wall(M, 0, L, top, H); streaks(c, H, 6, 0.02); coping(c, S);
} };

/** 490-492 Eighth Avenue (lot 80): one storey, a bar and restaurant behind black glass, under a tall blank stucco wall (picture of 1946; its shop was one storey again in the 1980s) */
const bar490: Real = { far: () => ({ c: [0.36, 0.34, 0.3] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.37, 0.35, 0.305), B: V3 = [0.02, 0.02, 0.022]; paint(B, 1); k.box('sash', 0, L, 0, 1.15, 0, 0.1, ['back'], 1, 0.7); paint(METAL, 1); if (lod < 2) for (const y of [0.05, 1.1]) k.box('paint', 0, L, y, y + 0.06, 0, 0.14, ['back'], 1, 0.6); paint(W, 0.95); k.wall(BP, 0, L, 0, H); streaks(c, H, 2, 0.012); coping(c, W);
} };
/** 480-484 Eighth Avenue (lot 1), the corner across from the New Yorker, after a color photograph of May 1979 (flickr.com/photos/m-joedicke/5790956518, read by building
 *  research 2): four low storeys of red-painted brick, small single windows in even rows, about five a floor on Eighth, a wide shop-like window on the second
 *  floor, a dark flat cornice, a yellow painted strip two floors high at the corner, big advertising boards on steel legs on the roof. Words and boards in 1974: GUESS */
const YEL: V3 = [0.62, 0.42, 0.06];
const red480: Real = { out: 0.35, noBlade: true, far: () => ({ c: [0.24, 0.065, 0.045], rows: 3, cols: 5, y1: 9 }), draw: (c) => {
  const { k, L, H, lod, i } = c, W = onPaint(0.235, 0.075, 0.055), top = H - 0.7, h = top / 3, n = i ? 5 : 6, near = i ? L - 1.6 : 1.6 /* the corner's end of this front */, cs = at(L, n, 0.9), wide = i ? 1 : 4;
  for (let f = 0; f < 3; f++) { const y = f * h, gs: Group[] = cs.map((s, q): Group => (f === 0 && q === wide ? { c: s, w: 2.5, n: 2, y0: y + 0.75, y1: y + h - 0.5 } : { c: s, w: 0.95, n: 1, y0: y + 0.9, y1: y + h - 0.55 })).filter((g) => f === 2 || Math.abs(g.c - near) > 1.9); paint(W, 0.95); storey(BP, L, y, f === 2 ? H : y + h, gs, 0.18, { lit: 0.35, blinds: 0.5, sill: 'stone', mull: 'paint' }); }
  // the yellow strip round the corner, its word standing upright
  paint(YEL, 0.97); k.wall('roofkit', near - 1.6, near + 1.6, 0.15, 2 * h, 0.02); if (lod < 2) { const word = 'LUNCH', st = (2 * h - 0.7) / word.length; paint([0.28, 0.03, 0.02], 1); [...word].forEach((ch, q) => letters(k, 'roofkit', ch, near, 2 * h - 0.2 - (q + 1) * st + 0.12, 0.03, st * 0.78, 0.02, 2)); }
  streaks(c, top, 3, 0.012); bracketed(c, 0.7, 0.32, [0.03, 0.028, 0.027], 0.9);
  // the boards on the roof: a lattice of steel legs behind each
  for (const [a, b, t1, t2, bg, ink] of (i ? [[1.2, 11.2, 'SHUFFLER BEER', 'WALK IT OFF', [0.42, 0.05, 0.035], [0.72, 0.68, 0.56]]] : [[0.8, 8.4, 'KEEP COOL', 'AIR CONDITIONERS', [0.1, 0.24, 0.42], [0.72, 0.71, 0.66]], [9.4, 17, 'FLEETSHOE', 'SHOES THAT FIT THE RUSH', [0.68, 0.64, 0.52], [0.05, 0.06, 0.16]]]) as [number, number, string, string, V3, V3][]) {
    const y0 = H + 1.5, y1 = H + 5.3, D = -0.9, m = (a + b) / 2; paint(bg, 1); k.box('roofkit', a, b, y0, y1, D - 0.12, D, [], 1, 0.9); paint([0.1, 0.1, 0.1], 1); for (const [p, q, r, s] of [[a, b, y0 - 0.12, y0], [a, b, y1, y1 + 0.12]]) k.box('roofkit', p, q, r, s, D - 0.14, D + 0.05, []);
    if (lod < 2) { for (let q = 0; q <= 4; q++) { const s = a + 0.3 + (q * (b - a - 0.6)) / 4; k.bar('iron', [s, H - 0.1, D - 0.1], [s, y1, D - 0.16], 0.09); k.bar('iron', [s, H - 0.1, D - 2.2], [s, y0 + 2.4, D - 0.16], 0.06); if (q < 4) k.bar('iron', [s, H, D - 0.12], [s + (b - a - 0.6) / 4, y0, D - 0.12], 0.04); } k.box('iron', a, b, y0 - 0.55, y0 - 0.49, D, D + 0.6, []); }
    const fit = (t: string, hh: number) => Math.min(hh, (hh * (b - a - 0.9)) / lettersWidth(t, hh, 0.08)), h1 = fit(t1, 1.5), h2 = fit(t2, 0.85); paint(ink, 1); if (lod < 2) { letters(k, 'roofkit', t1, m, y1 - 0.65 - h1, D + 0.012, h1, 0.01, 2, 0.08); letters(k, 'roofkit', t2, m, y0 + 0.55, D + 0.012, h2, 0.01, 2, 0.08); } }
} };
/** 486-488 Eighth Avenue (lots 4 and 5: the city's photographs of 1983 to 1988; New York Neon, 2013, for the front of 1959). 488, north: a pale plastered house, two small windows a floor.
 *  486: a pawnshop behind large dark gray enamel panels, no windows, a tall recess with an upright LOANS in neon under three golden balls, white letters over the shop */
const pawn486: Real = { noBlade: true, h: 6.8, roofs: [{ r: rect(-864.8, -847, -947.3, -940.9), h: 6.8 }], far: () => ({ c: [0.2, 0.2, 0.2] }), draw: (c) => {
  const { k, L, H, lod } = c, M = L * 0.48, W = onPaint(0.5, 0.485, 0.44), G: V3 = [0.075, 0.078, 0.083], m = (M + L) / 2, h = (H - 0.5) / 2;
  for (const f of [0, 1]) { paint(W, 0.94); storey(BP, M, f * h, f ? H : h, sq([M * 0.29, M * 0.71], 0.8, f * h + 0.95, f * h + 2.35), 0.18, { lit: 0.35, blinds: 0.6, sill: 'stone' }); } streaks({ ...c, L: M }, H, 2, 0.01); paint(W, 1); k.box(BP, 0, M, H - 0.02, H + 0.25, -0.3, 0.08, ['bottom'], 1, 0.6);
  const r0 = m - 0.42, r1 = m + 0.42, y0 = 1.35, y1 = H - 0.35, D = -0.3; paint(G, 0.95); k.wall('paint', M, r0, 0, H); k.wall('paint', r1, L, 0, H); k.wall('paint', r0, r1, 0, y0); k.wall('paint', r0, r1, y1, H); paint([0.035, 0.036, 0.04], 0.8); k.wall('paint', r0, r1, y0, y1, D); if (lod < 2) { k.poly('paint', [[r0, y0, 0], [r0, y0, D], [r0, y1, D], [r0, y1, 0]], [1, 0, 0]); k.poly('paint', [[r1, y0, D], [r1, y0, 0], [r1, y1, 0], [r1, y1, D]], [-1, 0, 0]); k.poly('paint', [[r0, y0, D], [r0, y0, 0], [r1, y0, 0], [r1, y0, D]], [0, 1, 0]); k.poly('paint', [[r0, y1, 0], [r0, y1, D], [r1, y1, D], [r1, y1, 0]], [0, -1, 0]); } else k.wall('paint', r0, r1, y0, y1, 0.004);
  if (lod < 2) { paint([0.02, 0.02, 0.022], 1); for (let y = y0; y < H; y += 1.05) for (const [a, b] of [[M, r0], [r1, L]]) k.wall('paint', a, b, y - 0.01, y + 0.01, 0.004); }
  // the sign stands out of the recess: a steel blade, red neon, the balls over it
  const out = 0.95, a = y0 + 0.25, z = y1 - 1.0; paint([0.4, 0.4, 0.4], 1); k.box('roofkit', m - 0.11, m + 0.11, a, z, D, out, [], 1, 0.75);
  for (const sd of [1, -1]) { const p = k.w(m + sd * 0.115, 0, sd > 0 ? out : 0.05), keep = k.f; k.f = { ox: p[0], oy: keep.oy, oz: p[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; paint([1, 0.12, 0.05], 1); const st = (z - a - 0.1) / 5; [...'LOANS'].forEach((ch, q) => letters(k, 'globe', ch, 0.45, z - 0.05 - (q + 1) * st + 0.08, 0.012, st * 0.8, 0.03, 2)); k.f = keep; }
  paint([0.6, 0.4, 0.07], 1); for (const [q, y] of [[-0.2, 0.42], [0.2, 0.42], [0, 0.12]]) k.lathe('bronze', [m + q * 0.01, z + y + 0.15, 0.45 + q * 1.4], [0, 1, 0], [[0, -0.17], [0.12, -0.12], [0.17, 0], [0.12, 0.12], [0, 0.17]], lod ? 8 : 16, [false, false]);
  // narrative's name for it (content/signs_garment.json there), the only one in the city: a black board across the front, red tubes, a painted line under them
  paint([0.025, 0.024, 0.024], 1); k.box('roofkit', 0.15, L - 0.15, 0.02, 0.92, 0, 0.26, ['back'], 1, 0.7); const put = (t: string, y: number, hh: number, m: 'globe' | 'roofkit', c: V3) => { const lh = Math.min(hh, (hh * (L - 0.9)) / lettersWidth(t, hh, 0.1)); paint(c, 1); letters(k, m, t, L / 2, y, 0.265, lh, 0.03, lod ? 2 : 0, 0.1); };
  put('NEVERMIND PAWNBROKER', 0.36, 0.44, 'globe', [1.1, 0.13, 0.06]); if (lod < 2) put("MONEY LOANED · WE DON'T ASK EITHER", 0.1, 0.17, 'roofkit', [0.62, 0.58, 0.46]); paint([0.3, 0.3, 0.3], 1); k.box('paint', M, L, H - 0.05, H + 0.14, -0.3, 0.05, ['bottom'], 1, 0.6);
} };

/** The south-west corner of Seventh and W 34th (420 Seventh, 204 W 34th; block 783 lot 48, 1969): one modern low block, a gray fascia as tall as a floor over the
 *  shops, a strip of glass under it on the street side */
const GRAY: V3 = onStone(0.27, 0.27, 0.265);
/** its W 34th side (building research 2 after the city's photograph of the 1980s, block 783 lot 48): from the top a blank gray band with white edges, a recessed dark panel with one
 *  wide red sign (a pale square, two lines of letters; the words here are a GUESS), a pale strip, a row of tall narrow windows between slim white uprights, a thin flat pale canopy */
function side34(c: C, sign: boolean) {
  const { k, L, H, lod } = c, WHITE: V3 = [0.56, 0.55, 0.51], P: V3 = [0.42, 0.41, 0.38], q = (f: number) => 0.22 + (H - 0.22) * f, y1 = q(0.36), y2 = q(0.44), y3 = q(0.76);
  paint(WHITE, 0.95); k.box('roofkit', 0, L, 0, 0.2, 0, lod === 2 ? 0.3 : 1.35, ['back'], 1, 0.55);
  lights(c, 0, L, 0.2, y1, Math.max(4, Math.round(L / 0.72)), 0, WHITE, 0.35); if (lod < 2) { paint(WHITE, 0.9); const y = 0.2 + (y1 - 0.2) * 0.34; k.box('roofkit', 0, L, y - 0.03, y + 0.03, 0, 0.05, ['back', 'left', 'right']); }
  paint(P, 1); k.box('roofkit', 0, L, y1, y2, 0, 0.3, ['back'], 1, 0.7);
  paint([0.045, 0.045, 0.047], 1); k.wall('paint', 0, L, y2, y3, 0.06); paint(GRAY, 0.8); for (const [a, b] of [[0, 0.14], [L - 0.14, L]]) k.box(LS, a, b, y2, y3, 0, 0.3, ['back', 'top', 'bottom']);
  paint(GRAY, 1); k.box(LS, 0, L, y3, H, 0, 0.3, ['back'], 1, 0.5); paint(WHITE, 1); for (const y of [y3, H - 0.1]) k.box('roofkit', 0, L, y, y + 0.1, 0.3, 0.33, ['back'], 1, 0.7); streaks(c, H - 0.1, 0.9, 0.336);
  if (sign) { const a = L * 0.1, b = L * 0.9, m = (y2 + y3) / 2, h = (y3 - y2) * 0.36; paint([0.34, 0.03, 0.024], 1); k.box('roofkit', a, b, m - h, m + h, 0.08, 0.26, ['back'], 1, 0.75); paint([0.56, 0.53, 0.45], 1); k.wall('roofkit', a + 0.14, a + 0.14 + h * 1.5, m - h * 0.75, m + h * 0.75, 0.264); if (lod < 2) { const s = (a + h * 1.6 + b) / 2 + 0.05, w = b - a - h * 1.6 - 0.5; for (const [t, y, hh] of [['SHOES FOR THE FAMILY', m - h * 0.28, h * 1.1], ['EVERY SIZE BUT YOURS', m - h * 0.78, h * 0.34]] as const) /* (two short lines left two thirds of the board blank) */ letters(k, 'roofkit', t, s, y, 0.262, Math.min(hh, (hh * w) / lettersWidth(t, hh)), 0.012, 2); } }
}
const fascia: Real = { skin: [0.25, 0.25, 0.245], out: 0.3, far: () => ({ c: [0.27, 0.27, 0.265] }), draw: (c) => { if (c.L < 12) return side34(c, false); const { k, L, H, lod } = c; paint(GRAY, 1); k.box(LS, 0, L, 0, H, 0, 0.3, ['back'], 1, 0.5); if (lod < 2) { paint([0.1, 0.1, 0.1], 1); for (let s = 3; s < L - 0.5; s += 3) k.wall('paint', s - 0.012, s + 0.012, 0.02, H, 0.304); streaks(c, H, 1.6, 0.31); } } };
const block204: Real = { ...fascia, h: 4.4, box: { x0: -650.37, x1: -639.52, z0: -892.89, z1: -877.95, street: 'n' }, faces: [{ a: [-639.52, -892.89], b: [-650.37, -892.87] }], cut: { h: 20, ring: [-639.52, -892.89, -639.45, -877.95, -651.2, -877.93, -651.25, -889.75, -650.35, -889.75, -650.37, -892.87] }, roofs: [{ r: [[-639.52, -892.89], [-650.37, -892.87], [-651.22, -877.93], [-639.45, -877.95]], h: 4.4 }], draw: (c) => side34(c, true) };

/** No. 267 (lot 6, a photograph): a store behind a tall blank front of white enamel panels, a red board over the shop. When the panels went up is not known: GUESS for 1974 */
const white267: Real = { h: 5.4, lots: [{ a: [-840.1, -923.5], b: [-840.7, -947.4], from: 0 }, { a: [-840.7, -947.4], b: [-847, -947.4], from: 0 }, { a: [-847, -947.4], b: [-846.9, -923.5], from: 0 }], roofs: [{ r: rect(-846.95, -840.2, -947.4, -923.5), h: 5.4 }], far: () => ({ c: [0.52, 0.51, 0.47] }), draw: (c) => {
  const { k, L, H, lod } = c; paint([0.55, 0.54, 0.5], 0.95); k.wall('paint', 0, L, 0, H); if (lod < 2) { paint([0.2, 0.19, 0.17], 1); for (let q = 1; q < 6; q++) k.wall('paint', (q * L) / 6 - 0.01, (q * L) / 6 + 0.01, 0.9, H, 0.004); for (let y = 2.2; y < H; y += 1.3) k.wall('paint', 0, L, y - 0.01, y + 0.01, 0.004); }
  paint([0.33, 0.045, 0.03], 1); k.box('roofkit', 0, L, 0.05, 0.9, 0, 0.14, ['back'], 1, 0.7); const t = 'CHOP SUEY', h = Math.min(0.55, (0.55 * (L - 1)) / lettersWidth(t, 0.55, 0.2)); paint([0.62, 0.55, 0.36], 1); letters(k, 'roofkit', t, L / 2, 0.2, 0.145, h, 0.04, lod ? 2 : 0, 0.2);
  streaks(c, H, 2.4, 0.012); paint([0.3, 0.29, 0.27], 1); k.box('paint', 0, L, H - 0.08, H + 0.08, -0.3, 0.07, ['bottom'], 1, 0.6);
} };
/** No. 259 (lot 10, a photograph): brown brick, three windows a floor with pale heads and sills, a pale metal cornice. The top floor: GUESS (four storeys by the city's height) */
const brown259: Real = { shopH: 4.2, out: 0.35, far: () => ({ c: [0.17, 0.125, 0.095], rows: 3, cols: 3, y1: 8.4 }), draw: (c) => {
  const { k, L, H, lod } = c, B: V3 = [0.5, 0.6, 0.72], S = onStone(0.46, 0.44, 0.38), cs = at(L, 3, 0.7), h = (H - 0.8) / 3;
  for (let f = 0; f < 3; f++) { const y = f * h; paint(B, 0.95); storey('brick', L, y, f === 2 ? H : y + h, sq(cs, 1.05, y + 0.65, y + h - 0.45), 0.2, { lit: 0.35, blinds: 0.6, sill: 'stone' }); if (lod < 2) { paint(S, 1); for (const s of cs) k.box(LS, s - 0.65, s + 0.65, y + h - 0.45, y + h - 0.24, 0, 0.05, ['back'], 1, 0.6); } }
  streaks(c, H - 0.8, 2, 0.02); bracketed(c, 0.75, 0.35, [0.42, 0.41, 0.36], 0.9);
} };
/** 210 W 35th (lot 50, a photograph): a narrow pale front, one wide window a floor, a fire escape down the whole of it, a bracketed cornice */
const pale210: Real = { out: 0.45, far: () => ({ c: [0.43, 0.41, 0.36], rows: 4, cols: 1, y1: 12.4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.46, 0.44, 0.385), n = 4, h = (H - 1.0) / n, floors: number[] = [];
  for (let f = 0; f < n; f++) { const y = f * h; floors.push(y + 0.6); paint(W, 0.94); storey(LS, L, y, f === n - 1 ? H : y + h, [{ c: L / 2, w: Math.min(3.6, L - 2.2), n: 3, y0: y + 0.72, y1: y + h - 0.5 }], 0.22, { lit: 0.4, blinds: 0.5, mull: 'paint' }); if (lod < 2) { paint(W, 1); k.box(LS, 0, L, y + h - 0.16, y + h + 0.04, 0, 0.1, ['back'], 1, 0.5); } }
  if (lod < 2) { k.resetState(); fireEscape(k, L / 2, 3.8, floors, 0, lod === 1); k.resetState(); }
  streaks(c, H - 1, 3, 0.02); bracketed(c, 0.9, 0.45, [0.4, 0.38, 0.33], 0.8);
} };

export const NORTH34: Record<number, Real> = {
  2134: stone442, 920070: white223, 920069: pennTerminal, 920068: { ...pennTerminal, shopOnly: true, cut: { h: 30, ring: [-689.8, -923.6, -674.6, -923.7, -674.7, -950.2, -689.9, -950.1] } }, 920071: bar213, 920066: brown259, 920022: pale210, 1689: penn225, 4129: low245, 2350: loft249, 4126: white255, 2237: dark494, 920167: bar490, 920176: red480, 920131: pawn486, 920132: white267, 155: fascia, 479: block204,
  920019: panel([0.47, 0.42, 0.31], 'BARGAINS', [0.4, 0.05, 0.035]),
  920018: panel([0.17, 0.3, 0.33], 'DRESSES', [0.55, 0.53, 0.48]),
};

/** The bank pavilion of 1967 on Eighth Avenue, W 33rd to W 34th (block 783 lot 1): one storey of tall dark glass set back under a deep white slab that
 *  stands out on every side. Its name in 1974 is not known, so the slab carries only the word */
const BK = { x0: -864.78, x1: -848.83, z0: -884.32, z1: -840.68, slab: 4.3, h: 6.3, out: 1.1 }, BFACES: [P2, P2][] = [[[BK.x0, BK.z0], [BK.x0, BK.z1]], [[BK.x0, BK.z1], [BK.x1, BK.z1]], [[BK.x1, BK.z1], [BK.x1, BK.z0]], [[BK.x1, BK.z0], [BK.x0, BK.z0]]];
export const bank1784 = (s: BuildingSpec): BuildingSpec => ({ ...s, id: 'row1784', name: 'bank pavilion', floors: [{ kind: 'single', h: BK.h - 0.1 }], cornice: { h: 0, proj: 0 }, roofH: BK.h, piers: undefined, roof: undefined, blades: [], lots: [], reveal: 0.1, faces: BFACES.map(([a, b]) => ({ a, b, kind: 'street' as const })), ownFar: true, ownSigns: true,
  cut: { h: 9, ring: rect(BK.x0 - 0.05, BK.x1 + 0.05, BK.z0 - 0.05, BK.z1 + 0.05).flat() },
  build: (k, oy, lod, t, part) => {
    const E = BK.out, WHITE: V3 = [0.62, 0.61, 0.58], BRZ: V3 = [0.07, 0.06, 0.05];
    BFACES.forEach(([a, b], i) => {
      begin(k, lod, t, 1784 + i); const { fr, L } = t.frameFor(a, b, oy); k.f = fr;
      if (part === 'distant') { farOnly(k, WHITE); k.col = [0.06, 0.06, 0.062]; k.wall('stone', 0, L, -1.5, BK.slab, -0.4); k.col = WHITE; k.box('stone', -E, L + E, BK.slab, BK.h, -0.6, E, ['back'], 1, 0.5); k.col = null; return; }
      const n = Math.max(2, Math.round((L - 0.8) / 2.6)), w = (L - 0.8) / n, D = -0.4; paint([0.3, 0.29, 0.27], 0.8); k.box('stone', 0, L, -1.6, 0.32, D - 0.1, 0, ['back', 'bottom'], 1, 0.6);
      for (let q = 0; q < n; q += 4) { const e = Math.min(n, q + 4), s0 = 0.4 + q * w, s1 = 0.4 + e * w, c = (s0 + s1) / 2; k.rgb = t.glassRGB(q % 8 === 0, [0.11, 0.115, 0.118][(q / 4) % 3], (s1 - s0) / 2, 99, BK.slab - 0.32); k.uvMap = (s2, y) => [s2 - c, y - 0.32]; k.wall('glass', s0, s1, 0.3, BK.slab + 0.02, D); k.rgb = null; k.uvMap = null; } // dark plate glass, one long hall behind it (the shop set drew a cubicle a bay)
      paint(BRZ, 0.9); if (lod < 2) { for (let q = 0; q <= n; q++) { const s2 = 0.4 + q * w; k.box('roofkit', s2 - 0.06, s2 + 0.06, 0.3, BK.slab, D, D + 0.14, ['back', 'top', 'bottom']); } k.box('roofkit', 0.4, L - 0.4, 2.7, 2.8, D, D + 0.1, ['back', 'left', 'right']);
        if (i === 0) for (const e of [-1, 1]) { const m = L / 2 + e * 0.55; k.box('roofkit', m - 0.5, m + 0.5, 0.32, 0.55, D, D + 0.08, ['back']); paint([0.45, 0.43, 0.38], 1); k.bar('roofkit', [m - e * 0.35, 1.0, D + 0.12], [m - e * 0.35, 1.75, D + 0.12], 0.035); paint(BRZ, 0.9); } }
      for (const s2 of [0, L - 0.4]) k.box('roofkit', s2, s2 + 0.4, 0.3, BK.slab, D - 0.05, 0, ['back', 'top', 'bottom'], 1, 0.7);
      // the slab: a deep white edge, its underside with lamps let in
      paint(WHITE, 1); { const e = i % 2 ? E - 0.012 : E; /* the short sides end a hair inside the long ones */ k.box('paint', -e, L + e, BK.slab, BK.h, 0, E, ['back', 'bottom'], 1, 0.85); } paint([0.5, 0.49, 0.46], 0.75); k.poly('paint', [[-E, BK.slab, D - 0.1], [L + E, BK.slab, D - 0.1], [L + E, BK.slab, E], [-E, BK.slab, E]], [0, -1, 0]);
      if (lod < 2) { k.rgb = [0.45, L + 2 * E, rnd()]; k.uvMap = (s2, y) => [(s2 + E) / (L + 2 * E), (BK.h - y) / 1.6]; k.wall('streak', -E, L + E, BK.h - 1.6, BK.h, E + 0.006); k.rgb = null; k.uvMap = null; k.resetState(); paint([1, 0.9, 0.7], 1); for (let q = 0; q < n; q++) { const c = 0.4 + (q + 0.5) * w; k.poly('globe', [[c - 0.12, BK.slab - 0.012, 0.35], [c + 0.12, BK.slab - 0.012, 0.35], [c + 0.12, BK.slab - 0.012, 0.6], [c - 0.12, BK.slab - 0.012, 0.6]], [0, -1, 0]); } }
      if (i === 0) { paint([0.05, 0.05, 0.055], 1); for (const s2 of [2.6, L - 2.6]) letters(k, 'roofkit', 'BANK', s2, BK.slab + 0.7, E + 0.01, 0.62, 0.04, lod ? 2 : 0, 0.16); }
    });
    k.resetState(); if (part === 'distant') farOnly(k, [0.3, 0.29, 0.27]); k.grime = 0.8; k.worldPoly('roof', rect(BK.x0 - E, BK.x1 + E, BK.z0 - E, BK.z1 + E).map(([x, z]): V3 => [x, oy + BK.h, z]), [0, 1, 0]);
  },
  proxy: (k, oy, t) => { for (const [a, b] of BFACES) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0.1, L - 0.1, -0.6, BK.slab + 0.2, -0.5); k.box('shadow', -BK.out + 0.06, L + BK.out - 0.06, BK.slab + 0.06, BK.h - 0.05, -0.5, BK.out - 0.06, []); } } });

/** The Hotel New Yorker's base over its shops (1930; NYPL photographs 710161f-a and 1558081 on OldNYC, record 758 of building research 2): pale smooth stone, seven
 *  tall bays of two floors on each front with metal panels between the floors, a fourth floor of small windows between carved blocks, a stepped ledge. The brick starts over it.
 *  Closed since April 1972: hardly a light. The side streets' bays are drawn like Eighth Avenue's: GUESS */
export const NY_BASE = 13.9;
export const newYorkerBase = (fronts: { a: P2; b: P2 }[]): BuildingSpec['build'] => (k, oy, lod, t, part) => {
  const S = onStone(0.42, 0.375, 0.3), P: V3 = [0.09, 0.085, 0.075], D = 0.32, Y1 = 8.9, Y2 = 12.3;
  fronts.forEach(({ a, b }, i) => {
    begin(k, lod, t, 4798 + i * 5); const { fr, L } = t.frameFor(a, b, oy); k.f = { ...fr, ox: fr.ox + fr.nx * D, oz: fr.oz + fr.nz * D };
    if (part === 'distant') { const c: V3 = [0.42, 0.375, 0.3], far = farOnly(k, c); k.col = c; far.windows(0, L, 0.6, Y1, 2, 7, false); k.wall('stone', 0, L, 0, 0.6); far.windows(0, L, Y1, Y2, 1, 21, false); k.box('stone', -D, L + D, Y2, NY_BASE, 0, 0.3, ['back'], 1, 0.5); k.col = null; return; }
    const n = 7, w = L / n, bays = Array.from({ length: n }, (_, q) => (q + 0.5) * w), dark = { lit: 0.01, blinds: 0.6 }, e0 = -D, e1 = L + D;
    paint(S, 0.96); storey(LS, L, 0, Y1, bays.map((c): Group => ({ c, w: 4.9, n: 4, y0: 0.75, y1: 7.9 })), 0.42, { ...dark, mull: 'paint' });
    paint(S, 0.96); storey(LS, L, Y1, Y2, bays.flatMap((c) => [-1.75, 0, 1.75].map((q): Group => ({ c: c + q, w: 1.05, n: 1, y0: Y1 + 0.95, y1: Y1 + 2.55 }))), 0.26, dark);
    paint(S, 0.5); k.poly(LS, [[e0, 0, -0.6], [e1, 0, -0.6], [e1, 0, 0], [e0, 0, 0]], [0, -1, 0]); // its underside, over the shops
    // the two ends turn the corner to the next front
    paint(S, 0.94); for (const [s0, s1] of [[e0, 0], [L, e1]]) k.box(LS, s0, s1, -0.02, Y2, -0.5, 0, ['back', 'top'], 1, 0.8);
    if (lod < 2) {
      for (const c of bays) { paint(P, 1); k.box('paint', c - 2.45, c + 2.45, 3.75, 4.85, -0.42, -0.24, ['back', 'left', 'right'], 1, 0.7); paint([0.17, 0.155, 0.125], 1); for (let q = 0; q < 4; q++) { const s = c - 1.84 + q * 1.225; for (const [r, d] of [[0.34, -0.23], [0.2, -0.22]]) k.wall('paint', s - r, s + r, 4.3 - r, 4.3 + r, d); paint(P, 1); k.wall('paint', s - 0.11, s + 0.11, 4.19, 4.41, -0.21); paint([0.17, 0.155, 0.125], 1); }
        // carved blocks over the fourth floor's windows and a stepped frame at the tall bay's head
        paint(S, 1); for (const q of [-1.75, 0, 1.75]) { k.box(LS, c + q - 0.7, c + q + 0.7, Y1 + 2.62, Y1 + 3.05, 0, 0.2, ['back'], 1, 0.45); k.box(LS, c + q - 0.45, c + q + 0.45, Y1 + 3.05, Y1 + 3.3, 0, 0.12, ['back'], 1, 0.5); } k.box(LS, c - 2.75, c + 2.75, 8.0, 8.22, 0, 0.16, ['back'], 1, 0.45); }
      for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.62, Math.max(0.62, q * w)); paint(S, 1); k.box(LS, s - 0.62, s + 0.62, 0.2, Y1 - 0.35, 0, 0.14, ['back', 'bottom'], 1, 0.8); paint(S, 0.72); for (let r = 0; r < 4; r++) k.wall(LS, s - 0.42 + r * 0.24, s - 0.3 + r * 0.24, 6.4, 7.8, 0.146); }
      paint(S, 1); k.box(LS, e0, e1, Y1 - 0.3, Y1, 0, 0.24, ['back'], 1, 0.4); k.box(LS, e0, e1, 0, 0.3, 0, 0.18, ['back'], 1, 0.5);
      for (let x = 0; x < L - 1; x += 3) { const m = Math.min(L, x + 3); k.rgb = [0.25 + rnd() * 0.4, m - x, rnd()]; k.uvMap = (s, y) => [(s - x) / (m - x), (Y2 - y) / 3]; k.wall('streak', x, m, Y2 - 3, Y2, 0.012); k.rgb = null; k.uvMap = null; }
    }
    paint(S, 1); for (const [y0, y1, d] of [[Y2, Y2 + 0.5, 0.42], [Y2 + 0.5, Y2 + 1.05, 0.26], [Y2 + 1.05, NY_BASE, 0.1]]) k.box(LS, e0 - d, e1 + d, y0, y1, -0.5, d, ['back'], 1, 0.4);
    if (i === 1) { // the flagpole on its carved bracket, no flag since 1972; the long flat marquee on chains over the closed doors
      const c = L / 2; if (lod < 2) { paint(S, 1); k.box(LS, c - 0.3, c + 0.3, 8.3, 9.0, 0, 0.55, ['back'], 1, 0.5); paint([0.3, 0.29, 0.26], 1); k.bar('paint', [c, 8.9, 0.4], [c, 12.6, 4.4], 0.07); }
      paint([0.12, 0.1, 0.075], 0.9); k.box('roofkit', c - 8, c + 8, -0.75, 0.05, 0, 3.0, ['back'], 1, 0.6); if (lod < 2) { paint([0.26, 0.22, 0.16], 1); for (let q = 0; q < 26; q++) k.wall('roofkit', c - 7.8 + q * 0.6, c - 7.45 + q * 0.6, -0.6, -0.12, 3.01); paint(null, 0.8); for (const q of [-7.6, -2.6, 2.6, 7.6]) k.bar('iron', [c + q, 0.05, 2.8], [c + q, 3.3, 0], 0.035); }
    }
  });
  k.resetState();
};
