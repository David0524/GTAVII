/**
 * Madison to Vanderbilt Avenue, 42nd to 43rd Street, as it stood until the 2010s: four buildings where the map has two low stand-ins and open ground.
 * Outlines, heights and fronts from the building research (docs/research/buildings/1277.md on claude/building-research-74): city records, photographs of
 * 1922 to 1931 and of the 1980s. Confidence B for the two on 42nd Street, C for the two on 43rd. What the shops sold in 1974 is not known.
 */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { tower } from '../herald/west';
import { earclip, type Mass } from '../mass';
import type { Lod, P2, V3 } from './theater';
import { roof, walls } from './shadows';

const LS: MatKey = 'limestone_smooth', BRICK: MatKey = 'brick', R: MatKey = 'roofkit';
export const ID_1277 = { liggett: 486, madison331: 485, vanderbilt: 900007, east43: 900008 };
const LIGGETT: P2[] = [[187, -1625.9], [187.4, -1584.2], [187.5, -1574.4], [188.3, -1574.4], [188.4, -1565.3], [145.2, -1564.9], [144.8, -1605.5], [162.2, -1605.6], [162.3, -1599.5], [174.8, -1599.6], [174.5, -1625.7]];
const VANDERBILT: P2[] = [[189.2, -1565.3], [192.8, -1586.5], [197.1, -1586.5], [196.9, -1610.9], [199.9, -1626], [209.8, -1626], [210.5, -1565.5]];
const EAST43: P2[] = [[199.9, -1626], [196.9, -1610.9], [197.1, -1586.5], [192.8, -1586.5], [189.2, -1565.3], [188.4, -1565.3], [188.3, -1574.4], [187.5, -1574.4], [187.4, -1584.2], [187, -1625.9]];
const MADISON: P2[] = [[174.5, -1625.7], [174.7, -1605.7], [162.2, -1605.6], [144.8, -1605.5], [144.5, -1625.5]];
const H = { liggett: 96.6, vanderbilt: 67.1, east43: 27.1, madison: 57.9 }, V_BASE = 27.4;
const hide = (...m: [number, P2[]][]): Mass[] => m.map(([h, ring]) => ({ h, ring, kind: 'deco' }));
/** the shells the map has on this ground, taken away whole */
const OLD: Record<number, number[]> = { 486: [189.63, -1625.9, 189.63, -1564.59, 159.23, -1564.64, 159.23, -1625.95], 485: [159.23, -1625.95, 159.23, -1564.64, 144.12, -1564.67, 144.03, -1625.98] };

// The Liggett Building, 23 storeys: a dark glazed shop base two storeys high, a band of light stone with small windows, brown brick, a block of five storeys set back over the main cornice
const dark: FloorSpec = { kind: 'triple', h: 4.6, mat: 'paint', trim: 'paint', w: 1.15, sill: 0.4, head: 4.1, surround: false }, band: FloorSpec = { kind: 'paired', h: 3.6, mat: LS, trim: LS, w: 0.8, sill: 0.9, head: 2.7, surround: false, courseAbove: 0.4 };
const liggett = tower({ id: 'liggett', name: 'Liggett Building', address: '317 Madison Avenue', parts: [[486, 77.5, LIGGETT], [0, H.liggett, [[184.4, -1595.4], [184.8, -1568.9], [148.8, -1568.5], [148.5, -1595.1]]]], gameId: 486, storey: 4.0, bay: 2.75, wall: BRICK, tint: [0.74, 0.84, 0.84], seed: 317, deep: true, crown: 1.1, base: [dark, band],
  others: hide([V_BASE, VANDERBILT], [H.east43, EAST43], [H.madison, MADISON]), fronts: [
    [145.2, -1564.9, 188.4, -1565.3, [[4.5, 0.95, 12], [13, 0.95, 6], [21.6, 1.8, 13], [31, 0.95, 1], [39, 0.95, 21]]], [144.8, -1605.5, 145.2, -1564.9, [[6, 0.95, 2], [15, 0.95, 11], [24, 0.95, 17], [35, 0.95, 12]]], [187, -1625.9, 174.5, -1625.7, [[6.2, 1.6, 13]]]] });

