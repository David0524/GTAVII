import * as THREE from 'three/webgpu';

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
 *      non-blocking backends (WebGL with KHR_parallel_shader_compile, WebGPU): no more on their way than there are cores to work on them, the next as
 *      soon as one is done. The browser serves strictly in turn: with everything handed over at once 50 to 77 stood in its line and each waited 29 s,
 *      the player's own body behind a newsstand's lamps (WebGPU, 30 Dec). What waits here is sorted, and compileAsync's go through the same line
 *      through three's compileAsync path (WebGL polls COMPLETION_STATUS_KHR on animation frames and reads LINK_STATUS
 *      only once complete; WebGPU awaits createRenderPipelineAsync);
 *      WebGL without the extension (SwiftShader, some old drivers): synchronous links until SYNC_BUDGET_MS has been
 *      spent, at least one a frame, so a frame carries one link's cost, not a pass's.
 * A full-screen pass never waits: it is linked on the spot, on either backend. Left out of one frame, the last of them leaves the canvas empty (B31,
 * playtest 25 Dec: the post chain rebuilt in play, its passes one frame in the queue, the HUD over nothing). A hitch is the lesser evil.
 * Renders outside run() (one-shot thumbnails, environment captures) keep three's synchronous links: they need a complete
 * image at once. ?asynclink=0 turns the whole thing off.
 */
export interface AsyncLinks {
  /** run `f` (a render) with queued, budgeted links */
  run<T>(f: () => T): T;
  /** links queued or in flight (warm passes wait for 0 before they count as drawn) */
  pending(): number;
  /** the point queued links are ordered by (nearest first); pass the main camera's position once, it is read live */
  setFocus(p: THREE.Vector3): void;
  /** what a frame may spend on synchronous links (no parallel compile). 6 ms suits a playable frame; behind a card, or where a frame takes a
   *  second anyway, it is far too little: 80 programs of 14 ms each waited for more than a minute (24 Dec). frameBudget() sets it */
  syncMs: number;
  /** pipelines someone waits for (buildBudget.ts `wanted`, for engine/nearStreet.ts): before everything else in the queue */
  first: { has(o: object): boolean } | null;
  stats: { started: number; done: number; queued: number; pending: number; /** full-screen passes linked on the spot */ screen: number; stale: number; syncLinks: number; syncMsMax: number; syncMsTotal: number; slowest: { ms: number; mat: string; obj: string; frag: number }[]; errors: { mat: string; obj: string; msg: string }[]; /** both sides of the first pipelines the device refused */ /** refused pipelines taken down and built anew */ rebuilt: number; refusals: Record<string, unknown>[]; /** the last 32 links as [ms, material @ object], for probes */ recent: [number, string][]; dropped: number; parallel: boolean | null; mode: 'off' | 'scoped' | 'all'; byMaterial: Record<string, number>; prioritised: number };
}

type Pl = { usedTimes?: number };
type Backend = {
  createRenderPipeline(ro: unknown, promises: Promise<unknown>[] | null): void;
  parallel?: unknown; isWebGPUBackend?: boolean;
  _completeCompile?(ro: unknown, pl: unknown): void; get?(o: unknown): { programGPU?: unknown };
};

const AT_ONCE = Math.max(4, Math.min(16, (globalThis.navigator?.hardwareConcurrency || 8) + 2));
const SYNC_BUDGET_MS = 6;
const STALE_MS = 15_000, STALE_RUNS = 40; // both: at 3 s a frame 15 s are 5 frames, 80 links on their way counted as done and the street's gates opened (oversight, 25 Dec)

/** the share of a frame that links may take: a quarter where nobody sees it, a tenth in play, never under 6 ms nor over 250 (50 in play) */
export const frameBudget = (frameMs: number, hidden: boolean) => Math.max(SYNC_BUDGET_MS, Math.min(hidden ? 250 : 50, frameMs * (hidden ? 0.25 : 0.1)));

