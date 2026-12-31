/**
 * The Madison Square slice (U3 "the block", docs/plans/exteriors_slice.md): the interior units behind the exteriors team's
 * hero shop bays. Pure data, no three.js: read by tools/interiors/buildIndex.ts (it lays the units out from it), by
 * facade.ts (each slice unit's openings follow the bays: glass between pier centres, the door centred in its bay), and by
 * the exteriors facade kit (src/world/exteriors/facade.ts shopFloor), which asks sliceBays() for each hero face so a bay
 * with a unit behind it gets clear glass instead of an interior-mapped room, and a door bay gets a door leaf and transom.
 *
 * Faces mirror HERO_BUILDINGS in exteriors' buildings.ts (same world frame as our index footprints): a, b, margin and
 * bay give the same bays as their shopFloor (n = round((L - 2 margin) / bay), piers at margin + i * (L - 2 margin) / n).
 * Face keys are exteriors' face indices. A unit spans bays [from, to] inclusive; from = -1 runs it to the face's a end
 * (a corner) and to = n runs it to the b end. Unit frames follow our index convention (u reversed from the face's a->b,
 * inward normal on the left), so a unit's origin is the face point at its far edge (the larger s).
 */
import liveBays from './liveBays.json';
import gone from './goneBays.json';
export interface SliceFace { a: [number, number]; b: [number, number]; margin: number; bay: number; street: string; /** pier centres measured by exteriors (docs/exteriors/row_bays.json), for fronts not on an even bay */ edges?: number[]; /** top of the glass and of the door leaf over the pavement (m) */ head?: number; doorH?: number }
export interface SliceUnit {
  id: string;
  face: number;
  from: number; to: number;
  kind: string;
  /** hero generator id (kind 'hero') */
  hero?: string;
  /** the bay the street door is centred in */
  door: number;
  /** door leaf width (m): 1.0 single, 1.6 double */
  doorW?: number;
  /** the room's ends along the face where they are not its bays' piers: a hall wider than its bay (liveBays.json) */
  span?: [number, number];
  /** the door's middle along the face, where it is not the middle of its bay (liveBays.json) */
  doorS?: number;
  /** depth cap (m) behind the front */
  depth?: number;
  /** bays on other faces whose glass looks into this unit (a corner shop's side windows; no door) */
  sees?: { face: number; from: number; to: number }[];
}
export interface SliceHero { building: number; faces: Record<number, SliceFace>; units: SliceUnit[] }

