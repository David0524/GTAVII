/**
 * 1250 Broadway (game building 470), the 1968 office tower across from the Corwin. The game draws one 137 m block over the whole site; the USGS
 * laser survey shows a 43 m base on the lot lines and a 141 m slab, 43.8 by 28.5 m, standing parallel to Broadway behind it and coming down to
 * the sidewalk at the W 32nd St end. So the whole shell is replaced ('bbox'); collision keeps the lot's outline, which is right at street level.
 * Skin (photograph of 2024, the 1968 fabric above the second floor): near-black spandrels, dark glass, white metal fins in pairs from the second
 * floor to the top, two windows between fins; two dark storeys with wide openings below. The lobby's glass of today is from 2013: left out.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import { farOnly } from '../farKit';
import type { Kit, MatKey } from '../kit';
import { storyGlass } from '../storySigns';
import { line } from './signs';
import { blockShadow, roofOf, type P2 } from './roofs';

export const BASE_H = 43, TOWER_H = 141;
/** the lot, walls facing out; the notch at the 32nd St corner is where the slab reaches the ground */
const LOT: P2[] = [[-205.37, -730.56], [-224.48, -730.65], [-245.88, -721.82], [-248.42, -720.77], [-245.66, -714.08], [-246.63, -713.68], [-250.4, -712.12], [-238.28, -680.63], [-202.89, -680.42], [-202.8, -716.96], [-205.4, -716.97]];
const SLAB: P2[] = [[-222.3, -731.5], [-248.8, -721.1], [-232.8, -680.4], [-206.2, -690.8]];
const SEAT = LOT, BOX: BuildingSpec['bbox'] = [-250.4, -202.8, -730.65, -680.42];
const TINT: BuildingSpec['tint'] = { paint: [0.075, 0.075, 0.08], limestone_smooth: [0.66, 0.66, 0.67], shopfront: [0.42, 0.36, 0.42], brick_paint: [0.8, 0.72, 0.95] };
const none = { floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [] as FaceSpec[] };
const street = (a: P2, b: P2, o: Partial<FaceSpec> = {}): FaceSpec => ({ a, b, kind: 'street', bay: 3.2, margin: 0.4, shopBay: 5.2, hipA: true, hipB: true, ...o });
const FOOT_H = 8.6, WHITE: [number, number, number] = [0.4, 0.4, 0.385], DARK: MatKey = 'paint';
const base: BuildingSpec = {
  id: 'tl_1250', name: '1250 Broadway, base', address: '1250 Broadway', gameId: 470, bbox: BOX, seat: SEAT, crown: 'parapet', heads: 'lintel', tint: TINT, blades: [], phase: 2,
  floors: [{ kind: 'shop', h: 5.0, mat: 'brick_paint', trim: DARK, courseAbove: 0.25 }, { kind: 'single', h: FOOT_H - 5.0, mat: DARK, trim: DARK, w: 4.3, sill: 0.5, head: FOOT_H - 5.0 - 0.35, surround: false }],
  cornice: { h: 0.1, proj: 0.08 }, roofH: BASE_H, reveal: 0.3, cut: { ring: [...LOT].reverse().flat(), h: BASE_H } /* the box alone left the old wall standing along W 32nd, in one plane with the slab's */,
  faces: [street(LOT[6], LOT[7], { bay: 5.2, doors: [{ s: 3.38, w: 0.95, kindId: 10 }, { s: 12.58, w: 0.95, kindId: 8 }, { s: 19.32, w: 0.95, kindId: 6 }, { s: 23.62, w: 0.95, kindId: 12 }] }), street(LOT[7], LOT[8], { bay: 5.2, doors: [{ s: 6.07, w: 1.6, kindId: 13 }, { s: 17.2, w: 0.95, kindId: 7 }, { s: 22.96, w: 0.95, kindId: 4 }, { s: 26.75, w: 0.95, kindId: 11 }, { s: 32.51, w: 0.95, kindId: 15 }] })],
  lots: [{ a: LOT[8], b: LOT[9], from: 0 }, { a: LOT[10], b: LOT[0], from: 0 }, { a: LOT[0], b: LOT[1], from: 0 }],
};
/** pairs of windows between paired white fins, a dark spandrel under each storey */
function finWall(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, a: P2, b: P2, y0: number, y1: number, seed: number) {
  const { fr, L } = t.frameFor(a, b, oy), n = Math.max(1, Math.round((y1 - y0 - 1.1) / 3.5)), h = (y1 - y0 - 1.1) / n, bays = Math.max(1, Math.round(L / 3.35)), m = L / bays; k.f = fr; k.resetState();
  let q = seed; const rnd = () => { q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; };
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h, g = y + h * 0.44; k.grime = 1; k.wall(DARK, 0, L, y, g, 0, [0.75, 0.75, 1, 1]);
    // a strip of glass over a few bays shares a switch, as open floors do; blinds differ
    const step = lod === 2 ? 8 : 3, dark = rnd() < 0.7; for (let j = 0; j < bays; j += step) { const s0 = j * m, s1 = Math.min(L, (j + step) * m), c = (s0 + s1) / 2; k.rgb = t.glassRGB(!dark && rnd() < 0.7, rnd(), (s1 - s0) / 2, rnd() < 0.4 ? 0.4 + rnd() * 1.4 : 99); k.uvMap = (s, v) => [s - c, v - g]; k.wall('glass', s0, s1, g, y + h, 0); k.rgb = null; k.uvMap = null; }
    if (lod < 2) { k.grime = 0.8; k.box(DARK, 0, L, g - 0.08, g, 0, 0.06, ['back', 'left', 'right', 'bottom']); }
  }
  k.grime = 1; k.wall(DARK, 0, L, y1 - 1.1, y1, 0); if (lod < 2) k.box(DARK, 0, L, y1 - 0.1, y1, -0.4, 0.05, ['back', 'bottom', 'left', 'right']);
  if (lod < 2) for (let j = 0; j < bays; j++) { const s = (j + 0.5) * m; k.wall(DARK, s - 0.06, s + 0.06, y0, y1, 0.03); }
  k.col = WHITE; for (let j = 0; j <= bays; j++) for (const e of lod === 2 ? [0] : [-0.2, 0.2]) { const w = lod === 2 ? 0.16 : 0.07, s = Math.min(L - w, Math.max(w, j * m + e)); if (lod === 2) k.wall('roofkit', s - w, s + w, y0, y1, 0.05); else k.box('roofkit', s - w, s + w, y0, y1 + 0.5, 0, 0.26, ['back', 'bottom', 'top']); } k.col = null;
}
/** The Hanyang House (narrative's, missions 4 and 5), let into the slab's foot on W 32nd: 7 m wide round gameplay's street door (interiors: the room runs 7 m along the wall from (-238.41, -724.90), its door in the middle at (-235.17, -726.23); HY is the door). Red-brown
 *  wood, a cream board with the name in English and Hangul, narrative's painted frame on both panes */
