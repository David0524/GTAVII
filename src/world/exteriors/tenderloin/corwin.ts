/**
 * The Hotel Corwin (invented; game building 1385, NW corner of Broadway and W 31st): eleven storeys of 1909 gone to a single-room hotel.
 * The walls follow the building that really stands there, 1261 Broadway: two storeys of rusticated buff stone, red brick with keyed lintels, a
 * buff corner one window wide from foot to top, a second belt, two storeys with buff panels, a big dark-green sheet-metal cornice.
 * The grammar draws the walls; its upper windows on W 31st stand on interiors' grid (storeys of 4.56 m from the building's mean ground, one
 * window every 2.45 m), so Teddy's room and the 11th floor look out through real openings. `corwinSigns` adds what the grammar can't say:
 * the corner's quoins, the stone doorway round interiors' lobby door, the canopy, and the vertical neon with its dead letters (content/homes.json: HOT  CO WIN).
 */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { corniceMitre, litRooms, shadowOf, withFar } from './roofs';
import { strokes, strokeWidth } from '../herald/strokes';
import { drawSign, line, lowBays } from './signs';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const A: P2 = [-297.26, -675.08], B: P2 = [-267.02, -675.1], C: P2 = [-264.91, -678.38], D: P2 = [-273.15, -699.13];
/** where Broadway's single window by the corner ends and the three pairs begin (5.58 m from the corner, a shop pier) */
const SPLIT = 5.58, E: P2 = [C[0] + ((D[0] - C[0]) * SPLIT) / 22.327, C[1] + ((D[1] - C[1]) * SPLIT) / 22.327];
const SEAT: P2[] = [A, B, C, D];
const LIME: MatKey = 'limestone_smooth', H = 4.56, SHOP_H = 4.36; // the walls' zero is the sidewalk, 20 cm over interiors' (its mean ground)
/** the lobby door's middle and half width, metres from A (interiors' index: x = -282.14, 1.6 m) */
export const DOOR = 15.12;
const TINT: BuildingSpec['tint'] = { brick: [0.76, 0.5, 0.56], limestone: [0.82, 0.77, 0.68], limestone_smooth: [0.86, 0.81, 0.72], stone: [0.95, 1.02, 1.12], terracotta_buff: [0.74, 0.68, 0.6], shopfront: [0.62, 0.5, 0.5], paint: [0.06, 0.135, 0.115], acunit: [0.62, 0.6, 0.56] };

/** Broadway's windows are wide: scaled off the photograph of 1261 Broadway against the front's 22.3 m (W 31st keeps interiors' openings) */
const ONE = 1.7, TWO = 1.6;
const G = { h: H, sill: 1.37, head: 3.83 };
const floors: FloorSpec[] = [
  { kind: 'shop', h: SHOP_H, mat: 'stone', trim: LIME, courseAbove: 0.3 },
  { ...G, kind: 'single', mat: 'limestone', trim: LIME, w: 1.55, sill: 1.1, surround: false }, { ...G, kind: 'single', mat: 'limestone', trim: LIME, w: 1.55, surround: false, courseAbove: 0.5 },
  ...Array.from({ length: 6 }, (_, i): FloorSpec => ({ ...G, kind: 'single', mat: 'brick', trim: i === 5 ? LIME : 'stone', w: 1.225, ...(i === 5 ? { courseAbove: 0.45 } : {}) })),
  { ...G, kind: 'single', mat: 'brick', trim: LIME, w: 1.225, panels: true }, { ...G, kind: 'single', mat: 'brick', trim: LIME, w: 1.225 },
];
const pale = floors.map((f, i): FloorSpec => (f.kind === 'shop' ? f : { ...f, mat: i > 2 ? LIME : 'limestone', trim: LIME, surround: false, w: 1.3 }));
const base = (id: string, name: string): Omit<BuildingSpec, 'faces' | 'bbox'> => ({
  id, name, address: '1255 Broadway', gameId: 1385, collapse: 'faces', floors, heads: 'lintel', crown: 'bracket', reveal: 0.24, roofH: SHOP_H + H * 10, tint: TINT, blades: [], phase: 1, wash: 0.4, lit: litRooms(1),
  cornice: { h: 1.9, proj: 1.35 },
});
const box = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];

