/**
 * W 35th to W 39th between Fifth and Sixth, house by house after building research 1's records (docs/research/buildings/837 to 841 and
 * NEW_HOUSES_EAST.md on claude/building-research-74): city tax photographs of about 1982 to 1987, so every one is confidence C (seen from one side of 1974
 * only) unless it says B; D had no picture, its wall and bays are guesses. Shops and signs are not from there. Shades of brick and stone are mine.
 * Not built: the setbacks at the tops of the tall ones (the map has plain blocks), and what a picture was too dark to show.
 */
import type { Rec } from './records';
const BLACK: [number, number, number] = [0.035, 0.034, 0.033], BROWN: [number, number, number] = [0.13, 0.085, 0.06];
type E = Omit<Rec, 'heads' | 'crown' | 'c'> & Partial<Pick<Rec, 'heads' | 'crown' | 'c'>>;
const three = 'three' as const, pair = 'pair' as const, show = 'show' as const, arch = 'arch' as const, one = 'one' as const, arches = 'arches' as const;
const T: Record<number, E> = {
  // W 35th, north side
  667: { up: 4, side: 5, wall: 'dark' }, 1967: { up: 4, side: 3, wall: 'dark' },
  1229: { up: 11, side: 9, wall: 'stone', rows: [show, show, arch], crown: 'bracket', trim: BLACK, tall: 1.8 },
  1367: { up: 3, side: 1, all: three, wall: 'black' },
  2355: { up: 11, side: 7, wall: 'stone', base: 1 }, 2575: { up: 11, side: 4, all: pair, piers: true, wall: 'stone' },
  // (their black and dark gray paint is of the 1980s, assumed for 1974)
  561: { up: 3, side: 1, all: three, wall: 'black' }, 2579: { up: 3, side: 1, all: three, wall: 'black', crown: 'bracket', trim: BLACK, stone: [2.2, 2.15, 2] }, 448: { up: 3, side: 1, all: three, wall: 'black', crown: 'bracket', trim: BLACK, stone: [2.2, 2.15, 2] }, // 25 and 23, near twins, their window surrounds white
  950: { up: 3, side: 3, rows: [show], wall: 'cream', crown: 'bracket', trim: [0.36, 0.33, 0.26], mansard: 2.3 },
  1664: { up: 2, side: 4, all: show, wall: 'stone' }, // the open parking deck: decks.ts draws it
  1333: { up: 12, side: 9, wall: 'buff', base: 2, crown: 'corbel' },
  // W 36th, south side
  3175: { up: 1, side: 2, wall: 'white' }, 2427: { up: 4, side: 2, wall: 'white' }, 548: { up: 2, side: 3, wall: 'white' }, // 72: three parts of one white house
  223: { c: 'D', up: 15, side: 8, all: pair, wall: 'tan', base: 2, crown: 'corbel' },
  900093: { up: 3, side: 3, all: three, piers: true, wall: 'dark' },
  2891: { up: 4, side: 3, rows: [show], wall: 'darkred', heads: 'hood', crown: 'bracket', trim: BLACK, fe: [['side', 'm', 1]] },
  2073: { up: 3, side: 2, rows: [show], wall: 'tan', heads: 'hood', crown: 'bracket', trim: BLACK },
  900092: { up: 3, side: 1, all: three, wall: 'dark' }, 900091: { up: 3, side: 1, all: three, wall: 'darkred', crown: 'corbel' }, 900090: { up: 3, side: 1, all: three, wall: 'cream' }, 2467: { up: 3, side: 1, all: three, wall: 'tan' },
  786: { up: 6, side: 1, all: three, wall: 'red', crown: 'corbel' }, 3178: { up: 5, side: 3, wall: 'white' },
  2879: { up: 11, side: 3, all: three, piers: true, wall: 'dark', crown: 'corbel' }, 2055: { up: 11, side: 4, all: pair, piers: true, wall: 'dark', crown: 'bracket', trim: BLACK },
  1261: { up: 12, side: 4, all: pair, wall: 'dark', base: 1, fe: [['side', 'w', 1]] }, 2143: { up: 8, side: 2, all: three, wall: 'stone', crown: 'bracket', trim: BLACK },
  // W 36th, north side
  1302: { up: 11, side: 3, all: pair, rows: [three], wall: 'tan' }, 3391: { up: 1, side: 3, all: show, wall: 'dark' }, // a garage through to W 37th
  2708: { up: 11, side: 5, all: pair, wall: 'tan', base: 2, crown: 'corbel' }, 2860: { up: 11, side: 8, all: pair, piers: true, wall: 'dark', base: 2 },
  927: { up: 4, side: 1, all: three, wall: 'dark' }, 717: { c: 'D', up: 11, side: 4, all: three, wall: 'tan', base: 2, crown: 'corbel' },
  3032: { up: 12, side: 5, all: pair, piers: true, wall: 'stone', base: 2, crown: 'corbel' }, 3128: { up: 11, side: 3, all: pair, wall: 'dark', base: 2 },
  1107: { up: 5, side: 1, all: three, rows: [three, three, three, three, arches], wall: 'stone' }, 2011: { up: 11, side: 4, all: pair, rows: [show, show, arches], wall: 'buff', base: 2 },
  1391: { up: 15, side: 4, all: pair, piers: true, wall: 'tan', base: 1 }, 2304: { up: 7, side: 3, rows: [arch], wall: 'stone', crown: 'bracket' }, 15: { up: 5, side: 3, wall: 'stone', crown: 'corbel' },
  69: { up: 15, side: 4, all: three, piers: true, wall: 'brown', base: 2 },
  156: { up: 5, side: 3, wall: 'brown', heads: 'lintel', crown: 'corbel' }, 900073: { up: 4, side: 3, rows: ['show', 'one', 'one', 'arch'], wall: 'tan', crown: 'bracket', fe: [['side', 'm', 2]] }, // 3 and 5
  // W 37th, south side
  3390: { up: 4, side: 3, rows: [show], wall: 'darkred', heads: 'brick', crown: 'bracket', trim: BLACK, fe: [['side', 'm', 1]] },
  965: { up: 17, side: 7, all: pair, wall: 'tan', base: 1 },
  900078: { up: 3, side: 2, rows: [show], wall: 'white', crown: 'bracket', trim: BLACK }, 1432: { up: 3, side: 2, rows: [show], wall: 'white', crown: 'bracket', trim: BLACK }, // one front in two halves
  2010: { up: 12, side: 3, all: three, piers: true, wall: 'brown', base: 1 }, 533: { up: 9, side: 4, all: pair, rows: [arch, pair, pair, pair, pair, pair, pair, pair, arches], wall: 'stone', crown: 'bracket', tall: 1.8 },
  658: { up: 3, side: 3, rows: [show, show], wall: 'white', tall: 1.4, fe: [['side', 'm', 1]] }, 760: { up: 4, side: 3, rows: [show, arch, arch, arch], wall: 'dark', crown: 'bracket', trim: BLACK },
  2780: { up: 1, side: 3, all: show, wall: 'cream' }, 2039: { up: 11, side: 3, all: three, piers: true, wall: 'stone', base: 1 },
  1206: { up: 4, side: 2, rows: [show], wall: 'dark', tall: 1.6 }, 3075: { up: 3, side: 1, all: three, wall: 'cream' },
  1892: { up: 11, side: 3, all: pair, wall: 'stone', rows: [show], crown: 'corbel' }, 1817: { up: 9, side: 3, all: three, piers: true, wall: 'stone', crown: 'corbel' },
  900077: { up: 5, side: 2, all: three, piers: true, wall: 'dark', crown: 'corbel' }, 3592: { up: 5, side: 2, all: three, piers: true, wall: 'stone', crown: 'corbel' },
  // W 37th, north side
  1542: { up: 3, side: 2, wall: 'dark' }, 2943: { up: 4, side: 3, rows: [show, one, one, arch], wall: 'white', crown: 'bracket', trim: BLACK }, 2186: { up: 1, side: 5, wall: 'tan', tall: 1.4 },
  2741: { up: 17, side: 7, all: pair, piers: true, wall: 'dark', base: 1 }, 2944: { up: 4, side: 3, wall: 'dark', crown: 'bracket', trim: BLACK }, 1900: { up: 2, side: 1, all: three, wall: 'stone', crown: 'corbel' },
  1845: { up: 17, side: 5, all: pair, wall: 'dark', base: 2 }, 2464: { up: 11, side: 4, all: pair, piers: true, wall: 'brown', base: 2 }, 900079: { up: 5, side: 3, all: three, wall: 'stone' },
  3006: { up: 15, side: 7, all: pair, piers: true, wall: 'red', base: 2 }, 370: { up: 4, side: 1, all: three, wall: 'dark', base: 1 },
  1436: { up: 11, side: 5, all: pair, wall: 'stone', base: 2, crown: 'corbel' }, 2437: { up: 10, side: 4, all: pair, wall: 'stone', base: 1, crown: 'bracket', tall: 1.7 },
  // W 38th, south side
  248: { up: 3, side: 3, all: three, wall: 'darkred' }, 900082: { up: 4, side: 1, all: three, wall: 'brown', tall: 1.3 }, // 66 and 68-70
  2385: { up: 5, side: 3, all: three, piers: true, wall: 'tan' }, 2374: { up: 3, side: 1, all: three, wall: 'tan' }, 869: { up: 1, side: 1, all: three, wall: 'tan' },
  2487: { up: 11, side: 7, all: pair, piers: true, wall: 'brown', base: 1 }, 2878: { up: 11, side: 5, all: pair, wall: 'dark', crown: 'corbel' }, 1255: { up: 5, side: 1, all: three, wall: 'dark' }, 3015: { up: 4, side: 1, all: three, wall: 'dark' },
  369: { up: 5, side: 1, all: three, wall: 'stone' }, 900080: { up: 5, side: 2, all: three, piers: true, wall: 'brown' }, 900081: { up: 3, side: 1, all: three, wall: 'dark', crown: 'corbel' },
  2880: { up: 11, side: 3, all: pair, piers: true, wall: 'stone' }, 1343: { up: 5, side: 1, all: three, wall: 'stone', crown: 'bracket' }, 6: { up: 11, side: 4, all: pair, wall: 'stone', rows: [show] },
  2999: { up: 4, side: 3, rows: [show], wall: 'stone', crown: 'corbel' }, 1397: { up: 4, side: 3, wall: 'gray' }, 34: { c: 'D', up: 11, side: 7, all: pair, wall: 'stone', base: 2, crown: 'corbel' },
  // W 38th, north side
  671: { up: 11, side: 5, all: pair, wall: 'dark', base: 2 }, 265: { up: 11, side: 4, all: three, wall: 'stone' }, 96: { up: 3, side: 2, rows: [show], wall: 'white', heads: 'brick', crown: 'corbel' },
  1915: { up: 15, side: 4, all: pair, piers: true, wall: 'tan', base: 1 }, 900094: { up: 5, side: 3, all: three, piers: true, wall: 'stone' }, 900095: { up: 4, side: 1, all: three, wall: 'dark' },
  3194: { up: 11, side: 3, all: pair, piers: true, wall: 'stone', base: 1 }, 1219: { up: 4, side: 2, all: three, wall: 'white' }, 2913: { up: 15, side: 5, all: pair, piers: true, wall: 'buff', base: 2 },
  3942: { up: 4, side: 3, rows: [show], wall: 'cream' }, 900096: { up: 7, side: 1, all: three, wall: 'dark' }, 35: { up: 16, side: 5, wall: 'tan', crown: 'corbel' }, 900097: { up: 4, side: 1, all: three, piers: true, wall: 'stone', crown: 'corbel' },
  1662: { c: 'B', up: 11, side: 3, all: three, piers: true, wall: 'red', crown: 'corbel', tall: 2.2 }, // the Barbey Building: red brick and terra cotta; its scrolls, urns and arched parapet are not built
  143: { up: 4, side: 1, all: three, wall: 'white', tall: 1.3 },
  // W 39th, south side
  16: { up: 4, side: 3, wall: 'gray', crown: 'corbel' }, 4101: { up: 4, side: 2, all: three, piers: true, wall: 'gray', crown: 'corbel' }, 1057: { up: 4, side: 1, all: three, wall: 'stone' },
  2162: { up: 15, side: 3, all: pair, piers: true, wall: 'tan' }, 3044: { up: 3, side: 1, all: three, wall: 'dark' }, 2145: { up: 18, side: 8, all: pair, wall: 'dark', base: 1 },
  2522: { up: 4, side: 1, all: three, wall: 'tan' }, 2537: { up: 4, side: 1, all: three, wall: 'white' }, 900101: { up: 3, side: 1, all: three, wall: 'stone', crown: 'corbel' }, 2679: { up: 13, side: 4, all: pair, wall: 'stone', base: 1 },
  900100: { up: 4, side: 1, all: three, wall: 'stone', crown: 'bracket' }, 900098: { up: 4, side: 1, all: three, wall: 'dark' }, 900099: { up: 4, side: 1, all: three, wall: 'dark' }, 4058: { up: 4, side: 1, all: three, wall: 'brown', crown: 'corbel' },
  1073: { up: 1, side: 4, wall: 'cream' }, 1139: { up: 11, side: 4, all: pair, wall: 'brown', crown: 'corbel', base: 1 },
  // W 39th, north side
  652: { up: 15, side: 7, all: pair, piers: true, wall: 'tan', base: 2 }, 2515: { up: 4, side: 3, wall: 'stone' }, 655: { up: 0, wall: 'white' }, 585: { up: 4, side: 3, wall: 'dark' }, 700: { up: 4, side: 3, rows: [arch], wall: 'stone', crown: 'corbel' },
  998: { c: 'B', up: 11, side: 3, all: pair, rows: [arch, arch], wall: 'buff', base: 2, crown: 'corbel' }, // Haskins & Sells: white base with arches, blond brick
  3026: { up: 16, side: 9, all: pair, piers: true, wall: 'dark', base: 2, crown: 'bracket', trim: BROWN, tall: 1.8 }, 2227: { up: 4, side: 3, wall: 'tan' },
  820: { up: 5, side: 1, all: three, wall: 'tan' }, // its glass front may be of 1984: a plain loft front is my guess for 1974
  1304: { up: 15, side: 5, all: pair, piers: true, wall: 'tan', base: 1 }, 2023: { up: 11, side: 9, all: pair, wall: 'dark', base: 2 },
};
export const EAST_RECORDS: Record<number, Rec> = Object.fromEntries(Object.entries(T).map(([id, r]) => [id, { c: 'C', heads: 'lintel', crown: 'parapet', ...r }]));
/** in walking order, Sixth to Fifth; the corner houses on Fifth are exteriors 6's */
export const EAST_ROWS: Record<string, number[]> = {
  g_w35n_56: [667, 1967, 1229, 1367, 2355, 2575, 561, 2579, 448, 950, 1664, 1333],
  g_w36s_56: [3175, 2427, 548, 223, 900093, 2891, 2073, 900092, 900091, 900090, 2467, 786, 3178, 2879, 2055, 1261, 2143],
  g_w36n_56: [1302, 3391, 2708, 2860, 927, 717, 3032, 3128, 1107, 2011, 1391, 2304, 15, 69, 900073, 156],
  g_w37s_56: [3390, 965, 900078, 1432, 2010, 533, 658, 760, 2780, 2039, 1206, 3075, 1892, 1817, 900077, 3592],
  g_w37n_56: [1542, 2943, 2186, 2741, 2944, 1900, 1845, 2464, 900079, 3006, 370, 1436, 2437],
  g_w38s_56: [900082, 248, 2385, 2374, 869, 2487, 2878, 1255, 3015, 369, 900080, 900081, 2880, 1343, 6, 2999, 1397, 34],
  g_w38n_56: [671, 265, 96, 1915, 900094, 900095, 3194, 1219, 2913, 3942, 900096, 35, 900097, 1662, 143],
  g_w39s_56: [16, 4101, 1057, 2162, 3044, 2145, 2522, 2537, 900101, 2679, 900100, 900098, 900099, 4058, 1073, 1139],
  g_w39n_56: [652, 2515, 655, 585, 700, 998, 3026, 2227, 820, 1304, 2023],
};
