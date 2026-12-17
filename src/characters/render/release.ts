import type * as THREE from 'three/webgpu';

/**
 * Releases what the renderer keeps per drawn object. three r187 holds a RenderObject per (object, material, pass) until the
 * OBJECT or the MATERIAL dispatches 'dispose': geometry.dispose() only drops the attributes, and the RenderObject (with its
 * geometry and index) stays reachable from the shared material's 'dispose' listener. Peds share one module-scope skin
 * material, so every despawned ped leaked its geometry (perf soak, High 30 min: +17 MB/min, 364 MB under SkinNodeMaterial).
 * Dispatching the object's own 'dispose' runs RenderObject.dispose (listeners off, chain entry, bindings, node data).
 * Safe on shared geometry: it touches only this object's render objects.
 */
const OLD = typeof location !== 'undefined' && location.search.includes('oldrelease'); // A/B: the leaking release
export function releaseObject(root: THREE.Object3D) {
  if (OLD) return;
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) o.dispatchEvent({ type: 'dispose' } as never); });
}

/** releaseObject + the mesh's own geometry (for geometry built for this mesh alone) + removal from the scene. */
export function releaseMesh(m: THREE.Mesh) {
  releaseObject(m); m.geometry.dispose(); m.removeFromParent();
}
