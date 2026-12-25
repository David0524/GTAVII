/** Lightning's uniforms, on their own so that the sky, the sun light and the haze can use them (render/Lightning.ts drives them) */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { dot, max, vec3 } from 'three/tsl';
import { frameUniform } from './frameUniform';

/** onto the street's direct light, linear */
export const flashLight = frameUniform(new THREE.Color(0, 0, 0));
export const skyK = frameUniform(0), flashAtSky = frameUniform(new THREE.Vector3(0, 0.2, 1));
/** the sky's part along `d`; `L` is the luminance of the cloud there, so its relief stays */
export const flashSky = (d: any, L: any): any => vec3(0.78, 0.86, 1).mul(skyK as any).mul(max(dot(d, flashAtSky as any), 0).pow(14).mul(2).add(0.12)).mul(L);
