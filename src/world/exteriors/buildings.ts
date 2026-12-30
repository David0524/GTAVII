/**
 * The slice's hero buildings (docs/plans/exteriors_slice.md §1). World coordinates come from the game's own footprints
 * (public/data/chunks), heights from NYC footprint LiDAR; storey heights and facade grammar from period and
 * public-domain sources listed in the plan. Only board 1's building is specified so far.
 */
import { facesFromRing, type BuildingSpec } from './facade';
import { dropGoneFronts } from '../goneFronts';
import { ROW_FRONTS } from './rowFronts';
import { FOOTBRIDGE } from './footbridge';
import { flatironRoof, forwardBays, roofLife } from './crown';
import { frame } from './kit';
import { corner186 } from './corner186';
import type { MatKey } from './kit';
import { NEXT_DOOR, RECORDED } from './recorded';
import { NYL_MASSES } from './newYorkLife';
import { MET_NORTH } from './metlife';
import { AREA_BUILDINGS, AREA_GROUPS } from './areas';
import { ENAMEL, rowSpec, type RowPrev } from './rowKit';
import { LOT_RING } from './lot';

const WS: MatKey = 'limestone_smooth'; // 186's painted stone
export const HERO_BUILDINGS: Record<string, BuildingSpec> = {
  /** Western Union Telegraph Building, 186 Fifth Ave (SW corner of 5th Ave and 23rd St), Henry J. Hardenbergh, 1883–84.
   *  Red pressed brick with stone and terracotta trim, 6 floors + slate mansard with gabled dormers (7 storeys).
   *  Footprint 30.5 m on 23rd St × 8.7 m on Fifth (game id 3742, LiDAR roof 31.1 m above the road). */
  wu186: {
    id: 'wu186', name: 'Western Union Building', address: '186 Fifth Avenue', gameId: 3742,
    bbox: [-63.29, -32.72, -16.3, -7.59],
    // after the photograph of 1979 (docs/research 824): dark painted brick, WHITE painted stone round every window and in bands, wide flat-arched windows on the second
    // floor, tall pairs above, wide arched ones on the sixth, a slate mansard with gabled dormers toward 23rd, a stepped gable on Fifth (corner186.ts, with the sign band)
    tint: { brick_paint: [2.1, 0.86, 0.88], brick: [0.7, 0.62, 0.64], stone: [1.62, 1.58, 1.5], limestone_smooth: [0.98, 0.95, 0.88] },
    lit: [0, 0.12, 0.08, 0.05, 0.09, 0.06],
    onRoof: (k, oy, lod) => corner186(k, oy, lod),
    floors: [
      { kind: 'shop', h: 5.2, courseAbove: 0.32 },
      { kind: 'single', h: 4.4, sill: 0.55, head: 3.95, w: 2.55, courseAbove: 0.26, frame: { mat: WS, band: 0.3, proj: 0.09, seg: 0.5, bars: 2 } },
      { kind: 'paired', h: 4.1, sill: 0.62, head: 3.6, w: 1.0, frame: { mat: WS, band: 0.24, seg: 0.24, post: true } },
      { kind: 'paired', h: 3.7, sill: 0.75, head: 2.95, w: 0.92, frame: { mat: WS, band: 0.2, post: true, roll: true } },
      { kind: 'paired', h: 3.6, sill: 0.7, head: 2.95, w: 0.92, courseAbove: 0.34, frame: { mat: WS, band: 0.2, post: true } },
      { kind: 'single', h: 3.8, sill: 0.55, head: 3.3, w: 2.2, panels: true, frame: { mat: WS, band: 0.22, seg: 0.42, bars: 1 } },
    ],
    cornice: { h: 1.6, proj: 0.62, cap: 'stone' },
    mansard: { h: 4.4, inset: 1.8, dormers: true },
    roofH: 30.8,
    reveal: 0.24,
    billboard: { face: 0, s: 15, w: 10 },
    wallAd: { face: 2 },
    faces: [
      // 23rd St (north), from the Fifth Ave corner west to the party wall
      { a: [-32.74, -16.3], b: [-63.27, -16.3], kind: 'street', bay: 4.8, shopBay: 3.75, margin: 0.85, hipA: true, quiet: [0, 8.35] },
      // Fifth Ave (east), from the south party wall north to the corner; fire escape on the south bay
      { a: [-32.73, -7.6], b: [-32.74, -16.3], kind: 'street', bay: 3.6, margin: 0.75, hipB: true, quiet: [0, 8.8], fireEscape: { bays: [0], fromFloor: 1 } },
      // west party wall over No. 669's roof (21 m)
      { a: [-63.27, -16.3], b: [-63.25, -7.59], kind: 'party', from: 20.8 },
    ],
  },
};
/** Flatiron footprint from the game's chunk data (id 436), split into the tower and the one-storey 1902 "cowcatcher"
 *  shop at the north tip. Reversed from the chunk order so face normals point out. */
