/**
 * All the poles of one kind in the city, drawn as three InstancedMeshes (near, mid, far step of poleKit) plus one
 * shadow-only mesh that casts the MID geometry. Which pole is in which step follows the camera: twice a second, or at once
 * when it moved more than 5 m.
 *
 * Each pole keeps its slot in its step's mesh until it changes step (the last slot moves into the hole it leaves), so a
 * refill writes only the few matrices that changed (and uploads only the steps that changed), allocates nothing, and the rest keep valid motion vectors (Ultra's TRAA
 * compares slot by slot with the previous frame).
 */
import * as THREE from 'three/webgpu';
import { casterMaterial, mergePositions } from '../../render/shadowCaster';
import { SHADOW_ONLY_LAYER } from '../../render/warmup';
import { poleMaterial, type PoleSteps } from './poleKit';

/** where the near and the mid step end (m), and how far past an edge a pole goes before it steps down */
export const POLE_NEAR = 25, POLE_MID = 90, POLE_HOLD = 2;
const REFILL_S = 0.5, REFILL_M = 5, CAP = [96, 768];

class Slots {
  private ids: Int32Array;
  private at: Int32Array;
  n = 0;
  private dirty = false;
  constructor(readonly mesh: THREE.InstancedMesh, private src: Float32Array, poles: number) {
    this.ids = new Int32Array(mesh.instanceMatrix.count); this.at = new Int32Array(poles).fill(-1);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
    if (poles) this.write(0, 0); // slot 0 always holds a real pole, for the warm pass (an empty step still draws its program there)
    mesh.count = 1; mesh.visible = false;
  }
  has(i: number) { return this.at[i] >= 0; }
  private write(slot: number, pole: number) {
    const a = this.mesh.instanceMatrix.array, s = this.src;
    for (let k = 0, o = slot * 16, p = pole * 16; k < 16; k++) a[o + k] = s[p + k];
    this.dirty = true;
  }
  add(i: number): boolean {
    if (this.n >= this.ids.length) return false;
    this.ids[this.n] = i; this.at[i] = this.n; this.write(this.n++, i); return true;
  }
  remove(i: number) {
    const s = this.at[i]; if (s < 0) return;
    const last = this.ids[--this.n]; this.at[i] = -1;
    if (last !== i) { this.ids[s] = last; this.at[last] = s; this.write(s, last); }
  }
  flush() {
    this.mesh.count = Math.max(1, this.n); this.mesh.visible = this.n > 0;
    if (this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false; }
  }
}

export class PoleSet {
  readonly root = new THREE.Group();
  readonly caster: THREE.InstancedMesh;
  private steps: Slots[];
  private shade: Slots;
  private step: Int8Array;
  private t = 0; private lx = NaN; private ly = 0; private lz = 0; private lr = -1;

  /** `matrices`: 16 floats per pole, its base on the sidewalk; `end`: meters beyond which a pole is not drawn (a mast under a third of a pixel wide) */
  constructor(name: string, geo: PoleSteps, private matrices: Float32Array, private end = Infinity) {
    const n = matrices.length / 16, cap = (k: number) => Math.max(1, Math.min(n, k));
    this.root.name = name;
    this.step = new Int8Array(n).fill(-1);
    this.steps = (['near', 'mid', 'far'] as const).map((s, k) => {
      const m = new THREE.InstancedMesh(geo[s], poleMaterial(), cap(CAP[k] ?? n)); m.name = `${name}:${s}`; m.receiveShadow = true;
      this.root.add(m); return new Slots(m, matrices, n);
    });
    this.caster = new THREE.InstancedMesh(mergePositions([geo.mid]), casterMaterial(THREE.FrontSide), cap(CAP[0] + CAP[1]));
    this.caster.name = `${name}:pole-shadows`; this.caster.castShadow = true; this.caster.layers.set(SHADOW_ONLY_LAYER);
    this.root.add(this.caster); this.shade = new Slots(this.caster, matrices, n);
  }
  get count() { return this.step.length; }
  /** poles now in each step, and casting */
  counts() { return { near: this.steps[0].n, mid: this.steps[1].n, far: this.steps[2].n, casting: this.shade.n }; }

  /** `shadowR`: poles of the near and mid steps within it cast (0 = none) */
  update(cam: THREE.Vector3, dt: number, shadowR = POLE_MID) {
    const moved = Math.hypot(cam.x - this.lx, cam.y - this.ly, cam.z - this.lz); // NaN the first time
    this.t -= dt;
    if (shadowR === this.lr && !(moved > REFILL_M) && !(moved > 0.25 && this.t <= 0) && moved === moved) return;
    this.t = REFILL_S; this.lx = cam.x; this.ly = cam.y; this.lz = cam.z; this.lr = shadowR;
    const M = this.matrices, S = this.steps;
    for (let i = 0; i < this.step.length; i++) {
      const o = i * 16, dx = M[o + 12] - cam.x, dy = M[o + 13] + 4 - cam.y, dz = M[o + 14] - cam.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), was = this.step[i];
      let to = d < POLE_NEAR + (was === 0 ? POLE_HOLD : 0) ? 0 : d < POLE_MID + (was === 0 || was === 1 ? POLE_HOLD : 0) ? 1 : d < this.end + (was >= 0 && was < 3 ? POLE_HOLD : 0) ? 2 : 3; // 3: too far to see
      if (to !== was) {
        if (was >= 0 && was < 3) S[was].remove(i);
        while (to < 3 && !S[to].add(i)) to++; // a full step hands over to the next; far holds every pole
        this.step[i] = to;
      }
      const cast = to < 2 && d < shadowR;
      if (cast !== this.shade.has(i)) { if (cast) this.shade.add(i); else this.shade.remove(i); }
    }
    for (const s of S) s.flush();
    this.shade.flush();
  }
  dispose() { for (const s of this.steps) { s.mesh.geometry.dispose(); s.mesh.dispose(); } this.caster.geometry.dispose(); this.caster.dispose(); }
}

/** 16 floats per pole from positions and yaws */
export function poleMatrices(poles: readonly { x: number; y: number; z: number; yaw: number }[]): Float32Array {
  const out = new Float32Array(poles.length * 16), m = new THREE.Matrix4();
  poles.forEach((p, i) => { m.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z).toArray(out, i * 16); });
  return out;
}