export const SLICE: Record<string, SliceHero> = {
  /** 186 Fifth Ave (Western Union Building, 1884): Frankly Orange takes the Fifth Ave front and the corner, its side
   *  windows the first three 23rd St bays; then the telegraph office, the pool hall's stair and a liquor store along 23rd. */
  wu186: {
    building: 3742,
    faces: {
      0: { a: [-32.74, -16.3], b: [-63.27, -16.3], margin: 0.85, bay: 3.75, street: 'West 23rd Street' },
      1: { a: [-32.73, -7.6], b: [-32.74, -16.3], margin: 0.75, bay: 3.6, street: '5th Avenue' },
    },
    units: [
      { id: 'interior.mad_telegraph', face: 1, from: -1, to: 2, kind: 'hero', hero: 'interior.mad_telegraph', door: 1, doorW: 1.6, depth: 11.66, sees: [{ face: 0, from: 0, to: 2 }] },
      { id: 'interior.western_reunion', face: 0, from: 3, to: 4, kind: 'hero', hero: 'interior.western_reunion', door: 3 },
      { id: 'b3742s2', face: 0, from: 5, to: 5, kind: 'pool_hall', door: 5 },
      { id: 'b3742s3', face: 0, from: 6, to: 8, kind: 'liquor', door: 7 },
    ],
  },
  /** 200 Fifth Ave (the International Toy Center, 1909): the lobby in the middle of the Fifth Ave front, a corner coffee
   *  shop whose side windows are the last 23rd St bays, shops snapped to the bays on both fronts. */
  f200: {
    building: 4914,
    faces: {
      0: { a: [-105.13, -45.96], b: [-32.44, -46.01], margin: 0.9, bay: 3.7, street: 'West 23rd Street' },
      1: { a: [-32.44, -46.01], b: [-32.59, -87.35], margin: 0.9, bay: 3.7, street: '5th Avenue' },
    },
    units: [
      { id: 'b4914s1', face: 1, from: -1, to: 1, kind: 'coffee_shop', door: 1, depth: 11.5, sees: [{ face: 0, from: 16, to: 18 }] },
      { id: 'b4914s2', face: 1, from: 2, to: 3, kind: 'clothing', door: 2 },
      { id: 'interior.mad_toy_center', face: 1, from: 4, to: 6, kind: 'hero', hero: 'interior.mad_toy_center', door: 5, doorW: 1.6, depth: 11.8 /* a neighbour's wall stands ~12 m back (engine merge, 16 Dec) */ },
      { id: 'b4914s3', face: 1, from: 7, to: 8, kind: 'newsstand', door: 8 },
      { id: 'b4914s4', face: 1, from: 9, to: 11, kind: 'florist', door: 10 },
      { id: 'b4914s5', face: 0, from: 0, to: 1, kind: 'beauty', door: 0 },
      { id: 'b4914s6', face: 0, from: 2, to: 3, kind: 'pawn', door: 3 },
      { id: 'b4914s7', face: 0, from: 4, to: 5, kind: 'coffee_shop', door: 4 },
      { id: 'b4914s8', face: 0, from: 6, to: 7, kind: 'bodega', door: 7 },
      { id: 'b4914s9', face: 0, from: 8, to: 8, kind: 'tailor', door: 8 },
      { id: 'b4914s10', face: 0, from: 9, to: 10, kind: 'bar', door: 9 },
      { id: 'b4914s11', face: 0, from: 11, to: 12, kind: 'laundromat', door: 12 },
      { id: 'b4914s12', face: 0, from: 13, to: 13, kind: 'shoe_repair', door: 13 },
      { id: 'b4914s13', face: 0, from: 14, to: 15, kind: 'newsstand', door: 15 },
    ],
  },
  /** The Flatiron (175 Fifth Ave, 1902): the cigar store in the prow (door on its Fifth Ave side, glass on its Broadway
   *  side), shops down Fifth and Broadway, the office lobby mid-Fifth (the index's brass doors), a diner at the Fifth Ave /
   *  22nd St end and a bar on 22nd. Faces from exteriors' facesFromRing(FLAT_TOWER): 8 and 33 are the nose's flanks. */
  flatiron: {
    building: 436,
    faces: {
      8: { a: [-3.3, -15.2], b: [-3.95, -10], margin: 0.6, bay: 3.6, street: '5th Avenue' },
      9: { a: [-3.95, -10], b: [-3.99, 42.27], margin: 0.6, bay: 3.6, street: '5th Avenue' },
      20: { a: [-0.91, 45.57], b: [22.33, 45.67], margin: 0.6, bay: 3.6, street: 'East 22nd Street' },
      32: { a: [24.84, 42.41], b: [2.54, -10], margin: 0.6, bay: 3.6, street: 'Broadway' },
      33: { a: [2.54, -10], b: [-1.3, -15.2], margin: 0.6, bay: 3.6, street: 'Broadway' },
    },
    units: [
      { id: 'interior.mad_prow_cigar', face: 8, from: -1, to: 1, kind: 'hero', hero: 'interior.mad_prow_cigar', door: 0, depth: 5.9, sees: [{ face: 33, from: 0, to: 0 }] },
      { id: 'b436s1', face: 9, from: 1, to: 1, kind: 'newsstand', door: 1, depth: 6 },   // bay 0 sits over the game footprint's notch at the old cowcatcher: no unit
      { id: 'b436s2', face: 9, from: 2, to: 3, kind: 'coffee_shop', door: 2, depth: 7 },
      { id: 'b436s3', face: 9, from: 4, to: 5, kind: 'clothing', door: 5, depth: 7.5 },
      { id: 'b436s4', face: 9, from: 6, to: 8, kind: 'office_lobby', door: 7, doorW: 1.6, depth: 9 },
      { id: 'b436s5', face: 9, from: 9, to: 10, kind: 'barber', door: 9, depth: 8 },
      { id: 'b436s6', face: 9, from: 11, to: 14, kind: 'diner', door: 12, depth: 12, sees: [{ face: 20, from: 0, to: 2 }] },
      { id: 'b436s7', face: 20, from: 3, to: 5, kind: 'bar', door: 4, depth: 9 },
      { id: 'b436s8', face: 32, from: 1, to: 2, kind: 'florist', door: 2, depth: 7 },
      { id: 'b436s9', face: 32, from: 3, to: 4, kind: 'liquor', door: 3, depth: 8 },
      { id: 'b436s10', face: 32, from: 5, to: 6, kind: 'deli', door: 6, depth: 8 },
      { id: 'b436s11', face: 32, from: 7, to: 8, kind: 'shoe_repair', door: 7, depth: 7 },
      { id: 'b436s12', face: 32, from: 9, to: 10, kind: 'tailor', door: 10, depth: 6 },
    ],
  },
  // the north side of W 23rd St west of 186 Fifth: a shop and a stair door behind each of exteriors' new fronts (No. 14 to No. 22); keyed by exteriors' hero ids
  row1197: row(1197, [-73.61, -16.29], [-82.1, -16.28], [0.3, 1.95, 8.19], 3.579, 'hardware', 'loft'),
  row2442: row(2442, [-82.1, -16.28], [-87.88, -16.28], [0.3, 3.83, 5.48], 3.54, 'shoe_repair', 'loft'),
  row3587: row(3587, [-87.88, -16.28], [-94.09, -16.28], [0.3, 1.95, 5.91], 3.266, 'coffee_shop', 'tenement'),
  row1923: row(1923, [-94.09, -16.28], [-102.76, -16.28], [0.3, 6.72, 8.37], 3.389, 'clothing', 'pool_hall'),
  row3409: row(3409, [-102.76, -16.28], [-111.24, -16.28], [0.3, 1.95, 8.18], 3.602, 'barber', 'loft'),
};
/** a two-bay row house front: the narrow bay is the door to the stair, the wide one the shop with its door in the middle */
function row(building: number, a: [number, number], b: [number, number], edges: number[], head: number, shop: string, stair: string): SliceHero {
  const st = edges[1] - edges[0] < edges[2] - edges[1] ? 0 : 1, span = (i: number) => (i === 0 ? { from: -1, to: 0 } : { from: 1, to: 2 });
  return { building, faces: { 0: { a, b, margin: edges[0], bay: 3, street: 'West 23rd Street', edges, head, doorH: 2.25 } },
    units: [{ id: `b${building}s1`, face: 0, ...span(1 - st), kind: shop, door: 1 - st }, { id: `b${building}s2`, face: 0, ...span(st), kind: stair, door: st }] };
}

