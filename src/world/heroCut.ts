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
/** an outline of any shape (x, z, x, z …) whose whole shell goes, walls and roofs, up to height h */
export interface CutPoly { ring: number[]; h: number }
export interface HeroCut { id: string; rects: Rect[]; detailRects: Rect[]; polys?: CutPoly[]; /** a landmark with its own version for any distance (ExteriorHeroes): the plain far shell goes too */ distant?: boolean }
/** the shell triangles a cut removed, for physics only */
export interface CutShell { position: Float32Array; index: Uint32Array }

const E = 0.06; // m: a corner on the rect's edge counts as inside

/** Drops the triangles inside `rects` (chunk-local) from m's index in place of a new index; returns the removed ones. */
export function cutMesh(m: MeshArrays, rects: Rect[]): { m: MeshArrays; removed: number[] } {
  const P = m.position, I = m.index, removed: number[] = [];
  if (!rects.length || !I.length) return { m, removed };
  const n = P.length / 3, inside = new Uint8Array(n), isIn = (v: number, r: Rect) => { const x = P[v * 3], z = P[v * 3 + 2]; return x > r[0] - E && x < r[1] + E && z > r[2] - E && z < r[3] + E; };
  for (let v = 0; v < n; v++) if (rects.some((r) => isIn(v, r))) inside[v] = 1;
  // all three in the SAME rect: a return wall between two fronts (each end in the other's rect) stays, and so does a roof on four fronts
  const cut = (a: number, b: number, c: number) => rects.some((r) => isIn(a, r) && isIn(b, r) && isIn(c, r));
  const keep: number[] = [];
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (inside[a] && inside[b] && inside[c] && cut(a, b, c)) removed.push(a, b, c); else keep.push(a, b, c);
  }
  if (!removed.length) return { m, removed };
  return { m: { ...m, index: new Uint32Array(keep) }, removed };
}

/** The same for outlines: a roof triangle goes when its middle lies inside, a wall when both its ends stand on or in the outline and it looks
 *  out of it (a neighbor's wall on the shared lot line looks in, and stays). */
export function cutPolys(m: MeshArrays, polys: CutPoly[]): { m: MeshArrays; removed: number[] } {
  const P = m.position, I = m.index, keep: number[] = [], removed: number[] = []; if (!polys.length || !I.length) return { m, removed };
  const inside = (r: number[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const edge = (r: number[], x: number, z: number) => { let d = 1e9; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ex = r[i] - r[j], ez = r[i + 1] - r[j + 1], u = Math.max(0, Math.min(1, ((x - r[j]) * ex + (z - r[j + 1]) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - r[j] - ex * u, z - r[j + 1] - ez * u)); } return d; };
  const box = polys.map((p) => { const x = p.ring.filter((_, i) => !(i % 2)), z = p.ring.filter((_, i) => i % 2); return [Math.min(...x) - 0.2, Math.max(...x) + 0.2, Math.min(...z) - 0.2, Math.max(...z) + 0.2]; });
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], x = v.map((q) => P[q * 3]), y = v.map((q) => P[q * 3 + 1]), z = v.map((q) => P[q * 3 + 2]);
    const plan = Math.abs((x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0])) / 2, mx = (x[0] + x[1] + x[2]) / 3, mz = (z[0] + z[1] + z[2]) / 3;
    const cut = polys.some((p, k) => { const b = box[k]; if (!x.every((q, i) => q > b[0] && q < b[1] && z[i] > b[2] && z[i] < b[3])) return false;
      if (plan > 0.05) return inside(p.ring, mx, mz);
      const nx = m.normal[v[0] * 3], nz = m.normal[v[0] * 3 + 2]; if (edge(p.ring, mx, mz) < 0.12 && inside(p.ring, mx + nx * 0.3, mz + nz * 0.3)) return false; // it looks into the outline: the neighbor's
      return Math.max(...y) - Math.min(...y) < p.h + 4 && x.every((q, i) => inside(p.ring, q, z[i]) || edge(p.ring, q, z[i]) < 0.12) && (inside(p.ring, mx, mz) || edge(p.ring, mx, mz) < 0.12); });
    (cut ? removed : keep).push(v[0], v[1], v[2]);
  }
  return removed.length ? { m: { ...m, index: new Uint32Array(keep) }, removed } : { m, removed };
}

/** Drops the triangles whose middle lies inside one of the outlines or within `reach` of its walls. */
function cutNear(m: MeshArrays, rings: number[][], reach: number): MeshArrays {
  if (!rings.length || !m.index.length) return m; const P = m.position, I = m.index, keep: number[] = [];
  const box = rings.map((r) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } return [x0 - reach, x1 + reach, z0 - reach, z1 + reach]; });
  const near = (r: number[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ex = r[i] - r[j], ez = r[i + 1] - r[j + 1], u = Math.max(0, Math.min(1, ((x - r[j]) * ex + (z - r[j + 1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - r[j] - ex * u, z - r[j + 1] - ez * u) < reach) return true; if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; } return c; };
  for (let t = 0; t < I.length; t += 3) { const x = (P[I[t] * 3] + P[I[t + 1] * 3] + P[I[t + 2] * 3]) / 3, z = (P[I[t] * 3 + 2] + P[I[t + 1] * 3 + 2] + P[I[t + 2] * 3 + 2]) / 3; if (!box.some((b, k) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && near(rings[k], x, z))) keep.push(I[t], I[t + 1], I[t + 2]); }
  return keep.length === I.length ? m : { ...m, index: new Uint32Array(keep) };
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
  const c = cutPolys(mesh.buildings, mine.flatMap((q) => (q.polys ?? []).map((p) => ({ h: p.h, ring: p.ring.map((v, i) => v - (i % 2 ? oz : ox)) }))));
  const b = cutMesh(c.m, rects); b.removed.push(...c.removed);
  mesh.buildings = b.m;
  const far = mine.filter((c) => c.distant).flatMap((c) => c.rects.map(local)); if (far.length) mesh.buildingsLod1 = cutMesh(mesh.buildingsLod1, far).m;
  const outlines = mine.flatMap((q) => (q.polys ?? []).map((p) => p.ring.map((v, i) => v - (i % 2 ? oz : ox))));
  mesh.props = cutNear(cutMesh(mesh.props, detailRects).m, outlines, 1.2); // (shell awnings stand 1.4 m out: a faces-only cut left them hanging on the new front)
  mesh.plugs = cutMesh(mesh.plugs, rects).m; // plugUnits keep their vertex starts: vertices are untouched
  mesh.spill = cutMesh(mesh.spill, rects).m;
  mesh.marquee = cutMesh(mesh.marquee, rects).m;
  mesh.detail = mesh.detail.map((d) => cutNear(cutMesh(d, detailRects).m, outlines, 1.2)); // sills, air conditioners and pipes hung on side walls too
  const w = mesh.windows, keepW: number[] = [];
  for (let k = 0; k < w.length; k += 6) {
    const x = w[k], z = w[k + 2];
    if (!detailRects.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) for (let q = 0; q < 6; q++) keepW.push(w[k + q]);
  }
  if (keepW.length !== w.length) mesh.windows = new Float32Array(keepW);
  return { heroes: mine.map((c) => c.id), shell: b.removed.length ? compact(mesh.buildings, b.removed) : null };
}
