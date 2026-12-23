/**
 * Body skin under cloth, in a mesh that holds both (the crowd: kits and our pieces merged by assemble). The kits' hide lists name
 * full-detail vertices; the simplified bodies keep whole triangles for one corner outside the list, and those cut through the
 * cloth: skin showed through the top on 75 of 80 mid-ring peds, 17 of 80 near (tools/characters/top-poke.ts; oversight on
 * board 165). A skin vertex counts as under when cloth facing the same way lies over it, at the vertex and 2 cm to at least three
 * sides (not at a hem's or a neckline's edge; one may miss: an armpit's fold, a gap in the simplified cloth). Triangles wholly under go; the rest tuck their covered corners in. ?oldskinhide
 */
import { JOINT_INDEX as JI } from '../rig';
import { KIND, type GeoArrays } from './MeshBuilder';

export const OLD_SKIN_HIDE = typeof location !== 'undefined' && location.search.includes('oldskinhide');
/** cloth this far in front of the skin covers it, or this far behind it (the skin already came through) */
const OVER = 0.06, BEHIND = 0.05, SIDE = 0.02;

export function hideSkinUnder(main: GeoArrays, joints: Float32Array) {
  const P = main.position, N = main.normal, I = main.index, n = main.vertexCount, cell = 0.05;
  const cloth: number[] = [], grid = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => (x + 64) * 65536 + (y + 64) * 256 + (z + 64);
  for (let i = 0; i < I.length; i += 3) {
    const v = I[i], s = main.slot[v]; if (main.m1[v * 4] !== KIND.cloth || s < 1 || s > 3) continue;
    const t = cloth.length; cloth.push(I[i], I[i + 1], I[i + 2]);
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const a = P[I[i] * 3 + k], b = P[I[i + 1] * 3 + k], c = P[I[i + 2] * 3 + k]; lo[k] = Math.floor((Math.min(a, b, c) - 0.03) / cell); hi[k] = Math.floor((Math.max(a, b, c) + 0.03) / cell); }
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), g = grid.get(k); if (g) g.push(t); else grid.set(k, [t]); }
  }
  if (!cloth.length) return { dropped: 0, tucked: 0 };
  // cloth over the point along the skin's normal? (cells along the ray, 5 cm each)
  const over = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    let last = -1;
    for (let s = -BEHIND; s <= OVER + 1e-6; s += 0.0275) {
      const k = key(Math.floor((x + dx * s) / cell), Math.floor((y + dy * s) / cell), Math.floor((z + dz * s) / cell)); if (k === last) continue; last = k;
      const g = grid.get(k); if (!g) continue;
      for (const t of g) {
        const a = cloth[t] * 3, b = cloth[t + 1] * 3, c = cloth[t + 2] * 3;
        if (N[a] * dx + N[a + 1] * dy + N[a + 2] * dz < 0.05) continue; // (a lining, or the shirt's side beside a bare arm)
        const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const tx = x - P[a], ty = y - P[a + 1], tz = z - P[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > -BEHIND && d < OVER) return true;
      }
    }
    return false;
  };
  // the neck and the shoulders' top stay under a collar (assemble's keepNeck): the head's stitch lands on them
  const neckY = joints[JI.neck_01 * 3 + 1] - 0.07, arms = new Set([JI.upperarm_l, JI.upperarm_r, JI.lowerarm_l, JI.lowerarm_r]);
  const under = new Int8Array(n).fill(-1);
  const isUnder = (v: number) => {
    if (under[v] >= 0) return under[v] === 1;
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], dx = N[v * 3], dy = N[v * 3 + 1], dz = N[v * 3 + 2]; let ok = false;
    let j = main.skinIndex[v * 4], jw = main.skinWeight[v * 4]; for (let k = 1; k < 4; k++) if (main.skinWeight[v * 4 + k] > jw) { jw = main.skinWeight[v * 4 + k]; j = main.skinIndex[v * 4 + k]; }
    if ((y < neckY || arms.has(j)) && over(x, y, z, dx, dy, dz)) {
      // two directions across the normal: level, and the one square to it
      const h = Math.sqrt(dx * dx + dz * dz), ax = h > 0.1 ? dz / h : 1, az = h > 0.1 ? -dx / h : 0, bx = dy * az, by = dz * ax - dx * az, bz = -dy * ax;
let c = 0; for (const [sx, sy, sz] of [[ax, 0, az], [-ax, 0, -az], [bx, by, bz], [-bx, -by, -bz]]) if (over(x + sx * SIDE, y + sy * SIDE, z + sz * SIDE, dx, dy, dz)) c++;
      ok = c >= 3;
    }
    under[v] = ok ? 1 : 0; return ok;
  };
  let o = 0, dropped = 0; const tuck = new Set<number>();
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2];
    if (main.m1[a * 4] === KIND.skin && main.m1[b * 4] === KIND.skin && main.m1[c * 4] === KIND.skin) {
      const ua = isUnder(a), ub = isUnder(b), uc = isUnder(c);
      if (ua && ub && uc) { dropped++; continue; }
      if (ua) tuck.add(a); if (ub) tuck.add(b); if (uc) tuck.add(c);
    }
    I[o++] = a; I[o++] = b; I[o++] = c;
  }
  if (o < I.length) { main.index = I.slice(0, o); main.triangleCount = o / 3; }
  for (const v of tuck) for (let k = 0; k < 3; k++) P[v * 3 + k] -= N[v * 3 + k] * 0.022;
  return { dropped, tucked: tuck.size };
}
