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
import type RAPIER from './rapier';
import type * as THREE from 'three/webgpu';
import { MODELS, MODEL_BY_ID } from './models';
import { getAsset, variantOf, setHeroDensity } from './assets';
import { Vehicle, type VehicleInit } from './Vehicle';
import type { VehicleSave } from './state';
import { TwoWheeler, type TwoWheelerSave } from './twowheel/TwoWheeler';
import { BIKES, BIKE_BY_ID } from './twowheel/bikes';
export type { TwoWheeler, TwoWheelerSave, CrashEvent } from './twowheel/TwoWheeler';
export { BIKES } from './twowheel/bikes';
import { TrafficRenderer } from './traffic';
import { VendorProps } from './props/VendorProps';
import { StreetProps } from './props/streetProps';
import { moddedVariant } from './mods';
import { createStaticCar, type StaticCarOptions } from './staticCar';
import { preloadCompressedTextures } from './gen/materials';
import { resolve } from './registry';
import type { TrafficInstance, VehicleClass } from '../shared/traffic';
import { loadDecalFonts } from './gen/decals';
import type { Quality } from './gen/materials';

export { impactSeverity } from './Vehicle';
export type { Vehicle, VehicleEventType, SkidEvent, ImpactEvent, CarContactEvent, DamageEvent, DamageStage, ComponentEvent, TheftEvent, EngineEvent, Hit, SeatId, VehicleInit } from './Vehicle';
export { vehicleOfCollider, updateHeroRing, HERO_RING } from './Vehicle';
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
export { Horse, DUCHESS, preloadHorseTextures, type HorseOptions } from './horse/Horse';
export { HorseViews, type HorseViewLike, type HorseViewsOptions } from './horse/HorseViews';
export { coatFor, type Coat, type CoatId } from './horse/coat';
export type { HorseState, GaitInput } from './horse/gait';
export type { TackKind } from './horse/tack';
export type { HorseBuild } from './horse/rig';
export { setHeroDensity } from './assets';
export { textureTier, preloadCompressedTextures, compressedTexturesInUse } from './gen/materials';
export { StreetProps, type StreetPropKind, type StreetPropOptions } from './props/streetProps';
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
export { setVehicleEnvironment, setVehicleEnvironmentIntensity } from './gen/materials';
export { vehicleEnvironmentTexture } from './gen/reflectEnv';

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
  /** A parked car as scenery (no physics): interiors' garage lift, set dressing. */
  createStaticCar(scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, opts?: StaticCarOptions): ReturnType<typeof createStaticCar>;
  createTrafficRenderer(maxInstances: number): {
    /** lit: the CarLightPool after assign(), so cars holding a real light skip their ground pools. */
    setInstances(list: readonly TrafficInstance[], camera?: THREE.Vector3, lit?: { litHead: Set<string>; litRear: Set<string> }): void;
    /** Real-light requests for nearby traffic (feed to updateCarLights' extra list). */
    lightCandidates(list: readonly TrafficInstance[], camera: THREE.Vector3, radius?: number): LightCandidate[];
    /** Drop instances by sim view id at once (no dither-out): TrafficHandoff calls this on promote. */
    cut(ids: Iterable<number | string>): void;
    object: THREE.Object3D; dispose(): void; lastMs: number;
  };
  /** Registry: every VehicleClass resolves to >= 1 model; the variant seeds model choice, paint, dirt, dents. */
  resolve(vclass: VehicleClass, variant: number): { modelId: string; paint: string };
  /** Motorcycles, bicycles, the carrier trike (same driving contract; emits 'crash' for the rider ragdoll). */
  spawnBike(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, variant?: number): TwoWheeler;
  restoreBike(world: RAPIER.World, scene: THREE.Object3D, save: TwoWheelerSave): TwoWheeler;
  /** Build geometry ahead of time to avoid a hitch on first spawn. */
  preload(modelIds?: string[]): void;
}

/**
 * `renderer` (optional): with it, `ready` also preloads the compressed KTX2 texture tier through the engine's shared
 * loader (High/Ultra 2K, Medium 1K). Await `ready` before spawning the first car to get it.
 */
export function createVehicleFactory(opts: { quality: Quality; renderer?: THREE.Renderer }): VehicleFactory {
  const q = opts.quality;
  // ultra = the close-up tier: denser hero meshes (and the 2048² CC0 maps, picked by the first ultra material set)
  setHeroDensity(q === 'ultra' ? 2 : 1);
  return {
    models: [...MODELS.map((m) => ({ id: m.id, class: m.cls as string, displayName: m.displayName })), ...BIKES.map((b) => ({ id: b.id, class: b.cls as string, displayName: b.displayName }))],
    ready: Promise.all([loadDecalFonts(), opts.renderer ? preloadCompressedTextures(opts.renderer, q) : Promise.resolve(false)]).then(() => undefined),
    spawn(world, scene, modelId, pose, variant = 0, init) {
      const spec = MODEL_BY_ID.get(modelId);
      if (!spec) throw new Error(`unknown vehicle model "${modelId}"`);
      const v = variantOf(spec, variant);
      return new Vehicle(world, scene, getAsset(spec, v), v, pose, q, init);
    },
    restore(world, scene, save) {
      const spec = MODEL_BY_ID.get(save.modelId);
      if (!spec) throw new Error(`unknown vehicle model "${save.modelId}"`);
      const v = moddedVariant(spec, variantOf(spec, save.variant), save.upgrades);
      return new Vehicle(world, scene, getAsset(spec, v), v, { x: save.pose.x, y: save.pose.y, z: save.pose.z, yaw: 0 }, q, { save });
    },
    createVendorProps(world, scene) { return new VendorProps(world, scene, q); },
    createStreetProps(world, scene) { return new StreetProps(world, scene, q); },
    createStaticCar(scene, modelId, pose, opts = {}) { return createStaticCar(scene, modelId, pose, { quality: q, ...opts }); },
    createTrafficRenderer(max) { return new TrafficRenderer(max, q); },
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
    preload(ids) {
      for (const id of ids ?? MODELS.map((m) => m.id)) {
        const spec = MODEL_BY_ID.get(id)!;
        getAsset(spec, variantOf(spec, 0));
      }
    },
  };
}
export { TrafficHandoff, parseTrafficId, type DemotedVehicle, type HandoffOptions } from './handoff';
export { lookKey, distinctVariant } from './variety';
