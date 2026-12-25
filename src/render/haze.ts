/**
 * The air between things (weather, 2026-12-23), for every fogged material and the sky's horizon band alike:
 *   haze   exponential with distance; how thick by hour and weather is world/air.ts, thinner with height (not in rain), so streets
 *          are hazier than roofs. Its mean colour and level are Atmosphere's (scene.fog.color); by the angle to the sun it goes from
 *          `away` (cool, dim) to `toward` (warm, bright), both read from the sky photographs of the hour (tools/textures/skyRim.py).
 *   mist   a knee-high layer over warm wet asphalt, only in the first minutes after rain.
 * No pass; High and Medium work per pixel from the view position three's own fog already reads, Low per vertex. The far edge of the world still closes at 3800 m.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { flashLight, shelfK } from './flash';
import { FOG_PARKS } from '../world/air';
import { sunTint } from '../world/skyModel';
import { Fn, If, abs, cameraPosition, cameraWorldMatrix, dot, float, fog, max, min, mix, mx_noise_float, normalize, positionView, select, smoothstep, varying, vec3, vec4 } from 'three/tsl';
import { frameUniform } from './frameUniform';

const color = frameUniform(new THREE.Color()), thick = frameUniform(2.2e-4), sun = frameUniform(new THREE.Vector3(1, 0, 0)), away = frameUniform(new THREE.Color(1, 1, 1)), toward = frameUniform(new THREE.Color(1, 1, 1)), aloft = frameUniform(1), shaded = frameUniform(0), sunView = frameUniform(new THREE.Vector3(1, 0, 0)), mist = frameUniform(0), floor = frameUniform(0), parkK = frameUniform(0), eyeUp = frameUniform(1.7), parkBox = frameUniform(new THREE.Vector4(0, -269, 126, -47)), time = frameUniform(0);
/** the haze thins to 1/e of its street part over this height, metres */
const FALL = 50;
/** what stays of it far above the roofs */
const ALOFT = 0.3;
/** the haze's colour factor looking along `d` (world, unit). `dist`: how much air lies before the surface, metres; none: all of it (the sky).
 *  Between houses the first of it stands in their shadow under a low sun, and has only the sky's light to scatter */
