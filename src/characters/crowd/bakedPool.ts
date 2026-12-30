/**
 * The baked crowd (tools/crowd/bake): a fixed pool of people whose mid-ring body wears pictures of their full-detail self.
 * pool.json lists them (seed, archetype, head: the near ring builds the same person); each has <i>.bin (mesh on the crowd
 * skeleton) and <i>.ktx2 (colour, hair mask in alpha; GPU-compressed: tools/crowd/bake/compress.ts).
 */
import * as THREE from 'three/webgpu';
import { JOINT_INDEX as JI } from '../rig';
import { CROWD, CROWD_DIRS } from '../build/skirtRig';
import { skirtCoord } from '../build/garmentFit';
import { CROWD_INDEX } from './bake';

export interface BakedPerson { i: number; seed: number; archetype: string; headId: string | null; verts: number; tris: number; sex: number; age: number; /** which of the shared shadow bodies stands for them, and their height (tools/crowd/bake/shadow.ts) */ sh?: number; H?: number; /** baked with the mask of the cloth: their clothes can change colour (wardrobe/dye.ts) */ cloth?: number; /** someone with a job on the street (npc.shoeshine, npc.beat_cop): only that archetype looks like them */ job?: string }
export interface ShadowBody { verts: number; tris: number; H: number }
export interface BakedMesh { pos: Float32Array; nrm: Float32Array; uv: Float32Array; ji: Float32Array; jw: Float32Array; cut: Float32Array; /** 1: something in the hands */ held?: Uint8Array; idx: Uint16Array }
/** room kept in the walk atlas for people with a job */
export const JOBS_MAX = 32;
/** on for every tier but Low; ?crowdbake=0: the old bodies */
export const CROWD_BAKE = !(typeof location !== 'undefined' && /[?&]crowdbake=0/.test(location.search));

/** <i>.bin: position f32x3, normal i8x4 (w: 1 hair hull, 2 held in the hands), uv u16x2, bones u8x4, weights u8x4, then u16 indices */
export function packMesh(m: { pos: Float32Array; nrm: Float32Array; uv: Float32Array; ji: ArrayLike<number>; jw: Float32Array; cut: Float32Array; held?: ArrayLike<number>; idx: ArrayLike<number> }): Uint8Array {
  const n = m.pos.length / 3, out = new Uint8Array(n * 28 + m.idx.length * 2), dv = new DataView(out.buffer);
  for (let v = 0; v < n; v++) {
    const o = v * 28; for (let c = 0; c < 3; c++) { dv.setFloat32(o + c * 4, m.pos[v * 3 + c], true); dv.setInt8(o + 12 + c, Math.round(m.nrm[v * 3 + c] * 127)); }
    dv.setInt8(o + 15, (m.cut[v] > 0.5 ? 1 : 0) | (m.held?.[v] ? 2 : 0)); for (let c = 0; c < 2; c++) dv.setUint16(o + 16 + c * 2, Math.round(Math.min(1, Math.max(0, m.uv[v * 2 + c])) * 65535), true);
    let t = 0; const w = [0, 1, 2, 3].map((c) => { const q = Math.round(m.jw[v * 4 + c] * 255); t += q; return q; }); w[w.indexOf(Math.max(...w))] += 255 - t; for (let c = 0; c < 4; c++) { out[o + 20 + c] = m.ji[v * 4 + c]; out[o + 24 + c] = w[c]; }
  }
  for (let k = 0; k < m.idx.length; k++) dv.setUint16(n * 28 + k * 2, m.idx[k], true);
  return out;
}
export function unpackMesh(buf: ArrayBuffer, n: number): BakedMesh {
  const dv = new DataView(buf), m: BakedMesh = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: new Float32Array(n * 4), cut: new Float32Array(n), held: new Uint8Array(n), idx: new Uint16Array(buf.slice(n * 28)) };
  for (let v = 0; v < n; v++) { const o = v * 28; for (let c = 0; c < 3; c++) { m.pos[v * 3 + c] = dv.getFloat32(o + c * 4, true); m.nrm[v * 3 + c] = dv.getInt8(o + 12 + c) / 127; } { const f = dv.getInt8(o + 15); m.cut[v] = f & 1; m.held![v] = f >> 1; } for (let c = 0; c < 2; c++) m.uv[v * 2 + c] = dv.getUint16(o + 16 + c * 2, true) / 65535; for (let c = 0; c < 4; c++) { m.ji[v * 4 + c] = dv.getUint8(o + 20 + c); m.jw[v * 4 + c] = dv.getUint8(o + 24 + c) / 255; } }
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

