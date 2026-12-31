/**
 * One draw per material across all hero buildings (PERF, 9.5: facade main pass to ≤ 35 draws on Medium, ≤ 10 on Low), in
 * place of one per material per hero. Pure: arrays in, arrays out; engine owns the meshes.
 *
 * A merged buffer holds every installed hero; each hero owns a run of the index, so showing or hiding one only rewrites
 * the index (`indexFor`). Hero arrays are already in world space. On Low `foldLow` first moves small trims into a
 * neighbour's material, with the difference in average albedo carried in the vertex colour.
 */
import { EXT_MATS } from './materials';
import type { Arrays, MatKey } from './kit';

/** each set's average linear albedo (measured from the 512 px KTX2s, 2026-12-23) */
export const MEAN: Record<string, readonly [number, number, number]> = {
  brick: [0.199, 0.0862, 0.0513], brick_soot: [0.0957, 0.0558, 0.0443], brownstone: [0.0881, 0.0454, 0.0297], brick_paint: [0.3246, 0.2699, 0.1436],
  stone: [0.1824, 0.1124, 0.0747], terracotta: [0.2053, 0.035, 0.009], slate: [0.2313, 0.1991, 0.1699], roof: [0.0799, 0.0799, 0.0672],
  paint: [0.85, 0.85, 0.85], iron: [0.0229, 0.0224, 0.024], shopfront: [0.5714, 0.5335, 0.4574], limestone_smooth: [0.3864, 0.3448, 0.2759], limestone: [0.3864, 0.3448, 0.2759], terracotta_buff: [0.7414, 0.6788, 0.4762],
  sash: [0.19, 0.15, 0.11], roofkit: [1, 1, 1], bronze: [1, 1, 1], // (plain colors, no map)
};
/** Low: from → into. Leaves brick, stone, shopfront, the glasses, globe, fascia and pavespill */
const FOLD: Partial<Record<MatKey, MatKey>> = { brick_soot: 'brick', brownstone: 'brick', terracotta: 'stone', slate: 'stone', roof: 'stone', brick_paint: 'stone', limestone_smooth: 'stone', limestone: 'stone', terracotta_buff: 'stone', iron: 'shopfront', paint: 'shopfront', sash: 'shopfront', roofkit: 'shopfront', bronze: 'shopfront' };

function concat(list: Arrays[]): Arrays {
  const nv = list.reduce((n, a) => n + a.position.length / 3, 0), ni = list.reduce((n, a) => n + a.index.length, 0);
  const o: Arrays = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), color: new Float32Array(nv * 3), index: new Uint32Array(ni) };
  let v = 0, n = 0;
  for (const a of list) {
    o.position.set(a.position, v * 3); o.normal.set(a.normal, v * 3); o.uv.set(a.uv, v * 2); o.color.set(a.color, v * 3);
    for (let i = 0; i < a.index.length; i++) o.index[n + i] = a.index[i] + v;
    v += a.position.length / 3; n += a.index.length;
  }
  return o;
}
/** a two-sided material's triangles again, reversed with flipped normals, for a one-sided target */
function bothSides(a: Arrays): Arrays {
  const back: Arrays = { ...a, normal: a.normal.map((x) => -x), index: new Uint32Array(a.index.length) };
  for (let i = 0; i < a.index.length; i += 3) { back.index[i] = a.index[i]; back.index[i + 1] = a.index[i + 2]; back.index[i + 2] = a.index[i + 1]; }
  return concat([a, back]);
}

export function foldLow(arrays: Partial<Record<MatKey, Arrays>>): Partial<Record<MatKey, Arrays>> {
  const parts = new Map<MatKey, Arrays[]>();
  for (const [key, src] of Object.entries(arrays) as [MatKey, Arrays][]) {
    const to = FOLD[key]; let a = src;
    if (to) {
      const s = EXT_MATS[key], t = EXT_MATS[to], k = [0, 1, 2].map((c) => (MEAN[key][c] * (s.tint?.[c] ?? 1)) / (MEAN[to][c] * (t.tint?.[c] ?? 1)));
      a = { ...src, color: src.color.map((x, i) => x * k[i % 3]), uv: src.uv.map((x) => (x * t.tile) / s.tile) };
      if (s.doubleSide && !t.doubleSide) a = bothSides(a);
    }
    const list = parts.get(to ?? key); if (list) list.push(a); else parts.set(to ?? key, [a]);
  }
  return Object.fromEntries([...parts].map(([k, l]) => [k, l.length > 1 ? concat(l) : l[0]])) as Partial<Record<MatKey, Arrays>>;
}

export interface MergedHeroes {
  arrays: Partial<Record<MatKey, Arrays>>;
  /** the index for a set of visible heroes (hero ids), per material; empty when none of them uses it */
  indexFor(visible: ReadonlySet<string>): Partial<Record<MatKey, Uint32Array>>;
}
export function mergeHeroes(heroes: ReadonlyMap<string, Partial<Record<MatKey, Arrays>>>, lod: 0 | 1 | 2): MergedHeroes {
  const by = new Map<MatKey, { id: string; a: Arrays }[]>();
  for (const [id, raw] of heroes) for (const [k, a] of Object.entries(lod === 2 ? foldLow(raw) : raw) as [MatKey, Arrays][]) { const l = by.get(k); if (l) l.push({ id, a }); else by.set(k, [{ id, a }]); }
  const arrays: Partial<Record<MatKey, Arrays>> = {}, runs = new Map<MatKey, { id: string; from: number; to: number }[]>();
  for (const [k, l] of by) { arrays[k] = concat(l.map((x) => x.a)); let n = 0; runs.set(k, l.map(({ id, a }) => ({ id, from: n, to: (n += a.index.length) }))); }
  return { arrays, indexFor(visible) {
    const out: Partial<Record<MatKey, Uint32Array>> = {};
    for (const [k, rs] of runs) { const full = arrays[k]!.index, on = rs.filter((r) => visible.has(r.id)), o = new Uint32Array(on.reduce((s, r) => s + r.to - r.from, 0)); let n = 0; for (const r of on) { o.set(full.subarray(r.from, r.to), n); n += r.to - r.from; } out[k] = o; }
    return out;
  } };
}
