import type * as THREE from 'three/webgpu';

/**
 * Shader warm-up by drawing (perf baseline #5). `compileAsync(scene, camera)` only compiles what is in view, for the
 * default render context: out-of-view classes, shadow-pass variants and the post pass's MRT context all compiled on
 * first sight in play (High intro: lod1 1.58 s, props 0.74 s; Ultra arrival: 103 links, 14.5 s).
 *
 * Instead, for a few title frames, one representative mesh per class is drawn for real: made visible and
 * un-culled just for that render, through the actual post graph and shadow passes, then restored. The title menu
 * covers the frame and the hitch lands on the title, where it is free.
 *
 * Class key: object type + name with numbers stripped (world/chunk_-4_-4/lod1 → world/chunk_#_#/lod#) + material
 * type/name (an unnamed material: its id; two unnamed node materials can be different programs, perf 2026-12-10: gunplay's
 * dust, glow and decal proxies collapsed into one class and the decal program linked in the intro) + the geometry's
 * attribute set + shadow flags. Objects under an invisible ancestor are skipped: a hidden
 * group is hidden on purpose (interiors not entered, debug views).
 */
type Rep = { o: THREE.Object3D; vis: boolean; cull: boolean };

/** `first`: a subtree whose classes go to the front (the pass can be cut short by its budget) */
export function warmClasses(scene: THREE.Scene, max = 400, first: THREE.Object3D | null = null): { apply(from?: number, to?: number): THREE.Object3D[]; restore(): void; count: number; classes: string[]; reps(): THREE.Object3D[] } {
  const seen = new Map<string, THREE.Object3D>();
  const visit = (o: THREE.Object3D, ancestorsVisible: boolean) => {
    const m = o as THREE.Mesh & { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
    if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && m.material && ancestorsVisible) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const g = m.geometry as THREE.BufferGeometry | undefined;
      if (g?.attributes?.position && (g.index ? g.index.count : g.attributes.position.count) > 0) {
        const key = [o.type, (o.name || '').replace(/-?\d+(\.\d+)?/g, '#'), mats.map((x) => `${x.type}:${x.name || `#${x.id}`}`).join(','),
          Object.keys(g.attributes).sort().join('+'), (o as { isInstancedMesh?: boolean }).isInstancedMesh ? 'inst' : '', o.castShadow ? 'cs' : '', o.receiveShadow ? 'rs' : ''].join('|');
        if (!seen.has(key) && seen.size < max) seen.set(key, o);
      }
    }
    // a child of an invisible node is skipped, but the node itself may be the class representative (its own
    // visibility is often per-frame culling, which apply() overrides)
    for (const c of o.children) visit(c, ancestorsVisible && o.visible);
  };
  if (first) visit(first, true);
  for (const c of scene.children) if (c !== first) visit(c, true);
  const reps: Rep[] = [...seen.values()].map((o) => ({ o, vis: o.visible, cull: o.frustumCulled }));
  let applied: Rep[] = [];
  return {
    count: reps.length,
    classes: [...seen.keys()],
    reps: () => reps.map((r) => r.o),
    // a slice [from, to) of the representatives (9.3: the High arrival pass was one 205-class frame, a frozen card on
    // hardware); restore() undoes only what the last apply() touched
    apply(from = 0, to = reps.length) { applied = reps.slice(from, to); for (const r of applied) { r.vis = r.o.visible; r.cull = r.o.frustumCulled; r.o.visible = true; r.o.frustumCulled = false; } return applied.map((r) => r.o); },
    restore() { for (const r of applied) { r.o.visible = r.vis; r.o.frustumCulled = r.cull; } applied = []; },
  };
}

/**
 * Warm-up providers (the shared framework): a stream registers a function that fills the engine's warm group with
 * one instance of each material variant it can show later (characters: ped, cast heads, armed, combatant...), and
 * returns a dispose function (or a promise of one, for async spawns). Each warm pass (title-ready, arrival) runs
 * every provider, then draws the scene's class representatives (the provided meshes included) for two frames
 * with the real sun and cascades, so shadow variants match play, then disposes. Out-of-view placement is fine:
 * the warm-up draws un-culled.
 */
/** `signal` aborts when the pass stops waiting (its 6 s cap) or is drawn: a provider still working then must stop
 *  (no more builds, no compiles) and clean up; its work would otherwise land on play frames (PERF 2026-12-10: the
 *  vehicles provider's continuation, 0.5 s long tasks in the walk). */
export type WarmProvider = (group: THREE.Group, ctx: { signal: AbortSignal; tag: string }) => (() => void) | void | Promise<(() => void) | void>;
export const warmProviders = new Map<string, WarmProvider>();
/** providers registered after a warm pass already ran (vehicles waits on afterTitle and its factory): the next pass
 *  runs only these, so a late provider still gets warmed (vehicles e2f369a4) */
export const lateWarmProviders = new Set<string>();
let warmRan = false;
export function warmPassStarted() { warmRan = true; lateWarmProviders.clear(); }
export function registerWarmup(id: string, provider: WarmProvider) { warmProviders.set(id, provider); if (warmRan) lateWarmProviders.add(id); }

