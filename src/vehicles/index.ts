/**
 * Vehicles workstream: public entry point (integration contract from VEHICLES_BRIEF.md).
 *
 * Usage (engine side):
 *   await RAPIER.init();                       // once, engine-owned
 *   const vf = createVehicleFactory({ quality: 'high' });
 *   await vf.ready;                            // period fonts for decals (optional; falls back)
 *   const car = vf.spawn(world, scene, 'bancroft', { x, y: 0.05, z, yaw }, 3);
 *   // every physics step (fixed dt recommended, 60 Hz):
 *   car.setInput({ throttle, brake, steer, handbrake }); car.update(dt); world.step();
 *
 * Input ranges: throttle 0..1 (negative = reverse request), brake 0..1, steer -1 (left) .. 1 (right).
 * Holding brake at a standstill engages reverse automatically, as in most driving games.
 */
import RAPIER from './rapier';
import * as THREE from 'three/webgpu';
import { MODELS, MODEL_BY_ID } from './models';
import { getAsset, hasAsset, requestAsset, variantOf, setHeroDensity, setHeroPhoto, setVehicleCacheBudget, requestHeroModel, releaseIdleAssets, damageMorphBake } from './assets';
import { morphProxy, disposeMorphProxies, hasDamageMorphs } from './gen/morphs';
import { Vehicle, addFireLight, type VehicleInit } from './Vehicle';
import type { VehicleSave } from './state';
import { TwoWheeler, type TwoWheelerSave } from './twowheel/TwoWheeler';
import { BIKES, BIKE_BY_ID } from './twowheel/bikes';
export type { TwoWheeler, TwoWheelerSave, CrashEvent } from './twowheel/TwoWheeler';
export { BIKES } from './twowheel/bikes';
import { type DriverSeat, TrafficRenderer, trafficMode, SHADOW_ONLY_LAYER } from './traffic';
/** Moving-traffic LOD0 radius (m, sedan-sized); `?movr=40` widens it for LOD0-vs-LOD1 A/B boards at 25-35 m. */
const MOVING_PROMO_R = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('movr') ?? 15) || 15 : 15;
import { shardsFor } from './shards';
import { PreparedSpawns } from './prepare';
import { VendorProps } from './props/VendorProps';
import { StreetProps } from './props/streetProps';
import { moddedVariant } from './mods';
import { createStaticCar, type StaticCarOptions } from './staticCar';
import { pinVehicleBuilds, preloadCompressedTextures, sharesMaterials } from './gen/materials';
import { seesInside } from './gen/body';
import { resolve } from './registry';
import type { TrafficInstance, VehicleClass } from '../shared/traffic';
import { loadDecalFonts } from './gen/decals';
import type { Quality } from './gen/materials';

