/**
 * The air between things (weather, 2026-12-23), for every fogged material and the sky's horizon band alike:
 *   haze   exponential with distance; how thick by hour and weather is world/air.ts. Its colour is Atmosphere's (scene.fog.color),
 *          warmer towards a low sun and a little cooler away from it, as lit haze is.
 *   mist   a knee-high layer over warm wet asphalt, only in the first minutes after rain.
 * No pass, no varying (it works from the view position three's own fog already reads). The far edge of the world still closes at 3800 m.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { flashLight } from './flash';
import { cameraPosition, cameraWorldMatrix, dot, float, fog, max, mix, normalize, positionView, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

const color = uniform(new THREE.Color()), thick = uniform(2.2e-4), sun = uniform(new THREE.Vector3(0, 1, 0)), warm = uniform(0), mist = uniform(0), floor = uniform(0);
/** the haze's colour factor looking along `d` (world, unit) */
export const hazeTint = (d: any): any => {
  const s: any = max(dot(d, sun as any), 0), w: any = s.mul(s).mul(s).mul(warm as any);
  return mix(mix(vec3(1), vec3(0.95, 0.99, 1.06), warm as any), vec3(1.5, 1.12, 0.72), w);
};
/** what is left of a light after the air before it: glows laid over the picture lose it but add no haze of their own (additive.ts) */
export const lightLeft: { node: any } = { node: null };
/** once, before anything is compiled */
export function attachHaze(scene: THREE.Scene): void {
  const V: any = positionView, dist: any = V.length().toVar(), D: any = cameraWorldMatrix.mul(vec4(V, 0)).xyz.div(max(dist, 1e-3)).toVar(), y: any = D.y.mul(dist).add(cameraPosition.y).sub(floor as any);
  const air: any = max(float(1).sub(dist.mul(thick as any).negate().exp()), smoothstep(2600, 3800, dist));
  const low: any = (mist as any).mul(y.max(0).div(-0.7).exp()).mul(float(1).sub(dist.div(-45).exp()));
  const left: any = air.oneMinus().mul(low.oneMinus()).toVar(); lightLeft.node = left;
  (scene as any).fogNode = fog(vec3(color as any).mul(hazeTint(normalize(D))), left.oneMinus());
}
/** per frame, after Atmosphere.update() */
export function updateHaze(f: THREE.Fog, perMetre: number, mistiness: number, groundY: number, sunDir: THREE.Vector3, sunEl: number): void {
  { const c = color.value as THREE.Color, l = flashLight.value as THREE.Color; c.copy(f.color); c.r += l.r * 0.06; c.g += l.g * 0.06; c.b += l.b * 0.06; } thick.value = perMetre; mist.value = 0.2 * mistiness; floor.value = groundY; (sun.value as THREE.Vector3).copy(sunDir);
  warm.value = Math.min(1, Math.max(0, (sunEl + 2) / 5)) * (0.12 + 0.88 * Math.min(1, Math.max(0, 1 - (sunEl - 8) / 30)));
  f.near = 0; f.far = 1.3 / perMetre; // for whoever still reads the linear range
}