const FLAT_RAW: [number, number][] = [[-3.02,-8.58],[-2.8,-8.8],[-3.05,-15.8],[-2.95,-16.01],[-2.8,-16.19],[-2.61,-16.32],[-2.39,-16.39],[-2.15,-16.4],[-1.92,-16.35],[-1.72,-16.23],[-1.56,-16.06],[0.95,-9.84],[1.12,-9.81],[1.6,-9.64],[2.05,-9.42],[3.42,-7.92],[3.62,-7.46],[24.84,42.41],[24.88,42.82],[24.86,43.24],[24.77,43.65],[24.63,44.04],[24.42,44.41],[24.17,44.74],[23.86,45.04],[23.52,45.28],[23.17,45.45],[22.74,45.6],[22.33,45.67],[21.91,45.68],[21.15,45.68],[-0.91,45.57],[-1.39,45.46],[-1.84,45.3],[-2.27,45.07],[-2.67,44.79],[-3.02,44.45],[-3.33,44.08],[-3.59,43.66],[-3.78,43.22],[-3.92,42.75],[-3.99,42.27],[-4,41.78],[-3.93,-6.8],[-3.79,-7.29],[-3.59,-7.75],[-3.33,-8.18]];
/** Hero footprint override: the game footprint's tower ends in a 6.7 m flat north face (the shell is extruded over the
 *  one-storey prow shop too). The real prow is about 2 m wide and rounded: carry the Fifth Ave and Broadway fronts
 *  north to a 1 m-radius nose over the tip of the lot. Original order, reversed below. */
const FLAT_NOSE: [number, number][] = (() => {
  const C: [number, number] = [-2.3, -15.2], r = 1.0, arc: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (Math.PI * i) / 8; arc.push([+(C[0] + r * Math.cos(a)).toFixed(3), +(C[1] + r * Math.sin(a)).toFixed(3)]); }
  return [[-3.95, -10.0], ...arc, [2.54, -10.0]];
})();
const FLAT_TOWER = [...FLAT_RAW.slice(16, 44), ...FLAT_NOSE].reverse() as [number, number][];
/** the 1905 penthouse: low studios well behind the balustrade, ending 19 m short of the prow */
const FLAT_PH: [number, number][] = [[4.6, 4], [-0.2, 4], [-0.2, 41], [20, 41]];
const FLAT_CC = FLAT_RAW.slice(0, 17).reverse() as [number, number][];

/** Flatiron Building, 175 Fifth Ave (D. H. Burnham & Co., 1902), after the Park Service's two photographs of 1979 (docs/research 851): nine wide bays on each long
 *  side; a banded limestone base of four storeys, wide triple windows in the second and third; twelve storeys of pairs in banded stone, three canted oriels over
 *  eight of them; the last with round heads; then a rich band, giant arches two storeys high between decorated piers, an attic, and a cornice 1.9 m deep with a
 *  balustrade. The shops keep their own narrower bays: interiors' rooms stand on them. */
