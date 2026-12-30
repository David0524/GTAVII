/** W 23rd Street at Eighth Avenue, where the subway stairs come up, and the rest of Eighth from W 22nd; two lofts and a small white house on W 23rd between Sixth and Seventh.
 *  After the city's 1980s photographs (building research 2 west, blocks 746, 772, 773, 798, 799), confidence B for 238 to 254 Eighth, C for the others.
 *  Waiting for the map: 258-278 Eighth is one long house of two storeys, the map has 8, 15, 50 and 15 m (4075, 4074, 4073, 4072); 204 W 23rd (1212) three storeys, not 25 m;
 *  350-352 W 23rd (271) five storeys, not 32 m. */
import type { BuildingSpec } from '../facade';
import type { Kit } from '../kit';
import { fit, OUT, paint, plain, ring, soot, wallWith, win, type Lod, type P2, type V3, type Win } from './parts';
import { coping, drawn, row, shops, sills } from './pending';
import { BLACK, CORNICE, f, FE, one, shop } from './seventh';
import { house, onBrick, up } from './w23south';

/** true when 4072, 4073 and 4074 are as low as 4075 */
const LOW_ROW_IN = false;
const X8 = -861.4, board = (k: Kit, l: Lod, a: number, b: number, y0: number, y1: number, bg: V3, ink: V3, big: string, small = '') => {
  paint(bg, 0.95); k.box('paint', a, b, y0, y1, 0.02, 0.2, ['back'], 1, 0.7); if (!big) return; const h = y1 - y0, c = (a + b) / 2; paint(ink, 1); fit(k, plain(), big, c, y0 + h * (small ? 0.42 : 0.26), 0.204, h * (small ? 0.42 : 0.48), b - a - 0.4, l === 0 ? 1 : 2); if (small && l < 2) fit(k, plain(), small, c, y0 + h * 0.13, 0.204, h * 0.17, b - a - 0.6, 2);
};
/** steel bars over a window: `n` lights wide, `m` high */
const lights = (k: Kit, l: Lod, w: Win, n: number, m: number, c: V3, d = -0.12) => { if (l === 2) return; paint(c, 1); const a = w.c - w.w / 2; for (let i = 0; i <= n; i++) k.box('paint', a + (i * w.w) / n - 0.025, a + (i * w.w) / n + 0.025, w.y0, w.y1, d, d + 0.06, ['back']); for (let i = 0; i <= m; i++) { const y = w.y0 + (i * (w.y1 - w.y0)) / m; k.wall('paint', a, a + w.w, y - 0.025, y + 0.025, d + 0.055); } };

