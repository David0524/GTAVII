/**
 * The sun's shadow edge as wide as it really is (docs/engine/STEP2.md): the sun is 0.53 degrees across, so an edge softens by 0.93 cm for every meter to what casts it.
 * The cascades are drawn at right angles to the rays, so the slant of the ground stretches the edge by itself.
 *   1. fourteen reads look for the farthest caster within the widest edge allowed; most of the picture ends here, with three's own five taps
 *   2. where one is found: 24 taps over its edge, counting only what is at least half as far
 *   3. whatever is nearer (a person in the edge of a roof's shadow) keeps its sharp shadow over it
 * Fixed pattern, no noise of its own: at the widest a tap is no more than one or two texels from the next, and the sampler blends in between.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, interleavedGradientNoise, normalWorld, reference, renderGroup, samplerComparison, screenCoordinate, texture, uniform, wgslFn } from 'three/tsl';
import { SUN_SOFT } from './sunWgsl';

type N = any;
const soft = wgslFn(SUN_SOFT);
/** 1: the sun's true width; 0: three's own narrow edge */
export const sunWidth: N = (uniform as N)(1).setGroup(renderGroup);

/** a filter for one cascade of `light` (LightShadow.filterNode). `toSun`: unit vector to the light */
export function sunSoftFilter(toSun: THREE.Vector3): N {
  const L: N = (uniform as N)(toSun).setGroup(renderGroup);
  return Fn(({ depthTexture, shadowCoord, shadow }: N) => {
    const t: N = texture(depthTexture), cam = shadow.camera as THREE.OrthographicCamera, size: N = reference('mapSize', 'vec2', shadow).setGroup(renderGroup);
    const span: N = (uniform as N)(new THREE.Vector2()).setGroup(renderGroup).onRenderUpdate((_: unknown, self: N) => { self.value.set(cam.right - cam.left, cam.far - cam.near); });
    return (soft as N)({ t, s: samplerComparison(t), at: shadowCoord, size: size.x, span, facing: (normalWorld as N).dot(L), turn: (interleavedGradientNoise as N)((screenCoordinate as N).xy).mul(6.28318530718), wide: sunWidth });
  });
}
