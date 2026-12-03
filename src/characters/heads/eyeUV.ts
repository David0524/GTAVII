/** The Rocketbox eye island (shared by the head material and the lead hair draw that carries a face). */
import { float, vec2, vec3, mix, dot, smoothstep } from 'three/tsl';

/**
 * Rocketbox heads share one UV template: the eyeball is its own island at the bottom-left of the atlas, a disc round
 * EYE_UV. The head's skin tint and skin lighting used to reach it: Nick's sclera went yellow and his (already
 * yellow-green) irises read as jaundiced. eyeColour: the sclera desaturated to off-white, a yellow-green iris turned
 * hazel-brown (a period-normal colour; brown and blue irises are left as they are).
 */
export const EYE_UV: [number, number, number] = [0.266, 0.082, 0.078];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function eyeIsland(uvNode: any): any { return smoothstep(float(EYE_UV[2]), float(EYE_UV[2] * 0.9), uvNode.distance(vec2(EYE_UV[0], EYE_UV[1]))); }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function eyeColour(tex: any, uvNode: any): any {
  const d = uvNode.distance(vec2(EYE_UV[0], EYE_UV[1]));
  const lum = dot(tex, vec3(0.3, 0.6, 0.1));
  // iris: the inner disc; yellow-green (green and red both well over blue, green ≥ red) → hazel-brown at its luminance
  const iris = smoothstep(float(0.024), float(0.019), d);
  const yg = smoothstep(float(0.05), float(0.15), tex.g.sub(tex.b)).mul(smoothstep(float(-0.02), float(0.04), tex.g.sub(tex.r)));
  const hazel = vec3(0.42, 0.27, 0.14).mul(lum.mul(2.4));
  const irisC = mix(tex, hazel, yg.mul(iris));
  // sclera: outside the iris, bright texels lose their tint
  const sclera = float(1).sub(iris).mul(smoothstep(float(0.25), float(0.45), lum));
  return mix(irisC, vec3(lum).mul(vec3(1.02, 1.0, 0.97)), sclera.mul(0.85));
}