/**
 * Shadow-pass warm-up for objects made in play (oversight/PERF 9.4: High car-enter 1839 ms, with 33 Shadow Map
 * material setups on the player car, interiors' ShadowMaterial setups, and the crowd's). compileAsync and compileForFrame
 * build the main pass only. The shadow pass renders every caster with the light's override material, a separate
 * render object per (mesh, material, cascade), and those were built on the first frame the object cast a shadow.
 *
 * Here a queued mesh casts into the real shadow pass for one frame, and into nothing else: it goes on layer
 * SHADOW_WARM_LAYER, which the cascade cameras see and the main camera doesn't. Its siblings under the root go on no
 * layer for that frame. Up to `perFrame` meshes go each frame, into the near cascade only: it is drawn every frame anyway,
 * and solid casters share one builder state and program across cascades (shadowDepthOnly). The cached far cascades are
 * NOT refreshed for it: that redrew the whole world into every cascade on each frame with a queue (PERF 5c1504a4: High
 * 146 -> 831 shadow draws). The cost is spread over frames at prepare time, not on the
 * frame the object first shows.
 *
 * Streams call `queueShadowWarm(root)` once the root exists (in the scene or not: one that isn't is parented to the
 * scene for its frame). The root must stay alive until it has gone through; removed or disposed roots are skipped.
 */
export const SHADOW_WARM_LAYER = 30;
/** shadow-only objects (vehicles' LOD2 casters): the cascade cameras and the single sun map always see this layer
 *  (CachedCSM enables it on every cascade from the first shadowed frame, Atmosphere on the single map); the main camera
 *  and the probe/cube/thumbnail cameras (layer 0 only) never do */
export const SHADOW_ONLY_LAYER = SHADOW_WARM_LAYER;
/**
 * Casters that differ by distance (the Herald Square fronts): the detailed one goes on SHADOW_NEAR_LAYER (the nearest
 * cascade, and the one map of the tiers without cascades), its plain stand-in on SHADOW_FAR_LAYER (every cascade beyond).
 * Give each pair both, or the shadow ends at the cascade's edge.
 */
export const SHADOW_NEAR_LAYER = 29;
export const SHADOW_FAR_LAYER = 28;
/** What one of the sun's shadow cameras sees: everything casting, the shadow-only casters and its own distance's. */
export function sunShadowLayers(layers: THREE.Layers, near: boolean) {
  layers.enable(0); layers.enable(SHADOW_ONLY_LAYER); layers.enable(near ? SHADOW_NEAR_LAYER : SHADOW_FAR_LAYER); layers.disable(near ? SHADOW_FAR_LAYER : SHADOW_NEAR_LAYER);
}
type ShadowCaster = THREE.Object3D & { isMesh?: boolean; castShadow: boolean };
interface ShadowJob { root: WeakRef<THREE.Object3D>; meshes: WeakRef<ShadowCaster>[]; inScene: boolean; urgent: boolean; seq: number }
interface CascadeHost { lights?: { shadow: { camera: THREE.Camera; needsUpdate: boolean } }[] }

export class ShadowWarmer {
  // PERF heap diff 05e75c7f: the queue held 37 MB of geometry on Low (no shadows: jobs never ran, roots never freed).
  // Now: nothing is queued while shadows are off, a job holds its root and meshes weakly (a released root can be
  // collected while it waits), and a job is gone as soon as its meshes are drawn or its root has left the scene.
  private jobs: ShadowJob[] = [];
  private live: { o: THREE.Object3D; mask: number; vis: boolean; cull: boolean }[] = [];
  private moved: { root: THREE.Object3D; parent: THREE.Object3D | null } | null = null;
  private seq = 0;
  readonly stats = { queued: 0, warmed: 0, frames: 0, dropped: 0 };
  /** `enabled`: whether the renderer draws shadows at all (Low doesn't); `focus`: where the player is (the camera by
   *  default), for the nearest-first order */
  constructor(private scene: THREE.Scene, private cascades: () => CascadeHost | null, public perFrame = 4,
    private enabled: () => boolean = () => true, private focus: () => THREE.Vector3 | null = () => null) {}

  /** Queue `root`'s shadow casters. `urgent` (the car the player is walking up to, a staged car) goes first. */
  add(root: THREE.Object3D, urgent = false) {
    if (!this.enabled()) return;
    const meshes: WeakRef<ShadowCaster>[] = [];
    root.traverse((o) => { const m = o as ShadowCaster; if (m.isMesh && m.castShadow) meshes.push(new WeakRef(m)); });
    if (!meshes.length) return;
    const old = this.jobs.find((j) => j.root.deref() === root);
    if (old) { old.urgent ||= urgent; old.meshes = meshes; return; }
    let top: THREE.Object3D = root; while (top.parent) top = top.parent;
    // off-scene roots are staged for imminent use (vehicles' prepared cars): those go first too
    this.jobs.push({ root: new WeakRef(root), meshes, inScene: top === this.scene, urgent: urgent || top !== this.scene, seq: this.seq++ });
    this.stats.queued += meshes.length;
  }
  /** Move `root`'s job (if queued) to the front: the walk-up / prepare target. */
  prioritise(root: THREE.Object3D) { const j = this.jobs.find((x) => x.root.deref() === root); if (j) j.urgent = true; else this.add(root, true); }
  get pending() { return this.jobs.reduce((n, j) => n + j.meshes.length, 0); }
  get jobCount() { return this.jobs.length; }

