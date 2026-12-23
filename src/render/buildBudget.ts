/**
 * A budget for shader builds inside a frame (PERF 23 Dec: the player's Bancroft built 23 materials on the frame it was
 * first drawn, 9 s on SwiftShader; the first near pedestrians 3 s). asyncLinks spreads the program links, but the step
 * before it, TSL graph to shader source to compileShader, still ran for every new material at once.
 *
 * Inside frame() an object whose shader isn't built yet is left out once the frame's budget is spent, and gets its turn
 * on a later frame, as asyncLinks already does while a program links. At least one build runs each frame. Full-screen
 * passes and the background always build: without them there is no picture. Renders outside frame() (thumbnails,
 * captures) build everything at once, since they need a complete image. The cached far cascades pick up a caster left out
 * at their next refresh. three calls onBeforeRender
 * and onAfterRender whether or not the draw happened, and interiors, characters and the crowd take onAfterRender as "the
 * GPU has it" and drop their vertex arrays. So a geometry with such a hook is uploaded whole before the hook can run
 * (WebGPU 23 Dec: a cell put off, then drawn with an empty index buffer, which made the whole scene pass invalid), and
 * objects `drawNow` names are never put off (the crowd's mesh drops its instance atlas once onBeforeRender has run). `watchedSkipped` tells the warm pass that a slice isn't done.
 */
import type * as THREE from 'three/webgpu';
import { Object3D as THREE_Object3D } from 'three/webgpu';

type Hooked = THREE.Object3D & { isQuadMesh?: boolean; geometry?: THREE.BufferGeometry };
type RO = { material?: THREE.Material };
type R = {
  _renderObjectDirect: (...a: unknown[]) => void; _handleObjectFunction: unknown; _currentRenderContext: unknown;
  _objects: { get(...a: unknown[]): RO };
  _attributes?: { has(a: object): boolean; update(a: object, type: number): void; delete(a: object): unknown };
  _nodes: { get(ro: RO): { nodeBuilderState?: unknown }; nodeBuilderCache: Map<unknown, unknown>; getForRenderCacheKey(ro: RO): unknown };
};
export interface BuildBudget { frame<T>(ms: number, f: () => T): T; /** builds put off in the last frame */ skipped: number; /** the objects the warm pass is drawing now, and how many of their builds were put off (the scene's own backlog must not hold a slice) */ watch: Set<unknown> | null; watchedSkipped: number; stats: { builds: number; deferred: number } }

export function installBuildBudget(renderer: THREE.WebGPURenderer, on = true, now: () => number = () => performance.now(), drawNow: (o: THREE.Object3D) => boolean = () => false): BuildBudget {
  const r = renderer as unknown as R, api: BuildBudget = { frame: (_ms, f) => f(), skipped: 0, watch: null, watchedSkipped: 0, stats: { builds: 0, deferred: 0 } };
  if (!on || typeof r._renderObjectDirect !== 'function' || !r._nodes?.nodeBuilderCache || !r._objects) return api;
  let left = Infinity, built = 0, active = false;
  const direct = r._renderObjectDirect;
  const noAfter = THREE_Object3D.prototype.onAfterRender, whole = new WeakSet<object>();
  /** every attribute on the GPU, not only those this pass reads (AttributeType VERTEX 1, INDEX 2) */
  const uploadWhole = (g: THREE.BufferGeometry) => {
    const A = r._attributes; if (!A || whole.has(g)) return; whole.add(g);
    // interleaved views share one buffer, and three files it under that
    const list = new Set(Object.values(g.attributes).map((x) => ((x as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (x as THREE.InterleavedBufferAttribute).data : x) as unknown as THREE.BufferAttribute)), sent: object[] = [];
    const put = (a: THREE.BufferAttribute, type: number) => { if (!A.has(a) && a.array.length) { A.update(a, type); sent.push(a); } };
    for (const a of list) put(a, 1); if (g.index) put(g.index, 2);
    if (sent.length) g.addEventListener('dispose', () => { for (const a of sent) if (A.has(a)) A.delete(a); }); // never built: three has no listener of its own yet
  };
  r._renderObjectDirect = function (...a) {
    const o = a[0] as Hooked;
    if (o.geometry && o.onAfterRender !== noAfter) uploadWhole(o.geometry);
    if (!active || o.isQuadMesh || o.name.startsWith('Background') || drawNow(o)) return direct.apply(r, a);
    // the arguments three itself passes on (object, material, scene, camera, lights, context, clipping, pass id)
    const ro = r._objects.get(a[0], a[1], a[2], a[3], a[4], r._currentRenderContext, a[6], a[7]);
    if (r._nodes.get(ro).nodeBuilderState !== undefined || r._nodes.nodeBuilderCache.has(r._nodes.getForRenderCacheKey(ro))) return direct.apply(r, a);
    if (built > 0 && left <= 0) { api.skipped++; if (api.watch?.has(o)) api.watchedSkipped++; api.stats.deferred++; return; }
    const t = now();
    try { return direct.apply(r, a); } finally { left -= now() - t; built++; api.stats.builds++; }
  };
  if (r._handleObjectFunction === direct) r._handleObjectFunction = r._renderObjectDirect;
  api.frame = (ms, f) => {
    if (active) return f();
    active = true; left = ms; built = 0; api.skipped = 0; api.watchedSkipped = 0;
    try { return f(); } finally { active = false; }
  };
  return api;
}
