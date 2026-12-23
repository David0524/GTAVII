/**
 * Layering for the procedural pieces (garments.ts), after the whole outfit is built: every vertex of an inner piece
 * (a shirt under a jacket or coat, trousers under a coat) is ray-cast outwards along its normal; where an outer piece
 * is within 2 cm inside it or less than 4 mm outside it, the inner vertex moves in to 4 mm under the outer surface.
 *
 * The pieces are built at ordered offsets over one shared surface, but the ordering breaks locally: cut loops are
 * relaxed (Taubin) per piece, necklines and collars sit at different heights, hem bands turn in. Seen from behind as
 * pale shirt shards through jackets at the shoulder blades and the back of the neck (engine street shots, lineup
 * from behind: 84 of 391 upper-back shirt vertices sat outside the jacket on a suit).
 */
import type { GeoArrays } from './MeshBuilder';


/** vEnd/iEnd: only the pieces (vertices and triangles emitted before the trims: a collar worn over the lapels stays out) */
/** tucked: the top goes under the bottoms (else the bottoms' waistband goes under the top's hem) */
export function layerPieces(g: GeoArrays, vEnd = g.vertexCount, iEnd = g.index.length, tucked = true): { tested: number; pushed: number } {
  // inner slot → the slots that may cover it (1 top, 2 bottoms, 3 outerwear)
  const OVER: Record<number, number[]> = tucked ? { 1: [2, 3], 2: [3] } : { 1: [3], 2: [1, 3] };
  const outerSlots = new Set([...Object.values(OVER).flat()]);
  const P = g.position, N = g.normal, I = g.index, S = g.slot, cell = 0.04;
  const grid = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => ((Math.floor(x / cell) + 512) * 1024 + (Math.floor(y / cell) + 512)) * 1024 + (Math.floor(z / cell) + 512);
  let any = false;
  for (let i = 0; i < iEnd; i += 3) {
    const s = S[I[i]]; if (!outerSlots.has(s) || S[I[i + 1]] !== s || S[I[i + 2]] !== s) continue;
    any = true;
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(P[a + k], P[b + k], P[c + k]) / cell)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(P[a + k], P[b + k], P[c + k]) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const k = ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
    }
  }
  if (!any) return { tested: 0, pushed: 0 };
  // outer vertices by cell (each vertex in its own cell and the neighbours: a 3 cm search never crosses two cells)
  const vgrid = new Map<number, number[]>();
  for (let i = 0; i < iEnd; i += 3) for (let c = 0; c < 3; c++) {
    const j = I[i + c]; if (!outerSlots.has(S[j])) continue;
    const bx = Math.floor(P[j * 3] / cell), by = Math.floor(P[j * 3 + 1] / cell), bz = Math.floor(P[j * 3 + 2] / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const k = ((bx + dx + 512) * 1024 + (by + dy + 512)) * 1024 + (bz + dz + 512); const l = vgrid.get(k) ?? vgrid.set(k, []).get(k)!; if (l[l.length - 1] !== j) l.push(j);
    }
  }
  let tested = 0, pushed = 0;
  const e1 = [0, 0, 0], e2 = [0, 0, 0], p = [0, 0, 0], tv = [0, 0, 0], q = [0, 0, 0];
  for (let v = 0; v < vEnd; v++) {
    const over = OVER[Math.round(S[v])]; if (!over) continue;
    const o = v * 3, D = [N[o], N[o + 1], N[o + 2]]; if (!D[0] && !D[1] && !D[2]) continue;
    tested++;
    let best = Infinity;
    // the ray spans -2 cm..+4 mm: look in the cells along it
    const seen = new Set<number>();
    for (const s of [-0.02, 0, 0.004]) {
      const k = key(P[o] + D[0] * s, P[o + 1] + D[1] * s, P[o + 2] + D[2] * s);
      if (seen.has(k)) continue; seen.add(k);
      for (const i of grid.get(k) ?? []) {
        if (!over.includes(S[I[i]])) continue;
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
        for (let r = 0; r < 3; r++) { e1[r] = P[b + r] - P[a + r]; e2[r] = P[c + r] - P[a + r]; }
        p[0] = D[1] * e2[2] - D[2] * e2[1]; p[1] = D[2] * e2[0] - D[0] * e2[2]; p[2] = D[0] * e2[1] - D[1] * e2[0];
        const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) continue;
        for (let r = 0; r < 3; r++) tv[r] = P[o + r] - P[a + r];
        const u = (tv[0] * p[0] + tv[1] * p[1] + tv[2] * p[2]) / det; if (u < 0 || u > 1) continue;
        q[0] = tv[1] * e1[2] - tv[2] * e1[1]; q[1] = tv[2] * e1[0] - tv[0] * e1[2]; q[2] = tv[0] * e1[1] - tv[1] * e1[0];
        const w = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
        const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
        if (t > -0.02 && t < 0.004 && t < best) best = t;
      }
    }
    if (best === Infinity) {
      // the ray missed (a relaxed cut edge, a sharp fold): the nearest outer vertex within 3 cm and its tangent plane
      let jb = -1, db = 0.03;
      for (const k of [key(P[o], P[o + 1], P[o + 2])]) for (const j of vgrid.get(k) ?? []) { if (!over.includes(S[j])) continue; const d = Math.hypot(P[j * 3] - P[o], P[j * 3 + 1] - P[o + 1], P[j * 3 + 2] - P[o + 2]); if (d < db) { db = d; jb = j; } }
      if (jb < 0) continue;
      const n = [N[jb * 3], N[jb * 3 + 1], N[jb * 3 + 2]], sd = (P[o] - P[jb * 3]) * n[0] + (P[o + 1] - P[jb * 3 + 1]) * n[1] + (P[o + 2] - P[jb * 3 + 2]) * n[2];
      if (sd < -0.004) continue;
      const mv = -0.004 - sd; P[o] += n[0] * mv; P[o + 1] += n[1] * mv; P[o + 2] += n[2] * mv;
      pushed++; continue;
    }
    const move = best - 0.004; // to 4 mm under the outer surface (move < 0: inwards)
    P[o] += D[0] * move; P[o + 1] += D[1] * move; P[o + 2] += D[2] * move;
    pushed++;
  }
  return { tested, pushed };
}
