import * as THREE from 'three/webgpu';
import { mx_noise_float, mx_fractal_noise_float, texture3D } from 'three/tsl';

/**
 * three's gradient noise (mx_noise_float) out of a small tiling volume. The car paint evaluates noise some fifty
 * times and shader compilers inline every call: 126k characters of shader became two million, and one paint program
 * took ten seconds to link. A read costs neither the compiler nor the GPU much. Same lattice, gradients, fade and
 * scale as mx_noise_float, but it repeats every PERIOD cells and wear patterns land in other places.
 * `?vehnoise=mx` computes the noise per pixel again.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
export const PERIOD = 16;
const PER = 4, S = PERIOD * PER;
const BAKED = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehnoise') !== 'mx'; } catch { return true; } })();

const rot = (x: number, k: number) => (x << k) | (x >>> (32 - k));
/** mx_hash_int for three ints. */
function hash(x: number, y: number, z: number): number {
  let a = (0xdeadbeef + (3 << 2) + 13) | 0, b = a, c = a;
  a = (a + x) | 0; b = (b + y) | 0; c = (c + z) | 0;
  c ^= b; c = (c - rot(b, 14)) | 0; a ^= c; a = (a - rot(c, 11)) | 0; b ^= a; b = (b - rot(a, 25)) | 0;
  c ^= b; c = (c - rot(b, 16)) | 0; a ^= c; a = (a - rot(c, 4)) | 0; b ^= a; b = (b - rot(a, 14)) | 0;
  c ^= b; c = (c - rot(b, 24)) | 0;
  return c >>> 0;
}
/** The volume's values, -1 to 1, x fastest; texel i is the noise at (i + 0.5) / PER. */
export function bakeNoise(): Float32Array {
  const out = new Float32Array(S * S * S), P = PERIOD, G = new Float32Array(P * P * P * 3);
  // each lattice point's gradient (mx_gradient_float: h & 15 picks u +- v) as a vector
  for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
    const h = hash(x, y, z) & 15, o = ((z * P + y) * P + x) * 3;
    G[o + (h < 8 ? 0 : 1)] += h & 1 ? -1 : 1;
    G[o + (h < 4 ? 1 : h === 12 || h === 14 ? 0 : 2)] += h & 2 ? -1 : 1;
  }
  const f = Array.from({ length: PER }, (_, i) => (i + 0.5) / PER), w = f.map((t) => t * t * t * (t * (t * 6 - 15) + 10));
  for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = x >> 2, Y = y >> 2, Z = z >> 2, i = x & 3, j = y & 3, k = z & 3; let v = 0;
    for (let c = 0; c < 8; c++) {
      const a = c & 1, b = (c >> 1) & 1, d = c >> 2, o = ((((Z + d) % P) * P + ((Y + b) % P)) * P + ((X + a) % P)) * 3;
      v += (a ? w[i] : 1 - w[i]) * (b ? w[j] : 1 - w[j]) * (d ? w[k] : 1 - w[k]) * (G[o] * (f[i] - a) + G[o + 1] * (f[j] - b) + G[o + 2] * (f[k] - d));
    }
    out[(z * S + y) * S + x] = v * 0.982;
  }
  return out;
}

let tex: THREE.Data3DTexture | null = null;
function noiseTexture(): THREE.Data3DTexture {
  if (tex) return tex;
  const v = bakeNoise(), d = new Uint8Array(v.length);
  for (let i = 0; i < d.length; i++) d[i] = Math.round((Math.max(-1, Math.min(1, v[i])) * 0.5 + 0.5) * 255);
  tex = new THREE.Data3DTexture(d, S, S, S);
  tex.format = THREE.RedFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping; tex.unpackAlignment = 1; tex.needsUpdate = true;
  tex.name = 'veh-noise';
  return tex;
}
/** Gradient noise at p, about -1 to 1. */
export const noise = (p: N): N => (BAKED ? (texture3D(noiseTexture(), p.div(PERIOD), 0) as N).r.mul(2).sub(1) : mx_noise_float(p));
/** Octaves of it, each at twice the frequency and half the strength (mx_fractal_noise_float). */
export const fractal = (p: N, octaves: number): N => {
  if (!BAKED) return mx_fractal_noise_float(p, octaves);
  let v: N = noise(p);
  for (let i = 1; i < octaves; i++) v = v.add(noise(p.mul(2 ** i)).mul(0.5 ** i));
  return v;
};
