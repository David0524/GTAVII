/**
 * A budget for shader builds inside a frame (PERF 23 Dec: the player's Bancroft built 23 materials on the frame it was
 * first drawn, 9 s on SwiftShader; the first near pedestrians 3 s). asyncLinks spreads the program links, but the step
 * before it, TSL graph to shader source to compileShader, still ran for every new material at once.
 *
 * Inside frame() an object whose shader isn't built yet is left out once the frame's budget is spent, and gets its turn
 * on a later frame, as asyncLinks already does while a program links. At least one build runs each frame. Full-screen
 * passes and the background always build: without them there is no picture. Renders outside frame() (thumbnails,
 * captures) build everything at once, since they need a complete image. The cached far cascades pick up a caster left out
 * at their next refresh. A person is drawn whole or not at all: the first of their parts met in a render decides for the
 * rest, or a face built a frame after its body leaves someone headless. three calls onBeforeRender and onAfterRender
 * whether or not the draw happened, and interiors, characters and the crowd take onAfterRender as "the
 * GPU has it" and drop their vertex arrays. So a geometry with such a hook is uploaded whole before the hook can run
 * (WebGPU 23 Dec: a cell put off, then drawn with an empty index buffer, which made the whole scene pass invalid), and
 * objects `drawNow` names are never put off (the crowd's mesh drops its instance atlas once onBeforeRender has run). Whoever waits is served by importance, not by where the frame meets
 * them: shadows are drawn before the picture and used the allowance up, and the player stayed away for minutes (WebGPU
 * Ultra 23 Dec). What was put off is ranked by nearness and size, people and cars first, and the next frame's first build
 * is kept for the top one. Shadow passes come after the picture: what the picture still waits for casts no shadow either (a
 * shadow without a body looks worse than neither), and while anything waits, shadows get one build every fourth frame. The programs of one
 * person link apart as well, and three draws each part as soon as its own is ready: a man stood headless for a minute (WebGPU Ultra
 * 23 Dec). So a person's draws are held until every part has linked. An object with
 * `userData.whole` is held the same way, though its parts build one by one like anything else, and `shown(root)` says when it
 * is complete: a hero building replaces its plain shell only then (WebGPU 24 Dec: 200 Fifth with its windows up and no walls). `watchedSkipped` tells the warm pass that a slice isn't done.
 * `staged` waits for that: a passing car's detailed double took its place after a set number of frames, built or not, and the car was a
 * shadow without a body until its turn came (24 Dec).
 * All of this is for what isn't ready. An object that has been drawn complete once is remembered with what its shader depends
 * on (material and version, light set, environment, render target) and goes straight to three from then on: looking up its render object a
 * second time and walking up to its root on every draw was main-thread time in every frame (PERF 24 Dec).
 * `?budgetfast=0` goes back to checking every draw, `?buildbudget=0` turns the budget off.
 */
import type * as THREE from 'three/webgpu';
import { Object3D as THREE_Object3D } from 'three/webgpu';

type Hooked = THREE.Object3D & { isQuadMesh?: boolean; geometry?: THREE.BufferGeometry };
type RO = { material?: THREE.Material };
type Drawn = RO & { object: THREE.Object3D; camera?: unknown };
type R = {
  _renderObjectDirect: (...a: unknown[]) => void; _handleObjectFunction: unknown; _currentRenderContext: unknown;
  _objects: { get(...a: unknown[]): RO };
  _pipelines?: { isReady(ro: Drawn): boolean };
  _attributes?: { has(a: object): boolean; update(a: object, type: number): void; delete(a: object): unknown };
  _currentSourceMaterial?: THREE.Material | null;
  _bindings?: { get(ro: object): { initialized?: boolean }; delete(ro: object): unknown; deleteForRender(ro: object): void };
  _nodes: { get(ro: RO): { nodeBuilderState?: unknown }; nodeBuilderCache: Map<unknown, unknown>; getForRenderCacheKey(ro: RO): unknown; getCacheKey?(scene: unknown, lights: unknown): unknown };
};
export interface BuildBudget { /** programs a tracked mesh still waits for: asyncLinks.ts takes them first */ wanted: WeakSet<object>; frame<T>(ms: number, f: () => T): T; /** builds put off in the last frame */ skipped: number; /** meshes someone waits for (engine/nearStreet.ts): was each drawn with every program linked in the last picture it was in? */ track?: Map<object, { frame: number; ok: boolean }> | null; /** the objects the warm pass is drawing now, and how many of their builds were put off (the scene's own backlog must not hold a slice) */ watch: Set<unknown> | null; watchedSkipped: number; stats: { builds: number; deferred: number }; /** live switches for measuring (?budgetfast, ?buildbudget): skip what is complete; check draws at all */ fast: boolean; checks: boolean; /** has everything under a `userData.whole` root (or a person) linked and been drawn together? */ shown(root: THREE.Object3D): boolean;
  /** from here on `root` is held until it is complete (userData.whole). Say it through this when its meshes are in the scene already: one that has been met before, drawing
   *  nothing yet, counts as ready and is not asked again, so a set of such meshes never became complete (Low, 25 Dec: New Game without a single modelled front) */
  hold(root: THREE.Object3D): void }

