/**
 * Mirrors of the street (docs/engine/STEP3.md): the arithmetic. The whole sphere round a point folded into a square, corrected for where in the street one stands.
 * Pure; tests/mirrorMap.test.ts. The shader text in mirrorWgsl.ts does the same.
 */
export type V3 = readonly [number, number, number];
/** x0, z0, x1, z1 of the open street round the point, up to the fronts, and the ground's height */
export interface MirrorPoint { x: number; y: number; z: number; box: readonly [number, number, number, number]; ground: number }
export const MIRROR_POINTS = 6, MIRROR_SIZE = 512, /** texels round each square that repeat the far side, so that the sampler may blend over the fold */ MIRROR_EDGE = 2;
/** where the four levels of softness lie in a point's block of 512 x 768: x, y, size */
export const MIRROR_LEVELS = [[0, 0, 512], [0, 512, 256], [256, 512, 128], [384, 512, 64]] as const;
export const MIRROR_BLOCK = [512, 768] as const, MIRROR_COLUMNS = 3, MIRROR_ATLAS = [MIRROR_BLOCK[0] * MIRROR_COLUMNS, MIRROR_BLOCK[1] * (MIRROR_POINTS / MIRROR_COLUMNS)] as const;
const sign = (v: number) => (v < 0 ? -1 : 1);
/** direction -> 0..1 squared; up is the middle */
export function fold(d: V3): [number, number] { const l = Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]), x = d[0] / l, z = d[2] / l; const u = d[1] >= 0 ? x : (1 - Math.abs(z)) * sign(x), v = d[1] >= 0 ? z : (1 - Math.abs(x)) * sign(z); return [u * 0.5 + 0.5, v * 0.5 + 0.5]; }
/** back; outside 0..1 it goes on over the fold, for the edge texels */
export function unfold(u0: number, v0: number): V3 { let u = u0 * 2 - 1, v = v0 * 2 - 1; if (Math.abs(u) > 1) { u = sign(u) * (2 - Math.abs(u)); v = -v; } if (Math.abs(v) > 1) { v = sign(v) * (2 - Math.abs(v)); u = -u; } let y = 1 - Math.abs(u) - Math.abs(v), x = u, z = v; if (y < 0) { x = (1 - Math.abs(v)) * sign(u); z = (1 - Math.abs(u)) * sign(v); } const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
/** seen from the mirror point: the direction to what a ray from p along r meets, the fronts of the street or its ground */
export function toward(m: MirrorPoint, p: V3, r: V3): V3 {
  const [x0, z0, x1, z1] = m.box, tx = r[0] > 1e-4 ? (x1 - p[0]) / r[0] : r[0] < -1e-4 ? (x0 - p[0]) / r[0] : 1e4, tz = r[2] > 1e-4 ? (z1 - p[2]) / r[2] : r[2] < -1e-4 ? (z0 - p[2]) / r[2] : 1e4, ty = r[1] < -1e-4 ? (m.ground - p[1]) / r[1] : 1e4;
  const t = Math.min(Math.max(Math.min(tx, tz), 0.5), Math.max(ty, 0.05)); return [p[0] + r[0] * t - m.x, p[1] + r[1] * t - m.y, p[2] + r[2] * t - m.z];
}
/** the open box round a point from the free lengths of rays: [to -x, +x, -z, +z], each several beside each other; the middle one counts, so a lamp post or a gap does not */
export function boxFrom(x: number, z: number, free: readonly (readonly number[])[]): [number, number, number, number] { const mid = (a: readonly number[]) => [...a].sort((p, q) => p - q)[a.length >> 1]; return [x - mid(free[0]), z - mid(free[2]), x + mid(free[1]), z + mid(free[3])]; }
/** the middle of a crossing: open on all four sides. No street of its own, so no box would be right for the panes at its corners; the points up and down the streets serve them */
export const openAllRound = (x: number, z: number, b: readonly [number, number, number, number]) => Math.min(x - b[0], z - b[1], b[2] - x, b[3] - z) > 24;
/** how much a point counts at p: only in its own piece of street, up to its fronts */
export function belongs(m: MirrorPoint, p: V3): number { const [x0, z0, x1, z1] = m.box, o = Math.max(x0 - p[0], p[0] - x1, z0 - p[2], p[2] - z1, 1.5) - 1.5; return 1 / (1 + o * o); }
/** the points to keep for a camera: nearest first, none closer than `apart` to one before */
export function wanted(points: readonly { x: number; z: number }[], x: number, z: number, most = MIRROR_POINTS, reach = 110, not?: ReadonlySet<number>): number[] { return points.map((p, i) => ({ i, d: Math.hypot(p.x - x, p.z - z) })).filter((q) => q.d < reach && !not?.has(q.i)).sort((a, b) => a.d - b.d).slice(0, most).map((q) => q.i); }
/** points along the streets' middle lines, about 40 m apart, none closer than 24 m to another */
export function streetPoints(streets: readonly { p: readonly number[] }[], every = 40, apart = 24): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [], cells = new Map<string, { x: number; z: number }[]>(), key = (x: number, z: number) => `${Math.floor(x / apart)},${Math.floor(z / apart)}`;
  const add = (x: number, z: number) => { const i = Math.floor(x / apart), j = Math.floor(z / apart); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (cells.get(`${i + a},${j + b}`)?.some((q) => Math.hypot(q.x - x, q.z - z) < apart)) return; const q = { x, z }, k = key(x, z); (cells.get(k) ?? cells.set(k, []).get(k)!).push(q); out.push(q); };
  for (const { p } of streets) for (let k = 0; k + 3 < p.length; k += 2) { const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / every)); for (let i = 0; i <= n; i++) add(p[k] + (dx * i) / n, p[k + 1] + (dz * i) / n); }
  return out;
}
