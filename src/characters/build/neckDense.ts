/**
 * A finer neck. Our body's skin has triangles of two centimetres on the throat and the upper chest: a low sun drew every one of them,
 * light came through where the head's edge crossed them, and there was nothing to carry cords or an Adam's apple. Each side of a triangle
 * in the region is halved and its middle moved out onto the round surface its ends' normals describe (Phong tessellation); triangles at
 * the region's border are cut to fit, so no gap opens. New vertices go at the end: what others remember by number stays right.
 */
import type { GeoArrays } from './MeshBuilder';

const SIZE = { position: 3, normal: 3, uv: 2, uv1: 3, skinIndex: 4, skinWeight: 4, cA: 3, cB: 3, m0: 4, m1: 4, slot: 1 } as const;
/** `inside`: which skin vertices belong to the region; returns how many triangles were added */
export function denseNeck(g: GeoArrays, skin: number, inside: (x: number, y: number, z: number) => boolean): number {
  const n = g.vertexCount, P = g.position, N = g.normal, on = new Uint8Array(n);
  for (let v = 0; v < n; v++) if (Math.round(g.m1[v * (g.m1.length / n)]) === skin && inside(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])) on[v] = 1;
  // one normal for a place, however many vertices stand there (at the maps' seams), or the seam would open
  const at = new Map<string, number>(), id = new Int32Array(n).fill(-1), sum: number[] = [], rep: number[] = [];
  for (let v = 0; v < n; v++) { if (!on[v]) continue; const k = `${Math.round(P[v * 3] * 1e5)},${Math.round(P[v * 3 + 1] * 1e5)},${Math.round(P[v * 3 + 2] * 1e5)}`; let i = at.get(k); if (i === undefined) { i = sum.length; at.set(k, i); sum.push(0, 0, 0); rep.push(v); } id[v] = i; for (let c = 0; c < 3; c++) sum[i + c] += N[v * 3 + c]; }
  for (let i = 0; i < sum.length; i += 3) { const l = Math.hypot(sum[i], sum[i + 1], sum[i + 2]) || 1; for (let c = 0; c < 3; c++) sum[i + c] /= l; }
  const pairs: number[] = [], mid = new Map<number, number>();
  const half = (a: number, b: number) => { if (!on[a] || !on[b]) return -1; const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * n + hi; let m = mid.get(k); if (m === undefined) { m = n + pairs.length / 2; pairs.push(lo, hi); mid.set(k, m); } return m; };
  const out: number[] = [], I = g.index, T0 = g.triangleCount;
  for (let t = 0; t < T0 * 3; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], ab = half(a, b), bc = half(b, c), ca = half(c, a), k = +(ab >= 0) + +(bc >= 0) + +(ca >= 0);
    if (!k) out.push(a, b, c);
    else if (k === 3) out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    else if (k === 1) { if (ab >= 0) out.push(a, ab, c, ab, b, c); else if (bc >= 0) out.push(b, bc, a, bc, c, a); else out.push(c, ca, b, ca, a, b); }
    else if (ab < 0) out.push(c, ca, bc, ca, a, b, ca, b, bc);
    else if (bc < 0) out.push(a, ab, ca, ab, b, c, ab, c, ca);
    else out.push(b, bc, ab, bc, c, a, bc, a, ab);
  }
  const add = pairs.length / 2; if (!add) return 0;
  const G = g as unknown as Record<string, Float32Array | Uint16Array>;
  for (const k in SIZE) {
    const A = G[k]; if (!A?.length) continue; const s = Math.round(A.length / n), B = new (A.constructor as Float32ArrayConstructor)((n + add) * s) as Float32Array | Uint16Array; B.set(A); G[k] = B; if (k === 'skinIndex' || k === 'skinWeight') continue;
    for (let i = 0; i < add; i++) for (let c = 0; c < s; c++) B[(n + i) * s + c] = (A[pairs[i * 2] * s + c] + A[pairs[i * 2 + 1] * s + c]) / 2;
  }
  const Q = g.position, M = g.normal, J = g.skinIndex, W = g.skinWeight;
  for (let i = 0; i < add; i++) {
    const v = n + i, a = pairs[i * 2], b = pairs[i * 2 + 1];
    // (worked out from the places, in one order, not from this copy of them: a rounding apart, the copies went separate ways at the next halving and a
    // line of black dots opened down the breastbone)
    const two = [id[a], id[b]].sort((p, q) => p - q), [ra, rb] = [rep[two[0] / 3], rep[two[1] / 3]], x = (P[ra * 3] + P[rb * 3]) / 2, y = (P[ra * 3 + 1] + P[rb * 3 + 1]) / 2, z = (P[ra * 3 + 2] + P[rb * 3 + 2]) / 2; let ox = 0, oy = 0, oz = 0;
    for (const q of two) { const e = rep[q / 3], nx = sum[q], ny = sum[q + 1], nz = sum[q + 2], h = (P[e * 3] - x) * nx + (P[e * 3 + 1] - y) * ny + (P[e * 3 + 2] - z) * nz; ox += nx * h; oy += ny * h; oz += nz * h; }
    Q[v * 3] = x + ox * 0.25; Q[v * 3 + 1] = y + oy * 0.25; Q[v * 3 + 2] = z + oz * 0.25;
    const l = Math.hypot(M[v * 3], M[v * 3 + 1], M[v * 3 + 2]) || 1; for (let c = 0; c < 3; c++) M[v * 3 + c] /= l;
    const m = new Map<number, number>(); for (const e of [ra, rb]) /* (one source for all copies here too, or they part when the body moves) */ for (let c = 0; c < 4; c++) { const w = W[e * 4 + c]; if (w > 0) m.set(J[e * 4 + c], (m.get(J[e * 4 + c]) ?? 0) + w); }
    const top = [...m].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, 4), tot = top.reduce((s, q) => s + q[1], 0) || 1; for (let c = 0; c < 4; c++) { J[v * 4 + c] = top[c]?.[0] ?? 0; W[v * 4 + c] = (top[c]?.[1] ?? 0) / tot; }
  }
  g.index = Uint32Array.from(out); g.vertexCount = n + add; g.triangleCount = out.length / 3; return g.triangleCount - T0;
}

