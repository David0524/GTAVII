import * as THREE from 'three/webgpu';
import { SLICE_MS, runToEnd } from '../slice';

/**
 * BufferGeometry.computeTangents (three r17x) on flat typed arrays: the same arithmetic in the same order (doubles,
 * written to the Float32 tangent attribute), without the per-vertex Vector3 objects. Three's version took 26 ms on a
 * 20k-vertex ICT head in the build's head stage; this one a few. Indexed geometry with position, normal and uv, and
 * the geometry's groups (or the whole index) as three walks them.
 */
export function fastTangents(geo: THREE.BufferGeometry) { runToEnd(fastTangentsSteps(geo)); }
/** fastTangents sliced for the staged build (slice.ts) */
export function* fastTangentsSteps(geo: THREE.BufferGeometry): Generator<void, void> {
  let t0 = performance.now();
  const index = geo.index, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  if (!index || !P || !N || !U) { geo.computeTangents(); return; }
  // interleaved or normalised attributes: leave them to three
  if ((P as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || (N as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || (U as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || P.normalized || N.normalized || U.normalized) { geo.computeTangents(); return; }
  const n = P.count, p = P.array, nr = N.array, uv = U.array, I = index.array;
  let tA = geo.getAttribute('tangent') as THREE.BufferAttribute | undefined;
  if (!tA || tA.count !== n) { tA = new THREE.BufferAttribute(new Float32Array(4 * n), 4); geo.setAttribute('tangent', tA); }
  const T = tA.array as Float32Array;
  const t1 = new Float64Array(n * 3), t2 = new Float64Array(n * 3), used = new Uint8Array(n);
  const tri = (a: number, b: number, c: number) => {
    used[a] = used[b] = used[c] = 1;
    const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2];
    const bx = p[b * 3] - ax, by = p[b * 3 + 1] - ay, bz = p[b * 3 + 2] - az;
    const cx = p[c * 3] - ax, cy = p[c * 3 + 1] - ay, cz = p[c * 3 + 2] - az;
    const ua = uv[a * 2], va = uv[a * 2 + 1];
    const ubx = uv[b * 2] - ua, uby = uv[b * 2 + 1] - va, ucx = uv[c * 2] - ua, ucy = uv[c * 2 + 1] - va;
    const r = 1.0 / (ubx * ucy - ucx * uby);
    if (!isFinite(r)) return;
    const sx = (bx * ucy + cx * -uby) * r, sy = (by * ucy + cy * -uby) * r, sz = (bz * ucy + cz * -uby) * r;
    const tx = (cx * ubx + bx * -ucx) * r, ty = (cy * ubx + by * -ucx) * r, tz = (cz * ubx + bz * -ucx) * r;
    for (const v of [a, b, c]) { t1[v * 3] += sx; t1[v * 3 + 1] += sy; t1[v * 3 + 2] += sz; t2[v * 3] += tx; t2[v * 3 + 1] += ty; t2[v * 3 + 2] += tz; }
  };
  const groups = geo.groups.length ? geo.groups : [{ start: 0, count: index.count }];
  for (const g of groups) for (let j = g.start, jl = g.start + g.count; j < jl; j += 3) { if ((j & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } tri(I[j], I[j + 1], I[j + 2]); }
  for (let v = 0; v < n; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    if (!used[v]) continue;
    const nx = nr[v * 3], ny = nr[v * 3 + 1], nz = nr[v * 3 + 2];
    const tx = t1[v * 3], ty = t1[v * 3 + 1], tz = t1[v * 3 + 2];
    // Gram-Schmidt: t - n (n . t), normalised (divideScalar(len || 1) = multiplyScalar(1 / s))
    const d = nx * tx + ny * ty + nz * tz;
    let ox = tx - nx * d, oy = ty - ny * d, oz = tz - nz * d;
    // (no texture direction here: any direction square to the normal; one of no length shades pure black)
    if (ox * ox + oy * oy + oz * oz < 1e-20) { if (Math.abs(nx) < 0.8) { ox = 1 - nx * nx; oy = -ny * nx; oz = -nz * nx; } else { ox = -nx * nz; oy = -ny * nz; oz = 1 - nz * nz; } }
    const inv = 1 / (Math.sqrt(ox * ox + oy * oy + oz * oz) || 1);
    ox *= inv; oy *= inv; oz *= inv;
    // handedness: (n x t) . tan2
    const cx = ny * tz - nz * ty, cy = nz * tx - nx * tz, cz = nx * ty - ny * tx;
    const w = cx * t2[v * 3] + cy * t2[v * 3 + 1] + cz * t2[v * 3 + 2] < 0.0 ? -1.0 : 1.0;
    T[v * 4] = ox; T[v * 4 + 1] = oy; T[v * 4 + 2] = oz; T[v * 4 + 3] = w;
  }
  tA.needsUpdate = true;
}