export function installAsyncLinks(renderer: THREE.WebGPURenderer, mode: 'off' | 'scoped' | 'all' = 'scoped', atOnce = AT_ONCE): AsyncLinks {
  const backend = (renderer as unknown as { backend: Backend }).backend;
  const stats: AsyncLinks['stats'] = { started: 0, done: 0, queued: 0, pending: 0, screen: 0, stale: 0, syncLinks: 0, syncMsMax: 0, syncMsTotal: 0, slowest: [], errors: [], refusals: [], rebuilt: 0, dropped: 0, parallel: null, mode, byMaterial: {}, prioritised: 0, recent: [] };
  const inFlight = new Map<Promise<unknown>, { t: number; run: number }>(); let runs = 0;
  type Entry = { ro: unknown; pl: Pl | undefined; layouts: [object, unknown][]; /** compileAsync waits for it */ done?: () => void };
  const queue: Entry[] = [];
  let depth = mode === 'all' ? 1 : 0, draining = false;
  const count = () => (stats.pending = inFlight.size + queue.length);
  let focus = new THREE.Vector3();
  const links: AsyncLinks = {
    run<T>(f: () => T): T { depth++; runs++; try { if (depth === 1 || mode === 'all') drain(); return f(); } finally { depth--; } },
    pending: () => {
      const now = performance.now();
      for (const [p, f] of inFlight) if (now - f.t > STALE_MS && runs - f.run > STALE_RUNS) { inFlight.delete(p); stats.stale++; }
      return count();
    },
    setFocus: (p) => { focus = p; },
    syncMs: SYNC_BUDGET_MS, first: null,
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

  // a link that throws is not re-queued (WS9 2026-12-17: a cutscene's post output stayed transparent, the cause hidden by
  // the silent catch): the first 10 are kept in stats.errors with the material and object, the first 5 also warned
  const fail = (ro: unknown, e: unknown) => {
    const r = ro as { material?: THREE.Material; object?: THREE.Object3D };
    const rec = { mat: r.material ? r.material.name || r.material.type : '?', obj: r.object?.name ?? '?', msg: String((e as Error)?.message ?? e).slice(0, 300) };
    if (stats.errors.length < 10) stats.errors.push(rec);
    if (stats.errors.length <= 5) console.warn('[asyncLinks] link threw', rec, e);
  };
  // WebGPU refuses an invalid pipeline without throwing. three then never submits it (it checks the error flag, or finds no
  // pipeline), so the object is left out of the frame; name it here, or it is simply missing (oversight 23 Dec)
  const refused = (ro: unknown, pl: Pl | undefined) => {
    if (!pl || !(backend.get?.(pl) as { error?: boolean } | undefined)?.error) return;
    fail(ro, new Error('the graphics device refused the pipeline; the object is not drawn'));
    if (stats.refusals.length < 5) { const d = describe(ro, pl); stats.refusals.push(d); console.warn('[asyncLinks] refused:', JSON.stringify(d)); }
    rebuild(ro, pl);
  };
  /**
   * The cure for a refused pipeline, whichever material it is (30 Dec: the cart's lettering, shaders and binding layout of one object did not fit each other, once in five
   * starts, the cause not found). three keeps the shaders, the bindings and the pipeline of an object for good, and hands them to every other object with the same key, so
   * whoever got them is missing until the end of the game. Here all of them are taken down together, and three builds them anew, from the nodes on, at the next draw. Twice a
   * material at most: one that is wrong in itself stays out, as before. Only what is not drawn anyway is touched.
   */
  const tries = new Map<string, number>();
  const rebuild = (ro: unknown, pl: Pl) => {
    type RO = { pipeline?: Pl; material?: THREE.Material; _nodeBuilderState?: unknown; dispose(): void };
    const all = (renderer as unknown as { _objects?: { _renderObjects?: Set<RO> } })._objects?._renderObjects; if (!all) return;
    const r = ro as RO, m = r.material, name = m ? m.name || `${m.type} ${m.id}` : '?', n = tries.get(name) ?? 0; if (n >= 2) return;
    const state = r._nodeBuilderState, bad = [...all].filter((o) => o.pipeline === pl || (state && o._nodeBuilderState === state && !(o.pipeline && linked(o.pipeline) && !broken(o.pipeline))));
    if (!bad.length) { console.warn(`[asyncLinks] ${name}: nobody draws with it any more`); return; } // (the warm-up's object, already gone: the next one gets its own)
    tries.set(name, n + 1); for (const o of bad) o.dispose();
    // (held by a sound object too, three would hand the same nodes out again)
    const kept = (renderer as unknown as { _nodes?: { nodeBuilderCache?: Map<unknown, unknown> } })._nodes?.nodeBuilderCache; if (kept && state) for (const [k, v] of kept) if (v === state) kept.delete(k);
    stats.rebuilt++; console.warn(`[asyncLinks] ${name}: built anew for ${bad.length} objects`);
  };
  const broken = (pl: Pl) => !!(backend.get?.(pl) as { error?: boolean } | undefined)?.error;
  /** both sides of a refused pipeline: what its shaders declare, and what the object it was linked through holds */
  const describe = (ro: unknown, pl: Pl) => {
    type Bind = { name?: string; visibility?: number; isSampler?: boolean; isSampledTexture?: boolean; isUniformsGroup?: boolean };
    const r = ro as { id?: number; pipeline?: Pl; getBindings?(): { name: string; bindings: Bind[] }[]; getNodeBuilderState?(): { vertexShader?: string; fragmentShader?: string } }, p = pl as { vertexProgram?: { code?: string }; fragmentProgram?: { code?: string } };
    const decl = (code?: string) => [...(code ?? '').matchAll(/@binding\(\s*(\d+)\s*\)\s*@group\(\s*(\d+)\s*\)\s*var(?:<[^>]*>)?\s+(\w+)\s*:\s*([^;]+);/g)].map((m) => `${m[2]}.${m[1]} ${m[3]}: ${m[4].trim()}`);
    const d: Record<string, unknown> = { vertex: decl(p.vertexProgram?.code), fragment: decl(p.fragmentProgram?.code), moved: r.pipeline !== pl };
    try {
      const st = r.getNodeBuilderState?.(); d.sameVertex = st?.vertexShader === p.vertexProgram?.code; d.sameFragment = st?.fragmentShader === p.fragmentProgram?.code;
      d.layout = r.getBindings?.().map((g, i) => g.bindings.map((b, k) => `${i}.${k} ${g.name} ${b.name}: ${b.isSampler ? 'sampler' : b.isSampledTexture ? 'texture' : b.isUniformsGroup ? 'uniforms' : 'buffer'} v${b.visibility}`)).flat();
    } catch (e) { d.layout = String(e); }
    return d;
  };
  // The bind group layouts are kept from when the link was queued. If the object that queued it is disposed meanwhile
  // three drops them with its bindings, but another object can share the pipeline and waits on this link: bloom and
  // halation build the same blur shaders, and after a rebuild of the post graph the link threw "layoutGPU" on the dead
  // one and neither drew. Layouts are cached by three and never destroyed, so putting them back is safe
  const layoutsOf = (ro: unknown): [object, unknown][] => {
    if (!backend.isWebGPUBackend || !backend.get) return [];
    const bgs = (ro as { getBindings?(): object[] }).getBindings?.() ?? [];
    return bgs.map((bg): [object, unknown] => [bg, (backend.get!(bg) as { layout?: unknown }).layout]).filter((l) => l[1]);
  };
  // the pipeline is captured when queued and that one is linked (WS9 2026-12-17 repro: 42 links threw "attachShader:
  // parameter 2 is not of type 'WebGLShader'"). Between queueing and issue the render object can move to another
  // pipeline (material or node change) or be disposed: three then releases the old pipeline and, once unused, deletes
  // its shaders, while createRenderPipeline reads renderObject.pipeline at call time. So:
  //  - a pipeline already linked (another entry, or three linked it directly) is not linked again
  //  - a pipeline three released (usedTimes 0, out of its cache) is dropped: nothing draws with it
  //  - otherwise the captured pipeline is linked through the render object even if the object has moved on, since
  //    other render objects sharing its cache key wait on it (previously they were left unlinked, never drawn)
  const linked = (pl: Pl) => { const d = backend.get?.(pl) as { programGPU?: unknown; pipeline?: unknown } | undefined; return !!(d && (d.programGPU || d.pipeline)); };
  const issue = (e: Entry) => {
    const { ro, pl } = e;
    const r = ro as { pipeline?: Pl };
    if (pl) {
      if (linked(pl)) { e.done?.(); return; }
      if (pl.usedTimes !== undefined && pl.usedTimes <= 0) { stats.dropped++; e.done?.(); return; }
    }
    const cur = r.pipeline;
    if (pl && cur !== pl) r.pipeline = pl;
    for (const [bg, layout] of e.layouts) { const d = backend.get!(bg) as { layout?: unknown }; if (!d.layout) d.layout = layout; }
    try { link(ro, e.done); } finally { if (pl && cur !== pl) r.pipeline = cur; }
  };
  const link = (ro: unknown, done?: () => void) => {
    const nm = ro as { material?: THREE.Material; object?: THREE.Object3D };
    stats.recent.push([Math.round(performance.now()), `${nm.material ? nm.material.name || nm.material.type : '?'} @ ${nm.object?.name || nm.object?.parent?.name || '?'}`]); if (stats.recent.length > 32) stats.recent.shift();
    if (parallel()) {
      const ps: Promise<unknown>[] = [], pl = (ro as { pipeline?: Pl }).pipeline;
      try { orig.call(backend, ro, ps); } catch (e) { stats.stale++; fail(ro, e); done?.(); return; }
      if (done) void Promise.allSettled(ps).then(done);
      for (const p of ps) {
        stats.started++; inFlight.set(p, { t: performance.now(), run: runs });
        p.then(() => undefined, () => undefined).then(() => { refused(ro, pl); stats.done++; inFlight.delete(p); count(); drain(); });
      }
    } else {
      const t0 = performance.now();
      try { orig.call(backend, ro, null); } catch (e) { stats.stale++; fail(ro, e); return; }
      const ms = performance.now() - t0;
      stats.started++; stats.done++; stats.syncLinks++; stats.syncMsMax = Math.max(stats.syncMsMax, ms); stats.syncMsTotal += ms;
      // the slowest links by material (PERF: which classes cost the seconds)
      if (ms > 200 || stats.slowest.length < 8) {
        const r = ro as { material?: THREE.Material; object?: THREE.Object3D; pipeline?: { fragmentProgram?: { code?: string } } };
        stats.slowest.push({ ms: Math.round(ms), mat: r.material ? r.material.name || r.material.type : '?', obj: r.object?.name ?? '?', frag: r.pipeline?.fragmentProgram?.code?.length ?? 0 });
        stats.slowest.sort((a, b) => b.ms - a.ms); stats.slowest.length = Math.min(stats.slowest.length, 12);
      }
    }
  };
  // nearest first (oversight 2026-12-17): with a small per-frame budget, what is missing longest should be what is
  // farthest. Sky/terrain-like objects (never frustum-culled, or bounds larger than 500 m) go first, then by the
  // distance from the focus (the main camera) to the object's bounds; ties keep queue order
  const _v = new THREE.Vector3();
  // linkPriority (characters, 2026-12-17: Mayhew's head and kit waited ~45 s in the queue on SwiftShader Low): an object
  // whose userData.linkPriority, or the nearest ancestor's, is a number > 0 goes ahead of everything, higher first
  const priority = (o: THREE.Object3D | null) => {
    for (let n = 0; o && n < 32; o = o.parent, n++) { const p = o.userData?.linkPriority; if (typeof p === 'number') return p; }
    return 0;
  };
  const rank = (ro: unknown, pl?: object) => {
    const o = (ro as { object?: THREE.Object3D & { geometry?: THREE.BufferGeometry } }).object;
    if (!o) return 1e12;
    if (pl && links.first?.has(pl)) return -1e10;
    const pr = priority(o);
    if (pr > 0) return -1e6 * pr;
    if (o.frustumCulled === false) return -1;
    const bs = o.geometry?.boundingSphere;
    if (bs) {
      _v.copy(bs.center).applyMatrix4(o.matrixWorld);
      const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (r > 500) return -1;
      return Math.max(0, _v.distanceTo(focus) - r);
    }
    return _v.setFromMatrixPosition(o.matrixWorld).distanceTo(focus);
  };
  function sortNearestFirst() {
    const keyed = queue.map((e, i) => ({ e, i, k: rank(e.ro, e.pl) }));
    keyed.sort((a, b) => a.k - b.k || a.i - b.i);
    for (let i = 0; i < keyed.length; i++) queue[i] = keyed[i].e;
  }
  function drain() {
    if (draining || !queue.length) return; links.pending(); // (lets go of those that never came back)
    draining = true;
    try {
      const t0 = performance.now();
      if (queue.length > 1) sortNearestFirst();
      for (let n = 0; queue.length; n++) {
        if (parallel() ? inFlight.size >= atOnce : n > 0 && performance.now() - t0 >= links.syncMs) break;
        issue(queue.shift()!);
      }
    } finally { draining = false; count(); }
  }

  backend.createRenderPipeline = function (ro, promises) {
    const screen = (ro as { object?: { isQuadMesh?: boolean } }).object?.isQuadMesh === true;
    // three's compileAsync: into the same line, and it hears when its turn is over (a backend that links one after another does it at once, as ever)
    if (promises !== null && !screen && !draining && parallel()) {
      promises.push(new Promise<void>((done) => queue.push({ ro, pl: (ro as { pipeline?: Pl }).pipeline, layouts: layoutsOf(ro), done }))); stats.queued++; count(); setTimeout(drain, 0); return;
    }
    if (promises !== null || depth === 0 || draining || screen) {
      if (screen && depth > 0 && promises === null) stats.screen++;
      const from = promises?.length ?? 0, r = orig.call(this, ro, promises), pl = (ro as { pipeline?: Pl }).pipeline;
      // (three's compileAsync, the warm-up behind the title: the caller waits for these, and three only logs a refusal)
      if (promises && backend.isWebGPUBackend) for (const p of promises.slice(from)) p.then(() => refused(ro, pl), () => refused(ro, pl));
      if (promises === null && backend.isWebGPUBackend) setTimeout(() => refused(ro, pl), 3000); // the verdict comes later
      return r;
    }
    queue.push({ ro, pl: (ro as { pipeline?: Pl }).pipeline, layouts: layoutsOf(ro) }); stats.queued++; count();
    // per-material tally of queued links (PERF: which classes reach the queue, to trim the warm list)
    const m = (ro as { material?: THREE.Material }).material, k = m ? m.name || m.type : '?'; stats.byMaterial[k] = (stats.byMaterial[k] ?? 0) + 1;
    if (priority((ro as { object?: THREE.Object3D }).object ?? null) > 0) stats.prioritised++;
  };
  return links;
}
