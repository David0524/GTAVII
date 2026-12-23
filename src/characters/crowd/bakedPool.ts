/**
 * The baked crowd (tools/crowd/bake): a fixed pool of people whose mid-ring body wears pictures of their full-detail self.
 * pool.json lists them (seed, archetype, head: the near ring builds the same person); each has <i>.bin (mesh on the crowd
 * skeleton), <i>.webp (colour) and <i>_m.webp (hair mask). Behind ?crowdbake=1 until it has been measured.
 */
import * as THREE from 'three/webgpu';
import { JOINT_INDEX as JI } from '../rig';
import { CROWD, CROWD_DIRS } from '../build/skirtRig';
import { skirtCoord } from '../build/garmentFit';
import { CROWD_INDEX } from './bake';

export interface BakedPerson { i: number; seed: number; archetype: string; headId: string | null; verts: number; tris: number; sex: number; age: number }
export interface BakedMesh { pos: Float32Array; nrm: Float32Array; uv: Float32Array; ji: Float32Array; jw: Float32Array; cut: Float32Array; idx: Uint16Array }
export const CROWD_BAKE = typeof location !== 'undefined' && /[?&]crowdbake=1/.test(location.search);

/** <i>.bin: position f32x3, normal i8x4 (w: hair hull), uv u16x2, bones u8x4, weights u8x4, then u16 indices */
export function packMesh(m: { pos: Float32Array; nrm: Float32Array; uv: Float32Array; ji: ArrayLike<number>; jw: Float32Array; cut: Float32Array; idx: ArrayLike<number> }): Uint8Array {
  const n = m.pos.length / 3, out = new Uint8Array(n * 28 + m.idx.length * 2), dv = new DataView(out.buffer);
  for (let v = 0; v < n; v++) {
    const o = v * 28; for (let c = 0; c < 3; c++) { dv.setFloat32(o + c * 4, m.pos[v * 3 + c], true); dv.setInt8(o + 12 + c, Math.round(m.nrm[v * 3 + c] * 127)); }
    dv.setInt8(o + 15, m.cut[v] > 0.5 ? 1 : 0); for (let c = 0; c < 2; c++) dv.setUint16(o + 16 + c * 2, Math.round(Math.min(1, Math.max(0, m.uv[v * 2 + c])) * 65535), true);
    let t = 0; const w = [0, 1, 2, 3].map((c) => { const q = Math.round(m.jw[v * 4 + c] * 255); t += q; return q; }); w[w.indexOf(Math.max(...w))] += 255 - t; for (let c = 0; c < 4; c++) { out[o + 20 + c] = m.ji[v * 4 + c]; out[o + 24 + c] = w[c]; }
  }
  for (let k = 0; k < m.idx.length; k++) dv.setUint16(n * 28 + k * 2, m.idx[k], true);
  return out;
}
export function unpackMesh(buf: ArrayBuffer, n: number): BakedMesh {
  const dv = new DataView(buf), m: BakedMesh = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: new Float32Array(n * 4), cut: new Float32Array(n), idx: new Uint16Array(buf.slice(n * 28)) };
  for (let v = 0; v < n; v++) { const o = v * 28; for (let c = 0; c < 3; c++) { m.pos[v * 3 + c] = dv.getFloat32(o + c * 4, true); m.nrm[v * 3 + c] = dv.getInt8(o + 12 + c) / 127; } m.cut[v] = dv.getInt8(o + 15); for (let c = 0; c < 2; c++) m.uv[v * 2 + c] = dv.getUint16(o + 16 + c * 2, true) / 65535; for (let c = 0; c < 4; c++) { m.ji[v * 4 + c] = dv.getUint8(o + 20 + c); m.jw[v * 4 + c] = dv.getUint8(o + 24 + c) / 255; } }
  return m;
}

const at = (j: number) => CROWD_INDEX[j], PEL = at(JI.pelvis), TL = at(JI.thigh_l), TR = at(JI.thigh_r);
/**
 * A person in a skirt: their walk atlas holds four skirt bones in the slots of the root, the lower spine and the toe joints
 * (build/skirtRig.ts). Skin on those joints moves to their neighbours, and the skirt (baked as pelvis + both thighs) goes on
 * the skirt bones round the hem. Without this the toes swung with the skirt: shoes 0.28 m long at rest stretched to 0.82 m.
 */
export function onSkirtBones(m: BakedMesh, s: { hipY: number; x: number; z: number }) {
  const slots = CROWD.map(([a]) => at(a)), moved = new Map(CROWD.map(([a, b]) => [at(a), at(b)])), B = slots.length;
  for (let v = 0; v < m.cut.length; v++) {
    const o = v * 4, J = m.ji, W = m.jw;
    if (J[o] === PEL && J[o + 1] === TL && J[o + 2] === TR && J[o + 3] === PEL && m.pos[v * 3 + 1] < s.hipY + 0.02) {
      const h = Math.min(1, (s.hipY + 0.02 - m.pos[v * 3 + 1]) / 0.15), c = skirtCoord(m.pos[v * 3] - s.x, m.pos[v * 3 + 2] - s.z, CROWD_DIRS), k = Math.floor(c) % B, t = c - Math.floor(c);
      J[o] = PEL; W[o] = 1 - h; J[o + 1] = slots[k]; W[o + 1] = h * (1 - t); J[o + 2] = slots[(k + 1) % B]; W[o + 2] = h * t; J[o + 3] = PEL; W[o + 3] = 0; continue;
    }
    for (let c = 0; c < 4; c++) { const to = moved.get(J[o + c]); if (to !== undefined) J[o + c] = to; }
  }
}

export class BakedPool {
  people: BakedPerson[] = [];
  /** one layer a person: colour, and the hair mask in alpha */
  texture: THREE.DataArrayTexture | null = null;
  private meshes: ArrayBuffer[] = [];
  constructor(private base: string) {}
  async load(count: number): Promise<this> {
    const w = new Worker(new URL('./poolWorker.ts', import.meta.url), { type: 'module' });
    const r = await new Promise<{ w: number; h: number; people: BakedPerson[]; data: Uint8Array; meshes: ArrayBuffer[] }>((res, rej) => { w.onmessage = (e) => (e.data.error ? rej(new Error(e.data.error)) : res(e.data)); w.onerror = (e) => rej(new Error(e.message || 'pool worker')); w.postMessage({ base: new URL(this.base, location.href).href, count }); }).finally(() => w.terminate());
    this.people = r.people; this.meshes = r.meshes;
    const t = new THREE.DataArrayTexture(r.data, r.w, r.h, r.people.length);
    // (one upload for every layer: to be sliced, and compressed, before it ships)
    t.name = 'characters:crowdBaked'; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    this.texture = t; return this;
  }
  mesh(k: number): BakedMesh { return unpackMesh(this.meshes[k], this.people[k].verts); }
}
