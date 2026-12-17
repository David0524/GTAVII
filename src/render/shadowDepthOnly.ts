import type * as THREE from 'three/webgpu';

/**
 * Depth-only shadow programs for opaque materials (vehicles 9bc7a67e6, made renderer-wide).
 *
 * three r187's Renderer._getShadowNodes multiplies `colorNode.a` (and `map.a`) into the shadow pass's colour for every
 * material with a colour graph or map. So each opaque material with its own colour graph gets its own shadow program,
 * built by the node builder on the main thread, and runs that whole graph per shadow texel for an alpha nothing reads:
 * an opaque material with no alpha test never discards in the shadow pass. Cars alone went 21 -> 6 shadow programs.
 *
 * Rule: a material that is not transparent, has alphaTest 0, no alphaTestNode/alphaMap, no castShadowNode and no mask
 * gets three's plain shadow colour; its depth and position graphs (displacement, wind, skinning offsets) are kept, so
 * the shadow shape is unchanged. Everything else goes to three as before. ?shadowcolor keeps three's behaviour.
 */
type Mat = THREE.Material & {
  transparent: boolean; alphaTest: number; version: number; transmission?: number;
  alphaMap?: unknown; alphaTestNode?: unknown; castShadowNode?: unknown; maskNode?: unknown; maskShadowNode?: unknown;
  depthNode?: { isNode?: boolean }; positionNode?: { isNode?: boolean }; castShadowPositionNode?: { isNode?: boolean };
  transmissionNode?: unknown; backdropNode?: unknown;
};
type ShadowNodes = { colorNode: unknown; depthNode: unknown; positionNode: unknown };

export const shadowDepthOnlyStats = { depthOnly: 0, kept: 0 };

export function installShadowDepthOnly(renderer: THREE.WebGPURenderer): void {
  if (typeof location !== 'undefined' && location.search.includes('shadowcolor')) return;
  const r = renderer as unknown as { _getShadowNodes?(m: Mat): ShadowNodes; __depthOnlyShadows?: boolean };
  if (typeof r._getShadowNodes !== 'function' || r.__depthOnlyShadows) return;
  r.__depthOnlyShadows = true;
  const orig = r._getShadowNodes;
  const cache = new WeakMap<Mat, ShadowNodes & { version: number }>();
  r._getShadowNodes = function (m: Mat) {
    const opaque = !m.transparent && !(m.alphaTest > 0) && !m.alphaMap && !m.alphaTestNode && !m.castShadowNode && !m.maskNode && !m.maskShadowNode
      && !(m.transmission && m.transmission > 0) && !m.transmissionNode && !m.backdropNode;
    if (!opaque) { shadowDepthOnlyStats.kept++; return orig.call(this, m); }
    let c = cache.get(m);
    if (!c || c.version !== m.version) {
      const pos = m.castShadowPositionNode?.isNode ? m.castShadowPositionNode : m.positionNode?.isNode ? m.positionNode : null;
      c = { version: m.version, colorNode: null, depthNode: m.depthNode?.isNode ? m.depthNode : null, positionNode: pos };
      cache.set(m, c); shadowDepthOnlyStats.depthOnly++;
    }
    return c;
  };
}
