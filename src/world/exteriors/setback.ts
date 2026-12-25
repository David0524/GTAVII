/**
 * The setback loft (the 1916 zoning law's stepped factory-showroom of the 1920s): a stone base over shops, a sheer brick wall to the street-wall
 * height, then terraces back to a small top and its elevator and tank houses. Walls come as vertical runs (one wall plane from its foot to its
 * roof, setback data below), so a sheer front carries no cornice where a terrace starts behind it. All storeys of a building sit on one grid.
 * Rows of the shared grammar, tints of the shared materials: nothing new to compile. Seeded by the building id.
 */
import type { BuildingSpec, FaceSpec, FloorSpec } from './facade';
import type { MatKey } from './kit';
import type { RowFront } from './rowFronts';
import { earclip } from './mass';

type P2 = [number, number]; type V3 = [number, number, number];
/** a wall run [ax, az, bx, bz, foot, top, kind]: 0 looks on a street, 1 on a court or over roofs (built plain), 2 blind on the lot line */
export type SetbackWall = [number, number, number, number, number, number, 0 | 1 | 2];
export interface SetbackData { /** every id of a tower that the map cuts into slices */ slices?: number[]; id: number; walls: SetbackWall[]; /** flat roofs, [height, x, z, x, z …] */ roofs: number[][]; /** the whole outline */ ring: number[]; h: number }
export interface SetbackStyle {
  wall?: MatKey; tint?: BuildingSpec['tint'];
  /** 5 (asked for, never drawn by lot): three sashes a bay, dark metal spandrels between unbroken piers; 0 paired sashes between unbroken piers, 1 broad loft windows, 2 paired and flat, 3 paired over an arcaded base, 4 narrow single windows */
  manner?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  bay?: number; shopH?: number; baseFloors?: number;
  /** storey height, where a roof must lie at an exact level (a roof the player walks on) */
  sto?: number;
  /** which of the brick tones (brickTint) */
  brick?: number;
}

const on = (b: V3, c: V3): V3 => [c[0] / b[0], c[1] / b[1], c[2] / b[2]];
/** the brick set as drawn, clean: its texture's mean times the material's own tint (materials.ts) */
const BRICK_MEAN: V3 = [0.37, 0.2146, 0.1344];
/** sooted brick as drawn reflectance, 15 to 30%: red, plum-brown, tan, liver gray, orange-buff */
const REDS: V3[] = [[0.23, 0.115, 0.078], [0.19, 0.125, 0.1], [0.27, 0.19, 0.135], [0.2, 0.165, 0.14], [0.29, 0.175, 0.105]];
export const brickTint = (i: number): V3 => on(BRICK_MEAN, REDS[i % REDS.length]);
const BUFFS: V3[] = [[0.63, 0.61, 0.5], [0.52, 0.46, 0.36], [0.72, 0.69, 0.57], [0.56, 0.54, 0.5]];
/** shop enamel ten and more years on the street, chalked toward gray: green, near-black, olive drab, slate blue, brown (as multiples of the set's green 0.075 0.118 0.088) */
const ENAMEL: V3[] = [[1.1, 0.88, 0.98], [0.72, 0.52, 0.64], [1.3, 0.88, 0.82], [1.08, 0.82, 1.22], [1.5, 0.76, 0.76]];

