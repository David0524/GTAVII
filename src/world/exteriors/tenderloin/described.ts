/** What stands there by the 1980s city tax photographs, front by front (claude/building-research-74, docs/research/buildings/830 to 834, and 779 to 829 on its west branch; looked at, never copied): storeys, bays, window
 *  form, wall and crown in place of the row kit's guess. All of it is confidence C: one photograph, some ten years after 1974, its color worn. Ground floors are not
 *  taken over (shops changed most, and interiors' rooms hang on their bays). Fronts whose outline or height is wrong wait for the map: see TENDERLOIN_PROGRESS.md. */
import type { BuildingSpec, FloorKind, FloorSpec, HeadStyle } from '../facade';
import type { MatKey } from '../kit';

type V3 = [number, number, number];
const over = (b: V3) => (c: V3): V3 => [c[0] / b[0], c[1] / b[1], c[2] / b[2]], paint = over([0.095, 0.105, 0.08]);
/** wall: the set and its multiplier; painted brick and metal by drawn reflectance, a coat ten years old */
const WALLS = {
  cream: ['brick_paint', paint([0.42, 0.385, 0.31])], white: ['brick_paint', paint([0.48, 0.465, 0.42])], graypaint: ['brick_paint', paint([0.33, 0.33, 0.315])], graygreen: ['brick_paint', paint([0.17, 0.195, 0.165])],
  darkgreen: ['brick_paint', paint([0.12, 0.14, 0.12])], darkpaint: ['brick_paint', paint([0.125, 0.105, 0.09])],
  tan: ['terracotta_buff', [0.86, 0.75, 0.64]], yellow: ['terracotta_buff', [0.95, 0.83, 0.6]], buffgray: ['terracotta_buff', [0.76, 0.72, 0.68]],
  orange: ['brick', [1.04, 1.16, 1.0]], grayblue: ['brick_paint', paint([0.24, 0.275, 0.3])],
  red: ['brick', [0.9, 0.84, 0.82]], redbrown: ['brick', [0.72, 0.72, 0.72]], brown: ['brick', [0.62, 0.7, 0.72]], dark: ['brick_soot', [0.72, 0.72, 0.74]], oxblood: ['brick', [0.66, 0.58, 0.56]],
  stone: ['limestone_smooth', [0.9, 0.9, 0.9]], graystone: ['limestone_smooth', [0.74, 0.75, 0.77]], creamstone: ['limestone_smooth', [0.94, 0.89, 0.79]], marble: ['limestone_smooth', [1.02, 1.02, 1.02]],
  granite: ['limestone_smooth', [0.55, 0.56, 0.58]], iron: ['paint', [0.4, 0.37, 0.3]], darkiron: ['paint', [0.095, 0.095, 0.095]], metal: ['paint', [0.33, 0.315, 0.29]], half: ['paint', [0.36, 0.3, 0.2]], brownstone: ['brownstone', [0.95, 0.92, 0.9]],
} satisfies Record<string, [MatKey, V3]>;
type Wall = keyof typeof WALLS;
const TRIM: Record<string, V3> = { dark: [0.085, 0.08, 0.075], redbrown: [0.17, 0.07, 0.05], red: [0.24, 0.05, 0.035], green: [0.08, 0.16, 0.1], light: [0.42, 0.4, 0.35], teal: [0.08, 0.19, 0.19], gray: [0.22, 0.22, 0.22] };
interface Storeys { k?: FloorKind; /** wall left between two openings (m) */ p?: number; wall?: Wall; sill?: number; head?: number; belt?: number }
export interface Described extends Storeys {
  /** only on the building of this height: the lot is wrong on the map until engine has it */ h?: number;
  /** storeys over the shops, bays on the widest front */ up: number; n?: number; wall: Wall;
  crown?: 'corbel' | 'bracket' | 'parapet'; trim?: keyof typeof TRIM; heads?: HeadStyle; /** stone of heads and sills over the kit's 22% */ stone?: number;
  /** bays with a fire escape on the first front; absent: none seen */ fe?: number[];
  /** storeys that differ, counted from the shops up (1 …) or from the top down (-1 …) */ at?: Record<number, Storeys>;
  /** unbroken piers between the bays */ piers?: Wall | true;
}
const LOFT = (n: number, up: number, wall: Wall, more: Partial<Described> = {}): Described => ({ up, n, wall, k: 'paired', p: 0.75, crown: 'corbel', heads: 'lintel', piers: true, ...more });
const BASE = (wall: Wall, from = 1, to = 2): Record<number, Storeys> => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, { wall, ...(i === to - from ? { belt: 0.42 } : {}) }]));
export const DESCRIBED: Record<number, Described> = {
  // engine's map 865a493bd (map951.ts; building research 2, all C)
  920023: { up: 3, n: 3, wall: 'granite', p: 1.0, crown: 'parapet', heads: 'lintel', at: { 1: { k: 'triple', p: 0.35, sill: 0.5 } } }, 920231: { up: 2, n: 5, wall: 'brown', k: 'triple', p: 0.9, crown: 'parapet', piers: true }, 920232: { up: 4, n: 7, wall: 'white', p: 0.95, crown: 'parapet', belt: 0.24, heads: 'lintel' },
  920042: { up: 3, n: 3, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] }, 920043: { up: 4, n: 3, wall: 'graypaint', crown: 'bracket', trim: 'dark', heads: 'hood', stone: 1.5, fe: [1], at: { 1: { belt: 0.3 } } }, 920234: { up: 6, n: 5, wall: 'oxblood', k: 'paired', p: 1.1, crown: 'corbel', heads: 'brick', fe: [2] }, 920235: { up: 1, n: 2, wall: 'brown', crown: 'parapet', heads: 'brick' },
  // W 28th to W 30th, Seventh to Eighth (778, 779; block778.ts has the tall lofts)
  2308: { up: 3, n: 3, wall: 'red', crown: 'parapet', heads: 'lintel' }, 377: { up: 3, n: 3, wall: 'red', crown: 'bracket', trim: 'dark', heads: 'hood', stone: 1.4, fe: [1] },
  1565: { up: 2, n: 1, wall: 'cream', k: 'triple', p: 2.2, crown: 'parapet', at: { [-1]: { k: 'triple', p: 1.2 } } }, 2972: { up: 1, n: 1, wall: 'tan', k: 'triple', p: 1.6, crown: 'parapet' },
  2545: { up: 2, n: 2, wall: 'metal', k: 'triple', p: 0.3, sill: 0.8, head: 0.4, crown: 'parapet', trim: 'dark' }, 391: { up: 0, wall: 'darkpaint', crown: 'parapet' },
  1823: { up: 5, n: 3, wall: 'brown', crown: 'corbel', heads: 'lintel' }, 3948: LOFT(4, 8, 'dark', { crown: 'parapet' }),
  1867: LOFT(2, 8, 'buffgray', { k: 'triple', p: 0.7, crown: 'parapet', at: { 1: { k: 'triple', p: 0.7, wall: 'graystone', belt: 0.4 } } }), 2343: { up: 3, n: 1, wall: 'tan', k: 'triple', p: 1.0, sill: 0.6, crown: 'parapet', belt: 0.22 },
  162: { up: 0, wall: 'stone', crown: 'parapet' }, 1340: { up: 6, n: 9, wall: 'creamstone', p: 1.7, crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { k: 'triple', p: 0.7, belt: 0.45 } } },
  4062: { up: 5, n: 15, wall: 'dark', p: 1.8, crown: 'corbel', heads: 'brick', fe: [2, 11] },
  2348: LOFT(4, 11, 'brown', { k: 'triple', p: 0.9, crown: 'parapet', at: BASE('graystone') }), 2190: LOFT(2, 12, 'buffgray', { k: 'paired', p: 1.0, crown: 'parapet' }),
  1464: { up: 1, n: 4, wall: 'tan', k: 'paired', p: 1.2, crown: 'bracket', trim: 'green' }, 2910: { up: 1, n: 2, wall: 'graypaint', k: 'triple', p: 0.3, sill: 0.9, crown: 'parapet', trim: 'dark' }, 2169: { up: 1, n: 2, wall: 'creamstone', k: 'triple', p: 0.3, sill: 0.9, crown: 'parapet', trim: 'dark' },
  2841: { up: 1, n: 2, wall: 'darkpaint', k: 'triple', p: 0.35, sill: 0.6, crown: 'parapet' }, 1013: { up: 3, n: 2, wall: 'red', k: 'single', p: 2.1, crown: 'parapet', heads: 'frame', stone: 1.8, belt: 0.3, at: { [-1]: { k: 'arched', p: 2.0 } } },
  2508: { up: 1, n: 4, wall: 'buffgray', k: 'triple', p: 1.1, crown: 'parapet' }, 1064: LOFT(4, 13, 'brown', { crown: 'parapet', at: BASE('graystone') }),
  2663: { up: 4, n: 6, wall: 'tan', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { belt: 0.4 } } }, 647: LOFT(11, 12, 'tan', { p: 0.7, crown: 'parapet', at: BASE('stone', 1, 1) }),
  920039: { up: 1, n: 4, wall: 'yellow', k: 'triple', p: 1.0, crown: 'parapet', heads: 'brick' }, 920040: { up: 1, n: 3, wall: 'white', p: 1.6, crown: 'parapet' }, 920041: { up: 5, n: 4, wall: 'white', p: 0.7, crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 2: { k: 'arched', p: 0.7 } } },
  4060: LOFT(6, 7, 'graypaint', { crown: 'parapet' }), 2662: { up: 5, n: 3, wall: 'tan', crown: 'corbel', heads: 'brick' },
  // W 28th to W 29th, Sixth to Fifth (block 830)
  // W 27th and W 28th between Broadway and Fifth (829-east)
  3293: LOFT(4, 10, 'buffgray', { k: 'single', p: 1.1, at: BASE('granite', 1, 1) }),
  56: { up: 4, n: 3, wall: 'graypaint', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 1: { k: 'triple', p: 0.4 } } },
  3514: { up: 3, n: 2, wall: 'yellow', p: 2.0, crown: 'corbel', trim: 'dark', piers: true, at: { 1: { k: 'triple', p: 0.35, belt: 0.3 } } },
  2911: { up: 3, n: 2, wall: 'cream', p: 1.7, crown: 'corbel', trim: 'dark', heads: 'hood', at: { 1: { k: 'triple', p: 0.4, belt: 0.3 }, [-1]: { k: 'arched', p: 1.7 } } },
  3552: { up: 4, n: 3, wall: 'tan', p: 1.5, crown: 'corbel', trim: 'dark', heads: 'lintel', at: { 1: { k: 'triple', p: 0.4 } } },
  // building research 1's list of walls (81dbb16ce): 12 W 28th in pale limestone with flat pilasters; 288 white
  831: { up: 4, n: 3, wall: 'creamstone', k: 'single', crown: 'bracket', trim: 'dark', piers: true }, 288: { up: 1, wall: 'white', crown: 'corbel', trim: 'dark' },
  835: { up: 4, n: 3, wall: 'tan', crown: 'parapet', heads: 'lintel', fe: [1] },
  563: { up: 4, n: 4, wall: 'metal', k: 'triple', p: 0.25, sill: 1.1, head: 0.45, crown: 'parapet', trim: 'dark', belt: 0.28 },
  598: { up: 3, n: 1, wall: 'brown', k: 'triple', p: 1.7, crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 2: { k: 'arched', p: 3.1 }, 1: { wall: 'darkpaint', p: 1.0 } } },
  968: { up: 2, n: 2, wall: 'creamstone', k: 'triple', p: 1.3, crown: 'parapet', heads: 'frame', belt: 0.3, at: { [-1]: { k: 'paired', p: 2.2 } } },
  2713: { up: 4, n: 1, wall: 'darkpaint', k: 'triple', p: 1.2, crown: 'bracket', trim: 'dark', belt: 0.3 },
  1053: { up: 4, n: 3, wall: 'darkpaint', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 1: { p: 0.45 } } },
  505: { up: 4, n: 3, wall: 'darkgreen', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 1: { p: 0.45 } } },
  1411: { up: 4, n: 3, wall: 'darkpaint', crown: 'corbel', heads: 'brick', fe: [0], at: { 1: { p: 0.5 } } },
  1402: { up: 4, n: 4, wall: 'graygreen', k: 'arched', p: 0.72, crown: 'parapet', heads: 'brick', fe: [2], at: { 1: { k: 'single' } } },
  /* its middle: bays28.ts */ 2501: { up: 4, n: 3, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'hood', at: { 1: { wall: 'graypaint', k: 'single', p: 1.3, sill: 1.3, head: 1.1 } } },
  2213: { up: 4, n: 1, wall: 'cream', k: 'triple', p: 1.5, crown: 'parapet', belt: 0.26, trim: 'dark', at: { 1: { wall: 'white', p: 1.1 } } },
  169: { up: 4, n: 3, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'hood', stone: 0.5, at: { 1: { k: 'single', p: 0.4, wall: 'darkpaint' } } },
  3198: { up: 4, n: 3, wall: 'white', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { p: 0.4, sill: 0.95 }, 2: { p: 0.4, sill: 0.95, belt: 0.26 } } },
  2743: LOFT(3, 11, 'redbrown', { crown: 'parapet', at: { 1: { wall: 'stone', belt: 0.42 }, 5: { belt: 0.36 }, 9: { belt: 0.36 } } }),
  3512: { up: 4, n: 4, wall: 'iron', p: 0.42, sill: 0.5, head: 0.5, crown: 'bracket', trim: 'light', belt: 0.28, piers: true },
  1505: { up: 4, n: 7, wall: 'creamstone', crown: 'corbel', heads: 'frame', at: { [-2]: { belt: 0.36 } } }, 3899: { up: 4, n: 8, wall: 'creamstone', crown: 'corbel', heads: 'frame', at: { [-2]: { belt: 0.36 } } },
  3569: LOFT(6, 11, 'granite', { at: { 2: { belt: 0.42 }, 8: { belt: 0.36 } } }),
  1393: { up: 4, n: 7, wall: 'dark', k: 'triple', p: 0.8, crown: 'parapet', heads: 'brick' },
  2664: { up: 4, n: 2, wall: 'white', p: 2.0, crown: 'bracket', trim: 'dark', heads: 'hood', stone: 0.45, at: { [-1]: { k: 'arched', p: 2.0 }, 1: { wall: 'darkpaint', k: 'triple', p: 0.9 } } },
  3082: LOFT(8, 9, 'graystone', { p: 0.6, crown: 'parapet', at: { 1: { k: 'triple', p: 0.6, belt: 0.42 } } }),
  1183: LOFT(4, 13, 'dark', { crown: 'parapet', at: BASE('dark', 1, 2) }),
  3883: { up: 2, n: 1, wall: 'graypaint', k: 'triple', p: 0.9, crown: 'parapet', at: { 1: { wall: 'darkpaint' } } },
  1056: { up: 2, n: 8, wall: 'white', crown: 'parapet', heads: 'lintel', trim: 'dark' },
  1277: { up: 3, n: 1, wall: 'metal', k: 'triple', p: 0.7, sill: 0.4, head: 0.35, crown: 'parapet', trim: 'dark' },
  1921: { up: 3, n: 3, wall: 'cream', crown: 'bracket', trim: 'redbrown', heads: 'lintel', at: { 1: { p: 0.4, wall: 'darkpaint' } } },
  // W 29th to W 30th (block 831)
  2939: { up: 5, n: 4, wall: 'stone', k: 'triple', p: 0.62, crown: 'bracket', trim: 'green', piers: true },
  1680: { up: 2, n: 2, wall: 'white', p: 1.9, crown: 'bracket', trim: 'red', heads: 'lintel', stone: 0.7, fe: [1] },
  4006: { up: 0, wall: 'darkpaint' },
  44: { up: 5, n: 3, wall: 'tan', k: 'paired', p: 1.9, crown: 'parapet', heads: 'lintel', fe: [0] },
  1756: { up: 3, n: 1, wall: 'dark', k: 'triple', p: 1.5, crown: 'corbel', trim: 'dark', belt: 0.3 },
  2299: LOFT(5, 11, 'dark', { k: 'single', p: 1.5, crown: 'parapet', piers: undefined, at: BASE('stone') }),
  2296: { up: 3, n: 8, wall: 'yellow', p: 1.45, crown: 'parapet', heads: 'brick', stone: 1.7, fe: [3], at: { 1: { belt: 0.3 } } },
  1278: { up: 4, n: 3, wall: 'cream', crown: 'bracket', trim: 'light', heads: 'lintel', at: { 1: { wall: 'iron', k: 'triple', p: 0.45 }, 2: { wall: 'iron', k: 'triple', p: 0.45, belt: 0.34 } } },
  1052: { up: 4, n: 3, wall: 'cream', crown: 'bracket', trim: 'light', heads: 'lintel', at: { 1: { wall: 'iron', k: 'triple', p: 0.45 }, 2: { wall: 'iron', k: 'triple', p: 0.45, belt: 0.34 } } },
  872: { up: 4, n: 3, wall: 'white', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { wall: 'darkiron', p: 0.3, sill: 1.0 }, 2: { wall: 'darkiron', p: 0.3, sill: 1.0, belt: 0.3 } } },
  1394: { up: 4, n: 2, wall: 'graystone', k: 'triple', p: 0.45, crown: 'corbel', belt: 0.34, sill: 0.6 },
  2964: { up: 4, n: 2, wall: 'brown', p: 1.9, crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { wall: 'darkpaint' } } },
  508: { up: 4, n: 2, wall: 'stone', k: 'triple', p: 0.55, crown: 'parapet', heads: 'lintel', at: { 1: { sill: 0.45, head: 0.4 } } }, 1774: { up: 4, n: 2, wall: 'stone', k: 'triple', p: 0.55, crown: 'parapet', heads: 'lintel' },
  1600: { up: 3, n: 1, wall: 'tan', k: 'triple', p: 2.6, crown: 'parapet', heads: 'brick' },
  4356: { up: 3, n: 10, wall: 'tan', k: 'triple', p: 0.75, crown: 'parapet', trim: 'dark', piers: true },
  // W 30th to W 31st (block 832)
  3975: LOFT(4, 16, 'buffgray', { k: 'single', p: 1.5, piers: undefined, crown: 'parapet' }),
  1227: { up: 4, n: 14, wall: 'dark', p: 1.9, crown: 'parapet', heads: 'brick' },
  2183: { up: 2, n: 2, wall: 'stone', k: 'triple', p: 0.8, crown: 'parapet', heads: 'lintel' },
  209: { up: 2, n: 3, wall: 'white', crown: 'parapet', heads: 'brick' },
  2336: { up: 11, n: 3, wall: 'darkiron', k: 'triple', p: 0.45, crown: 'corbel', trim: 'dark', piers: true, at: { 1: { belt: 0.42 }, [-3]: { belt: 0.4 } } },
  2140: LOFT(7, 7, 'graystone', { crown: 'parapet', at: { 1: { k: 'triple', p: 0.7, belt: 0.42 } } }),
  1297: LOFT(6, 11, 'stone', { k: 'single', p: 1.9, piers: undefined, at: { 2: { belt: 0.5 }, [-1]: { belt: 0.3 } } }),
  672: LOFT(5, 14, 'dark', { k: 'single', p: 1.5, piers: undefined, crown: 'parapet' }),
  1878: { up: 11, n: 3, wall: 'dark', k: 'triple', p: 0.9, crown: 'parapet', heads: 'brick', at: { 1: { k: 'arched', p: 2.4, belt: 0.42 } } },
  986: { up: 4, n: 1, wall: 'tan', k: 'triple', p: 2.0, crown: 'parapet', heads: 'brick', at: { 1: { wall: 'metal', p: 0.8, sill: 0.35, belt: 0.3 } } },
  58: { up: 4, n: 2, wall: 'tan', k: 'triple', p: 0.35, crown: 'parapet', heads: 'brick' },
  1508: { up: 6, n: 7, wall: 'brown', k: 'triple', p: 0.8, crown: 'parapet', piers: true },
  435: LOFT(7, 11, 'red', { heads: 'frame', stone: 1.8, piers: undefined, at: BASE('stone', 1, 3) }),
  2407: { up: 11, n: 2, wall: 'buffgray' /* light tan-gray brick, likely */, k: 'triple', p: 0.7, crown: 'corbel', heads: 'lintel' },
  2989: { up: 1, n: 3, wall: 'half', crown: 'parapet', trim: 'dark' }, 499: { up: 2, n: 1, wall: 'half', k: 'triple', p: 2.0, crown: 'parapet', trim: 'dark' },
  2449: { up: 3, n: 5, wall: 'tan', crown: 'parapet', heads: 'brick', at: { 1: { k: 'arched' } } },
  3127: { up: 3, n: 3, wall: 'redbrown', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  553: { up: 3, n: 1, wall: 'dark', k: 'triple', p: 1.1, sill: 0.55, crown: 'bracket', trim: 'dark' },
  // W 31st to W 32nd (block 833)
  2295: { up: 3, n: 7, wall: 'cream', p: 1.7, crown: 'corbel', heads: 'lintel', at: { 1: { k: 'triple', p: 0.5 } } },
  954: { up: 3, n: 1, wall: 'graystone', k: 'triple', p: 1.1, sill: 0.55, head: 0.75, crown: 'parapet', belt: 0.24 },
  919: LOFT(4, 16, 'buffgray', { k: 'single', p: 1.7, piers: undefined, at: { 2: { belt: 0.42 }, 8: { belt: 0.36 }, [-2]: { belt: 0.36 } } }),
  1515: { up: 10, n: 2, wall: 'graystone', k: 'triple', p: 0.75, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 }, [-2]: { k: 'arched', p: 1.5, belt: 0.36 } } }, 1564: { up: 9, n: 2, wall: 'graystone', k: 'triple', p: 0.75, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 }, [-2]: { k: 'arched', p: 1.7, belt: 0.36 } } },
  938: { up: 11, n: 2, wall: 'stone', k: 'triple', p: 1.3, crown: 'corbel', piers: true, at: { 1: { wall: 'darkiron', belt: 0.42 } } },
  1226: { up: 4, n: 3, wall: 'oxblood', k: 'arched', crown: 'bracket', trim: 'dark', heads: 'brick', at: { 1: { k: 'triple', p: 0.35 }, 2: { k: 'triple', p: 0.35, belt: 0.28 } } },
  2432: LOFT(4, 8, 'buffgray', { k: 'single', p: 2.1, heads: 'frame', stone: 1.9, piers: undefined, at: BASE('stone') }),
  2357: { up: 10, n: 2, wall: 'dark', k: 'triple', p: 0.7, crown: 'parapet' },
  738: LOFT(13, 12, 'dark', { k: 'single', p: 1.7, piers: undefined, at: { 1: { wall: 'stone', belt: 0.42 } } }),
  2397: { up: 5, n: 4, wall: 'graystone', k: 'triple', p: 0.55, crown: 'parapet', piers: true },
  2136: LOFT(5, 16, 'graystone', { k: 'single', p: 1.6, crown: 'parapet' }),
  1724: { up: 4, n: 1, wall: 'graystone', k: 'triple', p: 2.2, crown: 'parapet' },
  3208: { up: 12, n: 3, wall: 'stone', k: 'triple', p: 0.8, crown: 'corbel', piers: true, at: { 1: { k: 'arched', p: 1.3, belt: 0.5 } } },
  2998: LOFT(6, 12, 'stone', { k: 'single', p: 2.1, piers: undefined, at: { 1: { k: 'triple', p: 0.9 }, 2: { k: 'triple', p: 0.9, belt: 0.46 } } }),
  1481: { up: 15, n: 6, wall: 'stone', k: 'triple', p: 0.7, crown: 'parapet', piers: true, at: { 2: { belt: 0.46 } } },
  1085: { up: 4, n: 2, wall: 'darkiron', k: 'triple', p: 0.3, sill: 0.8, crown: 'parapet', trim: 'dark' },
  1155: { up: 5, n: 1, wall: 'darkiron', k: 'triple', p: 0.7, sill: 0.6, crown: 'parapet', trim: 'teal' },
  1010: { up: 5, n: 1, wall: 'creamstone', k: 'triple', p: 2.0, crown: 'corbel', heads: 'lintel' },
  854: LOFT(3, 11, 'dark', { k: 'single', p: 1.5, piers: undefined, at: { ...BASE('stone'), 3: { belt: 0.3 }, 4: { belt: 0.3 } } }),
  // (1361, 954, 1215: also seen in the 2026 photograph of 1261 Broadway beside them; above the shops confidence B)
  1361: { up: 7, n: 3, wall: 'marble', k: 'triple', p: 1.7, sill: 0.95, crown: 'corbel', belt: 0.34, at: { [-2]: { belt: 0.5 }, [-1]: { k: 'arched', p: 2.2, sill: 0.35 } } },
  1215: { up: 6, n: 11, wall: 'cream', p: 1.45, crown: 'parapet', heads: 'lintel', at: { 1: { belt: 0.4 } } },
  // W 32nd to W 33rd (block 834)
  1801: LOFT(5, 11, 'stone', { piers: undefined, heads: 'frame', at: BASE('granite', 1, 3) }),
  1471: LOFT(5, 16, 'stone', { k: 'single', p: 1.4, piers: undefined, at: BASE('granite') }),
  1904: { up: 5, n: 3, wall: 'dark', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  1114: LOFT(10, 11, 'stone', { k: 'single', p: 1.9, piers: undefined, at: BASE('graystone') }),
  126: { up: 7, n: 4, wall: 'graystone', k: 'triple', p: 0.6, crown: 'bracket', trim: 'dark', at: { 1: { wall: 'darkiron', belt: 0.4 }, [-1]: { k: 'paired', p: 1.2 } } },
  164: { up: 4, n: 3, wall: 'darkiron', p: 0.7, crown: 'bracket', trim: 'dark', belt: 0.28 },
  3345: LOFT(5, 12, 'red', { heads: 'frame', stone: 1.8, piers: undefined, at: { ...BASE('stone', 1, 3), [-1]: { wall: 'stone' } } }),
  1345: LOFT(4, 10, 'dark', { crown: 'parapet', at: BASE('granite') }),
  1667: { up: 4, n: 3, wall: 'darkpaint', p: 1.7, crown: 'parapet', heads: 'brick' },
  3110: LOFT(11, 11, 'buffgray', { k: 'single', p: 2.0, piers: undefined, at: { 1: { wall: 'granite', belt: 0.4 } } }),
  3815: { up: 1, n: 1, wall: 'metal', k: 'triple', p: 0.8, crown: 'bracket', trim: 'dark' },
  1495: { up: 2, n: 1, wall: 'graypaint', k: 'triple', p: 0.9, crown: 'parapet' },
  2956: { up: 2, n: 3, wall: 'metal', k: 'triple', p: 0.4, crown: 'parapet', at: { [-1]: { sill: 1.6, head: 0.9 } } },
  /* Wilson Building (research 1, four color pictures of 1950 to 1969): sooty gray stone, close pairs between flat piers, a ledge on every floor, tall arches through the top storeys, a deep cornice */
  2808: LOFT(9, 11, 'granite', { k: 'paired', p: 1.05, belt: 0.3, crown: 'corbel', at: { 2: { belt: 0.46 }, [-4]: { belt: 0.5 }, [-3]: { belt: undefined, p: 0.9, head: 0.12 }, [-2]: { belt: undefined, p: 0.9, sill: 0.12, head: 0.12 }, [-1]: { k: 'arched', p: 1.5, sill: 0.12, belt: 0.3 } } }),
  // W 27th to W 28th, Sixth to Seventh (block 803; from here on building research west, docs/research/buildings on claude/building-research-74-west)
  942: { up: 3, n: 3, wall: 'dark', crown: 'corbel', heads: 'lintel', at: { 1: { k: 'triple', p: 0.4 } } },
  3200: { up: 3, n: 3, wall: 'darkpaint', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { k: 'triple', p: 0.5 } } },
  211: { up: 3, n: 3, wall: 'redbrown', crown: 'corbel', heads: 'brick', at: { 1: { wall: 'graypaint', p: 0.4 } } },
  621: { up: 1, n: 1, wall: 'white', k: 'triple', p: 1.0, crown: 'parapet' },
  3089: { up: 3, n: 9, wall: 'red', k: 'arched', p: 0.7, crown: 'bracket', trim: 'light', heads: 'brick', stone: 1.4, at: { [-1]: { belt: 0.3 }, [-2]: { belt: 0.26 } } },
  2595: { up: 6, n: 3, wall: 'stone', p: 0.6, crown: 'bracket', trim: 'green', piers: true, at: { 1: { belt: 0.36 } } },
  1485: { up: 4, n: 7, wall: 'buffgray', crown: 'corbel', heads: 'frame', stone: 1.5, fe: [1, 5], at: { 1: { belt: 0.3 } } },
  2273: { up: 6, n: 4, wall: 'brown', k: 'paired', p: 0.8, crown: 'corbel', piers: true, at: { 1: { belt: 0.36 } } },
  2819: LOFT(6, 17, 'creamstone', { crown: 'parapet', at: BASE('stone', 1, 3) }),
  1916: LOFT(7, 20, 'stone', { crown: 'parapet', k: 'triple', p: 0.8, at: { 2: { belt: 0.42 } } }),
  2287: LOFT(6, 22, 'dark', { crown: 'parapet', at: { 1: { wall: 'white', k: 'triple', p: 0.5 }, 2: { wall: 'white', k: 'triple', p: 0.5 }, 3: { wall: 'white', k: 'triple', p: 0.5, belt: 0.4 } } }),
  1966: LOFT(8, 11, 'redbrown', { at: BASE('stone') }), 2301: LOFT(4, 11, 'dark', { at: BASE('granite') }), 2769: LOFT(6, 11, 'brown', { at: BASE('granite') }),
  1620: LOFT(8, 11, 'redbrown', { crown: 'corbel', at: BASE('graystone') }),
  2930: { up: 3, n: 2, wall: 'buffgray', k: 'triple', p: 0.25, belt: 0.24, crown: 'parapet' },
  3460: { up: 4, n: 3, wall: 'dark', k: 'triple', p: 0.25, crown: 'parapet', at: { 1: { wall: 'cream' } } },
  2731: { up: 4, n: 2, wall: 'dark', k: 'triple', p: 0.8, crown: 'parapet' }, 1352: { up: 4, n: 1, wall: 'dark', k: 'triple', p: 0.9, crown: 'parapet' },
  2884: { up: 11, n: 3, wall: 'stone', k: 'triple', p: 0.55, crown: 'corbel', at: { 1: { belt: 0.36 } } },
  2535: { up: 3, n: 3, wall: 'cream', p: 0.7, belt: 0.28, crown: 'bracket', trim: 'dark', at: { 1: { k: 'arched', p: 0.7 } } },
  2425: { up: 10, n: 3, wall: 'marble', k: 'triple', p: 0.7, crown: 'corbel', at: { 1: { belt: 0.36 }, 2: { belt: 0.42 } } },
  2728: { up: 3, n: 2, wall: 'white', crown: 'bracket', trim: 'light', heads: 'lintel' }, 361: { up: 3, n: 1, wall: 'white', crown: 'bracket', trim: 'light', heads: 'lintel' },
  2605: { up: 3, n: 2, wall: 'buffgray', k: 'triple', p: 0.6, crown: 'parapet' }, 1873: { up: 3, n: 3, wall: 'redbrown', crown: 'parapet', heads: 'brick', fe: [1] },
  520: { up: 3, n: 6, wall: 'dark', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  2014: { up: 3, n: 4, wall: 'yellow', k: 'arched', p: 0.65, crown: 'bracket', trim: 'dark', heads: 'brick' }, 2977: { up: 3, n: 3, wall: 'yellow', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  2976: { up: 3, n: 1, wall: 'tan', k: 'triple', p: 1.3, crown: 'parapet', fe: [0] }, 2979: { up: 3, n: 3, wall: 'buffgray', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { k: 'triple', p: 0.4 } } },
  3150: { up: 3, n: 3, wall: 'white', k: 'arched', p: 1.0, crown: 'bracket', trim: 'dark', heads: 'brick' }, 113: { up: 2, n: 2, wall: 'grayblue', crown: 'parapet', heads: 'brick' },
  // W 28th to W 29th, Sixth to Seventh (804)
  3197: { up: 8, n: 3, wall: 'stone', k: 'triple', p: 0.55, crown: 'parapet', piers: true, at: { 1: { belt: 0.42 } } },
  3957: { up: 3, n: 2, wall: 'white', k: 'paired', p: 0.8, crown: 'parapet' },
  1634: { up: 11, n: 2, wall: 'stone', k: 'triple', p: 0.6, crown: 'corbel', piers: true }, 1373: { up: 11, n: 2, wall: 'stone', k: 'triple', p: 0.6, crown: 'corbel', piers: true },
  1956: { up: 4, n: 4, wall: 'tan', crown: 'bracket', trim: 'dark', heads: 'lintel', belt: 0.22, fe: [1] },
  3064: { up: 2, n: 1, wall: 'buffgray', k: 'triple', p: 0.9, sill: 0.5, head: 0.4, crown: 'parapet' },
  410: { up: 4, n: 3, wall: 'tan', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  133: { up: 6, n: 5, wall: 'marble', k: 'paired', p: 0.7, crown: 'corbel', at: { 1: { belt: 0.34 }, [-1]: { k: 'arched', p: 1.1 }, [-2]: { belt: 0.3 } } },
  412: { up: 3, n: 3, wall: 'red', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  1619: { up: 3, n: 1, wall: 'dark', k: 'triple', p: 1.2, crown: 'corbel' },
  3486: { up: 5, n: 1, wall: 'oxblood', k: 'triple', p: 0.9, belt: 0.24, crown: 'corbel', piers: true }, 5122: { up: 4, n: 2, wall: 'oxblood', k: 'triple', p: 0.9, belt: 0.24, crown: 'corbel', piers: true },
  584: { up: 2, n: 2, wall: 'orange', k: 'paired', p: 0.7, crown: 'parapet' },
  875: { up: 4, n: 3, wall: 'buffgray', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] }, 2210: { up: 4, n: 3, wall: 'buffgray', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  1078: { up: 2, n: 1, wall: 'white', k: 'triple', p: 0.8, crown: 'parapet', at: { [-1]: { p: 4.4, sill: 1.4, head: 1.4 } } },
  1989: { up: 3, n: 5, wall: 'oxblood', crown: 'corbel', heads: 'lintel' }, 3040: { up: 3, n: 7, wall: 'white', crown: 'bracket', trim: 'light', heads: 'lintel', at: { 1: { k: 'triple', p: 0.4 } } },
  40: { up: 4, n: 3, wall: 'graystone', crown: 'corbel', heads: 'lintel', belt: 0.24 }, 2423: LOFT(3, 11, 'tan', {}),
  1422: { up: 3, n: 1, wall: 'graystone', k: 'triple', p: 1.6, crown: 'corbel', heads: 'frame', fe: [0] },
  1273: LOFT(5, 11, 'tan', { at: BASE('stone') }), 2540: { up: 1, n: 2, wall: 'darkiron', k: 'triple', p: 0.4, crown: 'parapet' },
  788: { up: 11, n: 2, wall: 'tan', k: 'triple', p: 0.7, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 } } },
  3139: { up: 1, n: 3, wall: 'tan', crown: 'parapet' }, 567: { up: 2, n: 2, wall: 'tan', k: 'triple', p: 0.7, crown: 'parapet' },
  1750: { up: 11, n: 3, wall: 'stone', k: 'triple', p: 0.7, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 } } }, 2291: LOFT(14, 20, 'buffgray', { crown: 'parapet', at: BASE('stone') }),
  // W 29th to W 30th, Sixth to Seventh (805)
  1529: { up: 3, n: 8, wall: 'tan', crown: 'parapet', heads: 'brick' }, 1355: { up: 3, n: 4, wall: 'brown', p: 0.95, crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  1506: { up: 2, n: 1, wall: 'creamstone', k: 'triple', p: 1.6, crown: 'parapet' },
  2483: LOFT(4, 11, 'buffgray', { at: BASE('stone') }), 3024: LOFT(5, 11, 'tan', { at: BASE('stone') }), 3086: LOFT(6, 11, 'buffgray', { at: BASE('graystone') }), 1299: LOFT(7, 11, 'tan', { crown: 'parapet', at: BASE('stone') }),
  1555: { up: 6, n: 3, wall: 'dark', k: 'paired', p: 0.8, crown: 'corbel' },
  2704: { up: 5, n: 6, wall: 'cream', p: 1.35, crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [4] },
  1348: LOFT(9, 19, 'tan', { crown: 'parapet', at: BASE('stone') }), 3955: LOFT(6, 17, 'redbrown', { crown: 'parapet', k: 'triple', p: 0.9 }),
  3538: { up: 2, n: 1, wall: 'creamstone', k: 'triple', p: 0.6, crown: 'corbel' }, 3531: { up: 2, n: 1, wall: 'creamstone', k: 'triple', p: 0.6, crown: 'corbel' },
  // W 30th to W 32nd, Sixth to Seventh (806, 807)
  577: LOFT(6, 21, 'buffgray', { k: 'single', p: 1.7, piers: undefined, crown: 'parapet' }),
  2338: LOFT(6, 11, 'tan', { crown: 'corbel', at: BASE('stone') }),
  2896: { up: 2, n: 8, wall: 'stone', k: 'triple', p: 0.12, crown: 'parapet', sill: 1.3, head: 1.2 },
  4341: LOFT(10, 11, 'tan', { k: 'triple', p: 1.0, at: { 1: { wall: 'stone', belt: 0.46 }, [-2]: { belt: 0.36 } } }),
  1000: { up: 7, n: 2, wall: 'stone', k: 'triple', p: 1.9, crown: 'corbel', at: { 1: { belt: 0.36 }, [-2]: { belt: 0.36 } } },
  /* its W 31st side; W 30th is loft2821.ts */ 2821: LOFT(6, 16, 'tan', { crown: 'parapet', k: 'single', piers: undefined, at: BASE('stone', 1, 2) }),
  // 355-359 Seventh with 3538 and 3531: one cream terracotta house of three floors on the corner of W 30th (806)
  3858: { up: 2, n: 4, wall: 'creamstone', k: 'triple', p: 0.6, crown: 'corbel' },
  // across from it: 122-128, a plain modern block, four floors, strip windows between pale bands (C); 120, gray-tan brick, seven rows of window groups between piers (C); 140-142, one painted front with 2704
  5590: { up: 3, n: 5, wall: 'buffgray', k: 'triple', p: 0.25, sill: 1.35, head: 0.55, crown: 'parapet', belt: 0.24 }, 5597: LOFT(4, 6, 'buffgray', { k: 'triple', p: 0.8, crown: 'bracket', trim: 'dark', at: BASE('stone', 1, 1) }), 5600: { up: 5, n: 8, wall: 'cream', p: 1.0, crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1] },
  808: { up: 3, n: 5, wall: 'graystone', k: 'triple', p: 0.45, crown: 'parapet', piers: true },
  564: { up: 2, n: 4, wall: 'red', p: 1.9, crown: 'corbel', heads: 'lintel', stone: 1.8, at: { 1: { belt: 0.4 } } },
  3434: { up: 0, wall: 'cream' }, 2182: { up: 7, n: 5, wall: 'buffgray', p: 1.9, crown: 'bracket', trim: 'dark', heads: 'lintel' },
  5354: LOFT(3, 15, 'redbrown', { k: 'triple', p: 1.1, at: { 1: { wall: 'stone' }, 2: { wall: 'stone', belt: 0.46 }, [-3]: { belt: 0.4 }, [-2]: { wall: 'stone' }, [-1]: { wall: 'stone' } } }),
  2352: { up: 1, n: 3, wall: 'brown', crown: 'parapet', heads: 'brick', sill: 0.5 }, 2040: { up: 3, n: 2, wall: 'dark', crown: 'parapet', heads: 'brick', fe: [0] }, 3010: { up: 1, n: 3, wall: 'creamstone', k: 'arched', crown: 'corbel' },
  // Seventh Avenue's west side (779)
  1507: { up: 2, n: 1, wall: 'cream', k: 'triple', p: 1.0, crown: 'parapet', fe: [0] }, 611: { up: 3, n: 5, wall: 'white', k: 'triple', p: 0.2, crown: 'parapet', belt: 0.3, at: { [-1]: { wall: 'creamstone', k: 'paired', p: 1.0 } } },
  3164: LOFT(4, 20, 'tan', { k: 'single', p: 1.4, crown: 'parapet' }), 850: { up: 3, n: 1, wall: 'creamstone', k: 'triple', p: 1.2, belt: 0.28, crown: 'corbel' }, 49: { up: 3, n: 1, wall: 'creamstone', k: 'triple', p: 1.2, belt: 0.28, crown: 'corbel' },
  502: { up: 3, n: 5, wall: 'buffgray', k: 'triple', p: 1.5, crown: 'bracket', trim: 'dark' },
  // W 27th to W 28th, Sixth to Broadway (829)
  3447: { up: 11, n: 3, wall: 'dark', k: 'triple', p: 0.6, crown: 'corbel', piers: true }, 3372: { up: 8, n: 2, wall: 'graystone', k: 'triple', p: 0.6, crown: 'corbel', piers: true },
  3568: LOFT(6, 9, 'red', { k: 'single', p: 2.2, piers: undefined, heads: 'frame', stone: 1.8, at: BASE('marble', 1, 3) }),
  3604: { up: 6, n: 3, wall: 'dark', k: 'paired', p: 1.0, crown: 'corbel', at: { 1: { wall: 'granite', belt: 0.42 }, [-1]: { k: 'arched', p: 1.3 } } }, 665: LOFT(4, 11, 'dark', { k: 'triple', p: 0.9, crown: 'bracket', at: BASE('stone', 1, 2) }), /* (LP-2097: 12 stories, four bays, limestone base) */
  3380: { up: 4, n: 2, wall: 'brownstone', p: 2.2, crown: 'bracket', trim: 'dark', heads: 'hood', stone: 1.6 },
  590: { up: 5, n: 1, wall: 'white', k: 'triple', p: 1.4, sill: 0.45, head: 0.4, crown: 'corbel' },
  3289: { up: 4, n: 9, wall: 'marble', k: 'triple', p: 0.85, sill: 0.45, head: 0.4, crown: 'bracket', trim: 'dark', piers: true },
  3622: { up: 3, n: 1, wall: 'tan', k: 'triple', p: 1.4, crown: 'parapet' }, 3022: { up: 3, n: 3, wall: 'red', crown: 'corbel', heads: 'lintel' },
  1317: { up: 2, n: 4, wall: 'marble', p: 2.2, crown: 'parapet', at: { [-1]: { sill: 1.5, head: 1.6 } } },
  1718: { up: 4, n: 1, wall: 'tan', k: 'triple', p: 1.1, crown: 'parapet' },
  2201: { up: 5, n: 1, wall: 'darkiron', k: 'triple', p: 0.9, crown: 'corbel', at: { [-1]: { wall: 'stone', p: 1.6 }, [-2]: { wall: 'stone', p: 1.6 } } },
  2373: { up: 4, n: 1, wall: 'stone', k: 'triple', p: 1.6, crown: 'corbel' },
  2307: { up: 4, n: 3, wall: 'marble', p: 0.6, crown: 'corbel', at: { 1: { belt: 0.34 }, [-1]: { k: 'arched', p: 0.7 } } }, 2354: { up: 4, n: 3, wall: 'tan', p: 0.7, crown: 'parapet' },
  1396: LOFT(8, 15, 'buffgray', /* pale gray-tan brick: 1932 and the 1980s agree */ { at: BASE('graystone') }), 1699: { up: 3, n: 2, wall: 'graypaint', k: 'arched', crown: 'bracket', trim: 'light', heads: 'brick' },
  // Seventh Avenue, W 28th to W 32nd: the big ones (landmark notes of building research 2, confidence B) and the last small ones
  2525: LOFT(15, 24, 'buffgray', { k: 'single', p: 2.4, piers: undefined, crown: 'corbel', at: { 1: { wall: 'stone', k: 'arched', p: 1.5, sill: 0.4 }, 2: { wall: 'stone', belt: 0.46 }, 12: { belt: 0.36 }, 20: { belt: 0.36 } } }),
  3853: LOFT(14, 16, 'brown', { p: 0.9, crown: 'parapet', at: { 1: { wall: 'stone', k: 'triple', p: 0.7 }, 2: { wall: 'stone', k: 'triple', p: 0.7, belt: 0.46 }, 3: { wall: 'stone', belt: 0.4 }, [-2]: { wall: 'stone' }, [-3]: { wall: 'stone' } } }),
  2070: { up: 3, n: 2, wall: 'brown', k: 'triple', p: 0.9, crown: 'parapet' }, 1744: { up: 3, n: 3, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  2528: { up: 5, n: 8, wall: 'stone', p: 0.8, crown: 'bracket', trim: 'dark', piers: true }, 2772: { up: 4, n: 4, wall: 'red', k: 'arched', p: 1.0, crown: 'bracket', trim: 'dark', heads: 'brick', fe: [1] },
  363: { up: 3, n: 3, wall: 'tan', k: 'triple', p: 0.9, belt: 0.24, stone: 1.5, crown: 'corbel' },
  3737: { up: 3, n: 6, wall: 'red', k: 'paired', p: 1.6, crown: 'parapet', heads: 'lintel', stone: 1.6, at: { 1: { wall: 'granite', k: 'arched', p: 2.2, belt: 0.46 } } },
  // lots whose building was another one: these wait until the map has the height (`h`), then rowdata.ts gives them their new faces
  4097: { h: 16.2, up: 4, n: 2, wall: 'buffgray', k: 'triple', p: 0.6, crown: 'parapet' }, 900034: { h: 22.3, up: 5, n: 2, wall: 'brown', k: 'triple', p: 1.2, belt: 0.24, crown: 'corbel' },
  4114: { h: 40.5, up: 10, n: 6, wall: 'red', k: 'paired', p: 0.9, belt: 0.36, crown: 'corbel', stone: 1.6, at: { [-1]: { k: 'arched', p: 1.4 } } }, 4099: LOFT(9, 11, 'dark', { h: 36.6, k: 'single', p: 1.8, piers: undefined }),
  4098: { h: 15.2, up: 4, n: 2, wall: 'white', k: 'triple', p: 0.25, crown: 'parapet' }, 4044: { h: 4.6, up: 0, wall: 'graystone' }, 3499: { h: 4, up: 0, wall: 'brown' },
  4100: { h: 12.2, up: 3, n: 5, wall: 'tan', k: 'triple', p: 0.8, crown: 'parapet' }, 336: { h: 11.6, up: 3, n: 1, wall: 'graystone', k: 'triple', p: 1.0, crown: 'parapet' },
  920025: { h: 8, up: 1, n: 1, wall: 'darkgreen', k: 'triple', p: 1.6, crown: 'bracket', trim: 'green' }, 920026: { h: 8, up: 1, n: 1, wall: 'cream', k: 'triple', p: 1.2, sill: 0.8, head: 1.2, crown: 'parapet' },
  920046: { h: 9.8, up: 1, n: 1, wall: 'metal', k: 'triple', p: 2.4, crown: 'parapet' }, 920050: { h: 23.5, up: 6, n: 2, wall: 'stone', k: 'triple', p: 1.0, crown: 'corbel', piers: true }, 920051: { h: 11.5, up: 2, n: 2, wall: 'darkpaint', k: 'triple', p: 0.6, crown: 'bracket', trim: 'dark' },
  920052: /* dark brick in 1976 (building research 2, a color photograph), the flat pale front came later */ { h: 25.5, up: 6, n: 4, wall: 'dark', k: 'triple', p: 0.7, crown: 'corbel', heads: 'brick' }, 920053: { h: 8, up: 0, wall: 'graypaint', crown: 'parapet' }, 4042: { h: 21.3, up: 0, wall: 'graypaint', crown: 'parapet' } /* (both: panels.ts) */, 900033: { h: 16.2, up: 4, n: 2, wall: 'brown', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  920047: { h: 14, up: 3, n: 2, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 1: { p: 0.5 } } }, 920136: { h: 14, up: 3, n: 2, wall: 'white', crown: 'bracket', trim: 'dark', heads: 'lintel' }, 920048: { h: 14, up: 3, n: 1, wall: 'dark', k: 'triple', p: 0.9, belt: 0.24, crown: 'parapet' },
  920137: { h: 21.6, up: 5, n: 3, wall: 'graystone', k: 'arched', p: 1.1, belt: 0.26, crown: 'bracket', trim: 'dark', heads: 'frame', stone: 0.8 }, 920049: { h: 21.9, up: 5, n: 12, wall: 'iron', p: 0.5, belt: 0.28, crown: 'bracket', trim: 'light', piers: true, at: { [-1]: { k: 'arched', p: 0.6 } } },
  920135: { h: 23.5, up: 5, n: 14, wall: 'stone', k: 'triple', p: 0.1, sill: 1.15, head: 0.5, crown: 'parapet' }, 920138: { h: 18.9, up: 4, n: 2, wall: 'buffgray', p: 5.0, crown: 'parapet' }, 920139: { h: 28.3, up: 6, n: 7, wall: 'dark', k: 'paired', p: 1.1, stone: 1.5, crown: 'bracket', trim: 'dark', at: { 1: { wall: 'white', k: 'triple', p: 0.6 }, [-1]: { k: 'arched', p: 1.3 }, [-2]: { k: 'arched', p: 1.3 } } },
  920171: { h: 9, up: 1, n: 4, wall: 'marble', k: 'triple', p: 0.7, sill: 0.6, crown: 'parapet' }, 920172: { h: 11.5, up: 2, n: 8, wall: 'red', crown: 'parapet', heads: 'brick' }, 920044: { h: 22, up: 5, n: 7, wall: 'graystone', k: 'triple', p: 0.7, crown: 'corbel', piers: true }, 920130: { h: 17.7, up: 4, n: 2, wall: 'brown', crown: 'parapet', heads: 'brick' },
  900103: { h: 21.3, up: 5, n: 1, wall: 'buffgray', k: 'triple', p: 1.4, crown: 'corbel' },
  420: { h: 21.3, up: 5, n: 3, wall: 'marble', k: 'triple', p: 1.0, crown: 'corbel', piers: true }, 1438: { h: 22.7, up: 6, n: 7, wall: 'graystone', k: 'triple', p: 0.9, crown: 'corbel', piers: true },
};