const SLAB_L = Math.hypot(SLAB[1][0] - SLAB[0][0], SLAB[1][1] - SLAB[0][1]), HY = 13.91, HY0 = HY - 3.5, HY1 = HY + 3.5, HY_H = 4.3, on = (q: number): P2 => [SLAB[0][0] + ((SLAB[1][0] - SLAB[0][0]) * q) / SLAB_L, SLAB[0][1] + ((SLAB[1][1] - SLAB[0][1]) * q) / SLAB_L];
const HA = on(HY0), HB = on(HY1), HBOX: BuildingSpec['bbox'] = [HB[0], HA[0], HA[1], HB[1]];
const hanyang: BuildingSpec = { ...none, id: 'tl_1250_hanyang', name: 'Hanyang House', address: '1250 Broadway, W 32nd St', gameId: 470, bbox: HBOX, seat: SEAT, tint: { paint: [0.11, 0.035, 0.028], shopfront: [0.5, 0.3, 0.26], brick_paint: [0.35, 0.16, 0.14] }, blades: [], crown: 'parapet', roofH: HY_H, ownSigns: true, phase: 3,
  floors: [{ kind: 'shop', h: HY_H - 0.1, mat: 'brick_paint', trim: DARK }], cornice: { h: 0.1, proj: 0.04 }, reveal: 0.2, faces: [{ a: HA, b: HB, kind: 'street', margin: 0.3, shopEdges: [0.3, 6.7], doors: [{ s: 3.5, w: 1.6, kindId: 8 }], named: [0], quiet: [0, 7], dress: [{ awning: 'none' }] }] };