/** what BakedPool needs of three's KTX2Loader (it transcodes in its own workers) */
export interface PictureLoader { loadAsync(url: string): Promise<THREE.Texture> }
const LANES = 2;
/**
 * The people arrive one by one: list() reads who they are (the crowd's templates are built as them from then on), open() the first
 * person (whose picture says which compressed format this GPU takes), stream() fetches the rest, two at a time, and next() hands over at most one a frame: one layer to upload
 * (262 KB with mips) and one mesh to add.
 */
export class BakedPool {
  people: BakedPerson[] = [];
  shadows: { body: ShadowBody; mesh: BakedMesh }[] = [];
  /** one layer a person: colour, and in alpha the hair (head pictures) or the cloth a dye changes (body pictures: 1 upper garment, 0 lower, a half neither) */
  texture: THREE.CompressedArrayTexture | null = null;
  private meshes: (ArrayBuffer | null)[] = []; private arrived: { k: number; pic: THREE.CompressedTexture }[] = []; private shadowList: ShadowBody[] = [];
  constructor(private base: string, private loader: PictureLoader) {}
  private async fetchPerson(k: number) {
    const p = this.people[k], [pic, bin] = await Promise.all([this.loader.loadAsync(`${this.base}${p.i}.ktx2`), fetch(`${this.base}${p.i}.bin`).then((r) => { if (!r.ok) throw new Error(`${p.i}.bin: ${r.status}`); return r.arrayBuffer(); })]);
    this.meshes[k] = bin; return { k, pic: pic as THREE.CompressedTexture };
  }
  async list(count: number): Promise<this> {
    const r = await fetch(this.base + 'pool.json'); if (!r.ok || /text\/html/.test(r.headers.get('content-type') ?? '')) throw new Error(`pool.json: ${r.status}`);
    const j = (await r.json()) as { people: BakedPerson[]; shadows?: ShadowBody[] }; this.people = [...j.people.filter((p) => !p.job).slice(0, count), ...j.people.filter((p) => p.job).slice(0, JOBS_MAX)]; this.shadowList = j.shadows ?? []; this.meshes = this.people.map(() => null); return this;
  }
  async open(): Promise<this> {
    this.shadows = await Promise.all(this.shadowList.map(async (body, k) => { const r = await fetch(`${this.base}sh${k}.bin`); if (!r.ok) throw new Error(`sh${k}.bin: ${r.status}`); return { body, mesh: unpackMesh(await r.arrayBuffer(), body.verts) }; }));
    const first = await this.fetchPerson(0), m = first.pic.mipmaps as { data: Uint8Array; width: number; height: number }[], n = this.people.length;
    const t = new THREE.CompressedArrayTexture(m.map((l) => ({ data: new Uint8Array(l.data.byteLength * n), width: l.width, height: l.height })) as never, m[0].width, m[0].height, n, first.pic.format as THREE.CompressedPixelFormat, first.pic.type);
    t.name = 'characters:crowdBaked'; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = 4; this.texture = t;
    this.arrived.push(first); return this;
  }
  private left: number[] | null = null; private asked = 1; private lanes = 0;
  /** fetch the others, up to `most` people in all, whoever `first` picks of those left next (their places in people). Called again with a higher
   *  `most` it goes on. A person who fails to load keeps the template body */
  stream(most = Infinity, first: (left: readonly number[]) => number = (l) => l[0]) {
    this.left ??= this.people.map((_, k) => k).slice(1);
    const lane = async () => {
      this.lanes++;
      while (this.left!.length && this.asked < most) { const k = first(this.left!), at = this.left!.indexOf(k); this.left!.splice(Math.max(0, at), 1); this.asked++; try { this.arrived.push(await this.fetchPerson(k)); } catch (e) { console.warn('characters: baked person', this.people[k].i, e); } }
      this.lanes--;
    };
    while (this.lanes < LANES && this.left.length && this.asked < most) void lane();
  }
  /** the next person whose picture and mesh are in: their picture is written to the texture here. null: nobody new */
  next(): number | null {
    const a = this.arrived.shift(); if (!a) return null;
    const t = this.texture!; (t.mipmaps as { data: Uint8Array }[]).forEach((l, q) => { const s = (a.pic.mipmaps as { data: Uint8Array }[])[q].data; l.data.set(new Uint8Array(s.buffer, s.byteOffset, s.byteLength), s.byteLength * a.k); });
    t.addLayerUpdate(a.k); t.needsUpdate = true; a.pic.dispose(); return a.k;
  }
  /** once: the packed file is dropped, the crowd keeps it on the GPU */
  mesh(k: number): BakedMesh { const b = this.meshes[k]!; this.meshes[k] = null; return unpackMesh(b, this.people[k].verts); }
}
