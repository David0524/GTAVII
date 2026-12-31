/**
 * Three houses between Seventh and Eighth for Mission 7 (block 780), after the city's tax photographs of 1983 to 1988, looked at directly (80snyc.bdon.org, block 780 lots 17, 19 and 71)
 * and building research 2's record (780.json): a fur loft of about 1922 at 239-241 W 30th (proven, B), the white parking garage of 1957 beside it (C), and the
 * dark tower of 1926 at 254-256 W 31st (C: its front stands in deep shadow, so its windows are counted, its brick and its shops a GUESS).
 */
import type { MatKey } from '../kit';
import { archRing, paint, storey, type Group } from './mercys';
import { foot, upright } from './ninth34';
import { coping, lights, onBuff, onPaint, onStone, sq, streaks, type Real } from './real34';

type V3 = [number, number, number];
const BU: MatKey = 'terracotta_buff', LS: MatKey = 'limestone_smooth', BR: MatKey = 'brick', BP: MatKey = 'brick_paint';

/** 239-241 W 30th: a white stone base, a wide flat arch between two pedimented doors; tan brick over it, four open galleries on half columns up the middle, a row of small
 *  windows, a deep cornice */
const loft239: Real = { noShop: true, out: 0.9, far: () => ({ c: [0.27, 0.205, 0.13], rows: 5, cols: 4, y0: 5.4, y1: 20.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.36, 0.255, 0.15), S = onStone(0.56, 0.54, 0.48), B0 = 5.1, top = H - 1.5, h = (top - B0) / 5, m = L / 2, G = 2.15, sd = [L * 0.135, L * 0.865]; foot(c, S, 0.05);
  // the base
  const arch: Group = { c: m, w: 3.9, n: 4, y0: 0.06, y1: 2.35, arch: true }, doors = sd.map((s): Group => ({ c: s, w: 1.3, n: 1, y0: 0.02, y1: 2.65 })); paint(S, 0.95); storey(LS, L, 0, B0 - 0.45, [doors[0], arch, doors[1]], 0.42, { lit: 0.45, whole: true, blinds: 0, mull: 'paint' });
  paint(S, 1); k.box(LS, 0, L, B0 - 0.45, B0 - 0.2, 0, 0.16, ['back'], 1, 0.5); k.box(LS, 0, L, B0 - 0.2, B0, 0, 0.34, ['back'], 1, 0.4); if (lod < 2) { archRing(arch, LS, 0.34, 0.1); k.box(LS, m - 0.17, m + 0.17, 4.15, 4.62, 0, 0.24, ['back'], 1, 0.6);
    for (const s of sd) { for (const e of [-1, 1]) k.box(LS, s + e * 0.83 - 0.14, s + e * 0.83 + 0.14, 0, 2.7, 0, 0.13, ['back', 'top'], 1, 0.7); k.box(LS, s - 1.1, s + 1.1, 2.7, 2.94, 0, 0.26, ['back'], 1, 0.5); const P: V3[] = [[s - 1.14, 2.94, 0.27], [s + 1.14, 2.94, 0.27], [s, 3.62, 0.27]]; k.poly(LS, P, [0, 0, 1]); for (const [a, b] of [[P[2], P[0]], [P[1], P[2]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V3 = [-(b[1] - a[1]) / l * -1, (b[0] - a[0]) / l * -1, 0]; if (n[1] < 0) { n[0] *= -1; n[1] *= -1; } k.poly(LS, [[a[0], a[1], 0.27], [b[0], b[1], 0.27], [b[0], b[1], 0], [a[0], a[1], 0]], n, 0.8); } } // a pediment on two flat pilasters
    for (const e of [-1, 1]) k.box(LS, m + e * 2.16 - 0.13, m + e * 2.16 + 0.13, 0, 2.35, 0, 0.1, ['back', 'top'], 1, 0.7); }
  // five storeys: a window each side, the galleries between
  for (let f = 0; f < 5; f++) { const y = B0 + f * h, y0 = y + 0.72, y1 = y + h - 0.5, side = sd.map((s): Group => ({ c: s, w: 1.05, n: 1, y0, y1: f ? y1 : y1 - 0.45, arch: !f }));
    if (f < 4) { const a = m - G, b = m + G, gy0 = y + 0.18, gy1 = y + h - 0.24;
      paint(W, 0.95); storey(BU, L, y, y + h, side, 0.22, { lit: 0.3, blinds: 0.4, sill: LS }); paint(S, 0.9); k.box(LS, a - 0.12, b + 0.12, y - 0.02, gy0, 0, 0.2, ['back'], 1, 0.5);
      paint([0.1, 0.095, 0.085], 0.9); k.box('paint', a, b, gy0, gy1, 0, 0.012, ['back'], 1, 1); lights(c, a + 0.12, b - 0.12, gy0 + 0.62, gy1 - 0.12, 6, 0.014, [0.09, 0.08, 0.07], 0.35);
      if (lod < 2) { paint(S, 0.95); for (const s of [a, a + (2 * G) / 3, a + (4 * G) / 3, b]) { k.lathe(LS, [s, gy0, 0.13], [0, 1, 0], [[0.17, 0], [0.17, 0.12], [0.13, 0.16], [0.115, gy1 - gy0 - 0.22], [0.18, gy1 - gy0 - 0.08], [0.18, gy1 - gy0]], lod ? 7 : 12, [false, false]); } k.box(LS, a - 0.1, b + 0.1, gy1, gy1 + 0.24, 0, 0.3, ['back'], 1, 0.45);
        paint(S, 0.85); k.box(LS, a, b, gy0 + 0.52, gy0 + 0.6, 0.12, 0.2, [], 1, 0.6); const n = lod ? 12 : 24; for (let q = 0; q < n; q++) { const s = a + ((q + 0.5) * 2 * G) / n; k.box(LS, s - 0.035, s + 0.035, gy0, gy0 + 0.52, 0.13, 0.19, ['top', 'bottom', 'back'], 0.9, 0.6); } } }
    else { paint(W, 0.95); storey(BU, L, y, y + h, [side[0], ...[-1.25, 0, 1.25].map((e): Group => ({ c: m + e, w: 0.92, n: 1, y0: y + 0.95, y1: y1 - 0.1 })), side[1]].sort((p, q) => p.c - q.c), 0.22, { lit: 0.3, blinds: 0.4, sill: LS }); }
    if (lod < 2) { paint(S, 0.95); for (const g of side) if (g.arch) archRing(g, LS, 0.26, 0.09); else k.box(LS, g.c - 0.72, g.c + 0.72, g.y1, g.y1 + 0.24, 0, 0.05, ['back'], 1, 0.8); if (f) { paint([W[0] * 0.75, W[1] * 0.75, W[2] * 0.75], 1); for (const [a, b] of f < 4 ? [[0, m - G - 0.12], [m + G + 0.12, L]] : [[0, L]]) k.box(BU, a, b, y - 0.05, y + 0.06, 0, 0.05, ['back'], 1, 0.7); } } }
  paint(S, 1); k.wall(LS, 0, L, top, H); if (lod < 2) { k.box(LS, 0, L, top, top + 0.24, 0, 0.14, ['back'], 1, 0.5); const n = Math.round(L / 0.62); for (let q = 0; q < n; q++) { const s = ((q + 0.5) * L) / n; k.box(LS, s - 0.09, s + 0.09, top + 0.42, top + 0.7, 0, 0.5, ['back', 'top'], 0.9, 0.4); } } k.box(LS, 0, L, top + 0.7, top + 0.98, 0, 0.85, ['back'], 1, 0.3); k.box(LS, 0, L, H - 0.14, H + 0.06, -0.3, 0.1, ['bottom'], 1, 0.8); streaks(c, top, 3, 0.012);
} };

/** 225-237 W 30th, a parking garage right through to W 31st: white-painted brick, long open strips over the entrance floor cut by short posts, the round plates of tie rods between the
 *  rows, a tall skeleton sign. The W 31st side is not in the photograph: the same wall there is a GUESS */
const garage225: Real = { noShop: true, out: 0.4, far: () => ({ c: [0.44, 0.43, 0.4], rows: 5, cols: 6, y0: 5, y1: 23 }), draw: (c) => {
  const { k, L, H, lod, rnd } = c, W = onPaint(0.5, 0.49, 0.455), g = 3.9, h = (H - g - 0.9) / 5, D = 1.7, big = L > 20, DARK: V3 = [0.055, 0.053, 0.05];
  // the strips: first post a good way in from the west end
  const a0 = big ? 4.6 : 0.8, cut = big ? [0, 0.105, 0.225, 0.52, 0.64, 0.83, 1] : [0, 1], strips = (foot(c, onStone(0.4, 0.38, 0.33), 0.04), cut).slice(1).map((q, i): [number, number] => [a0 + cut[i] * (L - a0 - 1.4) + (i ? 0.5 : 0), a0 + q * (L - a0 - 1.4)]);
  const holes = (y0: number, y1: number, hs: { s0: number; s1: number; y0: number; y1: number }[]) => { paint(W, 0.95); c.t.wallWithHoles(k, BP, 0, L, y0, y1, lod === 2 ? [] : hs.map((o) => ({ ...o, arch: false })), 0); for (const o of hs) { if (lod === 2) { paint(DARK, 1); k.wall('paint', o.s0, o.s1, o.y0, o.y1, 0.012); continue; }
    paint(DARK, 1); k.wall('paint', o.s0, o.s1, o.y0, o.y1, -D, [0.5, 0.5, 1, 1]); paint(W, 0.45); k.poly(BP, [[o.s0, o.y0, 0], [o.s0, o.y0, -D], [o.s0, o.y1, -D], [o.s0, o.y1, 0]], [1, 0, 0]); k.poly(BP, [[o.s1, o.y0, -D], [o.s1, o.y0, 0], [o.s1, o.y1, 0], [o.s1, o.y1, -D]], [-1, 0, 0]); paint([0.2, 0.19, 0.175], 0.8); k.poly('stone', [[o.s0, o.y0, 0], [o.s1, o.y0, 0], [o.s1, o.y0, -D], [o.s0, o.y0, -D]], [0, 1, 0]); k.poly('stone', [[o.s0, o.y1, -D], [o.s1, o.y1, -D], [o.s1, o.y1, 0], [o.s0, o.y1, 0]], [0, -1, 0], 0.35); } };
  const at = big ? [L * 0.3, L * 0.62] : [], w = 6.2; holes(0, g, at.map((s) => ({ s0: s - w / 2, s1: s + w / 2, y0: 0, y1: 3.3 }))); if (lod < 2) for (const s of at) { paint([0.32, 0.26, 0.05], 1); k.box('paint', s - w / 2, s + w / 2, 3.3, 3.62, 0, 0.12, ['back'], 1, 0.7); for (const e of [-1, 1]) { k.lathe('roofkit', [s + e * (w / 2 - 0.1), 0, 0.14], [0, 1, 0], [[0.13, 0], [0.13, 0.95], [0.05, 1.05]], 8, [false, true]); } k.col = [0.85, 0.8, 0.66]; for (const e of [-1.4, 1.4]) k.box('globe', s + e - 0.6, s + e + 0.6, 3.2, 3.26, -0.9, -0.8, ['top']); k.col = null; }
  for (let f = 0; f < 5; f++) { const y = g + f * h; holes(y, y + h, strips.map(([s0, s1]) => ({ s0, s1, y0: y + 1.15, y1: y + 2.6 })));
    if (lod < 2) { for (const [s0, s1] of strips) { paint([0.09, 0.088, 0.08], 1); const n = Math.max(2, Math.round((s1 - s0) / 1.1)); for (let q = 1; q < n; q++) { const s = s0 + ((s1 - s0) * q) / n; k.box('paint', s - 0.03, s + 0.03, y + 1.15, y + 2.6, -0.22, -0.16, ['top', 'bottom']); } k.box('paint', s0, s1, y + 1.62, y + 1.67, -0.2, -0.16, ['left', 'right']);
        for (let s = s0 + 1.1 + rnd(); s < s1 - 1.1; s += 2.3 + rnd() * 1.4) if (rnd() < 0.55) { const col = ([[0.2, 0.03, 0.025], [0.03, 0.05, 0.12], [0.26, 0.25, 0.22], [0.05, 0.05, 0.05], [0.2, 0.15, 0.05]] as V3[])[Math.floor(rnd() * 5)]; paint(col, 0.6); k.box('paint', s - 0.85, s + 0.85, y + 1.15, y + 1.38, -1.3, -0.7, ['bottom'], 1, 0.7); paint([0.03, 0.035, 0.04], 1); k.box('paint', s - 0.66, s + 0.66, y + 1.38, y + 1.76, -1.25, -0.8, ['bottom'], 1, 1); } } // hoods and roofs of parked cars over the rail
      paint([0.16, 0.13, 0.1], 1); if (big) for (let s = 2.4; s < L - 1; s += 5.1) k.lathe('roofkit', [s, y + 0.55, 0], [0, 0, 1], [[0.13, 0], [0.13, 0.025], [0.04, 0.05], [0, 0.05]], 8, [false, false]); } }
  paint(W, 1); k.wall(BP, 0, L, H - 0.9, H); streaks(c, H - 0.1, 3.2, 0.012); coping(c, [0.12, 0.115, 0.11]); if (big) upright(c, L * 0.31, g + 1.2, g + 1.2 + 2.95 * h, 'PARK&LOCK', [0.06, 0.055, 0.05], [0.1, 0.09, 0.08], [1.1, 0.3, 0.08], 1.15, true);
} };

/** 254-256 W 31st: fifteen storeys of dark brown brick, small single windows, flat piers that run up into a stepped parapet */
const tower254: Real = { out: 0.35, noBlade: true, far: () => ({ c: [0.105, 0.075, 0.058], rows: 14, cols: 6, y0: 0.6, y1: 47 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.235, 0.245, 0.27], n = 14, top = H - 1.2, h = top / n, cs = [0.1, 0.27, 0.42, 0.58, 0.73, 0.9].map((q) => q * L), P = [0, 0.185, 0.5, 0.815, 1].map((q) => q * L);
  for (let f = 0; f < n; f++) { const y = f * h; paint([W[0] * (0.94 + ((f * 0.37) % 1) * 0.12), W[1] * (0.94 + ((f * 0.37) % 1) * 0.12), W[2] * (0.94 + ((f * 0.37) % 1) * 0.12)], 0.95); storey(BR, L, y, y + h, sq(cs, 1.12, y + 0.85, y + h - 0.62), 0.2, { lit: 0.22, blinds: 0.45, sill: lod === 0 ? 'stone' : null }); }
  if (lod < 2) { paint([W[0] * 1.12, W[1] * 1.12, W[2] * 1.12], 1); for (const s of P) { const q = Math.min(L - 0.42, Math.max(0.42, s)); k.box(BR, q - 0.42, q + 0.42, 0, top - (s === P[2] ? 0 : h), 0, 0.22, ['back', 'bottom'], 1, 0.85); } paint(onStone(0.3, 0.26, 0.21), 1); for (const y of [0, 2 * h, (n - 3) * h]) k.box(LS, 0, L, y, y + 0.26, 0, 0.28, ['back'], 1, 0.5); }
  paint(W, 1); k.wall(BR, 0, L, top, H); for (const [a, b, e] of [[0.12, 0.88, 0.9], [0.3, 0.7, 1.9], [0.42, 0.58, 2.8]] as const) k.box(BR, a * L, b * L, H - 0.05, H + e, -0.45, 0.05, ['bottom'], 1, 0.85); streaks(c, top, 5, 0.012); coping(c, onStone(0.27, 0.235, 0.19));
} };
export const WEST30: Record<number, Real> = { 2848: loft239, 2398: garage225, 2838: tower254 };
