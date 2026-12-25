/**
 * What tyres throw up from a wet road (weather, 2026-12-24): a low cloud of droplets behind each rear wheel, thicker with speed and water, gone in
 * under a second. One draw of soft discs near the eye; nothing while the street is dry or nobody drives by. No texture, no light of its own: it
 * shows the sky's light and the lamps', as steam and rain do.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attribute, cameraProjectionMatrix, cameraViewMatrix, positionGeometry, smoothstep, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';

export interface SprayCar { x: number; y: number; z: number; yaw: number; speed: number }
const REACH = 45, LIFE = 0.8;
export class Spray {
  readonly object: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private n: number; private next = 0; private live = 0; private t = 0; private owed = 0;
  private light = uniform(new THREE.Color()); private now = uniform(0);
  constructor(max: number) {
    this.n = max; const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = max;
    // a: where it left the road, when; b: how it flies (m/s), how thick
    g.setAttribute('sA', this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(-9), 4)); g.setAttribute('sB', this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), A: any = attribute('sA', 'vec4'), B: any = attribute('sB', 'vec4'), q: any = positionGeometry;
    const age: any = (this.now as any).sub(A.w).div(LIFE), k: any = age.clamp(0, 1), fade: any = varying(B.w.mul(k.oneMinus().pow(1.5)).mul(smoothstep(0, 0.12, k)).mul(smoothstep(1.01, 1, age)), 'vSpray'), at: any = varying(vec2(q.x, q.y), 'vSprayQ');
    const T: any = k.mul(LIFE), P: any = A.xyz.add(B.xyz.mul(T.sub(T.mul(T).mul(0.55)))).add(vec3(0, T.mul(T).mul(-1.1), 0)), size: any = k.sqrt().mul(0.62).add(0.12);
    const V: any = (cameraViewMatrix as any).mul(vec4(P, 1)); m.vertexNode = (cameraProjectionMatrix as any).mul(V.add(vec4(q.x.mul(size), q.y.mul(size).mul(0.72), 0, 0)));
    m.colorNode = vec3(this.light as any); m.opacityNode = fade.mul(smoothstep(1, 0.1, at.length()));
    this.object = new THREE.Mesh(g, m); this.object.name = 'spray'; this.object.frustumCulled = false; this.object.renderOrder = 18; this.object.visible = false;
  }
  /** per frame. `cars`: those near, with the ones that stand still among them */
  update(dt: number, eye: THREE.Vector3, cars: readonly SprayCar[], wet: number, sky: THREE.Color, lamps: number) {
    this.t += dt; this.now.value = this.t; const water = Math.min(1, Math.max(0, (wet - 0.35) / 0.4)); let made = false;
    if (water > 0 && dt > 0) {
      this.owed = Math.min(this.owed + dt * 34, 4); // puffs a wheel and second
      const each = Math.floor(this.owed); if (each) { this.owed -= each;
        for (const c of cars) {
          const v = Math.min(1, Math.max(0, (c.speed - 3.5) / 9)); if (v <= 0 || Math.abs(c.x - eye.x) > REACH || Math.abs(c.z - eye.z) > REACH) continue;
          const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); // the way it goes
          for (let i = 0; i < each; i++) for (const s of [-0.75, 0.75]) {
            const o = this.next * 4, r = Math.random, back = 1.5 + c.speed * dt * (i + r()) / each; this.next = (this.next + 1) % this.n; made = true;
            this.a.array[o] = c.x - fx * back - fz * s; this.a.array[o + 1] = c.y + 0.12; this.a.array[o + 2] = c.z - fz * back + fx * s; this.a.array[o + 3] = this.t;
            this.b.array[o] = fx * c.speed * 0.35 - fz * s * (0.6 + r()) + (r() - 0.5); this.b.array[o + 1] = 0.5 + v * (0.7 + 0.9 * r()); this.b.array[o + 2] = fz * c.speed * 0.35 + fx * s * (0.6 + r()) + (r() - 0.5); this.b.array[o + 3] = 0.2 * water * v * (0.6 + 0.6 * r());
          }
        }
      }
    }
    if (made) { this.live = this.t; this.a.needsUpdate = this.b.needsUpdate = true; }
    this.object.visible = this.t - this.live < LIFE && this.live > 0; if (this.object.visible) (this.light.value as THREE.Color).copy(sky).multiplyScalar(0.8).addScalar(0.05 * lamps);
  }
}