export const hazeTint = (d: any, dist: any = null): any => {
  const s: any = dot(d, sun as any).mul(0.5).add(0.5), s2: any = s.mul(s), w: any = s2.mul(s2);
  return mix(vec3(away as any), vec3(toward as any), dist ? w.mul(dist.div(dist.add(shaded as any))) : w);
};
/** what is left of a light after the air before it: glows laid over the picture lose it but add no haze of their own (additive.ts) */
export const lightLeft: { node: any } = { node: null };
/** once, before anything is compiled. `ground` false (Low): no dawn fog and no mist in the shaders at all */
export function attachHaze(scene: THREE.Scene, ground = true): void {
  if (!ground) { // Low: the same haze without its fall with height, worked out at the corners of each surface: a pixel only mixes it in.
    // (over the length of a wall or a street tile the haze grows as good as evenly; the far closure is the 8th power of the distance)
    const V: any = positionView, d2: any = dot(V, V), dist: any = d2.sqrt(), far: any = d2.div(2700 * 2700), far2: any = far.mul(far), left: any = dist.mul(thick as any).add(far2.mul(far2)).negate().exp();
    const s: any = dot(V, sunView as any).div(max(dist, 1e-3)).mul(0.5).add(0.5), s2: any = s.mul(s);
    const all: any = varying(vec4(vec3(color as any).mul(mix(vec3(away as any), vec3(toward as any), s2.mul(s2))), left), 'v_haze'); lightLeft.node = all.a;
    // ?hazepx=1: per pixel, to compare the cost
    if (typeof location !== 'undefined' && /[?&]hazepx=1/.test(location.search)) { const l: any = left.toVar(); lightLeft.node = l; (scene as any).fogNode = fog(vec3(color as any).mul(mix(vec3(away as any), vec3(toward as any), s2.mul(s2))), l.oneMinus()); return; }
    (scene as any).fogNode = fog(all.rgb, all.a.oneMinus()); return;
  }
  const V: any = positionView, dist: any = V.length().toVar(), D: any = cameraWorldMatrix.mul(vec4(V, 0)).xyz.div(max(dist, 1e-3)).toVar(), y: any = D.y.mul(dist).add(cameraPosition.y).sub(floor as any);
  const air: any = max(float(1).sub(dist.mul(thick as any).mul(mix(aloft as any, float(1), max(y.add(eyeUp as any), 0).div(-2 * FALL).exp())).negate().exp()), smoothstep(2600, 3800, dist));
  const low: any = (mist as any).mul(y.max(0).div(-0.7).exp()).mul(float(1).sub(min(dist, float(1.4).div(max(abs(D.y), 1e-3))).div(-45).exp())); // (from above the way through it is short)
  // ground fog lies in the nearest park: the way through it, thinning with height (three samples), whatever stands behind
  const bank: any = Fn(() => {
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
  (scene as any).fogNode = fog(vec3(color as any).mul(hazeTint(normalize(D), dist)), left.oneMinus());
}
const ONE = new THREE.Color(1, 1, 1);
/** per frame, after Atmosphere.update(); `view`: the camera's matrixWorldInverse */
export function updateHaze(view: THREE.Matrix4, f: THREE.Fog, perMetre: number, mistiness: number, groundY: number, sunDir: THREE.Vector3, sunEl: number, rain: number, gray: number, eyeY: number, sky: { rimAway: THREE.Color; rimToward: THREE.Color; amount: { value: number } } | null): void {
  { const c = color.value as THREE.Color, l = flashLight.value as THREE.Color; c.copy(f.color).multiplyScalar(1 - 0.5 * (shelfK.value as number)); /* under a thunderhead the air is as dark as its base */ c.r += l.r * 0.06; c.g += l.g * 0.06; c.b += l.b * 0.06; } thick.value = perMetre; mist.value = 0.07 * mistiness; floor.value = groundY; eyeUp.value = Math.max(0, eyeY - groundY); aloft.value = ALOFT + (1 - ALOFT) * Math.min(1, rain); (sun.value as THREE.Vector3).set(sunDir.x, 0, sunDir.z).normalize();
  (sunView.value as THREE.Vector3).copy(sun.value as THREE.Vector3).transformDirection(view);
  shaded.value = Math.min(400, 40 / Math.tan(Math.max(0.05, sunEl * Math.PI / 180))) * (1 - 0.8 * Math.min(1, Math.max(0, eyeY - groundY - 10) / 50)); // the shadow of a 40 m front; above the roofs the air is lit
  // the sun's side of the sky goes with the last of the dusk; without a photograph, a plain warm and cool side
  const k = Math.min(1, Math.max(0, (sunEl + 10) / 6)), a = away.value as THREE.Color, b = toward.value as THREE.Color;
  if (sky && sky.amount.value > 0) { a.copy(sky.rimAway); b.copy(sky.rimToward); } else { a.setRGB(0.76, 0.8, 0.88); b.setRGB(2.1, 1.75, 1.3); }
  a.lerp(ONE, 1 - k); b.lerp(ONE, 1 - k);
  // towards a low sun the haze has the sun's own colour: the photographs are white balanced, a published hazy sky is twice as red there (look critic)
  { const h = color.value as THREE.Color, L = (r: number, g: number, bl: number) => 0.2126 * r + 0.7152 * g + 0.0722 * bl, t = sunTint(sunEl), w = 0.8 * Math.min(1, Math.max(0, (sunEl + 1) / 3)) * (1 - Math.min(1, Math.max(0, (sunEl - 25) / 20))) * (1 - gray) * k;
    const s = L(h.r * b.r, h.g * b.g, h.b * b.b) / L(t[0], t[1], t[2]); if (w > 0) { b.r += (t[0] * s / Math.max(h.r, 1e-5) - b.r) * w; b.g += (t[1] * s / Math.max(h.g, 1e-5) - b.g) * w; b.b += (t[2] * s / Math.max(h.b, 1e-5) - b.b) * w; } }
  // clean air scatters blue: by day distance reads a little blue, not gray. Real haze, rain and dusk are as white as the sky behind them
  const blue = Math.min(1, Math.max(0, (3e-4 - perMetre) / 1.5e-4)) * Math.min(1, Math.max(0, (sunEl - 4) / 12)) * (1 - Math.min(1, rain * 3)) * (1 - gray);
  a.r *= 1 - 0.26 * blue; a.g *= 1 - 0.09 * blue; a.b *= 1 + 0.12 * blue; b.r *= 1 - 0.1 * blue; b.g *= 1 - 0.04 * blue;
  f.near = 0; f.far = 1.3 / perMetre; // for whoever still reads the linear range
}
/** per frame: how much ground fog, for the park nearest the eye */
export function updateGroundFog(k: number, eye: THREE.Vector3, dt: number): void {
  parkK.value = k; if (k <= 0) return; time.value = (time.value + dt) % 3600;
  let best = 1e9; for (const p of FOG_PARKS) { const d = Math.hypot(Math.max(p[0] - eye.x, 0, eye.x - p[2]), Math.max(p[1] - eye.z, 0, eye.z - p[3])); if (d < best) { best = d; (parkBox.value as THREE.Vector4).set(p[0] - 14, p[1] - 14, p[2] + 14, p[3] + 14); } }
}
