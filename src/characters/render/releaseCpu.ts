/**
 * Drops a mesh's vertex arrays once the graphics card has them (the index stays: draws read it). For meshes nothing reads back: hair.
 * three calls onAfterRender for every mesh it meets, drawn or not: one put off (its shader still being built or linked, render/buildBudget.ts,
 * asyncLinks.ts) had its arrays emptied before anything was uploaded, and then got buffers of nothing: Delphine and Teddy played a whole mission
 * bald, with only the hair painted on the skin (mission play, 31 Dec). A shadow's draw uploads only what a shadow needs. So each array goes when
 * its own buffer is there, and the mesh is asked again at its next draw until all are gone.
 */
import type * as THREE from 'three/webgpu';

type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
type Store = { array: ArrayLike<number>; count: number };
const storeOf = (a: Attr) => ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a) as unknown as Store & object;

export function releaseWhenUploaded(m: THREE.Mesh) {
  const prev = m.onAfterRender; let bounds = false;
  m.onAfterRender = function (this: THREE.Mesh, ...args: Parameters<THREE.Mesh['onAfterRender']>) {
    prev.apply(this, args); const g = m.geometry; if (!g.index) { m.onAfterRender = prev; return; }
    const B = (args[0] as unknown as { backend?: { has(o: object): boolean; get(o: object): { bufferGPU?: unknown; buffer?: unknown } } }).backend;
    let left = 0;
    for (const k of Object.keys(g.attributes)) {
      const s = storeOf(g.attributes[k] as Attr); if (!s.array.length) continue;
      const e = B?.has(s) ? B.get(s) : null; if (!e || (e.bufferGPU ?? e.buffer) === undefined) { left++; continue; }
      // bounds first, and the counts zeroed with the arrays: a count left over the empty array read undefined, and a later
      // computeBoundingBox/Sphere or raycast (gameplay's bot frame check) got NaN (engine report)
      if (!bounds) { bounds = true; if (g.attributes.position && storeOf(g.attributes.position as Attr).array.length) { g.computeBoundingBox(); g.computeBoundingSphere(); } }
      (s as { array: ArrayLike<number> }).array = new (s.array.constructor as Float32ArrayConstructor)(0); s.count = 0;
    }
    if (!left) m.onAfterRender = prev;
  };
}
