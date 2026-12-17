import type * as THREE from 'three/webgpu';

/**
 * Pipeline links that never block the main thread (P0 2026-12-17, the live "frozen on the 8:15 PM card").
 *
 * three links a new render pipeline synchronously on its first draw: WebGL waits on getProgramParameter(LINK_STATUS),
 * WebGPU on device.createRenderPipeline. PERF's trace of the New Game card: 164-221 s of links on SwiftShader Medium/
 * High, single frames of 80-104 s, all inside the arrival warm pass. On hardware that is a multi-second frozen card
 * and starved audio.
 *
 * three already has the non-blocking path, only for compileAsync(): WebGL polls KHR_parallel_shader_compile's
 * COMPLETION_STATUS_KHR on animation frames, WebGPU awaits createRenderPipelineAsync. Until the pipeline is ready the
 * renderer skips that object's draw (Renderer._renderObjectDirect checks Pipelines.isReady). This wraps the backend's
 * createRenderPipeline so a render inside `run()` (or every render with ?asynclink=all) takes that path too: the
 * object appears once linked, a frame or a few later, and nothing waits. Renders outside `run()` (one-shot
 * thumbnails, environment captures) keep three's synchronous links, as they need a complete image at once.
 *
 * WebGL without the extension has no non-blocking link; it falls back to the synchronous one (`stats.parallel`).
 * ?asynclink=0 turns the whole thing off.
 */
export interface AsyncLinks {
  /** run `f` (a render) with non-blocking links */
  run<T>(f: () => T): T;
  /** links in flight (warm passes wait for 0 before they count as drawn). A link not settled in STALE_MS stops counting:
   *  three's poll never settles one whose program went away mid-link (a disposed material), or whose poll threw */
  pending(): number;
  stats: { started: number; done: number; pending: number; stale: number; parallel: boolean | null; mode: 'off' | 'scoped' | 'all' };
}

type Backend = { createRenderPipeline(ro: unknown, promises: Promise<unknown>[] | null): void; parallel?: unknown; isWebGPUBackend?: boolean };

export function installAsyncLinks(renderer: THREE.WebGPURenderer, mode: 'off' | 'scoped' | 'all' = 'scoped'): AsyncLinks {
  const backend = (renderer as unknown as { backend: Backend }).backend;
  const stats: AsyncLinks['stats'] = { started: 0, done: 0, pending: 0, stale: 0, parallel: null, mode };
  const inFlight = new Map<Promise<unknown>, number>();
  const STALE_MS = 15_000;
  let depth = mode === 'all' ? 1 : 0;
  const links: AsyncLinks = {
    run<T>(f: () => T): T { depth++; try { return f(); } finally { depth--; } },
    pending: () => {
      const now = performance.now();
      for (const [p, t0] of inFlight) if (now - t0 > STALE_MS) { inFlight.delete(p); stats.stale++; }
      return stats.pending = inFlight.size;
    },
    stats,
  };
  if (mode === 'off' || !backend || typeof backend.createRenderPipeline !== 'function') { stats.mode = 'off'; return links; }
  // a pipeline destroyed while its link was in flight (its material disposed): three's poll then completes on a record
  // with no program and throws in an animation frame (WebGL). Nothing waits on it any more: skip it
  const b2 = backend as Backend & { _completeCompile?(ro: unknown, pl: unknown): void; get?(o: unknown): { programGPU?: unknown } };
  if (typeof b2._completeCompile === 'function' && typeof b2.get === 'function') {
    const cc = b2._completeCompile;
    b2._completeCompile = function (ro, pl) { if (!b2.get!(pl)?.programGPU) { stats.stale++; return; } return cc.call(this, ro, pl); };
  }
  const orig = backend.createRenderPipeline;
  backend.createRenderPipeline = function (ro, promises) {
    if (promises !== null || depth === 0) return orig.call(this, ro, promises);
    // WebGL: the parallel path exists only with the extension (read once the backend has initialised)
    if (stats.parallel === null) stats.parallel = backend.isWebGPUBackend ? true : !!backend.parallel;
    if (!stats.parallel) return orig.call(this, ro, null);
    const ps: Promise<unknown>[] = [];
    orig.call(this, ro, ps);
    for (const p of ps) {
      stats.started++; inFlight.set(p, performance.now()); stats.pending = inFlight.size;
      p.then(() => undefined, () => undefined).then(() => { stats.done++; inFlight.delete(p); stats.pending = inFlight.size; });
    }
  };
  return links;
}
