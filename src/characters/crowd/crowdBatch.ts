/**
 * The baked mid ring as one render object. Every body shape sits in one vertex and one index buffer (its own index order, so
 * the vertex cache works); people are sorted by shape, so three.js issues one indexed draw per visible shape on WebGPU
 * (`_mergedDraw*`) and a single multi-draw on WebGL2, with one material, one set of bindings and no per-shape buffers. Where
 * a person stands and which animation frame they are in comes from a small texture, by the person's index in the batch.
 * three r187 internals used: _multiDraw*, _mergedDraw*, _indirectTexture, _updateDrawParameters.
 */
import * as THREE from 'three/webgpu';
import type { BakedMesh } from './bakedPool';

const ROW = 64, TX = 3; // people per texture row, texels each
interface Internals { _multiDrawCounts: Int32Array; _multiDrawStarts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number; _mergedDrawCounts: Int32Array; _mergedDrawStarts: Int32Array; _mergedDrawInstanceCounts: Int32Array; _mergedDrawCount: number; _indirectTexture: THREE.DataTexture }

export function peopleTexture(max: number): THREE.DataTexture {
  const h = Math.ceil(max / ROW), t = new THREE.DataTexture(new Float32Array(ROW * TX * h * 4), ROW * TX, h, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.name = 'characters:crowdPeople'; t.needsUpdate = true; return t;
}
export const PEOPLE_ROW = ROW, PEOPLE_TEXELS = TX, EMPTY_HANDS = 2;
/** the head pictures fill the lowest third of a person's picture; the alpha of the rest is their cloth */
const HEAD_V = 1 / 3;

/** weights as bytes that add up to 255: the largest takes the rounding (2/255 over would lift a head 14 mm) */
export function byteWeights(w: Float32Array): Uint8Array {
  const o = new Uint8Array(w.length);
  for (let v = 0; v < w.length; v += 4) { let t = 0, big = v; for (let c = v; c < v + 4; c++) { t += o[c] = Math.round(w[c] * 255); if (o[c] > o[big]) big = c; } o[big] += 255 - t; }
  return o;
}

export class CrowdBatch extends THREE.BatchedMesh {
  private readonly ranges: { start: number; count: number }[] = [];
  private readonly shape: Int32Array; private readonly rec: Float32Array; private readonly order: Int32Array; private readonly at = new Int32Array(1024);
  private n = 0; private ready = false;
  /** last frame: people, visible shapes, triangles */
  readonly drawn = { people: 0, shapes: 0, tris: 0 };
  constructor(private readonly max: number, verts: number, indices: number, material: THREE.Material, private readonly people: THREE.DataTexture) {
    super(max, verts, indices, material);
    this.name = 'crowdBatch'; this.frustumCulled = false; this.perObjectFrustumCulled = false; this.sortObjects = false; this.castShadow = this.receiveShadow = true;
    this.shape = new Int32Array(max); this.order = new Int32Array(max); this.rec = new Float32Array(max * 4 * TX);
  }
  /** returns the shape's id. 32 bytes a vertex: position f32x3, normal i8x4, uv u16x2, bones u8x4, weights u8x4, and cl u8x4:
   *  hair hull flag, picture layer (so at most 256 people), held in the hands (255) or in clothes a dye can change (60), plain colour in place of the picture (umbrella.ts TINTS, from 1) */
  addShape(m: BakedMesh & { tint?: Uint8Array }, layer: number): number {
    const g = new THREE.BufferGeometry(), n = m.pos.length / 3, nrm = new Int8Array(n * 4), cl = new Uint8Array(n * 4), jw = byteWeights(m.jw);
    for (let v = 0; v < n; v++) { for (let c = 0; c < 3; c++) nrm[v * 4 + c] = Math.round(m.nrm[v * 3 + c] * 127); cl[v * 4] = m.cut[v] > 0.5 ? 255 : 0; cl[v * 4 + 1] = layer; cl[v * 4 + 2] = m.held?.[v] ? 255 : m.cut[v] > 0.5 || m.uv[v * 2 + 1] < HEAD_V ? 0 : 60; cl[v * 4 + 3] = m.tint?.[v] ?? 0; }
    for (const [k, a, c] of [['position', m.pos, 3], ['normal', nrm, 4], ['uv', Uint16Array.from(m.uv, (v) => Math.round(v * 65535)), 2], ['cj', Uint8Array.from(m.ji), 4], ['cw', jw, 4], ['cl', cl, 4]] as [string, Float32Array, number][]) g.setAttribute(k, new THREE.BufferAttribute(a, c, k !== 'position'));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    const id = this.addGeometry(g), r = this.getGeometryRangeAt(id)! as unknown as { start: number; count: number }; this.ranges[id] = { start: r.start, count: r.count }; g.dispose();
    if (!this.ready) {
      // the batch's own transforms stay identity (the material places people); person k reads row k
      for (let k = 0; k < this.max; k++) this.addInstance(id);
      const q = this as unknown as Internals, ind = q._indirectTexture.image.data as unknown as Uint32Array; for (let k = 0; k < this.max; k++) ind[k] = k; q._indirectTexture.needsUpdate = true; this.ready = true;
    }
    return id;
  }
  /** one empty triangle: the batch has its vertex layout before the first person is in, so the engine's warm pass (one of each
   *  class of mesh, hidden ones too) links its programs behind the loading screen and not when the first person is drawn */
  warm() { const z = (n: number) => new Float32Array(3 * n); this.addShape({ pos: z(3), nrm: z(3), uv: z(2), ji: z(4), jw: z(4), cut: z(1), idx: Uint16Array.of(0, 1, 2) }, 0); }
  /** told the renderer that draws it (CrowdRenderer sends the walk table's new rows through it) */
  drawnBy: ((renderer: unknown) => void) | null = null;
  override onBeforeRender(...a: Parameters<THREE.BatchedMesh['onBeforeRender']>) { this.drawnBy?.(a[0]); super.onBeforeRender(...a); }
  begin() { this.n = 0; }
  /** scale + 2: what they held is gone (EMPTY_HANDS). upper, lower: the dye on their clothes (wardrobe/dye.ts packGain). false: the batch is full */
  push(shape: number, x: number, y: number, z: number, yaw: number, f0: number, f1: number, t: number, scale: number, upper = 0, lower = 0): boolean {
    if (this.n >= this.max) return false;
    const o = this.n * 4 * TX, r = this.rec; r[o] = x; r[o + 1] = y; r[o + 2] = z; r[o + 3] = yaw; r[o + 4] = f0; r[o + 5] = f1; r[o + 6] = t; r[o + 7] = scale; r[o + 8] = upper; r[o + 9] = lower; this.shape[this.n++] = shape; return true;
  }
  commit() {
    const q = this as unknown as Internals, S = this.shape, rec = this.rec, ord = this.order, D = this.people.image.data as unknown as Float32Array, B = (this.geometry.index?.array.BYTES_PER_ELEMENT ?? 1);
    // counting sort by shape: no comparator calls and nothing allocated a frame
    const at = this.at, m = this.ranges.length; at.fill(0, 0, m + 1); for (let k = 0; k < this.n; k++) at[S[k] + 1]++;
    for (let k = 1; k <= m; k++) at[k] += at[k - 1]; for (let k = 0; k < this.n; k++) ord[at[S[k]]++] = k;
    let shapes = 0, tris = 0, last = -1;
    for (let k = 0; k < this.n; k++) {
      const p = ord[k], r = this.ranges[S[p]], o = p * 4 * TX, q8 = k * 4 * TX; for (let c = 0; c < 10; c++) D[q8 + c] = rec[o + c];
      q._multiDrawStarts[k] = r.start * B; q._multiDrawCounts[k] = r.count; tris += r.count / 3;
      if (S[p] !== last) { last = S[p]; q._mergedDrawStarts[shapes] = r.start * B; q._mergedDrawCounts[shapes] = r.count; q._mergedDrawInstanceCounts[shapes++] = 0; }
      q._mergedDrawInstanceCounts[shapes - 1]++;
    }
    q._multiDrawCount = this.n; q._mergedDrawCount = shapes; q._multiDrawBytesPerElement = B; this.people.needsUpdate = true; this.visible = this.n > 0;
    this.drawn.people = this.n; this.drawn.shapes = shapes; this.drawn.tris = tris;
  }
  /** three calls this before each pass; commit() has done it once for all of them */
  _updateDrawParameters() { /* see commit */ }
}
