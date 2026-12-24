import { shadeInHaze } from '../render/additive';
import * as THREE from 'three/webgpu';
import { attribute, float, interleavedGradientNoise, screenCoordinate, texture, uv, vec2, vec4 } from 'three/tsl';
import { groundLightMats, groundPlane, type ShadowBake } from './lighting';

/**
 * PERF 15x L1b (`?vehdecal=0` off): the traffic renderer's flat ground quads as one instanced mesh per look (contact
 * shadow, head pool, brake glow, tail glow) for every model, instead of four per model-band. A model's quad is its
 * size and offset folded into the instance matrix; its contact-shadow bake is a layer of one array texture.
 */
export const VEH_DECAL = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehdecal') !== '0'; } catch { return true; } })();

/** A flat quad under a car: width, length, centre z (car space). */
export interface Quad { w: number; l: number; cz: number }
export interface ShadowSlot extends Quad { layer: number; v: number }

const LW = 48, LH = 256; // shadowBake's width and its longest length
let layers: { tex: THREE.DataArrayTexture; data: Uint8Array; slots: Map<string, ShadowSlot>; max: number } | null = null;
/** The array layer holding a model's contact-shadow bake (made on first use; `max` models at most). */
export function shadowSlot(key: string, b: ShadowBake, max: number): ShadowSlot {
  if (!layers) {
    const data = new Uint8Array(LW * LH * max), tex = new THREE.DataArrayTexture(data, LW, LH, max);
    tex.format = THREE.RedFormat; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.name = 'veh-shadow-layers';
    layers = { tex, data, slots: new Map(), max };
  }
  let s = layers.slots.get(key);
  if (!s) {
    const layer = layers.slots.size;
    if (layer >= layers.max) throw new Error(`vehicle shadow layers full at ${key}`);
    const img = b.tex.image as { data: Uint8Array; height: number }, at = layer * LW * LH;
    for (let i = 0; i < LW * img.height; i++) layers.data[at + i] = img.data[i * 4 + 3];
    layers.tex.needsUpdate = true;
    s = { w: b.w, l: b.l, cz: b.cz, layer, v: img.height / LH };
    layers.slots.set(key, s);
  }
  return s;
}

let shadowMat: THREE.MeshBasicNodeMaterial | null = null;
/** Black, alpha from the instance's layer, faded per instance: 'instDecal' = (fade, layer, v scale). */
function decalShadow() {
  if (!shadowMat) {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const m = shadeInHaze(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const d: any = attribute('instDecal', 'vec3');
    const a: any = (texture(layers!.tex, vec2((uv() as any).x, (uv() as any).y.mul(d.z))) as any).depth(d.y.add(float(0.5)).toInt()).r;
    m.colorNode = vec4(0, 0, 0, a);
    (m as any).maskNode = (interleavedGradientNoise(screenCoordinate.xy) as any).lessThan(d.x);
    m.name = 'veh-traffic-decal-shadow'; m.userData.pinBuilds = true;
    shadowMat = m;
  }
  return shadowMat;
}

class QuadMesh {
  readonly mesh: THREE.InstancedMesh; n = 0;
  readonly extra: THREE.InstancedBufferAttribute | null = null;
  constructor(private readonly cap: number, mat: THREE.Material, name: string, withExtra: boolean) {
    const g = groundPlane(1, 1);
    if (withExtra) { this.extra = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); this.extra.setUsage(THREE.DynamicDrawUsage); g.setAttribute('instDecal', this.extra); }
    const m = this.mesh = new THREE.InstancedMesh(g, mat, cap);
    m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.renderOrder = -1;
  }
  /** Adds a quad under the car at `m`: its size on the car's x and z axes, its centre `cz` along z. Returns its index, or -1 when full. */
  add(m: THREE.Matrix4, q: Quad): number {
    if (this.n >= this.cap) return -1;
    const i = this.n++, e = m.elements, A = this.mesh.instanceMatrix.array as Float32Array, o = i * 16;
    for (let k = 0; k < 4; k++) { A[o + k] = e[k] * q.w; A[o + 4 + k] = e[4 + k]; A[o + 8 + k] = e[8 + k] * q.l; A[o + 12 + k] = e[12 + k] + e[8 + k] * q.cz; }
    return i;
  }
  flush() {
    const m = this.mesh, n = this.n;
    m.count = n; m.visible = n > 0;
    if (!n) return;
    const I = m.instanceMatrix; I.clearUpdateRanges(); I.addUpdateRange(0, n * 16); I.needsUpdate = true;
    const X = this.extra; if (X) { X.clearUpdateRanges(); X.addUpdateRange(0, n * 3); X.needsUpdate = true; }
  }
}

export class TrafficDecals {
  private sh: QuadMesh | null = null; private pool: QuadMesh; private brake: QuadMesh; private tail: QuadMesh;
  constructor(private readonly cap: number, private readonly parent: THREE.Object3D) {
    const gm = groundLightMats();
    this.pool = new QuadMesh(cap, gm.head, 'traffic-pool', false);
    this.brake = new QuadMesh(cap, gm.brake, 'traffic-brake', false);
    this.tail = new QuadMesh(cap, gm.tail, 'traffic-tail', false);
    parent.add(this.pool.mesh, this.brake.mesh, this.tail.mesh);
  }
  begin() { if (this.sh) this.sh.n = 0; this.pool.n = this.brake.n = this.tail.n = 0; }
  addShadow(m: THREE.Matrix4, s: ShadowSlot, fade: number) {
    if (!this.sh) { this.sh = new QuadMesh(this.cap, decalShadow(), 'traffic-shadow', true); this.sh.mesh.renderOrder = -1.01; this.parent.add(this.sh.mesh); } // under the glows
    const i = this.sh.add(m, s);
    if (i >= 0) this.sh.extra!.setXYZ(i, fade, s.layer, s.v);
  }
  addPool(m: THREE.Matrix4, q: Quad) { this.pool.add(m, q); }
  addBrake(m: THREE.Matrix4, q: Quad) { this.brake.add(m, q); }
  addTail(m: THREE.Matrix4, q: Quad) { this.tail.add(m, q); }
  flush() { this.sh?.flush(); this.pool.flush(); this.brake.flush(); this.tail.flush(); }
  dispose() { for (const q of [this.sh, this.pool, this.brake, this.tail]) if (q) { q.mesh.geometry.dispose(); q.mesh.dispose(); q.mesh.removeFromParent(); } }
}
