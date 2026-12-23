/** Cloud shadows moving over the streets (weather, 2026-12-23): a slow pattern on the sun light's own colour, so everything the
 *  sun lights gets it (streets, walls, people, cars) with no pass and no texture. No clouds: one compare. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, float, mix, mx_noise_float, positionWorld, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import { CLOUD_SHADE, type Clouds } from '../world/air';

const light = uniform(new THREE.Color()), depth = uniform(0), edge = uniform(0), slide = uniform(new THREE.Vector2()), slant = uniform(new THREE.Vector2());
/** call once, before anything is compiled */
export function attachCloudShade(sun: THREE.DirectionalLight): void {
  (sun as any).colorNode = Fn(() => {
    const c: any = vec3(light as any).toVar();
    If(depth.greaterThan(0.001), () => {
      const P: any = positionWorld, q: any = P.xz.sub(vec2(slant as any).mul(P.y)).add(slide as any); // along the sun's rays, so a wall and its street agree
      const n: any = mx_noise_float(q.div(420)).add(mx_noise_float(q.div(150).add(7.3)).mul(0.45)); // cumulus: a few hundred metres across
      c.mulAssign(mix(float(1), float(1).sub(depth), smoothstep(edge as any, (edge as any).add(0.16), n)));
    });
    return c;
  })();
}
let shown = 0;
/** per frame, after Atmosphere.update(): `k` 0..1 how much of this sky is out (0 under overcast) */
export function updateCloudShade(sun: THREE.DirectionalLight, dir: THREE.Vector3, clouds: Clouds, k: number, dt: number, wind: THREE.Vector2): number {
  (light.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity);
  const s = CLOUD_SHADE[clouds]; shown += (s.depth * k - shown) * Math.min(1, dt / 4); if (shown < 1e-3) shown = 0;
  depth.value = dir.y > 0.05 ? shown : 0; edge.value = 0.42 - s.cover;
  (slide.value as THREE.Vector2).x -= wind.x * dt * 9; (slide.value as THREE.Vector2).y -= wind.y * dt * 9; // aloft it blows ~9 m/s
  (slant.value as THREE.Vector2).set(dir.x, dir.z).divideScalar(Math.max(0.12, dir.y));
  return shown;
}
