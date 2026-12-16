/**
 * Prepared spawns: a car about to be taken (the player's enter candidate) is built ahead and drawn out of view a few
 * meshes per frame, so the spawn that follows costs nothing on its frame.
 *
 * Why: car programs are warmed (factory.warmup), but three still builds a node graph per render object the first
 * time a new material/geometry pair draws: each car's own paint, shut, glass and lamp materials, and every
 * model x trim asset's morph targets. That cost 0.2-0.3 s (Low) to 0.8-1 s (High) in one frame on perf's
 * swiftshader machine when a car was carjacked. A prepared car is the real Vehicle, in the real world and scene,
 * body disabled, parked 400 m below its spot with its meshes switched on in batches; three keeps the render objects,
 * so when spawn() takes it nothing is built.
 */
import type * as THREE from 'three/webgpu';
import type RAPIER from './rapier';
import type { Vehicle } from './Vehicle';

type Pose = { x: number; y: number; z: number; yaw: number };
type Saved = { o: THREE.Object3D; vis: boolean; cull: boolean };
interface Prep {
  key: string; world: RAPIER.World; scene: THREE.Object3D; v: Vehicle;
  queue: THREE.Object3D[]; saved: Saved[]; lods: THREE.LOD[];
  /** draw ticks left after the last batch (a batch is drawn on the frame after it is switched on) */
  settle: number; seen: number;
  /** the player's car always gets the hero mesh (updateHeroRing, every tier): promoted here too, once the worker has it */
  hero: boolean;
  /** shadow cameras that have drawn this car (one per cascade / shadow light), and draw ticks since a new one showed up */
  shadowCams: Set<THREE.Camera>; quiet: number;
}

/**
 * Render objects switched on per frame, shared by every prepared car (a multi-material mesh counts one per group).
 * Each is a node build the next frame: ~10 ms on perf's swiftshader Low; 4 a car, two cars, made walk hitch (9.3.1).
 */
const BUDGET = 2;
/** prepare() calls further apart than this are a new frame (the per-frame budget refills). */
const FRAME_GAP_MS = 4;
/** Prepared cars kept at once (the enter candidate changes as the player walks). */
const MAX = 2;
/** A prepared car nobody asked for again in this long is freed. */
const STALE_MS = 8000;
const DEPTH = 400;
/** Damage-morph bake time per prepare() call before the car is built. */
const BAKE_MS = 4;
/**
 * Draw ticks a staged car stays drawn after the last new shadow camera drew it. The engine's cached far cascades
 * redraw only every maxAgeFrames x index frames (30 / 60, staggered; 90 for a fourth on Ultra): a car hidden after
 * its 4 settle ticks was never in them, and their ShadowMaterial node builds landed on the car-enter frame
 * (PERF 9.4 High: 33 setups). No shadows (Low): none ever shows up and it hides as before.
 */
const SHADOW_QUIET = 130;

let shadowWarm: ((root: THREE.Object3D) => void) | null = null;
/**
 * The engine's shadow-pass warm-up (engine 3ff1631b `queueShadowWarm`): a staged car is queued as soon as it is built
 * (and again with its hero mesh), and every cascade, the cached far ones too, draws it before the player takes it.
 * Without it, staging falls back to staying drawn until no new shadow camera has drawn it for SHADOW_QUIET ticks.
 */
export function setVehicleShadowWarm(fn: ((root: THREE.Object3D) => void) | null) { shadowWarm = fn; }

