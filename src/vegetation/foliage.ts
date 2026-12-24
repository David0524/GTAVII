/**
 * Foliage albedo (vegetation stream, HDR look 2026-12-23). The CC0 leaf and lawn scans carry almost no blue: plane
 * leaves average linear (0.07, 0.16, 0.008), blue/green 0.05, where measured foliage is ~0.37 (ColorChecker "foliage",
 * sRGB 87/108/67). Under the film grade that passed; under a neutral look it is a neon green.
 * natural() keeps the scan's detail and moves its MEAN to a target: chroma pulled toward grey by KEEP, then a constant gain per
 * channel. Constant-folded per material: one dot, one mix and one multiply. ?vegleafold restores the raw scans (A/B).
 */
import * as THREE from 'three/webgpu';
import { vec3, dot, mix, float, uniform } from 'three/tsl';

type V3 = readonly [number, number, number];
type Vec3Node = ReturnType<typeof vec3>;
export const LEAF_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).has('vegleafold');
const KEEP = 0.6;
const Y = (c: V3) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
/** linear mean of each scan's opaque texels (masters under tools/vegetation/masters) */
export const SCAN_MEAN = {
  plane: [0.073, 0.157, 0.008], elm: [0.101, 0.184, 0.027], locust: [0.124, 0.186, 0.031], pinoak: [0.105, 0.197, 0.025],
  privet: [0.092, 0.17, 0.026], lawn: [0.116, 0.219, 0.022], tuft: [0.042, 0.08, 0.009],
} as const satisfies Record<string, V3>;
/** targets, linear: around the measured foliage patch (0.095, 0.150, 0.056), species kept apart by hue and value */
export const TARGET = {
  plane: [0.09, 0.143, 0.05], elm: [0.083, 0.138, 0.05], locust: [0.11, 0.16, 0.056], pinoak: [0.082, 0.132, 0.048],
  privet: [0.066, 0.112, 0.036],
  // a worn 1974 city lawn (oversight 2026-12-23): olive with straw in it, a third less chroma than fresh turf
  lawn: [0.108, 0.126, 0.058], tuft: [0.104, 0.127, 0.054],
} as const satisfies Record<keyof typeof SCAN_MEAN, V3>;

/** shared: the gain is a uniform, so materials that differ only in the scan compile to one program */
export function natural(rgb: THREE.Node, key: keyof typeof SCAN_MEAN, shared = false): Vec3Node {
  if (LEAF_OLD) return rgb as Vec3Node;
  const m = SCAN_MEAN[key], t = TARGET[key], l = Y(m);
  const g = m.map((c, i) => t[i] / (l + (c - l) * KEEP));
  const c = rgb as Vec3Node;
  return mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, float(KEEP)).mul(shared ? uniform(new THREE.Vector3(g[0], g[1], g[2])) : vec3(g[0], g[1], g[2])) as never as Vec3Node;
}
/** the gain natural() applies for a species: for materials that look it up per tree */
export const naturalGain = (key: keyof typeof SCAN_MEAN): V3 => { if (LEAF_OLD) return [1, 1, 1]; const m = SCAN_MEAN[key], l = Y(m), t = TARGET[key]; return m.map((c, i) => t[i] / (l + (c - l) * KEEP)) as never as V3; };
export const naturalBy = (rgb: THREE.Node, gain: THREE.Node): Vec3Node => (LEAF_OLD ? rgb as Vec3Node : mix(vec3(dot(rgb as Vec3Node, vec3(0.2126, 0.7152, 0.0722))), rgb as Vec3Node, float(KEEP)).mul(gain as Vec3Node) as never as Vec3Node);
/** luminance of a scan texel over its mean (~1): a second octave of detail that does not square the colour */
export const relLum = (rgb: THREE.Node, key: keyof typeof SCAN_MEAN) => dot(rgb as Vec3Node, vec3(0.2126, 0.7152, 0.0722)).div(Y(SCAN_MEAN[key]));
