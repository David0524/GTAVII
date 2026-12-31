/**
 * Hand-over to the baked light (src/render/gi/BakedLight.ts on claude/baked-light-74; docs/BAKED_GI.md). Its light node reaches
 * every lit material by position and normal, so lawns and trees need no UV2. What vegetation must drop inside the baked block are
 * its own stand-ins for sky light, or they count twice. Call setBakedWeight(bakedWeight) before the park loads: 1 inside the
 * baked block, 0 outside. Until then nothing changes.
 */
import type * as THREE from 'three/webgpu';
import { float, mix } from 'three/tsl';

let weight: (() => THREE.Node) | null = null;
export const setBakedWeight = (fn: (() => THREE.Node) | null) => { weight = fn; };
/** v where the light is analytic, `baked` inside the baked block */
export const whereBaked = (v: number, baked: number) => (weight ? mix(float(v), float(baked), weight() as never) : float(v)) as unknown as ReturnType<typeof float>;