const isDrawable = (o: THREE.Object3D) => {
  const m = o as THREE.Mesh & { isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
  return !!(m.isMesh || m.isPoints || m.isLine || m.isSprite) && !!m.material;
};
const weight = (o: THREE.Object3D) => Math.max(1, ((o as THREE.Mesh).geometry?.groups?.length ?? 0) || 1);

export class PreparedSpawns {
  private list: Prep[] = [];
  private left = BUDGET;
  private lastCall = -1e9;

  /** Damage-morph bakes stepped ahead of make(), per car key (a zone per step; the build follows once it is done). */
  private bakes = new Map<string, { it: Iterator<void | 'wait', void>; seen: number }>();
  /** Keys whose bake finished on the last call: build on this one. */
  private baked = new Set<string>();

  constructor(
    private readonly make: (world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: Pose, variant: number) => Vehicle,
    /** The asset's damage-morph bake for this car, as steps (null: nothing to bake). */
    private readonly bake?: (modelId: string, variant: number) => Iterator<void | 'wait', void> | null,
  ) {}

  /** Build (first call) and keep drawing the car for `modelId`/`variant` out of view; call once per frame. */
  prepare(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: Pose, variant = 0): boolean {
    const now = performance.now();
    if (now - this.lastCall > FRAME_GAP_MS) this.left = BUDGET;
    this.lastCall = now;
    const key = `${modelId}|${variant}`;
    let p = this.list.find((x) => x.key === key && x.world === world && x.scene === scene);
    if (!p && this.bake && !this.baked.delete(key)) {
      // bake the damage morphs first, BAKE_MS a call: make() then finds them done (was 40-90 ms in its frame on Low)
      let b = this.bakes.get(key);
      if (!b) { const it = this.bake(modelId, variant); if (it) this.bakes.set(key, b = { it, seen: now }); }
      if (b) {
        b.seen = now;
        const t0 = performance.now();
        let done = false, steps = 0;
        try {
          for (;;) {
            const r = b.it.next(); steps++;
            if ((done = !!r.done) || r.value === 'wait' || performance.now() - t0 >= BAKE_MS) break; // 'wait': the asset is still in the worker
          }
        } catch (e) { console.warn('[vehicles] prepare bake', e); done = true; }
        for (const [k, x] of this.bakes) if (x !== b && now - x.seen > STALE_MS) this.bakes.delete(k); // left half done: a spawn finishes it
        if (!done) return false;
        this.bakes.delete(key);
        // the build goes in the next frame, not on top of the last bake step; nothing baked (already morphed): build now
        // (returning here would start a fresh, already-done bake every call and never build: 9.3.1 car-enter)
        if (steps > 1) { this.baked.add(key); return false; }
      }
    }
    if (!p) {
      while (this.list.length >= MAX) this.drop(this.list.shift()!);
      const b = this.build(world, scene, modelId, pose, variant, key);
      if (!b) return false;
      this.list.push(p = b);
    }
    p.seen = now;
    this.tick(p);
    for (const x of [...this.list]) if (x !== p && now - x.seen > STALE_MS) { this.list.splice(this.list.indexOf(x), 1); this.drop(x); }
    return p.queue.length === 0 && p.settle <= 0;
  }

  /** The prepared car for this spawn, moved to `pose` and live; null when none matches. */
  take(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: Pose, variant = 0): Vehicle | null {
    const key = `${modelId}|${variant}`;
    const i = this.list.findIndex((x) => x.key === key && x.world === world && x.scene === scene);
    if (i < 0) return null;
    const p = this.list.splice(i, 1)[0];
    p.v.object.visible = true;
    this.restore(p);
    p.v.body.setEnabled(true);
    p.v.setPose(pose);
    return p.v;
  }

  /** Free every prepared car. */
  clear() { for (const p of this.list) this.drop(p); this.list = []; }

  private build(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: Pose, variant: number, key: string): Prep | null {
    let v: Vehicle;
    try { v = this.make(world, scene, modelId, { x: pose.x, y: pose.y - DEPTH, z: pose.z, yaw: pose.yaw }, variant); } catch (e) { console.warn('[vehicles] prepare', modelId, e); return null; }
    v.body.setEnabled(false);
    const saved: Saved[] = [], queue: THREE.Object3D[] = [], lods: THREE.LOD[] = [];
    v.object.traverse((o) => {
      if ((o as THREE.LOD).isLOD) { const l = o as THREE.LOD; lods.push(l); l.autoUpdate = false; }
      if (!isDrawable(o)) return;
      saved.push({ o, vis: o.visible, cull: o.frustumCulled });
      o.frustumCulled = false;
      // what would draw anyway (its own flag on) is built now; hidden damage pieces stay as they are
      if (o.visible) { queue.push(o); o.visible = false; }
    });
    // every LOD level is drawn while staging (the car is near the player when taken: LOD0, and LOD1 as it drives off)
    for (const l of lods) for (const lv of l.levels) { if (!lv.object.visible) { saved.push({ o: lv.object, vis: false, cull: lv.object.frustumCulled }); lv.object.visible = true; } }
    void v.prefetchHero().catch(() => undefined);
    const p: Prep = { key, world, scene, v, queue, saved, lods, settle: 4, seen: performance.now(), hero: false, shadowCams: new Set(), quiet: 0 };
    this.watchShadows(p);
    return p;
  }

  private tick(p: Prep) {
    // spawn-time dings first: they swap in dented copies of the body and panels, and the copies are what must be built
    if (p.v.pendingDents > 0) { for (let k = 0; k < 3 && p.v.stepDents(); k++) { /* a dent is 3 stages */ } return; }
    if (!p.queue.length && !p.hero && p.settle <= 0 && p.v.setHero(true, true)) {
      // hero mesh in: its geometries are new render objects, staged like the first set (its dents replay first)
      p.hero = true; p.settle = 4; p.v.object.visible = true;
      p.v.object.traverse((o) => { if (isDrawable(o) && o.visible) { p.queue.push(o); o.visible = false; } });
      this.watchShadows(p);
      return;
    }
    if (!p.queue.length) {
      // drawn: stop drawing it (three keeps its render objects while the car lives), once every shadow camera has too
      p.quiet++;
      if (--p.settle <= 0 && (shadowWarm || p.shadowCams.size === 0 || p.quiet >= SHADOW_QUIET)) p.v.object.visible = false;
      return;
    }
    p.quiet = 0;
    let n = 0;
    while (p.queue.length && n < this.left) { const o = p.queue.shift()!; o.visible = true; n += weight(o); }
    this.left = Math.max(0, this.left - n);
  }

  /** Note each shadow camera that draws the car (instance hook on its shadow casters, removed by restore). */
  private watchShadows(p: Prep) {
    if (shadowWarm) { try { shadowWarm(p.v.object); } catch (e) { console.warn('[vehicles] shadow warm', e); } return; }
    const seen = (_r: unknown, _o: unknown, _c: unknown, cam: THREE.Camera) => { if (!p.shadowCams.has(cam)) { p.shadowCams.add(cam); p.quiet = 0; } };
    p.v.object.traverse((o) => { if (isDrawable(o) && o.castShadow && !Object.prototype.hasOwnProperty.call(o, 'onBeforeShadow')) o.onBeforeShadow = seen as THREE.Object3D['onBeforeShadow']; });
  }

  private restore(p: Prep) {
    // whatever was not drawn yet builds on its first frame, as before; every flag goes back as it was
    p.v.object.traverse((o) => { if (Object.prototype.hasOwnProperty.call(o, 'onBeforeShadow')) delete (o as Partial<THREE.Object3D>).onBeforeShadow; });
    p.queue = [];
    for (const s of p.saved) { s.o.visible = s.vis; s.o.frustumCulled = s.cull; }
    for (const l of p.lods) l.autoUpdate = true;
  }

  private drop(p: Prep) {
    try { p.v.dispose(); } catch (e) { console.warn('[vehicles] prepare dispose', e); }
  }
}