/** 254, corner of W 23rd: near-black brick, a stepped parapet, one wide window on the second floor */
const N254 = drawn(2546, '254 Eighth Avenue', 17.7, [[[-843.23, -15.7], [-861.52, -15.69]], [[-861.52, -15.69], [-861.5, -9.8]]], { brick_paint: onBrick([0.06, 0.052, 0.048]), stone: [0.35, 0.33, 0.32], shopfront: [0.6, 0.45, 0.4] }, (k, l, t, L, n) => {
  const m = 'brick_paint' as const, S = 4.6, top = 16.4; shops(k, t, L, n ? [0.3, L - 0.3] : [0.35, 4.6, 9.0, 13.6, L - 0.3], S, m, n + 3);
  const big: Win[] = n ? [{ c: L / 2, w: 3.9, y0: 5.6, y1: 8.1 }] : [{ c: L - 2.2, w: 2.6, y0: 5.6, y1: 8.1 }, ...[2.4, 6.2, 10.4].map((c) => ({ c, w: 0.95, y0: 6.0, y1: 7.9 }))], cs = n ? [1.25, L / 2, L - 1.25] : [2.4, 6.2, 10.4, 14.0, 16.7];
  row(k, S, 9.0, L, m, big); lights(k, l, big[0], 3, 1, [0.4, 0.39, 0.36]); for (const [y0, y1, a] of [[9.0, 12.7, 10.1], [12.7, top, 13.7]]) { const w = cs.map((c): Win => ({ c, w: 0.92, y0: a, y1: a + 1.75 })); row(k, y0, y1, L, m, w); sills(k, l, w, 0.6); }
  paint(null, 0.95); k.wall(m, 0, L, top, 16.9, 0); const step = (a: number, b: number, y: number) => { paint(null, 0.95); k.box(m, a, b, 16.88, y, -0.3, 0.0, ['bottom']); paint([0.2, 0.19, 0.17], 1); k.box('paint', a - 0.04, b + 0.04, y, y + 0.1, -0.33, 0.05, ['bottom']); }; step(0, 0.8, 17.6); step(L - 0.8, L, 17.6); if (n) step(L / 2 - 0.9, L / 2 + 0.9, 17.5); else for (const s of [L * 0.33, L * 0.66]) step(s - 0.9, s + 0.9, 17.4); step(0.8, L - 0.8, 16.92);
  board(k, l, 0.15, n ? L - 0.15 : 0.15, S - 0.98, S - 0.08, [0.45, 0.43, 0.37], [0.3, 0.07, 0.04], n ? 'DONUTS' : '', 'COFFEE · CRULLERS · OPEN LATE'); if (!n) board(k, l, L - 4.7, L - 0.1, S - 0.98, S - 0.08, [0.45, 0.43, 0.37], [0.3, 0.07, 0.04], 'DONUTS', 'COFFEE · CRULLERS · OPEN LATE');
}, undefined, 16.85);
/** 250-252: cream paint, two broad windows of many panes, six small windows a floor above */
const N250 = drawn(1591, '250-252 Eighth Avenue', 14, [[[-861.5, -9.8], [-861.45, 2.1]]], { brick_paint: onBrick([0.47, 0.44, 0.35]), stone: [1.4, 1.35, 1.2], shopfront: [0.45, 0.43, 0.42] }, (k, l, t, L) => {
  const m = 'brick_paint' as const, S = 4.0, big: Win[] = [{ c: 3.35, w: 5.0, y0: 4.75, y1: 6.95 }, { c: 9.0, w: 4.1, y0: 4.75, y1: 6.95 }], cs = Array.from({ length: 6 }, (_, i) => 1.05 + i * ((L - 2.1) / 5)); shops(k, t, L, [0.3, 6.1, L - 0.3], S, m, 5); row(k, S, 7.6, L, m, big, 0.16); lights(k, l, big[0], 7, 5, [0.05, 0.05, 0.05], -0.1); lights(k, l, big[1], 6, 5, [0.05, 0.05, 0.05], -0.1);
  for (const [y0, y1, a] of [[7.6, 10.6, 8.3], [10.6, 13.9, 11.3]]) { const w = cs.map((c): Win => ({ c, w: 0.9, y0: a, y1: a + 1.65 })); row(k, y0, y1, L, m, w); sills(k, l, w, 0.8); } soot(0.2, L - 0.2, 13.8, 1.8, 0.4, 0, 2); coping(k, L, 13.9, [0.36, 0.34, 0.28]);
});
/** 246-248: rough mottled brick, four flat piers, a wide window in the middle; narrative's drugstore */
const N246 = drawn(1284, '246-248 Eighth Avenue', 11.7, [[[-861.45, 2.1], [-861.41, 14.22]]], { brick_paint: onBrick([0.21, 0.18, 0.145]), stone: [0.8, 0.76, 0.68], shopfront: [0.3, 0.3, 0.32] }, (k, l, t, L) => {
  const m = 'brick_paint' as const, S = 4.0, piers = [0, 2.9, L - 3.75, L - 0.85], rows: [number, number, number][] = [[S, 7.6, 4.9], [7.6, 11.5, 8.4]]; shops(k, t, L, [0.3, 5.0, L - 2.4, L - 0.3], S, m, 6);
  for (const [y0, y1, a] of rows) { const w: Win[] = [{ c: 1.9, w: 1.15, y0: a, y1: a + 1.95 }, { c: L / 2, w: 4.3, y0: a, y1: a + 1.95 }, { c: L - 1.9, w: 1.15, y0: a, y1: a + 1.95 }]; row(k, y0, y1, L, m, w); sills(k, l, w, 0.8); lights(k, l, w[1], 4, 1, [0.4, 0.38, 0.33]); }
  for (const s of piers) { paint(null, 1.02); k.box(m, s, s + 0.85, S, 11.55, 0, 0.13, ['back', 'bottom']); paint([0.36, 0.33, 0.28], 1); k.box('paint', s - 0.05, s + 0.9, 11.5, 11.75, -0.3, 0.2, ['bottom']); }
  // the brick is of many burnings: single darker and paler ones
  if (l < 2) { let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, free = [[0.1, 1.2], [2.5, 3.8], [L - 3.8, L - 2.5], [L - 1.2, L - 0.1]]; for (let i = 0; i < (l ? 90 : 220); i++) { const [a, b] = free[Math.floor(r() * 4)], s = a + r() * (b - a - 0.2), y = S + 0.2 + r() * 7.0; paint(null, r() < 0.5 ? 0.55 : 1.45); k.wall(m, s, s + 0.2, y, y + 0.062, 0.136); } }
  soot(0.2, L - 0.2, 11.4, 1.6, 0.35, 0, 2); coping(k, L, 11.5, [0.34, 0.31, 0.26]); board(k, l, 0.2, L - 2.5, S - 1.02, S - 0.06, [0.5, 0.48, 0.42], [0.07, 0.06, 0.09], 'LINDEMUTH DRUGS', 'PRESCRIPTIONS · CANDY · IN THAT ORDER');
}, undefined, 11.45);
// 244 to 236, four walk-ups in tan and brown brick down to W 22nd
const N244 = house({ id: 3000, name: '244 Eighth Avenue', h: 14.5, cornice: { h: 1.0, proj: 0.08, frieze: 'brick_paint', corbel: 'brick_paint', cap: 'stone' }, crown: 'parapet', heads: 'lintel', tint: { brick_paint: onBrick([0.4, 0.375, 0.31]), stone: [0.9, 0.86, 0.78], shopfront: [0.55, 0.6, 0.6] }, faces: [f([X8, 14.22], [-861.38, 20.44], 3, FE(2))], floors: [shop(3.9), ...one(3, 3.2, 'brick_paint', 0.95)] });
const TANB: V3 = [1.0, 1.08, 1.0], GREEN: V3 = [0.055, 0.085, 0.065];
const N242 = house({ id: 2682, name: '242 Eighth Avenue', h: 14.2, ...CORNICE(1.0, 0.55), heads: 'lintel', tint: { brick: [0.86, 0.82, 0.8], paint: GREEN, stone: [0.4, 0.36, 0.33], shopfront: [0.6, 0.5, 0.42] }, faces: [f([-861.38, 20.44], [-861.36, 26.34], 4)], floors: [shop(3.9), ...one(3, 3.1, 'brick', 0.8)] });
const N240 = house({ id: 93, name: '240 Eighth Avenue', h: 14.2, ...CORNICE(1.0, 0.55), heads: 'lintel', tint: { brick: TANB, paint: BLACK, stone: [0.8, 0.72, 0.6], shopfront: [0.4, 0.5, 0.75] }, faces: [f([-861.36, 26.34], [-861.34, 32.33], 4, FE(1, 2))], floors: [shop(3.9), ...one(3, 3.1, 'brick', 0.8)] });
const N238 = house({ id: 2493, name: '238 Eighth Avenue', h: 14.1, ...CORNICE(1.0, 0.55), heads: 'lintel', tint: { brick: TANB, brick_paint: onBrick([0.47, 0.46, 0.42]), paint: GREEN, stone: [0.8, 0.72, 0.6], shopfront: [1.2, 1.2, 1.15] }, faces: [f([-861.34, 32.33], [-861.31, 38.36], 4)], floors: [shop(3.8), ...one(3, 3.1, 'brick', 0.8)] });
const N236 = house({ id: 3061, name: '236 Eighth Avenue', h: 13.3, ...CORNICE(0.9, 0.45), heads: 'lintel', tint: { brick_paint: onBrick([0.38, 0.33, 0.27]), paint: BLACK, stone: [0.4, 0.37, 0.35], shopfront: [1.35, 1.0, 0.35] }, faces: [f([-861.31, 38.36], [-861.29, 44.54], 3, { hipB: true }), f([-861.29, 44.54], [-835.89, 44.52], 5, { hipA: true })], floors: [shop(3.7), ...one(3, 2.9, 'brick_paint', 0.9)] });

