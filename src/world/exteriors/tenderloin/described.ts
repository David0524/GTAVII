/** What stands there by the 1980s city tax photographs, front by front (claude/building-research-74, docs/research/buildings/830 to 834; looked at, never copied): storeys, bays, window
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
  red: ['brick', [0.9, 0.84, 0.82]], redbrown: ['brick', [0.72, 0.72, 0.72]], brown: ['brick', [0.62, 0.7, 0.72]], dark: ['brick_soot', [0.72, 0.72, 0.74]], oxblood: ['brick', [0.66, 0.58, 0.56]],
  stone: ['limestone_smooth', [0.9, 0.9, 0.9]], graystone: ['limestone_smooth', [0.74, 0.75, 0.77]], creamstone: ['limestone_smooth', [0.94, 0.89, 0.79]], marble: ['limestone_smooth', [1.02, 1.02, 1.02]],
  granite: ['limestone_smooth', [0.55, 0.56, 0.58]], iron: ['paint', [0.4, 0.37, 0.3]], darkiron: ['paint', [0.095, 0.095, 0.095]], metal: ['paint', [0.33, 0.315, 0.29]], half: ['paint', [0.36, 0.3, 0.2]], brownstone: ['brownstone', [0.95, 0.92, 0.9]],
} satisfies Record<string, [MatKey, V3]>;
type Wall = keyof typeof WALLS;
const TRIM: Record<string, V3> = { dark: [0.085, 0.08, 0.075], redbrown: [0.17, 0.07, 0.05], red: [0.24, 0.05, 0.035], green: [0.08, 0.16, 0.1], light: [0.42, 0.4, 0.35], teal: [0.08, 0.19, 0.19], gray: [0.22, 0.22, 0.22] };
interface Storeys { k?: FloorKind; /** wall left between two openings (m) */ p?: number; wall?: Wall; sill?: number; head?: number; belt?: number }
export interface Described extends Storeys {
  /** storeys over the shops, bays on the widest front */ up: number; n?: number; wall: Wall;
  crown?: 'corbel' | 'bracket' | 'parapet'; trim?: keyof typeof TRIM; heads?: HeadStyle; /** stone of heads and sills over the kit's 22% */ stone?: number;
  /** bays with a fire escape on the first front; absent: none seen */ fe?: number[];
  /** storeys that differ, counted from the shops up (1 …) or from the top down (-1 …) */ at?: Record<number, Storeys>;
  /** unbroken piers between the bays */ piers?: Wall | true;
}
const LOFT = (n: number, up: number, wall: Wall, more: Partial<Described> = {}): Described => ({ up, n, wall, k: 'paired', p: 0.75, crown: 'corbel', heads: 'lintel', piers: true, ...more });
const BASE = (wall: Wall, from = 1, to = 2): Record<number, Storeys> => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, { wall, ...(i === to - from ? { belt: 0.42 } : {}) }]));
export const DESCRIBED: Record<number, Described> = {
  // W 28th to W 29th, Sixth to Fifth (block 830)
  835: { up: 4, n: 3, wall: 'tan', crown: 'parapet', heads: 'lintel', fe: [1] },
  563: { up: 4, n: 4, wall: 'metal', k: 'triple', p: 0.25, sill: 1.1, head: 0.45, crown: 'parapet', trim: 'dark', belt: 0.28 },
  598: { up: 3, n: 1, wall: 'brown', k: 'triple', p: 1.7, crown: 'bracket', trim: 'dark', heads: 'lintel', at: { 2: { k: 'arched', p: 3.1 }, 1: { wall: 'darkpaint', p: 1.0 } } },
  968: { up: 2, n: 2, wall: 'creamstone', k: 'triple', p: 1.3, crown: 'parapet', heads: 'frame', belt: 0.3, at: { [-1]: { k: 'paired', p: 2.2 } } },
  2713: { up: 4, n: 1, wall: 'iron', k: 'triple', p: 1.2, crown: 'bracket', trim: 'dark', belt: 0.3, at: { 1: { wall: 'darkpaint' } } },
  1053: { up: 4, n: 3, wall: 'darkpaint', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 1: { p: 0.45 } } },
  505: { up: 4, n: 3, wall: 'darkgreen', crown: 'bracket', trim: 'dark', heads: 'lintel', fe: [1], at: { 1: { p: 0.45 } } },
  1411: { up: 4, n: 3, wall: 'darkpaint', crown: 'corbel', heads: 'brick', fe: [0], at: { 1: { p: 0.5 } } },
  1402: { up: 4, n: 4, wall: 'graygreen', k: 'arched', p: 0.72, crown: 'parapet', heads: 'brick', fe: [2], at: { 1: { k: 'single' } } },
  2501: { up: 4, n: 3, wall: 'cream', crown: 'bracket', trim: 'dark', heads: 'hood', at: { 1: { wall: 'graypaint', k: 'single', p: 1.3, sill: 1.3, head: 1.1 } } },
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
  4356: { up: 3, n: 10, wall: 'tan', k: 'triple', p: 0.75, crown: 'parapet', piers: true },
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
  2407: { up: 11, n: 2, wall: 'buffgray', k: 'triple', p: 0.7, crown: 'corbel', heads: 'lintel' },
  2989: { up: 1, n: 3, wall: 'half', crown: 'parapet', trim: 'dark' }, 499: { up: 2, n: 1, wall: 'half', k: 'triple', p: 2.0, crown: 'parapet', trim: 'dark' },
  2449: { up: 3, n: 5, wall: 'tan', crown: 'parapet', heads: 'brick', at: { 1: { k: 'arched' } } },
  3127: { up: 3, n: 3, wall: 'redbrown', crown: 'bracket', trim: 'dark', heads: 'lintel' },
  553: { up: 3, n: 1, wall: 'dark', k: 'triple', p: 1.1, sill: 0.55, crown: 'bracket', trim: 'dark' },
  // W 31st to W 32nd (block 833)
  2295: { up: 3, n: 7, wall: 'cream', p: 1.7, crown: 'corbel', heads: 'lintel', at: { 1: { k: 'triple', p: 0.5 } } },
  954: { up: 3, n: 1, wall: 'graypaint', k: 'triple', p: 1.6, crown: 'parapet' },
  919: LOFT(4, 16, 'buffgray', { k: 'single', p: 1.7, piers: undefined, at: { 2: { belt: 0.42 }, 8: { belt: 0.36 }, [-2]: { belt: 0.36 } } }),
  1515: { up: 10, n: 2, wall: 'graystone', k: 'triple', p: 0.75, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 }, [-2]: { k: 'arched', p: 1.5, belt: 0.36 } } }, 1564: { up: 9, n: 2, wall: 'graystone', k: 'triple', p: 0.75, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 }, [-2]: { k: 'arched', p: 1.7, belt: 0.36 } } },
  938: { up: 11, n: 2, wall: 'stone', k: 'triple', p: 1.3, crown: 'corbel', piers: true, at: { 1: { wall: 'darkiron', belt: 0.42 } } },
  1226: { up: 4, n: 3, wall: 'oxblood', k: 'arched', crown: 'bracket', trim: 'dark', heads: 'brick', at: { 1: { k: 'triple', p: 0.35 }, 2: { k: 'triple', p: 0.35, belt: 0.28 } } },
  2432: LOFT(4, 8, 'red', { k: 'single', p: 2.1, heads: 'frame', stone: 1.9, piers: undefined, at: BASE('stone') }),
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
  1361: { up: 9, n: 5, wall: 'creamstone', k: 'triple', p: 0.7, crown: 'corbel', piers: true, at: { 1: { belt: 0.42 }, [-1]: { k: 'arched', p: 1.6 } } },
  1215: { up: 6, n: 11, wall: 'stone', p: 1.45, crown: 'parapet', heads: 'lintel', at: { 1: { belt: 0.4 } } },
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
  2808: LOFT(11, 11, 'creamstone', { k: 'single', p: 1.8, piers: undefined, at: { 2: { belt: 0.42 } } }),
};

