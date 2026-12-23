/**
 * Additive light over the picture that leaves the scene pass's alpha alone. The alpha carries the wet ground's mask
 * (render/WetReflections.ts); three's AdditiveBlending adds to it, so a pool of light on a wet sidewalk dried it out.
 * Same colour result as AdditiveBlending. Use it for anything additive that lies on, or is seen against, the street.
 */
import * as THREE from 'three/webgpu';

export function additiveLight<M extends THREE.Material>(m: M): M {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  return m;
}