/** 258-278: a long front of cream-gray brick, windows upstairs in threes, low piers on the parapet, shops all along */
const LONG: [number, number, number][] = [[4072, -106.35, -91.22], [4073, -91.22, -76.02], [4074, -76.02, -60.82], [4075, -60.82, -46.57]];
const lowRow = ([id, z0, z1]: [number, number, number]) => drawn(id, '258-278 Eighth Avenue', 8.2, [...(id === 4072 ? [[[-831.42, -106.42], [-862.22, -106.35]] as [P2, P2]] : []), [[-862.24, z0], [-862.24, z1]], ...(id === 4075 ? [[[-862.25, -46.57], [-831.16, -46.81]] as [P2, P2]] : [])], { brick_paint: onBrick([0.4, 0.375, 0.3]), stone: [1.25, 1.25, 1.2], shopfront: [0.65, 0.62, 0.56] }, (k, l, t, L, n) => {
  const m = 'brick_paint' as const, S = 4.1, c = Math.round(L / 3.9), u = L / c; shops(k, t, L, Array.from({ length: Math.round(L / 5) + 1 }, (_, i, ) => 0.35 + (i * (L - 0.7)) / Math.round(L / 5)), S, m, n + (id % 4) * 2);
  const w = Array.from({ length: c }, (_, i) => [-0.92, 0, 0.92].map((e): Win => ({ c: (i + 0.5) * u + e, w: 0.72, y0: 5.15, y1: 6.85 }))).flat(); row(k, S, 8.1, L, m, w, 0.16); if (l < 2) { paint(null, 0.8); for (let i = 0; i < c; i++) k.box('stone', (i + 0.5) * u - 1.4, (i + 0.5) * u + 1.4, 5.0, 5.15, 0, 0.08, ['back'], 1, 0.6); }
  soot(0.2, L - 0.2, 7.9, 1.0, 0.35, 0, 2.4); coping(k, L, 8.1, [0.4, 0.38, 0.32]); for (const s of [0, L / 2 - 0.4, L - 0.8]) { paint(null, 1); k.box(m, s, s + 0.8, 7.3, 8.65, -0.3, 0.09, ['bottom']); paint([0.4, 0.38, 0.32], 1); k.box('paint', s - 0.05, s + 0.85, 8.65, 8.77, -0.34, 0.14, ['bottom']); }
}, undefined, 8.05);
const LOWS = LONG.map(lowRow);

