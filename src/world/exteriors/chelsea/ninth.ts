/** Ninth Avenue. 400-402 W 23rd, the southwest corner: six plain storeys of brown brick by the city's 1980s photograph (record 720 of building research 2, confidence C), and
 *  narrative's Penny Lantern Diner on its ground floor; what shop was there in 1974 is not known. */
import type { BuildingSpec } from '../facade';
import { BATCH3, begin, fit, paint, plain, type P2, type V3 } from './parts';
import { house, up } from './w23south';

/** the map has 27 m; engine 9.4.7 brings the 22 m of six storeys. Until then this front would stand lower than its shell */
export const NINTH_IN = BATCH3;
const A: P2 = [-1165.37, 3.69], B: P2 = [-1165.53, -14.75], C: P2 = [-1182.52, -14.75], S = 4.2;
const DINER_HOUSE = house({ id: 5617, name: '400-402 West 23rd Street', h: 22, cornice: { h: 0.9, proj: 0.06, frieze: 'brick', corbel: 'brick', cap: 'stone' }, crown: 'parapet', heads: 'brick',
  tint: { brick: [0.68, 0.74, 0.8], stone: [1.2, 1.2, 1.15], brick_paint: [0.3, 0.3, 0.34], shopfront: [0.55, 0.62, 1.25] },
  faces: [{ a: A, b: B, kind: 'street', bay: 3.5, margin: 0.47, shopEdges: [0.3, 5.0, 9.6, 14.2, 18.14], hipB: true, named: [0, 1, 2, 3], shopKind: 8, doors: [{ s: 11.9, w: 0.95, kindId: 8 }], fireEscape: { bays: [4], fromFloor: 1 } },
    { a: B, b: C, kind: 'street', bay: 3.2, margin: 0.5, shopEdges: [0.3, 5.6, 11.1, 16.69], hipA: true, named: [0, 1], shopKind: 8, doors: [{ s: 4.4, w: 0.95, kindId: 8 }, { s: 13.9, w: 0.95 }] }],
  floors: [{ kind: 'shop', h: S, mat: 'brick_paint', courseAbove: 0.2 }, ...up(5, { kind: 'single', h: 3.38, mat: 'brick', w: 1.15, sill: 0.85, head: 2.65, surround: false })],
  lots: [{ a: C, b: [-1182.54, 3.55], from: 13 }, { a: [-1182.54, 3.55], b: A, from: 3.6 }] });

const NAVY: V3 = [0.02, 0.03, 0.085], YELLOW: V3 = [0.72, 0.5, 0.07], CREAM: V3 = [0.55, 0.51, 0.41];
/** the menu in the window beside the W 23rd Street door: its middle, along the wall from the corner and above the walk, and its size (narrative's menu_diner_menu.png, 2 by 3) */
export const DINER_MENU = { a: B, b: C, s: 3.3, y: 1.45, w: 0.45, h: 0.675, d: -0.33 };
const DINER_SIGN: BuildingSpec = {
  id: 'ch5617_sign', name: 'Penny Lantern Diner', address: '', gameId: 5617, bbox: DINER_HOUSE.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], ownFar: true, seat: DINER_HOUSE.faces.flatMap((f) => [f.a, f.b]),
  build: (k, oy, l, t, part) => {
    begin(k, l, t, 5617); if (part === 'distant') return; const P = plain(), D = 0.34, y0 = S - 1.0, y1 = S - 0.1;
    for (const [p, q, s0, s1] of [[A, B, 0.4, 18.3], [B, C, 0.15, 11.0]] as [P2, P2, number, number][]) {
      k.f = t.frameFor(p, q, oy).fr; const c = (s0 + s1) / 2, w = s1 - s0; paint(NAVY, 0.95); k.box(P, s0, s1, y0, y1, 0.02, D, ['back'], 1, 0.7); paint(YELLOW, 0.9); for (const y of [y0 + 0.05, y1 - 0.09]) k.box(P, s0, s1, y, y + 0.04, D, D + 0.02, ['back']);
      paint([0.66, 0.5, 0.16], 1); fit(k, P, 'PENNY LANTERN DINER', c, y0 + 0.385, D + 0.002, 0.43, w * 0.635, 2, 0.16); paint([1.1, 0.78, 0.3], 1); k.uvMap = () => [0, 2500]; fit(k, 'globe', 'PENNY LANTERN DINER', c, y0 + 0.45, D + 0.02, 0.3, w * 0.6, 2, 0.24); k.uvMap = null;
      if (l < 2) { paint(CREAM, 1); fit(k, P, 'BREAKFAST ALL DAY', c, y0 + 0.17, D + 0.004, 0.15, w * 0.5, 2, 0.24); // a lantern at each end
        for (const s of [c - w * 0.4, c + w * 0.4]) { paint(YELLOW, 1); k.box(P, s - 0.16, s + 0.16, y0 + 0.14, y0 + 0.2, D, D + 0.05, ['back']); k.poly(P, [[s - 0.17, y0 + 0.6, D + 0.05], [s + 0.17, y0 + 0.6, D + 0.05], [s + 0.05, y0 + 0.74, D + 0.05], [s - 0.05, y0 + 0.74, D + 0.05]], [0, 0, 1]); paint([1.15, 0.85, 0.4], 1); k.wall('globe', s - 0.12, s + 0.12, y0 + 0.2, y0 + 0.6, D + 0.03); paint(YELLOW, 1); for (const x of [-0.12, -0.01, 0.1]) k.wall(P, s + x, s + x + 0.02, y0 + 0.2, y0 + 0.6, D + 0.045); } } }
    k.resetState();
  },
  proxy: (k, oy, t) => { for (const [p, q, s0, s1] of [[A, B, 0.4, 18.3], [B, C, 0.15, 11.0]] as [P2, P2, number, number][]) { k.f = t.frameFor(p, q, oy).fr; k.wall('shadow', s0, s1, S - 1, S - 0.1, 0.3); } },
};
export const NINTH: BuildingSpec[] = NINTH_IN ? [DINER_HOUSE, DINER_SIGN] : [];
export const NINTH_GROUPS: Record<string, string[]> = NINTH_IN ? { ch_9w_23: [DINER_HOUSE.id, DINER_SIGN.id] } : {};