// The Vanderbilt Avenue Building: six storeys of light stone, tall triple windows between broad plain piers, carved panels and a strong cornice; a plain light tower of twelve storeys stands back on it
const tall: FloorSpec = { kind: 'triple', h: 4.15, mat: LS, trim: LS, w: 1.12, sill: 0.45, head: 3.75, surround: false };
const vanderbilt = tower({ id: 'vanderbilt_ave', name: 'Vanderbilt Avenue Building', address: '51 East 42nd Street', parts: [[ID_1277.vanderbilt, V_BASE, VANDERBILT], [0, H.vanderbilt, [[199.6, -1620], [207.2, -1620], [207.7, -1569.2], [193.6, -1569.1], [196, -1583.5], [199.8, -1583.5]]]], gameId: ID_1277.vanderbilt, storey: 3.3, bay: 2.7, wall: LS, tint: [0.92, 0.89, 0.83], seed: 51, deep: true, crown: 0.9,
  base: [{ ...tall, courseAbove: 0.35 }, tall, tall, { ...tall, courseAbove: 0.45 }, { kind: 'triple', h: 3.7, mat: LS, trim: LS, w: 1.1, sill: 1.3, head: 3.1, surround: false }], others: hide([77.5, LIGGETT], [H.east43, EAST43]), fronts: [
    [189.2, -1565.3, 210.5, -1565.5, [[3.6, 0.95, 21], [10.6, 1.8, 13], [17.8, 0.95, 5]]], [210.5, -1565.5, 209.8, -1626, [[5, 0.95, 16], [13, 0.95, 12], [21, 0.95, 11], [30, 1.8, 13], [39, 0.95, 6], [48, 0.95, 2], [56, 0.95, 17]]], [209.8, -1626, 199.9, -1626, [[5, 0.95, 5]]]] });
{ const f = vanderbilt[1]; f.piers = { fromFloor: 1, toFloor: 4, mat: LS, w: 1.9, proj: 0.16 }; f.reveal = 0.4; f.cornice = { h: 1.0, proj: 1.0, frieze: LS, corbel: LS, cap: LS }; for (const q of f.faces) { q.bay = 7.1; q.margin = 1.1; } }

// No. 331 Madison: dark brick with paired windows, light quoins up its corner and between the bays, a stone base of tall piers with dark glass
const madison = tower({ id: 'madison331', name: '331 Madison Avenue', address: '331 Madison Avenue', parts: [[485, H.madison, MADISON]], gameId: 485, storey: 3.9, bay: 2.45, wall: BRICK, tint: [0.4, 0.5, 0.54], seed: 331, deep: true, crown: 0.7, base: [{ kind: 'triple', h: 4.8, mat: LS, trim: LS, w: 1.25, sill: 0.3, head: 4.5, surround: false, courseAbove: 0.5 }],
  others: hide([77.5, LIGGETT]), fronts: [[144.5, -1625.5, 144.8, -1605.5, [[5, 0.95, 6], [14.5, 0.95, 12]]], [174.5, -1625.7, 144.5, -1625.5, [[5, 0.95, 11], [14.5, 1.6, 13], [24, 0.95, 5]]]] });
{ const f = madison[1]; f.piers = { fromFloor: 1, toFloor: 1, mat: LS, w: 0.7, proj: 0.12 }; for (const q of f.faces) q.bay = 4.4; }
const Q0 = 10.9, quoins: BuildingSpec = { id: 'madison331_quoins', name: '331 Madison Avenue, quoins', address: '', gameId: 485, bbox: madison[0].bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: H.madison, reveal: 0, tint: { limestone_smooth: [0.86, 0.83, 0.76] }, ownSigns: true, blades: [], seat: MADISON, faces: [],
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { begin(k, lod, t, 331); for (const [a, b, at] of [[[144.5, -1625.5], [144.8, -1605.5], [0.45, 9.8, 19.55]], [[174.5, -1625.7], [144.5, -1625.5], [0.45, 9.8, 19.6, 29.55]]] as [P2, P2, number[]][]) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr;
      for (const c of at) { const D = c < 1 || c > L - 1 ? 0.62 : 0.32; if (lod === 2) { paint([0.95, 0.95, 0.95], 1); k.wall(LS, c - 0.35, c + 0.35, Q0, 48.5, D); continue; } for (let y = Q0, i = 0; y < 48.4; y += 0.62, i++) { const w = i % 2 ? 0.45 : 0.3, v = 0.86 + rnd() * 0.2; paint([v, v * 0.99, v * 0.96], 1); if (lod === 0) k.box(LS, (c < 1 ? -D : c - w), (c > L - 1 ? L + D : c + w), y, y + 0.6, 0, D, ['back'], 1, 0.95); else k.wall(LS, (c < 1 ? -D : c - w), (c > L - 1 ? L + D : c + w), y, y + 0.6, D); } }
      paint([0.95, 0.94, 0.9], 1); k.box(LS, 0, L, 48.6, 49.1, 0, 0.66, ['back'], 1, 0.8); } k.resetState(); } };

