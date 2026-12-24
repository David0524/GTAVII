import * as THREE from 'three/webgpu';
import { vec4 } from 'three/tsl';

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
 *
 * The depth-only colour is ONE shared vec4(0,0,0,1) node. three gives each shadow light (so each CSM cascade) its own
 * shadow material with its own vec4(0,0,0,1) node, and node cache keys hash node ids, so every caster was built once
 * per cascade into identical shader source (node-build meter, 2026-12-17: ~430 of 645 shadow builds on New Game).
 * With the shared node the key no longer differs by light and the cascades share one builder state.
 *
 * receiveShadow is also part of three's render-object key, in the shadow pass too, where nothing is lit and the shader
 * cannot depend on it (~110 more identical builds). Inside a shadow pass an object is drawn with receiveShadow false,
 * restored straight after the draw call, so casters that do and don't receive share the shadow build.
 *
 * Last, three's builder key includes every geometry attribute name (uv, uv1, custom per-module attributes). A depth-only
 * shadow draw with no position or depth graph of its own cannot read those, so for exactly that case the key keeps
 * only position, normal, tangent, skinning and vertex-colour attributes plus all morph targets (whose texture is bound
 * into the build). The key is fixed per render object at its first use, so three's usedTimes release stays consistent.
 * ?shadowkey=full keeps three's key.
 */
type Mat = THREE.Material & {
  transparent: boolean; alphaTest: number; version: number; transmission?: number;
  alphaMap?: unknown; alphaTestNode?: unknown; castShadowNode?: unknown; maskNode?: unknown; maskShadowNode?: unknown;
  depthNode?: { isNode?: boolean }; positionNode?: { isNode?: boolean }; castShadowPositionNode?: { isNode?: boolean };
  transmissionNode?: unknown; backdropNode?: unknown;
};
type ShadowNodes = { colorNode: unknown; depthNode: unknown; positionNode: unknown };

let SHADOW_COLOR: unknown = null;
const DEPTH_ATTRS = ['position', 'normal', 'tangent', 'color', 'skinIndex', 'skinWeight', 'batchId'];
type GeoAttr = { itemSize?: number; normalized?: boolean; id?: number };
type ShadowRO = {
  material?: { isShadowPassMaterial?: boolean; colorNode?: unknown; positionNode?: unknown; depthNode?: unknown; alphaMap?: unknown; transparent?: boolean; _alphaTest: number; displacementMap?: unknown; side?: number; customProgramCacheKey?(): string };
  geometry?: { attributes?: Record<string, GeoAttr>; morphAttributes?: Record<string, GeoAttr[]> };
  getDynamicCacheKey?(): unknown; clippingContextCacheKey?: string; context?: { stateKey?: string };
  object?: {
    skeleton?: { bones: unknown[] }; isBatchedMesh?: boolean; _matricesTexture?: { uuid: string }; _colorsTexture?: { uuid: string } | null;
    isInstancedMesh?: boolean; instanceMatrix?: { isStorageInstancedBufferAttribute?: boolean } | null; instanceColor?: { isStorageInstancedBufferAttribute?: boolean } | null;
    morphTexture?: unknown; count?: number; uuid?: string;
  };
};

/** three's RenderObject.getMaterialCacheKey for a depth-only shadow draw, written out: the override material's node key
 *  and side (its other properties are fixed in this case), clipping, the reduced geometry key, skinning, batching,
 *  instancing, three's count>1 uuid, the render context state, and three's own dynamic key. */
function reducedKey(o: ShadowRO, m: NonNullable<ShadowRO['material']>): string {
  const g = o.geometry, a = g?.attributes ?? {}, ob = o.object ?? {};
  let k = `d|${m.customProgramCacheKey!()}|${m.side}|${o.clippingContextCacheKey ?? ''}|`;
  for (const n of DEPTH_ATTRS) { const at = a[n]; if (at) k += `${n}${at.itemSize ?? ''}${at.normalized ? 'n' : ''},`; }
  for (const n of Object.keys(g?.morphAttributes ?? {}).sort()) k += `morph-${n}:${g!.morphAttributes![n].map((t) => t.id).join('.')},`;
  if (ob.skeleton) k += `sk${ob.skeleton.bones.length},`;
  if (ob.isBatchedMesh) k += `b${ob._matricesTexture?.uuid}${ob._colorsTexture ? ob._colorsTexture.uuid : ''},`;
  const ik = (x: { isStorageInstancedBufferAttribute?: boolean } | null | undefined) => (x == null ? '-' : x.isStorageInstancedBufferAttribute ? 's' : 'a');
  if (ob.isInstancedMesh) k += `i${ik(ob.instanceMatrix)}${ik(ob.instanceColor)}${ob.morphTexture ? 'm' : ''},`;
  else if ((ob.count ?? 1) > 1) k += `c${ob.uuid},`;
  return `${k}|${o.context?.stateKey ?? ''}|${String(o.getDynamicCacheKey!())}`;
}

