/** Where a tree's trunk really is, height by height, for things that climb it (vegetation stream, 2026-12-30): read off the bark mesh it is drawn with. */
import * as THREE from 'three/webgpu';
/** a trunk every half meter from 0.25 m up, in the tree's own space: [x, z, radius] */
export type Profile = [number, number, number][];
export interface Trunk { x: number; y: number; z: number; /** place and radius of the bark at a height above the ground (m) */ at(h: number): [x: number, z: number, r: number]; top: number }
export function trunkProfile(pos: ArrayLike<number>, upTo = 7): Profile {
  const out: Profile = []; let cx = 0, cz = 0, r0 = 1.2;
  for (let y = 0.25; y <= upTo; y += 0.5) {
    // the ring of bark round where the trunk was half a meter lower; limbs that have left it are too far out
    let n = 0, sx = 0, sz = 0; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i + 1] - y) < 0.4 && Math.hypot(pos[i] - cx, pos[i + 2] - cz) < r0 * 1.35) { n++; sx += pos[i]; sz += pos[i + 2]; }
    if (n < 4) { const l = out[out.length - 1]; if (!l) return [[0, 0, 0.25]]; out.push([...l]); continue; }
    const x = sx / n, z = sz / n, d: number[] = []; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i + 1] - y) < 0.4 && Math.hypot(pos[i] - cx, pos[i + 2] - cz) < r0 * 1.35) d.push(Math.hypot(pos[i] - x, pos[i + 2] - z));
    d.sort((a, b) => a - b); cx = x; cz = z; r0 = Math.max(0.05, d[d.length >> 1]); out.push([x, z, r0]);
  }
  return out;
}
/** m: the tree's matrix · yaw, thick, fade: as TreeKit widens the trunk at its foot */
export function standing(p: Profile, m: THREE.Matrix4, ground: number, yaw: number, sw: number, s: number, thick: number, fade: number): Trunk {
  const v = new THREE.Vector3(), c = Math.cos(yaw), sn = Math.sin(yaw), e = m.elements;
  const at = (h: number): [number, number, number] => {
    const y = Math.max(0, (h + ground - e[13]) / s), k = Math.min(p.length - 1, Math.max(0, (y - 0.25) / 0.5)), i = Math.min(p.length - 1, Math.floor(k)), j = Math.min(p.length - 1, i + 1), t = k - i, q = [0, 1, 2].map((a) => p[i][a] + (p[j][a] - p[i][a]) * t), u = Math.min(1, y / fade), g = thick + (1 - thick) * u * u * (3 - 2 * u) - 1;
    v.set(q[0], y, q[1]).applyMatrix4(m); return [v.x + (q[0] * c + q[1] * sn) * g * sw, v.z + (-q[0] * sn + q[1] * c) * g * sw, q[2] * sw * (1 + g)];
  };
  const o = at(0); return { x: o[0], y: ground, z: o[1], at, top: 0.25 + 0.5 * (p.length - 1) * s };
}
