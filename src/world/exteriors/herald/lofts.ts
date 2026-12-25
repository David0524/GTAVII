/**
 * Pale lofts of the 1920s that stood dark red in our first round: after the city's tax photographs of 1983 to 1988 (block 758 lot 82, block 754 lot 78, block 784 lot 54;
 * docs/refs/exteriors.md) and building research 2's comparison (IN_GAME.md). The map has the two towers as one box each; their steps at the top are drawn from the pictures.
 */
import { letters, lettersWidth } from '../props';
import type { MatKey } from '../kit';
import { paint, storey, type Group } from './mercys';
import { at, coping, onBuff, onPaint, onStone, streaks, type C, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const BU: MatKey = 'terracotta_buff', LS: MatKey = 'limestone_smooth', BP: MatKey = 'brick_paint';
interface Loft { wall: V3; base: V3; far: V3; /** x0, x1, z0, z1 of the whole house and the sides that step back */ r: [number, number, number, number]; west: boolean; north: boolean; top: number; steps: [number, number][]; bay: number; rows: number; bands: boolean }
/** a block standing back from the streets on the roof below it: four walls with their windows, a parapet, a roof */
function block(c: C, oy: number, [x0, x1, z0, z1]: Loft['r'], y0: number, y1: number, o: Loft) {
  const { k, t } = c, keep = k.f; for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as [P2, P2][]) {
    const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const n = Math.max(1, Math.round((y1 - y0 - 1) / 3.7)), h = (y1 - y0 - 1) / n, m = Math.max(1, Math.round((L - 1) / o.bay));
    for (let f = 0; f < n; f++) { const y = y0 + f * h; paint(o.wall, 0.95); storey(BU, L, y, f === n - 1 ? y1 : y + h, at(L, m, 0.5).map((s): Group => ({ c: s, w: o.bay * 0.6, n: 3, y0: y + 0.95, y1: y + h - 0.6 })), 0.2, { lit: 0.25, blinds: 0.35, mull: 'paint' }); }
    parapet(c, L, y1, o);
  }
  k.f = keep; paint([0.11, 0.105, 0.1], 0.8); k.worldPoly('roof', [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => [x, oy + y1 - 0.25, z] as V3), [0, 1, 0]);
}
/** the wall's top: a pale coping, the piers' heads standing over it */
const parapet = ({ k, lod }: C, L: number, y: number, o: Loft) => { paint(o.base, 1); k.box(LS, 0, L, y - 0.05, y + 0.2, -0.35, 0.08, ['bottom'], 1, 0.6); if (lod < 2) for (const s of [0.6, ...at(L, Math.max(1, Math.round((L - 1) / o.bay)), 0.5).map((q) => q + o.bay / 2)]) if (s < L) k.box(LS, Math.max(0, s - 0.55), Math.min(L, s + 0.55), y + 0.2, y + 0.75, -0.3, 0.05, ['bottom'], 1, 0.7); };
const loft = (o: Loft): Real => {
  const [x0, x1, z0, z1] = o.r, sh = 5.1, h = o.top - sh - o.steps.reduce((a, [, e]) => a + e, 0);
  return { h, shopH: sh - 0.3, cut: { h: o.top + 3, ring: [x0 - 0.05, z0 - 0.05, x1 + 0.02, z0 - 0.05, x1 + 0.02, z1 + 0.05, x0 - 0.05, z1 + 0.05] }, roofs: [{ r: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], h }], far: (i) => ({ c: o.far, rows: o.rows + 2, cols: i === 1 ? 6 : 10 }), draw: (c) => {
    const { k, L, H, lod, i } = c, n = Math.max(1, Math.round((L - 1.4) / o.bay)), b = (L - 1.4) / n, cs = at(L, n, 0.7), oy = k.f.oy, y1 = 8.4, m = o.rows, e = (H - 0.8 - y1) / m;
    for (const f of [0, 1]) { const y = f * 4.2; paint(o.base, 0.95); storey(LS, L, y, y + 4.2, cs.map((s): Group => ({ c: s, w: b - 1.15, n: 4, y0: y + 0.75, y1: y + 3.6 })), 0.32, { lit: 0.3, blinds: 0.2, mull: 'paint' }); }
    for (let f = 0; f < m; f++) { const y = y1 + f * e; paint(o.wall, 0.95); storey(BU, L, y, f === m - 1 ? H : y + e, cs.map((s): Group => ({ c: s, w: b * 0.66, n: 3, y0: y + 0.95, y1: y + e - 0.6 })), 0.22, { lit: 0.28, blinds: 0.35, mull: 'paint', sill: lod ? null : 'stone' }); }
    if (lod < 2) { paint(o.base, 1); if (o.bands) for (const y of [y1 - 0.25, y1 + e * (m - 1) - 0.2]) k.box(LS, 0, L, y, y + 0.45, 0, 0.3, ['back'], 1, 0.4); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.35, Math.max(0.35, 0.7 + q * b)); paint(o.base, 0.97); k.box(LS, s - 0.35, s + 0.35, 0, y1, 0, 0.14, ['back', 'bottom', 'top'], 1, 0.85); paint(o.wall, 1); k.box(BU, s - 0.32, s + 0.32, y1, H, 0, 0.09, ['back', 'bottom', 'top'], 1, 0.9); } }
    parapet(c, L, H, o); streaks(c, H, 6, 0.1);
    if (i === 0) { let y = H, q = 0; for (const [inset, up] of o.steps) { q += inset; block(c, oy, [x0 + (o.west ? q : 0.4), x1 - 0.4, z0 + (o.north ? q : 0.4), z1 - 0.4], y - 0.4, y + up, o); y += up; } }
  } };
};
/** 440-448 Ninth Avenue: tan brick over a three-storey paler base, a ledge over it and one near the top, two steps */
export const ninth440 = loft({ wall: onBuff(0.43, 0.36, 0.235), base: onStone(0.45, 0.4, 0.29), far: [0.38, 0.32, 0.22], r: [-1139.38, -1079.2, -983.36, -953.22], west: true, north: true, top: 75.1, steps: [[2.6, 7.4], [2.6, 7.2]], bay: 5.6, rows: 11, bands: true });
/** 362-370 Ninth Avenue: one even light gray-buff from the sidewalk to the roof, triple windows, pier heads over the parapet, two small steps */
export const ninth362 = loft({ wall: onBuff(0.43, 0.4, 0.345), base: onStone(0.42, 0.39, 0.335), far: [0.39, 0.365, 0.31], r: [-1137.79, -1070.38, -656.91, -626.87], west: true, north: true, top: 72.6, steps: [[2.4, 7.2], [2.4, 3.9]], bay: 5.2, rows: 12, bands: false });