const seenKeys = new Set<string>();
export const shadowDepthOnlyStats = { depthOnly: 0, kept: 0, reducedKeys: 0, reducedDistinct: 0, samples: [] as string[] };

/** three gives every shadow map an RGBA8 colour buffer as big as its depth. Only coloured shadows
 *  (renderer.shadowMap.transmitted, which we never turn on) and VSM's own targets are ever sampled, so it is made one
 *  channel: 12 MB less per 2048 map (High 36 MB, Medium 6 MB). Point lights' cube maps are left alone. */
function installSlimShadowColour(renderer: THREE.WebGPURenderer): void {
  type Setup = (this: unknown, shadow: unknown, builder: unknown) => { shadowMap: THREE.RenderTarget; depthTexture: THREE.DepthTexture };
  const P = (THREE as unknown as { ShadowNode: { prototype: { setupRenderTarget: Setup & { slim?: boolean } } } }).ShadowNode.prototype;
  const orig = P.setupRenderTarget; if (orig.slim) return;
  const next: Setup & { slim?: boolean } = function (shadow, builder) {
    const r = orig.call(this, shadow, builder);
    if (!(renderer.shadowMap as { transmitted?: boolean }).transmitted && r.shadowMap.texture.type === THREE.UnsignedByteType) r.shadowMap.texture.format = THREE.RedFormat;
    return r;
  };
  next.slim = true; P.setupRenderTarget = next;
}

export function installShadowDepthOnly(renderer: THREE.WebGPURenderer): void {
  installSlimShadowColour(renderer);
  if (typeof location !== 'undefined' && location.search.includes('shadowcolor')) return;
  const r = renderer as unknown as { _getShadowNodes?(m: Mat): ShadowNodes; __depthOnlyShadows?: boolean };
  if (typeof r._getShadowNodes !== 'function' || r.__depthOnlyShadows) return;
  r.__depthOnlyShadows = true;
  SHADOW_COLOR ??= vec4(0, 0, 0, 1);
  const orig = r._getShadowNodes;
  const ro = renderer as unknown as { renderObject?(o: { receiveShadow: boolean }, scene: { overrideMaterial?: { isShadowPassMaterial?: boolean } | null }, ...rest: unknown[]): unknown };
  const origRO = ro.renderObject;
  if (typeof origRO === 'function') {
    ro.renderObject = function (o, scene, ...rest) {
      if (!o.receiveShadow || !scene?.overrideMaterial?.isShadowPassMaterial) return origRO.call(this, o, scene, ...rest);
      o.receiveShadow = false;
      try { return origRO.call(this, o, scene, ...rest); } finally { o.receiveShadow = true; }
    };
  }
  const nodes = (renderer as unknown as { _nodes?: { getForRenderCacheKey(ro: ShadowRO): unknown } })._nodes;
  const origKey = nodes?.getForRenderCacheKey;
  if (nodes && typeof origKey === 'function' && !location.search.includes('shadowkey=full')) {
    const keys = new WeakMap<object, unknown>();
    nodes.getForRenderCacheKey = function (o: ShadowRO) {
      let k = keys.get(o);
      if (k !== undefined) return k;
      const m = o.material;
      if (m?.isShadowPassMaterial && m.colorNode === SHADOW_COLOR && !m.positionNode && !m.depthNode && !m.alphaMap && !m.transparent
        && !(m._alphaTest > 0) && !m.displacementMap && typeof m.customProgramCacheKey === 'function' && typeof o.getDynamicCacheKey === 'function') {
        k = reducedKey(o, m);
        shadowDepthOnlyStats.reducedKeys++;
        if (!seenKeys.has(k as string)) { seenKeys.add(k as string); shadowDepthOnlyStats.reducedDistinct++; if (shadowDepthOnlyStats.samples.length < 16) shadowDepthOnlyStats.samples.push(k as string); }
      } else k = origKey.call(this, o);
      keys.set(o, k);
      return k;
    };
  }
  const cache = new WeakMap<Mat, ShadowNodes & { version: number }>();
  r._getShadowNodes = function (m: Mat) {
    const opaque = !m.transparent && !(m.alphaTest > 0) && !m.alphaMap && !m.alphaTestNode && !m.castShadowNode && !m.maskNode && !m.maskShadowNode
      && !(m.transmission && m.transmission > 0) && !m.transmissionNode && !m.backdropNode;
    if (!opaque) { shadowDepthOnlyStats.kept++; return orig.call(this, m); }
    let c = cache.get(m);
    if (!c || c.version !== m.version) {
      const pos = m.castShadowPositionNode?.isNode ? m.castShadowPositionNode : m.positionNode?.isNode ? m.positionNode : null;
      c = { version: m.version, colorNode: SHADOW_COLOR, depthNode: m.depthNode?.isNode ? m.depthNode : null, positionNode: pos };
      cache.set(m, c); shadowDepthOnlyStats.depthOnly++;
    }
    return c;
  };
}
