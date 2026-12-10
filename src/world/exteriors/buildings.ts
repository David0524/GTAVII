/**
 * The slice's hero buildings (docs/plans/exteriors_slice.md §1). World coordinates come from the game's own footprints
 * (public/data/chunks), heights from NYC footprint LiDAR; storey heights and facade grammar from period and
 * public-domain sources listed in the plan. Only board 1's building is specified so far.
 */
import { facesFromRing, type BuildingSpec } from './facade';

export const HERO_BUILDINGS: Record<string, BuildingSpec> = {
  /** Western Union Telegraph Building, 186 Fifth Ave (SW corner of 5th Ave and 23rd St), Henry J. Hardenbergh, 1883–84.
   *  Red pressed brick with stone and terracotta trim, 6 floors + slate mansard with gabled dormers (7 storeys).
   *  Footprint 30.5 m on 23rd St × 8.7 m on Fifth (game id 3742, LiDAR roof 31.1 m above the road). */
  wu186: {
    id: 'wu186', name: 'Western Union Building', address: '186 Fifth Avenue', gameId: 3742,
    bbox: [-63.29, -32.72, -16.3, -7.59],
    floors: [
      { kind: 'shop', h: 5.2, courseAbove: 0.32 },
      { kind: 'arched', h: 4.2, sill: 0.8, head: 3.75, w: 1.5, courseAbove: 0.2 },
      { kind: 'paired', h: 4.0, sill: 0.7, head: 3.35, panels: true },
      { kind: 'paired', h: 3.8, sill: 0.7, head: 3.2 },
      { kind: 'paired', h: 3.8, sill: 0.7, head: 3.2, courseAbove: 0.2 },
      { kind: 'arched', h: 3.9, sill: 0.6, head: 3.45, w: 1.3, panels: true },
    ],
    cornice: { h: 1.5, proj: 0.62 },
    mansard: { h: 4.4, inset: 1.8, dormers: true },
    roofH: 30.8,
    reveal: 0.24,
    faces: [
      // 23rd St (north), from the Fifth Ave corner west to the party wall
      { a: [-32.74, -16.3], b: [-63.27, -16.3], kind: 'street', bay: 3.75, margin: 0.85, hipA: true },
      // Fifth Ave (east), from the south party wall north to the corner; fire escape on the south bay
      { a: [-32.73, -7.6], b: [-32.74, -16.3], kind: 'street', bay: 3.6, margin: 0.75, hipB: true, fireEscape: { bays: [0], fromFloor: 1 } },
      // west party wall over No. 669's roof (21 m)
      { a: [-63.27, -16.3], b: [-63.25, -7.59], kind: 'party', from: 20.8 },
    ],
  },
};
/** Flatiron footprint from the game's chunk data (id 436), split into the tower and the one-storey 1902 "cowcatcher"
 *  shop at the north tip. Reversed from the chunk order so face normals point out. */
const FLAT_RAW: [number, number][] = [[-3.02,-8.58],[-2.8,-8.8],[-3.05,-15.8],[-2.95,-16.01],[-2.8,-16.19],[-2.61,-16.32],[-2.39,-16.39],[-2.15,-16.4],[-1.92,-16.35],[-1.72,-16.23],[-1.56,-16.06],[0.95,-9.84],[1.12,-9.81],[1.6,-9.64],[2.05,-9.42],[3.42,-7.92],[3.62,-7.46],[24.84,42.41],[24.88,42.82],[24.86,43.24],[24.77,43.65],[24.63,44.04],[24.42,44.41],[24.17,44.74],[23.86,45.04],[23.52,45.28],[23.17,45.45],[22.74,45.6],[22.33,45.67],[21.91,45.68],[21.15,45.68],[-0.91,45.57],[-1.39,45.46],[-1.84,45.3],[-2.27,45.07],[-2.67,44.79],[-3.02,44.45],[-3.33,44.08],[-3.59,43.66],[-3.78,43.22],[-3.92,42.75],[-3.99,42.27],[-4,41.78],[-3.93,-6.8],[-3.79,-7.29],[-3.59,-7.75],[-3.33,-8.18]];
const FLAT_TOWER = [...FLAT_RAW.slice(16), FLAT_RAW[0]].reverse() as [number, number][];
const FLAT_CC = FLAT_RAW.slice(0, 17).reverse() as [number, number][];

