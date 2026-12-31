/**
 * Dry leaves lying about near the eye (vegetation stream, 2026-12-31): last fall's, and a few the June wind took, curled, with an edge and a shadow
 * of their own. The litter further off is a picture on the ground (Litter.ts); within a few meters that read as brown spots. One draw. High, Ultra.
 */
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, cos, float, floor, fract, length, mix, mx_noise_float, normalLocal, normalize, positionWorld, sin, smoothstep, step, texture, varyingProperty, vec2, vec3 } from 'three/tsl';
import { CURB_HEIGHT, heightAt } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import { blade } from './NearLeaves';
import { soak } from './wet';
import { perPass, setCounts, type ViewSet } from './view';

/* eslint-disable @typescript-eslint/no-explicit-any */
const R = 9, CELL = 0.8, CAP = 700, hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export class FallenLeaves {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; private ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 8), 8); private last = new THREE.Vector3(1e9, 0, 0); count = 0; private hooked = false;
  /** ground: 1 grass, 2 paving, 0 neither · trunk: meters to the next one */
  constructor(sheet: THREE.Texture, private ground: (x: number, z: number) => number, private trunk: (x: number, z: number) => number) {
    const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], N = 4;
    // a dry leaf cups: rim and tip lift, the midrib touches
    const C = (u: number, v: number) => new THREE.Vector3(u, 0.03 + 0.55 * u * u + 0.34 * Math.max(0, v - 0.45) ** 1.5 + 0.03 * Math.sin(v * 9 + u * 7), v - 0.5);
    blade(C, N, (p, u, v) => { const e = 0.05, n = C(u * 0.5, v + e).sub(p).cross(C(u * 0.5 + e, v).sub(p)).normalize(); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((u + 1) / 2, v); return pos.length / 3 - 1; }, idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx.reverse()); /* seen from above */
    g.setAttribute('iFall0', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('iFall1', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); g.instanceCount = 0;
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, metalness: 0, roughness: 0.85 }), vR = varyingProperty('vec4', 'vFall') as any;
    m.positionNode = Fn(() => {
      // place, size · turn, chance, tilt, kind
      const A = attribute('iFall0', 'vec4') as any, B = attribute('iFall1', 'vec4') as any, p = attribute('position', 'vec3') as any, n = attribute('normal', 'vec3') as any, c = cos(B.x), s = sin(B.x), t = B.z, ry = (q: any) => (vec3 as any)(q.x.mul(c).add(q.z.mul(s)), q.y, q.z.mul(c).sub(q.x.mul(s)));
      const cup = (vec3 as any)(p.x, p.y.mul(B.y.mul(1.1).add(0.35)).add(p.x.mul(t)), p.z); normalLocal.assign(normalize(ry((vec3 as any)(n.x.sub(t), n.y, n.z)))); vR.assign(B);
      return A.xyz.add(ry(cup).mul(A.w).mul(smoothstep(float(R), float(R - 2), length(A.xz.sub(cameraPosition.xz)))));
    })();
    const u = attribute('uv', 'vec2') as any, own = vR.y, tx = texture(sheet, vec2(floor(own.mul(3.999)).add(u.x).div(4), float(3).sub(vR.w).add(u.y).div(4)) as any) as any, lum = tx.r.mul(0.25).add(tx.g.mul(0.7)).mul(5.5).clamp(0.6, 1.9).mul(1.25), green = step(0.86, fract(own.mul(53.1)));
    const dry = mix(vec3(0.16, 0.098, 0.05), vec3(0.21, 0.155, 0.088), fract(own.mul(17.7))).mul(mx_noise_float(positionWorld.mul(60)).mul(0.2).add(1));
    m.colorNode = mix(dry, vec3(0.095, 0.115, 0.045), green).mul(lum).mul(soak(0.6) as any); m.opacityNode = tx.a.mul(1.1); applyLampLight(m as never);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'vegetation:fallen'; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false;
  }
  update(cam: THREE.Vector3, view?: ViewSet, turned = false) {
    if (!turned && this.last.distanceToSquared(cam) < 1) return; this.last.copy(cam); const a = this.ib.array as Float32Array; let n = 0;
    for (let i = Math.floor((cam.x - R) / CELL); i <= (cam.x + R) / CELL; i++) for (let j = Math.floor((cam.z - R) / CELL); j <= (cam.z + R) / CELL; j++) {
      const h = hash(i, j), x = (i + hash(i + 7, j)) * CELL, z = (j + hash(i, j + 9)) * CELL; if (n >= CAP || Math.hypot(x - cam.x, z - cam.z) > R) continue; const g = this.ground(x, z); if (!g) continue;
      // more where the wind leaves them: at the trunks' feet; few on the paving
      const td = this.trunk(x, z); if (td < 0.55 || h > (td < 1.8 ? 0.7 : g === 1 ? 0.42 : 0.16)) continue; const y = heightAt(x, z) + CURB_HEIGHT; if (view && !view.sees(x, y, z, -1.5)) continue;
      const k = hash(j * 3, i) < 0.72 ? 0 : hash(j, i * 5) < 0.5 ? 1 : 2; a.set([x, y + (g === 1 ? 0.036 : 0.024), z, (k ? 0.1 : 0.14) * (0.75 + 0.6 * hash(i * 5, j)), h * 97, hash(i, j * 13), (hash(i * 11, j) - 0.5) * 0.7, k], n++ * 8);
    }
    if (view && !this.hooked) { perPass(this.mesh, view); this.hooked = true; }
    this.count = n; if (this.hooked) setCounts(this.mesh, n, n, 0); /* a shadow in the finest map only */ else { this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; } if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * 8); this.ib.needsUpdate = true; }
  }
}
