/** The Rocketbox eye island (shared by the head material and the lead hair draw that carries a face). */
import { float, vec2, vec3, mix, dot, smoothstep, max } from 'three/tsl';

/**
 * Rocketbox heads share one UV template: the eyeball is its own island at the bottom-left of the atlas, a disc round
 * EYE_UV. The head's skin tint and skin lighting used to reach it: Nick's sclera went yellow and his (already
 * yellow-green) irises read as jaundiced. eyeColour: the sclera desaturated to off-white, a yellow-green iris turned
 * hazel-brown (a period-normal colour; brown and blue irises are left as they are).
 */
export const EYE_UV: [number, number, number] = [0.266, 0.082, 0.078];
export const IRIS_UV: [number, number] = [0.266, 0.062];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function eyeIsland(uvNode: any): any { return smoothstep(float(EYE_UV[2]), float(EYE_UV[2] * 0.9), uvNode.distance(vec2(EYE_UV[0], EYE_UV[1]))); }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function eyeColour(tex: any, uvNode: any): any {
  // distance from the IRIS centre, which is not the island's centre: fitted on lead_nick by moving a mask disc until its
  // pupil sat on the rendered pupil (v 0.062; the island centre 0.082 put the iris mask on the upper lid and the
  // 'sclera' desaturation on the lower half of the iris)
  const d = uvNode.distance(vec2(IRIS_UV[0], IRIS_UV[1]));
  const lum = dot(tex, vec3(0.3, 0.6, 0.1));
  // iris: the inner disc; warm irises → hazel-brown at their luminance
  // the iris disc is r ≈ 0.021 in UV, the pupil ≈ 0.008 (measured on the lead_nick atlas)
  const iris = smoothstep(float(0.0235), float(0.0205), d);
  // warm irises (yellow-green, amber, light brown). The texture is sampled in LINEAR space: Nick's amber texel is
  // (0.17, 0.07, 0.024), so absolute differences fail; test chroma normalised by the brightest channel
  const mx = max(max(tex.r, tex.g), max(tex.b, float(1e-3)));
  const yg = smoothstep(float(0.55), float(0.35), tex.b.div(mx)).mul(smoothstep(float(0.25), float(0.38), tex.g.div(mx)));
  // hazel (linear): brown round the pupil, a green-gold band toward the outer iris
  // (the band is narrow and partial: spread over the whole iris it read olive-gold again)
  const band = smoothstep(float(0.011), float(0.0135), d).mul(smoothstep(float(0.0175), float(0.015), d));
  const hazel = mix(vec3(0.12, 0.058, 0.022), vec3(0.13, 0.1, 0.032), band.mul(0.45)).mul(lum.div(0.09).clamp(0.6, 1.4));
  // limbal ring: the iris darkens to a thin ring at its edge (every eye; it is what makes an iris read at 85 mm)
  const limbal = mix(float(1), float(0.35), smoothstep(float(0.0165), float(0.021), d).mul(iris));
  const irisC = mix(tex, hazel, yg.mul(iris)).mul(limbal);
  // sclera: outside the iris, bright texels lose their tint
  const sclera = float(1).sub(iris).mul(smoothstep(float(0.25), float(0.45), lum));
  return mix(irisC, vec3(lum).mul(vec3(1.02, 1.0, 0.97)), sclera.mul(0.85));
}

