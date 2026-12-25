/**
 * The row kit: an ordinary 1974 street front from a few facts (footprint faces, height, year; rowFronts.ts), as a
 * BuildingSpec for the same grammar the named buildings use. Everything that tells one house from the next is geometry
 * choice or a vertex-colour tint over the shared material set, so a new front adds triangles, never a material, a program
 * or a texture. Pure and seeded by the building id: the same house every time.
 *
 * Types by date and width: the 1850s-70s rowhouse raised over a shop (brownstone or painted brick, hoods, a bracketed
 * metal cornice), the cast-iron loft front, the 1880s-90s tenement (brick, arched top floor, corbelled cornice, fire escape),
 * the 1900s loft (paired windows, stone base, piers), the low taxpayer, the 1920s office tower (stone base, brick piers without a break, a
 * stone crown) and the postwar slab (ribbon windows between bands of brick or enamelled steel). By 1974 a third of the cornices are gone.
 */
import { GRANITE, type FootSpec } from './towerFoot';
import type { BuildingSpec, FaceSpec, FloorSpec, HeadStyle } from './facade';
import type { MatKey } from './kit';
import type { RowFront } from './rowFronts';

type V3 = [number, number, number];
export type RowType = 'rowhouse' | 'castiron' | 'tenement' | 'loft' | 'taxpayer' | 'tower' | 'slab';

/** real reflectances (linear) turned into multipliers on a set's own clean colour (materials.ts) */
const on = (base: V3) => (c: V3): V3 => [c[0] / base[0], c[1] / base[1], c[2] / base[2]];
/** 1974 paint over old brick: cream gone grey, ox-blood, battleship grey, ochre, dirty white, landlord's brown */
export const PAINT: V3[] = ([[0.4, 0.37, 0.29], [0.24, 0.09, 0.07], [0.23, 0.235, 0.23], [0.35, 0.26, 0.15], [0.46, 0.44, 0.39], [0.19, 0.13, 0.1]] as V3[]).map(on([0.095, 0.105, 0.08]));
/** shopfront enamel: the set's mid green, cream, ox-blood, near-black green, blue-grey, brown */
export const ENAMEL: V3[] = ([[0.075, 0.118, 0.088], [0.3, 0.27, 0.2], [0.17, 0.05, 0.04], [0.05, 0.062, 0.053], [0.09, 0.11, 0.13], [0.13, 0.085, 0.055]] as V3[]).map(on([0.075, 0.118, 0.088]));
/** cornice and cast-iron paint, plain albedos on the 'paint' set (its own fine chips; the shopfront set's big ones read as rot over a
 *  whole front): stone-cream, dirty white, grey, bottle green, ox-blood, brown */
const METAL: V3[] = [[0.42, 0.37, 0.28], [0.5, 0.48, 0.43], [0.2, 0.21, 0.215], [0.07, 0.11, 0.085], [0.17, 0.05, 0.04], [0.13, 0.085, 0.06]];
const BRICKS: V3[] = [[1, 1, 1], [0.82, 0.78, 0.8], [1.04, 0.96, 0.94], [0.88, 0.84, 0.8]];

/** one shop per narrow house and a stair door to the lofts at one end (interiors' plan for the first five, 2026-12-23): shop kind
 *  (interiors' SHOP_KIND_ID) and the end the stair stands at */
const SHOPS: Record<number, { kind: number; stair: 'a' | 'b' }> = { 1197: { kind: 21, stair: 'a' }, 2442: { kind: 16, stair: 'b' }, 3587: { kind: 6, stair: 'a' }, 1923: { kind: 5, stair: 'b' }, 3409: { kind: 2, stair: 'a' } };
const LOBBY = 13;

export interface RowPrev { type: RowType; wall: number; pieces: string; /** the half of the shop styles its outer shops use (shopStyle.ts) */ side?: 0 | 1; /** awnings hung on the row so far, at most */ awn?: number }
export function rowType(f: RowFront): RowType {
  const w = Math.max(...f.faces.map((q) => Math.hypot(q[2] - q[0], q[3] - q[1])));
  if (f.year >= 1946 && f.h > 20) return 'slab';
  if (f.year >= 1919 && f.h > 62) return 'tower';
  if (f.h < 14 || (f.year >= 1918 && f.h < 18)) return 'taxpayer';
  if (f.h > 26 || w > 26) return 'loft';
  if (f.year < 1880) return f.id % 4 === 1 && w > 7 ? 'castiron' : 'rowhouse';
  return 'tenement';
}

