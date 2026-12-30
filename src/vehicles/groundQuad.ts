import type * as THREE from 'three/webgpu';
import { cameraPosition, cameraProjectionMatrix, float, positionView, positionWorld, vec4 } from 'three/tsl';

/** How high above itself a ground quad (shadow, light pool, skid mark) counts as lying, m. */
const LIFT = 0.04;
/**
 * Keeps a quad on the road from fighting with the road, without putting it in front of what stands there. A polygon
 * offset grows with the slope: seen flat and far, the shadows came out in front of the cars that cast them (black
 * marks on distant traffic). Here each vertex slides along its own line of sight to where that line is LIFT higher, so
 * the quad stays put on screen and can only cover the lowest LIFT of a tire, from any angle and distance.
 */
export function onGround<T extends THREE.NodeMaterial>(m: T): T {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const above: any = (cameraPosition.y as any).sub((positionWorld as any).y).max(0.3);
  (m as any).vertexNode = (cameraProjectionMatrix as any).mul(vec4((positionView as any).mul(float(1).sub(float(LIFT).div(above))), 1));
  return m;
}