const TC = 'terracotta_buff' as const, LS = 'limestone' as const;
HERO_BUILDINGS.flatiron = {
  id: 'flatiron', name: 'Flatiron Building', address: '175 Fifth Avenue', gameId: 436,
  tint: { limestone: [0.95, 0.96, 0.97], terracotta_buff: [0.99, 0.95, 0.86] }, // limestone on three floors, buff brick and terracotta above (district report)
  bbox: [-4.6, 25.5, -17.0, 46.3], use: 'office',
  floors: [
    { kind: 'shop', h: 5.2, courseAbove: 0.3, mat: LS },
    ...[0, 1].map((i) => ({ kind: 'triple' as const, h: 4.3, mat: LS, surround: false, w: 1.35, sill: 0.75, head: 3.5, trim: LS, courseAbove: i ? 0.4 : 0.22 })),
    { kind: 'paired', h: 3.9, mat: TC, surround: false, w: 1.65, sill: 0.75, head: 3.1, courseAbove: 0.5, trim: TC },
    ...Array.from({ length: 11 }, (_, i) => ({ kind: 'paired' as const, h: 3.72, mat: TC, surround: false, oriel: i > 1 && i < 10, w: 1.65, sill: 0.7, head: 3.0, courseAbove: i === 1 ? 0.34 : 0.12, trim: TC })),
    { kind: 'paired', arch: true, h: 3.9, mat: TC, surround: false, w: 1.55, sill: 0.6, head: 3.4, courseAbove: 0.3, trim: TC },
    { kind: 'paired', h: 3.6, mat: TC, surround: false, w: 1.5, sill: 0.65, head: 2.65, courseAbove: 0.5, trim: TC },
    { kind: 'arched', giant: true, h: 7.4, mat: TC, surround: false, w: 3.3, sill: 0.35, head: 6.85, courseAbove: 0.35, trim: TC },
    { kind: 'paired', h: 2.7, mat: TC, surround: false, w: 1.05, sill: 0.7, head: 2.0, trim: TC },
  ],
  cornice: { h: 4.0, proj: 1.9, frieze: TC, corbel: TC, cap: TC, deep: { pitch: 1.2, rail: 1.5, bay: 5.8 } },
  roofH: 80.2, reveal: 0.3, orielDepth: 0.75, orielCant: 1.05,
  roof: FLAT_TOWER,
  faces: facesFromRing(FLAT_TOWER, { minStreet: 3, bay: 5.9, shopBay: 3.6, margin: 0.6, oriels: (len) => (len > 30 ? [1, 4, 7] : []) }),
};
/** The 1905 penthouse (22nd storey), set back on the roof. */
HERO_BUILDINGS.flatiron_ph = {
  id: 'flatiron_ph', name: 'Flatiron penthouse', address: '175 Fifth Avenue (roof)', gameId: 436,
  bbox: [-4.6, 25.5, -17.0, 46.3], base: 80.2,
  floors: [{ kind: 'single', h: 3.5, mat: 'terracotta_buff', surround: false, w: 1.3, sill: 0.9, head: 2.8 }],
  cornice: { h: 0.45, proj: 0.15, frieze: 'terracotta_buff', corbel: 'terracotta_buff', cap: 'terracotta_buff' },
  roofH: 3.95, reveal: 0.18, roof: FLAT_PH, onRoof: (k, oy, lod, shadow) => flatironRoof(k, oy, 3.95, lod, shadow),
  faces: facesFromRing(FLAT_PH, { minStreet: 3, bay: 3.2, margin: 0.6 }),
};
/** Fifth Avenue Building (by 1974 the International Toy Center), 200 Fifth Ave, Maynicke & Franke, 1909. Only the
 *  23rd St and Fifth Ave fronts are hero geometry: the block is a U around a light court, and the shell keeps the roof
 *  and court walls. Facade grammar is PLAUSIBLE (marked in the plan): a three-storey rusticated limestone base, a smooth
 *  limestone shaft with surrounds, an arcaded top storey, attic and a deep cornice. Game id 4914 (LiDAR 61 m). */