export function rowSpec(f: RowFront, prev?: RowPrev): RowPrev & { spec: BuildingSpec } {
  let r = (Math.imul(f.id, 0x9e3779b1) ^ 0x51ed27) >>> 0;
  const rnd = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((r ^ (r >>> 13)) >>> 0) / 4294967296; };
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length) % a.length];
  const type = rowType(f); if (type === 'tower' || type === 'slab') return tallSpec(f, type, rnd, prev);
  const narrow = type === 'rowhouse' || type === 'castiron' || type === 'tenement';
  // wall: 0 brownstone, 1 painted brick, 2 red brick, 3 sooty brick, 4 cast iron, 5 limestone, 6 buff terracotta; never the neighbour's
  const options: Record<Exclude<RowType, 'tower' | 'slab'>, number[]> = { rowhouse: [0, 1, 1, 2, 3], castiron: [4], tenement: [1, 2, 2, 3], loft: [2, 5, 6, 5], taxpayer: [1, 2, 6] };
  let wall = pick(options[type]); for (let i = 0; i < 6 && prev && wall === prev.wall && type !== 'castiron'; i++) wall = pick(options[type]);
  const WALL: MatKey = (['brownstone', 'brick_paint', 'brick', 'brick_soot', 'paint', 'limestone_smooth', 'terracotta_buff'] as const)[wall];
  const tint: BuildingSpec['tint'] = { shopfront: pick(ENAMEL), paint: pick(type === 'castiron' ? METAL.slice(0, 4) : METAL) };
  if (wall === 1) tint.brick_paint = pick(PAINT); else tint.brick_paint = pick([PAINT[5], [1, 1, 1] as V3, [1, 1, 1] as V3]); // (the shop piers' old paint)
  if (wall === 2) tint.brick = pick(BRICKS);
  if (wall === 6) tint.terracotta_buff = pick([[0.74, 0.65, 0.55], [0.81, 0.73, 0.64], [0.64, 0.57, 0.5]] as V3[]); // sixty years of soot on buff brick: grey-tan, not yellow
  if (wall === 0) tint.brownstone = pick([[1, 1, 1], [1.2, 1.12, 1.05], [0.85, 0.85, 0.88]] as V3[]);
  const stoneT = 0.75 + rnd() * 0.5; tint.stone = wall === 0 ? [stoneT * 0.75, stoneT * 0.62, stoneT * 0.55] : [stoneT, stoneT, stoneT];

  const shopH = type === 'taxpayer' ? 4.0 : type === 'loft' ? 4.9 : 4.2 + rnd() * 0.5;
  let crown: NonNullable<BuildingSpec['crown']> = type === 'castiron' ? 'bracket' : type === 'taxpayer' ? 'parapet' : rnd() < 0.33 ? 'parapet' : type === 'rowhouse' || (type === 'tenement' && rnd() < 0.4) ? 'bracket' : 'corbel';
  const headsFor = (): HeadStyle => (type === 'rowhouse' ? pick(['hood', 'lintel', 'hood', 'brick']) : type === 'castiron' || type === 'loft' ? 'lintel' : pick(['brick', 'lintel', 'frame']));
  // never the neighbour's window heads and cornice both (oversight): the wall already differs
  let heads = headsFor(); for (let i = 0; i < 12 && prev?.pieces === `${heads}+${crown}`; i++) heads = headsFor();
  if (prev?.pieces === `${heads}+${crown}`) crown = crown === 'bracket' ? 'parapet' : 'bracket';
  const cornice = { h: type === 'loft' ? 1.5 : crown === 'parapet' ? 0.8 : 1.05 + rnd() * 0.3, proj: crown === 'parapet' ? 0.1 : type === 'loft' ? 0.8 : 0.55 + rnd() * 0.25, ...(wall === 5 || wall === 6 ? { frieze: WALL, corbel: WALL, cap: WALL } : { corbel: wall === 2 ? 'brick' as MatKey : WALL }) };
  // two lofts of three keep the deep cornice they were built with, 1.0 to 1.4 m out on brackets (crown.ts): stone or terracotta as the wall, painted sheet metal on brick
  const deep = type === 'loft' && crown === 'corbel' && f.id % 3 ? { h: 2.1, proj: 1.0 + (f.id % 5) * 0.1, cap: wall === 2 ? 'paint' as MatKey : WALL, deep: { pitch: 1.0 + (f.id % 4) * 0.15 } } : null; if (deep) Object.assign(cornice, deep);
  const rest = f.h - shopH - cornice.h, nUp = Math.max(1, Math.round(rest / (type === 'loft' ? 3.9 : 3.65)));
  // storeys shorten going up; the piano nobile keeps its height
  const w0 = Array.from({ length: nUp }, (_, i) => (type === 'loft' ? 1 : 1.12 - (0.22 * i) / Math.max(1, nUp - 1))), sum = w0.reduce((a, b) => a + b, 0);
  const bay = type === 'castiron' ? 1.95 + rnd() * 0.25 : type === 'loft' ? 3.6 + rnd() * 0.6 : type === 'taxpayer' ? 3.2 : 2.3 + rnd() * 0.55;
  const ww = type === 'castiron' ? bay - 0.5 : type === 'taxpayer' ? 1.5 : 0.92 + rnd() * 0.2;
  const topArch = type === 'tenement' && rnd() < 0.55, showroom = narrow && type !== 'castiron' && rnd() < 0.3; // a 1920s showroom window cut into the second floor
  const floors: FloorSpec[] = [{ kind: 'shop', h: shopH, mat: 'brick_paint', courseAbove: type === 'loft' ? 0.32 : 0.2 }];
  w0.forEach((q, i) => {
    const h = +((rest * q) / sum).toFixed(3), top = i === nUp - 1;
    floors.push({
      kind: type === 'loft' ? 'paired' : topArch && top ? 'arched' : 'single', h, mat: WALL, trim: wall === 4 ? 'paint' : 'stone',
      w: type === 'loft' ? Math.min(1.35, bay / 2 - 0.5) : showroom && i === 0 ? Math.min(1.75, bay - 0.45) : topArch && top ? Math.min(1.1, ww + 0.1) : ww,
      sill: type === 'castiron' ? 0.45 : showroom && i === 0 ? 0.5 : 0.72, head: +(h - (type === 'castiron' ? 0.55 : topArch && top ? 0.5 : 0.7)).toFixed(3), surround: wall !== 4 && wall !== 6,
      courseAbove: type === 'castiron' ? 0.26 : type === 'loft' && (i === 0 || i === nUp - 2) ? 0.3 : undefined,
    });
  });
  const wide = Math.max(...f.faces.map((q) => Math.hypot(q[2] - q[0], q[3] - q[1])));
  const faces: FaceSpec[] = f.faces.map((q) => {
    const L = Math.hypot(q[2] - q[0], q[3] - q[1]), margin = Math.min(0.45, L * 0.06), n = Math.max(1, Math.round((L - 2 * margin) / bay));
    const fe = (type === 'tenement' || (type === 'rowhouse' && rnd() < 0.55)) && n >= 2 && L > wide * 0.6 && L < 16;
    // a narrow house: one shop the width of the front beside a stair door
    const own = SHOPS[f.id], one = narrow && L > 5 && L < 10, stairA = own ? own.stair === 'a' : f.id % 2 === 0, pe = 0.3, st = 1.65;
    const kind = own?.kind ?? (q[4].find((d) => d[2] && d[2] !== LOBBY)?.[2] || undefined), sEdges = stairA ? [pe, pe + st, L - pe] : [pe, L - pe - st, L - pe], mid = stairA ? pe + st / 2 : L - pe - st / 2;
    const c0 = stairA ? sEdges[1] : sEdges[0], c1 = stairA ? sEdges[2] : sEdges[1], shopS = (c0 + c1) / 2; // the shop door in the middle of its bay, as interiors' slice.ts lays the room
    if (one) return { a: [q[0], q[1]], b: [q[2], q[3]], kind: 'street', bay, margin, shopEdges: sEdges.map((v) => +v.toFixed(3)), doors: [{ s: +mid.toFixed(3), w: 1.0, kindId: LOBBY }, { s: +shopS.toFixed(3), w: 1.0, kindId: kind }], ...(fe ? { fireEscape: { bays: n >= 3 ? [1] : [0], fromFloor: 1 } } : {}) };
    return { a: [q[0], q[1]], b: [q[2], q[3]], kind: 'street', bay, margin, shopBay: L < 5 ? L : L < 10 ? Math.max(2.9, (L - 2 * margin) / 2) : 3.7, doors: q[4].map((d) => ({ s: d[0], w: Math.max(0.95, d[1]), kindId: d[2] || undefined })), ...(fe ? { fireEscape: { bays: n >= 3 ? [1] : [0], fromFloor: 1 } } : {}) };
  });
  const kinds = SHOPS[f.id] ? [SHOPS[f.id].kind] : f.faces.flatMap((q) => q[4].map((d) => d[2])), blades = kinds.includes(1) ? [0] : kinds.includes(14) ? [2] : kinds.includes(16) ? [3] : f.id % 6 === 1 ? [1] : [];
  const xs = f.faces.flatMap((q) => [q[0], q[2]]), zs = f.faces.flatMap((q) => [q[1], q[3]]);
  const side = (prev?.side === undefined ? f.id % 2 : 1 - prev.side) as 0 | 1;
  const awn = prev?.awn ?? f.id * 3, more = f.faces.reduce((n, q) => n + Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / 6) + 1, 0);
  return { type, wall, side, awn: awn + Math.min(more, 5), pieces: `${heads}+${crown}`, spec: {
    shopSide: side, awnings: awn,
    id: `row${f.id}`, name: `${f.address || 'corner'} (${type})`, address: f.address, gameId: f.id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces',
    lots: [...f.lots.map((q) => ({ a: [q[0], q[1]] as [number, number], b: [q[2], q[3]] as [number, number], from: q[4] })), ...f.fills.map((q) => ({ a: [q[0], q[1]] as [number, number], b: [q[2], q[3]] as [number, number], from: 0, fill: true }))],
    floors, cornice, crown, heads, tint, roofH: f.h, reveal: type === 'castiron' ? 0.28 : 0.2, faces, blades, phase: f.id % 6,
    ...(type === 'castiron' ? { piers: { fromFloor: 1, toFloor: nUp, mat: 'paint' as MatKey, w: 0.34, proj: 0.16 } } : type === 'loft' ? { piers: { fromFloor: 1, toFloor: nUp, mat: WALL, w: 0.55, proj: 0.12 } } : {}),
  } };
}