/** `prev`: the manner and brick of the house before it in the street, which this one never repeats */
export function setbackSpecs(d: SetbackData, front: RowFront | undefined, style: SetbackStyle = {}, prev?: { manner: number; brick: number }): { specs: BuildingSpec[]; manner: number; brick: number } {
  let r = (Math.imul(d.id, 0x9e3779b1) ^ 0x3a7c15) >>> 0;
  const rnd = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((r ^ (r >>> 13)) >>> 0) / 4294967296; };
  let manner = style.manner ?? Math.floor(rnd() * 5), brick = Math.floor(rnd() * 9);
  if (style.manner === undefined && prev && manner === prev.manner) manner = (manner + 1 + Math.floor(rnd() * 3)) % 5;
  if (prev && brick === prev.brick) brick = (brick + 2) % 9;
  if (style.brick !== undefined) brick = style.brick;
  const buff = style.wall ? style.wall === 'terracotta_buff' : brick >= 6, WALL: MatKey = style.wall ?? (buff ? 'terracotta_buff' : 'brick'), STONE: MatKey = 'limestone_smooth';
  const st = 0.55 + rnd() * 0.42, warm = rnd() * 0.16, tint: BuildingSpec['tint'] = { limestone_smooth: [st, st * (1 - warm * 0.6), st * (1.02 - warm * 1.6)], // gray, cream or tan stone
    shopfront: ENAMEL[Math.floor(rnd() * ENAMEL.length)], paint: ([[0.2, 0.21, 0.215], [0.07, 0.11, 0.085], [0.13, 0.085, 0.06]] as V3[])[Math.floor(rnd() * 3)] };
  if (buff) tint.terracotta_buff = BUFFS[brick % BUFFS.length]; else tint.brick = brickTint(brick);
  if (manner === 5) tint.paint = [0.062, 0.066, 0.066]; // near-black iron
  Object.assign(tint, style.tint);

  const shopH = style.shopH ?? 5.0 + rnd() * 0.7, sto = style.sto ?? 3.6 + rnd() * 0.25, bay = style.bay ?? [3.7, 3.5, 4.1, 3.9, 2.5, 4.5, 2.9, 3.2][manner] + (rnd() - 0.5) * 0.4, base = style.baseFloors ?? 1 + Math.floor(rnd() * 3), CROWN = 1.1;
  /** the storey line nearest a measured height (never under the third) */
  const n = (y: number) => Math.max(3, Math.round((y - CROWN - shopH) / sto)), line = (k: number) => shopH + k * sto, roofAt = (y: number) => line(n(y)) + CROWN;
  /** a wall's foot: a terrace of this building snaps with it; a neighbor's roof takes the storey line below */
  const own = d.roofs.map((q) => q[0]), footOf = (y: number) => (own.some((h) => Math.abs(h - y) < 0.1) ? n(y) : Math.max(0, Math.floor((y - shopH) / sto)));
  const ring: P2[] = []; for (let i = 0; i < d.ring.length; i += 2) ring.push([d.ring[i], d.ring[i + 1]]);
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), bbox: BuildingSpec['bbox'] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const common = { name: `${front?.address || 'setback loft'} (setback)`, address: front?.address ?? '', gameId: d.id, bbox, collapse: 'faces' as const, seat: ring, tint, heads: 'lintel' as const, phase: d.id % 6, sashTo: 8 };

  const floor = (k: number, last: number, w: number): FloorSpec => { // storey k (1 is the first over the shops) of a wall whose top storey is `last`
    const stone = k <= base, top = last > base + 5 && k > last - (manner === 0 ? 2 : 1), belt = k === base || (last > base + 5 && k === last - (manner === 0 ? 2 : 1));
    const f: FloorSpec = { kind: 'paired', h: sto, mat: stone || (top && (manner === 0 || manner === 3)) ? STONE : manner === 0 ? 'brick_soot' : WALL, // (manner 0: dark spandrels between the piers)
      trim: STONE, sill: 0.82, head: sto - 0.62, surround: false, w: Math.min(1.35, w / 2 - 0.55) };
    if (manner === 1) Object.assign(f, { kind: 'single', w: w - 0.95, sill: 0.9, head: sto - 0.45 });
    if (manner === 4) Object.assign(f, { kind: 'single', w: Math.min(1.25, w - 0.9), sill: 0.75, head: sto - 0.75 });
    if (manner === 3 && k === base) Object.assign(f, { kind: 'arched', w: Math.min(2.3, w - 1.1), sill: 0.6, head: sto - 0.42 });
    if (manner === 5) Object.assign(f, { kind: 'triple', w: Math.min(1.12, (w - 0.95 - 0.24) / 3), sill: 0.95, head: sto - 0.5, mat: stone ? STONE : top ? WALL : 'paint' });
    if (manner === 6) return { ...f, kind: 'single', w: w - 0.13, sill: 1.35, head: sto - 0.42, mat: WALL, trim: 'paint' }; // ribbon windows from corner to corner between bands of brick, the frames painted
    if (manner === 7) return { ...f, kind: 'single', w: w - 1.0, sill: 0.85, head: sto - 0.3, mat: 'paint', trim: 'paint' }; // dark glass and dark spandrels between piers that run to the top
    if (belt) f.courseAbove = 0.42;
    return f;
  };
  /** the season's late work: whole floors lit from end to end, by storey of the building, the others mostly dark */
  const late = Array.from({ length: 60 }, () => (rnd() < 0.3 ? 0.88 : 0.13));
  const specs: BuildingSpec[] = [], runs = new Map<string, SetbackWall[]>();
  for (const w of d.walls) { const f = w[4] < 1 ? 0 : footOf(w[4]), t = n(w[5]); if (w[4] >= 1 && t <= f) continue; const k = `${w[4] < 1 ? 'g' : f}:${t}:${w[6]}`; const l = runs.get(k); if (l) l.push(w); else runs.set(k, [w]); }
  for (const [key, list] of [...runs].sort((p, q) => (p[0][0] === 'g' ? 0 : 1) - (q[0][0] === 'g' ? 0 : 1) || +p[0].split(':')[2] - +q[0].split(':')[2])) {
    const [a, b, kind] = key.split(':'), ground = a === 'g', from = ground ? 0 : +a, to = +b, foot = ground ? 0 : line(from) + CROWN - 0.05, lift = ground ? {} : { lift: line(from) }, id = `sb${d.id}_${key.replace(/:/g, '_')}`;
    if (kind === '2') { // blind lot-line walls, from the neighbor's roof (or the terrace) to this wall's top
      specs.push({ ...common, id, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: line(to) + CROWN, reveal: 0, faces: [], blades: [], lots: list.map((w) => ({ a: [w[0], w[1]], b: [w[2], w[3]], from: ground ? 0 : foot })) }); continue;
    }
    const floors: FloorSpec[] = ground && kind === '0' ? [{ kind: 'shop', h: shopH, mat: STONE, trim: STONE, courseAbove: 0.3 }] : ground ? [{ ...floor(1, to, bay), h: shopH, mat: 'brick_soot', courseAbove: undefined }] : [];
    for (let k = from + 1; k <= to; k++) floors.push(floor(k, to, bay));
    const street = kind === '0', faces = list.map((w): FaceSpec => {
      const L = Math.hypot(w[2] - w[0], w[3] - w[1]), q = ground && street ? front?.faces.find((f) => Math.hypot(f[0] - w[0], f[1] - w[1]) < 0.6 && Math.hypot(f[2] - w[2], f[3] - w[3]) < 0.6) : undefined;
      return { a: [w[0], w[1]], b: [w[2], w[3]], kind: 'street', bay, margin: Math.min(0.7, L * 0.07), shopBay: L < 5 ? L : 4.3, hipA: true, hipB: true, ...(q ? { doors: q[4].map((v) => ({ s: v[0], w: Math.max(0.95, v[1]), kindId: v[2] || undefined })) } : {}), ...(street ? {} : { minLod: 2 as const }) };
    });
    const small = to - from < 3 || !street;
    specs.push({ ...common, ...lift, id, floors, faces, lit: floors.map((_, i) => late[(ground ? 0 : from + 1) + i]), blades: ground && street && d.id % 3 === 0 ? [1] : [], cornice: { h: CROWN, proj: manner > 5 ? 0.06 : small ? 0.12 : manner === 1 ? 0.2 : 0.38, frieze: manner === 1 || manner === 6 ? WALL : STONE, corbel: manner === 1 || manner === 6 ? WALL : STONE, cap: STONE }, crown: 'corbel', roofH: line(to) + CROWN - (ground ? 0 : line(from)), reveal: 0.24,
      ...((manner === 0 || manner === 5 || manner === 7) && street ? { piers: { fromFloor: ground ? 1 + (manner === 7 ? 0 : base) : 0, toFloor: manner === 7 ? floors.length - 1 : Math.max(0, floors.length - 3), mat: manner === 7 ? STONE : WALL, w: manner === 5 ? 0.92 : manner === 7 ? 0.86 : 0.7, proj: manner === 5 ? 0.24 : manner === 7 ? 0.4 : 0.18 } } : {}) });
  }
  // terraces: tar inside a parapet
  const roofs = d.roofs.map((q) => { const p: P2[] = []; for (let i = 1; i < q.length; i += 2) p.push([q[i], q[i + 1]]); return { y: roofAt(q[0]) - 0.35, p }; });
  specs.push({ ...common, id: `sb${d.id}_roofs`, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: roofAt(d.h), reveal: 0, faces: [], blades: [],
    build: (k, oy, lod) => { for (const { y, p } of roofs) { k.grime = 0.8; for (const t of earclip(p)) { const v = t.map((i): V3 => [p[i][0], oy + y, p[i][1]]), up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; k.worldPoly('roof', up ? v : [v[0], v[2], v[1]], [0, 1, 0]); } } void lod; },
    proxy: (k, oy) => { for (const { y, p } of roofs) for (const t of earclip(p)) k.worldPoly('shadow', t.map((i): V3 => [p[i][0], oy + y, p[i][1]]), [0, 1, 0]); } });
  specs[0].cut = { ring: d.ring, h: d.h };
  return { specs, manner, brick };
}
