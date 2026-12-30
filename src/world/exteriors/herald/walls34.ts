/**
 * Fronts whose wall was the wrong color or kind (building research 1, WALLS.md), redrawn from the city's tax photographs of 1983 to 1988: block 780 lots 73 and 75, block 784 lot 18,
 * block 754 lot 51, block 809 lots 60, 64 and 75 (docs/refs/exteriors.md).
 */
import type { MatKey } from '../kit';
import { archRing, paint, storey, type Group } from './mercys';
import { at, bracketed, coping, lights, onBuff, onPaint, onStone, sq, streaks, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const BU: MatKey = 'terracotta_buff', LS: MatKey = 'limestone_smooth', BR: MatKey = 'brick', BP: MatKey = 'brick_paint';
const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

/** 412 Eighth: a narrow tan loft: a dark glazed floor over the shop, two bays of paired windows on two floors, round arches on top, small finials on the parapet */
const tan412: Real = { h: 14.4, out: 0.3, box: { x0: -863.8, x1: -833.7, z0: -643.16, z1: -634.7, street: 'w' }, faces: [{ a: [-863.73, -643.16], b: [-863.9, -634.7] }], cut: { h: 33, ring: [-863.75, -643.18, -833.6, -643.18, -833.6, -634.68, -863.95, -634.68] }, roofs: [{ r: rect(-863.8, -833.7, -643.16, -634.7), h: 14.4 }],
  far: () => ({ c: [0.33, 0.26, 0.15], rows: 4, cols: 4, y1: 13 }), draw: (c) => {
    const { k, L, H, lod } = c, W = onBuff(0.37, 0.29, 0.165), D: V3 = [0.06, 0.055, 0.05], cs = [L * 0.27, L * 0.73], w = L * 0.36; paint(D, 1); k.wall('paint', 0, L, 0, 0.7); lights(c, 0.3, L - 0.3, 0.7, 2.7, 6, 0, D, 0.3); paint(D, 1); k.wall('paint', 0, 0.3, 0.7, 2.7); k.wall('paint', L - 0.3, L, 0.7, 2.7); k.wall('paint', 0, L, 2.7, 3.1);
    for (const [y0, y1, top] of [[3.1, 6.5, 0], [6.5, 9.9, 0], [9.9, H, 1]]) { paint(W, 0.95); storey(BU, L, y0, y1, cs.map((s): Group => ({ c: s, w, n: 2, y0: y0 + 0.75, y1: top ? y0 + 3.3 : y1 - 0.55, arch: !!top })), 0.3, { lit: 0.3, blinds: 0.4, sill: 'stone', mull: 'paint' }); }
    if (lod < 2) { paint(onBuff(0.42, 0.335, 0.2), 1); for (const s of cs) archRing({ c: s, w, n: 1, y0: 10.6, y1: 13.2, arch: true }, BU, 0.28, 0.1); for (const y of [3.1, 6.4, 9.75]) k.box(BU, 0, L, y, y + 0.22, 0, 0.14, ['back'], 1, 0.5); for (const s of [0.28, L / 2, L - 0.28]) { k.box(BU, s - 0.28, s + 0.28, 3.1, H, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.85); k.lathe('stone', [s, H + 0.15, -0.1], [0, 1, 0], [[0.2, 0], [0.12, 0.2], [0.2, 0.42], [0.08, 0.6], [0, 0.72]], lod ? 6 : 10, [false, false]); } } streaks(c, H, 3, 0.012); coping(c, onStone(0.36, 0.31, 0.21));
  } };
/** 410 Eighth (780.json of building research, the city's photograph of the 1980s, grade C): an old house front of three bays: a wide band of dark windows on the second floor, arched windows with
 *  hoods on the third and fourth, a cornice. The brick's color is a GUESS */
const arch410: Real = { out: 0.6, far: () => ({ c: [0.2, 0.12, 0.085], rows: 3, cols: 3, y1: 9 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.62, 0.62, 0.66], T: V3 = [0.12, 0.085, 0.06], top = H - 1.25, h = (top - 3.1) / 2, cs = [0.2, 0.5, 0.8].map((q) => q * L); paint(W, 0.95); k.wall(BR, 0, L, 0, 0.55); k.wall(BR, 0, L, 2.55, 3.1); lights(c, 0.35, L - 0.35, 0.55, 2.55, 7, 0, T, 0.35); paint(W, 0.95); for (const [a, b] of [[0, 0.35], [L - 0.35, L]]) k.wall(BR, a, b, 0.55, 2.55);
  for (const f of [0, 1]) { const y = 3.1 + f * h, gs = cs.map((s): Group => ({ c: s, w: 1.05, n: 1, y0: y + 0.62, y1: y + h - 1.05, arch: true })); paint(W, 0.95); storey(BR, L, y, y + h, gs, 0.2, { lit: 0.35, blinds: 0.45, sill: 'stone' }); if (lod < 2) for (const g of gs) { paint(T, 1); archRing(g, 'paint', 0.2, 0.16); k.box('paint', g.c - 0.09, g.c + 0.09, g.y1 + 0.42, g.y1 + 0.78, 0, 0.2, ['back'], 1, 0.6); } }
  if (lod < 2) { paint(T, 1); k.box('paint', 0, L, 2.86, 3.08, 0, 0.16, ['back'], 1, 0.45); } streaks(c, top, 2.4, 0.012); bracketed(c, 1.25, 0.6, T, 0.8);
} };
/** 416 Eighth and its side on W 31st, one low house: two storeys of tan brick, a band of windows upstairs */
const tan416: Real = { far: () => ({ c: [0.36, 0.29, 0.18] }), draw: (c) => {
  const { k, L, H } = c, W = onBuff(0.4, 0.32, 0.195), n = Math.max(2, Math.round(L / 2.4)); paint(W, 0.95); storey(BU, L, 0, H, [{ c: L / 2, w: L - 1.1, n, y0: 0.65, y1: Math.min(2.25, H - 0.6) }], 0.2, { lit: 0.35, blinds: 0.3, mull: 'paint', sill: 'stone' }); void k; streaks(c, H, 0.9, 0.012); coping(c, onStone(0.42, 0.38, 0.29));
} };
/** 243 W 34th: narrow, tan brick, one tall opening, its upper half boarded pale, under a low curved gable */
const tan243: Real = { h: 5.3, box: { x0: -763.6, x1: -757.2, z0: -949.2, z1: -923.55, street: 's' }, cut: { h: 17, ring: [-763.6, -923.38, -757.13, -923.63, -757.22, -949.3, -763.7, -949.2] }, roofs: [{ r: rect(-763.6, -757.2, -949.2, -923.55), h: 5.3 }], far: () => ({ c: [0.42, 0.36, 0.25] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.46, 0.39, 0.265), a = 0.9, b = L - 0.9; paint(W, 0.95); storey(BU, L, 0, H, [{ c: L / 2, w: b - a, n: 3, y0: 0.7, y1: 4.0 }], 0.28, { lit: 0.2, blinds: 0.2, mull: 'paint', sill: 'stone' });
  paint([0.45, 0.47, 0.47], 0.9); k.wall('paint', a, b, 2.3, 4.0, lod === 2 ? 0.01 : -0.14); paint([0.1, 0.1, 0.1], 1); if (lod < 2) k.box('paint', a, b, 2.22, 2.34, -0.28, -0.1, ['back']);
  const N = lod ? 6 : 14, A: V3[] = [], B: V3[] = []; for (let i = 0; i <= N; i++) { const q = i / N; A.push([q * L, H - 0.02, 0]); B.push([q * L, H + 0.12 + 0.75 * Math.sin(Math.PI * q), 0]); } paint(W, 1); k.strip(BU, A, B); paint(onStone(0.45, 0.41, 0.32), 1); if (lod < 2) k.strip(LS, B, B.map(([s, y]): V3 => [s, y, -0.35]), true); if (lod < 2) k.strip(LS, B.map(([s, y]): V3 => [s, y - 0.16, 0.08]), B.map(([s, y]): V3 => [s, y + 0.02, 0.08])); streaks(c, H, 1.6, 0.012);
} };
/** 312-338 W 31st: a warehouse of 1953 in white panels, three long ribbons of windows from end to end over the street floor, a blank bay at its east end */
const ribbons312: Real = { far: () => ({ c: [0.5, 0.49, 0.46], rows: 3, cols: 26, y0: 0.6, y1: 9.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.56, 0.55, 0.515), a = 5.5, b = L - 1.4, h = (H - 1.0) / 3, n = Math.round((b - a) / 7.2), w = (b - a) / n; for (const [p, q] of [[0, a], [b, L]]) { paint(W, 0.96); k.wall(BP, p, q, 0, H); }
  for (let f = 0; f < 3; f++) { const y = 0.5 + f * h; paint(W, 0.96); k.wall(BP, a, b, f ? y - h + 2.0 : 0, y, 0); for (let q = 0; q < n; q++) lights(c, a + q * w, a + (q + 1) * w, y, y + 2.0, 6, lod === 2 ? 0 : -0.12, [0.2, 0.2, 0.19], 0.3); if (lod < 2) { paint(W, 0.8); k.poly(BP, [[a, y, -0.12], [a, y, 0], [b, y, 0], [b, y, -0.12]], [0, 1, 0]); k.poly(BP, [[a, y + 2, 0], [a, y + 2, -0.12], [b, y + 2, -0.12], [b, y + 2, 0]], [0, -1, 0]); k.poly(BP, [[a, y, 0], [a, y, -0.12], [a, y + 2, -0.12], [a, y + 2, 0]], [1, 0, 0]); k.poly(BP, [[b, y, -0.12], [b, y, 0], [b, y + 2, 0], [b, y + 2, -0.12]], [-1, 0, 0]); } }
  paint(W, 0.96); k.wall(BP, a, b, 0.5 + 2 * h + 2.0, H, 0); if (lod < 2) { paint([0.3, 0.295, 0.275], 1); for (let s = 1.4; s < L; s += 1.4) if (s < a) k.wall('paint', s - 0.008, s + 0.008, 0, H, 0.004); } streaks(c, H, 2, 0.012); coping(c, W);
} };
/** 156-160 W 34th: a loft of brown brick, eight even rows of windows in pairs with stone sills, a dark cornice; the lowest floor glazed with the shops */
const brown156: Real = { out: 0.8, far: () => ({ c: [0.17, 0.125, 0.09], rows: 9, cols: 12, y1: 39.5 }), draw: (c) => {
  const { k, L, H, lod } = c, B: V3 = [0.48, 0.58, 0.68], n = 6, y1 = 4.1, top = H - 2.0, h = (top - y1) / 8, b = (L - 1.2) / n; paint([0.1, 0.09, 0.08], 1); k.wall('paint', 0, L, 0, 0.6); lights(c, 0.5, L - 0.5, 0.6, 3.5, 12, 0, [0.08, 0.075, 0.07], 0.35); paint([0.1, 0.09, 0.08], 1); for (const [p, q] of [[0, 0.5], [L - 0.5, L]]) k.wall('paint', p, q, 0.6, 3.5); k.wall('paint', 0, L, 3.5, y1);
  for (let f = 0; f < 8; f++) { const y = y1 + f * h; paint(B, 0.94); storey(BR, L, y, y + h, at(L, n, 0.6).flatMap((s) => sq([s - b * 0.23, s + b * 0.23], b * 0.36, y + 0.95, y + h - 0.75)), 0.24, { lit: 0.3, blinds: 0.5, sill: 'stone' }); if (lod < 2) { paint(onStone(0.36, 0.32, 0.25), 1); for (const s of at(L, n, 0.6)) k.box(LS, s - b * 0.43, s + b * 0.43, y + h - 0.75, y + h - 0.45, 0, 0.05, ['back'], 1, 0.6); } }
  if (lod < 2) for (let q = 0; q <= n; q++) { const s = 0.6 + q * b; paint(B, 1); k.box(BR, Math.max(0, s - 0.28), Math.min(L, s + 0.28), y1, top, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.85); } paint(B, 1); k.wall(BR, 0, L, top, H); bracketed(c, 1.7, 0.8, [0.09, 0.075, 0.06], 0.85); streaks(c, top, 7, 0.03);
} };
/** 126 W 34th: an old house behind a screen of the 1960s: upright pale metal ribs in a plain frame, a blank band over them, a white board as tall as a floor. The covering's year is not
 *  known: GUESS that it was there in 1974 */
const screen126: Real = { out: 0.3, far: () => ({ c: [0.4, 0.385, 0.34] }), draw: (c) => {
  const { k, L, H, lod } = c, F: V3 = [0.43, 0.42, 0.385], y1 = 2.3, y2 = H - 4.2; paint([0.58, 0.57, 0.53], 0.95); k.box('roofkit', 0.25, L - 0.25, 0.1, y1 - 0.2, 0, 0.3, ['back'], 1, 0.7); paint(F, 0.9); k.wall('paint', 0, L, 0, y1); k.wall('paint', 0, 0.55, y1, H); k.wall('paint', L - 0.55, L, y1, H); paint([0.2, 0.195, 0.175], 0.85); k.wall('paint', 0.55, L - 0.55, y1 - (lod === 2 ? 0 : 0.35), y2 + (lod === 2 ? 0 : 0.35), lod === 2 ? 0 : -0.1); paint(F, 0.95); k.wall('paint', 0.55, L - 0.55, y2, H);
  if (lod < 2) { paint([0.47, 0.45, 0.4], 1); const m = Math.round((L - 1.1) / (lod ? 0.55 : 0.28)); for (let q = 0; q < m; q++) { const s = 0.55 + ((q + 0.5) * (L - 1.1)) / m; k.box('paint', s - 0.055, s + 0.055, y1, y2, -0.1, 0.05, ['back', 'top', 'bottom'], 1, 0.75); } for (let y = y2 + 0.7; y < H; y += 0.7) { paint([0.28, 0.27, 0.25], 1); k.wall('paint', 0.55, L - 0.55, y - 0.012, y + 0.012, 0.004); } paint(F, 1); k.box('paint', 0.4, L - 0.4, y1 - 0.12, y1 + 0.2, 0, 0.22, ['back'], 1, 0.5); for (const s of [0.55, L - 0.55]) k.box('paint', s - 0.1, s + 0.1, y1, H, 0, 0.12, ['back', 'top'], 1, 0.8); }
  streaks(c, y2, 5, 0.056); streaks(c, H, 2.4, 0.01); coping(c, [0.4, 0.39, 0.36]);
} };
/** 134 W 34th: white metal ribs over blank gray brick inside a dark frame, a shallow hood over the shop. The covering's year is not known: GUESS for 1974 */
const ribs134: Real = { out: 0.3, far: () => ({ c: [0.34, 0.33, 0.31] }), draw: (c) => {
  const { k, L, H, lod } = c, ym = H * 0.5, G = onPaint(0.3, 0.295, 0.275); paint([0.07, 0.068, 0.065], 1); k.wall('paint', 0, 0.45, 0, H); k.wall('paint', L - 0.45, L, 0, H); k.wall('paint', 0.45, L - 0.45, 0, 1.0); paint(G, 0.95); k.wall(BP, 0.45, L - 0.45, 1.0, ym); paint([0.26, 0.255, 0.24], 0.9); k.wall('paint', 0.45, L - 0.45, ym - (lod === 2 ? 0 : 0.25), H - (lod === 2 ? 0.5 : 0.2), lod === 2 ? 0 : -0.06); paint([0.07, 0.068, 0.065], 1); k.wall('paint', 0.45, L - 0.45, H - 0.5, H);
  if (lod < 2) { paint([0.62, 0.61, 0.57], 1); const m = lod ? 11 : 19; for (let q = 0; q < m; q++) { const s = 0.45 + ((q + 0.5) * (L - 0.9)) / m; k.box('paint', s - 0.075, s + 0.075, ym, H - 0.5, -0.06, 0.14, ['back', 'top', 'bottom'], 1, 0.85); } paint([0.5, 0.49, 0.46], 1); k.box('paint', 0.45, L - 0.45, ym - 0.1, ym + 0.06, 0, 0.16, ['back'], 1, 0.6); k.box('paint', 0.45, L - 0.45, H - 0.56, H - 0.42, 0, 0.16, ['back'], 1, 0.6); paint([0.07, 0.068, 0.065], 1); for (const [p, q] of [[0, 0.45], [L - 0.45, L]]) k.box('paint', p, q, 0, H, 0, 0.18, ['back', 'top'], 1, 0.8); k.box('paint', 0, L, 0.7, 1.0, 0, 0.3, ['back'], 1, 0.5); }
  streaks(c, ym - 0.1, 3, 0.012); coping(c, [0.1, 0.1, 0.1]);
} };
/** on W 34th from Sixth to Seventh (w34.ts) */
export const WALLS34: Record<number, Real> = { 2599: brown156, 2938: screen126, 2462: ribs134 };
/** west of Seventh (west.ts) */
export const WALLS_WEST: Record<number, Real> = { 1452: tan412, 1454: arch410, 1562: tan416, 2353: tan416, 3404: tan243, 1897: ribbons312 };
