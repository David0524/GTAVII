import * as THREE from 'three/webgpu';
import { attribute, float, fract, mix, step, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/**
 * The drivers of moving cars drawn in full detail (the simple cars carry theirs in the glass, gen/cabin.ts): a plain seated
 * adult seen through a window, hands on the wheel. One draw for all of them. Skin, hair, cap and shirt follow the car's own
 * number, so a car keeps its driver. Place: the hip joint, facing -z, as `TrafficRenderer.drivers` gives it.
 */
const SHIRT = 0, SKIN = 1, HAIR = 2, PANTS = 3, CAP = 4;
/** Hip joint to the top of the head, sitting. */
export const SITTING = 0.87;
export function driverGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, part: number, m: THREE.Matrix4) => {
    const p = g.index ? g.toNonIndexed() : g; p.applyMatrix4(m); p.deleteAttribute('uv');
    p.setAttribute('part', new THREE.BufferAttribute(new Float32Array(p.getAttribute('position').count).fill(part), 1)); parts.push(p);
  };
  const egg = (part: number, x: number, y: number, z: number, a: number, b: number, c: number, tilt = 0, seg = 14) =>
    put(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), part, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeScale(a, b, c)));
  const limb = (part: number, a: [number, number, number], b: [number, number, number], r0: number, r1: number) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    put(new THREE.CylinderGeometry(r1, r0, len, 9, 1, true), part, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len)), new THREE.Vector3(1, 1, 1)));
    egg(part, ...b, r1, r1, r1, 0, 8);
  };
  // the trunk: rings up the leaning back, waist to collar
  const rings: [number, number, number, number][] = [[-0.09, 0, 0.17, 0.12], [0.04, 0.015, 0.175, 0.125], [0.18, 0.04, 0.165, 0.115], [0.32, 0.07, 0.185, 0.12], [0.42, 0.09, 0.2, 0.11], [0.485, 0.1, 0.17, 0.085], [0.525, 0.1, 0.075, 0.06]];
  const SEG = 16, pos: number[] = [], idx: number[] = [];
  for (const [y, z, a, b] of rings) for (let k = 0; k <= SEG; k++) { const t = (k / SEG) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); pos.push(Math.sign(c) * Math.abs(c) ** 0.8 * a, y, z + Math.sign(s) * Math.abs(s) ** 0.8 * b); }
  for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < SEG; k++) { const i = r * (SEG + 1) + k, j = i + SEG + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const trunk = new THREE.BufferGeometry(); trunk.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); trunk.setIndex(idx); trunk.computeVertexNormals(); trunk.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  put(trunk, SHIRT, new THREE.Matrix4());
  for (const s of [-1, 1]) {
    egg(SHIRT, s * 0.185, 0.43, 0.09, 0.06, 0.062, 0.06);
    limb(SHIRT, [s * 0.195, 0.43, 0.085], [s * 0.255, 0.2, -0.07], 0.053, 0.044); // upper arm, short sleeve
    limb(SKIN, [s * 0.252, 0.2, -0.075], [s * 0.17, 0.27, -0.32], 0.041, 0.028); egg(SKIN, s * 0.165, 0.285, -0.355, 0.034, 0.042, 0.045);
    limb(PANTS, [s * 0.09, -0.01, -0.02], [s * 0.13, 0.05, -0.42], 0.085, 0.06); limb(PANTS, [s * 0.13, 0.05, -0.42], [s * 0.13, -0.32, -0.6], 0.058, 0.042);
  }
  limb(SKIN, [0, 0.5, 0.1], [0, 0.61, 0.085], 0.056, 0.052);
  // head: skull, jaw, nose, ears; hair over the back and top; a flat cap some of them wear
  egg(SKIN, 0, 0.745, 0.075, 0.073, 0.105, 0.09, 0, 18); egg(SKIN, 0, 0.675, 0.045, 0.05, 0.05, 0.055); egg(SKIN, 0, 0.725, -0.02, 0.013, 0.024, 0.018, -0.3, 8);
  for (const s of [-1, 1]) egg(SKIN, s * 0.075, 0.735, 0.085, 0.01, 0.028, 0.018, 0, 8);
  egg(HAIR, 0, 0.775, 0.095, 0.082, 0.092, 0.09, 0.25, 16);
  egg(CAP, 0, 0.822, 0.072, 0.092, 0.036, 0.11, 0.06, 14); egg(CAP, 0, 0.8, -0.03, 0.068, 0.009, 0.05, 0.12, 10);
  const g = mergeGeometries(parts)!; for (const p of parts) p.dispose();
  return g;
}

export class DriverFigures {
  readonly mesh: THREE.InstancedMesh;
  private who: THREE.InstancedBufferAttribute;
  constructor(max: number) {
    const g = driverGeometry(); this.who = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.who.setUsage(THREE.DynamicDrawUsage); g.setAttribute('who', this.who);
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0 }), part: N = attribute('part', 'float'), w: N = attribute('who', 'float');
    const r1: N = fract(w.mul(7.13)), r2: N = fract(w.mul(17.7)), r3: N = fract(w.mul(31.3)), is = (k: number): N => step(k - 0.5, part).mul(step(part, k + 0.5));
    // the same people as in the simple cars' glass (gen/cabin.ts)
    const skin: N = mix(vec3(0.42, 0.25, 0.17), vec3(0.11, 0.055, 0.033), step(0.66, r1)), hair: N = mix(vec3(0.025, 0.018, 0.013), vec3(0.13, 0.12, 0.11), step(0.72, r2));
    const shirt: N = mix(mix(vec3(0.34, 0.33, 0.3), vec3(0.09, 0.13, 0.2), step(0.35, r3)), vec3(0.17, 0.085, 0.045), step(0.7, r3));
    (m as N).colorNode = shirt.mul(is(SHIRT)).add(skin.mul(is(SKIN))).add(hair.mul(is(HAIR))).add(vec3(0.045, 0.045, 0.055).mul(is(PANTS))).add(shirt.mul(0.45).mul(is(CAP)));
    // bare heads: the cap's pixels are dropped. Not by a positionNode: that runs after instancing and would undo each figure's place
    const cap: N = step(0.62, r3).mul(step(r2, 0.72));
    (m as N).opacityNode = (float(1) as N).sub(is(CAP).mul((float(1) as N).sub(cap))); m.alphaTest = 0.5;
    m.name = 'veh-drivers';
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.name = 'vehicle-drivers'; this.mesh.count = 0; this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  begin() { this.mesh.count = 0; }
  /** `room`: hip joint to the headliner. `duck` 0..1 folds them down below the glass. `who` 0..1. */
  add(x: number, y: number, z: number, yaw: number, room: number, duck: number, who: number) {
    const i = this.mesh.count; if (i >= this.who.count) return;
    const k = Math.min(1, Math.max(0.8, (room - 0.04) / SITTING));
    this.m.compose(this.p.set(x, y - duck * 0.12, z), this.q.setFromEuler(this.e.set(-duck * 0.9, yaw, duck * 0.35)), this.s.setScalar(k));
    this.mesh.setMatrixAt(i, this.m); this.who.setX(i, who); this.mesh.count = i + 1;
  }
  end() { this.mesh.visible = this.mesh.count > 0; if (this.mesh.visible) { this.mesh.instanceMatrix.needsUpdate = true; this.who.needsUpdate = true; } }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
