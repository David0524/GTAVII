/**
 * Ninth and Eighth Avenue and their corners as they stood, house by house, from building research 2's records (docs/research/buildings/736, 737, 759 to 763 and 785 to 789 on
 * claude/building-research-74-west: city tax photographs of 1983 to 1988 and the National Register form of the Paddy's Market district). They replace
 * the row kit's guess for storeys, bays, wall, window heads, cornice and fire escapes. Shops and signs are not from there. Brick and
 * trim colors: photographs of today in the same form (its pages 67 to 81); a painted wall is as seen in the 1980s and may be later than 1974. `c`: how sure the record is (B a dated description and a photograph, C a 1980s photograph or the form alone).
 */
import type { BuildingSpec, FaceSpec, HeadStyle } from '../facade';
import type { MatKey } from '../kit';
import { PAINT } from '../rowKit';
import { EAST_RECORDS } from './east';
import { RESEARCHED } from './researched';

type V3 = [number, number, number];
/** where on the front, by compass: the end a run of windows touches, or 'm' its middle; a number is the share of the front from its north or west end */
type At = 'n' | 's' | 'e' | 'w' | 'm' | number;
export interface Rec {
  c: 'B' | 'C' | 'D'; /** storeys over the shop */ up: number; /** windows across on the avenue and on the side street */ ave?: number; side?: number;
  wall: 'red' | 'darkred' | 'dark' | 'tan' | 'cream' | 'white' | 'gray' | 'pink' | 'brownstone' | 'brown' | 'stone' | 'buff' | 'black'; heads: HeadStyle; crown: 'bracket' | 'corbel' | 'parapet';
  /** lintels, sills and bands, as a multiplier on the kit's gray stone */ stone?: V3; /** the cornice's paint and height, if it stood out */ trim?: V3; tall?: number; /** stone bands at the lower floors */ bands?: boolean; /** window width, m */ w?: number; /** floors that differ, from the first over the shops up: a sheet of showroom glass, a pair, a round arch (absent: one window a bay) */ rows?: ('show' | 'pair' | 'arch' | 'one' | /** three sashes on slim mullions */ 'three' | /** a pair under round heads */ 'arches')[]; /** only while the map's house is no higher than this (m): the record's storeys do not fit the map's older height */ max?: number; /** … or not until it is at least this high */ min?: number; /** the kind of window on every floor `rows` does not name */ all?: 'three' | 'pair' | 'show'; /** this many floors over the shops in smooth stone */ base?: number; /** brick or stone piers without a break up the front */ piers?: boolean; /** a slate roof storey with dormers, m high */ mansard?: number;
  /** no shops at the sidewalk: the ground floor like the floors over it */ noShops?: boolean; /** fire escapes: which street, where, how many windows wide */ fe?: ['ave' | 'side', At, number][];
}
const WALLS: Record<Rec['wall'], [MatKey, V3 | null]> = { red: ['brick', [1, 1, 1]], darkred: ['brick', [0.76, 0.68, 0.7]], dark: ['brick_soot', null], tan: ['brick_paint', [2.6, 1.8, 1.55]], cream: ['brick_paint', PAINT[0]], white: ['brick_paint', PAINT[4]], gray: ['brick_paint', [PAINT[2][0] * 1.1, PAINT[2][1], PAINT[2][2] * 0.84]], pink: ['brick_paint', [3.6, 2.2, 2.1]], brownstone: ['brownstone', [1, 1, 1]], brown: ['brick', [0.55, 0.62, 0.76]], stone: ['limestone_smooth', null], buff: ['terracotta_buff', [0.74, 0.65, 0.55]], /* old black and dark gray house paint */ black: ['brick_paint', [0.62, 0.56, 0.72]] };
/** sooted stone and lime of different years, so that no two neighbors match */
const STONES: V3[] = [[0.88, 0.85, 0.8], [0.66, 0.66, 0.68], [0.8, 0.72, 0.6], [0.92, 0.9, 0.87], [0.62, 0.57, 0.5]];
const BLACK: V3 = [0.035, 0.034, 0.033], GREEN: V3 = [0.07, 0.11, 0.085];
export const HAND_RECORDS: Record<number, Rec> = {
  ...EAST_RECORDS,
  // block 761, east side, W 37th to W 38th (the roof chase)
  863: { c: 'C', stone: [0.62, 0.42, 0.32], up: 4, ave: 4, side: 7, wall: 'red', heads: 'hood', crown: 'bracket', trim: [0.13, 0.085, 0.06], bands: true, fe: [['ave', 'm', 2], ['side', 0.66, 1]] },
  2889: { c: 'C', stone: [0.62, 0.42, 0.32], up: 4, ave: 4, wall: 'red', heads: 'hood', crown: 'bracket', trim: [0.2, 0.22, 0.19], bands: true, fe: [['ave', 'm', 2]] },
  4017: { c: 'B', stone: [0.7, 0.45, 0.38], up: 4, ave: 4, wall: 'cream', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'm', 2]] },
  22: { c: 'B', stone: [0.7, 0.45, 0.38], up: 4, ave: 8, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 0.25, 2], ['ave', 0.75, 2]] }, // 492 and 494, twins under one id
  2994: { c: 'B', up: 4, ave: 4, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: GREEN, tall: 1.5, fe: [['ave', 'm', 2]] },
  3804: { c: 'B', up: 4, ave: 4, side: 14, wall: 'gray', heads: 'hood', crown: 'bracket', fe: [['side', 0.18, 2], ['side', 0.5, 2], ['side', 0.82, 2]] },
  // block 759, W 35th to W 36th
  2649: { c: 'C', stone: [1.5, 1.35, 1.05], up: 4, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: GREEN, fe: [['ave', 'n', 2]] },
  1888: { c: 'C', stone: [1.5, 1.35, 1.05], up: 4, ave: 4, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: GREEN, tall: 1.4, fe: [['ave', 'm', 2]] },
  3182: { c: 'C', stone: [1.5, 1.35, 1.05], up: 4, ave: 4, wall: 'darkred', heads: 'hood', crown: 'bracket', trim: GREEN, tall: 1.4, fe: [['ave', 'm', 2]] },
  1799: { c: 'C', up: 3, ave: 3, wall: 'white', heads: 'lintel', crown: 'bracket', trim: [0.13, 0.085, 0.06] },
  1088: { c: 'C', stone: [1.5, 1.35, 1.05], up: 4, ave: 4, wall: 'darkred', heads: 'brick', crown: 'corbel' },
  2292: { c: 'C', up: 4, ave: 4, side: 7, wall: 'tan', heads: 'lintel', crown: 'corbel', fe: [['ave', 's', 1]] },
  2782: { c: 'C', up: 4, side: 4, wall: 'brownstone', heads: 'hood', crown: 'bracket', tall: 1.4, fe: [['side', 'm', 2]] },
  23: { c: 'C', up: 4, side: 3, wall: 'red', heads: 'brick', crown: 'corbel', fe: [['side', 'e', 1]] },
  // block 760, W 36th to W 37th
  161: { c: 'C', up: 3, ave: 3, wall: 'white', heads: 'brick', crown: 'bracket', trim: [0.42, 0.37, 0.28], fe: [['ave', 's', 2]] },
  1011: { c: 'C', up: 4, ave: 4, wall: 'gray', heads: 'brick', crown: 'parapet', fe: [['ave', 'm', 2]] },
  136: { c: 'C', up: 1, ave: 4, wall: 'tan', heads: 'brick', crown: 'parapet' },
  1554: { c: 'C', up: 2, ave: 3, wall: 'red', heads: 'lintel', crown: 'bracket', trim: [0.5, 0.48, 0.43] },
  1420: { c: 'C', up: 3, side: 2, wall: 'white', heads: 'lintel', crown: 'parapet', w: 4.2 },
  1220: { c: 'C', up: 2, side: 1, wall: 'white', heads: 'lintel', crown: 'parapet', w: 3.4, fe: [['side', 'm', 1]] },
  837: { c: 'C', up: 3, side: 3, wall: 'red', heads: 'lintel', crown: 'bracket', fe: [['side', 'e', 2]] },
  // block 762, W 38th to W 39th
  2164: { c: 'C', up: 5, ave: 4, wall: 'dark', heads: 'hood', crown: 'bracket', trim: BLACK, tall: 1.5, fe: [['ave', 'm', 2]] },
  3125: { c: 'C', up: 3, ave: 3, wall: 'red', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'n', 2]] },
  2114: { c: 'C', up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'n', 2]] },
  1461: { c: 'C', up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'n', 2]] },
  1293: { c: 'C', up: 3, side: 3, wall: 'cream', heads: 'lintel', crown: 'bracket' },
  1695: { c: 'C', up: 1, side: 3, wall: 'red', heads: 'lintel', crown: 'parapet' },
  // block 763, W 39th to W 40th
  1159: { c: 'C', up: 3, ave: 3, side: 2, wall: 'white', heads: 'lintel', crown: 'bracket', fe: [['ave', 'n', 1]] },
  1033: { c: 'C', up: 3, ave: 3, wall: 'cream', heads: 'lintel', crown: 'bracket', fe: [['ave', 's', 1]] },
  1981: { c: 'C', up: 3, ave: 3, wall: 'cream', heads: 'lintel', crown: 'bracket', fe: [['ave', 'n', 1]] },
  2061: { c: 'C', up: 3, ave: 3, wall: 'white', heads: 'lintel', crown: 'bracket', fe: [['ave', 's', 1]] },
  3078: { c: 'C', up: 4, ave: 4, wall: 'red', heads: 'lintel', crown: 'bracket', fe: [['ave', 'm', 2]] },
  975: { c: 'C', up: 4, ave: 4, wall: 'pink', heads: 'lintel', crown: 'bracket', fe: [['ave', 'm', 2]] },
  1072: { c: 'C', up: 4, ave: 4, wall: 'cream', heads: 'lintel', crown: 'bracket', fe: [['ave', 'm', 2]] },
  // Eighth Avenue, W 35th to W 40th (blocks 760 to 763 and 785 to 789)
  2794: { c: 'C', up: 5, ave: 2, side: 8, wall: 'white', heads: 'lintel', crown: 'parapet', rows: ['show', 'show', 'pair', 'pair', 'pair'] },
  2492: { c: 'C', up: 5, ave: 3, side: 10, wall: 'white', heads: 'lintel', crown: 'bracket', trim: BLACK, tall: 1.4, rows: ['show', 'one', 'arch', 'one', 'arch'] },
  1443: { c: 'C', up: 2, ave: 2, side: 9, wall: 'tan', heads: 'lintel', crown: 'bracket', trim: BLACK, tall: 1.5 },
  1344: { c: 'C', up: 1, ave: 9, side: 9, wall: 'dark', heads: 'lintel', crown: 'parapet', rows: ['show'] },
  2631: { c: 'C', up: 0, wall: 'white', heads: 'lintel', crown: 'parapet' },
  2653: { c: 'C', up: 1, ave: 5, side: 8, wall: 'cream', heads: 'lintel', crown: 'parapet', rows: ['show'] },
  1497: { c: 'C', up: 2, ave: 2, side: 6, wall: 'white', heads: 'frame', crown: 'parapet', rows: ['pair', 'pair'] },
  2770: { c: 'C', up: 0, wall: 'dark', heads: 'lintel', crown: 'parapet' },
  497: { c: 'C', up: 4, ave: 4, wall: 'cream', heads: 'lintel', crown: 'bracket', fe: [['ave', 'm', 2]] },
  3021: { c: 'C', up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'parapet', stone: [1.4, 1.35, 1.25] },
  1711: { c: 'C', up: 4, ave: 3, side: 6, wall: 'red', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'm', 1], ['side', 'm', 1]] },
  // houses the map got from the records (engine 9.4.6)
  920011: { c: 'C', up: 1, side: 8, wall: 'gray', heads: 'lintel', crown: 'parapet' }, // a garage
  920012: { c: 'C', up: 2, side: 7, wall: 'dark', heads: 'frame', crown: 'parapet', rows: ['arch', 'arch'], noShops: true }, // Christ Church's buildings of 1904: only the outline of what stood there, its aisle, spires and tower are not built
  // engine's houses of the third batch (9.5.0)
  1424: { c: 'B', stone: [0.7, 0.45, 0.38], up: 3, ave: 3, side: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 's', 1]] },
  940061: { c: 'B', stone: [0.7, 0.45, 0.38], up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'm', 2]] },
  2799: { c: 'B', stone: [1.5, 1.35, 1.05], up: 4, ave: 4, wall: 'red', heads: 'lintel', crown: 'bracket', trim: GREEN, tall: 1.4, bands: true, fe: [['ave', 'm', 2]] },
  940062: { c: 'B', stone: [1.3, 1.15, 0.9], up: 5, ave: 4, wall: 'tan', heads: 'hood', crown: 'bracket', trim: [0.13, 0.085, 0.06], tall: 1.5, bands: true, rows: ['one', 'one', 'arch', 'one', 'one'], fe: [['ave', 'm', 2]] },
  2013: { c: 'C', up: 3, ave: 3, side: 3, wall: 'dark', heads: 'lintel', crown: 'bracket', trim: BLACK },
  920013: { c: 'C', up: 3, side: 2, wall: 'tan', heads: 'lintel', crown: 'parapet', w: 4.6 }, 920127: { c: 'C', up: 5, side: 4, wall: 'white', heads: 'lintel', crown: 'bracket', trim: BLACK, w: 1.7 }, 920128: { c: 'C', up: 1, side: 1, wall: 'tan', heads: 'lintel', crown: 'parapet', w: 3.6 },
  920120: { c: 'C', up: 3, ave: 3, wall: 'cream', heads: 'lintel', crown: 'corbel', w: 3 },
  920014: { c: 'C', up: 3, side: 3, wall: 'cream', heads: 'lintel', crown: 'parapet' },
  920015: { c: 'C', up: 5, side: 6, wall: 'red', heads: 'lintel', crown: 'parapet' },
  920017: { c: 'C', up: 4, side: 3, wall: 'dark', heads: 'lintel', crown: 'bracket', fe: [['side', 'm', 1]] },
  // west side of Ninth, W 38th to W 39th (block 736): 507 and 509 are twins; 511 to 517 four low houses in two ids, waiting for the map's height
  1125: { c: 'C', stone: [0.62, 0.42, 0.32], up: 4, ave: 3, side: 8, wall: 'darkred', heads: 'hood', crown: 'bracket', trim: BLACK, tall: 1.3, bands: true, fe: [['side', 'm', 2]] },
  2712: { c: 'C', stone: [0.62, 0.42, 0.32], up: 4, ave: 3, wall: 'darkred', heads: 'hood', crown: 'bracket', trim: BLACK, tall: 1.3, bands: true },
  3443: { c: 'C', max: 14, up: 2, ave: 6, wall: 'tan', heads: 'lintel', crown: 'bracket', trim: BLACK },
  3442: { c: 'C', max: 14, up: 2, ave: 6, side: 4, wall: 'pink', heads: 'hood', crown: 'bracket', trim: BLACK, stone: [0.62, 0.42, 0.32] },
  // fronts whose 1980s look is newer than 1974, or proven by older street views (research 2, FRONTS_AFTER_1974.md)
  2331: { c: 'C', up: 3, side: 1, wall: 'tan', heads: 'lintel', crown: 'parapet', tall: 2.2, rows: ['three', 'three', 'three'] }, // the 1920s front; the glass one is of 1985
  960: { c: 'C', up: 2, ave: 3, wall: 'cream', heads: 'lintel', crown: 'parapet' }, // the 1929 house, guessed on to 1974: its white panels are of 1976
  545: { c: 'C', up: 2, ave: 2, side: 7, all: 'show', wall: 'cream', heads: 'lintel', crown: 'parapet' }, // window strips between pale bands, by look of the 1940s to 60s
  1770: { c: 'B', up: 5, ave: 5, wall: 'cream', heads: 'lintel', crown: 'corbel', bands: true },
  2547: { c: 'B', stone: [1.3, 1.15, 0.9], up: 7, side: 3, wall: 'dark', heads: 'lintel', crown: 'bracket', tall: 1.4, bands: true, rows: ['show', 'three', 'pair', 'three', 'pair', 'three', 'pair'] }, // dark in the 1920s, pale in the 1980s: 1974 is a choice
  2763: { c: 'B', stone: [1.3, 1.15, 0.9], up: 2, side: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, tall: 1.4, rows: ['arch', 'arches'], bands: true }, // the same choice of color
  1228: { c: 'B', up: 4, side: 3, wall: 'cream', heads: 'lintel', crown: 'bracket', rows: ['one', 'one', 'one', 'arch'], fe: [['side', 'w', 1]] },
  748: { c: 'C', up: 5, side: 3, wall: 'gray', heads: 'lintel', crown: 'bracket' }, 1062: { c: 'C', up: 5, side: 3, wall: 'gray', heads: 'lintel', crown: 'bracket', fe: [['side', 'm', 2]] }, 766: { c: 'C', up: 5, side: 3, wall: 'gray', heads: 'lintel', crown: 'bracket', fe: [['side', 'm', 2]] }, // (their cornices may have gone only in 1987)
  3529: { c: 'B', max: 22, stone: [0.62, 0.42, 0.32], up: 4, side: 7, wall: 'white', heads: 'hood', crown: 'bracket', trim: GREEN, fe: [['side', 'w', 2]] },
  390: { c: 'C', max: 22, up: 4, side: 4, wall: 'red', heads: 'brick', crown: 'bracket', trim: BLACK },
  2654: { c: 'C', up: 4, side: 4, wall: 'darkred', heads: 'hood', crown: 'bracket', trim: BLACK, fe: [['side', 'm', 2]] }, 1427: { c: 'C', up: 4, side: 4, wall: 'red', heads: 'hood', crown: 'bracket', trim: BLACK, fe: [['side', 'm', 2]] },
  920157: { c: 'C', up: 0, wall: 'tan', heads: 'lintel', crown: 'parapet' }, // one storey under a sloping shingle roof (index.ts); whether it stood by summer 1974 is open
  521: { c: 'C', max: 20, up: 4, side: 9, wall: 'tan', heads: 'lintel', crown: 'parapet' }, // 301-311 W 37th: about half as high as its neighbor in 1966 and the 1980s
  268: { c: 'C', max: 8, up: 0, wall: 'red', heads: 'lintel', crown: 'parapet' }, // the carriers' garage of the story, one storey; here stood a fenced plant yard in 1977
  1122: { c: 'C', stone: [1.2, 1.12, 0.95], up: 3, ave: 12, side: 14, wall: 'brown', heads: 'lintel', crown: 'bracket', trim: [0.13, 0.085, 0.06], tall: 1.4 }, // 541 to 547 Ninth: four houses under one wooden cornice (National Register form)
  3941: { c: 'C', up: 4, ave: 3, rows: ['show', 'arch', 'arch', 'one'], wall: 'cream', heads: 'hood', crown: 'parapet' }, 900104: { c: 'C', up: 3, ave: 3, rows: ['show'], wall: 'cream', heads: 'lintel', crown: 'bracket' }, // 1052 and 1050 Sixth
  // 310 to 328 W 38th: one long low garage of dark brick, a part of it painted white
  3925: { c: 'C', max: 12, up: 1, side: 8, wall: 'dark', heads: 'lintel', crown: 'parapet', w: 1.7 }, 3926: { c: 'C', max: 12, up: 1, side: 2, wall: 'white', heads: 'lintel', crown: 'parapet', w: 1.7 },
  // blocks 736 and 737, the west side
  2985: { c: 'C', up: 4, side: 3, wall: 'dark', heads: 'lintel', crown: 'parapet' },
  879: { c: 'C', up: 3, ave: 4, side: 11, wall: 'tan', heads: 'lintel', crown: 'bracket', trim: [0.13, 0.085, 0.06], fe: [['side', 'w', 1]] },
  157: { c: 'C', up: 4, ave: 3, wall: 'tan', heads: 'hood', crown: 'bracket' },
  1751: { c: 'C', up: 3, ave: 4, wall: 'tan', heads: 'hood', crown: 'bracket', fe: [['ave', 'm', 2]] },
  2567: { c: 'C', up: 3, ave: 3, wall: 'tan', heads: 'lintel', crown: 'bracket', fe: [['ave', 'n', 1]] },
  1091: { c: 'B', stone: [1.6, 1.55, 1.45], up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 'n', 1]] },
  763: { c: 'B', stone: [1.6, 1.55, 1.45], up: 3, ave: 3, wall: 'darkred', heads: 'hood', crown: 'bracket', trim: BLACK, fe: [['ave', 's', 2]] },
  3123: { c: 'B', stone: [1.6, 1.55, 1.45], up: 3, ave: 3, wall: 'darkred', heads: 'brick', crown: 'bracket', trim: BLACK, fe: [['ave', 's', 2]] },
  1953: { c: 'B', up: 3, ave: 3, wall: 'darkred', heads: 'lintel', crown: 'bracket', trim: BLACK, fe: [['ave', 's', 2]] },
  1415: { c: 'B', up: 3, ave: 3, wall: 'red', heads: 'lintel', crown: 'bracket' },
  792: { c: 'C', up: 4, side: 8, wall: 'red', heads: 'lintel', crown: 'bracket', fe: [['side', 0.25, 2], ['side', 0.75, 2]] },
};

