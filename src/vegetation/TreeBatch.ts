/**
 * One draw for every near tree of one part and detail level (vegetation stream, 2026-12-24): bark or leaves, all species and
 * variants. three's BatchedMesh keeps the variants' shapes in one buffer; WebGPU draws equal trees together, WebGL2 sends the lot
 * as one multi-draw. Every tree is registered once, with its matrix, and nothing is sent again: each pass only picks a list of
 * tree numbers. (It was one InstancedMesh per variant, part and level: 28 draws in Madison Square on Ultra, 14 more in its shadows.)
 *
 *   lists   main: in the covered view (view.ts) · all: every tree in range, for a camera outside it · near: casters in the
 *           finest sun cascade; the far cascades take cards (Impostors.shadowProxy)
 *
 * Overrides BatchedMesh._updateDrawParameters (three r187), which would test every tree against the frustum in every pass.
 */
import * as THREE from 'three/webgpu';
import { nearShadow, type ViewSet } from './view';

interface Internals {
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number;
  _mergedDrawStarts: Int32Array; _mergedDrawCounts: Int32Array; _mergedDrawInstanceCounts: Int32Array; _mergedDrawCount: number;
  _indirectTexture: THREE.DataTexture; _visibilityChanged: boolean;
}
const NONE: number[] = [];

export class TreeBatch extends THREE.BatchedMesh {
  private lists = { main: NONE, all: NONE, near: NONE };
  private pick: number[] = NONE; private filled: number[] | null = null; private inShadow = false;
  private range: { start: number; count: number }[] = [];

  /** shapes: one geometry per variant slot · slotOf: which one each tree uses · matrices: 16 floats a tree */
  constructor(name: string, shapes: THREE.BufferGeometry[], private slotOf: Uint8Array, matrices: Float32Array, material: THREE.Material, private view: ViewSet) {
    super(slotOf.length, shapes.reduce((s, g) => s + g.getAttribute('position').count, 0), shapes.reduce((s, g) => s + g.index!.count, 0), material);
    this.name = name; this.frustumCulled = false; this.perObjectFrustumCulled = false; this.sortObjects = false; this.receiveShadow = true;
    const ids = shapes.map((g) => this.addGeometry(g)), m = new THREE.Matrix4();
    for (const id of ids) { const r = this.getGeometryRangeAt(id)!; this.range.push({ start: r.start, count: r.count }); }
    for (let i = 0; i < slotOf.length; i++) this.setMatrixAt(this.addInstance(ids[slotOf[i]]), m.fromArray(matrices, i * 16));
    this.visible = false;
  }
  /** each list holds tree numbers, equal shapes next to each other */
  setLists(main: number[], all: number[], near: number[] = NONE) {
    const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]), l = this.lists;
    if (!same(l.main, main)) l.main = main; if (!same(l.all, all)) l.all = all; if (!same(l.near, near)) l.near = near; // kept arrays need no upload
    this.visible = all.length + near.length > 0;
  }
  override onBeforeRender = ((_r: unknown, _s: unknown, cam: THREE.Camera) => { if (!this.inShadow) this.pick = this.view.covers(cam) ? this.lists.main : this.lists.all; }) as never;
  override onBeforeShadow = ((_r: unknown, _o: unknown, _c: unknown, sc: THREE.Camera) => { this.inShadow = true; this.pick = nearShadow(sc) ? this.lists.near : NONE; }) as never;
  override onAfterShadow = (() => { this.inShadow = false; }) as never;
  override raycast() { /* the colliders are the engine's */ }

  /** three calls this for every draw, before it reads the draw ranges */
  _updateDrawParameters() {
    const t = this as unknown as Internals, ids = this.pick; if (ids === this.filled) return;
    this.filled = ids;
    const bytes = (this.geometry.index!.array as Uint16Array | Uint32Array).BYTES_PER_ELEMENT, ind = t._indirectTexture.image.data as unknown as Uint32Array;
    let runs = 0, last = -1;
    for (let i = 0; i < ids.length; i++) {
      const slot = this.slotOf[ids[i]], r = this.range[slot];
      ind[i] = ids[i]; t._multiDrawStarts[i] = r.start * bytes; t._multiDrawCounts[i] = r.count;
      if (slot === last) t._mergedDrawInstanceCounts[runs - 1]++;
      else { t._mergedDrawStarts[runs] = r.start * bytes; t._mergedDrawCounts[runs] = r.count; t._mergedDrawInstanceCounts[runs++] = 1; last = slot; }
    }
    t._multiDrawCount = ids.length; t._mergedDrawCount = runs; t._multiDrawBytesPerElement = bytes; t._visibilityChanged = false;
    if (ids.length) t._indirectTexture.needsUpdate = true;
  }
  get mainTris() { return this.lists.main.reduce((s, i) => s + this.range[this.slotOf[i]].count / 3, 0); }
  get mainCount() { return this.lists.main.length; }
  get bytes() { let b = this.geometry.index!.array.byteLength; for (const a of Object.values(this.geometry.attributes)) b += (a as THREE.BufferAttribute).array.byteLength; return b; }
}