HERO_BUILDINGS.f200 = {
  id: 'f200', name: 'Fifth Avenue Building (Toy Center)', address: '200 Fifth Avenue', gameId: 4914,
  bbox: [-105.2, -32.4, -87.4, -45.9], collapse: 'faces',
  // record 825 (confidence C): two storeys at the foot, smooth, with flat pilasters; nine of pairs; three on top with an arch over every bay, brackets, a balustrade
  tint: { limestone_smooth: [0.86, 0.85, 0.82], limestone: [0.86, 0.85, 0.82] }, lit: [0, 0.05, ...Array.from({ length: 12 }, (_, i) => (i % 4 === 1 ? 0.09 : 0.025))],
  // W 23rd St from the west: beauty parlor, loans, coffee, bodega, cleaners, bar, laundry, shoe repair, stationery, luncheonette; grounds one can tell apart
  makes: { 0: ['porcelain_blue', 'stainless', 'wood_ocher', 'porcelain_cream', 'wood_green', 'wood_red', 'porcelain_blue', 'wood_green', 'vitrolite_black', 'porcelain_cream'] },
  // a summer evening, a quarter to nine: a few firms still at it, the cleaners at work on the third floor of W 23rd; floors between them dark
  late: [
    { face: 0, floor: 3, cols: [14, 17], tubes: true, late: true }, { face: 0, floor: 2, cols: [19, 19], late: true }, { face: 0, floor: 5, cols: [19, 20] }, { face: 0, floor: 5, cols: [9, 9], late: true }, { face: 0, floor: 7, cols: [12, 12] }, { face: 0, floor: 3, cols: [5, 5] }, { face: 0, floor: 7, cols: [16, 17] }, { face: 0, floor: 9, cols: [6, 6], late: true },
    { face: 1, floor: 4, cols: [3, 3], late: true }, { face: 1, floor: 6, cols: [8, 10], tubes: true }, { face: 1, floor: 6, cols: [1, 1] }, { face: 1, floor: 9, cols: [5, 5], late: true }, { face: 1, floor: 2, cols: [11, 11] },
    { face: 2, floor: 5, cols: [2, 3] }, { face: 3, floor: 4, cols: [6, 8], tubes: true, late: true }, { face: 3, floor: 8, cols: [15, 15] }, { face: 3, floor: 6, cols: [20, 21], late: true },
  ],
  floors: [
    { kind: 'shop', h: 5.5, mat: 'limestone_smooth', trim: 'limestone_smooth', courseAbove: 0.24 },
    { kind: 'triple', h: 4.7, mat: 'limestone_smooth', trim: 'limestone_smooth', w: 1.5, sill: 0.55, head: 3.75, surround: false, courseAbove: 0.55 },
    ...Array.from({ length: 9 }, (_, i) => ({ kind: 'paired' as const, h: 3.86, mat: 'limestone_smooth' as const, trim: 'limestone_smooth' as const, w: 1.3, sill: 0.8, head: 3.1, ...(i === 0 || i === 8 ? { courseAbove: 0.4 } : {}) })),
    ...[0, 1].map((i) => ({ kind: 'triple' as const, h: 3.75, mat: 'limestone_smooth' as const, trim: 'limestone_smooth' as const, w: 1.3, sill: i ? 0.7 : 0.8, head: 3.2, surround: false })),
    { kind: 'arched', h: 4.25, mat: 'limestone_smooth', w: 4.1, sill: 0.35, head: 3.75, frame: { mat: 'limestone_smooth', band: 0.3, bars: 2 } },
  ],
  cornice: { h: 3.1, proj: 1.35, cap: 'limestone_smooth', deep: { pitch: 1.1, rail: 1.25, bay: 6.4 } },
  onRoof: (k, oy, lod, shadow) => { k.f = frame(-32.44, oy, -46.01, -0.0036, -1, 1, -0.0036); forwardBays(k, [11.7, 18.88, 22.47, 29.65], 10.2, 'limestone_smooth', lod); roofLife(k, oy + 61, [['h', -80, -56, 14, 7, 4.4], ['t', -63, -55.5, 2.6], ['t', -56.8, -55.5, 2.6], ['c', -97, -61.5, 1.6, 0, 9], ['h', -93, -53, 5, 4.5, 2.9], ['h', -70, -97.5, 16, 7.5, 4.6], ['t', -53, -98, 2.7], ['h', -100, -98, 6, 5, 3], ['c', -115, -90, 1.8, 0, 10], ['d', -86, -101, 9, 1.1, 1], ['v', -72, -49.5], ['v', -88, -60], ['v', -49, -101], ['v', -92, -93], ['v', -110, -100], ['p', -70, -61, 6, 3], ['p', -101, -57, 4, 6], ['p', -60, -103, 9, 2.4], ['p', -106, -95, 3, 5]], lod, shadow); roofLife(k, oy + 62, [['h', -40.5, -73, 5, 7, 3], ['v', -36, -66], ['p', -36.5, -80, 2.6, 5]], lod, shadow); },
  roofH: 61.79, reveal: 0.28,
  piers: [{ fromFloor: 1, toFloor: 1, mat: 'limestone_smooth', w: 1.1, proj: 0.26, order: true }, { fromFloor: 11, toFloor: 12, mat: 'limestone_smooth', w: 0.95, proj: 0.22, order: true }],
  faces: [
    // 23rd St (south) from the west end to the Fifth Ave corner; Fifth Ave (east) from the corner north
    { a: [-105.13, -45.96], b: [-32.44, -46.01], kind: 'street', bay: 6.4, shopBay: 3.7, margin: 0.9, hipB: true },
    { a: [-32.44, -46.01], b: [-32.59, -87.35], kind: 'street', bay: 5.65, quiet: [11, 30.4], shopBay: 3.7, margin: 0.9, hipA: true },
    // the Broadway front (the block's NE diagonal) and the 24th St front: in the canonical wedge view's framing
    { a: [-32.59, -87.35], b: [-39.92, -106.68], kind: 'street', bay: 6.4, shopBay: 3.6, margin: 0.8, minLod: 1 },
    { a: [-39.92, -106.68], b: [-121.0, -106.04], kind: 'street', bay: 6.4, shopBay: 3.7, margin: 0.9, minLod: 1 },
  ],
};