export { impactSeverity } from './Vehicle';
export type { Vehicle, VehicleEventType, SkidEvent, ImpactEvent, CarContactEvent, DamageEvent, DamageStage, ComponentEvent, TheftEvent, EngineEvent, Hit, SeatId, VehicleInit } from './Vehicle';
export { vehicleOfCollider, updateHeroRing, HERO_RING, addFireLight } from './Vehicle';
export type { VehicleSave, TrimTier, Condition, Upgrade, TrunkItem, FailureKind } from './state';
export { UPGRADES, TRIM } from './state';
export type { TrafficInstance, VehicleClass } from '../shared/traffic';
export { CLASS_MODELS } from './registry';
export { MODELS } from './models';
export { DriverAssist, TOUCH_DEFAULTS, PAD_DEFAULTS, type AssistSettings } from './assist';
export { setHandlingPreset, handlingPreset, setClassScale, classScales, HANDLING_PRESETS, HANDLING_CLASS, CLASS_TARGETS, type HandlingClass, type HandlingPreset, type HandlingScale } from './handlingClasses';
export { MODS, MOD_BY_ID, modsFor, withMod, moddedVariant, type ModDef, type ModSlot } from './mods';
export { colourName } from './Vehicle';
export { createStaticCar, type StaticCarOptions } from './staticCar';
export { FreightTrain, highLineTrack } from './rail/FreightTrain';
export { Horse, DUCHESS, preloadHorseTextures, type HorseOptions } from './horse/Horse';
export { HorseViews, type HorseViewLike, type HorseViewsOptions } from './horse/HorseViews';
export { coatFor, type Coat, type CoatId } from './horse/coat';
export type { HorseState, GaitInput } from './horse/gait';
export type { TackKind } from './horse/tack';
export type { HorseBuild } from './horse/rig';
export { setHeroDensity } from './assets';
export { textureTier, preloadCompressedTextures, compressedTexturesInUse } from './gen/materials';
export { rackMesh, StreetProps, type StreetPropKind, type StreetPropOptions } from './props/streetProps';
export { type VendorDressing } from './props/vendorModels';
export { VendorProps, type VendorView, type CartHitEvent, type CartTippedEvent, type CartMovedEvent } from './props/VendorProps';
export { VENDOR_SPECS, type VendorPropId } from './props/vendorModels';
export { brandFor, type VendorBrand } from './props/brands';
export { renderThumbnail, renderThumbnailBlob, type ThumbAngle, type ThumbOptions } from './thumbnail';
export { CarLightPool, updateCarLights, setGroundLightLevel, setRoadWetness, roadWetness, setWetMask, setStreakWetBias, LIGHT_BUDGET, type LightCandidate, type Lightable } from './lighting';
import type { LightCandidate } from './lighting';
import { FadeLOD } from './fadeLod';
/** The camera the game renders with: LOD crossfades follow it (not shadow-map cameras). */
export function setVehicleViewCamera(camera: THREE.Camera) { FadeLOD.viewCamera = camera; }
export { setLodCrossfade } from './gen/materials';
export type { DriverSeat } from './traffic';
import { setVehicleEnvironment } from './gen/materials';
import { vehicleEnvironmentTexture } from './gen/reflectEnv';
import { cityWorld } from './streetReflect';
import { shootStreet } from './gen/streetShot';
import { holdPanorama, paintedStreet } from './gen/reflectEnv';
export { cityWorld };
if (/[?&]vehtool=1/.test(globalThis.location?.search ?? '')) (globalThis as { __VEHTOOL?: unknown }).__VEHTOOL = { shootStreet, holdPanorama, paintedStreet };
export { setVehicleEnvironment, setVehicleEnvironmentIntensity } from './gen/materials';
export { vehicleEnvironmentTexture, streetReady, setVehicleEnvironmentLamps, updateVehicleEnvironmentCenter, type VehLamp } from './gen/reflectEnv';