/** puts the description over the row kit's guess: the storeys above the shop, bays, crown and colors; the shop storey, its doors and bays stay */
export function describe(spec: BuildingSpec, id: number): boolean {
  const D = DESCRIBED[id]; if (!D) return false;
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
  spec.faces.forEach((f, i) => { f.bay = bay; if (f.shopBay === undefined && !f.shopEdges) f.shopBay = 3.7; if (D.fe && i === 0) f.fireEscape = { bays: D.fe, fromFloor: 1 }; else delete f.fireEscape; });
  const rest = spec.roofH - shop.h - spec.cornice.h, w0 = Array.from({ length: D.up }, (_, i) => (D.up > 6 ? 1 : 1.1 - (0.18 * i) / Math.max(1, D.up - 1))), sum = w0.reduce((a, b) => a + b, 0);
  spec.floors = [shop, ...w0.map((q, i): FloorSpec => {
    const h = +((rest * q) / sum).toFixed(3), s: Storeys = { ...D, ...(D.at?.[i + 1] ?? D.at?.[i - D.up]) }, kind = s.k ?? 'single', b = least, narrow = kind === 'single' || kind === 'arched' ? 1.35 : 0.6;
    const p = Math.min(s.p ?? Math.max(narrow, b - 1.1), b - 0.9), open = b - p, [mat] = WALLS[s.wall ?? D.wall], w = kind === 'triple' ? (open - 0.24) / 3 : kind === 'paired' ? (open - 0.42) / 2 : open;
    const sill = Math.min(s.sill ?? (kind === 'triple' ? 0.8 : 0.72), h * 0.4), head = Math.max(sill + 0.8, h - Math.min(s.head ?? (kind === 'arched' ? 0.45 : kind === 'triple' ? 0.55 : 0.7), h * 0.35));
    return { kind, h, mat, trim: mat === 'paint' ? 'paint' : 'stone', w: +w.toFixed(3), sill: +sill.toFixed(3), head: +head.toFixed(3), surround: kind !== 'triple' && mat !== 'paint', courseAbove: s.belt };
  })];
  spec.piers = D.piers ? { fromFloor: 1, toFloor: D.up, mat: D.piers === true ? WALL : WALLS[D.piers][0], w: Math.min(0.55, (D.p ?? 0.7) * 0.75), proj: 0.12 } : undefined;
  return true;
}
