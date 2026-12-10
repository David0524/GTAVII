import type * as THREE from 'three';

/**
 * Remove an object for good (three r187, engine 6cdcde81): geometry.dispose() alone leaves each mesh's
 * RenderObject registered on the scene's LightsNode; an object 'dispose' event frees it. Shared geometry and
 * materials are left alone unless `ownGeometry` says the caller made them for this object only.
 */
export function dropObject(o: THREE.Object3D, o2: { ownGeometry?: boolean } = {}) {
  o.removeFromParent();
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh && !(c as THREE.Line).isLine && !(c as THREE.Points).isPoints) return;
    c.dispatchEvent({ type: 'dispose' } as never);
    if (o2.ownGeometry) m.geometry?.dispose();
  });
}
