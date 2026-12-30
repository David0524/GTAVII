/** Lightning's uniforms, on their own so that the sky, the sun light and the haze can use them (render/Lightning.ts drives them) */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, dot, float, max, mix, mx_noise_float, smoothstep, vec3 } from 'three/tsl';
import { frameUniform } from './frameUniform';

/** onto the street's direct light, linear */
export const flashLight = frameUniform(new THREE.Color(0, 0, 0));
export const skyK = frameUniform(0), flashAtSky = frameUniform(new THREE.Vector3(0, 0.2, 1));
/** 0..1 how much of a thunderhead stands over the town, and where it comes from (level, unit) */
export const shelfK = frameUniform(0), shelfFrom = frameUniform(new THREE.Vector2(-0.8, -0.6));
/** what the thunderhead leaves of the deck's light along `d`: a ragged dark base that has come in from one side, with a paler gap under its far edge */
export const shelf = (d: any): any => Fn(() => {
  const k: any = float(1).toVar();
  If((shelfK as any).greaterThan(0.001), () => {
    const up: any = max(d.y, 0.02), p: any = d.xz.div(up.add(0.22)).toVar(); // the base seen from below: a flat layer
    const rag: any = (mx_noise_float as any)(vec3(p.mul(1.1), 3.7)).mul(0.6).add((mx_noise_float as any)(vec3(p.mul(3.1), 9.2)).mul(0.28)).add((mx_noise_float as any)(vec3(p.mul(8), 1.3)).mul(0.12)).toVar();
    const over: any = smoothstep(-0.75, 0.55, dot(p, shelfFrom as any).mul(0.55).add(rag.mul(0.9)).add(up.mul(0.8))), rim: any = smoothstep(0.02, 0.16, d.y); // it lets the light in along the horizon
    k.assign(mix(float(1), mix(float(1.15), rag.mul(0.22).add(0.3), over.mul(rim.mul(0.8).add(0.2))), shelfK as any));
  });
  return k;
})();
/** the sky's part along `d`; `L` is the luminance of the cloud there, so its relief stays */
export const flashSky = (d: any, L: any): any => vec3(0.78, 0.86, 1).mul(skyK as any).mul(max(dot(d, flashAtSky as any), 0).pow(14).mul(2).add(0.12)).mul(L);