/** one stroke of a brush letter, on a cell of 10 by 10 */
const HANGUL: [number, number, number, number][][] = [
  [[2.4, 9.6, 3.8, 9.6], [0.9, 8.4, 5.3, 8.4], [2, 7.2, 4.2, 7.2], [4.2, 7.2, 4.9, 6.3], [4.9, 6.3, 4.2, 5.2], [4.2, 5.2, 2, 5.2], [2, 5.2, 1.3, 6.3], [1.3, 6.3, 2, 7.2], [7, 9.8, 7, 3.6], [7, 6.8, 9, 6.8], [2, 3.4, 2, 0.8], [2, 0.8, 8, 0.8]],
  [[2.1, 9, 4.1, 9], [4.1, 9, 5, 7.4], [5, 7.4, 4.1, 5.6], [4.1, 5.6, 2.1, 5.6], [2.1, 5.6, 1.2, 7.4], [1.2, 7.4, 2.1, 9], [7, 9.8, 7, 4], [7, 7.9, 9, 7.9], [7, 6, 9, 6], [3.6, 3.4, 6.6, 3.4], [6.6, 3.4, 7.7, 2], [7.7, 2, 6.6, 0.5], [6.6, 0.5, 3.6, 0.5], [3.6, 0.5, 2.5, 2], [2.5, 2, 3.6, 3.4]],
  [[1, 9.2, 5.6, 9.2], [3.4, 9.2, 0.9, 5.2], [3.1, 7.6, 5.8, 5.2], [7.8, 9.8, 7.8, 4.6], [2.2, 3.9, 2.2, 0.4], [7.8, 3.9, 7.8, 0.4], [2.2, 2.4, 7.8, 2.4], [2.2, 0.4, 7.8, 0.4]]];
const hanyangSign: BuildingSpec = { ...none, id: 'tl_1250_hanyang_sign', name: 'Hanyang House, sign', address: '1250 Broadway, W 32nd St', gameId: 470, bbox: HBOX, seat: SEAT, roofH: HY_H, ownFar: true, ownSigns: true, tint: { paint: [0.11, 0.035, 0.028] }, proxy: (k, oy, t) => { k.f = t.frameFor(HA, HB, oy).fr; k.wall('shadow', 0.3, 6.7, 3.3, 4.1, 0.1); },
  build: (k, oy, lod, t, part) => { if (part === 'flood') return; const { fr, L } = t.frameFor(HA, HB, oy); k.f = fr; k.resetState(); k.grime = 0.95; const y = 3.2, h = 0.92, RED: [number, number, number] = [0.33, 0.035, 0.025], B = 0.36; // (proud of the kit's own fascia)
    k.box('paint', 0, L, HY_H - 0.12, HY_H + 0.1, 0, 0.5, ['back'], 1, 0.6); for (const q of [0.14, L - 0.14]) k.box('paint', q - 0.14, q + 0.14, -0.3, HY_H - 0.12, 0, 0.14, ['back', 'bottom']);
    k.col = [0.5, 0.46, 0.36]; k.box('roofkit', 0.3, L - 0.3, y, y + h, 0, B, ['back'], 1, 0.75); if (part === 'distant' || lod === 2) { k.col = RED; line(k, 'HANYANG HOUSE', 4.35, y + 0.27, B + 0.01, 0.4, 3.9, 0.17); k.resetState(); return; }
    k.col = RED; for (const [a, b, c, d] of [[0.36, L - 0.36, y + 0.05, y + 0.08], [0.36, L - 0.36, y + h - 0.08, y + h - 0.05]]) k.wall('roofkit', a, b, c, d, B + 0.004); line(k, 'HANYANG HOUSE', 4.35, y + 0.27, B + 0.006, 0.4, 3.9, 0.17);
    HANGUL.forEach((g, i) => { const S = 0.056, x0 = 0.52 + i * 0.6; for (const [a, b, c, d] of g) { const l = Math.hypot(c - a, d - b) || 1, e = 0.52, u = (c - a) / l, v = (d - b) / l, nx = -v * e, ny = u * e; k.poly('roofkit', [[a - u * e * 0.6 + nx, b - v * e * 0.6 + ny], [a - u * e * 0.6 - nx, b - v * e * 0.6 - ny], [c + u * e * 0.6 - nx, d + v * e * 0.6 - ny], [c + u * e * 0.6 + nx, d + v * e * 0.6 + ny]].map(([p, q]) => [x0 + p * S, y + 0.19 + q * S, B + 0.006] as [number, number, number]), [0, 0, 1]); } });
    k.resetState(); for (const c of [1.55, L - 1.55]) { storyGlass(k, 'hanyang', c, 1.05, 1.55, -0.024, lod); k.col = [0.45, 0.3, 0.1]; line(k, 'KOREAN KITCHEN', c, 1.62, -0.014, 0.12, 1.1, 0.16); line(k, 'LUNCH - DINNER', c, 1.44, -0.014, 0.08, 0.9, 0.15); } k.resetState(); } };