/** The shops behind exteriors' other new fronts, fitted to their bays and doors by tools/interiors/fitBays.ts from docs/exteriors/*_bays.json.
 *  Written in the merge that brings those fronts in; empty before. */
export const SLICE_OWN = new Set(Object.keys(SLICE));
for (const [id, h] of Object.entries(liveBays as unknown as Record<string, SliceHero>)) if (!SLICE[id]) SLICE[id] = h;

const len = (f: SliceFace) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
/** Pier centres along a face (s from its a end): n + 1 values. */
export function bayEdges(f: SliceFace): number[] {
  if (f.edges) return f.edges;
  const L = len(f), n = Math.max(1, Math.round((L - 2 * f.margin) / f.bay)), bw = (L - 2 * f.margin) / n;
  return Array.from({ length: n + 1 }, (_, i) => f.margin + i * bw);
}
/** A unit's span [s0, s1] along its face. */
export function unitSpan(f: SliceFace, u: { from: number; to: number; span?: [number, number] }): [number, number] {
  if (u.span) return u.span;
  const e = bayEdges(f), n = e.length - 1;
  return [u.from < 0 ? 0 : e[u.from], u.to >= n ? len(f) : e[u.to + 1]];
}
/** bays whose room is not in the index (tools/interiors/goneBays.ts): the front shows its own mapped window there, its door shut */
const GONE = new Set(gone as string[]);
export interface SliceBay { unit: string | null; door: { s: number; w: number; h: number } | null }
/** For the exteriors facade kit: per bay of a hero face, the unit behind its glass and the door in it (s from the face's a end). */
/**
 * Story rooms whose door is in one of exteriors' modelled fronts outside the slice: the front opens that bay for the live room
 * instead of drawing a closed shop door. hero id -> face -> [bay, unit, door center in metres along the face, clear width]
 * (docs/exteriors/herald_bays.json on the Herald exteriors branch; the units themselves come from the index as always).
 */
