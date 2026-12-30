/** What the eye makes of a sun it cannot look at (weather, 2026-12-30): light scattered in the eye and in the summer haze, falling with the square of the
 *  angle (Stiles and Holladay), laid over whatever stands before it, so house edges near a low sun lose their contrast and turn gold. No lens, no spots, no
 *  pass: one uniform tells whether the sun is in sight. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, dot, float, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
const at = uniform(new THREE.Vector2()), span = uniform(new THREE.Vector2(1, 1)), light = uniform(new THREE.Color(0, 0, 0)), on = uniform(0);
export const sunGlare = (hdr: any): any => Fn(() => {
  const c: any = vec4(hdr).toVar();
  If((on as any).greaterThan(0.001), () => { const d: any = (vec2(uv()) as any).sub(at as any).mul(span as any), t2: any = dot(d, d); c.rgb.addAssign(vec3(light as any).mul(on as any).mul(float(1).div(t2.mul(0.62).add(1)).add(float(0.1).div(t2.mul(0.03).add(1))))); });
  return c;
})();
const p = new THREE.Vector3(); let seen = 0;
/** per frame. `el` the sun's height, `color` its light's hue, `clear` 0 under cloud, `blocked` does a house hide it from the eye? */
export function updateSunGlare(cam: THREE.PerspectiveCamera, dir: THREE.Vector3, el: number, color: THREE.Color, clear: number, exposure: number, blocked: () => boolean, dt: number, cut: boolean): void {
  const e = cam.matrixWorld.elements, ahead = -(dir.x * e[8] + dir.y * e[9] + dir.z * e[10]), up = Math.min(1, Math.max(0, (el + 0.35) / 0.6)), k = el < 14 ? up : Math.max(0.2, 1 - (el - 14) / 14);
  if (ahead < 0.2 || el < -0.35 || clear < 0.05) { seen = 0; on.value = 0; return; }
  const want = blocked() ? 0 : 1; seen = cut ? want : seen + (want - seen) * Math.min(1, dt / 0.12);
  p.copy(dir).multiplyScalar(1000).add(cam.position).project(cam); (at.value as THREE.Vector2).set(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  const h = 2 * Math.tan((cam.fov * Math.PI) / 360) * 57.3; (span.value as THREE.Vector2).set(h * cam.aspect, h); // degrees, near enough round the sun
  const m = Math.max(color.r, color.g, color.b, 1e-4); (light.value as THREE.Color).setRGB(color.r / m, Math.max(color.g / m, 0.5) * 0.98, Math.max(color.b / m, 0.16)).multiplyScalar(0.95 / exposure);
  on.value = seen * k * clear;
}