const main: BuildingSpec = { ...base('tl_corwin', 'Hotel Corwin'), bbox: box([A, B, C, E]) /* (without the Broadway wing: its shop boards go to its own bays) */, seat: SEAT,
  faces: [
    // W 31st: the pawnbroker, a shut store, the lobby, two show windows let to the corner drugstore
    { a: A, b: B, kind: 'street', bay: 2.45, margin: 1.97, marginB: 1.32, hipB: true, shopEdges: [0.3, 6.36, 11.12, 19.12, 24.5, 29.94], doors: [{ s: 0.92, w: 0.95, kindId: 14 }, { s: DOOR, w: 1.6, kindId: 13 }] },
    { a: C, b: E, kind: 'street', bay: 2.45, margin: 1.565, w: ONE, hipA: true, shopEdges: [0.3, 5.28], doors: [{ s: 4.4, w: 0.95, kindId: 10 }] },
  ],
  lots: [{ a: [-315.46, -681.43], b: [-310.52, -681.44], from: 13.6, plain: true }, { a: [-310.52, -681.44], b: [-297.29, -681.45], from: 13.6, plain: true }, { a: [-297.29, -681.45], b: A, from: 13.6 }, { a: D, b: [-315.53, -699.11], from: 14.5 }],
};
/** Broadway beyond the first window: three close pairs, after the photograph of 1261 Broadway */
const bway: BuildingSpec = { ...base('tl_corwin_bway', 'Hotel Corwin, Broadway'), bbox: box([E, D]), seat: SEAT, phase: 2, floors: floors.map((f) => (f.kind === 'shop' ? f : { ...f, kind: 'paired' as const })),
  faces: [{ a: E, b: D, kind: 'street', bay: 5.55, margin: 0.05, w: TWO, gap: 0.32, hipB: true, shopEdges: [0.28, 5.58, 11.17, 16.45], doors: [{ s: 2.79, w: 0.95, kindId: 12 }, { s: 10.24, w: 0.95, kindId: 1 }, { s: 13.96, w: 0.95, kindId: 6 }] }] }; // (no fire escape: the photograph shows none on this front)
/** the corner, one window wide, pale stone from foot to top */
const corner: BuildingSpec = { ...base('tl_corwin_corner', 'Hotel Corwin, corner'), bbox: box([B, C]), seat: SEAT, phase: 0, floors: pale, faces: [{ a: B, b: C, kind: 'street', bay: 2.45, margin: 0.72, hipA: true, hipB: true, shopEdges: [0.3, 3.6], doors: [] }] };
/** the narrow back front on Sixth, a hero of its own: another street */
const SA: P2 = [-315.53, -699.11], SB: P2 = [-315.46, -681.43];
const sixth: BuildingSpec = { ...base('tl_corwin_6', 'Hotel Corwin, Sixth Avenue side'), bbox: box([SA, SB]), seat: SEAT, floors: floors.map((f, i) => (i && i < 9 ? { ...f, mat: 'brick', trim: 'stone' } : f)),
  faces: [{ a: SA, b: SB, kind: 'street', bay: 2.45, margin: 0.9, shopBay: 4.42, doors: [{ s: 13.26, w: 0.95, kindId: 4 }, { s: 0.92, w: 0.95, kindId: 8 }], fireEscape: { bays: [3], fromFloor: 1 } }] };

/** HOTEL CORWIN down the blade: the E, the L and the R are dead */
const WORD: [string, boolean][] = [['H', true], ['O', true], ['T', true], ['E', false], ['L', false], [' ', false], ['C', true], ['O', true], ['R', false], ['W', true], ['I', true], ['N', true]];
const RED: V3 = [0.95, 0.09, 0.05], ENAMEL: V3 = [0.055, 0.05, 0.048], DEAD: V3 = [0.2, 0.17, 0.15];
/** where the sign hangs: on the pier west of Teddy's window, metres from A; out from the wall between IN and OUT, from Y0 up to Y1 */
export const SIGN = { s: 1.97 + 2.45 * 9, y0: 12.6, y1: 40.6, in: 0.45, out: 2.35 }; // x = -273.2, against the west jamb of Teddy's window (9F)

/** what the photograph of 1261 Broadway shows on the walls: splayed lintels with keystones on the brick, a second strip of quoins past the first window, ledges on brackets, slim columns
 *  between the paired windows and oval cartouches on the stone. `at`: the window centers in the current frame, `pairs`: the middles of the pairs */