/** The region's normals eased into each other (`times` steps to the neighbours): the breastbone's groove and the old triangles' own slants
 *  caught a low sun as a bright crack down the chest. The outermost row keeps its own, so nothing shows at the border. */
export function easeNormals(g: GeoArrays, skin: number, inside: (x: number, y: number, z: number) => boolean, times = 8): void {
  const n = g.vertexCount, P = g.position, N = g.normal, s1 = g.m1.length / n, id = new Int32Array(n).fill(-1), at = new Map<string, number>(); let m = 0;
  for (let v = 0; v < n; v++) { if (Math.round(g.m1[v * s1]) !== skin || !inside(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])) continue; const k = `${Math.round(P[v * 3] * 1e5)},${Math.round(P[v * 3 + 1] * 1e5)},${Math.round(P[v * 3 + 2] * 1e5)}`; let i = at.get(k); if (i === undefined) at.set(k, (i = m++)); id[v] = i; }
  let A = new Float32Array(m * 3); const unit = (a: Float32Array) => { for (let i = 0; i < m * 3; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1; a[i] /= l; a[i + 1] /= l; a[i + 2] /= l; } };
  for (let v = 0; v < n; v++) if (id[v] >= 0) for (let c = 0; c < 3; c++) A[id[v] * 3 + c] += N[v * 3 + c]; unit(A);
  const fixed = new Uint8Array(m), E: number[] = [];
  for (let t = 0; t < g.triangleCount * 3; t += 3) { const q = [id[g.index[t]], id[g.index[t + 1]], id[g.index[t + 2]]]; if (q.every((i) => i < 0)) continue; const edge = q.some((i) => i < 0); for (let c = 0; c < 3; c++) { if (q[c] < 0) continue; if (edge) fixed[q[c]] = 1; else E.push(q[c], q[(c + 1) % 3]); } }
  for (let k = 0; k < times; k++) { const B = A.slice(); for (let i = 0; i < E.length; i += 2) for (let c = 0; c < 3; c++) { B[E[i] * 3 + c] += A[E[i + 1] * 3 + c]; B[E[i + 1] * 3 + c] += A[E[i] * 3 + c]; } unit(B); for (let i = 0; i < m; i++) if (fixed[i]) for (let c = 0; c < 3; c++) B[i * 3 + c] = A[i * 3 + c]; A = B; }
  for (let v = 0; v < n; v++) if (id[v] >= 0 && !fixed[id[v]]) for (let c = 0; c < 3; c++) N[v * 3 + c] = A[id[v] * 3 + c];
}
