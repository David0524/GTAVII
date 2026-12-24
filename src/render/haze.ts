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
import { FOG_PARKS } from '../world/air';
import { Fn, If, abs, cameraPosition, cameraWorldMatrix, dot, float, fog, max, min, mix, mx_noise_float, normalize, positionView, select, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

const color = uniform(new THREE.Color()), thick = uniform(2.2e-4), sun = uniform(new THREE.Vector3(0, 1, 0)), warm = uniform(0), mist = uniform(0), floor = uniform(0), parkK = uniform(0), parkBox = uniform(new THREE.Vector4(0, -269, 126, -47)), time = uniform(0);
/** the haze's colour factor looking along `d` (world, unit) */
export const hazeTint = (d: any): any => {
  const s: any = max(dot(d, sun as any), 0), w: any = s.mul(s).mul(s).mul(warm as any);
  return mix(mix(vec3(1), vec3(0.95, 0.99, 1.06), warm as any), vec3(1.5, 1.12, 0.72), w);
};
/** what is left of a light after the air before it: glows laid over the picture lose it but add no haze of their own (additive.ts) */
export const lightLeft: { node: any } = { node: null };
/** once, before anything is compiled. `ground` false (Low): no dawn fog and no mist in the shaders at all */
export function attachHaze(scene: THREE.Scene, ground = true): void {
  const V: any = positionView, dist: any = V.length().toVar(), D: any = cameraWorldMatrix.mul(vec4(V, 0)).xyz.div(max(dist, 1e-3)).toVar(), y: any = D.y.mul(dist).add(cameraPosition.y).sub(floor as any);
  const air: any = max(float(1).sub(dist.mul(thick as any).negate().exp()), smoothstep(2600, 3800, dist));
  const low: any = !ground ? float(0) : (mist as any).mul(y.max(0).div(-0.7).exp()).mul(float(1).sub(dist.div(-45).exp()));
  // ground fog lies in the nearest park: the way through it, thinning with height (three samples), whatever stands behind
  const bank: any = !ground ? float(1) : Fn(() => {
    const thru: any = float(1).toVar();
    If((parkK as any).greaterThan(0.001), () => {
      const E: any = cameraPosition, inv = (v: any): any => float(1).div(select(abs(v).lessThan(1e-4), float(1e-4), v)), B: any = parkBox;
      const ax: any = B.x.sub(E.x).mul(inv(D.x)), bx: any = B.z.sub(E.x).mul(inv(D.x)), az: any = B.y.sub(E.z).mul(inv(D.z)), bz: any = B.w.sub(E.z).mul(inv(D.z));
      const top: any = E.y.sub(floor as any).sub(9).div(D.y.negate().add(select(abs(D.y).lessThan(1e-4), float(1e-4), float(0)))), down: any = D.y.lessThan(0); // where the ray passes the top of the layer
      const t0: any = max(max(max(min(ax, bx), min(az, bz)), 0), select(down, top, float(0))).toVar(), t1: any = min(min(min(max(ax, bx), max(az, bz)), dist), select(down, float(1e6), top)).toVar();
      If(t1.greaterThan(t0), () => {
        const at = (t: any): any => max(E.y.add(D.y.mul(t)).sub(floor as any), 0).div(-1.7).exp();
        const drift: any = (mx_noise_float as any)(vec3(E.x.add(D.x.mul(t1)).div(26), E.z.add(D.z.mul(t1)).div(26), (time as any).mul(0.03))).mul(0.9).add(0.75).max(0.08);
        const tm: any = t0.add(t1).mul(0.5), mx: any = E.x.add(D.x.mul(tm)), mz: any = E.z.add(D.z.mul(tm)), ragged: any = (mx_noise_float as any)(vec3(mx.div(17), mz.div(17), (time as any).mul(0.02).add(3))).mul(15), rim: any = min(min(mx.sub(B.x), B.z.sub(mx)), min(mz.sub(B.y), B.w.sub(mz))).add(ragged); // it thins out over the last metres, or from a roof the bank is a box
        thru.assign(t1.sub(t0).mul(at(t0).add(at(t0.add(t1).mul(0.5)).mul(4)).add(at(t1))).div(6).mul(parkK as any).mul(drift).mul(smoothstep(0, 30, rim)).mul(-0.021).exp());
      });
    });
    return thru;
  })();
  const left: any = air.oneMinus().mul(low.oneMinus()).mul(bank).toVar(); lightLeft.node = left;
  (scene as any).fogNode = fog(vec3(color as any).mul(hazeTint(normalize(D))), left.oneMinus());
}
/** per frame, after Atmosphere.update() */
export function updateHaze(f: THREE.Fog, perMetre: number, mistiness: number, groundY: number, sunDir: THREE.Vector3, sunEl: number): void {
  { const c = color.value as THREE.Color, l = flashLight.value as THREE.Color; c.copy(f.color); c.r += l.r * 0.06; c.g += l.g * 0.06; c.b += l.b * 0.06; } thick.value = perMetre; mist.value = 0.2 * mistiness; floor.value = groundY; (sun.value as THREE.Vector3).copy(sunDir);
  warm.value = Math.min(1, Math.max(0, (sunEl + 2) / 5)) * (0.12 + 0.88 * Math.min(1, Math.max(0, 1 - (sunEl - 8) / 30)));
  f.near = 0; f.far = 1.3 / perMetre; // for whoever still reads the linear range
}
/** per frame: how much ground fog, for the park nearest the eye */
export function updateGroundFog(k: number, eye: THREE.Vector3, dt: number): void {
  parkK.value = k; if (k <= 0) return; time.value = (time.value + dt) % 3600;
  let best = 1e9; for (const p of FOG_PARKS) { const d = Math.hypot(Math.max(p[0] - eye.x, 0, eye.x - p[2]), Math.max(p[1] - eye.z, 0, eye.z - p[3])); if (d < best) { best = d; (parkBox.value as THREE.Vector4).set(p[0] - 14, p[1] - 14, p[2] + 14, p[3] + 14); } }
}
