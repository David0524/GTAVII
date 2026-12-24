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

/**
 * A dark decal laid on the street (contact shadows: black with alpha) fades by as much as the haze hides the ground under it.
 * With `fog: false` alone it stays jet black in haze that has all but hidden the car: black dashes down a hazy avenue.
 * Where no haze is attached (thumbnails, test lots) nothing changes.
 */
export function shadeInHaze<M extends THREE.Material>(m: M): M {
  (m as any).fog = true; // three calls setupFog only then; no fog color is added here
  (m as any).setupFog = (_builder: any, out: any) => (lightLeft.node ? vec4((vec4(out) as any).rgb, (vec4(out) as any).a.mul(lightLeft.node)) : out);
  return m;
}

/** the same for light that multiplies what lies under it (headlight pools): in haze there is less of the road to light */
export function glowInHaze<M extends THREE.Material>(m: M): M {
  (m as any).fog = true;
  (m as any).setupFog = (_builder: any, out: any) => (lightLeft.node ? vec4((vec4(out) as any).rgb.mul(lightLeft.node), (vec4(out) as any).a) : out);
  return m;
}