/** 249, corner of W 23rd: a pale tower of 1931, twenty-one storeys with set-back top; its lower floors and shops are on no picture, so plain. 237-247, corner of W 22nd: dark brown brick, a cream belt and cornice */
const N249 = house({ id: 2810, name: '249 Eighth Avenue', h: 70.4, cornice: { h: 1.6, proj: 0.2, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, crown: 'parapet', heads: 'brick', tint: { brick_paint: onBrick([0.4, 0.355, 0.27]), limestone_smooth: [0.8, 0.77, 0.7], limestone: [0.78, 0.75, 0.68], stone: [1.4, 1.35, 1.2], shopfront: [0.55, 0.5, 0.45] },
  faces: [f([-891.87, 18.29], [-892.41, -16.51], 9, { hipB: true }), f([-892.41, -16.51], [-922.47, -16.14], 8, { hipA: true })],
  floors: [{ kind: 'shop', h: 5.0, mat: 'limestone_smooth', courseAbove: 0.35 }, ...up(2, { kind: 'paired', h: 3.6, mat: 'limestone', w: 1.0, sill: 0.85, head: 2.8, surround: false }), { kind: 'paired', h: 3.4, mat: 'brick_paint', w: 1.0, sill: 0.85, head: 2.6, surround: false, courseAbove: 0.35, trim: 'limestone_smooth' }, ...up(14, { kind: 'paired', h: 3.18, mat: 'brick_paint', w: 1.0, sill: 0.8, head: 2.5, surround: false }), ...up(2, { kind: 'arched', h: 4.34, mat: 'limestone_smooth', w: 1.7, sill: 0.8, head: 3.1, courseAbove: 0.3 })],
  lots: [{ a: [-918.99, 18.63], b: [-891.87, 18.29], from: 20 }, { a: [-922.47, -16.14], b: [-922.13, 5.7], from: 17 }] });
const N237 = house({ id: 3167, name: '237-247 Eighth Avenue', h: 20.6, cornice: { h: 1.5, proj: 0.9, frieze: 'limestone_smooth', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'brick', tint: { brick_paint: onBrick([0.13, 0.085, 0.062]), paint: [0.4, 0.37, 0.29], limestone_smooth: [0.85, 0.8, 0.68], stone: [0.7, 0.62, 0.52], shopfront: [1.5, 1.45, 1.3] },
  faces: [f([-891.47, 44.08], [-891.87, 18.29], 8, { hipA: true, ...FE(5) }), f([-902.9, 44.23], [-891.47, 44.08], 4, { hipB: true }), f([-917.99, 44.41], [-907.11, 44.28], 4, FE(1))],
  floors: [{ kind: 'shop', h: 4.1, mat: 'brick_paint', courseAbove: 0.3, trim: 'limestone_smooth' }, ...one(4, 3.0, 'brick_paint', 1.05, { surround: false } as never), { kind: 'single', h: 3.0, mat: 'brick_paint', w: 1.05, sill: 0.75, head: 2.5, surround: false, courseAbove: 0.3, trim: 'limestone_smooth' }], lots: [{ a: [-903.12, 29.93], b: [-902.9, 44.23], from: 0, fill: true }, { a: [-907.33, 29.99], b: [-903.12, 29.93], from: 0, fill: true }, { a: [-907.11, 44.28], b: [-907.33, 29.99], from: 0, fill: true }] });

// ---- W 23rd between Sixth and Seventh
/** 167-169: three storeys of white cast iron, windows between columns, a curved pediment over the shop, a round-headed panel on the parapet */
const IVORY: V3 = [0.5, 0.485, 0.43];
const N167 = drawn(1983, '167-169 West 23rd Street', 11.3, [[[-569.42, -46.49], [-563.59, -46.49]]], { brick_paint: onBrick(IVORY), shopfront: [0.35, 0.5, 0.75] }, (k, l, t, L) => {
  const S = 3.9, m = 'paint' as const, ws = (y0: number, y1: number): Win[] => [0, 1, 2, 3].map((i) => ({ c: 0.98 + i * ((L - 1.96) / 3), w: 1.02, y0, y1 })), P = IVORY; shops(k, t, L, [0.25, 4.3, L - 0.25], S, 'brick_paint', 7);
  for (const [y0, y1, a, b] of [[S, 7.3, 4.75, 6.65], [7.3, 10.2, 7.85, 9.35]]) { const w = ws(a, b); paint(P, 0.92); wallWith(m, 0, L, y0, y1, w); for (const q of w) { paint(P, 0.9); win(q, m, 0, 0.24, 0.25); } for (let i = 0; i <= 4; i++) { const s = i === 0 ? 0.24 : i === 4 ? L - 0.24 : (w[i - 1].c + w[i].c) / 2; paint(P, 1); if (l === 2) k.box(m, s - 0.1, s + 0.1, a, b, 0, 0.14, ['back']); else { k.lathe(m, [s, a, 0.07], [0, 1, 0], [[0.13, 0], [0.1, 0.08], [0.085, b - a - 0.22], [0.14, b - a]], l ? 7 : 12, [false, false]); k.box(m, s - 0.17, s + 0.17, b, b + 0.14, 0, 0.22, ['back'], 1, 0.5); } }
    paint(P, 1); k.box(m, 0, L, b + 0.16, b + 0.4, 0, 0.2, ['back'], 1, 0.5); k.box(m, 0, L, a - 0.2, a - 0.02, 0, 0.16, ['back'], 1, 0.5); }
  // the swan-necked pediment over the shop
  if (l < 2) for (const e of [-1, 1]) { const n = l ? 6 : 12, C = 2.3, lo: V3[] = [], hi: V3[] = []; for (let i = 0; i <= n; i++) { const u = i / n, x = C + e * (0.18 + 1.35 * u), y = 4.62 - 0.42 * Math.sin((u * Math.PI) / 2); lo.push([x, y - 0.07, 0.18]); hi.push([x, y + 0.07, 0.18]); } paint(P, 1); if (e > 0) k.strip(m, lo, hi); else k.strip(m, lo.slice().reverse(), hi.slice().reverse()); }
  paint(P, 0.95); k.wall(m, 0, L, 10.2, 10.75, 0); paint([0.06, 0.055, 0.05], 1); k.box(m, -0.05, L + 0.05, 10.1, 10.24, 0, 0.24, ['back'], 1, 0.4); const step = (a: number, b: number, y0: number, y1: number) => { paint(P, 0.95); k.box(m, a, b, y0, y1, -0.3, 0, ['bottom']); }; step(0, L, 10.7, 10.95); step(0.9, L - 0.9, 10.95, 11.35); step(1.7, L - 1.7, 11.35, 11.75); if (l < 2) { paint(P, 1); ring(L / 2, 0.42, 10.9, 0.42, 0.12, m, 0, 0.06); paint(P, 0.6); k.poly(m, [[L / 2 - 0.42, 10.55, 0.01], [L / 2 + 0.42, 10.55, 0.01], [L / 2 + 0.42, 10.9, 0.01], [L / 2 - 0.42, 10.9, 0.01]], OUT); }
}, undefined, 10.7);
/** 148-156: twelve storeys of pale stone, tall piers with narrow columns of windows between them */
const N148 = house({ id: 1502, name: '148-156 West 23rd Street', h: 49.5, cornice: { h: 1.4, proj: 0.8, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, crown: 'bracket', heads: 'brick', tint: { limestone_smooth: [0.76, 0.73, 0.66], limestone: [0.7, 0.67, 0.6], brick_paint: onBrick([0.43, 0.405, 0.34]), stone: [0.55, 0.52, 0.47], shopfront: [0.4, 0.38, 0.36] }, faces: [f([-495.87, -15.98], [-527.24, -15.96], 9, { shopBay: 4.4 })],
  floors: [{ kind: 'shop', h: 4.8, mat: 'limestone', courseAbove: 0.25 }, { kind: 'triple', h: 4.0, mat: 'limestone', w: 1.25, sill: 0.7, head: 3.1, surround: false, courseAbove: 0.4, trim: 'limestone_smooth' }, ...up(9, { kind: 'paired', h: 3.9, mat: 'limestone_smooth', w: 1.05, sill: 0.62, head: 3.3, surround: false }), { kind: 'arched', h: 4.2, mat: 'limestone_smooth', w: 2.0, sill: 0.7, head: 3.2, courseAbove: 0.3 }], lots: [{ a: [-495.77, 10.5], b: [-495.87, -15.98], from: 0 }, { a: [-527.24, -15.96], b: [-527.14, 10.52], from: 20 }] });
/** 119-121: ten storeys of buff brick and terra cotta over three great arches in banded stone, iron balconies on the west bays, a white-washed side wall */
const N119 = house({ id: 1622, name: '119-121 West 23rd Street', h: 43.7, cornice: { h: 1.9, proj: 1.1, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'lintel', tint: { limestone: [0.62, 0.55, 0.44], limestone_smooth: [0.62, 0.55, 0.44], terracotta_buff: [0.8, 0.78, 0.74], brick_paint: onBrick([0.33, 0.26, 0.17]), paint: [0.17, 0.14, 0.1], stone: [1.2, 1.08, 0.88], shopfront: [0.45, 0.4, 0.36] }, faces: [f([-412.17, -46.59], [-397.14, -46.59], 3, FE(0))],
  floors: [{ kind: 'shop', h: 4.6, mat: 'limestone', courseAbove: 0.25 }, { kind: 'arched', h: 5.0, mat: 'limestone', w: 3.1, sill: 0.4, head: 3.0, courseAbove: 0.45 }, ...up(5, { kind: 'triple', h: 3.95, mat: 'brick_paint', w: 1.25, sill: 0.75, head: 3.0, surround: false, courseAbove: 0.18 }), { kind: 'arched', h: 4.2, mat: 'brick_paint', w: 3.0, sill: 0.6, head: 2.7, courseAbove: 0.35 }, ...up(2, { kind: 'triple', h: 4.12, mat: 'brick_paint', w: 1.25, sill: 0.75, head: 3.0, surround: false })], lots: [{ a: [-397.14, -46.59], b: [-397.34, -99.3], from: 20 }, { a: [-412.39, -104.18], b: [-412.17, -46.59], from: 14 }] });

const LIVE = LOW_ROW_IN ? LOWS : LOWS.slice(3);
export const W23_EIGHTH: BuildingSpec[] = [N254, N250, N246, N244, N242, N240, N238, N236, ...LIVE, N249, N237, N167, N148, N119];
const G = (...q: BuildingSpec[]) => q.map((b) => b.id);
export const W23_EIGHTH_GROUPS: Record<string, string[]> = { ch_8e_22: G(N254, N250, N246, N244, N242, N240, N238, N236), ch_8e_23low: G(...LIVE), ch_8w_22: G(N249, N237), ch_23n_7: G(N167), ch_23s_148: G(N148), ch_23n_119: G(N119) };