function ornaments(k: Kit, lod: Lod, at: number[], pairs: number[], ovals: number[], strip: number | null, hw = 0.7, out = 0.16) {
  k.resetState(); const floor = (i: number) => SHOP_H + (i - 1) * H, PALE: MatKey = LIME;
  for (let i = 3; i <= 10; i++) { const y = floor(i) + 3.83; k.grime = 0.92; for (const s of at) {
    k.poly(PALE, [[s - hw, y, 0.075], [s + hw, y, 0.075], [s + hw + out, y + 0.42, 0.075], [s - hw - out, y + 0.42, 0.075]], [0, 0, 1], [0.8, 0.8, 1, 1]); if (lod === 2) continue;
    for (const e of [-1, 1]) k.poly(PALE, e < 0 ? [[s - hw, y, 0], [s - hw, y, 0.075], [s - hw - out, y + 0.42, 0.075], [s - hw - out, y + 0.42, 0]] : [[s + hw, y, 0.075], [s + hw, y, 0], [s + hw + out, y + 0.42, 0], [s + hw + out, y + 0.42, 0.075]], [e, 0, 0], 0.7);
    k.poly(PALE, [[s - hw, y, 0], [s + hw, y, 0], [s + hw, y, 0.075], [s - hw, y, 0.075]], [0, -1, 0], 0.45); k.poly(PALE, [[s - 0.12, y - 0.05, 0.13], [s + 0.12, y - 0.05, 0.13], [s + 0.2, y + 0.54, 0.13], [s - 0.2, y + 0.54, 0.13]], [0, 0, 1], [0.75, 0.75, 1, 1]);
    for (const e of [-1, 1]) k.poly(PALE, e < 0 ? [[s - 0.12, y - 0.05, 0.07], [s - 0.12, y - 0.05, 0.13], [s - 0.2, y + 0.54, 0.13], [s - 0.2, y + 0.54, 0.07]] : [[s + 0.12, y - 0.05, 0.13], [s + 0.12, y - 0.05, 0.07], [s + 0.2, y + 0.54, 0.07], [s + 0.2, y + 0.54, 0.13]], [e, 0, 0], 0.7); } }
  if (strip !== null) for (let y = floor(3), i = 0; y < floor(11) - 0.1; y += H / (lod === 2 ? 4 : 7), i++) { const w = i % 2 ? 0.42 : 0.29, h = H / (lod === 2 ? 4 : 7) - (lod === 2 ? 0 : 0.035); k.grime = 0.85 + ((i * 5) % 7) * 0.02; if (lod === 2) k.wall(PALE, strip - w, strip + w, y, y + h, 0.012); else k.box(PALE, strip - w, strip + w, y, y + h, 0, 0.05, ['back', 'top']); }
  if (lod === 2) return;
  const half = pairs.length ? 0.32 + TWO : hw + 0.22, sills = pairs.length ? pairs : at; // the third floor's ledges, on two brackets each
  for (const s of sills) { const y = floor(2) + 1.37; k.grime = 0.85; k.box(PALE, s - half, s + half, y - 0.2, y - 0.02, 0, 0.3, ['back'], 1, 0.45); for (const e of [-1, 1]) k.box(PALE, s + e * (half - 0.22) - 0.1, s + e * (half - 0.22) + 0.1, y - 0.62, y - 0.2, 0, 0.2, ['back', 'top'], 0.85, 0.5); }
  for (const s of pairs) for (const i of [1, 2]) { const y0 = floor(i) + (i === 1 ? 1.1 : 1.37), y1 = floor(i) + 3.83; k.grime = 0.95; k.box(PALE, s - 0.17, s + 0.17, y0, y0 + 0.3, 0, 0.2, ['back', 'bottom']); k.cyl(PALE, s, 0.07, y0 + 0.3, y1 - 0.42, 0.115, 0.1, 8, [false, false]); k.box(PALE, s - 0.19, s + 0.19, y1 - 0.42, y1, 0, 0.22, ['back'], 1, 0.6); }
  for (const s of ovals) { const y = floor(3) - 0.98, el = (rx: number, ry: number, d: number): V3[] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [s + Math.cos(a) * rx, y + Math.sin(a) * ry, d]; });
    k.grime = 0.85; k.strip(PALE, el(0.33, 0.52, 0), el(0.27, 0.45, 0.16), true); k.strip(PALE, el(0.27, 0.45, 0.16), el(0.2, 0.36, 0.09), true); k.grime = 0.95; k.poly(PALE, el(0.2, 0.36, 0.09).slice(0, 12), [0, 0, 1]);
    k.grime = 0.9; k.box(PALE, s - 0.15, s + 0.15, y + 0.42, y + 0.68, 0, 0.2, ['back'], 1, 0.6); k.poly(PALE, [[s - 0.13, y - 0.45, 0.1], [s, y - 0.86, 0.05], [s + 0.13, y - 0.45, 0.1]], [0, 0, 1], 0.7); }
}
function corwinSigns(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const { fr } = t.frameFor(A, B, oy), paint = (c: V3 | null, g = 1) => { k.col = c; k.grime = g; };
  k.resetState(); k.f = fr;
  // ---- the doorway: rusticated piers, a lintel with the name cut deep, over the grammar's shop bay
  const s0 = 11.42, s1 = 18.82, yl = SHOP_H - 1.0;
  k.grime = 0.8; for (const s of [s0 + 0.02, s1 - 0.62]) { k.box(LIME, s, s + 0.6, -0.5, yl, 0, 0.34, ['back', 'bottom'], 0.85, 0.6); if (lod < 2) k.box(LIME, s - 0.06, s + 0.66, -0.5, 0.42, 0, 0.42, ['back', 'bottom'], 0.7, 0.5); }
  k.box(LIME, s0 - 0.1, s1 + 0.1, yl, SHOP_H + 0.04, 0, 0.4, ['back'], 0.85, 0.5);
  // (no name on the stone: the canopy hid half of it from every side, and it read RWIN)
  // ---- the canopy: a sheet-metal marquee hung on two chains, its edge once red, bare bulbs under it (half of them gone)
  const c0 = DOOR - 1.9, c1 = DOOR + 1.9, cy = 2.95, d1 = 3.0;
  paint([0.16, 0.035, 0.03], 0.9); k.box('roofkit', c0, c1, cy, cy + 0.42, 0.3, d1, ['back', 'bottom'], 1, 0.75);
  paint([0.3, 0.28, 0.24], 0.7); k.poly('roofkit', [[c0, cy, 0.3], [c1, cy, 0.3], [c1, cy, d1], [c0, cy, d1]], [0, -1, 0]);
  paint([0.62, 0.55, 0.4], 1); letters(k, 'roofkit', 'HOTEL CORWIN', DOOR, cy + 0.11, d1 + 0.002, 0.2, 0.01, 2, 0.14);
  if (lod < 2) {
    paint([0.5, 0.45, 0.33], 0.8); for (const y of [cy, cy + 0.39]) k.box('roofkit', c0 - 0.02, c1 + 0.02, y, y + 0.035, 0.3, d1 + 0.02, ['back']);
    for (const s of [c0 + 0.3, c1 - 0.3]) { paint(null, 0.8); k.bar('iron', [s, cy + 0.42, d1 - 0.35], [s, 5.9, 0.05], 0.035); k.box('iron', s - 0.09, s + 0.09, 5.8, 6.0, 0, 0.06, ['back']); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const dead = (i * 5 + j * 3) % 4 === 1, x = c0 + 0.6 + i * 0.87, d = 0.8 + j * 0.8; paint(dead ? [0.16, 0.15, 0.14] : [1, 0.72, 0.42], 1); k.cyl(dead ? 'roofkit' : 'globe', x, d, cy - 0.09, cy, 0.045, 0.045, 6, [true, false]); }
  }
  for (const e of [-1, 1]) { const o = e < 0 ? c0 : c1, dd = e < 0 ? 0.3 : d1, q: P2 = [fr.ox + fr.tx * o + fr.nx * dd, fr.oz + fr.tz * o + fr.nz * dd]; k.f = { ox: q[0], oy: fr.oy, oz: q[1], tx: -e * fr.nx, tz: -e * fr.nz, nx: e * fr.tx, nz: e * fr.tz }; paint([0.62, 0.55, 0.4], 1); line(k, 'ROOMS', (d1 - 0.3) / 2, cy + 0.11, 0.004, 0.2, 2, 0.16); k.f = fr; }
  // gold leaf on the glass west of the door, half worn off, and the house rules on a card inside it
  if (lod < 2) { paint([0.36, 0.27, 0.11], 1); line(k, 'ROOMS', 12.85, 1.78, -0.338, 0.2, 2.2, 0.17); line(k, 'DAY · WEEK · MONTH', 12.85, 1.58, -0.338, 0.11, 2.2, 0.15);
    paint([0.5, 0.47, 0.38], 1); k.wall('roofkit', 17.1, 17.62, 1.35, 1.72, -0.34); paint([0.05, 0.04, 0.04], 1); ['NO VISITORS', 'AFTER 11 P.M.', '- MGMT'].forEach((q, i) => line(k, q, 17.36, 1.6 - i * 0.105, -0.336, 0.065, 0.44, 0.15)); }
  // iron posts close the shop storey's two corners
  for (const [a, b] of [[A, B], [C, D]] as [P2, P2][]) { const q = t.frameFor(a, b, oy); k.f = q.fr; paint(null, 0.8); k.cyl('stone', a === A ? q.L : 0, 0, -0.5, SHOP_H - 1, 0.17, 0.17, 8); } k.f = fr;
  drawSign(k, oy, lod, t, { a: [-315.46, -681.43], b: [-297.29, -681.45], s: 9, y: 34, w: 12, h: 8.5, lines: ['HOTEL CORWIN', 'ROOMS', 'DAY · WEEK · MONTH'], style: 'ghost', ground: [0.42, 0.39, 0.32], ink: [0.05, 0.045, 0.05] }); k.f = fr;
  // the canopy's light on the sidewalk
  k.resetState(); k.rgb = [0.9, 1.7, 0]; k.uvMap = (s, _y, d) => [s - DOOR, d - 0.3]; t.pavePool(k, c0 - 1.4, c1 + 1.4, 0.35, 4.2); k.resetState();
  // ---- buff quoins where the brick meets the pale corner and at the brick's far ends, long and short by turns; panels under the top windows
  for (const [a, b, ends] of [[A, B, [0, 1]], [C, D, [0, 1]]] as [P2, P2, number[]][]) {
    const q = t.frameFor(a, b, oy), y2 = SHOP_H + 2 * H, L = q.L; k.f = q.fr; k.resetState();
    for (const e of ends) for (let y = y2, i = 0; y < SHOP_H + 10 * H - 0.1; y += H / (lod === 2 ? 4 : 7), i++) { const w = i % 2 ? 0.95 : 0.62, h = H / (lod === 2 ? 4 : 7) - (lod === 2 ? 0 : 0.035); k.grime = 0.85 + ((i * 7) % 5) * 0.03; const c0 = e ? L - w : 0; if (lod === 2) k.wall(LIME, c0, c0 + w, y, y + h, 0.012); else k.box(LIME, c0, c0 + w, y, y + h, 0, 0.05, ['back', 'top', e ? 'right' : 'left']); }
  }
  { const W31 = Array.from({ length: 11 }, (_, i) => 1.97 + 2.45 * (i + 0.5)); k.f = t.frameFor(A, B, oy).fr; ornaments(k, lod, W31, [], [3.195 + 2.45 * 1.5 - 1.225, ...[4, 6, 8].map((i) => 1.97 + 2.45 * i), 28.92 - 2.45], 1.97 + 2.45 * 10);
    k.f = t.frameFor(C, E, oy).fr; ornaments(k, lod, [2.79], [], [0.62], SPLIT - 0.32, ONE / 2 + 0.08);
    const P = [0, 1, 2].map((i) => 0.05 + 5.55 * (i + 0.5)); k.f = t.frameFor(E, D, oy).fr; ornaments(k, lod, P.flatMap((c) => [c - 0.16 - TWO / 2, c + 0.16 + TWO / 2]), P, [0.05, 5.6, 11.15, 16.3], null, TWO / 2 + 0.05, 0.1); k.f = fr; }
  // the cornice turns its corners in sharp mitres, on a row of block brackets a meter apart whose ends catch the light
  const GREEN = TINT!.paint!, yC = SHOP_H + 10 * H, yb = yC + 1.9 * 0.62; corniceMitre(k, oy, [A, B, C], yC, 1.9, 1.35, GREEN); corniceMitre(k, oy, [B, C, D], yC, 1.9, 1.35, GREEN);
  if (lod < 2) for (const [a, b] of [[A, B], [B, C], [C, D]] as [P2, P2][]) { const q = t.frameFor(a, b, oy), n = Math.max(3, Math.round(q.L / 1.05)); k.f = q.fr; k.resetState();
    for (let i = 0; i < n; i++) { const s = ((i + 0.5) * q.L) / n; k.col = GREEN; k.box('paint', s - 0.19, s + 0.19, yb - 0.42, yb, 0.07, 1.0, ['back', 'top', 'front'], 0.75, 0.55); k.col = GREEN.map((v) => v * 1.9) as V3; k.wall('paint', s - 0.19, s + 0.19, yb - 0.42, yb, 1.0); } k.col = null; }
  if (lod === 2) for (const f of [bway.faces[0], corner.faces[0]]) lowBays(k, t, oy, f, SHOP_H);
  k.f = fr; k.resetState();
  // ---- the vertical sign: a sheet-steel box on brackets, red neon tubes over painted letters, both faces
  const { s: S, y0, y1, in: di, out: dq } = SIGN, w = dq - di, th = 0.17, n = WORD.length, pitch = (y1 - y0 - 0.9) / n, lh = pitch * 0.72;
  paint(ENAMEL, 0.95); k.box('roofkit', S - th, S + th, y0, y1, di, dq, ['left', 'right'], 1, 0.75);
  for (const sd of [1, -1]) {
    const dd = sd > 0 ? dq : di, ox = fr.ox + fr.tx * (S + sd * th) + fr.nx * dd, oz = fr.oz + fr.tz * (S + sd * th) + fr.nz * dd;
    k.f = { ox, oy: fr.oy, oz, tx: -sd * fr.nx, tz: -sd * fr.nz, nx: sd * fr.tx, nz: sd * fr.tz };
    paint(ENAMEL, 0.95); k.wall('roofkit', 0, w, y0, y1, 0);
    // a border tube, dead along the bottom third
    for (const [a, b, c, d, on] of [[0.07, w - 0.07, y1 - 0.12, y1 - 0.07, 1], [0.07, 0.12, y0 + 6.5, y1 - 0.07, 1], [w - 0.12, w - 0.07, y0 + 6.5, y1 - 0.07, 1], [0.07, 0.12, y0 + 0.07, y0 + 6.5, 0], [w - 0.12, w - 0.07, y0 + 0.07, y0 + 6.5, 0], [0.07, w - 0.07, y0 + 0.07, y0 + 0.12, 0]]) { paint(on ? RED : DEAD, 1); if (on) k.uvMap = () => [0, 6500]; k.wall(on ? 'globe' : 'roofkit', a, b, c, d, 0.03); k.uvMap = null; }
    // painted sheet-metal letters, the neon standing off them; the dead three have lost most of their glass
    WORD.forEach(([ch, on], i) => { const y = y1 - 0.45 - (i + 1) * pitch + (pitch - lh) / 2; if (ch === ' ') return; paint(on ? [0.62, 0.05, 0.028] : DEAD, 1); if (on) k.uvMap = () => [0, 7500]; letters(k, on ? 'globe' : 'roofkit', ch, w / 2, y, 0.02, lh, 0.05, lod ? 2 : 0); k.uvMap = null;
      if (on) { paint([1.25, 0.3, 0.16], 1); k.uvMap = () => [0, 6500]; if (ch === 'W') { const h = lh - 0.12, W = strokeWidth('W', h); strokes('W', h, h * 0.1, (c) => k.poly('globe', c.map(([u, v]) => [w / 2 + (u - W / 2) * 1.5, y + 0.06 + v, 0.1] as V3), [0, 0, 1])); } else line(k, ch, w / 2, y + 0.06, 0.1, lh - 0.12, w, 0.1, 'globe'); k.uvMap = null; } });
  }
  k.f = fr; k.resetState();
  if (lod < 2) for (let y = y0 + 1; y < y1; y += 4.56) { k.grime = 0.75; k.bar('iron', [S, y, 0], [S, y, di], 0.09); for (const e of [-1.1, 1.1]) k.bar('iron', [S + e, y + 0.9, 0], [S, y, dq * 0.7], 0.03); }
  k.resetState();
}
const signs: BuildingSpec = { id: 'tl_corwin_signs', name: 'Hotel Corwin, signs', address: '1255 Broadway', gameId: 1385, bbox: box(SEAT), collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: SIGN.y1, reveal: 0, seat: SEAT, ownSigns: true, faces: [{ a: C, b: D, kind: 'street' }] /* the whole front once more, for the shell cutter: the old wall is one triangle across both halves */, build: withFar(corwinSigns, 0.3), ownFar: true, proxy: shadowOf(corwinSigns, 0.8) };

export const CORWIN: BuildingSpec[] = [main, corner, bway, signs, sixth];
export const CORWIN_GROUPS: Record<string, string[]> = { tl_corwin: ['tl_corwin', 'tl_corwin_corner', 'tl_corwin_bway', 'tl_corwin_signs'], tl_corwin_6: ['tl_corwin_6'] };