/** by hand first; the rest from research's table (researched.ts) */
export const RECORDS: Record<number, Rec> = { ...RESEARCHED, ...HAND_RECORDS };
/** the row kit's house, set right by its record. Doors, shops and lot walls stay as they are */
export function byRecord(s: BuildingSpec): BuildingSpec {
  const r = RECORDS[s.gameId]; if (!r || (r.max && s.roofH > r.max) || (r.min && s.roofH < r.min)) return s;
  const [mat, tone0] = WALLS[r.wall], v = r.all || r.base || r.wall === 'stone' ? 0.9 + ((s.gameId * 53) % 21) / 100 : 1, tone = tone0 && (tone0.map((q) => q * v) as V3), base = r.base ?? 0, ch0 = r.tall ?? (r.crown === 'parapet' ? 0.8 : 1.05), total = s.roofH - (r.mansard ?? 0), ch = r.up ? ch0 : Math.max(0.8, total - 4.1), shop = Math.max(3.5, Math.min(r.up > 7 ? 5.2 : r.up > 2 ? 4.4 : 4.8, total - ch - r.up * 2.85)), rest = total - ch - shop;
  const share = Array.from({ length: r.up }, (_, i) => 1.08 - (r.up > 1 ? (0.16 * i) / (r.up - 1) : 0.08)), sum = share.reduce((a, b) => a + b, 0), way = (f: FaceSpec): 'ave' | 'side' => (Math.abs(f.b[1] - f.a[1]) > Math.abs(f.b[0] - f.a[0]) ? 'ave' : 'side');
  // (the record counts the longest wall on a street; a shorter one round a corner takes its share)
  const longest = { ave: 0, side: 0 }; for (const f of s.faces) longest[way(f)] = Math.max(longest[way(f)], Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]));
  const faces = s.faces.map((f): FaceSpec => {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), k = way(f), all = r[k], n = L < 4.5 || all === undefined ? undefined : Math.max(1, Math.round((all * L) / longest[k])), q: FaceSpec = { ...f, fireEscape: undefined }; if (!n) return n === undefined && L > 4.5 && r[k] === undefined ? { ...f, fireEscape: undefined } : q;
    const margin = Math.min(0.45, L * 0.05); q.margin = margin; q.bay = (L - 2 * margin) / n;
    const fe = (r.fe ?? []).filter((e) => e[0] === k); if (!fe.length) return q; const span = fe[0][2], up = k === 'ave' ? f.b[1] < f.a[1] : f.b[0] < f.a[0]; // `up`: s runs toward north or west
    const bays = fe.map(([, at]) => { const g = at === 'n' || at === 'w' ? 0 : at === 's' || at === 'e' ? 1 : at === 'm' ? 0.5 : at, c = up ? 1 - g : g; return Math.max(0, Math.min(n - span, Math.round(typeof at === 'number' || at === 'm' ? c * n - span / 2 : c * (n - span)))); });
    return { ...q, fireEscape: { bays, fromFloor: 1, span, fall: s.gameId === 2994 ? 1 : -1 } }; // (straight stairs, all falling one way: 496's to the other side)
  });
  const narrowest = Math.min(...faces.filter((f) => f.kind === 'street').map((f) => { const span = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) - 2 * (f.margin ?? 0.8), b = f.bay ?? 3; return Math.min(b, span / Math.max(1, Math.round(span / b))); /* (as the kit rounds them) */ }));
  const floors: BuildingSpec['floors'] = [{ ...s.floors[0], h: +shop.toFixed(3) }, ...share.map((q, i) => { const h = +((rest * q) / sum).toFixed(3); const row = r.rows?.[i] ?? r.all ?? 'one', wide = row === 'show' || row === 'three'; return { kind: row === 'three' ? 'triple' as const : row === 'arches' ? 'paired' as const : row === 'pair' ? 'paired' as const : row === 'arch' ? 'arched' as const : 'single' as const, h, mat: i < base ? 'limestone_smooth' as const : mat, trim: mat === 'limestone_smooth' || i < base ? 'limestone_smooth' as const : 'stone' as const, ...(row === 'arches' ? { arch: true } : {}), w: r.w ?? (row === 'three' ? (narrowest - (r.piers ? 0.85 : 0.5) - 0.24) / 3 /* (the kit takes one sash's width) */ : wide ? narrowest - (r.piers ? 0.85 : 0.4) : row === 'pair' || row === 'arches' ? Math.min(1.2, narrowest / 2 - 0.45) : row === 'arch' ? Math.min(1.5, narrowest - 0.7) : Math.min(1.0, narrowest - 0.62)), sill: Math.min(0.72, h * 0.25), head: +(h - Math.min(0.55, h * 0.18)).toFixed(3), surround: r.up < 8, courseAbove: (r.bands && i < 2) || (base && i === base - 1) || (r.up > 7 && i === r.up - 2) ? 0.24 : undefined }; })];
  if (r.noShops) floors[0] = { ...floors[1], h: floors[0].h, head: floors[0].h - 0.9, sill: 1.4 };
  const tint = { ...s.tint, iron: ([[1.5, 1.2, 1.02], [1.15, 1.12, 1.1], [1.25, 1.35, 1.2]] as V3[])[s.gameId % 3], /* the escapes: rust through black paint, gray, an old green */ ...(tone ? { [mat]: tone } : {}), ...(base || r.wall === 'stone' ? { limestone_smooth: STONES[(s.gameId * 7) % STONES.length] } : {}), ...(r.trim ? { paint: r.trim } : {}), ...(r.stone ? { stone: r.stone } : {}) }, own: MatKey = mat === 'brick_paint' || mat === 'limestone_smooth' || mat === 'terracotta_buff' ? mat : 'brick';
  return { ...s, floors, faces, tint, heads: r.heads, crown: r.crown, cornice: { h: ch, proj: r.crown === 'parapet' ? 0.1 : 0.7, corbel: own, frieze: own }, piers: r.piers ? { fromFloor: 1 + base, toFloor: r.up, mat, w: 0.5, proj: 0.14 } : undefined, reveal: 0.2, ...(r.mansard ? { mansard: { h: r.mansard, inset: 1.1, dormers: true } } : {}) };
}