/** houses whose storeys nobody has described but whose wall is known (research west's MISSION_WAYS_WEST.md, 1980s photographs): the row kit's front in the right color */
const REPAINT: Record<number, Wall> = { 1484: 'buffgray', 1289: 'brown', 921: 'brown', 3880: 'orange', 500: 'buffgray', 3810: 'granite', 5123: 'white', 364: 'brown', 2672: 'brown' };
export function repaint(spec: BuildingSpec, id: number) {
  const w = REPAINT[id]; if (!w || DESCRIBED[id]) return; const [mat, tint] = WALLS[w], main = spec.floors[spec.floors.length >> 1].mat ?? 'brick'; spec.tint = { ...spec.tint, [mat]: tint }; spec.floors = spec.floors.map((f, i) => (i && (f.mat ?? 'brick') === main ? { ...f, mat } : f)); if (spec.piers && !Array.isArray(spec.piers) && spec.piers.mat === main) spec.piers = { ...spec.piers, mat };
}
/** puts the description over the row kit's guess: the storeys above the shop, bays, crown and colors; the shop storey, its doors and bays stay */
export function describe(spec: BuildingSpec, id: number): boolean {
  const D = DESCRIBED[id]; if (!D || (D.h && Math.abs(D.h - spec.roofH) > 1.2)) return false;
  const [WALL, wallTint] = WALLS[D.wall], shop = spec.floors[0], tint: NonNullable<BuildingSpec['tint']> = { ...spec.tint }, stone = 0.95 * (D.stone ?? 1);
  delete tint.brick; delete tint.brick_soot; delete tint.terracotta_buff; delete tint.limestone_smooth; delete tint.brownstone;
  // a set carries one tint a building: the wall's own first, then those of single storeys where they don't fight it
  tint[WALL] = wallTint; for (const q of Object.values(D.at ?? {})) if (q.wall) { const [m, t] = WALLS[q.wall]; if (m !== WALL) tint[m] = t; }
  tint.stone = [stone, stone, stone]; if (D.trim && WALL !== 'paint') tint.paint = TRIM[D.trim];
  spec.tint = tint; spec.crown = D.crown ?? spec.crown; spec.heads = D.heads ?? 'lintel';
  const cut = WALL === 'limestone_smooth' || WALL === 'terracotta_buff' || WALL === 'paint', c = spec.crown;
  spec.cornice = { h: c === 'bracket' ? 1.15 : c === 'parapet' ? 0.8 : D.up > 6 ? 1.6 : 1.2, proj: c === 'bracket' ? 0.65 : c === 'parapet' ? 0.1 : D.up > 6 ? 0.85 : 0.6, ...(cut ? { frieze: WALL, corbel: WALL, cap: WALL } : { corbel: WALL }) };
  if (!D.up) { spec.floors = [shop]; spec.cornice.h = +(spec.roofH - shop.h).toFixed(3); spec.piers = undefined; for (const f of spec.faces) delete f.fireEscape; return true; }
  const len = spec.faces.map((f) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1])), wide = len.indexOf(Math.max(...len)), margin = Math.min(0.45, len[wide] * 0.06);
  const bay = (len[wide] - 2 * margin) / (D.n ?? Math.max(1, Math.round((len[wide] - 2 * margin) / 2.5))), least = Math.min(...len.map((L) => { const m = Math.min(0.45, L * 0.06); return (L - 2 * m) / Math.max(1, Math.round((L - 2 * m) / bay)); }));
  // the escape hangs on the first front, or on the widest where the first has too few bays for it (two stood nowhere)
  const fits = (i: number) => { const m = Math.min(0.45, len[i] * 0.06), k = Math.max(1, Math.round((len[i] - 2 * m) / bay)); return (D.fe ?? []).every((b) => b < k); }, escape = fits(0) ? 0 : wide;
  spec.faces.forEach((f, i) => { f.bay = bay; if (f.shopBay === undefined && !f.shopEdges) f.shopBay = 3.7; if (D.fe && i === escape) f.fireEscape = { bays: D.fe, fromFloor: 1 }; else delete f.fireEscape; });
  const rest = spec.roofH - shop.h - spec.cornice.h, w0 = Array.from({ length: D.up }, (_, i) => (D.up > 6 ? 1 : 1.1 - (0.18 * i) / Math.max(1, D.up - 1))), sum = w0.reduce((a, b) => a + b, 0);
  spec.floors = [shop, ...w0.map((q, i): FloorSpec => {
    const h = +((rest * q) / sum).toFixed(3), s: Storeys = { ...D, ...(D.at?.[i + 1] ?? D.at?.[i - D.up]) }, b = least, kind = s.k === 'triple' && b < 2.6 ? 'single' : s.k ?? 'single', /* (three sashes in a narrow bay would be slits) */ narrow = kind === 'single' || kind === 'arched' ? 1.35 : 0.6;
    const p = Math.min(s.p ?? Math.max(narrow, b - 1.1), b - 0.9), open = b - p, [mat] = WALLS[s.wall ?? D.wall], w = kind === 'triple' ? (open - 0.24) / 3 : kind === 'paired' ? (open - 0.42) / 2 : open;
    const sill = Math.min(s.sill ?? (kind === 'triple' ? 0.8 : 0.72), h * 0.4), head = Math.max(sill + 0.8, h - Math.min(s.head ?? (kind === 'arched' ? 0.45 : kind === 'triple' ? 0.55 : 0.7), h * 0.35));
    return { kind, h, mat, trim: mat === 'paint' ? 'paint' : 'stone', w: +w.toFixed(3), sill: +sill.toFixed(3), head: +head.toFixed(3), surround: kind !== 'triple' && mat !== 'paint', courseAbove: s.belt };
  })];
  spec.piers = D.piers ? { fromFloor: 1, toFloor: D.up, mat: D.piers === true ? WALL : WALLS[D.piers][0], w: Math.min(0.55, (D.p ?? 0.7) * 0.75), proj: 0.12 } : undefined;
  return true;
}
