/** Cloud shadows moving over the streets (weather, 2026-12-23): a slow pattern on the sun light's own colour, so everything the
 *  sun lights gets it (streets, walls, people, cars) with no pass and no texture. No clouds: one compare. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, float, mix, positionWorld, sin, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import { CLOUD_SHADE, type Clouds } from '../world/air';

/** how far the clouds have drifted (m): a rig may move it */
export const slide = uniform(new THREE.Vector2());
const light = uniform(new THREE.Color()), depth = uniform(0), edge = uniform(0), slant = uniform(new THREE.Vector2());
const SOFT = 0.16;
/** the pattern, about -1..1, patches 100 to 500 m across: folded sines, so that the CPU gets the same number as the GPU */
const cover = (px: any, py: any, s: (v: any) => any): any => {
  const cpu = typeof px === 'number', add = (...v: any[]): any => v.reduce((a, b) => (cpu ? a + b : a.add(b))), mul = (a: any, b: any): any => (cpu ? a * b : a.mul(b));
  const x = mul(px, 1 / 130), y = mul(py, 1 / 130);
  let wx: any = add(x, mul(s(add(mul(y, 0.53), 0.7)), 1.6), mul(s(add(mul(y, 1.31), mul(x, -0.45))), 0.7)), wy: any = add(y, mul(s(add(mul(x, 0.47), 2.1)), 1.5), mul(s(add(mul(x, 1.17), mul(y, 0.61), 1)), 0.8));
  if (!cpu) { wx = wx.toVar(); wy = wy.toVar(); }
  return add(mul(mul(s(wx), s(wy)), 0.5), mul(s(add(mul(wx, 0.61), mul(wy, 0.37), 1.9)), 0.28), mul(mul(s(add(mul(wx, 1.9), mul(wy, -0.8))), s(add(mul(wy, 2.3), mul(wx, 0.5), 0.6))), 0.2), mul(mul(s(add(mul(wx, 4.1), mul(wy, 1.3))), s(add(mul(wy, 4.7), mul(wx, -1.1)))), 0.09));
};
/** where the pattern passes `share` of the ground (its quantiles, measured) */
const edgeFor = (share: number) => 0.094 - (share - 0.38) * 0.92 - SOFT / 2;
/** 0..1 how much of the direct sun the clouds take over the block round the camera, averaged over some seconds: for the baked bounce */
export const blockShade = { value: 0 };
/** call once, before anything is compiled */
export function attachCloudShade(sun: THREE.DirectionalLight): void {
  (sun as any).colorNode = Fn(() => {
    const c: any = vec3(light as any).toVar();
    If(depth.greaterThan(0.001), () => {
      const P: any = positionWorld, q: any = P.xz.sub(vec2(slant as any).mul(P.y)).add(slide as any); // along the sun's rays, so a wall and its street agree
      const n: any = cover(q.x, q.y, sin);
      c.mulAssign(mix(float(1), float(1).sub(depth), smoothstep(edge as any, (edge as any).add(SOFT), n)));
    });
    return c;
  })();
}
let shown = 0;
/** per frame, after Atmosphere.update(): `k` 0..1 how much of this sky is out (0 under overcast) */
export function updateCloudShade(sun: THREE.DirectionalLight, dir: THREE.Vector3, clouds: Clouds, k: number, dt: number, wind: THREE.Vector2, eye: THREE.Vector3): number {
  (light.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity);
  const s = CLOUD_SHADE[clouds]; shown += (s.depth * k - shown) * Math.min(1, dt / 4); if (shown < 1e-3) shown = 0;
  depth.value = dir.y > 0.05 ? shown : 0; edge.value = edgeFor(s.cover);
  (slide.value as THREE.Vector2).x -= wind.x * dt * 9; (slide.value as THREE.Vector2).y -= wind.y * dt * 9; // aloft it blows ~9 m/s
  (slant.value as THREE.Vector2).set(dir.x, dir.z).divideScalar(Math.max(0.12, dir.y));
  let sum = 0;
  if (depth.value > 0) for (let i = 0; i < 9; i++) {
    const n = cover(eye.x + ((i % 3) - 1) * 45 + (slide.value as THREE.Vector2).x, eye.z + (Math.floor(i / 3) - 1) * 45 + (slide.value as THREE.Vector2).y, Math.sin), t = Math.min(1, Math.max(0, (n - edge.value) / SOFT));
    sum += (depth.value * t * t * (3 - 2 * t)) / 9;
  }
  blockShade.value += (sum - blockShade.value) * Math.min(1, dt / 8);
  return shown;
}