const STORY_BAYS: Record<string, Record<number, [number, string, number, number][]>> = {
  mcalpin_base: { 0: [[6, 'b5652u0', 27.56, 1.6]] },   // the coffee shop the lunch counter was built as (tools/interiors/heraldFronts.ts)
  mercys_bway: { 0: [[4, 'interior.herald_lunch_counter', 27.12, 1.6]] },
  tl_corwin: { 0: [[2, 'interior.corwin_lobby', 15.12, 1.6]] },   // docs/exteriors/tenderloin_bays.json
  tl2291_0: { 0: [[6, 'interior.kallis_salon', 26.01, 1.6]] }, tl2821_3: { 0: [[3, 'interior.varelas_office', 14.9, 1.6]] }, sb5155_g_15_0: { 0: [[3, 'interior.krause_hardware', 15.11, 1.6]] },
  marbridge: { 4: [[5, 'interior.herald_sq_station', 22.93, 1.6]] },
  penn_base: { 2: [[7, 'interior.pennsylvania_ballroom', 30.85, 1.6]] },
};
/** units whose street door is opened by one of those fronts (their door may stand back from the old building's wall) */
export const STORY_BAY_UNITS = new Set(Object.values(STORY_BAYS).flatMap((f) => Object.values(f).flatMap((q) => q.map((b) => b[1]))));
export function sliceBays(hero: string, face: number): SliceBay[] {
  const story = STORY_BAYS[hero]?.[face];
  const h = SLICE[hero], f = h?.faces[face], put = (out: SliceBay[]) => { for (const [bay, unit, s, w] of story ?? []) if (!f || !/^b\d/.test(unit)) out[bay] = { unit, door: { s, w, h: 2.25 } }; return out; };
  if (!f) return story ? put(Array.from({ length: Math.max(...story.map((q) => q[0])) + 1 }, () => ({ unit: null, door: null }))) : [];
  const e = bayEdges(f), out: SliceBay[] = e.slice(0, -1).map(() => ({ unit: null, door: null }));
  for (const u of h.units) {
    const mark = (fi: number, a: number, b: number, door: boolean) => {
      if (fi !== face) return;
      for (let i = Math.max(0, a); i <= Math.min(out.length - 1, b); i++) {
        out[i].unit = GONE.has(`${hero}/${u.id}`) ? null : u.id;
        if (door && i === u.door) { const w = u.doorW ?? 1.0; out[i].door = { s: u.doorS ?? (e[i] + e[i + 1]) / 2, w, h: f.doorH ?? (w > 1.2 ? 2.6 : 2.3) }; }
      }
    };
    mark(u.face, u.from, u.to, true);
    for (const s of u.sees ?? []) mark(s.face, s.from, s.to, false);
  }
  return put(out);
}
/** A slice unit's frame and bays in its own frontage coordinate (0..w from the unit origin): pier centres and the door. */
export interface SliceLocal { hero: string; def: SliceUnit; face: SliceFace; s0: number; s1: number; piers: number[]; doorS: number; doorW: number }
const byId = new Map<string, SliceLocal>(), byKey = new Map<string, SliceLocal>();
const key = (x: number, z: number, w: number) => `${Math.round(x * 10)},${Math.round(z * 10)},${Math.round(w * 10)}`;
for (const [hero, h] of Object.entries(SLICE)) for (const def of h.units) {
  const f = h.faces[def.face], [s0, s1] = unitSpan(f, def), e = bayEdges(f);
  // local coordinate runs from the unit origin (face s1) back toward s0
  const piers = e.filter((s) => s > s0 + 0.05 && s < s1 - 0.05).map((s) => +(s1 - s).toFixed(3)).sort((p, q) => p - q);
  const L = len(f), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L, rec: SliceLocal = { hero, def, face: f, s0, s1, piers, doorS: +(s1 - (def.doorS ?? (e[def.door] + e[def.door + 1]) / 2)).toFixed(3), doorW: def.doorW ?? 1.0 };
  byId.set(def.id, rec); byKey.set(key(f.a[0] + tx * s1, f.a[1] + tz * s1, s1 - s0), rec);
}
/** The index stores no ids for generated units (decode numbers them by position), so a slice unit is found by its id
 *  (heroes) or else by its origin and width. */