export interface VehicleFactory {
  models: readonly { id: string; class: string; displayName: string }[];
  /** Resolves when decal fonts are loaded (spawning before is fine; lettering uses fallbacks). */
  ready: Promise<void>;
  spawn(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, variant?: number, init?: VehicleInit): Vehicle;
  /** Rebuild a saved car exactly (vehicle.serialize() -> save -> restore). */
  restore(world: RAPIER.World, scene: THREE.Object3D, save: VehicleSave): Vehicle;
  /** Visual-only instanced proxies for AI traffic far from the player (no physics body). */
  /** Street-vendor carts and stands as physics props (sync with sim.vendorViews). */
  createVendorProps(world: RAPIER.World, scene: THREE.Object3D): VendorProps;
  /** Piano (tarp, block-and-tackle hoist), runaway garment rack, bulldog bundles, rope coil. */
  createStreetProps(world: RAPIER.World, scene: THREE.Object3D): StreetProps;
  /**
   * A new car on a showroom plinth (interiors' 'display_car' prop marker; Penn Station, NARA 556703): the 1974
   * Chrysalis Tiverton hardtop coupe, gloss red by default, no dirt, wear or plates, lights off, no physics.
   * `at` is the plinth top (the marker's y); dispose() when the cell unloads.
   */
  placeDisplayCar(scene: THREE.Object3D, at: { x: number; y: number; z: number }, yaw: number, opts?: { modelId?: string; paint?: number }): ReturnType<typeof createStaticCar>;
  /** A parked car as scenery (no physics): interiors' garage lift, set dressing. */
  createStaticCar(scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, opts?: StaticCarOptions): ReturnType<typeof createStaticCar>;
  /**
   * `parked: true` for the parked-car renderer (cars that never move): its nearest cars are drawn as LOD0 static
   * cars (TrafficRenderer.lod0Near, by tier: Low 3, Medium 4, High 6, Ultra 8; set lod0Near to override).
   */
  createTrafficRenderer(maxInstances: number, opts?: { parked?: boolean }): {
    /** lit: the CarLightPool after assign(), so cars holding a real light skip their ground pools. */
    setInstances(list: readonly TrafficInstance[], camera?: THREE.Vector3, lit?: { litHead: Set<string>; litRear: Set<string> }): void;
    /** Real-light requests for nearby traffic (feed to updateCarLights' extra list). */
    lightCandidates(list: readonly TrafficInstance[], camera: THREE.Vector3, radius?: number): LightCandidate[];
    /** Drop instances by sim view id at once (no dither-out): TrafficHandoff calls this on promote. */
    cut(ids: Iterable<number | string>): void;
    /** Driver seats of the moving cars in full detail this frame: seat a figure in each (hip joint, heading, `duck` 0..1). An instance with `alarmed` true sends its driver down. */
    readonly drivers: readonly DriverSeat[];
    object: THREE.Object3D; dispose(): void; lastMs: number;
  };
  /** Registry: every VehicleClass resolves to >= 1 model; the variant seeds model choice, paint, dirt, dents. */
  resolve(vclass: VehicleClass, variant: number): { modelId: string; paint: string };
  /** Motorcycles, bicycles, the carrier trike (same driving contract; emits 'crash' for the rider ragdoll). */
  spawnBike(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, variant?: number): TwoWheeler;
  restoreBike(world: RAPIER.World, scene: THREE.Object3D, save: TwoWheelerSave): TwoWheeler;
  /** Build geometry ahead of time to avoid a hitch on first spawn. */
  preload(modelIds?: string[]): void;
  /**
   * Shader warm-up (title screen). Builds one car per model (metallic and flat paint, cab glass or not, bikes) into
   * `group` with every LOD level, effect sprite, shard and decal mesh switched on, for the engine to compile
   * off-scene: `await vf.warmup(warm, { scene }); await renderer.compileAsync(warm, camera, scene)`, then call the
   * returned dispose. Car programs are shared across cars (per-car values are uniforms), so after this a car
   * entering, spawning or taking damage links nothing.
   * - `scene`: the game scene; its shared fire light joins it now (a light added mid-game relinks every material).
   *   Call after every other light that stays (CarLightPool) is in the scene.
   * - With the factory's renderer, also renders the cars once into a 4x4 target under a shadow-casting sun (cheap
   *   colour override), which links the shadow-pass programs compileAsync does not reach.
   * dispose() pins the pipelines linked since it began, then frees everything it built.
   * - No damage morphs are baked: the warm cars draw their panels with shared zero-morph stand-ins of the same layout
   *   (morphProxy), so the programs are the morphed ones at no bake cost.
   * - `signal` (the engine's provider ctx.signal): checked between steps; once aborted (the pass drew or gave up on
   *   us) the room is freed at once and nothing else runs.
   */
  warmup(group: THREE.Object3D, opts?: { scene?: THREE.Object3D; shadows?: boolean; signal?: AbortSignal }): Promise<() => void>;
  /**
   * Prepare the car a spawn is about to ask for (the player's enter candidate: the parked or traffic car they stand
   * next to). Call once per frame with the same arguments spawn() will get; the car is built at once (body off,
   * out of view) and its meshes are drawn a batch per call, so the spawn() that follows (same world, scene, model
   * and variant, no init) returns it already drawn: no first-frame build (0.2-1 s on perf's machine). Prepared
   * cars nobody asks for again are freed after 8 s; at most 2 are kept. Returns true once fully drawn.
   */
  prepare(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, variant?: number): boolean;
}

/**
 * `renderer` (optional): with it, `ready` also preloads the compressed KTX2 texture tier through the engine's shared
 * loader (High/Ultra 2K, Medium 1K). Await `ready` before spawning the first car to get it.
 */
type PinnablePipeline = { usedTimes: number; vertexProgram?: { usedTimes: number }; fragmentProgram?: { usedTimes: number } };
/** three's render pipeline cache (renderer._pipelines.caches, cache key -> pipeline); undefined if the internals moved. */
function pipelineCache(r?: THREE.Renderer): Map<string, PinnablePipeline> | undefined {
  const c = (r as unknown as { _pipelines?: { caches?: unknown } } | undefined)?._pipelines?.caches;
  return c instanceof Map ? (c as Map<string, PinnablePipeline>) : undefined;
}
/** Warm-up objects kept alive so the programs they linked stay linked. */
/** Models whose hero mesh the warm-up shows (a sedan's cabin set; a cab's partition glass and meter). */
const HERO_WARM = ['butterfly', 'bancroft_cab'];
/** The warm-up's variant of the i-th model: metallic and flat paint alternate across the roster. */
function warmVariant(m: (typeof MODELS)[number], i: number, metallic = i % 2 === 0) {
  for (let k = 0; k < 24; k++) if (variantOf(m, k).metallic === metallic) return k;
  return 0;
}
/** A variant of the other paint on the same geometry (one asset: a second asset would stay cached, ~0.7 MB). */
function otherPaint(m: (typeof MODELS)[number], k0: number) {
  const a = variantOf(m, k0);
  for (let k = 0; k < 48; k++) { const v = variantOf(m, k); if (v.metallic !== a.metallic && v.vinyl === a.vinyl && v.whitewall === a.whitewall && v.wheelStyle === a.wheelStyle) return k; }
  for (let k = 0; k < 24; k++) if (variantOf(m, k).metallic !== a.metallic) return k;
  return k0;
}
/**
 * What tells material structures apart within a class (gen/materials shareKey: a cargo box, a second paint, an own
 * roof colour): the non-share tiers' warm-up builds one non-passenger car per signature and paint (by class alone it
 * missed the flatbeds').
 */
