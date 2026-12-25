/**
 * Exteriors hero-block hook, the chunk side (pure data, runs in the chunk worker). A hero building (exteriors'
 * src/world/exteriors, docs/plans/exteriors_slice.md section 6) replaces the procedural shell inside its cut rects:
 * the lod0 shell, props, storefront plugs, spill and marquee triangles inside `rects`, the small detail (AC units,
 * fire escapes, balconies) and the sim's window points inside `detailRects`. The lod1 shell is left alone: beyond the
 * full radius the plain shell is the hero's far LOD. Physics keeps the shell: the cut building triangles come back as
 * a compact position + index mesh that becomes a collider source only (never drawn).
 * Rects are world-space AABBs [x0, x1, z0, z1]; a triangle is cut when all three corners are inside one rect.
 */
import type { ChunkMeshes, MeshArrays } from './meshBuilder';

export type Rect = [number, number, number, number];
export interface HeroCut { id: string; rects: Rect[]; detailRects: Rect[] }
/** the shell triangles a cut removed, for physics only */
export interface CutShell { position: Float32Array; index: Uint32Array }

const E = 0.06; // m: a corner on the rect's edge counts as inside

/** Drops the triangles inside `rects` (chunk-local) from m's index in place of a new index; returns the removed ones. */
export function cutMesh(m: MeshArrays, rects: Rect[]): { m: MeshArrays; removed: number[] } {
  const P = m.position, I = m.index, removed: number[] = [];
  if (!rects.length || !I.length) return { m, removed };
  const n = P.length / 3, inside = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], z = P[v * 3 + 2];
    for (const r of rects) if (x > r[0] - E && x < r[1] + E && z > r[2] - E && z < r[3] + E) { inside[v] = 1; break; }
  }
  const keep: number[] = [];
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (inside[a] && inside[b] && inside[c]) removed.push(a, b, c); else keep.push(a, b, c);
  }
  if (!removed.length) return { m, removed };
  return { m: { ...m, index: new Uint32Array(keep) }, removed };
}

/** A compact copy (positions of the used vertices only) of the triangles `idx` of m. */
function compact(m: MeshArrays, idx: number[]): CutShell {
  const map = new Map<number, number>(), pos: number[] = [], out = new Uint32Array(idx.length);
  for (let k = 0; k < idx.length; k++) {
    let v = map.get(idx[k]);
    if (v === undefined) { v = map.size; map.set(idx[k], v); pos.push(m.position[idx[k] * 3], m.position[idx[k] * 3 + 1], m.position[idx[k] * 3 + 2]); }
    out[k] = v;
  }
  return { position: new Float32Array(pos), index: out };
}

/** The chunk's plain door records, without the steps of those that stand on an exteriors front: the brownstone boxes stuck out of the new front
 *  into the sidewalk (they reach past what a cut takes away). Steps of a room one can enter come from interiors and stay; the front builds its own. */
export function stoopsOff<D extends { x: number; z: number; rise: number }>(doors: D[], cuts: HeroCut[], ox: number, oz: number, reach = 0.6): D[] {
  const on = (d: D) => cuts.some((c) => c.rects.some((r) => d.x + ox > r[0] - reach && d.x + ox < r[1] + reach && d.z + oz > r[2] - reach && d.z + oz < r[3] + reach));
  return doors.map((d) => (d.rise > 0.01 && on(d) ? { ...d, rise: 0 } : d));
}

/** Apply the cuts to a built chunk (ox, oz: the chunk centre in world space). Returns the cut shell, or null. */
export function applyHeroCuts(mesh: ChunkMeshes, cuts: HeroCut[], ox: number, oz: number): { heroes: string[]; shell: CutShell | null } {
  const S2 = 1e9, local = (r: Rect): Rect => [r[0] - ox, r[1] - ox, r[2] - oz, r[3] - oz];
  // only the cuts that touch this chunk's box (the chunk meshes are chunk-local, roughly within +-chunkSize/2)
  const bb = (m: MeshArrays) => { let x0 = S2, x1 = -S2, z0 = S2, z1 = -S2; for (let k = 0; k < m.position.length; k += 3) { const x = m.position[k], z = m.position[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, x1, z0, z1] as Rect; };
  const box = bb(mesh.buildings), hits = (r: Rect) => r[1] > box[0] && r[0] < box[1] && r[3] > box[2] && r[2] < box[3];
  const mine = cuts.filter((c) => c.rects.some((r) => hits(local(r))) || c.detailRects.some((r) => hits(local(r))));
  if (!mine.length) return { heroes: [], shell: null };
  const rects = mine.flatMap((c) => c.rects.map(local)), detailRects = mine.flatMap((c) => c.detailRects.map(local));
  const b = cutMesh(mesh.buildings, rects);
  mesh.buildings = b.m;
  mesh.props = cutMesh(mesh.props, rects).m;
  mesh.plugs = cutMesh(mesh.plugs, rects).m; // plugUnits keep their vertex starts: vertices are untouched
  mesh.spill = cutMesh(mesh.spill, rects).m;
  mesh.marquee = cutMesh(mesh.marquee, rects).m;
  mesh.detail = mesh.detail.map((d) => cutMesh(d, detailRects).m);
  const w = mesh.windows, keepW: number[] = [];
  for (let k = 0; k < w.length; k += 6) {
    const x = w[k], z = w[k + 2];
    if (!detailRects.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) for (let q = 0; q < 6; q++) keepW.push(w[k + q]);
  }
  if (keepW.length !== w.length) mesh.windows = new Float32Array(keepW);
  return { heroes: mine.map((c) => c.id), shell: b.removed.length ? compact(mesh.buildings, b.removed) : null };
}
