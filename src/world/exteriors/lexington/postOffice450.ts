/**
 * The Grand Central Post Office, 450 Lexington Avenue between E 44th and E 45th Streets (1906-09, Warren & Wetmore with Reed & Stem), as it stood before
 * the tower of 1989-92 was set on it: gray limestone, a rusticated foot, tall windows between piers, at the avenue's north end a row of giant columns.
 * Outline and height: the map's survey piece. Look: page 18 of the landmark report on the Graybar Building (LP-2554, 2016: the avenue front looking
 * south from E 45th Street), studied, not copied; the building research (block 1280). Guessed: the number of columns, the side street, the back, the
 * attic's middle; the lettering says what the photograph's says.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { face, joints, paint, pane, pool, sign } from '../fifth/fifth277';
import { JOSEFIN } from '../fifth/lettersJosefin';
import { noRelief } from '../fifth/windows';
import { BRONZE, FAR, K, L, M, doors, facet, flat, start, surface, top, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const E = 431.1, W = 348.5, N = -1784.8, S = -1717.75, Y1 = 6.4, Y2 = 20.6, Y3 = 24.4, TOP = 27.4;
const LIME: V3 = [0.36, 0.335, 0.295], IRON: V3 = [0.045, 0.06, 0.062], COPPER: V3 = [0.14, 0.27, 0.22], JOINT: V3 = [LIME[0] / 0.541, LIME[1] / 0.503, LIME[2] / 0.422];
surface(LIME, 'limestone_smooth');
const box = (a: number, b: number, y0: number, y1: number, d0: number, d1: number, g = 1, c = LIME) => { paint(c, g); K.box(M(), a, b, y0, y1, d0, d1, ['back'], 1.08 * g, 0.6 * g); };
/** a window two meters behind the wall's face as high as the order, in three parts with iron between */
function tall(a: number, b: number, d: number, y0 = Y1 + 0.9) {
  paint(IRON, 1); K.wall(M(), a, b, y0, Y2, d); const h = (Y2 - y0) / 3, w = (b - a) / 3; for (let j = 0; j < 3; j++) for (let i = 0; i < (L === 2 ? 1 : 3); i++) { const s0 = L === 2 ? a : a + i * w, s1 = L === 2 ? b : a + (i + 1) * w; pane(s0 + 0.1, s1 - 0.1, y0 + j * h + 0.35, y0 + (j + 1) * h - 0.55, d + 0.015, 0.45, L < 2); } if (L < 2) { paint(IRON, 1.7); for (let j = 1; j < 3; j++) K.box(M(), a, b, y0 + j * h - 0.45, y0 + j * h + 0.2, d, d + 0.18, ['back']); }
  for (const [s, e] of [[a, 1], [b, -1]]) facetSide(s, e, d, y0); box(a, b, y0 - 0.5, y0, d, 0.08, 0.95); paint(LIME, 0.5); K.box(M(), a, b, Y2, Y2 + 0.05, d - 0.02, 0, ['back', 'front', 'top', 'left', 'right'], 0.5, 0.5);
}
const facetSide = (s: number, e: number, d: number, y0: number) => { paint(LIME, e > 0 ? 0.62 : 0.8); const p: V3[] = [[s, y0, d], [s, y0, 0], [s, Y2, 0], [s, Y2, d]]; K.poly(M(), e > 0 ? p.slice().reverse() : p, [e, 0, 0]); };
/** plain wall between openings, foot, ledges and attic of a whole side; `holes`: windows of the order as [from, to] */
function side(a: P2, b: P2, holes: P2[], deep: number, letters?: [number, string]) {
  const l = face(a, b); if (FAR) { flat(LIME, 0, l, -1.5, Y3); for (const [p, q] of holes) flat(IRON, p, q, Y1 + 0.9, Y2, 0.03); windows(0.5, l - 0.5, 1, 5.4, 1, Math.max(1, Math.round(l / 5)), 0.45, 0.6, 0.02, LIME); box(-1, l + 1, Y3 - 0.7, Y3 + 0.2, 0, 1); return l; }
  let s = 0; for (const [p, q] of [...holes, [l, l] as P2]) { if (p > s + 0.01) flat(LIME, s, p, Y1, Y2); if (q > p) { tall(p, q, -deep); flat(LIME, p, q, Y1, Y1 + 0.9); } s = q; } flat(LIME, 0, l, Y2, Y3); flat(LIME, -0.12, l + 0.12, -1.5, Y1, 0.12, 0.96); flat(LIME, 0, 0.4, -1.5, Y1); flat(LIME, l - 0.4, l, -1.5, Y1);
  if (L < 2) { box(-0.3, l + 0.3, -1.3, 0.9, 0, 0.3, 0.9); box(-0.42, l + 0.42, Y1 - 0.1, Y1 + 0.55, 0, 0.42); box(-0.25, l + 0.25, Y2 + 0.05, Y2 + 0.4, 0, 0.25); box(-0.55, l + 0.55, Y3 - 1.05, Y3 - 0.6, 0, 0.55); paint(LIME, 0.9); noRelief(K, () => { for (let i = 0, n = Math.round(l / 0.75); i < n; i++) { const c = ((i + 0.5) * l) / n; K.box(M(), c - 0.17, c + 0.17, Y3 - 0.62, Y3 - 0.3, 0.3, 1.05, ['back', 'top'], 0.9, 0.5); } }); paint(LIME, 0.62); for (let y = 1.7; y < Y1 - 0.3; y += 0.78) K.wall(M(), 0, l, y - 0.035, y + 0.035, 0.123); } box(-1.25, l + 1.25, Y3 - 0.32, Y3 + 0.2, 0, 1.25, 1.03);
  joints(0, l, Y1 + 0.6, Y2, JOINT, 0, (x) => !holes.some(([p, q]) => x > p - 0.02 && x < q + 0.02)); if (letters && L < 2) sign(letters[1], letters[0], Y1 + 0.06, 0.422, 0.42, [0.2, 0.185, 0.16], JOSEFIN, 0.03, 0.75, 'roofkit', [0.12, 0.11, 0.1]); return l;
}
function build(k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') {
  start(k, oy, lod, t, !!part, 450, LIME);
  // the avenue: six bays between piers, a plain block, five bays of columns, the corner block (left to right as one looks at it)
  const piers = Array.from({ length: 6 }, (_, i): P2 => [1.6 + i * 4.25, 1.6 + i * 4.25 + 2.75]), c0 = 34.4, cw = 5.1, cols = Array.from({ length: 5 }, (_, i): P2 => [c0 + i * cw + 0.95, c0 + (i + 1) * cw - 0.95]);
  const l = side([E, S], [E, N], [...piers, [c0 - 0.2, c0 + 5 * cw + 0.2]].map((p): P2 => [p[0], p[1]]).slice(0, FAR ? 7 : 6).concat(FAR ? [] : [[c0 - 0.2, c0 + 5 * cw + 0.2]]), 1.1, [c0 + 2.5 * cw, 'LEXINGTON AVENUE']);
  if (!FAR) { // the colonnade stands in a recess: the back wall there again in stone, its windows, the shafts before it
    const D = -1.09; flat(LIME, c0 - 0.2, c0 + 5 * cw + 0.2, Y1 + 0.9, Y2, D + 0.05, 0.75); for (const [p, q] of cols) { paint(IRON, 1); K.wall(M(), p, q, 10.6, Y2 - 0.2, D + 0.07); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const w = (q - p) / 2; pane(p + i * w + 0.1, p + (i + 1) * w - 0.1, 10.9 + j * 3.25, 13.5 + j * 3.25, D + 0.09, 0.45, L < 2); } pane(p + 0.45, q - 0.45, 7.6, 9.3, D + 0.09, 0.4, true); if (L < 2) { box(p - 0.2, q + 0.2, 9.55, 10.1, D, D + 0.65); box(p + 0.05, p + 0.4, 7.3, 9.55, D, D + 0.3); box(q - 0.4, q - 0.05, 7.3, 9.55, D, D + 0.3); } }
    for (let i = 0; i <= 5; i++) { const s = c0 + i * cw, half = i === 0 || i === 5; if (half) { box(s - 0.55, s + 0.55, Y1 + 0.5, Y2, D, 0.02, 1); continue; } box(s - 0.95, s + 0.95, Y1 + 0.5, 9.2, D, 0.12); const d = -0.42, seg = L === 0 ? 16 : L === 1 ? 10 : 6; paint(LIME, 1.02); K.cyl(M(), s, d, 9.2, 9.55, 0.86, 0.86, seg, [false, true]); K.cyl(M(), s, d, 9.55, 9.8, 0.78, 0.72, seg, [false, false]); K.cyl(M(), s, d, 9.8, 19.6, 0.7, 0.6, seg, [false, false]); K.cyl(M(), s, d, 19.6, 20.2, 0.62, 0.84, seg, [false, true]); box(s - 0.88, s + 0.88, 20.2, Y2, D, 0.32);
      if (L < 2) noRelief(K, () => { const m = L === 0 ? 12 : 7; for (let j = 0; j < m; j++) { const t0 = -Math.PI / 2 + ((j + 0.5) * Math.PI) / m, r0 = 0.708, r1 = 0.608, h = 0.055, q = (r: number, y: number, u: number): V3 => [s + Math.sin(t0 + u) * r, y, d + Math.cos(t0 + u) * r]; paint(LIME, 0.55); K.poly(M(), [q(r0, 9.95, -h), q(r0, 9.95, h), q(r1, 19.4, h), q(r1, 19.4, -h)], [Math.sin(t0), 0, Math.cos(t0)]); } }); }
    // slots in the plain blocks, doors in the foot under carved heads, tall lanterns, the arms over the block
    for (const s of [30.6]) for (const y of [9.6, 13.2, 16.8]) pane(s - 0.4, s + 0.4, y, y + 2, 0.012, 0.3, true); for (let i = 0; i < 6; i++) pane(1.6 + i * 4.25 + 0.6, 1.6 + i * 4.25 + 2.15, 1.7, 4.6, 0.135, 0.5, true);
    for (const [i, s] of [0, 1, 2, 3, 4].map((q): P2 => [q, c0 + (q + 0.5) * cw])) { const open = i % 2 === 0; paint([0.03, 0.03, 0.032], 1); K.wall(M(), s - 1, s + 1, -0.4, 4.3, 0.13); if (open) { doors(s - 0.95, s + 0.95, 2, 3.2, 0.135); pool(s - 1, s + 1); } else pane(s - 0.85, s + 0.85, 1.6, 4.1, 0.14, 0.6, true); if (L === 2) continue; box(s - 1.35, s - 1, -0.4, 4.7, 0.1, 0.32); box(s + 1, s + 1.35, -0.4, 4.7, 0.1, 0.32); box(s - 1.35, s + 1.35, 4.3, 4.75, 0.1, 0.36); box(s - 0.4, s + 0.4, 4.6, 5.5, 0.1, 0.5, 1.05); box(s - 0.9, s - 0.4, 4.75, 5.05, 0.1, 0.4); box(s + 0.4, s + 0.9, 4.75, 5.05, 0.1, 0.4);
      const m = s + cw / 2; if (i < 4) { paint(BRONZE, 0.8); K.box(M(), m - 0.24, m + 0.24, 2.6, 2.8, 0.12, 0.5, ['back']); K.box(M(), m - 0.24, m + 0.24, 4.4, 4.7, 0.12, 0.5, ['back']); paint([0.9, 0.85, 0.7], 1); K.cyl('globe', m, 0.32, 2.8, 4.4, 0.15, 0.15, 6, [true, true]); } }
    if (L < 2) { for (const s of [30.6, l - 3.6]) { box(s - 1.3, s + 1.3, Y3 + 0.2, Y3 + 2.3, -0.8, 0.5, 1.02); paint(LIME, 0.8); K.cyl(M(), s, -0.1, Y3 + 2.3, Y3 + 3, 0.7, 0.25, 8, [true, true]); paint(LIME, 0.6); facet(M(), [[s - 0.6, Y3 + 0.6, 0.51], [s + 0.6, Y3 + 0.6, 0.51], [s + 0.75, Y3 + 1.4, 0.51], [s, Y3 + 2.1, 0.51], [s - 0.75, Y3 + 1.4, 0.51]]); } box(27.2, 33.9, Y1 + 0.55, Y1 + 1.5, 0, 0.22, 0.95); } }
  // side street, back over Depew Place, the side toward the Graybar
  const bays = (n: number, len: number): P2[] => Array.from({ length: n }, (_, i): P2 => { const w = (len - 4) / n; return [2 + i * w + 0.85, 2 + (i + 1) * w - 0.85]; }); side([E, N], [W, N], bays(17, E - W), 1.1); if (!FAR) for (let i = 0; i < 17; i++) { const w = (E - W - 4) / 17, s = 2 + (i + 0.5) * w; if (i % 4 === 2) { paint([0.06, 0.09, 0.08], 1); K.wall(M(), s - 1.6, s + 1.6, -0.3, 4.6, 0.135); if (L < 2) { paint([0.03, 0.05, 0.045], 1); for (let j = 1; j < 8; j++) K.wall(M(), s - 1.6, s + 1.6, -0.3 + j * 0.6, -0.26 + j * 0.6, 0.14); } } else if (i < 9) pane(s - 0.75, s + 0.75, 1.7, 4.6, 0.135, 0.5, true); /* (the street climbs three meters to the west) */ } side([W, N], [W, S], bays(13, S - N), 0.9); side([W, S], [E, S], bays(17, E - W), 0.9);
  // attic behind the cornice, small windows, a green crest along its edge
  const a = 2.6, P: P2[] = [[W + a, N + a], [E - a, N + a], [E - a, S - a], [W + a, S - a]]; for (let i = 0; i < 4; i++) { const q = face(P[(i + 1) % 4], P[i]); flat(LIME, 0, q, Y3, TOP - 0.3, 0, 0.95); windows(1, q - 1, Y3 + 0.3, TOP - 0.3, 1, Math.round(q / 4.3), 0.42, 0.5, 0.02, LIME); flat(COPPER, 0, q, TOP - 0.4, TOP + 0.1, 0.1); if (!FAR && L < 2) noRelief(K, () => { for (let j = 0, n = Math.round(q / 0.9); j < n; j++) { const s = ((j + 0.5) * q) / n; paint(COPPER, 1.1); facet(M(), [[s - 0.3, TOP + 0.1, 0.1], [s + 0.3, TOP + 0.1, 0.1], [s, TOP + 0.55, 0.1]]); } }); } top([[W, N], [E, N], [E, S], [W, S]], Y3, [0.2, 0.19, 0.175]); top(P, TOP, [0.13, 0.13, 0.125]); k.resetState();
}
const seat: P2[] = [[E, S], [E, N], [W, N], [W, S]];
export const POST_450: BuildingSpec = {
  id: 'post450', name: 'Grand Central Post Office', address: '450 Lexington Avenue', gameId: 3950, bbox: [W - 0.2, E + 0.25, N - 0.1, S - 0.02], floors: [{ kind: 'single', h: Y3 - 0.2 }], cornice: { h: 0, proj: 0 }, roofH: Y3 - 0.2, reveal: 0.1, ownSigns: true, seat: [seat[0], [E, (S + N) / 2], [E, (S + N) / 2], seat[1]], roof: seat,
  cut: { ring: [W - 0.2, N - 0.1, E + 0.25, N - 0.1, E + 0.25, S - 0.05, W - 0.2, S + 0.1], h: 30 }, faces: [{ a: seat[0], b: seat[1], kind: 'street' }, { a: seat[1], b: seat[2], kind: 'street' }], ownFar: true, build,
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const { fr, L: l } = t.frameFor([W + 0.3, S - 0.3], [E - 0.3, S - 0.3], oy); k.f = fr; k.box('shadow', 0, l, -1, Y3 - 0.2, N - S + 0.6, 0, ['bottom']); },
};