/** 1107 Broadway (Toy Center North; the block between 24th and 25th west of Broadway), game ids 4354 and 4355. After the city's photograph of about 1985
 *  (docs/research 826): a light, nearly white block of 16 storeys, 66.4 m, regular windows in flat walls, a plain flat top without a cornice, wide show
 *  windows between broad piers on the second and third storeys. The eight storeys over it are of 2012 to 2015. */
HERO_BUILDINGS.b1107 = {
  id: 'b1107', name: '1107 Broadway', address: '1107 Broadway', gameId: 4354,
  bbox: [-106.4, -51, -169.3, -126.5], collapse: 'faces', minLod: 1,
  tint: { limestone: [1.42, 1.44, 1.44], limestone_smooth: [1.42, 1.44, 1.44] },
  floors: [
    { kind: 'shop', h: 5.0, mat: 'limestone_smooth', courseAbove: 0.3, trim: 'limestone_smooth' },
    { kind: 'triple', h: 4.3, mat: 'limestone_smooth', trim: 'limestone_smooth', surround: false, w: 0.9, sill: 0.6, head: 3.7 },
    { kind: 'triple', h: 4.3, mat: 'limestone_smooth', trim: 'limestone_smooth', surround: false, w: 0.9, sill: 0.6, head: 3.6, courseAbove: 0.3 },
    ...Array.from({ length: 13 }, () => ({ kind: 'paired' as const, h: 4.0, mat: 'limestone_smooth' as const, trim: 'limestone_smooth' as const, surround: false, w: 1.15, sill: 0.95, head: 3.2 })),
  ],
  cornice: { h: 0.8, proj: 0.1, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' },
  onRoof: (k, oy, lod, shadow) => roofLife(k, oy + 66.4, [['h', -75, -143.5, 16, 8, 5], ['t', -72, -158, 2.7], ['t', -65.8, -158, 2.7], ['h', -88, -162, 7, 5, 3.2], ['c', -97.5, -157.5, 1.8, 0, 9], ['t', -92, -130.2, 2.4], ['h', -62, -131, 5, 4, 2.8], ['d', -76, -130, 10, 1.2, 1], ['v', -80, -165], ['v', -100, -131], ['v', -60, -145], ['v', -86, -150], ['p', -78, -167, 8, 2], ['p', -101, -138, 5, 4], ['p', -60, -150, 3, 6]], lod, shadow),
  roofH: 66.4, reveal: 0.24,
  faces: [
    { a: [-106.32, -126.49], b: [-54.16, -126.52], kind: 'street', bay: 3.7, margin: 0.9 },
    { a: [-54.16, -126.52], b: [-51.0, -131.47], kind: 'street', bay: 2.8, margin: 0.4 },
    { a: [-51.0, -131.47], b: [-67.06, -169.3], kind: 'street', bay: 3.6, margin: 0.8 },
    { a: [-67.06, -169.3], b: [-99.66, -169.28], kind: 'street', bay: 3.7, margin: 0.9 },
  ],
};
HERO_BUILDINGS.bridge24 = FOOTBRIDGE;

/** The five-storey walk-up west of the Western Union on 23rd St (game id 669; 1859 by PLUTO, 21 m LiDAR), in frame on the
 *  slice's key views (oversight 17 Dec: the generic shell beside the heroes broke the bar). No period photo of this lot is
 *  in references/: grammar PLAUSIBLE for an 1850s Italianate brownstone front turned commercial by 1974 (weathered,
 *  spalled brownstone, stone lintels and sills, a bracketed cornice, a cast-iron shopfront, a fire escape). Street front
 *  only ('faces' collapse): its party walls to the Western Union (31 m) and No. 1197 (22 m) stay the shell's. */
HERO_BUILDINGS.w23_669 = { // 12 West 23rd (iron front of 1875; docs/research 824): dark iron (gray-brown: the green of the 1980s tape is its own) with light columns, three bays, the second floor behind a plain panel, a bracketed cornice
  id: 'w23_669', name: '12 West 23rd Street', address: '12 WEST 23 STREET', gameId: 669,
  bbox: [-73.61, -63.2, -16.29, 8.61], collapse: 'faces', tint: { paint: [0.092, 0.086, 0.08], limestone_smooth: [0.92, 0.89, 0.8] }, crown: 'bracket', lit: [0, 0, 0.05, 0, 0.05],
  floors: [
    { kind: 'shop', h: 4.6, courseAbove: 0.25, trim: 'paint' },
    { kind: 'single', h: 3.7, mat: 'paint', trim: 'paint', w: 2.4, sill: 0.9, head: 2.9, surround: false, courseAbove: 0.3 },
    ...[3.95, 3.8, 3.55].map((h) => ({ kind: 'single' as const, h, mat: 'paint' as const, trim: 'paint' as const, w: 1.95, sill: 0.55, head: h - 0.6, surround: false, courseAbove: 0.24, frame: { mat: 'paint' as const, band: 0.12, proj: 0.05, seg: 0.3, bars: 1 } })),
  ],
  cornice: { h: 1.4, proj: 0.75 }, roofH: 21.0, reveal: 0.3,
  piers: { fromFloor: 2, toFloor: 4, mat: 'limestone_smooth', w: 0.42, proj: 0.2, order: true },
  faces: [{ a: [-63.29, -16.29], b: [-73.61, -16.29], kind: 'street', bay: 3.2, shopBay: 2.5, margin: 0.45 }],
};

/** Ordinary fronts from the row kit, each row one hero group (houses in street order: neighbours differ). Not in: 2814 and 2815, the
 *  1966 fire site, an empty lot in 1974 (docs/plans/exteriors_slice.md) */
export const ROWS: Record<string, number[]> = {
  w23s: [1197, 2442, 3587, 1923, 3409], // W 23rd St south side, west from No. 14
  w23s2: [3651, 3242, 1462],
  w23n: [3715, 3272, 3782], // north side, west of 200 Fifth
  fifth: [3665, 3367, 3554, 1395, 1172, 3751, 490], // Fifth Ave south of 186, and W 22nd round the corner
  e23: [2105, 1830, 2790, 1350, 357], // E 23rd St south side, east of the fire site
  e22: [2833, 1865],
  bway: [2560, 4000, 3001, 3714], // Broadway and W 24th
  // the streets behind, seen past the block's own corners (tools/exteriors/rowrank.ts)
  fifthw: [3983, 3109, 744, 793, 3458, 2450], // Fifth Ave west side, W 22nd down to W 20th
  fifthe: [3549, 3245, 1776, 1736], // Fifth Ave east side, E 22nd down to E 20th
  bways: [1359, 2356], // Broadway below 22nd
  w23w: [2395, 3905], w23nw: [3675, 1408, 2951, 1287, 987, 3330, 1722], w23sw: [263], // W 23rd toward Sixth
  fifthn: [2034, 1659, 3468, 3304, 1260], // Fifth Ave and Broadway above 25th
  e26: [3990, 2789, 3410, 245, 36], // the north side of the square
  mad: [3687, 2870], // Madison Ave
  // the player's first walk
  bwaywalk: [2049, 3601, 3760, 2240], // Broadway west side, W 26th to W 27th
  walk26: [3307, 1577], walk26s: [1458], fifth224: [3708, 617, 3657], fifth206: [354, 693, 3427],
  bway26: [1109, 926, 2852], bway1140: [3603], bway21e: [3217, 1959, 3299],
  bway21: [1346, 901, 2993, 1494], // Broadway west side below 22nd
};
for (const ids of Object.values(ROWS)) {
  let prev: RowPrev | undefined;
  for (const id of ids) { const f = ROW_FRONTS.find((q) => q.id === id); if (!f) continue; /* (a house the map no longer has) */ const r = rowSpec(f, prev); prev = r; HERO_BUILDINGS[r.spec.id] = RECORDED[id]?.(r.spec) ?? r.spec; if (NEXT_DOOR[id]) HERO_BUILDINGS[`row${id}b`] = NEXT_DOOR[id](r.spec); }
}

// every shop of the big corner buildings paints its own front (they all shared one dark green, with the same chips)
for (const [id, order] of [['wu186', [0, 5, 2, 4]], ['flatiron', [3, 4, 5, 0, 2]], ['f200', [0, 2, 3, 5, 4, 1]], ['b1107', [4, 0, 5, 3]]] as [string, number[]][]) HERO_BUILDINGS[id].enamels = order.map((i) => ENAMEL[i]);

/** The 1966 fire site: an empty lot in 1974 (lot.ts). The stand-in building's drawn shell is cut by its footprint box */
HERO_BUILDINGS.lot2814 = { id: 'lot2814', name: 'E 23rd St fire site', address: '', gameId: 2814, bbox: [47.1, 95.2, -15.1, 15.36], floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 0.1, reveal: 0, faces: [], roof: LOT_RING.slice(0, -1), lot: 'firesite' };

/** Met Life on the square's east side: the north building; the south block (rebuilt plain in the 1950s) with the 1909 tower; and 41 Madison,
 *  bronze glass, brand new in 1974 (mass.ts). `roof` is the outline the shell cut and the base height go by. */
const rect = (x0: number, x1: number, z0: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const landmark = (id: string, name: string, address: string, gameId: number, b: [number, number, number, number], mass: BuildingSpec['mass']) => {
  HERO_BUILDINGS[id] = { id, name, address, gameId, bbox: b, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: Math.max(...mass!.masses.map((m) => m.h)), reveal: 0, faces: [], roof: rect(...b), mass };
};
landmark('metnorth', 'Megapolitan Life, north building', '11 Madison Avenue', 4693, [148.5, 277, -184.6, -125.2], { storey: 3.9, bay: 3.3, seed: 11, crest: true, masses: MET_NORTH.map(([h, ring]) => ({ h, ring, kind: 'deco' })) });
landmark('metsouth', 'Megapolitan Life Tower and south building', '1 Madison Avenue', 4211, [148.7, 278.3, -106.8, -46.4], { storey: 3.26, bay: 3.5, seed: 5, masses: [
  // the south block of the 1950s: 14 storeys, 45.7 m, plain steps over the 10th, 11th and 13th (research 853 and the photographs of 1976). How far the steps stand
  // back from Madison Avenue and 23rd Street is read off the photograph, the top one's outline is the map's
  { h: 33.2, kind: 'strips', ring: [[149, -83.9], [174.7, -84.1], [174.5, -106.6], [277.9, -106.6], [278.1, -46.7], [149.2, -46.5]] },
  { h: 36.4, kind: 'steps', ring: [[152.2, -83.9], [174.7, -84.1], [174.5, -103.4], [274.7, -103.4], [274.9, -49.9], [152.4, -49.7]] },
  { h: 42.6, kind: 'steps', ring: [[157, -83.9], [174.7, -84.1], [174.6, -100.2], [271.5, -100.2], [271.7, -53.1], [157.2, -52.9]] },
  { h: 45.7, kind: 'steps', ring: [[162, -57], [270, -57], [270, -98], [176.4, -98], [176.4, -83], [162, -83]] },
  { h: 51.2, kind: 'box', ring: [[166, -60.5], [258, -60.5], [258, -80], [166, -80]] },
  { h: 142, kind: 'campanile', storey: 3.75, bay: 2.65, ring: [[174.5, -106.6], [174.7, -84.1], [149, -83.9], [148.8, -106.4]] },
] });
landmark('nylife', 'New York Life Building', '51 Madison Avenue', 4143, [149.5, 275.7, -342, -282.2], { storey: 3.72, bay: 2.68, seed: 51, masses: NYL_MASSES });
landmark('mad41', '41 Madison Avenue', '41 Madison Avenue', 4223, [154.3, 211.1, -252.7, -233.5], { storey: 4.1, bay: 1.55, seed: 41, masses: [{ h: 170, kind: 'curtain', ring: [[154.6, -252.4], [210.8, -252.5], [210.9, -233.7], [154.6, -233.6]] }, { h: 176, kind: 'curtain', ring: [[166, -249.5], [198, -249.5], [198, -236.5], [166, -236.5]] }] });

/** the other areas' fronts (areas.ts): their own data files, in the same lists */
Object.assign(HERO_BUILDINGS, AREA_BUILDINGS);

/** Buildings installed together (one shell collapse, one base height). The prow shop (FLAT_CC) waits for its own
 *  footprint pass: with the nose override the tower now covers the lot's tip. */
export const HERO_GROUPS: Record<string, string[]> = { wu186: ['wu186'], flatiron: ['flatiron', 'flatiron_ph'], f200: ['f200'], b1107: ['b1107', 'bridge24'], w23_669: ['w23_669'], lot2814: ['lot2814'], metnorth: ['metnorth'], metsouth: ['metsouth'], mad41: ['mad41'], nylife: ['nylife'], ...Object.fromEntries(Object.entries(ROWS).map(([k, ids]) => [k, ids.filter((id) => HERO_BUILDINGS[`row${id}`]).flatMap((id) => (NEXT_DOOR[id] ? [`row${id}`, `row${id}b`] : [`row${id}`]))])), ...AREA_GROUPS };
dropGoneFronts(HERO_BUILDINGS, HERO_GROUPS); // a front whose house has left the city data stays out (engine)
void FLAT_CC;

/** LiDAR shell height (m above the road) of each replaced building, to find its base from the streamed shell. */
export const SHELL_HEIGHT: Record<string, number> = { wu186: 31.1, flatiron: 91.5, f200: 62, b1107: 68, w23_669: 21, lot2814: 15.2, metnorth: 60, metsouth: 150, mad41: 176, nylife: 188, ...Object.fromEntries(ROW_FRONTS.map((f) => [`row${f.id}`, f.h])) }; // f200: the 4916 rooftop part (61–62 m) shares the Fifth Ave wall plane
