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

export function warmClasses(scene: THREE.Scene, max = 400): { apply(from?: number, to?: number): void; restore(): void; count: number; classes: string[]; reps(): THREE.Object3D[] } {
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
  for (const c of scene.children) visit(c, true);
  const reps: Rep[] = [...seen.values()].map((o) => ({ o, vis: o.visible, cull: o.frustumCulled }));
  let applied: Rep[] = [];
  return {
    count: reps.length,
    classes: [...seen.keys()],
    reps: () => reps.map((r) => r.o),
    // a slice [from, to) of the representatives (9.3: the High arrival pass was one 205-class frame, a frozen card on
    // hardware); restore() undoes only what the last apply() touched
    apply(from = 0, to = reps.length) { applied = reps.slice(from, to); for (const r of applied) { r.vis = r.o.visible; r.cull = r.o.frustumCulled; r.o.visible = true; r.o.frustumCulled = false; } },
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
 * layer for that frame. Up to `perFrame` meshes go each frame, and on those frames every cascade is drawn (the cached
 * far ones too), so all cascades' variants are built. The cost is spread over frames at prepare time, not on the
 * frame the object first shows.
 *
 * Streams call `queueShadowWarm(root)` once the root exists (in the scene or not: one that isn't is parented to the
 * scene for its frame). The root must stay alive until it has gone through; removed or disposed roots are skipped.
 */
export const SHADOW_WARM_LAYER = 30;
type ShadowCaster = THREE.Object3D & { isMesh?: boolean; castShadow: boolean };
interface ShadowJob { root: THREE.Object3D; meshes: ShadowCaster[]; inScene: boolean }
interface CascadeHost { lights?: { shadow: { camera: THREE.Camera; needsUpdate: boolean } }[] }

export class ShadowWarmer {
  private jobs: ShadowJob[] = [];
  private live: { o: THREE.Object3D; mask: number; vis: boolean; cull: boolean }[] = [];
  private moved: { root: THREE.Object3D; parent: THREE.Object3D | null } | null = null;
  readonly stats = { queued: 0, warmed: 0, frames: 0 };
  constructor(private scene: THREE.Scene, private cascades: () => CascadeHost | null, public perFrame = 4) {}

  add(root: THREE.Object3D) {
    const meshes: ShadowCaster[] = [];
    root.traverse((o) => { const m = o as ShadowCaster; if (m.isMesh && m.castShadow) meshes.push(m); });
    if (!meshes.length) return;
    let top: THREE.Object3D = root; while (top.parent) top = top.parent;
    this.jobs.push({ root, meshes, inScene: top === this.scene }); this.stats.queued += meshes.length;
  }
  get pending() { return this.jobs.reduce((n, j) => n + j.meshes.length, 0); }

  /** Before the frame's render: up to perFrame meshes of the first job cast into the shadow pass only. */
  begin() {
    while (this.jobs.length && !this.jobs[0].meshes.length) this.jobs.shift();
    const job = this.jobs[0]; if (!job) return;
    const host = this.cascades(); const lights = host?.lights; if (!lights?.length) return; // the CSM builds its cascades on the first shadowed frame
    for (const l of lights) { const cl = l.shadow.camera.layers; if (!cl.isEnabled(SHADOW_WARM_LAYER)) { cl.enable(0); cl.enable(SHADOW_WARM_LAYER); } l.shadow.needsUpdate = true; }
    // a root queued in the scene and since removed (disposed, released) is dropped, not drawn
    let top: THREE.Object3D = job.root, shown = true;
    for (let o: THREE.Object3D | null = job.root.parent; o; o = o.parent) { top = o; if (!o.visible) shown = false; }
    if (job.inScene && top !== this.scene) { this.stats.queued -= job.meshes.length; this.jobs.shift(); return; }
    const pick = new Set(job.meshes.splice(0, this.perFrame));
    // off-scene, or under a hidden group (showing that group would show its other children): the root goes under the
    // scene for this frame, world transform kept
    if (top !== this.scene || !shown) { this.moved = { root: job.root, parent: job.root.parent }; this.scene.attach(job.root); }
    // the root shows for this frame (on no layer itself); every node under it is on no layer but the picks
    this.hold(job.root, 0);
    job.root.traverse((o) => { if (o !== job.root) this.hold(o, pick.has(o as ShadowCaster) ? 1 << SHADOW_WARM_LAYER : 0); });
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
export function queueShadowWarm(root: THREE.Object3D) { shadowWarmer?.add(root); }