const structureSig = (m: (typeof MODELS)[number]) =>
  [m.cls, !!m.cargo?.some((k) => k.kind === 'box' || k.kind === 'packer'), m.paint2 !== undefined, typeof m.roofColor === 'number'].join('|');
/**
 * Share tiers: what decides a car's material structure (gen/materials shareKey), from the spec alone (no asset to
 * generate): passenger or not, cab glass, doors, a cargo box (step and mail vans: the body), a second paint, an own
 * roof colour. With the paint, one car per signature builds every shared set (8 on the roster, 11 cars; was ~30 by
 * model and class, and the 2.5 s budget cut the vans on Low: perf run K entered one and built its set then).
 */
const shareSig = (m: (typeof MODELS)[number]) => {
  const P = PASSENGER.has(m.cls);
  return [P, seesInside(m), P || !!m.trim.doors, m.trim.doors ?? 0,
    !!m.cargo?.some((k) => k.kind === 'box' || k.kind === 'packer') || m.cls === 'stepvan' || m.cls === 'mail' || m.cls === 'bus',
    m.paint2 !== undefined, typeof m.roofColor === 'number'].join('|');
};
/**
 * The physics cars the warm-up builds, in order, as [model, variant]. Share tiers: one per material structure and
 * paint, hero-warm models first (their hero meshes are shown too). Other tiers: passenger models in both paints,
 * then one per (structure, paint) for the rest.
 */
export function warmPlan(q: Quality): [string, number][] {
  const out: [string, number][] = [], seen = new Set<string>();
  if (sharesMaterials(q)) {
    const order = MODELS.map((m, i) => ({ m, i })).sort((a, b) => +HERO_WARM.includes(b.m.id) - +HERO_WARM.includes(a.m.id));
    for (const { m, i } of order) {
      const k = warmVariant(m, i);
      const hero = HERO_WARM.includes(m.id); // always: their hero meshes (a cab's partition and meter) are warmed too
      for (const v of [k, otherPaint(m, k)]) { const sig = `${shareSig(m)}|${variantOf(m, v).metallic}`; if ((hero || !seen.has(sig)) && !out.some(([id, w]) => id === m.id && w === v)) { seen.add(sig); out.push([m.id, v]); } }
    }
    return out;
  }
  MODELS.forEach((m, i) => { if (PASSENGER.has(m.cls)) { const k = warmVariant(m, i); out.push([m.id, k], [m.id, otherPaint(m, k)]); } });
  MODELS.forEach((m, i) => {
    if (PASSENGER.has(m.cls)) return;
    const k = warmVariant(m, i);
    for (const v of [k, otherPaint(m, k)]) { const sig = `${structureSig(m)}|${variantOf(m, v).metallic}`; if (!seen.has(sig)) { seen.add(sig); out.push([m.id, v]); } }
  });
  return out;
}
/**
 * Share tiers: the parked promotions' static cars (shared sets, see-through glass, no cabin) to warm, one per
 * structure and paint over the whole roster (any model can be parked: perf's Low run promoted a bus).
 * Other tiers: one per model the parked classes resolve to, both paints (the caller's list).
 */
export function staticWarmPlan(q: Quality): [string, number][] {
  const out: [string, number][] = [], seen = new Set<string>();
  if (!sharesMaterials(q)) return out;
  MODELS.forEach((m, i) => {
    const k = warmVariant(m, i);
    for (const v of [k, otherPaint(m, k)]) { const sig = `${shareSig(m)}|${variantOf(m, v).metallic}`; if (!seen.has(sig)) { seen.add(sig); out.push([m.id, v]); } }
  });
  return out;
}
const WARM_KEEP: unknown[] = [];
/** The warm provider's own budget: the engine's pass aborts at 6 s, shared with every other provider. */
const WARM_BUDGET_MS = 2500;
const PASSENGER = new Set<string>(['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi']);

