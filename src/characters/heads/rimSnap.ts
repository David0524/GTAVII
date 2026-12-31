/**
 * The head's bottom edge laid onto our neck as built. The stitch pulls the head's band to our neck through samplers (rings by height and angle);
 * between their bins it missed the real, faceted neck by a millimetre or two, and a low camera saw the edge stand off (tests/neck-seam.test.ts).
 * Every vertex on the edge moves out or in along its radius onto our skin; the next row stays. The edge takes our skin's
 * bone weights at that spot too: with its own it stood off again as soon as the neck turned.
 */
import type * as THREE from 'three/webgpu';
import { mixWeights } from '../build/garmentFit';

const REACH = 0.012;
/** axis: the neck's centre at a height (bind space, lifted). Returns how many edge vertices moved. */
export function snapRim(body: THREE.BufferGeometry, head: THREE.BufferGeometry, axis: (x: number, y: number, z: number) => { cx: number; cz: number }, below: (x: number, z: number) => number): number {
  const H = head.attributes.position, hk = head.attributes.hkind, hi = head.index, B = body.attributes.position, m1 = body.attributes.m1, bi = body.index;
  if (!hk || !hi || !bi || !m1) return 0;
  // the edge: sides of one triangle only, welded by place
  const key = (i: number) => `${Math.round(H.getX(i) * 1e4)},${Math.round(H.getY(i) * 1e4)},${Math.round(H.getZ(i) * 1e4)}`, at = new Map<string, number>(), wid = new Map<number, number>(), low = (i: number) => H.getY(i) < below(H.getX(i), H.getZ(i));
  const id = (i: number) => { let w = wid.get(i); if (w === undefined) { const k = key(i); w = at.get(k); if (w === undefined) at.set(k, (w = i)); wid.set(i, w); } return w; };
  const sides = new Map<string, number>(); let y0 = Infinity, y1 = -Infinity;
  for (let t = 0; t < hi.count; t += 3) {
    const v = [hi.getX(t), hi.getX(t + 1), hi.getX(t + 2)]; if (hk.getX(v[0]) || hk.getX(v[1]) || hk.getX(v[2]) || !(low(v[0]) || low(v[1]) || low(v[2]))) continue;
    for (let c = 0; c < 3; c++) { const a = id(v[c]), b = id(v[(c + 1) % 3]); if (a === b) continue; const k = a < b ? `${a},${b}` : `${b},${a}`; sides.set(k, (sides.get(k) ?? 0) + 1); }
  }
  const rim = new Set<number>(); for (const [k, n] of sides) if (n === 1) for (const s of k.split(',')) if (low(+s)) rim.add(+s);
  for (const v of rim) { y0 = Math.min(y0, H.getY(v)); y1 = Math.max(y1, H.getY(v)); }
  // our skin round it
  const T: number[] = [], TV: number[] = [];
  for (let t = 0; t < bi.count; t += 3) {
    const v = [bi.getX(t), bi.getX(t + 1), bi.getX(t + 2)]; if (m1.getX(v[0]) || m1.getX(v[1]) || m1.getX(v[2])) continue;
    const ys = v.map((i) => B.getY(i)); if (Math.min(...ys) > y1 || Math.max(...ys) < y0) continue;
    for (const i of v) { T.push(B.getX(i), B.getY(i), B.getZ(i)); TV.push(i); }
  }
  const to = new Map<number, { x: number; z: number; tri: number[]; at: number[] }>();
  for (const v of rim) {
    const x = H.getX(v), y = H.getY(v), z = H.getZ(v), c = axis(x, y, z), r = Math.hypot(x - c.cx, z - c.cz); if (r < 0.01) continue;
    const dx = (x - c.cx) / r, dz = (z - c.cz) / r; let best = Infinity, bt = 0, bu = 0, bw = 0;
    for (let i = 0; i < T.length; i += 9) { // level ray from the axis
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-13) continue;
      const sx = c.cx - T[i], sy = y - T[i + 1], sz = c.cz - T[i + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < -1e-3 || u > 1.001) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dz * qz) / det; if (w < -1e-3 || u + w > 1.001) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (Math.abs(d - r) < Math.abs(best - r)) { best = d; bt = i / 3; bu = u; bw = w; }
    }
    if (Math.abs(best - r) < REACH) to.set(v, { x: c.cx + dx * best, z: c.cz + dz * best, tri: [TV[bt], TV[bt + 1], TV[bt + 2]], at: [1 - bu - bw, bu, bw] });
  }
  const hs = head.attributes.skinIndex, hw = head.attributes.skinWeight, bs = body.attributes.skinIndex, bw_ = body.attributes.skinWeight;
  let n = 0; for (const [i, w] of wid) { const p = to.get(w); if (p) { H.setX(i, p.x); H.setZ(i, p.z); mixWeights(hs.array as Uint16Array, hw.array as Float32Array, i, bs.array, bw_.array, 1, p.tri, p.at, 1); n++; } }
  H.needsUpdate = hs.needsUpdate = hw.needsUpdate = true; return n;
}
