import type * as THREE from 'three/webgpu';

/**
 * Pipeline links that never block the main thread for long (P0 2026-12-17, the live "frozen on the 8:15 PM card").
 *
 * three links a new render pipeline synchronously on its first draw: WebGL waits on getProgramParameter(LINK_STATUS),
 * WebGPU on device.createRenderPipeline. PERF's trace of the New Game card: 86-121 s of links on SwiftShader Medium/
 * High, single frames of 40-100 s, all inside the arrival warm pass and the cutscene. On hardware: a multi-second frozen
 * card and starved audio.
 *
 * Inside `run()` (the main loop's render) the backend's createRenderPipeline is wrapped:
 *  - the pipeline is not created on the spot but queued; the renderer skips the object's draw until its pipeline is
 *    ready (Renderer._renderObjectDirect checks Pipelines.isReady), so the object appears a frame or a few later;
 *  - each run() first issues queued pipelines within a per-frame budget:
 *      non-blocking backends (WebGL with KHR_parallel_shader_compile, WebGPU): up to PARALLEL_PER_FRAME issued a frame
 *      through three's compileAsync path (WebGL polls COMPLETION_STATUS_KHR on animation frames and reads LINK_STATUS
 *      only once complete; WebGPU awaits createRenderPipelineAsync);
 *      WebGL without the extension (SwiftShader, some old drivers): synchronous links until SYNC_BUDGET_MS has been
 *      spent, at least one a frame, so a frame carries one link's cost, not a pass's.
 * Renders outside run() (one-shot thumbnails, environment captures) keep three's synchronous links: they need a complete
 * image at once. ?asynclink=0 turns the whole thing off.
 */
export interface AsyncLinks {
  /** run `f` (a render) with queued, budgeted links */
  run<T>(f: () => T): T;
  /** links queued or in flight (warm passes wait for 0 before they count as drawn) */
  pending(): number;
  stats: { started: number; done: number; queued: number; pending: number; stale: number; syncLinks: number; syncMsMax: number; parallel: boolean | null; mode: 'off' | 'scoped' | 'all' };
}

type Backend = {
  createRenderPipeline(ro: unknown, promises: Promise<unknown>[] | null): void;
  parallel?: unknown; isWebGPUBackend?: boolean;
  _completeCompile?(ro: unknown, pl: unknown): void; get?(o: unknown): { programGPU?: unknown };
};

const PARALLEL_PER_FRAME = 12;
const SYNC_BUDGET_MS = 6;
const STALE_MS = 15_000;

export function installAsyncLinks(renderer: THREE.WebGPURenderer, mode: 'off' | 'scoped' | 'all' = 'scoped'): AsyncLinks {
  const backend = (renderer as unknown as { backend: Backend }).backend;
  const stats: AsyncLinks['stats'] = { started: 0, done: 0, queued: 0, pending: 0, stale: 0, syncLinks: 0, syncMsMax: 0, parallel: null, mode };
  const inFlight = new Map<Promise<unknown>, number>();
  const queue: unknown[] = [];
  let depth = mode === 'all' ? 1 : 0, draining = false;
  const count = () => (stats.pending = inFlight.size + queue.length);
  const links: AsyncLinks = {
    run<T>(f: () => T): T { depth++; try { if (depth === 1 || mode === 'all') drain(); return f(); } finally { depth--; } },
    pending: () => {
      const now = performance.now();
      for (const [p, t0] of inFlight) if (now - t0 > STALE_MS) { inFlight.delete(p); stats.stale++; }
      return count();
    },
    stats,
  };
  if (mode === 'off' || !backend || typeof backend.createRenderPipeline !== 'function') { stats.mode = 'off'; return links; }
  const orig = backend.createRenderPipeline;
  const parallel = () => (stats.parallel ??= backend.isWebGPUBackend ? true : !!backend.parallel);

  // a pipeline destroyed while its link was queued or in flight (its material disposed): three's poll would complete
  // on a record with no program and throw in an animation frame. Nothing waits on it any more: skip it
  if (typeof backend._completeCompile === 'function' && typeof backend.get === 'function') {
    const cc = backend._completeCompile;
    backend._completeCompile = function (ro, pl) { if (!backend.get!(pl)?.programGPU) { stats.stale++; return; } return cc.call(this, ro, pl); };
  }

  const issue = (ro: unknown) => {
    if (parallel()) {
      const ps: Promise<unknown>[] = [];
      try { orig.call(backend, ro, ps); } catch { stats.stale++; return; }
      for (const p of ps) {
        stats.started++; inFlight.set(p, performance.now());
        p.then(() => undefined, () => undefined).then(() => { stats.done++; inFlight.delete(p); count(); });
      }
    } else {
      const t0 = performance.now();
      try { orig.call(backend, ro, null); } catch { stats.stale++; return; }
      const ms = performance.now() - t0;
      stats.started++; stats.done++; stats.syncLinks++; stats.syncMsMax = Math.max(stats.syncMsMax, ms);
    }
  };
  function drain() {
    if (draining || !queue.length) return;
    draining = true;
    try {
      const t0 = performance.now();
      for (let n = 0; queue.length; n++) {
        if (parallel() ? n >= PARALLEL_PER_FRAME : n > 0 && performance.now() - t0 >= SYNC_BUDGET_MS) break;
        issue(queue.shift());
      }
    } finally { draining = false; count(); }
  }

  backend.createRenderPipeline = function (ro, promises) {
    if (promises !== null || depth === 0 || draining) return orig.call(this, ro, promises);
    queue.push(ro); stats.queued++; count();
  };
  return links;
}
