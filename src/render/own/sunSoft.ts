/**
 * The sun's shadow edge as wide as it really is (docs/engine/STEP2.md): the sun is 0.53 degrees across, so an edge softens by 0.93 cm for every meter to what casts it.
 * The cascades are drawn at right angles to the rays, so the slant of the ground stretches the edge by itself.
 *   0. one read of the tile round the point: nothing far off here (three's own five taps and done), or all in shadow (done), else
 *   1. fourteen reads look for the farthest caster within the widest edge allowed
 *   2. where one is found: 24 taps over its edge, counting only what is at least half as far
 *   3. whatever is nearer (a person in the edge of a roof's shadow) keeps its sharp shadow over it
 * Fixed pattern, no noise of its own: at the widest a tap is no more than one or two texels from the next, and the sampler blends in between.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, Loop, clamp, float, instanceIndex, instancedArray, int, interleavedGradientNoise, ivec2, max, min, mix, normalWorld, reference, renderGroup, samplerComparison, screenCoordinate, storage, texture, uniform, vec2, wgslFn } from 'three/tsl';
import { SUN_SOFT, SUN_TILE, SUN_TILE_OWN, sunTileReach } from './sunWgsl';

type N = any;
const soft = wgslFn(SUN_SOFT), tileOf = wgslFn(SUN_TILE_OWN);
/** 1: the sun's true width; 0: three's own narrow edge */
export const sunWidth: N = (uniform as N)(1).setGroup(renderGroup);
/** 0: the tiles say nothing and every pixel searches, to compare in one page */
export const sunTilesOn: N = (uniform as N)(1).setGroup(renderGroup);

/** Nearest and farthest caster per 16 x 16 texels of a cascade and round it, made right after the map is drawn: one read tells most pixels that no soft edge can be here,
 *  or that all is shadow. A buffer, not a texture: car paint has no room for more of those */
export class SunTiles {
  private own: N; private round: N; /** the same numbers for materials; toReadOnly() on the first would forbid the pass to write */ readonly read: N; readonly tiles: N = (uniform as N)(1, 'uint'); private reach: N = (uniform as N)(1, 'int'); private passes: N[] | null = null; private made: unknown = null;
  private n: number;
  constructor(most: number) { const n = this.n = Math.ceil(most / SUN_TILE) ** 2; this.own = (instancedArray as N)(n, 'vec2'); this.round = (instancedArray as N)(n, 'vec2'); this.read = (storage as N)(this.round.value, 'vec2', n).toReadOnly(); }
  make(renderer: N, depth: THREE.DepthTexture, size: number, across: number) {
    const T = Math.floor(size / SUN_TILE); this.tiles.value = T; this.reach.value = sunTileReach(size, across);
    if (!this.passes || this.made !== depth) {
      this.made = depth; const { own, round, tiles, reach } = this, t: N = texture(depth);
      const first: N = Fn(() => { own.element(instanceIndex).assign((tileOf as N)({ t, i: instanceIndex, tiles })); })().compute(this.n);
      const second: N = Fn(() => {
        const x: N = int(instanceIndex.mod(tiles)), y: N = int(instanceIndex.div(tiles)), last: N = int(tiles).sub(1), m: N = vec2(1, 0).toVar();
        const range = { start: reach.negate(), end: reach.add(1), type: 'int', condition: '<' };
        (Loop as N)(range, range, ({ i, j }: N) => { const q: N = own.element(clamp(y.add(j), 0, last).mul(int(tiles)).add(clamp(x.add(i), 0, last))); m.assign(vec2(min(m.x, q.x), max(m.y, q.y))); });
        round.element(instanceIndex).assign(m);
      })().compute(this.n);
      this.passes = [first, second];
    }
    for (const p of this.passes!) renderer.compute(p); // (always for the largest map; a smaller one leaves the end unused)
  }
}

/** a filter for one cascade of `light` (LightShadow.filterNode). `toSun`: unit vector to the light */
export function sunSoftFilter(toSun: THREE.Vector3, tiles: SunTiles): N {
  const L: N = (uniform as N)(toSun).setGroup(renderGroup);
  return Fn(({ depthTexture, shadowCoord, shadow }: N) => {
    const t: N = texture(depthTexture), cam = shadow.camera as THREE.OrthographicCamera, size: N = reference('mapSize', 'vec2', shadow).setGroup(renderGroup);
    const span: N = (uniform as N)(new THREE.Vector2()).setGroup(renderGroup).onRenderUpdate((_: unknown, self: N) => { self.value.set(cam.right - cam.left, cam.far - cam.near); });
    const T: N = int(size.x.div(SUN_TILE)), c: N = (clamp as N)(ivec2(shadowCoord.xy.mul(float(T))), ivec2(0), ivec2(T.sub(1))), tile: N = mix(vec2(0, 1), tiles.read.element(c.y.mul(T).add(c.x)), sunTilesOn);
    return (soft as N)({ t, s: samplerComparison(t), at: shadowCoord, size: size.x, span, facing: (normalWorld as N).dot(L), turn: (interleavedGradientNoise as N)((screenCoordinate as N).xy).mul(6.28318530718), wide: sunWidth, tile });
  });
}