/** Flatiron Building, 175 Fifth Ave (D. H. Burnham & Co., 1902): rusticated limestone base (ground + 3), a buff glazed
 *  terracotta shaft with shallow oriel bays, an arcaded capital and attic under a deep terracotta cornice. The 1905
 *  penthouse is not modelled yet (the roof stops at the cornice, ~82 m; LiDAR 91.5 m). */
HERO_BUILDINGS.flatiron = {
  id: 'flatiron', name: 'Flatiron Building', address: '175 Fifth Avenue', gameId: 436,
  bbox: [-4.05, 24.95, -16.45, 45.75],
  floors: [
    { kind: 'shop', h: 5.2, courseAbove: 0.3, mat: 'limestone' },
    { kind: 'paired', h: 4.1, mat: 'limestone', w: 0.95, sill: 0.8, head: 3.3 },
    { kind: 'paired', h: 4.1, mat: 'limestone', w: 0.95, sill: 0.8, head: 3.3 },
    { kind: 'paired', h: 4.1, mat: 'limestone', w: 0.95, sill: 0.8, head: 3.3, courseAbove: 0.45, trim: 'limestone' },
    ...Array.from({ length: 12 }, () => ({ kind: 'paired' as const, h: 3.85, mat: 'terracotta_buff' as const, surround: false, oriel: true, w: 0.95, sill: 0.75, head: 3.1 })),
    { kind: 'arched', h: 4.0, mat: 'terracotta_buff', surround: false, w: 1.3, sill: 0.7, head: 3.5, courseAbove: 0.3, trim: 'terracotta_buff' },
    { kind: 'arched', h: 4.0, mat: 'terracotta_buff', surround: false, w: 1.3, sill: 0.7, head: 3.5 },
    { kind: 'arched', h: 4.0, mat: 'terracotta_buff', surround: false, w: 1.3, sill: 0.7, head: 3.5, courseAbove: 0.35, trim: 'terracotta_buff' },
    { kind: 'single', h: 3.4, mat: 'terracotta_buff', surround: false, w: 0.8, sill: 0.8, head: 2.6 },
  ],
  cornice: { h: 2.6, proj: 1.3, frieze: 'terracotta_buff', corbel: 'terracotta_buff', cap: 'terracotta_buff' },
  roofH: 81.7, reveal: 0.2,
  roof: FLAT_TOWER,
  faces: facesFromRing(FLAT_TOWER, { minStreet: 3, bay: 3.6, margin: 0.6, oriels: (len) => (len > 30 ? Array.from({ length: 20 }, (_, i) => i).filter((i) => i % 3 === 1) : []) }),
};
/** The 1902 one-storey shop at the prow ("the cowcatcher"): cast iron and plate glass. */
HERO_BUILDINGS.flatiron_cc = {
  id: 'flatiron_cc', name: 'Flatiron prow shop', address: '175 Fifth Avenue (prow)', gameId: 436,
  bbox: [-3.1, 3.7, -16.45, -7.4],
  floors: [{ kind: 'shop', h: 4.6, mat: 'limestone' }],
  cornice: { h: 0.7, proj: 0.3, frieze: 'iron', corbel: 'iron', cap: 'iron' },
  roofH: 5.3, reveal: 0.2, roof: FLAT_CC,
  faces: facesFromRing(FLAT_CC, { minStreet: 2.5, bay: 2.6, margin: 0.4 }),
};
/** Buildings installed together (one shell collapse, one base height). */
export const HERO_GROUPS: Record<string, string[]> = { wu186: ['wu186'], flatiron: ['flatiron', 'flatiron_cc'] };

/** LiDAR shell height (m above the road) of each replaced building, to find its base from the streamed shell. */
export const SHELL_HEIGHT: Record<string, number> = { wu186: 31.1, flatiron: 91.5 };