/** The tall ones. A tower: shops, two or three storeys of limestone, a brick shaft whose piers run unbroken past dark spandrels, a stone
 *  crown and a plain parapet. A slab: a shop floor under ribbon windows as wide as the bay, no stone, no cornice, no air conditioners' sills. */
function tallSpec(f: RowFront, type: 'tower' | 'slab', rnd: () => number, prev?: RowPrev): RowPrev & { spec: BuildingSpec } {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length) % a.length], tower = type === 'tower';
  // wall ids as rowSpec's: 1 painted (white or grey glazed) brick, 2 red brick, 3 sooty brick, 5 limestone, 6 buff
  const opts = tower ? [2, 6, 6, 3] : [1, 5, 1]; let wall = pick(opts); for (let i = 0; i < 6 && prev && wall === prev.wall; i++) wall = pick(opts);
  const WALL: MatKey = wall === 1 ? 'brick_paint' : wall === 2 ? 'brick' : wall === 3 ? 'brick_soot' : wall === 5 ? 'limestone_smooth' : 'terracotta_buff', STONE: MatKey = 'limestone_smooth';
  const tint: BuildingSpec['tint'] = { shopfront: pick(ENAMEL), paint: pick(METAL.slice(1, 4)) }; const st = 0.62 + rnd() * 0.25; tint.limestone_smooth = [st, st, st * 1.02];
  if (wall === 1) tint.brick_paint = pick([[0.5, 0.49, 0.45], [0.36, 0.37, 0.37], [0.42, 0.38, 0.31]].map((c) => on([0.095, 0.105, 0.08])(c as V3)));
  if (wall === 2) tint.brick = pick(BRICKS); if (wall === 6) tint.terracotta_buff = pick([[0.63, 0.61, 0.5], [0.52, 0.46, 0.34], [0.7, 0.67, 0.55]] as V3[]);
  const shopH = tower ? 5.4 : 4.6, crownH = tower ? 1.3 : 0.7, rest = f.h - shopH - crownH, nUp = Math.max(2, Math.round(rest / 3.75)), h = rest / nUp, bay = tower ? 3.5 + rnd() * 0.5 : 3.0 + rnd() * 0.9;
  const base = tower ? 2 + (f.id % 2) : 0, floors: FloorSpec[] = [{ kind: 'shop', h: shopH, mat: tower ? STONE : 'brick_paint', courseAbove: 0.25, trim: STONE }];
  for (let i = 0; i < nUp; i++) {
    const stone = tower && (i < base || i >= nUp - 2), belt = tower && (i === base - 1 || i === nUp - 3);
    floors.push(tower ? { kind: 'paired', h, mat: stone ? STONE : WALL, trim: STONE, w: Math.min(1.25, bay / 2 - 0.62), sill: 0.8, head: h - 0.7, surround: false, ...(belt ? { courseAbove: 0.42 } : {}) }
      : { kind: 'single', h, mat: WALL, trim: 'paint', w: bay - 0.28, sill: 1.0, head: h - 0.42, surround: false });
  }
  // a wide front without one street door in interiors' index is no row of shops: a lobby front instead (towerFoot.ts)
  const foot = (L: number): FootSpec => (tower ? L > 20 && f.id % 2 ? { kind: 'arcade' } : { kind: 'granite', stone: GRANITE[(['black', 'red', 'gray'] as const)[f.id % 3]] } : { kind: 'glass' });
  const faces: FaceSpec[] = f.faces.map((q) => { const L = Math.hypot(q[2] - q[0], q[3] - q[1]); return { a: [q[0], q[1]], b: [q[2], q[3]], kind: 'street', bay, margin: Math.min(tower ? 0.6 : 0.3, L * 0.06), shopBay: L < 5 ? L : 4.2, ...(L > 12 && !q[4].length ? { foot: foot(L) } : {}), doors: q[4].map((d) => ({ s: d[0], w: Math.max(0.95, d[1]), kindId: d[2] || undefined })) }; });
  const xs = f.faces.flatMap((q) => [q[0], q[2]]), zs = f.faces.flatMap((q) => [q[1], q[3]]), P2 = (a: number, b: number): [number, number] => [a, b];
  const side = (prev?.side === undefined ? f.id % 2 : 1 - prev.side) as 0 | 1;
  const awn = prev?.awn ?? f.id * 3, more = f.faces.reduce((n, q) => n + Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / 6) + 1, 0);
  return { type, wall, side, awn: awn + Math.min(more, 5), pieces: `${type}+${wall}`, spec: {
    shopSide: side, awnings: awn,
    id: `row${f.id}`, name: `${f.address || 'corner'} (${type})`, address: f.address, gameId: f.id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces',
    lots: [...f.lots.map((q) => ({ a: P2(q[0], q[1]), b: P2(q[2], q[3]), from: q[4] })), ...f.fills.map((q) => ({ a: P2(q[0], q[1]), b: P2(q[2], q[3]), from: 0, fill: true }))],
    floors, cornice: tower ? { h: crownH, proj: 0.4, frieze: STONE, corbel: STONE, cap: STONE } : { h: crownH, proj: 0.08, frieze: WALL, corbel: WALL, cap: 'paint' }, crown: 'corbel', heads: 'lintel', tint, roofH: f.h, reveal: tower ? 0.24 : 0.12, faces, blades: [], phase: f.id % 6,
    ...(tower ? { piers: { fromFloor: 1 + base, toFloor: nUp - 2, mat: WALL, w: 0.75, proj: 0.2 } } : {}),
  } };
}
