/**
 * A streamed room's vertex arrays go once the graphics card has them (the attribute keeps its count, the index its draw size; nothing updates these buffers
 * again), and the BuiltInterior's copy with them, so the typed arrays are garbage. A mesh that is never drawn keeps its arrays.
 * three calls onAfterRender also for a mesh whose draw was put off (its shader still being built), and a shadow's draw uploads only what a shadow needs. Freed
 * after the first call, such a mesh got buffers of nothing and stayed away for good (hair, 31 Dec: leads went bald; a wall could be missing the same way). So an
 * array goes only when its own buffer is on the card, and the mesh is asked again at its next draw. What the room's shader does not read is never uploaded: it
 * goes once normal and color are there, for the room's own draw uploads all it reads together.
 */
import type * as THREE from 'three/webgpu';

export const EMPTY_F32 = new Float32Array(0), EMPTY_U32 = new Uint32Array(0);
/** a mesh whose arrays are not all up after so many draws with its position there keeps the rest */
export const ASK = 600;
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
type Store = { array: ArrayLike<number> };
type Backend = { has(o: object): boolean; get(o: object): { bufferGPU?: unknown; buffer?: unknown } };
const storeOf = (a: Attr) => ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a) as unknown as Store;

/** hold(): keeps the arrays a while longer (the prop models read the cell meshes while they load) */
export function releaseOnDraw(mesh: THREE.Mesh, owner: { [k: string]: unknown } | null, key: string, hold: () => boolean) {
  const prev = mesh.onAfterRender; let asked = 0;
  mesh.onAfterRender = function (this: THREE.Object3D, ...args: Parameters<THREE.Object3D['onAfterRender']>) {
    prev.apply(this, args);
    if (hold()) return;
    const g = mesh.geometry, B = (args[0] as unknown as { backend?: Backend }).backend, up = (a: Attr | null | undefined) => { if (!a) return false; const s = storeOf(a); if (!B?.has(s)) return false; const e = B.get(s); return (e.bufferGPU ?? e.buffer) !== undefined; };
    if (!up(g.attributes.position) || (g.index && !up(g.index))) return;
    const all = Object.values(g.attributes) as Attr[], room = up(g.attributes.normal) && up(g.attributes.color);
    if (!room && !all.every(up)) { if (++asked >= ASK) mesh.onAfterRender = prev; return; }
    mesh.onAfterRender = prev;
    queueMicrotask(() => {
      g.computeBoundingSphere(); g.computeBoundingBox();
      for (const a of all) storeOf(a).array = EMPTY_F32;
      if (g.index) (g.index as unknown as Store).array = EMPTY_U32;
      if (owner && owner[key]) owner[key] = { position: EMPTY_F32, normal: EMPTY_F32, color: EMPTY_F32, uv: EMPTY_F32, pat: EMPTY_F32, light: EMPTY_F32, index: EMPTY_U32 };
    });
  } as THREE.Object3D['onAfterRender'];
}