// 48-50 E 43rd: a narrow brick front; four storeys with a wide band of windows in the middle and a small window at each side, under them a frame of light stone two storeys high round dark glass
const FRONT: [P2, P2] = [[199.9, -1626], [187, -1625.9]];
const pane = (k: Kit, t: FacadeTools, s0: number, s1: number, y0: number, y1: number, d: number, lit: number) => { const c = (s0 + s1) / 2; k.rgb = t.glassRGB(rnd() < lit, rnd(), (s1 - s0) / 2, 99, 1.4); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', s0, s1, y0, y1, d); k.rgb = null; k.uvMap = null; };
const east43: BuildingSpec = { id: 'east43_48', name: '48-50 East 43rd Street', address: '48-50 East 43rd Street', gameId: ID_1277.east43, bbox: [187, 199.95, -1626.1, -1565.2], collapse: 'faces', floors: [{ kind: 'single', h: H.east43 }], cornice: { h: 0, proj: 0 }, roofH: H.east43, reveal: 0.25, blades: [], seat: [...FRONT], tint: { brick: [0.48, 0.54, 0.56], limestone_smooth: [0.86, 0.83, 0.77], shopfront: [0.5, 0.45, 0.4] }, faces: [{ a: FRONT[0], b: FRONT[1], kind: 'street' }],
  build: (k, oy, lod, t) => { begin(k, lod, t, 4348); const { fr, L } = t.frameFor(FRONT[0], FRONT[1], oy); k.f = fr; const D = lod === 2 ? -0.01 : -0.25, G = 4.6, B = 12.6, box = (m: MatKey, a: number, b: number, y0: number, y1: number, d0: number, d1: number) => (lod === 2 ? k.wall(m, a, b, y0, y1, d1) : k.box(m, a, b, y0, y1, d0, d1, ['back'], 1, 0.85));
    t.shopFloor(k, L, [0.4, 4.4, 8.4, L - 0.4], G, LS, [[2.4, 5], [6.4, 12], [10.6, 13]].map(([s, kindId]) => ({ unit: null, door: { s, w: 0.95, h: 2.25 }, kindId })), false, 0.4, 1, null); k.resetState(); paint(null, 0.9); k.wall(LS, 0, 0.42, -1.2, G, 0.01); k.wall(LS, L - 0.42, L, -1.2, G, 0.01);
    { const q = t.frameFor([188.3, -1565.35], [189.3, -1565.35], oy); k.f = q.fr; paint(null, 0.8); k.wall('brick_soot', 0, q.L, -1.5, H.east43, 0); k.f = fr; } // the lot's tail between its two tall neighbors comes out on 42nd Street, 0.8 m wide
    // the stone frame, two dark storeys in it; a dark sheet behind all the glass, so nothing shows between the panes
    paint([0.04, 0.04, 0.042], 1); k.wall(R, -0.02, L + 0.02, G - 0.4, H.east43 - 0.7, D - 0.012);
    paint(null, 1); box(LS, 0, 0.75, G, B, D, 0.05); box(LS, L - 0.75, L, G, B, D, 0.05); box(LS, 0, L, B - 0.9, B, D, 0.08); for (const y of [G, G + 3.6]) { paint([0.07, 0.07, 0.075], 1); k.wall(R, 0.75, L - 0.75, y, y + 0.95, D + 0.02); for (let i = 0; i < 6; i++) { const w = (L - 1.5) / 6, a = 0.75 + i * w; pane(k, t, a + 0.04, a + w - 0.04, y + 0.95, y === G ? y + 3.6 : B - 0.9, D, 0.3); if (lod < 2) { paint([0.09, 0.09, 0.09], 1); k.wall(R, a - 0.04, a + 0.04, y + 0.95, y === G ? y + 3.6 : B - 0.9, D + 0.03); } } }
    paint([0.09, 0.09, 0.09], 1); k.wall(R, L - 0.82, L - 0.72, G, B - 0.9, D + 0.03); k.wall(R, 0.72, 0.82, G, B - 0.9, D + 0.03);
    // four storeys of brick
    const sh = (H.east43 - 1.1 - B) / 4, W: P2[] = [[1.15, 2.35], [3.75, L - 3.75], [L - 2.35, L - 1.15]]; for (let i = 0; i < 4; i++) { const y = B + i * sh, a = y + 0.95, b = y + sh - 0.35; paint(null, 0.95); k.wall(BRICK, 0, L, y, a, 0); k.wall(BRICK, 0, L, b, y + sh, 0); let s = 0; for (const [p, q] of W) { k.wall(BRICK, s, p, a, b, 0); s = q; } k.wall(BRICK, s, L, a, b, 0);
      W.forEach(([p, q], j) => { const n = j === 1 ? 4 : 1; if (lod < 2) { paint([0.3, 0.27, 0.25], 0.7); k.box(R, p, p + 0.02, a, b, D, 0, ['back', 'left'], 1, 1); k.box(R, q - 0.02, q, a, b, D, 0, ['back', 'right'], 1, 1); k.box(R, p, q, b - 0.02, b, D, 0, ['back', 'top'], 1, 1); paint([0.8, 0.78, 0.72], 1); k.box(LS, p - 0.06, q + 0.06, a - 0.12, a, D, 0.06, ['back'], 1, 0.9); } for (let m = 0; m < n; m++) { const w = (q - p) / n; pane(k, t, p + m * w + 0.03, p + (m + 1) * w - 0.03, a, b, D, 0.25); if (lod < 2) { paint([0.62, 0.6, 0.55], 1); k.wall(R, p + m * w - 0.03, p + m * w + 0.03, a, b, D + 0.03); k.wall(R, p + m * w, p + (m + 1) * w, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, D + 0.03); } } if (j === 1) { paint([0.74, 0.72, 0.66], 1); k.wall(LS, p, q, b, Math.min(b + 0.35 + 0.9, y + sh + 0.0), 0.012); } }); }
    paint([0.9, 0.88, 0.82], 1); box(LS, 0, L, H.east43 - 1.1, H.east43 - 0.75, -0.3, 0.14); paint(null, 0.9); k.wall(BRICK, 0, L, H.east43 - 0.75, H.east43, 0); k.resetState(); k.rgb = [0.07, 0.07, 0.068]; for (const t3 of earclip(EAST43)) k.worldPoly(R, [...t3].reverse().map((i) => [EAST43[i][0], oy + H.east43 - 0.5, EAST43[i][1]] as V3), [0, 1, 0]); k.rgb = null; k.resetState(); },
  proxy: (k, oy, t) => { walls(k, oy, t, [{ a: FRONT[0], b: FRONT[1] }], -1, H.east43, 0.1); roof(k, oy, EAST43, H.east43 - 0.6); } };

liggett[1].tint = { ...liggett[1].tint, paint: [0.05, 0.05, 0.052] }; // (dark metal round the glass)
liggett[0].cut = { ring: OLD[486], h: 9 }; madison[0].cut = { ring: OLD[485], h: 12 };
const list = [...liggett, ...vanderbilt, ...madison, quoins, east43];
export const VANDERBILT_BLOCK: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const VANDERBILT_GROUPS: Record<string, string[]> = { liggett: ['liggett', 'liggett_street'], vanderbilt_ave: ['vanderbilt_ave', 'vanderbilt_ave_street'], madison331: ['madison331', 'madison331_street', 'madison331_quoins'], east43_48: ['east43_48'] };