export function createVehicleFactory(opts: { quality: Quality; renderer?: THREE.Renderer }): VehicleFactory {
  if (opts.renderer) pinVehicleBuilds(opts.renderer); // shared car materials keep their node builds (gen/materials)
  // before any material: a mirror written into a shader needs the panorama to exist (the game asked for its traffic first,
  // and every simple car in the city went without: flat paint, blank glass)
  if (opts.renderer) try { setVehicleEnvironment(vehicleEnvironmentTexture(opts.renderer)); } catch (e) { console.warn('[vehicles] reflection env', e); }
  const q = opts.quality;
  // ultra = the close-up tier: denser hero meshes (and the 2048² CC0 maps, picked by the first ultra material set)
  setHeroDensity(q === 'ultra' ? 2 : 1);
  // ?vehphoto=0: the reference cars' plain hero mesh
  setHeroPhoto((q === 'high' || q === 'ultra') && !(typeof location !== 'undefined' && /[?&]vehphoto=0/.test(location.search)));
  setVehicleCacheBudget(q);
  const make = (world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, variant = 0, init?: VehicleInit) => {
    const spec = MODEL_BY_ID.get(modelId);
    if (!spec) throw new Error(`unknown vehicle model "${modelId}"`);
    const v = variantOf(spec, variant); cityWorld(world);
    return new Vehicle(world, scene, getAsset(spec, v), v, pose, q, init);
  };
  const prepared = new PreparedSpawns(make, (modelId, variant) => {
    const spec = MODEL_BY_ID.get(modelId);
    if (!spec) return null;
    const v = variantOf(spec, variant);
    if (hasAsset(spec, v)) return damageMorphBake(getAsset(spec, v));
    // not generated yet: the worker builds it (morphs baked); the steps wait for it, then bake what is left (nothing)
    let a: ReturnType<typeof getAsset> | null = null, failed = false;
    requestAsset(spec, v).then((x) => { a = x; }, () => { failed = true; });
    return (function* (): Generator<void | 'wait', void> {
      while (!a && !failed) yield 'wait';
      if (a) yield* damageMorphBake(a);
    })();
  });
  // the warm-up's hero meshes, started now in the worker (the game makes its factory well before the warm passes)
  if (opts.renderer) MODELS.forEach((m, i) => { if (HERO_WARM.includes(m.id)) void requestHeroModel(m, variantOf(m, warmVariant(m, i))).catch(() => undefined); });
  return {
    models: [...MODELS.map((m) => ({ id: m.id, class: m.cls as string, displayName: m.displayName })), ...BIKES.map((b) => ({ id: b.id, class: b.cls as string, displayName: b.displayName }))],
    ready: Promise.all([loadDecalFonts(), opts.renderer ? preloadCompressedTextures(opts.renderer, q) : Promise.resolve(false)]).then(() => undefined),
    spawn(world, scene, modelId, pose, variant = 0, init) {
      if (!init) { const p = prepared.take(world, scene, modelId, pose, variant); if (p) return p; }
      return make(world, scene, modelId, pose, variant, init);
    },
    prepare(world, scene, modelId, pose, variant = 0) { return prepared.prepare(world, scene, modelId, pose, variant); },
    restore(world, scene, save) {
      const spec = MODEL_BY_ID.get(save.modelId);
      if (!spec) throw new Error(`unknown vehicle model "${save.modelId}"`);
      const v = moddedVariant(spec, variantOf(spec, save.variant), save.upgrades);
      return new Vehicle(world, scene, getAsset(spec, v), v, { x: save.pose.x, y: save.pose.y, z: save.pose.z, yaw: 0 }, q, { save });
    },
    createVendorProps(world, scene) { cityWorld(world); return new VendorProps(world, scene, q); }, // (the first to bring the city's collision: before a car was driven, all of them mirrored a made-up street)
    createStreetProps(world, scene) { cityWorld(world); return new StreetProps(world, scene, q); },
    createStaticCar(scene, modelId, pose, opts = {}) { return createStaticCar(scene, modelId, pose, { quality: q, ...opts }); },
    placeDisplayCar(scene, at, yaw, o = {}) {
      return createStaticCar(scene, o.modelId ?? 'tiverton', { x: at.x, y: at.y, z: at.z, yaw }, { quality: q, onGround: true, showroom: true, paint: o.paint ?? 0x9e1a1a, variant: 1 });
    },
    createTrafficRenderer(max, o = {}) {
      const r = new TrafficRenderer(max, q);
      // oversight P1 (sim High 20:50): close parked cars drew as LOD1 proxies; promotion was never turned on in the game
      Object.assign(r, trafficMode(q, o.parked));
      if (r.moving) r.lod0Radius = MOVING_PROMO_R;
      else r.object.name = 'vehicle-parked'; // perf probes split parked from moving traffic by owner
      return r;
    },
    spawnBike(world, scene, modelId, pose, variant = 0) {
      const spec = BIKE_BY_ID.get(modelId);
      if (!spec) throw new Error(`unknown two-wheeler "${modelId}"`);
      return new TwoWheeler(world, scene, spec, variant, pose, q);
    },
    restoreBike(world, scene, save) {
      const spec = BIKE_BY_ID.get(save.modelId)!;
      return new TwoWheeler(world, scene, spec, save.variant, { x: save.pose.x, y: save.pose.y, z: save.pose.z, yaw: 0 }, q, { save });
    },
    resolve,
    async warmup(group, wo = {}) {
      if (wo.scene) addFireLight(wo.scene);
      const pipes = pipelineCache(opts.renderer);
      const before = new Set(pipes?.keys() ?? []);
      // static modules only: a dynamic import() here waited 12 s behind the arrival pass's long tasks in perf's High
      // run, past the engine's 6 s provider cap, so none of the car classes were drawn
      const THREE_ = THREE, R = RAPIER;
      const world = new R.World({ x: 0, y: -9.81, z: 0 });
      const cars: Vehicle[] = [], bikes: TwoWheeler[] = [], statics: ReturnType<typeof createStaticCar>[] = [];
      const room = new THREE_.Group(); room.name = 'vehicle-warmup'; group.add(room);
      let freed = false;
      const free = () => {
        if (freed) return; freed = true;
        for (const c of cars) c.dispose();
        for (const b of bikes) b.dispose();
        for (const sc of statics) sc.dispose();
        room.traverse((o) => o.dispatchEvent({ type: 'dispose' } as never));
        room.removeFromParent();
        disposeMorphProxies();
        releaseIdleAssets();
        world.free();
        // the disposer may outlive the pass (whoever called warmup keeps it): it must not keep the cars
        cars.length = 0; bikes.length = 0; statics.length = 0;
      };
      // the engine's pass drew or gave up on us: stop here, free what was built (PERF Low: the rest ran in play)
      const aborted = () => { if (!wo.signal?.aborted) return false; free(); return true; };
      if (aborted()) return () => undefined;
      // Priority-ordered and self-budgeted (oversight 9.3: the engine's pass waits 6 s for every provider together on
      // one main thread, then aborts; an aborted provider gave the pass nothing, and car-enter linked 16-53 programs).
      // Most important first, so whatever the budget cuts is the least likely to show:
      //   1. passenger models in both paints: the cabin, see-through glass and morphed LOD0 panels a car-enter shows
      //   2. one car per (class, paint) for the rest of the roster (same class and paint: the same programs)
      //   3. bikes; 4. the other static cars (the passenger ones go before 2 on the share tiers)
      // Past WARM_BUDGET_MS no new work starts; what was built is finished and returned.
      // No yields: the engine starts this provider first, and in the arrival pass a yield (setTimeout 0) came back
      // 11.5 s later behind the other providers' work, past the cap (PERF 09932958: 1 of 52 built, then aborted). So it
      // runs as one task behind the card, before the others start.
      const t0 = performance.now();
      const more = () => !wo.signal?.aborted && performance.now() - t0 < WARM_BUDGET_MS;
      const jobs: (() => void)[] = [];
      let slot = 0;
      const at = () => { const k = slot++; return { x: (k % 8) * 7, y: 0.4, z: Math.floor(k / 8) * 9, yaw: 0 }; };
      const car = (m: (typeof MODELS)[number], v: number) => () => { try { cars.push(make(world, room, m.id, at(), v, { warm: true })); } catch (e) { console.warn('[vehicles] warmup', m.id, e); } };
      // share tiers: the passenger static cars go right after the hero-warm models. Promoted traffic and parked cars draw
      // them all the time, a truck's or a bike's set only when one is entered; at the end of the list the budget cut
      // them (engine 9.4: static-car:tiverton linked 4 programs in play)
      const statics0 = staticWarmPlan(q);
      const staticJob = ([id, v]: [string, number], i: number) => () => {
        try { statics.push(createStaticCar(room, id, { x: 70 + (i % 4) * 7, y: 0, z: Math.floor(i / 4) * 9, yaw: 0 }, { variant: v, quality: q, merged: true, onGround: true, share: true })); } catch (e) { console.warn('[vehicles] warmup static', id, e); }
      };
      const first = (id: string) => PASSENGER.has(MODEL_BY_ID.get(id)!.cls);
      const plan = warmPlan(q), pushCars = (hero: boolean) => { for (const [id, v] of plan) { const m = MODEL_BY_ID.get(id); if (m && HERO_WARM.includes(id) === hero) jobs.push(car(m, v)); } };
      if (statics0.length) { pushCars(true); statics0.forEach((s, i) => { if (first(s[0])) jobs.push(staticJob(s, i)); }); pushCars(false); }
      else for (const [id, v] of plan) { const m = MODEL_BY_ID.get(id); if (m) jobs.push(car(m, v)); }
      BIKES.forEach((b, i) => jobs.push(() => { try { bikes.push(this.spawnBike(world, room, b.id, { x: -6, y: 0.4, z: i * 3, yaw: 0 }, 0)); } catch (e) { console.warn('[vehicles] warmup', b.id, e); } }));
      // parked cars promoted to LOD0 (TrafficRenderer.lod0Near) are merged static cars: their own programs (no morph
      // targets, see-through glass). Share tiers: one per shared structure (staticWarmPlan); else per model, both paints
      statics0.forEach((s, i) => { if (!first(s[0])) jobs.push(staticJob(s, i)); });
      const staticIds = new Set<string>(); // other tiers: by the parked classes' models
      if (!statics0.length) for (const vc of ['sedan', 'hardtop', 'compact', 'wagon', 'taxi', 'step_van', 'box_truck'] as const) for (let k = 0; k < 4; k++) {
        try { staticIds.add(this.resolve(vc, k).modelId); } catch { /* class not on this roster */ }
      }
      [...staticIds].forEach((id, i) => {
        const m = MODEL_BY_ID.get(id); if (!m) return;
        const k = warmVariant(m, i);
        for (const [j, v] of [k, otherPaint(m, k)].entries()) jobs.push(() => {
          try { statics.push(createStaticCar(room, id, { x: 70 + (i % 4) * 7 + j * 3.5, y: 0, z: Math.floor(i / 4) * 9, yaw: 0 }, { variant: v, quality: q, merged: true, onGround: true })); } catch (e) { console.warn('[vehicles] warmup static', id, e); }
        });
      });
      let ran = 0;
      for (const job of jobs) { if (!more()) break; job(); ran++; }
      if (aborted()) return () => undefined;
      if (ran < jobs.length) console.info(`[vehicles] warm-up budget: ${ran}/${jobs.length} built in ${Math.round(performance.now() - t0)} ms`);
      else console.info(`[vehicles] warm-up: ${ran} built in ${Math.round(performance.now() - t0)} ms`);
      // one car with every damage look on (smashed glass, lamps, shards, scuffs, holes, smoke)
      const hurt = cars[0];
      if (hurt) {
        try {
          hurt.object.updateMatrixWorld(true);
          for (let k = 0; k < 3; k++) hurt.applyHit({ point: hurt.object.localToWorld(new THREE_.Vector3(0.8, 0.9, -1 + k)), normal: new THREE_.Vector3(1, 0, 0), type: 'bullet', source: 'warmup' });
        } catch (e) { console.warn('[vehicles] warmup damage', e); }
      }
      // hero detail where the worker already has it (prefetched when the factory was made; never waited for here):
      // the hero body carries the cabin parts on the morphed mesh, other programs than LOD0's cabin
      for (const c of cars) if (HERO_WARM.includes(c.modelId)) { try { c.setHero(true, true); } catch (e) { console.warn('[vehicles] warmup hero', e); } }
      // panels: zero-morph stand-ins (after the damage and hero swaps, which set their own geometries)
      if (sharesMaterials(q)) for (const c of cars) c.warmMismatch(); // the sets' replacement-panel paint (a worn car's odd door)
      for (const c of cars) if (!c.isHero) c.useMorphProxies(morphProxy);
      shardsFor(room); // the glass-shard and chrome-chip pools
      // everything on: all LOD levels, hidden effect sprites, empty instanced pools, nothing culled
      room.traverse((o) => {
        o.visible = true;
        o.frustumCulled = false;
        if ((o as THREE.LOD).isLOD) (o as THREE.LOD).autoUpdate = false;
        const im = o as THREE.InstancedMesh;
        if (im.isInstancedMesh && im.count === 0) im.count = 1;
        // engine's warm-up class key has no morph term: morphed meshes (other vertex programs) get their own name
        const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        if (hasDamageMorphs(g)) o.name = `${o.name || 'veh'}-morph`;
        // unnamed one-off materials (decals, badges, beacons, plates, a mismatched panel): split by structure
        const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        for (const m of mm ? (Array.isArray(mm) ? mm : [mm]) : []) {
          if (m.name) continue;
          const x = m as THREE.MeshStandardNodeMaterial;
          m.name = `veh-anon${x.map ? '-map' : ''}${x.emissiveMap ? '-em' : ''}${m.transparent ? '-tr' : ''}${m.polygonOffset ? '-po' : ''}${x.colorNode ? '-cn' : ''}${x.normalNode ? '-nn' : ''}${x.emissiveNode ? '-en' : ''}${x.roughnessNode ? '-rn' : ''}${x.positionNode ? '-pn' : ''}${m.blending === 2 ? '-add' : ''}`;
        }
      });
      room.updateMatrixWorld(true);
      // shadow pass: render once under a shadow-casting sun with a cheap colour override
      const r = opts.renderer as (THREE.Renderer & { shadowMap: { enabled: boolean } }) | undefined;
      if (r && wo.shadows !== false && r.shadowMap?.enabled) {
        const ws = new THREE_.Scene();
        ws.overrideMaterial = new THREE_.MeshBasicNodeMaterial();
        const sun = new THREE_.DirectionalLight(0xffffff, 1);
        sun.position.set(20, 40, 20); sun.target.position.set(20, 0, 10); sun.castShadow = true;
        sun.shadow.camera.layers.enable(SHADOW_ONLY_LAYER); // as the game's cascades: shadow-only casters warm too
        Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
        sun.shadow.mapSize.set(256, 256);
        ws.add(sun, sun.target, room);
        const cam = new THREE_.PerspectiveCamera(60, 1, 0.1, 200); cam.position.set(20, 30, -30); cam.lookAt(20, 0, 10);
        const rt = new THREE_.RenderTarget(4, 4);
        const prev = r.getRenderTarget();
        try { r.setRenderTarget(rt); r.render(ws, cam); } catch (e) { console.warn('[vehicles] warmup shadows', e); }
        r.setRenderTarget(prev);
        // kept, not disposed: freeing the shadow map or the target also freed the shadow programs just linked (~0.3 MB)
        WARM_KEEP.push(ws, rt, sun);
        ws.remove(room); group.add(room);
        // once more with the room gone: the kept scene's render lists (and its shadow pass's) pointed at every warm
        // object, which kept all the warm cars alive after dispose (~1 MB each on Low)
        try { r.setRenderTarget(rt); r.render(ws, cam); } catch { /* the lists only */ }
        r.setRenderTarget(prev);
      }
      if (aborted()) return () => undefined;
      const dispose = () => {
        // Pin every pipeline linked since the warm-up began (ours and the engine's compileAsync of `group`). three
        // releases a pipeline the moment its last render object goes, and a geometry swap (hero promotion, dent copy,
        // LOD) disposes the old render object before making the new one: an unpinned pipeline was relinked right there.
        if (pipes) for (const [k, pl] of pipes) if (!before.has(k)) { pl.usedTimes++; if (pl.vertexProgram) pl.vertexProgram.usedTimes++; if (pl.fragmentProgram) pl.fragmentProgram.usedTimes++; }
        free();
      };
      // the engine gave up on this provider (its cap) and already took the warm group away: free now, nothing to pin
      if (!group.parent) { free(); return () => undefined; }
      return dispose;
    },
    preload(ids) {
      for (const id of ids ?? MODELS.map((m) => m.id)) {
        const spec = MODEL_BY_ID.get(id)!;
        getAsset(spec, variantOf(spec, 0));
      }
    },
  };
}
export { setVehicleShadowWarm } from './prepare';
export { fleetVariant } from './brands';
export { doorData, onDoor, DOOR_SWING, type DoorData } from './doors';
export { TrafficHandoff, parseTrafficId, type DemotedVehicle, type HandoffOptions } from './handoff';
export { lookKey, distinctVariant } from './variety';