export function sliceUnit(u: { id: string; ox: number; oz: number; w: number }): SliceLocal | undefined { return byId.get(u.id) ?? byKey.get(key(u.ox, u.oz, u.w)); }
/** '<front id>/<room id>' of the rooms the fronts expect and `units` (the whole index) does not have */
export function goneBays(units: Iterable<{ ox: number; oz: number; ux: number; uz: number; nx: number; nz: number; w: number }>): string[] {
  // by place, not by name: two fronts may name the same room, and a room may have been fitted a hand's breadth beside its bay
  const all = [...units];
  return Object.entries(SLICE).flatMap(([hero, h]) => h.units.filter((d) => {
    const f = h.faces[d.face], [s0, s1] = unitSpan(f, d), L = len(f), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L, x = f.a[0] + tx * s1, z = f.a[1] + tz * s1;
    return !all.some((u) => { if (Math.abs(u.ox - x) > 60 || Math.abs(u.oz - z) > 60 || u.nx * -tz + u.nz * tx > -0.9) return false; // (it looks out of the same wall)
      const off = Math.abs((u.ox - f.a[0]) * -tz + (u.oz - f.a[1]) * tx), a = (u.ox - f.a[0]) * tx + (u.oz - f.a[1]) * tz, b = a + (u.ux * tx + u.uz * tz) * u.w;
      return off < 0.8 && Math.min(s1, Math.max(a, b)) - Math.max(s0, Math.min(a, b)) > (s1 - s0) * 0.5; });
  }).map((d) => `${hero}/${d.id}`));
}
/** Building ids the slice lays out (buildIndex replaces their units on the listed faces). */
export const SLICE_BUILDINGS = new Map(Object.entries(SLICE).filter(([hero]) => SLICE_OWN.has(hero)).map(([hero, h]) => [h.building, hero]));

/** Narrowest and shallowest room each detailed shop fits in (gen/sliceHero.ts, rowShops.ts, rowShops2.ts), measured over the whole index */
export const FULL_SHOPS: Record<string, [number, number]> = { beauty: [3.6, 9], pawn: [3.6, 9], bodega: [3.6, 9], deli: [3.6, 6], liquor: [3.4, 2.9], newsstand: [3.4, 4], hardware: [3.6, 9], shoe_repair: [3.6, 9], coffee_shop: [3.6, 9], clothing: [4.2, 9], barber: [3.7, 9] };
/** Does this shop get the detailed version of its kind? All of them where the room is big enough; the slice's own always */
const OWN_IDS = new Set([...SLICE_OWN].flatMap((h) => SLICE[h].units.map((u) => u.id)));
export const fullShop = (u: { id: string; kind: string; w: number; d: number }) => { if (OWN_IDS.has(u.id)) return true; const m = FULL_SHOPS[u.kind]; return !!m && u.w >= m[0] && u.d >= m[1]; };
/** clothing stores and barbers are built whole (rowShops2.ts) and dress their own windows; a slice shop too small for that keeps the plain layout */
export const wholeShop = (u: { id: string; kind: string; w: number; d: number }) => { const m = FULL_SHOPS[u.kind]; return (u.kind === 'clothing' || u.kind === 'barber') && u.w >= m[0] && u.d >= m[1]; };
