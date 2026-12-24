/**
 * A flat BVH for the light bake: binned SAH build, stack traversal over typed arrays, nothing allocated per ray. Everything
 * lives in SharedArrayBuffers so the bake's worker threads trace the same copy.
 * Nodes: 8 floats [min xyz, max xyz] in `box` (6 used) and two ints in `node`: count > 0 ? (first tri, count) : (left child, 0);
 * the right child is left + 1. Triangles are stored in leaf order as v0, e1, e2 (9 floats); `tri` maps back to the soup.
 */
export interface Bvh { box: Float32Array; node: Int32Array; verts: Float32Array; tri: Uint32Array }
const f32 = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4)), i32 = (n: number) => new Int32Array(new SharedArrayBuffer(n * 4));
const BINS = 16, LEAF_MAX = 4;

export function buildBvh(P: Float32Array, I: Uint32Array): Bvh {
  const n = I.length / 3, lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ord = new Uint32Array(new SharedArrayBuffer(n * 4));
  for (let t = 0; t < n; t++) { ord[t] = t; for (let c = 0; c < 3; c++) { const a = P[I[t * 3] * 3 + c], b = P[I[t * 3 + 1] * 3 + c], d = P[I[t * 3 + 2] * 3 + c]; lo[t * 3 + c] = Math.min(a, b, d); hi[t * 3 + c] = Math.max(a, b, d); } }
  const box = new Float32Array(n * 2 * 6), node = new Int32Array(n * 2 * 2); let used = 1;
  const stack = [0, 0, n]; // node, start, count
  const bb = new Float32Array(BINS * 6), bn = new Int32Array(BINS), rArea = new Float32Array(BINS), cb = new Float64Array(6), acc = new Float32Array(6); // cb in doubles: a rounded centroid bound put bins out of range
  const reset = (a: Float32Array | Float64Array, o: number) => { a[o] = a[o + 1] = a[o + 2] = Infinity; a[o + 3] = a[o + 4] = a[o + 5] = -Infinity; };
  const area = (a: Float32Array, o: number) => { const x = a[o + 3] - a[o], y = a[o + 4] - a[o + 1], z = a[o + 5] - a[o + 2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  while (stack.length) {
    const cnt = stack.pop()!, st = stack.pop()!, id = stack.pop()!, o = id * 6;
    reset(box, o); reset(cb, 0);
    for (let k = st; k < st + cnt; k++) { const t = ord[k] * 3; for (let c = 0; c < 3; c++) {
      if (lo[t + c] < box[o + c]) box[o + c] = lo[t + c]; if (hi[t + c] > box[o + 3 + c]) box[o + 3 + c] = hi[t + c];
      const m = (lo[t + c] + hi[t + c]) / 2; if (m < cb[c]) cb[c] = m; if (m > cb[3 + c]) cb[3 + c] = m; } }
    let best = Infinity, bAx = -1, bBin = 0;
    if (cnt > LEAF_MAX) for (let ax = 0; ax < 3; ax++) {
      const w = cb[3 + ax] - cb[ax]; if (w < 1e-6) continue; const k = BINS / w * 0.99999;
      bn.fill(0); for (let b = 0; b < BINS; b++) reset(bb, b * 6);
      for (let q = st; q < st + cnt; q++) { const t = ord[q] * 3, b = Math.floor(((lo[t + ax] + hi[t + ax]) / 2 - cb[ax]) * k), d = b * 6; bn[b]++; for (let c = 0; c < 3; c++) { if (lo[t + c] < bb[d + c]) bb[d + c] = lo[t + c]; if (hi[t + c] > bb[d + 3 + c]) bb[d + 3 + c] = hi[t + c]; } }
      reset(acc, 0); let rn = 0;
      for (let b = BINS - 1; b > 0; b--) { rn += bn[b]; for (let c = 0; c < 3; c++) { acc[c] = Math.min(acc[c], bb[b * 6 + c]); acc[3 + c] = Math.max(acc[3 + c], bb[b * 6 + 3 + c]); } rArea[b] = area(acc, 0) * rn; }
      reset(acc, 0); let ln = 0;
      for (let b = 0; b < BINS - 1; b++) { ln += bn[b]; for (let c = 0; c < 3; c++) { acc[c] = Math.min(acc[c], bb[b * 6 + c]); acc[3 + c] = Math.max(acc[3 + c], bb[b * 6 + 3 + c]); } if (!ln || ln === cnt) continue; const s = area(acc, 0) * ln + rArea[b + 1]; if (s < best) { best = s; bAx = ax; bBin = b; } }
    }
    if (bAx < 0) { node[id * 2] = st; node[id * 2 + 1] = cnt; continue; }
    const k = BINS / (cb[3 + bAx] - cb[bAx]) * 0.99999; let i = st, j = st + cnt - 1;
    while (i <= j) { const t = ord[i] * 3; if (Math.floor(((lo[t + bAx] + hi[t + bAx]) / 2 - cb[bAx]) * k) <= bBin) i++; else { const s = ord[i]; ord[i] = ord[j]; ord[j--] = s; } }
    if (i === st || i === st + cnt) throw new Error('bvh: empty split');
    const l = used; used += 2; node[id * 2] = l; node[id * 2 + 1] = 0;
    stack.push(l, st, i - st, l + 1, i, st + cnt - i);
  }
  const verts = f32(n * 9), B = f32(used * 6), N = i32(used * 2); B.set(box.subarray(0, used * 6)); N.set(node.subarray(0, used * 2));
  for (let k = 0; k < n; k++) { const t = ord[k] * 3; for (let c = 0; c < 3; c++) { const a = P[I[t] * 3 + c]; verts[k * 9 + c] = a; verts[k * 9 + 3 + c] = P[I[t + 1] * 3 + c] - a; verts[k * 9 + 6 + c] = P[I[t + 2] * 3 + c] - a; } }
  return { box: B, node: N, verts, tri: ord };
}

/** One tracer per thread. closest(): the soup triangle hit, or -1; the hit distance is in `t`, and `back` says whether it was seen from behind. */
export class Tracer {
  t = 0; back = false;
  private st = new Int32Array(96); private sd = new Float64Array(96);
  constructor(private b: Bvh) {}
  closest(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmax = 1e9, any = false): number {
    const { box: B, node: N, verts: V, tri } = this.b, st = this.st, sd = this.sd;
    const ix = 1 / (dx || 1e-20), iy = 1 / (dy || 1e-20), iz = 1 / (dz || 1e-20); // no zero divisions: NaN would skip boxes
    let best = tmax, hit = -1, back = false, sp = 0, cur = 0;
    for (;;) {
      const c = N[cur * 2 + 1], f = N[cur * 2];
      if (c > 0) {
        for (let k = f, o = f * 9; k < f + c; k++, o += 9) {
          const ax = V[o + 3], ay = V[o + 4], az = V[o + 5], bx = V[o + 6], by = V[o + 7], bz = V[o + 8];
          const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz;
          if (det > -1e-12 && det < 1e-12) continue;
          const inv = 1 / det, tx = ox - V[o], ty = oy - V[o + 1], tz = oz - V[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
          const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
          const t = (bx * qx + by * qy + bz * qz) * inv; if (t > 1e-4 && t < best) { best = t; hit = k; back = det < 0; if (any) { this.t = t; return tri[k]; } }
        }
      } else {
        let o = f * 6;
        let a = (B[o] - ox) * ix, b = (B[o + 3] - ox) * ix, lo0 = a < b ? a : b, hi0 = a < b ? b : a;
        a = (B[o + 1] - oy) * iy; b = (B[o + 4] - oy) * iy; if (a > b) { const s = a; a = b; b = s; } if (a > lo0) lo0 = a; if (b < hi0) hi0 = b;
        a = (B[o + 2] - oz) * iz; b = (B[o + 5] - oz) * iz; if (a > b) { const s = a; a = b; b = s; } if (a > lo0) lo0 = a; if (b < hi0) hi0 = b;
        o += 6;
        a = (B[o] - ox) * ix; b = (B[o + 3] - ox) * ix; let lo1 = a < b ? a : b, hi1 = a < b ? b : a;
        a = (B[o + 1] - oy) * iy; b = (B[o + 4] - oy) * iy; if (a > b) { const s = a; a = b; b = s; } if (a > lo1) lo1 = a; if (b < hi1) hi1 = b;
        a = (B[o + 2] - oz) * iz; b = (B[o + 5] - oz) * iz; if (a > b) { const s = a; a = b; b = s; } if (a > lo1) lo1 = a; if (b < hi1) hi1 = b;
        // a hair of slack so rays along an axis-aligned wall don't slip between boxes
        const h0 = hi0 * 1.0000004 >= lo0 && hi0 > 0 && lo0 < best, h1 = hi1 * 1.0000004 >= lo1 && hi1 > 0 && lo1 < best;
        if (h0 && h1) { const near = lo0 <= lo1 ? f : f + 1; st[sp] = near === f ? f + 1 : f; sd[sp++] = near === f ? lo1 : lo0; cur = near; continue; }
        if (h0) { cur = f; continue; } if (h1) { cur = f + 1; continue; }
      }
      do { if (!sp) { this.t = best; this.back = back; return hit < 0 ? -1 : tri[hit]; } sp--; } while (sd[sp] >= best);
      cur = st[sp];
    }
  }
}