export function installBuildBudget(renderer: THREE.WebGPURenderer, on = true, now: () => number = () => performance.now(), drawNow: (o: THREE.Object3D) => boolean = () => false, view?: THREE.Camera, fast = true): BuildBudget {
  const r = renderer as unknown as R, api: BuildBudget = { frame: (_ms, f) => f(), skipped: 0, watch: null, watchedSkipped: 0, wanted: new WeakSet(), stats: { builds: 0, deferred: 0 }, fast, checks: true, shown: () => true, hold: (root) => { root.userData.whole = true; } };
  if (!on || typeof r._renderObjectDirect !== 'function' || !r._nodes?.nodeBuilderCache || !r._objects) return api;
  // An object disposed while its build was still put off never took its bindings. three releases them all the same: it
  // builds the shader to find out which, then counts down the uniform group every object in the pass shares, and at zero
  // deletes its buffer (WebGL2 23 Dec: "used but unbound uniform buffer", the player drawn without head or hands)
  const B = r._bindings;
  if (B) { const release = B.deleteForRender; B.deleteForRender = function (ro) { if (B.get(ro).initialized === true) release.call(B, ro); else B.delete(ro); }; }
  let left = Infinity, built = 0, active = false;
  /** this frame's choice for each person, per render (shadows and the picture choose apart) */
  const people = new Map<unknown, Map<object, boolean>>();
  const personOf = (o: THREE.Object3D) => { for (let n: THREE.Object3D | null = o; n; n = n.parent) if (n.name.startsWith('character:')) return n; return null; };
  const wholeOf = (o: THREE.Object3D) => { for (let n: THREE.Object3D | null = o; n; n = n.parent) if (n.userData.whole || n.name.startsWith('character:')) return n; return null; };
  /** who gets the next frame's first build (a person's root, or the object), and the best of those put off this frame */
  let next: object | null = null, served = false, best: object | null = null, bestScore = Infinity;
  /** what the picture put off last frame, and is putting off in this one */
  let waiting = new Set<object>(), waits = new Set<object>(), frameNo = 0, shadowBuilt = false;
  const score = (o: Hooked, who: THREE.Object3D | null) => {
    const m = (who ?? o).matrixWorld.elements, e = view!.matrixWorld.elements; let x = m[12], y = m[13], z = m[14], R = 1;
    if (!who && o.geometry) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere!.center; R = o.geometry.boundingSphere!.radius * o.matrixWorld.getMaxScaleOnAxis();
      x = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12]; y = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13]; z = m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14];
    }
    let live = !!who; for (let n: THREE.Object3D | null = o; n && !live; n = n.parent) { live = n.name.startsWith('vehicle') || !!n.userData.whole; if (n.userData.staged) y = e[13]; } // a building held back keeps its whole block plain; a car staged far below ranks as if it stood on the street
    const d = Math.max(0.5, Math.hypot(x - e[12], y - e[13], z - e[14]) - R);
    return Number.isFinite(d) ? d / Math.min(4, Math.max(0.3, R)) / (who?.name.startsWith('character:char.') ? 1e4 : o.name === 'ground' || o.name === 'curbs' ? 1e3 : live ? 4 : 1) : 1e9; // the street itself before any house on it: a picture without ground is black // the story's own people come right after the player: missions start with them
  };
  // A person's parts are built together but linked one by one: hold the draws until all are linked, once per person and render
  type Held = { frame: number; all: boolean; shown: boolean; tries: number };
  const held = new WeakMap<object, WeakMap<object, Held>>(), linked = new Set<unknown>(), noted = new WeakSet<object>(), /** meshes put under hold() after they were met */ again = new WeakSet<object>(), P = r._pipelines;
  let args: unknown[] = [];
  const complete = new WeakSet<object>();
  /** Who isn't complete yet, with this frame's state in every pass that drew it. What takes a plain shell's place counts as complete once a whole
   *  frame had it in all of them, and is drawn from the next one, when its owner has taken the shell away (look critic 30 Dec: old walls in front of new glass for a picture or two) */
  const met = new Map<object, Set<Held>>(), isPerson = (o: object) => (o as THREE.Object3D).name.startsWith('character:');
  /** this root's state in the current render; a new frame settles the last one */
  const stateOf = (root: object, first: () => boolean) => {
    const ctx = r._currentRenderContext as object; let of = held.get(ctx); if (!of) held.set(ctx, (of = new WeakMap()));
    let st = of.get(root); if (!st) of.set(root, (st = { frame: frameNo, all: true, shown: first(), tries: 0 }));
    // 300: a program that never links must not hide it for good
    if (!st.shown && st.frame !== frameNo) { st.shown = st.all || ++st.tries > 300; st.frame = frameNo; st.all = true; }
    else if (st.frame !== frameNo && !complete.has(root)) { st.tries++; st.frame = frameNo; st.all = true; }
    if (st.shown && isPerson(root)) complete.add(root);
    if (!complete.has(root)) { let q = met.get(root); if (!q) met.set(root, (q = new Set())); q.add(st); }
    return st;
  };
  /** has every part's program been linked before, for someone else? Then nobody has to wait a frame (the crowd hides its own figure as the near body arrives) */
  const known = (who: THREE.Object3D) => {
    let all = true;
    who.traverseVisible((n) => {
      const m = n as THREE.Mesh, cam = args[3] as THREE.Camera | undefined; if (!all || !m.isMesh || (cam?.layers && !m.layers.test(cam.layers))) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) if (mat.visible && !linked.has(r._nodes.getForRenderCacheKey(r._objects.get(m, mat, args[2], args[3], args[4], r._currentRenderContext, args[6], args[7])))) all = false;
    });
    return all;
  };
  const linkedNow = P ? P.isReady.bind(P) : () => true;
  /** one material of a tracked mesh, met in the picture */
  const note = (o: object, ok: boolean) => { const s = api.track?.get(o); if (!s) return; s.ok = ok && (s.frame !== frameNo || s.ok); s.frame = frameNo; };
  if (P) {
    const isReady = P.isReady;
    P.isReady = function (ro) {
      const ok = isReady.call(P, ro); if (ok && okNow.has(ro) && !again.has(ro.object)) return true;
      const who = active && (!view || ro.camera === view) ? wholeOf(ro.object) : null;
      if (!who) { if (ok && active) okNow.add(ro); return ok; }
      if (ok && !noted.has(ro)) { noted.add(ro); linked.add(r._nodes.getForRenderCacheKey(ro)); }
      const st = stateOf(who, () => ok && known(who));
      if (st.shown && complete.has(who)) { if (ok) { okNow.add(ro); again.delete(ro.object); } return ok; }
      if (!ok) st.all = false;
      waits.add(who); return false;
    };
  }
  if (P) { api.shown = (root) => complete.has(root); api.hold = (root) => { root.userData.whole = true; root.traverse((o) => { again.add(o); }); }; }
  /** drawn complete before: what its shader was built for, per render target and pass */
  type Settled = { geometry: unknown; material: unknown; version: number; source: unknown; sourceVersion: number; ctx: unknown; pass: unknown; env: unknown; receive: boolean; key: object };
  const settled = new WeakMap<object, Settled[]>(), okNow = new WeakSet<object>();
  let envFrame = -1, envScene: unknown = null, envLights: unknown = null, envKey: unknown = 0;
  /** the lights, fog and environment a shader is built for: the same for a whole render, so asked once */
  const envOf = (scene: unknown, lights: unknown) => { if (envFrame !== frameNo || envScene !== scene || envLights !== lights) { envFrame = frameNo; envScene = scene; envLights = lights; envKey = r._nodes.getCacheKey!(scene, lights); } return envKey; };
  const quick = typeof r._nodes.getCacheKey === 'function';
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
    if (!api.checks) return direct.apply(r, a);
    if (!api.track?.has(a[0] as object) || !active || (view && a[3] !== view)) return one(a);
    // built during this call or before it, and its program linked by the end of it (three draws a linked one at once)
    const ro = () => r._objects.get(a[0], a[1], a[2], a[3], a[4], r._currentRenderContext, a[6], a[7]) as Drawn, before = r._nodes.get(ro()).nodeBuilderState !== undefined;
    one(a); const now = ro(), ok = linkedNow(now), pl = (now as { pipeline?: object }).pipeline; note(a[0] as object, before && ok);
    if (!ok && pl) api.wanted.add(pl); // by program, not by mesh: the queue may know it under another block's name
  };
  const one = (a: unknown[]) => {
    const o = a[0] as Hooked; args = a;
    if (o.geometry && o.onAfterRender !== noAfter) uploadWhole(o.geometry);
    if (!active) return direct.apply(r, a);
    const mine = quick && api.fast ? settled.get(o) : undefined, src = r._currentSourceMaterial ?? null, shadow = !!view && a[3] !== view;
    if (mine) for (const q of mine) {
      if (q.ctx !== r._currentRenderContext || q.material !== a[1] || q.source !== src || q.pass !== a[7]) continue;
      if (q.version === (a[1] as THREE.Material).version && q.geometry === o.geometry && (src === null || q.sourceVersion === src.version) && q.receive === o.receiveShadow && q.env === envOf(a[2], a[4]) && !a[6]) { if (shadow && waiting.size > 0 && waiting.has(q.key)) return; return direct.apply(r, a); }
      mine.splice(mine.indexOf(q), 1); break;
    }
    if (o.isQuadMesh || o.name.startsWith('Background') || drawNow(o)) return direct.apply(r, a);
    // the arguments three itself passes on (object, material, scene, camera, lights, context, clipping, pass id)
    const ro = r._objects.get(a[0], a[1], a[2], a[3], a[4], r._currentRenderContext, a[6], a[7]);
    const ready = r._nodes.get(ro).nodeBuilderState !== undefined || r._nodes.nodeBuilderCache.has(r._nodes.getForRenderCacheKey(ro)), spent = built > 0 && left <= 0;
    const who = personOf(o), key = who ?? o;
    if (shadow && waiting.has(key)) return;
    const own = shadow && waiting.size > 0, turn = !next || served || key === next; // `own`: the shadows' own share, not taken from the picture's
    let go = ready || (own ? frameNo % 4 === 0 && !shadowBuilt : !spent && turn);
    if (who) {
      let m = people.get(r._currentRenderContext); if (!m) people.set(r._currentRenderContext, (m = new Map()));
      const had = m.get(who) ?? (held.get(r._currentRenderContext as object)?.get(who)?.shown || undefined); if (had === undefined) m.set(who, go); else go = had;
    }
    if (!go && P && !shadow) { const w = wholeOf(o); if (w) stateOf(w, () => false).all = false; }
    if (!go) { if (!ready) { api.skipped++; if (api.watch?.has(o)) api.watchedSkipped++; api.stats.deferred++; if (view) { if (!shadow) waits.add(key); const v = score(o, who) + (shadow ? 1e6 : 0); if (v < bestScore) { bestScore = v; best = key; } } } return; }
    if (ready) {
      direct.apply(r, a);
      // `okNow`: the picture's own answer (linked, and its person or building complete); a shadow has no such rule beyond being linked
      if (quick && !a[6] && okNow.has(ro)) { const e: Settled = { geometry: o.geometry, material: a[1], version: (a[1] as THREE.Material).version, source: src, sourceVersion: src?.version ?? 0, ctx: r._currentRenderContext, pass: a[7], env: envOf(a[2], a[4]), receive: o.receiveShadow, key }; const l = settled.get(o); if (l) l.push(e); else settled.set(o, [e]); }
      return;
    }
    if (own) { shadowBuilt = true; api.stats.builds++; return direct.apply(r, a); }
    if (key === next) served = true;
    const t = now();
    try { return direct.apply(r, a); } finally { left -= now() - t; built++; api.stats.builds++; }
  };
  if (r._handleObjectFunction === direct) r._handleObjectFunction = r._renderObjectDirect;
  api.frame = (ms, f) => {
    if (active) return f();
    active = true; left = ms; built = 0; people.clear(); met.clear(); api.skipped = 0; api.watchedSkipped = 0; next = best; served = false; best = null; bestScore = Infinity;
    [waiting, waits] = [waits, waiting]; waits.clear(); frameNo++; shadowBuilt = false;
    try { return f(); } finally { active = false; for (const [root, of] of met) if ([...of].every((st) => st.shown && (st.all || st.tries > 300))) complete.add(root); }
  };
  return api;
}

/**
 * For an object standing out of sight, about to take another's place: resolves once every part of it has been drawn, so the swap
 * leaves no gap. Taken out of the scene first, it resolves too. `tick`: calls back once a frame.
 */
export function staged(o: THREE.Object3D, budget: Pick<BuildBudget, 'shown'>, tick: (f: () => void) => void): Promise<void> {
  o.userData.whole = true; o.userData.staged = true;
  return new Promise((done) => {
    const look = () => { if (!o.parent || budget.shown(o)) { done(); return; } o.visible = true; tick(look); };
    tick(look);
  });
}