  private drop(i: number) { this.stats.dropped += this.jobs[i].meshes.length; this.jobs.splice(i, 1); }
  /** the next job: urgent first, then nearest the focus, then oldest; dead and removed jobs are dropped on the way */
  private next(): ShadowJob | null {
    const f = this.focus(); let best = -1, bestK = Infinity;
    for (let i = this.jobs.length - 1; i >= 0; i--) {
      const j = this.jobs[i], root = j.root.deref();
      if (!root || !j.meshes.length) { this.drop(i); continue; }
      let top: THREE.Object3D = root; while (top.parent) top = top.parent;
      if (j.inScene && top !== this.scene) { this.drop(i); continue; } // queued in the scene and since removed
      let k = j.seq * 1e-6;
      if (!j.urgent) { const e = root.matrixWorld.elements; k += 1e3 + (f ? Math.hypot(e[12] - f.x, e[13] - f.y, e[14] - f.z) : 0); }
      if (k < bestK) { bestK = k; best = i; }
    }
    return best >= 0 ? this.jobs[best] : null;
  }

  /** Before the frame's render: up to a budget of meshes (more while the queue is long) cast into the shadow pass only. */
  begin() {
    if (!this.jobs.length) return;
    if (!this.enabled()) { for (let i = this.jobs.length - 1; i >= 0; i--) this.drop(i); return; } // shadows went off (tier change)
    const host = this.cascades(); const lights = host?.lights; if (!lights?.length) return; // the CSM builds its cascades on the first shadowed frame
    const job = this.next(); if (!job) return;
    const root = job.root.deref()!;
    for (const l of lights) { const cl = l.shadow.camera.layers; if (!cl.isEnabled(SHADOW_WARM_LAYER)) { cl.enable(0); cl.enable(SHADOW_WARM_LAYER); } }
    lights[0].shadow.needsUpdate = true; // the near cascade, drawn every frame anyway
    let top: THREE.Object3D = root, shown = true;
    for (let o: THREE.Object3D | null = root.parent; o; o = o.parent) { top = o; if (!o.visible) shown = false; }
    // PERF a5b2c0c8: at 4 a frame the High car-enter queue (262 meshes) hadn't drained; a long queue takes more a frame
    const pending = this.pending, budget = pending > 96 ? this.perFrame * 4 : pending > 32 ? this.perFrame * 2 : this.perFrame;
    const pick = new Set<THREE.Object3D>();
    while (pick.size < budget && job.meshes.length) { const m = job.meshes.shift()!.deref(); if (m) pick.add(m); }
    if (!job.meshes.length) this.jobs.splice(this.jobs.indexOf(job), 1); // done: no reference kept past this frame
    if (!pick.size) return;
    // off-scene, or under a hidden group (showing that group would show its other children): the root goes under the
    // scene for this frame, world transform kept
    if (top !== this.scene || !shown) { this.moved = { root, parent: root.parent }; this.scene.attach(root); }
    // the root shows for this frame (on no layer itself); every node under it is on no layer but the picks
    this.hold(root, 0);
    root.traverse((o) => { if (o !== root) this.hold(o, pick.has(o) ? 1 << SHADOW_WARM_LAYER : 0); });
    this.stats.warmed += pick.size; this.stats.frames++;
  }
  private hold(o: THREE.Object3D, mask: number) {
    this.live.push({ o, mask: o.layers.mask, vis: o.visible, cull: o.frustumCulled });
    o.layers.mask = mask; o.visible = true; o.frustumCulled = false;
  }
  /** After the render: everything back as it was. */
  end() {
    for (let i = this.live.length - 1; i >= 0; i--) { const r = this.live[i]; r.o.layers.mask = r.mask; r.o.visible = r.vis; r.o.frustumCulled = r.cull; }
    this.live.length = 0;
    if (this.moved) { const { root, parent } = this.moved; if (parent) parent.attach(root); else this.scene.remove(root); this.moved = null; }
  }
}
let shadowWarmer: ShadowWarmer | null = null;
export function setShadowWarmer(w: ShadowWarmer | null) { shadowWarmer = w; }
/** Queue `root`'s shadow casters for the shadow-pass warm-up (no-op before the engine sets one up, or without shadows). */
export function queueShadowWarm(root: THREE.Object3D, urgent = false) { shadowWarmer?.add(root, urgent); }
/** Warm `root` next (the car the player is walking up to). */
export function prioritiseShadowWarm(root: THREE.Object3D) { shadowWarmer?.prioritise(root); }

/** will a pass that has done `share` of its classes in `spent` ms be through after `most`? Asked from a third of that time on */
export const tooSlow = (spent: number, most: number, share: number) => spent > most / 3 && share < (spent / most) * 0.8;