const slab: BuildingSpec = { ...none, id: 'tl_1250_slab', name: '1250 Broadway, slab', address: '1250 Broadway', gameId: 6371 /* the map of 1974 has the slab as a house of its own */, cut: { ring: [...SLAB].reverse().flat(), h: TOWER_H }, bbox: BOX, seat: SEAT, roofH: TOWER_H, tint: TINT,
  ownFar: true, build: (k, oy, lod, t, part) => {
    if (part === 'distant') { // past 260 m: storeys of windows between the fins, dark spandrels
      const F = farOnly(k, [0.07, 0.07, 0.075]), side = (a: P2, b: P2, y0: number, y1: number) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.col = [0.13, 0.13, 0.13]; F.windows(0, L, y0, y1 - 1.1, Math.round((y1 - y0 - 1.1) / 3.5), Math.round(L / 1.7), false); k.wall('paint', 0, L, y1 - 1.1, y1 + 0.4, 0); };
      side(LOT[6], LOT[7], FOOT_H, BASE_H); side(LOT[7], LOT[8], FOOT_H, BASE_H); side(SLAB[0], SLAB[1], 0, BASE_H); SLAB.forEach((a, i) => side(a, SLAB[(i + 1) % 4], BASE_H, TOWER_H)); k.resetState(); k.rgb = [0.06, 0.06, 0.058]; roofOf(k, LOT, oy + BASE_H, 'farwall'); roofOf(k, SLAB, oy + TOWER_H, 'farwall'); k.rgb = null; return;
    }
    finWall(k, oy, lod, t, LOT[6], LOT[7], FOOT_H, BASE_H, 11); finWall(k, oy, lod, t, LOT[7], LOT[8], FOOT_H, BASE_H, 23);
    finWall(k, oy, lod, t, SLAB[0], SLAB[1], FOOT_H, BASE_H, 5); k.resetState(); k.grime = 0.9; for (const [a, b, y] of [[0, HY0, -0.5], [HY1, SLAB_L, -0.5], [HY0, HY1, HY_H]]) k.wall(DARK, a, b, y, FOOT_H, 0); // (open for the restaurant)
    SLAB.forEach((a, i) => finWall(k, oy, lod, t, a, SLAB[(i + 1) % 4], BASE_H, TOWER_H, 31 + i * 7));
    k.resetState(); roofOf(k, LOT, oy + BASE_H); roofOf(k, SLAB, oy + TOWER_H);
  }, proxy: (k, oy, t) => { blockShadow(k, t, oy, LOT, FOOT_H, BASE_H); blockShadow(k, t, oy, SLAB, 0, TOWER_H); } };
export const TOWER1250: BuildingSpec[] = [base, slab, hanyang, hanyangSign];
export const TOWER1250_GROUPS: Record<string, string[]> = { tl_1250: ['tl_1250', 'tl_1250_slab', 'tl_1250_hanyang', 'tl_1250_hanyang_sign'] };
