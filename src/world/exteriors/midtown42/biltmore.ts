/**
 * The Hotel Biltmore as it stood until 1981 (docs/research/buildings/1278.json: 1913, Warren & Wetmore; confidence D, no photograph of the 1970s seen: the
 * masses are sure, the pattern of the windows is a guess): granite at the street, stone below, a long brick shaft and a light terracotta crown above the 21st
 * storey. Four storeys fill the block from Madison to Vanderbilt; over them a U, its court open east to the terminal. The map data holds today's
 * block with the court built over; its own parts of 82 m beside one of 35 give the court's width.
 */
import { facesFromRing, type BuildingSpec, type FloorSpec } from '../facade';
import { begin, canopy } from '../herald/mercys';
import type { P2 } from './theater';

const LS = 'limestone_smooth' as const, NW: P2 = [144.3, -1704.8], SW: P2 = [144.8, -1643.8], SE: P2 = [209.5, -1644.3], NE: P2 = [209.1, -1705.3], BASE = 25, TOP = 93, COURT = 166.5;
const TINT: BuildingSpec['tint'] = { limestone_smooth: [0.86, 0.82, 0.74], limestone: [0.84, 0.8, 0.72], brick: [0.7, 0.84, 0.84], shopfront: [0.5, 0.52, 0.5] };
const bbox: BuildingSpec['bbox'] = [144.3, 209.5, -1705.3, -1643.8], address = '333-335 Madison Avenue', SEAT: P2[] = [NW, SW, SE, NE];
/** the doors of the rooms behind the front, where interiors has them: [along the face, width, kind] */
const doors = (l: [number, number, number][]) => l.map(([s, w, kindId]) => ({ s, w, kindId }));
const street = { kind: 'street' as const, bay: 4.4, margin: 0.8, shopBay: 4.4, hipA: true, hipB: true };
const base: BuildingSpec = { id: 'biltmore_base', name: 'Hotel Biltmore, base', address, gameId: 4892, bbox, collapse: 'faces', seat: SEAT, heads: 'lintel', reveal: 0.32, blades: [], phase: 1, tint: TINT, roofH: BASE,
  floors: [{ kind: 'shop', h: 5.6, mat: LS, trim: LS, courseAbove: 0.35 }, { kind: 'arched', h: 7.4, mat: 'limestone', trim: LS, w: 2.6, sill: 0.7, head: 6.7, courseAbove: 0.4 }, ...[0, 1].map((i): FloorSpec => ({ kind: 'paired', h: 5.4, mat: i ? LS : 'limestone', trim: LS, w: 1.1, sill: 1.0, head: 4.4, surround: false }))], cornice: { h: 1.2, proj: 0.8, frieze: LS, corbel: LS, cap: LS },
  faces: [{ a: SW, b: SE, ...street, doors: doors([[13.05, 0.95, 10], [20.54, 0.95, 8], [28.04, 0.95, 14], [35.54, 0.95, 6], [43.03, 0.95, 11], [50.53, 0.95, 5], [56.65, 1.6, 7]]) }, { a: SE, b: NE, ...street, doors: doors([[6.73, 0.95, 15], [14.36, 0.95, 26], [19.09, 0.95, 10], [26.72, 0.95, 15], [34.34, 0.95, 3], [39.68, 0.95, 3]]) }, { a: NE, b: NW, ...street, doors: doors([[2.74, 0.95, 4], [8.2, 1.6, 7], [18.96, 1.6, 7], [30.41, 0.95, 24], [34.36, 0.95, 14], [40.43, 0.95, 5], [48.62, 0.95, 15], [54.69, 0.95, 23]]) }, { a: NW, b: SW, ...street, doors: doors([[14.11, 0.95, 14], [25.25, 0.95, 11], [27.09, 0.95, 10], [38.22, 0.95, 26], [43.17, 0.95, 3]]) }],
  // the shells of today's block, its filled court and the boxes on its roof
  cut: { ring: [144, -1705.6, 209.9, -1705.6, 209.9, -1643.5, 144, -1643.5], h: 110 } };
const n = 19, fh = (TOP - BASE - 2.8) / n, U: P2[] = [[144.6, -1644], [204, -1644.4], [204, -1659.7], [COURT, -1659.5], [COURT, -1690], [204, -1690.2], [203.6, -1705.1], [144.6, -1704.6]];
const wings: BuildingSpec = { id: 'biltmore_wings', name: 'Hotel Biltmore, upper storeys', address, gameId: 4892, bbox, collapse: 'faces', seat: SEAT, lift: BASE, heads: 'brick', reveal: 0.22, blades: [], tint: TINT, roofH: TOP - BASE,
  floors: Array.from({ length: n }, (_, i): FloorSpec => ({ kind: i === n - 2 ? 'arched' : 'paired', h: fh, mat: i >= n - 3 || i === 0 ? LS : 'brick', trim: LS, w: i === n - 2 ? 1.7 : 1.0, sill: 0.8, head: fh - 0.5, surround: false, ...(i === 0 || i === n - 4 ? { courseAbove: 0.45 } : {}) })), cornice: { h: 2.8, proj: 1.6, frieze: LS, corbel: LS, cap: LS },
  faces: facesFromRing(U, { minStreet: 2, bay: 4.4, margin: 0.8 }).map((f) => ([f.a, f.b].every(([x, z]) => x > 160 && z > -1690.3 && z < -1659.4) ? { ...f, minLod: 2 as const } : f)) }; // (the court's walls stand far back)
/** the canopy of the main door on E 43rd Street */
const signs: BuildingSpec = { id: 'biltmore_signs', name: 'Hotel Biltmore, canopy', address: '', gameId: 4892, bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 5, reveal: 0, seat: SEAT, faces: [],
  build: (k, oy, lod, t) => { begin(k, lod, t, 1913); const { fr } = t.frameFor(SW, SE, oy); k.f = fr; canopy(56.6, 9, 3.6, 4.4, 'HOTEL'); k.resetState(); } };
export const BILTMORE: Record<string, BuildingSpec> = { biltmore_base: base, biltmore_wings: wings, biltmore_signs: signs };
export const BILTMORE_GROUPS: Record<string, string[]> = { biltmore: ['biltmore_base', 'biltmore_signs'], biltmore_wings: ['biltmore_wings'] };
