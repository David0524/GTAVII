/**
 * The baked crowd (tools/crowd/bake): a fixed pool of people whose mid-ring body wears pictures of their full-detail self.
 * pool.json lists them (seed, archetype, head: the near ring builds the same person); each has <i>.bin (mesh on the crowd
 * skeleton), <i>.webp (colour) and <i>_m.webp (hair mask). Behind ?crowdbake=1 until it has been measured.
 */
import * as THREE from 'three/webgpu';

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