/** 218-222 W 35th: two storeys of white painted brick, wide windows upstairs, a long red board over the shops. The picture shows part of the lot; the rest alike: GUESS */
export const white218: Real = { h: 3.9, cut: { h: 17, ring: [-667.14, -976.15, -690.2, -976.12, -690.1, -955.4, -667.1, -955.43] }, box: { x0: -690.1, x1: -667.2, z0: -976.08, z1: -955.47, street: 'n' }, roofs: [{ r: [[-690.05, -955.47], [-667.16, -955.48], [-667.25, -976.1], [-690.14, -976.07]], h: 3.9 }], far: () => ({ c: [0.5, 0.49, 0.46], rows: 1, cols: 6, y1: 3 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.55, 0.54, 0.5); paint(W, 0.94); storey(BP, L, 0, H, [[0.9, 2], [6.0, 8.0], [11.6, 2.8], [15.1, 2.8], [18.9, 3.2]].map(([a, w]): Group => ({ c: a + w / 2, w, n: w > 5 ? 5 : 2, y0: 1.0, y1: 2.85 })), 0.2, { lit: 0.35, blinds: 0.3, mull: 'paint', sill: 'stone' });
  paint([0.42, 0.09, 0.03], 1); k.box('roofkit', 0.3, 11, 0.02, 0.8, 0, 0.18, ['back'], 1, 0.7); const t = 'SEWING MACHINES BOUGHT & SOLD', h = Math.min(0.5, (0.5 * 9.8) / lettersWidth(t, 0.5, 0.12)); paint([0.62, 0.58, 0.48], 1); letters(k, 'roofkit', t, 5.65, 0.2, 0.185, h, 0.02, lod ? 2 : 0, 0.12); streaks(c, H, 1.2, 0.012); coping(c, [0.5, 0.49, 0.46]);
} };
export const LOFTS: Record<number, Real> = { 1144: ninth440, 839: ninth362, 338: white218 };
