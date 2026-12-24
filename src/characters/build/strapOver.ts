/**
 * A shoulder strap lies on the clothes that are worn. The strap is drawn with the body (accessories.ts), before the draped kit is fitted, and lay
 * under coats and full blouses: black slits across the chest and the back where it dipped in and out. Each of its vertices moves out from the
 * chest's middle until it clears the cloth, with its neighbours. In place.
 */
import type * as THREE from 'three/webgpu';
import { KIND } from './MeshBuilder';
import { mixWeights } from './garmentFit';

const CLEAR = 0.007, FAR = 0.07, NEAR = 0.03;
/** the strap's own roughness and grime (accessories.ts strapLeather): nothing else has them */
const isStrap = (m0: THREE.BufferAttribute, m1: THREE.BufferAttribute, v: number) => m1.getX(v) === KIND.leather && Math.abs(m0.getZ(v) - 0.64) < 1e-3 && Math.abs(m1.getY(v) - 0.16) < 1e-3;

export function strapOver(body: THREE.BufferGeometry, cloth: Float32Array, idx: ArrayLike<number>, lift: number, chest: [number, number, number], /** the cloth's bone weights (0..1): the strap goes along with what it lies on */ sj?: ArrayLike<number>, sw?: ArrayLike<number>): number {
  const P = body.attributes.position as THREE.BufferAttribute, m0 = body.attributes.m0 as THREE.BufferAttribute | undefined, m1 = body.attributes.m1 as THREE.BufferAttribute | undefined; if (!m0 || !m1) return 0;
  const S: number[] = []; for (let v = 0; v < P.count; v++) if (isStrap(m0, m1, v)) S.push(v); if (!S.length) return 0;
  const cell = 0.05, grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (x + 64) * 65536 + (y + 64) * 256 + z + 64;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, lo = [0, 0, 0], hi = [0, 0, 0];
    for (let k = 0; k < 3; k++) { lo[k] = Math.floor(Math.min(cloth[a + k], cloth[b + k], cloth[c + k]) / cell); hi[k] = Math.floor(Math.max(cloth[a + k], cloth[b + k], cloth[c + k]) / cell); }
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), g = grid.get(k); if (g) g.push(i); else grid.set(k, [i]); }
  }
  // the outmost cloth along a direction, from a little inside the strap to FAR outside it
  const reach = (o: number[], d: number[]) => {
    let best = -Infinity, tri: number[] = [], w3: number[] = []; const seen = new Set<number>();
    for (let s = -NEAR; s <= FAR; s += 0.02) for (const i of grid.get(key(Math.floor((o[0] + d[0] * s) / cell), Math.floor((o[1] + d[1] * s) / cell), Math.floor((o[2] + d[2] * s) / cell))) ?? []) {
      if (seen.has(i)) continue; seen.add(i);
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, e1 = [0, 1, 2].map((k) => cloth[b + k] - cloth[a + k]), e2 = [0, 1, 2].map((k) => cloth[c + k] - cloth[a + k]), t = [0, 1, 2].map((k) => o[k] - cloth[a + k]);
      const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) continue;
      const u = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (u < 0 || u > 1) continue;
      const q = [t[1] * e1[2] - t[2] * e1[1], t[2] * e1[0] - t[0] * e1[2], t[0] * e1[1] - t[1] * e1[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
      const r = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (r > -NEAR && r < FAR && r > best) { best = r; tri = [idx[i], idx[i + 1], idx[i + 2]]; w3 = [1 - u - w, u, w]; }
    }
    return { best, tri, w3 };
  };
  const at = S.map((v) => [P.getX(v), P.getY(v) - lift, P.getZ(v)]), dir = at.map((p) => { const d = [p[0] - chest[0], Math.max(0, p[1] - chest[1]) * 1.6, p[2] - chest[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return d.map((x) => x / l); });
  const hit = at.map((p, i) => reach(p, dir[i])), need = hit.map((h) => Math.max(0, h.best + CLEAR));
  const bj = body.attributes.skinIndex, bw = body.attributes.skinWeight; if (sj && sw) hit.forEach((h, i) => { if (h.tri.length) mixWeights(bj.array as Uint16Array, bw.array as Float32Array, S[i], sj, sw, 1, h.tri, h.w3, 1); });
  let moved = 0;
  at.forEach((p, i) => {
    let m = 0, sum = 0, n = 0; at.forEach((q, j) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < 0.035) { m = Math.max(m, need[j]); } if (d < 0.07) { sum += need[j]; n++; } });
    const k = Math.max(m, sum / n); if (k < 1e-4) return;
    P.setXYZ(S[i], P.getX(S[i]) + dir[i][0] * k, P.getY(S[i]) + dir[i][1] * k, P.getZ(S[i]) + dir[i][2] * k); moved++;
  });
  if (moved) P.needsUpdate = bj.needsUpdate = bw.needsUpdate = true; return moved;
}
