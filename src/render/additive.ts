/**
 * Additive light over the picture that leaves the scene pass's alpha alone. The alpha carries the wet ground's mask
 * (render/WetReflections.ts); three's AdditiveBlending adds to it, so a pool of light on a wet sidewalk dried it out.
 * Same colour result as AdditiveBlending. Use it for anything additive that lies on, or is seen against, the street.
 * Haze takes light from it and adds none: with three's own fog every glow down an avenue added the haze's colour once more,
 * and a block of them summed to a white patch at its end.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { vec4 } from 'three/tsl';
import { lightLeft } from './haze';

export function additiveLight<M extends THREE.Material>(m: M): M {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  const own = (m as any).setupFog;
  if (own) (m as any).setupFog = function (this: any, builder: any, out: any) { return lightLeft.node ? vec4(vec4(out).rgb.mul(lightLeft.node), vec4(out).a) : own.call(this, builder, out); };
  return m;
}
