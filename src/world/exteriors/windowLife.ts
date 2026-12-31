/** Who is behind the windows above the shops: every one decided from the building, its use, the storey and the column, always the same, never a pattern one can spot. People come in
 *  groups, so windows do too: an office firm hangs one make of blind across its rooms and leaves them at odd heights, a factory floor paints its lower panes, a hotel gives each room the same
 *  shade, a tenement flat hangs what it owns. Pure data; facade.ts draws it (`opening`), nodes.ts reads the packed numbers. How often each thing occurs is judged by eye, not counted. */
export type WindowUse = 'loft' | 'office' | 'hotel' | 'tenement';
/** what hangs behind the glass, or covers it */
export const COVER = { bare: 0, shade: 1, venetian: 2, drapes: 3, cafe: 4, net: 5, paper: 6, paint: 7, board: 8 } as const;
/** the sash: one over one, two over two, six over six, an aluminum replacement (big light over a hopper), a steel factory grid, one plain light */
export const FORM = { one: 0, two: 1, six: 2, aluminum: 3, steel: 4, plate: 5 } as const;
/** sash paint, by drawn reflectance (nodes.ts has the same eight): cream, brown, bottle green, black, dirty white, gray, oxblood, bare aluminum */
export const SASH_PAINT: [number, number, number][] = [[0.38, 0.35, 0.29], [0.12, 0.085, 0.06], [0.07, 0.1, 0.075], [0.04, 0.04, 0.042], [0.46, 0.45, 0.41], [0.22, 0.225, 0.23], [0.17, 0.06, 0.045], [0.44, 0.45, 0.46]];
export interface WindowLife {
  cover: number; /** 0 to 7: cream, dirty white, faded green, tobacco, gray, yellowed, blue, red-brown */ color: number; /** how far a shade is drawn, 0 up to 1 at the sill */ drop: number;
  form: number; paint: number; /** the lower sash pushed up, in sevenths of 46% of the height */ raise: number;
  ac: boolean; /** rust under the cabinet or the sill */ rust: boolean; plant: boolean; /** the opening bricked up */ brick: boolean; /** newer brick under the sill */ patch: boolean;
}
const hash = (...v: number[]): number => { let h = 0x811c9dc5; for (const q of v) { h = Math.imul(h ^ (q | 0), 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const idOf = (s: string): number => Array.from(s).reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193), 0x811c9dc5) | 0;
const from = <T,>(r: number, list: [T, number][]): T => { let q = r * list.reduce((a, b) => a + b[1], 0); for (const [v, w] of list) if ((q -= w) < 0) return v; return list[list.length - 1][0]; };

/** a guess where a building doesn't say (BuildingSpec.use) */
export function useOf(name: string, storeys: number, pieces?: string): WindowUse {
  if (/hotel|rooms|house of/i.test(name)) return 'hotel'; if (/loft|castiron|garment|factory|warehouse|printing/i.test(name)) return 'loft';
  if (/tenement|rowhouse|flats|apartment/i.test(name)) return 'tenement'; if (/tower|slab|bank|building|taxpayer/i.test(name)) return 'office';
  return storeys > 6 || pieces === 'corbel' ? 'office' : 'tenement';
}

export function windowLife(part: string, use: WindowUse, floor: number, col: number): WindowLife {
  const id = idOf(part), B = (k: number) => hash(id, 7001, k), W = (k: number) => hash(id, floor, col, k);
  // the tenancy: how many windows in a row belong together, and where the groups start on this floor (different on each)
  const span = use === 'tenement' ? 2 : use === 'hotel' ? 1 : use === 'office' ? 2 + Math.floor(hash(id, floor, 11) * 5) : 3 + Math.floor(hash(id, floor, 11) * 9), unit = Math.floor((col + Math.floor(hash(id, floor, 12) * span)) / span), T = (k: number) => hash(id, floor, unit, 5003 + k);
  const o: WindowLife = { cover: 0, color: 0, drop: 0, form: 0, paint: 0, raise: 0, ac: false, rust: false, plant: false, brick: false, patch: false };
  // ---- the sash: the house's own, a floor redone, a single replacement
  const own = from(B(1), use === 'loft' ? [[FORM.one, 5], [FORM.two, 3], [FORM.steel, 1]] : use === 'office' ? [[FORM.one, 8], [FORM.two, 1]] : [[FORM.one, 6], [FORM.two, 3], [FORM.six, 1]]);
  const main = from(B(2), use === 'loft' ? [[1, 3], [2, 3], [3, 3], [5, 2], [0, 2]] : use === 'office' ? [[1, 3], [3, 3], [2, 2], [0, 2], [5, 1]] : [[0, 4], [1, 3], [4, 3], [2, 1], [6, 1]]);
  o.form = own; o.paint = main;
  if (hash(id, floor, 21) < (use === 'loft' ? 0.09 : use === 'office' ? 0.05 : 0.02) || W(1) < (use === 'tenement' ? 0.07 : 0.035)) { o.form = FORM.aluminum; o.paint = 7; }
  else if (use === 'loft' && T(1) < 0.05) o.form = FORM.steel;
  else if (W(2) < 0.05) { o.form = FORM.plate; o.paint = W(3) < 0.5 ? 7 : main; } // (one sheet where a sash rotted out)
  if (o.paint === main && W(4) < 0.1) o.paint = [1, 3, 0, 5][Math.floor(W(5) * 4)]; // painted by a tenant, or by nobody for years
  // ---- what covers it
  const empty = T(2) < (use === 'loft' ? 0.13 : use === 'office' ? 0.05 : use === 'hotel' ? 0.02 : 0.05); // a floor or flat nobody rents
  /** a third hang near a height someone chose for the whole room, half anywhere at all, the rest all the way down */
  const hang = (mid: number) => { const q = W(6); return q < 0.34 ? mid + (W(7) - 0.5) * 0.12 : q < 0.87 ? 0.05 + W(8) * 0.9 : 1; };
  const S = COVER;
  if (empty) { const q = T(3); o.cover = W(9) < 0.18 ? S.paper : q < 0.25 ? S.board : q < 0.55 ? S.paint : S.bare; o.color = q < 0.55 ? Math.floor(T(4) * 8) : 5; if (o.cover === S.board && W(10) < 0.35) o.cover = S.bare; }
  else if (use === 'office') {
    const kind = from(T(5), [[S.venetian, 5], [S.shade, 4], [S.bare, 2], [S.drapes, 1]]); o.cover = W(11) < 0.12 ? S.bare : kind; o.color = from(B(4), [[1, 5], [0, 4], [4, 2], [2, 1], [5, 1]]); if (T(10) < 0.14 || W(12) < 0.07) o.color = [0, 1, 4][Math.floor(W(17) * 3)]; /* (the landlord's own shade on eight in ten; what tenants add is pale) */ o.drop = hang(0.2 + T(7) * 0.4);
  } else if (use === 'loft') {
    const kind = from(T(5), [[S.bare, 6], [S.shade, 4], [S.paint, 2], [S.venetian, 2], [S.paper, 0.5]]); o.cover = W(11) < 0.2 ? S.bare : kind; o.color = from(T(6), [[2, 3], [0, 3], [3, 2], [5, 2], [4, 1], [1, 1]]); o.drop = kind === S.paint ? (T(8) < 0.7 ? 0 : 1) : hang(0.15 + T(7) * 0.45);
  } else if (use === 'hotel') {
    const house = from(B(3), [[0, 3], [2, 2], [5, 3], [1, 2]]); o.cover = W(11) < 0.1 ? S.bare : W(12) < 0.72 ? S.shade : W(13) < 0.5 ? S.net : S.drapes; o.color = o.cover === S.shade ? (W(14) < 0.88 ? house : 1) : Math.floor(W(15) * 8); o.drop = hang(0.3 + W(16) * 0.3);
  } else {
    const kind = from(T(5), [[S.shade, 4], [S.net, 3], [S.drapes, 3], [S.cafe, 2], [S.bare, 2], [S.venetian, 1.5]]); o.cover = W(11) < 0.22 ? from(W(12), [[S.shade, 2], [S.bare, 2], [S.net, 1]]) : kind; o.color = Math.floor(T(6) * 8); o.drop = hang(0.25 + T(7) * 0.4);
  }
  // ---- summer 1974: a cabinet in the window or the sash up
  const covered = o.cover === S.board || o.cover === S.paint && o.drop > 0.5;
  o.ac = !covered && !empty && o.form !== FORM.steel && o.form !== FORM.plate && W(20) < (use === 'office' ? (T(9) < 0.4 ? 0.62 : 0.09) : use === 'hotel' ? 0.16 : use === 'loft' ? (T(9) < 0.22 ? 0.5 : 0.04) : 0.17) /* (a firm that could pay for them, and three that could not) */;
  if (!o.ac && !covered && o.form < 3 && W(21) < (use === 'office' ? 0.14 : use === 'loft' ? 0.36 : use === 'hotel' ? 0.42 : 0.45)) o.raise = 1 + Math.floor(W(22) ** 1.4 * 7);
  o.rust = o.ac ? W(23) < 0.6 : W(23) < 0.06; o.plant = !o.ac && !covered && !empty && floor > 1 && W(24) < (use === 'tenement' ? 0.09 : use === 'hotel' ? 0.02 : 0.008);
  o.brick = W(25) < (use === 'loft' ? 0.006 : use === 'tenement' ? 0.008 : 0.002); o.patch = W(26) < (use === 'tenement' ? 0.05 : use === 'loft' ? 0.035 : 0.012);
  return o;
}
/** two whole numbers for the glass's vertex color: green carries 8 x the first over the half width, blue 256 x the second over the height in 5 cm */
export const packLife = (l: WindowLife, near: boolean): [number, number] => [(near ? 1024 : 0) + l.cover * 64 + l.color * 8 + l.raise, 1 + l.form + l.paint * 8];
