import { sMid } from './gen/spec';
import { wearShape } from './wearShape';
import { MOD_BY_ID, withMod, moddedVariant, type ModDef } from './mods';
import { handlingScale, handlingVersion } from './handlingClasses';
import * as THREE from 'three/webgpu';
import RAPIER from './rapier';
import { G, groups } from '../shared/physicsGroups';
import { followStreet } from './gen/reflectEnv';
import { holdAsset, holdHero, releaseAsset, releaseHero, heroModelIfReady, requestHeroModel, variantOf, type HeroDetail, type ModelAsset, type Variant } from './assets';
import type { GeneratedModel } from './gen/body';
import { requestCavity } from './gen/cavity';
import { createMaterialSet, sharesMaterials, DENT_SLOTS, type MaterialSet, type Quality } from './gen/materials';
import { buildDecals, drawPlate, drawHornBadge } from './gen/decals';
import { bindTex, bindNum, linkObj, sharedBadgeMaterial, sharedPlateMaterial, sharedHolesMaterial, sharedShadowMaterial, sharedBeaconMaterial } from './gen/objTex';
import { VehiclePhysics, type DriveInput } from './physics';
import { Emitter } from './effects';
import { ZONES, type Zone, DMG_P } from './gen/morphs';
import { SLOTS, partialNormals, pw } from './gen/builder';
import { seesInside, PASSENGER, WHEEL_UP, CAR_FLOOR } from './gen/body';
import { FadeLOD } from './fadeLod';
import { OneMesh, VEH_ONE } from './oneMesh';
import { SignSheet, signsOf } from './signSheet';
import { DOOR_SWING, doorData, onDoor, type DoorData, type P3 } from './doors';
import { shardsFor } from './shards';
import { shadowBake, floorLift, groundPlane, shadowMaterial, headPoolGeometry, rearPoolGeometry, groundLightMats, groundLightLevel, streakMaterials, streakGeometry, wetAt, type LightCandidate, type Lightable } from './lighting';
import { CLASS_MODELS, PROPOSED_CLASS_MODELS } from './registry';
import {
  type TrimTier, type Condition, type Upgrade, type Components, type Security, type Trunk, type TrunkItem, type GlassPane,
  type VehicleSave, type EngineEventType, type FailureKind,
  effectivePhysics, conditionGrade, newComponents, plateFor, initialState, trunkCapacity, trunkAdd, trunkRemove, EngineSystems, tankLitres, TRIM,
} from './state';

const ZERO3 = new THREE.Vector3();
export type VehicleEventType = 'skid' | 'impact' | 'destroyed' | 'damage' | 'engine' | 'component' | 'theft' | 'carContact';
export interface SkidEvent { speed: number; wheels: { index: number; x: number; y: number; z: number; slip: number; locked: boolean; spinning: boolean }[] }
/** A car hit this one (emitted by the target, once per contact episode): feed to gameplay's g.carCollision. */
export interface CarContactEvent {
  attacker: string; attackerDriverId: string | null; target: string; targetDriverId: string | null;
  /** Where on the TARGET. */
  contact: 'rear_quarter' | 'rear' | 'side' | 'front';
  closing: number; angleDeg: number; targetSpeed: number; point: THREE.Vector3;
}
export interface ImpactEvent {
  vehicleId: string;
  speedChange: number; impulse: number; point: THREE.Vector3; normal: THREE.Vector3; zone: Zone; damage: number; other: RAPIER.Collider | null;
  /** Other vehicle in the collision (null for walls, posts, the ground). */
  otherVehicleId: string | null;
  /** Vehicle judged to have rammed (the one driving into the contact harder), or null. */
  attackerId: string | null;
  /** Driver ids (set by gameplay via vehicle.driverId), for crediting rams to characters. */
  attackerDriverId: string | null;
  closingSpeed: number;
  /** 1 = dents and scuffs (dv 2–5 m/s), 2 = crumple, cracked glass, sagging bumper, hood sprung (5–10), 3 = shattered glass, bumper off, hood bent open (>10). */
  severity: 1 | 2 | 3;
}
/** Impact severity step from the episode's speed change (m/s). */
export function impactSeverity(dv: number): 1 | 2 | 3 { return dv > 10 ? 3 : dv > 5 ? 2 : 1; }
export interface DamageEvent { damage: number; stage: DamageStage; zones: Record<Zone, number>; source: string | null }
export interface ComponentEvent { vehicleId: string; kind: 'glass' | 'tyre' | 'radiator' | 'engine' | 'fuelTank' | 'lamp' | 'part'; detail: string; source: string | null; point?: THREE.Vector3 }
export interface TheftEvent { vehicleId: string; kind: 'unlock' | 'slimJim' | 'windowSmash' | 'hotwire' | 'lock'; loud: boolean; position: THREE.Vector3 }
export interface EngineEvent { vehicleId: string; type: EngineEventType; temp: number }
export type DamageStage = 'intact' | 'dented' | 'battered' | 'smoking' | 'burning' | 'destroyed';
export type SeatId = 'driver' | 'passenger' | 'rearLeft' | 'rearRight';

/** A hit from gameplay (bullets, rams scripted by missions, fire). Point/normal in world space. */
export interface Hit {
  point: { x: number; y: number; z: number };
  normal?: { x: number; y: number; z: number };
  /** N·s for impacts; for bullets an energy-ish scale (default 1 = a .38 round). */
  impulse?: number;
  type: 'bullet' | 'impact' | 'fire';
  /** Who caused it (character or vehicle id). */
  source?: string | null;
}

export interface VehicleInit {
  id?: string;
  /** Restore a saved car exactly (see serialize()). */
  save?: VehicleSave;
  /** Start with the engine running (default true; parked traffic should pass false). */
  running?: boolean;
  /**
   * Shader warm-up only: the asset's damage morphs are not baked (nor held); call useMorphProxies() so the panels
   * draw with the morphed programs anyway. Never drive or damage such a car.
   */
  warm?: boolean;
}

/** LOD switch distances (m) per quality. */
const LOD_DIST: Record<Quality, [number, number]> = { low: [14, 70], medium: [28, 120], high: [40, 160], ultra: [60, 220] };

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
let nextId = 1;
/** pole: a narrow upright (half-width, m), the dent a vertical channel; flat: a wall face (local inward normal), the dent a broad flattened area. */
type DentShape = { pole: number } | { flat: [number, number, number] };
type DentOp = { x: number; y: number; z: number; amount: number; radius: number; seed: number; down?: boolean; shape?: DentShape };
/** What the car hit, from the other collider's shape: lamp posts, hydrants and bollards dent narrow, walls dent flat. */
export function obstacleShape(c: RAPIER.Collider | null | undefined): 'pole' | 'flat' | null {
  if (!c || vehicleOfCollider(c)) return null;
  const sh = c.shape as unknown as { halfExtents?: { x: number; y: number; z: number }; radius?: number; halfHeight?: number };
  if (sh.halfExtents) {
    const e = sh.halfExtents, rot = c.rotation(), yUp = Math.abs(1 - 2 * (rot.x * rot.x + rot.z * rot.z)) > 0.7;
    const hx = e.x, hz = yUp ? e.z : e.y, hy = yUp ? e.y : e.z;
    if (Math.min(hx, hz) < 0.3 && Math.max(hx, hz) < 0.4 && hy > 0.3) return 'pole';
    if (Math.max(hx, hz) > 1.2 && hy > 0.25) return 'flat';
    return null;
  }
  if (sh.radius !== undefined && sh.radius < 0.35 && (sh.halfHeight ?? 0) > 0.2) return 'pole';
  // the city's collision is one trimesh: its building faces and kerbs dent like a wall (the dent
  // code checks the contact normal is horizontal)
  if (c.shapeType() === RAPIER.ShapeType.TriMesh) return 'flat';
  return null;
}
function poleHalfWidth(c: RAPIER.Collider): number {
  const sh = c.shape as unknown as { halfExtents?: { x: number; z: number }; radius?: number };
  return sh.halfExtents ? Math.min(sh.halfExtents.x, sh.halfExtents.z) : sh.radius ?? 0.1;
}
type DentMoved = { body: number[]; hood: number[]; extra: Map<string, number[]> };
/** Cars allowed to be mid-deformation at once, per quality (others queue). */
const DEFORM_SLOTS: Record<Quality, number> = { low: 1, medium: 2, high: 3, ultra: 3 };
const deforming = new Set<Vehicle>();
function vclassOf(modelId: string): string {
  for (const [c, opts] of [...Object.entries(CLASS_MODELS), ...Object.entries(PROPOSED_CLASS_MODELS)]) if (opts.some(([id]) => id === modelId)) return c;
  return 'sedan';
}
/** Collider handle -> vehicle, for attributing rams. */
const OWNER = new Map<number, Vehicle>();
export function vehicleOfCollider(c: RAPIER.Collider | null | undefined): Vehicle | null { return c ? OWNER.get(c.handle) ?? null : null; }

const MAX_HOLES = 48;
const MAX_SCUFFS = 64;
let scuffMat: THREE.MeshStandardNodeMaterial | null = null;
/** Scuffs: grey-white scratch streaks and a dark rubber smear, drawn once on a canvas (shared). */
/** One fire light per scene, in it from the start (intensity 0): the nearest burning car borrows it. */
const FIRE_HOSTS = new WeakMap<THREE.Object3D, { light: THREE.PointLight; owner: Vehicle | null }>();
const _fireP = new THREE.Vector3();
export function addFireLight(scene: THREE.Object3D) {
  if (FIRE_HOSTS.has(scene)) return;
  const light = new THREE.PointLight(0xff7a2a, 0, 12, 2);
  light.name = 'vehicle-fire-light';
  scene.add(light);
  FIRE_HOSTS.set(scene, { light, owner: null });
}

function scuffMaterial() {
  if (scuffMat) return scuffMat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 96);
  for (let i = 0; i < 26; i++) {
    const y = 20 + Math.random() * 56, x0 = Math.random() * 60, x1 = 180 + Math.random() * 76;
    g.strokeStyle = i % 5 === 0 ? 'rgba(25,22,20,0.55)' : `rgba(210,206,198,${0.25 + Math.random() * 0.45})`;
    g.lineWidth = i % 5 === 0 ? 5 + Math.random() * 6 : 0.8 + Math.random() * 1.8;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + (Math.random() - 0.5) * 10); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  scuffMat = new THREE.MeshStandardNodeMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  scuffMat.userData.pinBuilds = true; // one for every car: built in the warm-up, kept (not again at the first scrape in play)
  return scuffMat;
}
const smoothstep01 = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/**
 * A dentable copy of a shared part: its own position/normal, every other attribute (uv, the damage zone targets)
 * shared. Dents never touch the zone targets, so the copy costs only the two arrays it changes.
 */
function dentCopy(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const c = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) c.setAttribute(n, n === 'position' || n === 'normal' ? (a as THREE.BufferAttribute).clone() : a);
  c.setIndex(g.index);
  for (const gr of g.groups) c.addGroup(gr.start, gr.count, gr.materialIndex);
  if (g.boundingBox) c.boundingBox = g.boundingBox.clone();
  if (g.boundingSphere) c.boundingSphere = g.boundingSphere.clone();
  return c;
}

/** How many cars besides the player get the hero mesh, per quality (phones: the player only). */
/** Render objects a hero-swap stand-in batch switches on per call (a multi-material mesh counts one per group). */
const HERO_STAGE_BUDGET = 2;
export const HERO_RING: Record<Quality, number> = { low: 0, medium: 1, high: 3, ultra: 5 };
const streetSun = new WeakMap<THREE.Object3D, THREE.DirectionalLight>();
const STREET_RAYS = groups(0xffff, G.WORLD);
let streetRay: RAPIER.Ray | null = null;
/** The reflections follow the street the camera is in (gen/reflectEnv followStreet), read off the city's collision. */
function streetReflections(car: Vehicle, cam: THREE.Vector3) {
  if (car.quality !== 'high' && car.quality !== 'ultra') return;
  const world = car.physics.world, ray = (streetRay ??= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }));
  let sun = streetSun.get(car.scene) ?? null;
  if (!sun) { car.scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && l.intensity > (sun?.intensity ?? 0)) sun = l; }); if (sun) streetSun.set(car.scene, sun); }
  followStreet((ox, oy, oz, dx, dy, dz, max) => {
    ray.origin.x = ox; ray.origin.y = oy; ray.origin.z = oz; ray.dir.x = dx; ray.dir.y = dy; ray.dir.z = dz;
    const h = world.castRayAndGetNormal(ray, max, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, STREET_RAYS);
    return h ? { d: h.timeOfImpact, nx: h.normal.x, ny: h.normal.y, nz: h.normal.z } : null;
  }, cam, sun);
}
/** `?vehstep=0`: hero meshes at full density out to 30 m, as before the distance steps. */
const HERO_STEP = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehstep') !== '0'; } catch { return true; } })();
/**
 * The hero mesh a car wants at `d` metres from the camera, with hysteresis on what it has. Measured on the reference
 * taxi (Ultra, 16 px block p99 dE76): full to standard density 2.3 at 6 m; hero to LOD0 4.3 at 14 m.
 */
export function heroStep(d: number, has: HeroDetail | null): HeroDetail | null {
  if (d < (has === 'near' ? 7 : 6)) return 'near';
  return d < (has ? 17 : 15) ? 'mid' : null;
}
/**
 * Give the hero mesh to the player car (priority via isPlayer) and the nearest `n` others within
 * 30 m, with hysteresis (a car leaves the ring past 38 m or when it drops two places).
 */
export function updateHeroRing(cars: readonly Vehicle[], cam: THREE.Vector3, n: number) {
  if (cars.length) streetReflections(cars[0], cam);
  // hero meshes come from a worker (setHero returns false until ready); swapping one costs a
  // geometry upload, so promote at most one car per call
  let budget = 1;
  const ranked = cars.filter((c) => !c.isPlayer).map((c) => ({ c, d: c.object.position.distanceTo(cam) })).sort((a, b) => a.d - b.d);
  if (HERO_STEP) {
    // the player's car and the nearest n, by distance: full mesh beside the camera, standard density to ~15 m, LOD0 beyond
    const player = cars.filter((c) => c.isPlayer).map((c) => ({ c, d: c.object.position.distanceTo(cam) }));
    [...player, ...ranked].forEach(({ c, d }, i) => {
      const rank = i - player.length;
      const want = rank >= (c.isHero ? n + 1 : n) ? null : heroStep(d, c.isHero ? c.heroDetail : null);
      if (!want) { if (c.isHero || c.heroStaging) c.setHero(false); return; }
      if (c.isHero && c.heroDetail === want) return;
      if (budget > 0 && (c.setHero(true, false, want) || c.heroStaging)) budget--;
    });
    return;
  }
  for (const c of cars) if (c.isPlayer && !c.isHero && budget > 0 && (c.setHero(true) || c.heroStaging)) budget--;
  ranked.forEach(({ c, d }, i) => {
    if (c.isHero) { if (d > 38 || i >= n + 1) c.setHero(false); }
    else if (d < 30 && i < n && budget > 0 && (c.setHero(true) || c.heroStaging)) budget--;
    else if (c.heroStaging && !(d < 30 && i < n)) c.setHero(false);
  });
}

/**
 * One drivable vehicle: generated mesh + raycast physics + damage + per-instance state.
 * Implements the engine contract in docs/briefs/VEHICLES_BRIEF.md and the vehicles parts of
 * CORE_SYSTEMS §5–6 and HOMES_AND_CARS §2 (gameplay branch).
 */
export class Vehicle implements Lightable {
  readonly id: string;
  readonly object = new THREE.Group();
  readonly physics: VehiclePhysics;
  readonly mats: MaterialSet;
  readonly modelId: string;
  /** Zone damage 0..1 (drives the morph targets). */
  readonly zones: Record<Zone, number> = { front: 0, rear: 0, left: 0, right: 0 };
  damage = 0;
  stage: DamageStage = 'intact';
  /** Last physics step cost (ms), for the budget readout. */
  stepMs = 0;

  // ---- per-instance state (persisted)
  trim: TrimTier;
  condition: Condition;
  upgrades: Upgrade[] = [];
  readonly components: Components;
  readonly security: Security;
  readonly trunk: Trunk;
  readonly engine: EngineSystems;
  plate: string;
  paint: number | null = null;
  /** Character currently driving (set by gameplay), credited in impact events. */
  driverId: string | null = null;
  /** Start the engine automatically when the driver presses the throttle (if keys or hot-wired). */
  autoStart = true;
  /** Missions: suppress random failures during scripted moments (0 = never fail on its own). */
  set failureRate(v: number) { this.engine.failureRate = v; }
  get failureRate() { return this.engine.failureRate; }

  private listeners = new Map<VehicleEventType, Set<(e: unknown) => void>>();
  private bodyMesh: THREE.Mesh;
  private hoodPivot: THREE.Group | null = null;
  private hoodAngle = 0;
  /** Draws the detailed car's parts as one mesh (null with `?vehone=0`). */
  private one: OneMesh | null = null;
  private one1: OneMesh | null = null;
  private signs: SignSheet | null = null;
  private wheelObjs: { lod: THREE.LOD; pivot: THREE.Object3D; spin: THREE.Object3D }[] = [];
  private beaconMat: THREE.MeshStandardNodeMaterial | null = null;
  private beaconMesh: THREE.Mesh | null = null;
  private beaconLocal: THREE.Vector3 | null = null;
  private candBeacon = { pos: new THREE.Vector3(), color: 0xff2010, angle: 0 };
  private streaks: THREE.Mesh[] = [];
  private decals: ReturnType<typeof buildDecals>;
  private plateMeshes: THREE.Mesh[] = [];
  private plateTex: THREE.CanvasTexture | null = null;
  private plateMat: THREE.Material | null = null;
  /** Decals, plates, badge, holes, beacon and contact shadow draw with gen/objTex's shared materials (share tiers). */
  private sharedOneOffs: boolean;
  private holes: THREE.InstancedMesh;
  private holeN = 0;
  private smoke: Emitter; private fire: Emitter; private sparks: Emitter; private fireLight: THREE.PointLight | null = null;
  private burnT = 0; private fireHeat = 0;
  private episode = { dv: 0, applied: 0, quiet: 1, emitted: false, carReported: false, front0: 0, ev: null as Omit<ImpactEvent, 'speedChange' | 'severity' | 'damage'> | null };
  private contact = { impulse: 0, point: new THREE.Vector3(), normal: new THREE.Vector3(), other: null as RAPIER.Collider | null, veh: { impulse: 0, other: null as RAPIER.Collider | null, point: new THREE.Vector3(), normal: new THREE.Vector3() } };
  private lights = { head: false, hazard: false, beacon: false, dome: false, roof: true, offDuty: false };
  private candDome: { pos: THREE.Vector3; scale?: number } = { pos: new THREE.Vector3() };
  private candDash = { pos: new THREE.Vector3() };
  private domeLocal: THREE.Vector3 | null = null;
  private brakeOverride: boolean | null = null;
  private t = 0;
  private lod: THREE.LOD;
  private weather = { wet: 0, rainMinutes: 999 };
  private crankCooldown = 0;
  private lastSource: string | null = null;
  /** drawn or not, its shadow and the light it throws on the road with it: they lie in a group of their own, and stayed where a hidden car stood (M25's film) */
  setDrawn(on: boolean) { this.object.visible = on; this.ground.visible = on; }
  // ---- ground: contact shadow + cheap light pools, laid on the road under the wheels
  private ground = new THREE.Group();
  private shadowMesh: THREE.Mesh;
  private shadowMat: THREE.MeshBasicNodeMaterial | null;
  private headPool: THREE.Mesh;
  private rearPool: THREE.Mesh;
  private groundY = 0; private rideH = -1;
  private real = { head: false, rear: false };
  private cand: LightCandidate = { key: '', head: null, rear: null, dist2: 0 };
  private candHead = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  private candRear = { pos: new THREE.Vector3(), brake: false, reverse: false };
  // ---- local dents (copy-on-write clone of the shared body geometry)
  /** Dented copies: body, hood, and the doors and deck lid (all authored in body space). */
  private dentGeo: { body: THREE.BufferGeometry; hood: THREE.BufferGeometry | null; extra: Map<string, THREE.BufferGeometry> } | null = null;
  private dentCooldown = 0;
  private disposed = false;
  private cavUnsub: (() => void) | null = null;
  /** Broad-crumple discount per zone from pole hits (see the contact handler). */
  private poleRelief: Record<Zone, number> = { front: 0, rear: 0, left: 0, right: 0 };
  private pendingDent: { p: THREE.Vector3; amount: number; kind: 'pole' | 'flat' | null; w: number; n: THREE.Vector3; axis?: THREE.Vector3 } | null = null;

  constructor(world: RAPIER.World, readonly scene: THREE.Object3D, readonly asset: ModelAsset, readonly variant: Variant, pose: { x: number; y: number; z: number; yaw: number }, readonly quality: Quality, init: VehicleInit = {}) {
    const spec = asset.spec;
    this.holdsAsset = !init.warm;
    if (this.holdsAsset) holdAsset(asset); // physics cars can be damaged: their panels get the zone morphs (baked once per asset, freed with the last car)
    const save = init.save;
    this.id = save?.id ?? init.id ?? `veh${nextId++}`;
    this.modelId = spec.id;
    this.object.name = `vehicle:${spec.id}`;
    const st = initialState(spec, variant.seed);
    this.trim = save?.trim ?? st.trim;
    this.condition = save ? { ...save.condition } : st.condition;
    this.upgrades = save ? [...save.upgrades] : [];
    this.plate = save?.plate ?? st.plate;
    this.security = save ? { ...save.security } : st.security;
    this.trunk = save ? { capacity: save.trunk.capacity, items: save.trunk.items.map((i) => ({ ...i, meta: i.meta ? { ...i.meta } : undefined })) } : { capacity: trunkCapacity(spec), items: [] };
    this.components = save ? structuredClone(save.components) : newComponents(asset.lod0.wheels.length);
    this.engine = new EngineSystems(this.condition, { tankL: tankLitres(spec), fuel: st.fuel, cooling: TRIM[this.trim].cooling * (this.upgrades.includes('policeEngine') ? 1.2 : 1), seed: variant.seed * 31 + 7 });
    this.engine.on((type, info) => this.emit('engine', { vehicleId: this.id, type, temp: info?.temp ?? this.engine.temp } satisfies EngineEvent));

    const cabGlass = seesInside(spec);
    const SEATS = [0x5a4632, 0x6a1e1e, 0x1f2a44, 0x2a2a2a, 0x8a7350, 0x3a4a2a];
    this.sharedOneOffs = sharesMaterials(quality);
    this.mats = createMaterialSet(quality, {
      paint: save?.paint ?? variant.paint, paint2: spec.paint2, roof: spec.roofColor ?? 'paint', metallic: variant.metallic, vinyl: variant.vinylColor, dirt: save?.dirt ?? variant.dirt,
      seat: variant.interior ?? SEATS[variant.seed % SEATS.length], interior: shade(variant.interior ?? SEATS[variant.seed % SEATS.length], 0.55), seeThroughGlass: cabGlass,
      wear: { age: variant.wear.age, rust: variant.wear.rust, shape: wearShape(asset.lod0, spec), seed: variant.seed },
      cabin: cabGlass ? { driver: spec.seats.driver, belt: spec.beltY, floor: spec.sillY + CAR_FLOOR, heavy: spec.cls === 'taxi' ? 1 : spec.cls === 'police' ? 0.8 : 0.3, partZ: spec.cls === 'taxi' ? spec.seats.driver[2] + 0.34 : undefined } : undefined,
      share: true, // cars of one material structure draw with one set (no node builds for a new car): see bind below
    });
    this.mats.bind(this.object); // every mesh under the car root draws with this car's values
    // dome lamp position (cabin cars): under the roof, between the pillars
    if (cabGlass) this.domeLocal = new THREE.Vector3(0, spec.gh.roofY - 0.12, (spec.gh.sA1 + spec.gh.sC1) / 2 - sMid(spec));
    // distant LODs have no cabin: they keep opaque glass
    const opaque = this.mats.array.map((mt, i) => (SLOTS[i].startsWith('glass') ? this.mats.bySlot.glass : mt));
    if (save?.paint != null) this.paint = save.paint;
    const g0 = asset.lod0, g1 = asset.lod1;
    // ---- LOD0
    const lod0 = new THREE.Group();
    this.bodyMesh = new THREE.Mesh(g0.body, this.mats.array);
    this.bodyMesh.castShadow = true; this.bodyMesh.receiveShadow = true;
    this.bodyMesh.updateMorphTargets();
    lod0.add(this.bodyMesh);
    if (g0.hood) {
      this.hoodPivot = new THREE.Group();
      this.hoodPivot.position.set(...g0.hoodPivot);
      const hm = new THREE.Mesh(g0.hood, this.mats.array);
      hm.position.set(-g0.hoodPivot[0], -g0.hoodPivot[1], -g0.hoodPivot[2]);
      hm.castShadow = true; hm.updateMorphTargets();
      this.hoodPivot.add(hm);
      this.parts.hood = { mesh: hm, holder: this.hoodPivot, body: null, sag: 0 };
      lod0.add(this.hoodPivot);
    }
    for (const [name, geo] of [['bumperF', g0.bumperF], ['bumperR', g0.bumperR]] as const) {
      if (!geo) continue;
      const holder = new THREE.Group();
      const mesh = new THREE.Mesh(geo, this.mats.array);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.updateMorphTargets();
      holder.add(mesh); lod0.add(holder);
      this.parts[name] = { mesh, holder, body: null, sag: 0 };
    }
    if (g0.trunkLid) {
      const tl = g0.trunkLid;
      const pivot = new THREE.Group();
      pivot.position.set(...tl.hinge);
      const mesh = new THREE.Mesh(tl.geo, this.mats.array);
      mesh.position.set(-tl.hinge[0], -tl.hinge[1], -tl.hinge[2]);
      mesh.castShadow = true; mesh.updateMorphTargets();
      pivot.add(mesh); lod0.add(pivot);
      this.parts.trunk = { mesh, holder: pivot, body: null, sag: 0 };
      this.lid = { pivot, angle: 0, vel: 0, target: 0 };
    }
    // scuff marks (fender-benders): instanced canvas streaks in body space
    this.scuffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.14), scuffMaterial(), MAX_SCUFFS);
    this.scuffs.count = 0; this.scuffs.frustumCulled = false;
    lod0.add(this.scuffs);
    if (g0.steering) {
      const st = g0.steering;
      this.steerPivot = new THREE.Group();
      this.steerPivot.position.set(...st.centre);
      this.steerAxis.set(...st.axis);
      this.steerMesh = new THREE.Mesh(st.geo, this.mats.array);
      this.steerMesh.position.set(-st.centre[0], -st.centre[1], -st.centre[2]);
      this.steerPivot.add(this.steerMesh); lod0.add(this.steerPivot);
      // the maker's emblem on the horn pad (turns with the wheel)
      const maker = spec.displayName.split(' ')[0];
      const bt = new THREE.CanvasTexture(drawHornBadge(maker)); bt.colorSpace = THREE.SRGBColorSpace;
      const bm = this.sharedOneOffs ? sharedBadgeMaterial() : new THREE.MeshStandardNodeMaterial({ map: bt, roughness: 0.35, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.044, 32), bm);
      if (this.sharedOneOffs) bindTex(badge, bt);
      const ax = new THREE.Vector3(...st.axis).normalize();
      badge.position.copy(ax).multiplyScalar(0.0165);
      badge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ax);
      this.steerPivot.add(badge);
      this.hornBadge = { tex: bt, mat: this.sharedOneOffs ? null : bm, geo: badge.geometry };
    }
    g0.doors.forEach((d, i) => {
      const pivot = new THREE.Group();
      pivot.position.set(...d.hinge);
      const mesh = new THREE.Mesh(d.geo, this.mats.array);
      mesh.position.set(-d.hinge[0], -d.hinge[1], -d.hinge[2]);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.updateMorphTargets();
      pivot.add(mesh); lod0.add(pivot);
      const name = `door${i}`;
      this.parts[name] = { mesh, holder: pivot, body: null, sag: 0 };
      this.doors.push({ name, side: d.side, z0: d.z0, z1: d.z1, pivot, angle: 0, vel: 0, target: 0 });
    });
    this.applyModVisuals();
    // ---- wear: a mismatched replacement panel (primer or another car's colour) and old dings
    const mm = variant.wear.mismatch;
    if (mm && save?.paint == null) {
      const target = mm.part === 'hood' ? this.parts.hood : mm.part === 'trunk' ? this.parts.trunk : this.doors.length ? this.parts[this.doors[mm.door % this.doors.length].name] : undefined;
      if (target) {
        const pi = SLOTS.indexOf('paint');
        const arr = this.mats.array.slice(); arr[pi] = this.mats.extraPaint(mm.color);
        target.mesh.material = arr;
        this.mismatchPart = target.mesh;
      }
    }
    if (!save) {
      const g = asset.lod0;
      for (let k = 0; k < variant.wear.dents; k++) {
        const h = (variant.seed * 7919 + k * 104729) >>> 0, f = (n: number) => ((h >>> n) % 1000) / 1000;
        const side = f(0) < 0.5 ? -1 : 1;
        const z = g.minZ + 0.5 + f(3) * (g.maxZ - g.minZ - 1.0);
        const y = spec.sillY + 0.05 + f(6) * Math.max(0.1, spec.beltY - spec.sillY - 0.1);
        this.dentLog.push({ x: side * g.halfW, y, z, amount: 0.012 + f(9) * 0.025, radius: 0.16 + f(12) * 0.14, seed: variant.seed * 13.1 + k * 3.3 });
      }
      for (const d of this.dentLog) this.applyDent(d);
    }
    this.decals = buildDecals(g0.decals, variant.seed, spec.cls === 'bus' ? 'bus' : spec.cls === 'garbage' || spec.cls === 'ladder' ? spec.cls : 'other', this.sharedOneOffs, quality === 'high' || quality === 'ultra', save?.paint ?? variant.paint);
    lod0.add(this.decals.group);
    // LOD1 shares the decal meshes (liveries, cab roundels, stripes): no livery pop at the swap
    const decals1 = new THREE.Group();
    for (const dm of this.decals.group.children) { const c = dm.clone(); linkObj(c, dm); decals1.add(c); }
    // lettering painted on a door (cab roundels, fare cards) rides on that door when it opens
    for (const dm of [...this.decals.group.children]) {
      const p = dm.position;
      const door = this.doors.find((d) => Math.sign(p.x) === d.side && p.z > d.z0 + 0.02 && p.z < d.z1 - 0.02 && p.y > spec.sillY - 0.05 && p.y < spec.beltY + 0.02);
      if (door) door.pivot.attach(dm);
    }
    if (g0.beacon) {
      g0.beacon.computeBoundingBox();
      const bb = g0.beacon.boundingBox!;
      this.beaconLocal = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y + 0.05, (bb.min.z + bb.max.z) / 2);
      const bmat = this.sharedOneOffs ? sharedBeaconMaterial() : (this.beaconMat = new THREE.MeshStandardNodeMaterial({ color: 0x8a0e0a, emissive: 0xff2010, emissiveIntensity: 0.1, roughness: 0.2 }));
      const arr = this.mats.array.map((m) => (m === this.mats.bySlot.taillamp ? bmat : m));
      this.beaconMesh = new THREE.Mesh(g0.beacon, arr);
      lod0.add(this.beaconMesh);
    }
    // plates (visible, swappable)
    {
      const commercial = !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(spec.cls);
      this.plateTex = new THREE.CanvasTexture(drawPlate(this.plate, { commercial }));
      this.plateTex.colorSpace = THREE.SRGBColorSpace; this.plateTex.anisotropy = 4;
      const pm = this.sharedOneOffs ? sharedPlateMaterial() : new THREE.MeshStandardNodeMaterial({ map: this.plateTex, roughness: 0.45, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      if (!this.sharedOneOffs) this.plateMat = pm;
      for (const p of g0.plates) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.305, 0.152), pm);
        m.position.set(...p.pos);
        m.lookAt(p.pos[0] + p.normal[0], p.pos[1] + p.normal[1], p.pos[2] + p.normal[2]);
        m.name = 'plate';
        if (this.sharedOneOffs) bindTex(m, this.plateTex);
        (p.pos[2] < 0 && this.parts.bumperF ? this.parts.bumperF.holder : lod0).add(m); this.plateMeshes.push(m); // the front one is bolted to the bumper
        m.userData.rest = m.position.clone();
      }
    }
    // bullet holes (instanced dark discs in body space)
    this.holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.012, 6), this.sharedOneOffs ? sharedHolesMaterial() : new THREE.MeshBasicNodeMaterial({ color: 0x0c0a09, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), MAX_HOLES);
    this.holes.count = 0; this.holes.frustumCulled = false; this.holes.visible = false;
    lod0.add(this.holes);
    // ---- LOD1 / LOD2
    const lod1 = new THREE.Mesh(g1.body, opaque);
    lod1.castShadow = true;
    if (g1.beacon) lod1.add(new THREE.Mesh(g1.beacon, this.mats.array));
    lod1.add(decals1);
    const lod2 = new THREE.Mesh(asset.lod2, opaque);
    const [d1, d2] = LOD_DIST[quality];
    this.lod = new FadeLOD();
    this.lod.addLevel(lod0, 0); this.lod.addLevel(lod1, d1); this.lod.addLevel(lod2, d2);
    this.object.add(this.lod);

    // ---- ground contact shadow + light pools
    {
      const fp = { halfW: g0.halfW, minZ: g0.minZ, maxZ: g0.maxZ, wheels: g0.wheels.map((w) => ({ x: w.x, z: w.z, r: w.r, w: w.dual ? spec.tireW * 2 + 0.04 : spec.tireW })), lift: floorLift(spec) };
      const bake = shadowBake(spec.id, fp);
      this.shadowMat = this.sharedOneOffs ? null : shadowMaterial(bake.tex);
      this.shadowMesh = new THREE.Mesh(groundPlane(bake.w, bake.l, bake.cz), this.shadowMat ?? sharedShadowMaterial());
      if (this.sharedOneOffs) bindTex(this.shadowMesh, bake.tex);
      this.shadowMesh.renderOrder = -1; this.shadowMesh.name = 'contact-shadow';
      const gm = groundLightMats();
      this.headPool = new THREE.Mesh(headPoolGeometry(g0.minZ, g0.halfW), gm.head);
      this.rearPool = new THREE.Mesh(rearPoolGeometry(g0.maxZ, g0.halfW), gm.tail);
      this.headPool.visible = this.rearPool.visible = false;
      this.ground.name = 'vehicle-ground';
      this.ground.add(this.shadowMesh, this.headPool, this.rearPool);
      scene.add(this.ground);
      this.cand.key = this.id;
    }

    // ---- physics (before wheels: wheel pivots follow the suspension state)
    this.physics = new VehiclePhysics(world, spec, g0, pose, effectivePhysics(spec.physics, this.trim, this.condition, this.upgrades, handlingScale(spec.id)));
    for (const c of this.physics.colliders) OWNER.set(c.handle, this);

    // ---- wheels: pivot (position, steer, flat squash) -> spin -> LOD
    for (const w of g0.wheels) {
      const pivot = new THREE.Object3D();
      const spin = new THREE.Object3D();
      const mk = (geo: THREE.BufferGeometry) => {
        const grp = new THREE.Group();
        const offs = w.dual ? [-(spec.tireW / 2 + 0.02), spec.tireW / 2 + 0.02] : [0];
        for (const o of offs) {
          const m = new THREE.Mesh(geo, this.mats.wheelArray);
          m.position.x = o * w.side;
          m.castShadow = true;
          grp.add(m);
        }
        return grp;
      };
      const wl = new FadeLOD();
      wl.addLevel(mk(w.side > 0 ? g0.wheelR : g0.wheelL), 0);
      wl.addLevel(mk(w.side > 0 ? g1.wheelR : g1.wheelL), d1);
      wl.addLevel(new THREE.Object3D(), d2);
      spin.add(wl); pivot.add(spin);
      pivot.position.set(w.x, w.y, w.z);
      this.object.add(pivot);
      this.wheelObjs.push({ lod: wl, pivot, spin });
    }

    // ---- one mesh for the detailed car (oneMesh.ts): the part meshes above stop drawing, their state still rules
    if (VEH_ONE) {
      const parts = new Map<string, THREE.Mesh>([['body', this.bodyMesh]]);
      for (const [n, p] of Object.entries(this.parts)) if (p) parts.set(n, p.mesh);
      if (this.steerMesh) parts.set('steering', this.steerMesh);
      this.wheelObjs.forEach((o, i) => { (o.lod as FadeLOD).anchor = this.lod; o.lod.levels[0].object.children.forEach((m, k) => parts.set(`wheel${i}.${k}`, m as THREE.Mesh)); });
      this.one = new OneMesh(this.object, lod0, parts, this.mats.joined);
      this.one.setZones(this.dmgW);
      this.one.setModel(g0);
      this.one.setPanel(this.mismatchPart);
      if (this.sharedOneOffs) this.signs = SignSheet.make(this.object, [lod0, lod1], signsOf(this.object));
      if (this.signs) decals1.removeFromParent(); // the sheet serves both levels
      // LOD1: the same, with its opaque glass
      const parts1 = new Map<string, THREE.Mesh>([['body', lod1]]);
      this.wheelObjs.forEach((o, i) => o.lod.levels[1].object.children.forEach((m, k) => parts1.set(`wheel${i}.${k}`, m as THREE.Mesh)));
      const J = this.mats.joined, gi = SLOTS.indexOf('glass');
      this.one1 = new OneMesh(this.object, lod1, parts1, this.mats.joinedFar ?? { ...J, bins: J.bins.map((b, i) => (SLOTS[i % SLOTS.length].startsWith('glass') ? J.bins[gi] : b)) });
      this.one1.setModel(g1); this.one1.mesh.name = 'car-lod1';
    }

    // ---- effects in world space
    this.smoke = new Emitter(scene, 'smoke', 30);
    this.fire = new Emitter(scene, 'fire', 24);
    this.sparks = new Emitter(scene, 'spark', 40);
    scene.add(this.object);

    // ---- restore / initial engine state
    if (save) this.applySave(save);
    else if (init.running !== false) { this.engine.running = true; this.engine.temp = 85; }
    this.refreshDamage(true);
    this.sync();
  }

  get body() { return this.physics.body; }
  get speed() { return this.physics.speed; }
  /** Engine rpm, 0..1 load, gear (-1 = reverse): for the audio workstream. */
  get rpm() { return this.physics.rpm; }
  get load() { return this.physics.load; }
  get gear() { return this.physics.reverse ? -1 : this.physics.gear; }
  get mileage() { return this.condition.mileage; }
  /** Shared 0–4 condition grade (derelict, worn, lived-in, kept, pristine). */
  get grade() { return conditionGrade(this.condition, this.damage); }
  get fuel() { return this.engine.fuel; }
  get temperature() { return this.engine.temp; }
  get engineRunning() { return this.engine.running; }

  /** Park: no creep, wheels held (call when the driver gets out with the engine running). */
  setParked(p: boolean) { this.physics.parked = p; }
  /**
   * Integration check: what is acting on this car right now. Lists every collider touching the
   * chassis (with its collision groups and whether it is a vehicle), the wheel states, and the
   * drivetrain modifiers. A car that accelerates slowly is usually being held by something
   * here (a character capsule left inside it, a kerb under the sills).
   */
  diagnose() {
    const ph = this.physics, world = ph.world;
    // real touching contacts only (contactPairsWith also lists pairs whose bounding boxes merely overlap,
    // which a chunk-sized trimesh always does)
    const contacts: { handle: number; membership: string; filter: string; isVehicle: boolean; fixed: boolean; points: number; depth: number; normal: number[]; y: number }[] = [];
    for (const c of ph.colliders) world.contactPairsWith(c, (o) => {
      world.contactPair(c, o, (m, flipped) => {
        const n = m.numContacts();
        if (!n) return;
        let depth = 0, y = 0;
        for (let i = 0; i < n; i++) { depth = Math.max(depth, -m.contactDist(i)); const p = m.localContactPoint1(i); if (p) y += p.y / n; }
        const nn = m.normal();
        const g = o.collisionGroups();
        contacts.push({ handle: o.handle, membership: '0x' + (g >>> 16).toString(16), filter: '0x' + (g & 0xffff).toString(16), isVehicle: !!vehicleOfCollider(o), fixed: o.parent()?.isFixed() ?? true,
          points: n, depth: +depth.toFixed(3), normal: [nn.x, nn.y, nn.z].map((x) => +((flipped ? -1 : 1) * x).toFixed(2)), y: +y.toFixed(2) });
      });
    });
    const t = ph.body.translation();
    return {
      id: this.id, model: this.modelId, mass: ph.mass, speed: ph.speed, rpm: ph.rpm, gear: ph.gear, reverse: ph.reverse, parked: ph.parked,
      bodyY: +t.y.toFixed(3), input: { ...ph.input }, power: ph.power, mods: { ...ph.mods },
      engine: { running: this.engine.running, power: this.engine.power, flooded: this.engine.flooded, temp: this.engine.temp, fuel: this.engine.fuel },
      wheels: ph.wheels.map((w) => ({
        contact: w.contact, len: +w.len.toFixed(3), load: Math.round(w.load), slip: +w.slip.toFixed(2), locked: w.locked, flat: w.flat,
        hitY: +w.point.y.toFixed(3), hitNormal: [w.normal.x, w.normal.y, w.normal.z].map((x) => +x.toFixed(2)), hitCollider: w.ground?.handle ?? null,
      })),
      chassisContacts: contacts,
    };
  }
  /**
   * Steering-wheel pose for character hand IK, in world space: rim centre, column axis (pointing at
   * the driver), the wheel's up (12 o'clock at straight-ahead), rim radius, the rim's current turn
   * (radians, same sign as the steer input, ~14:1 ratio) and the two grip points (10 and 2 o'clock,
   * turned with it). The modelled rim turns by the same amount, so hands stay on it.
   * Matches the modelled wheel in passenger cars; trucks and buses use the same layout from their seat.
   */
  steeringWheelPose() {
    const sp = this.asset.spec, d = sp.seats.driver;
    const passenger = ['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(sp.cls);
    const local = passenger ? new THREE.Vector3(d[0], sp.beltY + WHEEL_UP, d[2] - 0.42) : new THREE.Vector3(d[0], d[1] + 0.32, d[2] - 0.45);
    const tilt = passenger ? -0.45 : -0.75; // buses and trucks: a flatter, bus-style wheel
    const qTilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
    const axisL = new THREE.Vector3(0, 0, 1).applyQuaternion(qTilt), upL = new THREE.Vector3(0, 1, 0).applyQuaternion(qTilt);
    const front = this.physics.wheels.filter((w) => w.front);
    const roadSteer = front.length ? front.reduce((a, w) => a + w.steer, 0) / front.length : 0;
    const turn = roadSteer * 14;
    const radius = passenger ? 0.19 : 0.24;
    this.object.updateMatrixWorld();
    const q = this.object.getWorldQuaternion(new THREE.Quaternion());
    const centre = this.object.localToWorld(local.clone());
    const axis = axisL.clone().applyQuaternion(q), up = upL.clone().applyQuaternion(q);
    const grip = (clock: number) => { // clock angle from 12 o'clock, clockwise as seen by the driver
      const a = clock + turn;
      const right = new THREE.Vector3().crossVectors(up, axis).normalize(); // driver's right (+x: the car faces -z)
      return centre.clone().addScaledVector(up, Math.cos(a) * radius).addScaledVector(right, Math.sin(a) * radius);
    };
    return { centre, axis, up, radius, turn, leftGrip: grip(-Math.PI / 3), rightGrip: grip(Math.PI / 3) };
  }
  /** Steering geometry for the driver assist. */
  get handling() { return { wheelbase: this.asset.spec.wheelbase, maxSteer: this.physics.p.maxSteer }; }

  setInput(i: DriveInput) {
    const inp = this.physics.input;
    inp.throttle = i.throttle; inp.brake = i.brake; inp.steer = i.steer; inp.handbrake = i.handbrake; inp.steerExtra = i.steerExtra ?? 0;
  }

  on(type: VehicleEventType, cb: (e: unknown) => void) {
    let s = this.listeners.get(type);
    if (!s) this.listeners.set(type, (s = new Set()));
    s.add(cb);
    return () => s!.delete(cb);
  }
  private emit(type: VehicleEventType, e: unknown) { this.listeners.get(type)?.forEach((cb) => cb(e)); }

  /** Optional: headlights / hazard flashers / police beacon. */
  /** `roof`: a cab's medallion number lit (free); `offDuty`: the two OFF DUTY lamps instead. */
  setLights(o: Partial<{ head: boolean; hazard: boolean; beacon: boolean; dome: boolean; roof: boolean; offDuty: boolean }>) { Object.assign(this.lights, o); }
  /** The cabin dome lamp: on with any door open (or switched on), cabin cars only. */
  get domeOn(): boolean { return this.stage !== 'destroyed' && !!this.domeLocal && (this.lights.dome || this.doors.some((d) => d.angle > 0.08)); }
  /** Optional: force the brake lights (AI parked etc.); null = follow the brake input. */
  set brakeLight(v: boolean | null) { this.brakeOverride = v; }
  get brakeLight(): boolean { return this.brakeOverride ?? (this.physics.input.brake > 0.05 && !this.physics.reverse); }
  /** Surface wetness 0..1 and minutes since the rain started (oily asphalt is slickest early). */
  setWetness(w: number, rainMinutes = 999) { this.mats.u.wet.value = w; this.weather.wet = w; this.weather.rainMinutes = rainMinutes; }
  /** Summer heat drives overheating; default 30 °C. */
  setAmbient(celsius: number) { this.engine.ambient = celsius; }

  // ============================================================ seats & entry points
  /** The dash's height: just under the belt in a car, by the seat in a truck or bus. */
  private get dashY() { const s = this.asset.spec; return ['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(s.cls) ? s.beltY - 0.04 : s.seats.driver[1] + 0.2; }
  private seatLocal(seat: SeatId): THREE.Vector3 {
    const s = this.asset.spec.seats;
    if (seat === 'driver' || seat === 'passenger') return new THREE.Vector3(...s[seat]);
    const d = s.driver;
    return new THREE.Vector3((seat === 'rearLeft' ? -1 : 1) * Math.abs(d[0]), d[1], d[2] + 0.95);
  }
  /** Seats that exist on this model (two-door cars and trucks have no rear doors). */
  get seats(): SeatId[] {
    const c = this.asset.spec.cls;
    return ['sedan', 'police', 'compact', 'wagon', 'taxi'].includes(c) ? ['driver', 'passenger', 'rearLeft', 'rearRight'] : ['driver', 'passenger'];
  }
  seatPose(seat: SeatId): THREE.Matrix4 {
    const s = this.seatLocal(seat);
    this.object.updateMatrixWorld();
    return new THREE.Matrix4().makeTranslation(s.x, s.y, s.z).premultiply(this.object.matrixWorld);
  }
  /** Where to aim/shoot from a seat: the window opening, facing out (for drive-bys). */
  windowPose(seat: SeatId): THREE.Matrix4 {
    const s = this.seatLocal(seat);
    const side = s.x < 0 ? -1 : 1;
    const m = new THREE.Matrix4().makeRotationY(side < 0 ? Math.PI / 2 : -Math.PI / 2);
    m.setPosition(side * (this.asset.lod0.halfW - 0.08), this.asset.spec.beltY + 0.25, s.z);
    this.object.updateMatrixWorld();
    return m.premultiply(this.object.matrixWorld);
  }
  /** World-space interaction points for the theft actions and boarding. */
  entryPoints() {
    this.object.updateMatrixWorld();
    const W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(this.object.matrixWorld);
    const g = this.asset.lod0;
    const doors = this.seats.map((seat) => { const s = this.seatLocal(seat); const side = s.x < 0 ? -1 : 1; return { seat, side, door: W(side * (g.halfW + 0.55), 0.9, s.z), window: W(side * (g.halfW + 0.05), this.asset.spec.beltY + 0.2, s.z) }; });
    const d = this.seatLocal('driver');
    return { doors, dash: W(d.x * 0.6, this.dashY - 0.3, d.z - 0.55), trunk: W(0, this.asset.spec.beltY, g.maxZ + 0.5), hood: W(0, 1, g.minZ - 0.6) };
  }

  /**
   * Anchors for on-foot movement (docs/briefs/MOVEMENT.md), all in world space, refreshed per call:
   *  - doors: per seat, where to stand to open the door (on the ground, facing the car), the
   *    handle, the hinge edge, the seat, and where a carjacker stands to pull the occupant out
   *    (and the direction the victim is thrown);
   *  - surfaces: hood, roof, deck lid and cargo tops as oriented boxes with their top height and
   *    the traversal they allow: 'vault' (0.5–1.2 m), 'climb' (1.2–2.2 m) or 'none' (too high).
   *    Characters land on / vault over the box top; the physics collider is the car's own.
   */
  movementAnchors() {
    this.object.updateMatrixWorld();
    const M = this.object.matrixWorld;
    const W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(M);
    const q = new THREE.Quaternion().setFromRotationMatrix(M);
    const sp = this.asset.spec, g = this.asset.lod0, gh = sp.gh, mid = sp.sF + sp.wheelbase / 2;
    const ground = this.groundY; // mean wheel contact height (local y = 0 is the ground at rest)
    const yawOf = (dx: number, dz: number) => Math.atan2(dx, dz);
    const doors = this.seats.map((seat) => {
      const st = this.seatLocal(seat), side = st.x < 0 ? -1 : 1;
      const stand = W(side * (g.halfW + 0.45), 0, st.z + 0.15); stand.y = ground;
      const jack = W(side * (g.halfW + 0.75), 0, st.z + 0.35); jack.y = ground;
      const inward = new THREE.Vector3(-side, 0, 0).applyQuaternion(q);
      return {
        seat, side: side < 0 ? 'left' as const : 'right' as const,
        stand, standYaw: yawOf(inward.x, inward.z),
        handle: this.onDoor(seat)!, // moves with the door
        hinge: W(...this.doorData.find((d) => d.seat === seat)!.hinge),
        seatPose: this.seatPose(seat),
        carjack: { stand: jack, throwDir: new THREE.Vector3(side, 0, 0.4).normalize().applyQuaternion(q) },
        locked: this.security.locked,
        /** 0..1 door opening (null: no separate door on this model, e.g. trucks and buses). Drive it with setDoor(seat, x). */
        doorOpen: this.doorOpen(seat),
      };
    });
    const tops = (s: number) => pw(sp.top, s);
    const kind = (h: number) => { return h < 0.5 ? 'step' as const : h <= 1.2 ? 'vault' as const : h <= 2.2 ? 'climb' as const : 'none' as const; };
    const surfaces: { name: string; center: THREE.Vector3; halfExtents: THREE.Vector3; quaternion: THREE.Quaternion; top: number; kind: 'step' | 'vault' | 'climb' | 'none' }[] = [];
    const add = (name: string, s0: number, s1: number, top: number, hw: number) => {
      if (s1 - s0 < 0.25) return;
      surfaces.push({ name, center: W(0, top - 0.05, (s0 + s1) / 2 - mid), halfExtents: new THREE.Vector3(hw, 0.05, (s1 - s0) / 2), quaternion: q.clone(), top: ground + top, kind: kind(top) });
    };
    const hw = g.halfW * 0.92;
    if (!sp.cargo) add('hood', 0.1, gh.sA0 - 0.05, tops((0.1 + gh.sA0) / 2), hw);
    add('roof', gh.sA1 + 0.05, gh.sC1 - 0.05, gh.roofY + gh.crown, gh.roofHalfW);
    if (!sp.cargo && sp.cls !== 'wagon') add('deck', gh.sC0 + 0.1, sp.L - 0.08, tops((gh.sC0 + sp.L) / 2), hw);
    for (const c of sp.cargo ?? []) if (!c.dressing) add(`cargo:${c.kind}`, c.s0, c.s1, c.y1, c.hw);
    return { doors, surfaces };
  }

  // ============================================================ theft & ignition
  unlock(method: 'key' | 'slimJim' = 'key') {
    if (!this.security.locked) return;
    this.security.locked = false;
    this.emit('theft', { vehicleId: this.id, kind: method === 'key' ? 'unlock' : 'slimJim', loud: false, position: this.object.position.clone() } satisfies TheftEvent);
  }
  lock() { this.security.locked = true; this.emit('theft', { vehicleId: this.id, kind: 'lock', loud: false, position: this.object.position.clone() } satisfies TheftEvent); }
  /** Smash a window to get in: instant, loud (witnesses hear it). */
  breakWindow(pane: GlassPane = 'left') {
    this.setGlass(pane, 2, null);
    this.security.locked = false;
    this.emit('theft', { vehicleId: this.id, kind: 'windowSmash', loud: true, position: this.object.position.clone() } satisfies TheftEvent);
  }
  /** Hot-wire under the dash (the minigame is gameplay/characters'; this records success). */
  hotwire() { this.security.hotwired = true; this.emit('theft', { vehicleId: this.id, kind: 'hotwire', loud: false, position: this.object.position.clone() } satisfies TheftEvent); }
  get canStart() { return this.security.keysIn || this.security.hotwired; }
  /** Turn the key (or connect the wires). Returns false without keys/hot-wire. */
  ignition(on: boolean, opts: { key?: boolean } = {}) {
    if (!on) { this.engine.stop(); return true; }
    if (!(this.canStart || opts.key)) return false;
    if (opts.key) this.security.keysIn = true;
    this.engine.crank(this.physics.input.throttle);
    return true;
  }
  /** Missions: trigger a failure mode on cue. */
  forceFailure(kind: FailureKind) { this.engine.force(kind); }

  // ============================================================ trunk & plates
  trunkAdd(item: TrunkItem) { return trunkAdd(this.trunk, item); }
  trunkRemove(id: string, qty = 1) { return trunkRemove(this.trunk, id, qty); }
  /** Swap plates (chop shop). Visible immediately on both plates. */
  setPlate(text: string) {
    this.plate = text;
    if (this.plateTex) {
      const commercial = !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(this.asset.spec.cls);
      this.plateTex.image = drawPlate(text, { commercial });
      this.plateTex.needsUpdate = true;
    }
  }

  // ============================================================ garage: mod slots (mods.ts)
  /**
   * Install a garage mod into its slot (replacing what was there). Performance mods retune now;
   * plate swaps re-plate now; tint and the CB antenna show now; vinyl roof / wheels / whitewalls
   * show when the car is rebuilt from its save (factory.restore). Returns the installed list.
   */
  installMod(id: Upgrade): Upgrade[] {
    const def = MOD_BY_ID.get(id);
    if (!def) return this.upgrades;
    this.upgrades = withMod(this.upgrades, id);
    if (id === 'rebuiltV8') this.condition.engine = 0;
    if (id === 'plateSwap') {
      let h = (this.plate.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + this.upgrades.length * 977) >>> 0;
      const r = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
      this.setPlate(plateFor(this.asset.spec, r));
    }
    this.applyModVisuals();
    this.retune();
    return this.upgrades;
  }
  removeMod(slot: ModDef['slot']) { this.upgrades = this.upgrades.filter((u) => MOD_BY_ID.get(u)?.slot !== slot); this.applyModVisuals(); this.retune(); }
  hasMod(id: Upgrade) { return this.upgrades.includes(id); }
  /** Hidden compartment contents (gameplay; police searches of the trunk miss it). Null without the mod. */
  get stash(): Trunk | null { return this.upgrades.includes('hiddenCompartment') ? (this._stash ??= { capacity: 4, items: [] }) : null; }
  private _stash: Trunk | null = null;
  private cbWhip: THREE.Mesh | null = null;
  /** Remove the CB whip and free it (geometry and material of the whip and its loading coil). */
  private setCbWhip(on: false) {
    if (on || !this.cbWhip) return;
    this.cbWhip.removeFromParent();
    this.cbWhip.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    this.cbWhip = null;
  }
  private applyModVisuals() {
    this.mats.u.tint.value = this.upgrades.includes('tintedGlass') ? 1 : 0;
    const cb = this.upgrades.includes('cbRadio');
    if (cb && !this.cbWhip) {
      // a tall CB whip on the rear deck (or the cab roof), with a loading coil at its base
      const g = this.asset.lod0;
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 1.4, 5).translate(0, 0.7, 0), new THREE.MeshStandardNodeMaterial({ color: 0x9a9a98, metalness: 0.8, roughness: 0.3 }));
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 8).translate(0, 0.04, 0), new THREE.MeshStandardNodeMaterial({ color: 0x1a1a1a, roughness: 0.6 }));
      whip.add(coil);
      const truck = !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(this.asset.spec.cls);
      whip.position.set(-g.halfW * 0.55, truck ? this.asset.spec.gh.roofY : this.asset.spec.beltY + 0.02, truck ? (g.minZ + 1.6) : g.maxZ - 0.45);
      whip.castShadow = true;
      this.object.add(whip);
      this.cbWhip = whip;
    } else if (!cb && this.cbWhip) this.setCbWhip(false);
  }

  /**
   * What a witness would report: model, colour (and a mismatched panel), roof, wheels, glass,
   * plate, damage. Gameplay/sim compare descriptions to decide whether a car "matches" an APB:
   * respray, vinyl roof, wheels, whitewall swap and a plate swap each change a field.
   */
  description() {
    const spec = this.asset.spec;
    const v = moddedVariant(spec, variantOf(spec, this.variant.seed), this.upgrades); // factory variant + mods
    const mm = this.mismatchPart ? v.wear.mismatch : null;
    const has = (u: Upgrade) => this.upgrades.includes(u);
    const vinyl = v.vinyl;
    return {
      model: spec.displayName, cls: spec.cls,
      colour: colourName(this.paint ?? v.paint),
      panel: mm ? { part: mm.part, colour: colourName(mm.color) } : null,
      vinylRoof: vinyl !== 'none' ? colourName(v.vinylColor) : null,
      wheels: v.wheelStyle,
      whitewalls: v.whitewall,
      tintedGlass: has('tintedGlass'),
      cbAntenna: has('cbRadio'),
      plate: this.plate,
      damage: this.stage,
    };
  }

  // ============================================================ garage: upgrades, respray, repair, tune
  install(u: Upgrade) { if (!this.upgrades.includes(u)) { this.upgrades.push(u); this.retune(); } }
  uninstall(u: Upgrade) { this.upgrades = this.upgrades.filter((x) => x !== u); this.retune(); }
  setTrim(t: TrimTier) { this.trim = t; this.retune(); }
  private retune() {
    const spec = this.asset.spec;
    this.physics.retune(effectivePhysics(spec.physics, this.trim, this.condition, this.upgrades, handlingScale(spec.id)));
    this.engine.cooling = TRIM[this.trim].cooling * (this.upgrades.includes('policeEngine') ? 1.2 : 1);
  }
  /** Body-shop respray (plates and the reported description stay the same). null = factory paint. */
  /** Warm-up (share tiers): draw the set's replacement-panel paint on one panel, so its program is built before play. */
  warmMismatch() {
    if (this.mismatchPart) return;
    const p = this.doors.length ? this.parts[this.doors[0].name] : this.parts.hood;
    if (!p) return;
    const arr = this.mats.array.slice(); arr[SLOTS.indexOf('paint')] = this.mats.extraPaint(this.variant.paint);
    p.mesh.material = arr; this.mismatchPart = p.mesh; this.one?.setPanel(p.mesh);
  }
  respray(hex: number | null) { this.paint = hex; this.mats.setPaint(hex ?? this.variant.paint); if (this.mismatchPart) { this.mismatchPart.material = this.mats.array; this.mismatchPart = null; this.one?.setPanel(null); } }
  /** Garage service: new shocks/tyres/brakes etc. Pass the parts to renew (default all wear items). */
  service(parts: (keyof Omit<Condition, 'mileage' | 'tyreType'>)[] = ['shocks', 'tyres', 'alignment', 'brakes', 'engine', 'radiator', 'battery']) {
    for (const p of parts) (this.condition as unknown as Record<string, number>)[p] = 0;
    this.engine.batteryCharge = 1; this.engine.coolant = 1;
    this.retune();
  }

  // ============================================================ damage
  /** Apply damage to a zone directly (scripted crashes, tests). `sev` ~1 = a 30 mph hit. */
  applyDamage(zone: Zone, sev: number, source: string | null = null) {
    if (source) this.lastSource = source;
    this.zones[zone] = Math.min(1, this.zones[zone] + sev * 0.9);
    const neighbours: Zone[] = zone === 'front' || zone === 'rear' ? ['left', 'right'] : ['front', 'rear'];
    for (const n of neighbours) this.zones[n] = Math.min(1, this.zones[n] + sev * 0.12);
    this.damage = Math.min(1, this.damage + sev * 0.45);
    this.checkPartLoss(zone, sev, source);
    const c = this.components;
    if (zone === 'front') {
      this.hurt('radiator', sev * 1.1, source); this.hurt('engine', sev * 0.3, source);
      if (this.zones.front > 0.35 && !c.headlamps) { c.headlamps = true; this.emit('component', { vehicleId: this.id, kind: 'lamp', detail: 'headlamps', source } satisfies ComponentEvent); }
      if (sev > 0.3) this.setGlass('front', (sev > 0.7 ? 2 : Math.min(2, c.glass.front + 1)) as 0 | 1 | 2, source);
    } else if (zone === 'rear') {
      this.hurt('fuelTank', sev * 0.4, source);
      if (this.zones.rear > 0.35 && !c.taillamps) { c.taillamps = true; this.emit('component', { vehicleId: this.id, kind: 'lamp', detail: 'taillamps', source } satisfies ComponentEvent); }
      if (sev > 0.35) this.setGlass('rear', (sev > 0.7 ? 2 : Math.max(1, c.glass.rear)) as 0 | 1 | 2, source);
    } else if (sev > 0.25) this.setGlass(zone, (sev > 0.7 ? 2 : Math.min(2, c.glass[zone] + 1)) as 0 | 1 | 2, source);
    this.refreshDamage();
  }

  /**
   * Gameplay damage entry point (bullets, scripted impacts, fire). Resolves what was hit from the
   * local hit point: glass panes, tyres, radiator, engine, fuel tank, lamps; bullet holes.
   */
  applyHit(hit: Hit): { component: string | null } {
    const src = hit.source ?? null;
    if (src) this.lastSource = src;
    this.object.updateMatrixWorld();
    const lp = this.object.worldToLocal(_v.set(hit.point.x, hit.point.y, hit.point.z)).clone();
    const g = this.asset.lod0, spec = this.asset.spec;
    if (hit.type === 'impact') {
      const sev = Math.max(0, (hit.impulse ?? 0) / this.physics.mass - 1.6) / 12;
      this.applyDamage(this.zoneOf(hit.point as THREE.Vector3), sev, src);
      if (sev > 0.01) this.dent(hit.point, Math.min(0.2, sev * 0.55), 0.45 + Math.min(0.45, sev * 3));
      return { component: 'body' };
    }
    if (hit.type === 'fire') {
      this.fireHeat += hit.impulse ?? 1;
      if (this.fireHeat > 6 && this.stage !== 'destroyed' && this.stage !== 'burning') { this.damage = Math.max(this.damage, 0.95); this.refreshDamage(); }
      return { component: 'fire' };
    }
    // ---- bullet
    const e = hit.impulse ?? 1;
    let comp: string | null = null;
    // tyres
    this.physics.wheels.forEach((w, i) => {
      if (comp) return;
      const cy = w.hp.y - w.len;
      if (Math.hypot(lp.x - w.hp.x, lp.y - cy, lp.z - w.hp.z) < w.r * 1.05 && Math.abs(lp.x) > Math.abs(w.hp.x) - spec.tireW) {
        comp = 'tyre';
        if (!this.components.tyresFlat[i]) { this.components.tyresFlat[i] = true; w.flat = true; this.emit('component', { vehicleId: this.id, kind: 'tyre', detail: `wheel${i}`, source: src, point: _v2.set(hit.point.x, hit.point.y, hit.point.z).clone() } satisfies ComponentEvent); }
      }
    });
    if (!comp && lp.y > spec.beltY - 0.02 && lp.y < spec.gh.roofY - 0.05) {
      // glass: which pane by where it struck
      const zc = (g.maxZ + g.minZ) / 2, ghF = spec.gh.sA0 - (spec.sF + spec.wheelbase / 2), ghR = spec.gh.sC0 - (spec.sF + spec.wheelbase / 2);
      const pane: GlassPane = lp.z < ghF + 0.45 ? 'front' : lp.z > ghR - 0.35 ? 'rear' : lp.x < 0 ? 'left' : 'right';
      void zc;
      const st = this.components.glass[pane];
      this.setGlass(pane, (st >= 1 ? 2 : 1) as 0 | 1 | 2, src, lp);
      comp = `glass:${pane}`;
    }
    if (!comp) {
      const frontAxle = g.wheels.find((w) => w.front)!.z, rearAxle = g.wheels.find((w) => !w.front)!.z;
      const engineFront = spec.cls !== 'bus';
      const inBay = engineFront ? lp.z < frontAxle + 0.5 && lp.y > 0.25 : lp.z > rearAxle;
      if (inBay) {
        if (engineFront && lp.z < frontAxle - 0.35) { this.hurt('radiator', 0.18 * e, src); comp = 'radiator'; }
        else { this.hurt('engine', 0.07 * e, src); comp = 'engine'; }
      } else if (lp.z > rearAxle - 0.2 && lp.y < 0.75 && spec.cls !== 'bus') {
        this.hurt('fuelTank', 0.22 * e, src); comp = 'fuelTank';
        // leaking tank + more rounds: rare ignition
        if (this.components.fuelTank < 0.5 && Math.random() < 0.12 * e && this.stage !== 'destroyed') { this.damage = Math.max(this.damage, 0.95); }
      }
    }
    // lamps
    if (!comp && lp.y < spec.beltY && lp.y > 0.3) {
      if (lp.z < g.minZ + 0.25 && !this.components.headlamps) { this.components.headlamps = true; comp = 'lamp'; }
      else if (lp.z > g.maxZ - 0.25 && !this.components.taillamps) { this.components.taillamps = true; comp = 'lamp'; }
      if (comp === 'lamp') this.emit('component', { vehicleId: this.id, kind: 'lamp', detail: lp.z < 0 ? 'headlamps' : 'taillamps', source: src } satisfies ComponentEvent);
    }
    // holes in the panels (not in glass or tyres)
    if (!comp?.startsWith('glass') && comp !== 'tyre') this.addHole(lp, hit.normal);
    this.damage = Math.min(1, this.damage + 0.008 * e);
    this.zones[this.zoneOf(hit.point as THREE.Vector3)] = Math.min(1, this.zones[this.zoneOf(hit.point as THREE.Vector3)] + 0.004);
    this.refreshDamage();
    return { component: comp ?? 'body' };
  }

  private addHole(lp: THREE.Vector3, nWorld?: { x: number; y: number; z: number }) {
    const i = this.holeN % MAX_HOLES; this.holeN++;
    const n = nWorld ? new THREE.Vector3(nWorld.x, nWorld.y, nWorld.z).applyQuaternion(this.object.quaternion.clone().invert()) : new THREE.Vector3(Math.sign(lp.x) || 1, 0, 0);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), n, new THREE.Vector3(0, 1, 0));
    m.setPosition(lp.x + n.x * 0.004, lp.y + n.y * 0.004, lp.z + n.z * 0.004);
    this.holes.setMatrixAt(i, m);
    this.holes.count = Math.min(MAX_HOLES, this.holeN); this.holes.visible = true;
    this.holes.instanceMatrix.needsUpdate = true;
  }

  private hurt(part: 'radiator' | 'engine' | 'fuelTank', amount: number, source: string | null) {
    const c = this.components;
    const before = c[part];
    c[part] = Math.max(0, c[part] - amount);
    if (before > 0.5 && c[part] <= 0.5 || before > 0 && c[part] === 0 || (before === 1 && c[part] < 1)) {
      this.emit('component', { vehicleId: this.id, kind: part, detail: c[part] === 0 ? 'destroyed' : c[part] < 0.5 ? 'badly damaged' : 'damaged', source } satisfies ComponentEvent);
    }
  }

  /** Rough centre of each pane in body space (the crack origin when no impact point is known). */
  private paneCentre(pane: GlassPane, out: THREE.Vector3) {
    const sp = this.asset.spec, gh = sp.gh, mid = sp.sF + sp.wheelbase / 2;
    const y = (sp.beltY + gh.roofY) / 2;
    if (pane === 'front') return out.set(0, y, (gh.sA0 + gh.sA1) / 2 - mid);
    if (pane === 'rear') return out.set(0, y, (gh.sC0 + gh.sC1) / 2 - mid);
    return out.set((pane === 'left' ? -1 : 1) * (this.asset.lod0.halfW - 0.08), y, (gh.sA1 + gh.sC1) / 2 - mid);
  }
  private setGlass(pane: GlassPane, state: 0 | 1 | 2, source: string | null, localPoint?: THREE.Vector3) {
    const prev = this.components.glass[pane];
    if (state <= prev) return;
    // the crack pattern radiates from the first hit on the pane
    if (prev === 0) { const h = this.mats.panes[pane].hit.value as THREE.Vector3; if (localPoint) h.copy(localPoint); else this.paneCentre(pane, h); }
    if (state === 2) {
      // shattered: tempered side glass bursts into cubes, a laminated windscreen sheds a few chips
      this.object.updateMatrixWorld();
      const at = this.object.localToWorld(this.paneCentre(pane, new THREE.Vector3()));
      const out = new THREE.Vector3(pane === 'left' ? -1 : pane === 'right' ? 1 : 0, 0, pane === 'front' ? -1 : pane === 'rear' ? 1 : 0).applyQuaternion(this.object.quaternion);
      shardsFor(this.scene).burst(at, out, this.physics.body.linvel(), this.groundY, pane === 'left' || pane === 'right' ? 70 : 18);
    }
    this.components.glass[pane] = state;
    this.mats.panes[pane].cracked.value = state >= 1 ? 1 : 0;
    this.mats.panes[pane].broken.value = state >= 2 ? 1 : 0;
    this.emit('component', { vehicleId: this.id, kind: 'glass', detail: `${pane}:${state === 2 ? 'shattered' : 'cracked'}`, source } satisfies ComponentEvent);
  }

  repair() {
    for (const z of ZONES) { this.zones[z] = 0; this.poleRelief[z] = 0; }
    this.damage = 0; this.burnT = 0; this.fireHeat = 0; this.stage = 'intact'; this.hoodAngle = 0;
    Object.assign(this.components, newComponents(this.physics.wheels.length));
    for (const w of this.physics.wheels) w.flat = false;
    for (const p of Object.values(this.mats.panes)) { p.cracked.value = 0; p.broken.value = 0; }
    this.engine.coolant = 1;
    this.mats.u.burnt.value = 0; this.mats.u.cracked.value = 0;
    this.chipSlots = []; this.syncChips();
    this.holes.count = 0; this.holeN = 0; this.holes.visible = false;
    this.dropDentGeo(true);
    this.dentLog.length = 0;
    this.dentJobs.length = 0; deforming.delete(this);
    this.one?.setModel(this.hero ?? this.asset.lod0);
    this.roofCrushed = 0;
    this.smoke.clear(); this.fire.clear();
    this.pendingDent = null;
    this.reattachParts();
    this.refreshDamage();
  }

  /** Plates go where the metal behind them has gone: crumple zones and dents both. */
  private placePlates() {
    const g = this.hero ?? this.asset.lod0;
    for (const pm of this.plateMeshes) {
      const front = pm.position.z < 0 && !!g.bumperF, src = front ? g.bumperF! : g.body, mesh = front ? this.parts.bumperF?.mesh : this.bodyMesh, r = pm.userData.rest as THREE.Vector3;
      if (!mesh) continue;
      const rest = src.getAttribute('position');
      if (pm.userData.on !== src) {
        let best = Infinity;
        for (let i = 0; i < rest.count; i++) { const d = (rest.getX(i) - r.x) ** 2 + (rest.getY(i) - r.y) ** 2 + (rest.getZ(i) - r.z) ** 2; if (d < best) { best = d; pm.userData.at = i; } }
        pm.userData.on = src;
      }
      const i = pm.userData.at as number, now = mesh.geometry.getAttribute('position'), w = this.dmgW;
      pm.position.set(now.getX(i) - rest.getX(i), now.getY(i) - rest.getY(i), now.getZ(i) - rest.getZ(i)).add(r);
      DMG_P.forEach((n, k) => { const a = src.getAttribute(n), q = w.getComponent(k); if (a && q) pm.position.add(_v.set(a.getX(i), a.getY(i), a.getZ(i)).multiplyScalar(q)); });
    }
  }
  private dentsDone() { deforming.delete(this); this.one?.setModel(this.hero ?? this.asset.lod0); this.placePlates(); } // (a hero swap shows once its dents are on)
  private refreshDamage(silent = false) {
    // zone weights, read per mesh by the materials' damage node (gen/materials damagePosition); one vector, every panel
    const look = (z: Zone) => Math.max(0, this.zones[z] - this.poleRelief[z]);
    this.dmgW.set(look(ZONES[0]), look(ZONES[1]), look(ZONES[2]), look(ZONES[3]));
    const hood = this.hoodPivot?.children[0] as THREE.Mesh | undefined;
    for (const m of [this.bodyMesh, hood, ...['bumperF', 'bumperR', 'trunk', ...this.doors.map((d) => d.name)].map((n) => this.parts[n]?.mesh)]) if (m) m.userData.dmgW = this.dmgW;
    this.placePlates();
    this.physics.wheels.forEach((w, i) => { w.flat = this.components.tyresFlat[i]; });
    const prev = this.stage;
    if (this.stage !== 'destroyed') {
      this.stage = this.damage >= 0.95 ? 'burning' : this.damage >= 0.65 ? 'smoking' : this.damage >= 0.35 ? 'battered' : this.damage > 0.05 ? 'dented' : 'intact';
    }
    if (!silent && prev !== this.stage) this.emit('damage', { damage: this.damage, stage: this.stage, zones: { ...this.zones }, source: this.lastSource } satisfies DamageEvent);
  }

  // ============================================================ step
  /** Advance one physics step: read contacts from the last world.step(), apply forces, sync visuals. */
  private tunedAt = handlingVersion();
  update(dt: number) {
    if (this.tunedAt !== handlingVersion()) { this.tunedAt = handlingVersion(); this.retune(); }
    if (this.heroStageOld && --this.heroStageOld.frames <= 0) this.retireStage();
    const t0 = performance.now();
    this.t += dt;
    const ph = this.physics;

    // ---------------------------------------------------- impacts (contact impulses from last step)
    ph.sampleContacts(this.contact);
    const dvStep = this.contact.impulse / ph.mass;
    this.scuffCool -= dt;
    // gameplay's g.carCollision: any car-car contact (a glancing PIT included), reported by the car
    // that was hit, at most once per 0.6 s per pair
    this.carContactCool -= dt;
    if (this.contact.veh.impulse / ph.mass > 0.02 && this.carContactCool <= 0 && this.contact.veh.other) {
      const otherV = vehicleOfCollider(this.contact.veh.other);
      if (otherV) {
        const bl = this.blame(otherV);
        if (bl.attackerId === otherV.id && bl.closingSpeed > 0.5) { this.emit('carContact', this.carContact(otherV, bl.closingSpeed) satisfies CarContactEvent); this.carContactCool = 0.6; }
      }
    }
    // (scrapes and knocks only: a blunt crash folds the panel instead, and streak cards left on a crumpled
    // corner stuck out of it)
    if (dvStep > 0.035 && dvStep < 2 && this.episode.dv < 4 && this.scuffCool <= 0 && this.contact.other && Math.abs(this.contact.normal.y) < 0.6) { // side and end hits, not the floor
      // every knock and scrape leaves paint transfer and scratches along the slide direction
      this.object.updateMatrixWorld();
      const lp = this.object.worldToLocal(this.contact.point.clone());
      const lv = ph.body.linvel();
      const slide = new THREE.Vector3(lv.x, lv.y, lv.z).applyQuaternion(this.object.getWorldQuaternion(new THREE.Quaternion()).invert());
      const speed = slide.length();
      // the struck face from the contact normal (a corner rubbing a wall marks the side, not the nose)
      const ln = this.contact.normal.clone().applyQuaternion(this.object.getWorldQuaternion(new THREE.Quaternion()).invert());
      const face: Zone = Math.abs(ln.x) > Math.abs(ln.z) * 0.8 ? (lp.x > 0 ? 'right' : 'left') : lp.z < 0 ? 'front' : 'rear';
      this.addScuffs(lp, face, slide, dvStep > 1 ? 3 : 1, 1 + Math.min(2.5, speed * 0.25));
      this.scuffCool = 0.1;
    }
    if (dvStep > 0.3) {
      if (this.episode.quiet > 0.2) { this.episode.dv = 0; this.episode.applied = 0; this.episode.emitted = false; this.episode.carReported = false; this.episode.ev = null; this.episode.front0 = this.zones.front; }
      this.episode.quiet = 0;
      this.episode.dv += dvStep;

      const sev = Math.max(0, this.episode.dv - 1.6) / 12;
      const delta = sev - this.episode.applied;
      if (delta > 0.002) {
        this.episode.applied = sev;
        const zone = this.zoneOf(this.contact.point);
        const other = vehicleOfCollider(this.contact.other);
        const blame = this.blame(other);
        const z0 = this.zones[zone];
        if (this.stage !== 'destroyed') this.applyDamage(zone, delta, blame.attackerDriverId ?? blame.attackerId);
        // a pole takes a narrow bite (the local dent carries it): only a third of the zone's broad
        // crumple shows; the damage, the stage and the handling still count all of it
        if (obstacleShape(this.contact.other) === 'pole') { this.poleRelief[zone] += (this.zones[zone] - z0) * 0.65; this.refreshDamage(true); }
        // local dent at the contact (accumulated over the episode, applied at most every 80 ms)
        const amt = Math.min(0.16, delta * 0.55);
        if (this.pendingDent) { this.pendingDent.amount += amt; this.pendingDent.p.lerp(this.contact.point, 0.3); }
        else { const k = obstacleShape(this.contact.other); this.pendingDent = { p: this.contact.point.clone(), amount: amt, kind: k, w: k === 'pole' ? poleHalfWidth(this.contact.other!) : 0, n: this.contact.normal.clone(), axis: k === 'pole' ? (() => { const t = this.contact.other!.translation(); return new THREE.Vector3(t.x, t.y, t.z); })() : undefined }; }
        // the impact event goes out once the episode peaks (the next quiet step), so its severity
        // covers the whole blow; a blow past step 3 goes out at once
        if (!this.episode.emitted && this.episode.dv > 2) {
          if (!this.episode.ev) this.episode.ev = { vehicleId: this.id, impulse: this.contact.impulse, point: this.contact.point.clone(), normal: this.contact.normal.clone(), zone, other: this.contact.other, otherVehicleId: other?.id ?? null, ...blame };
          else this.episode.ev.impulse = Math.max(this.episode.ev.impulse, this.contact.impulse);
          if (this.episode.dv > 10) this.emitImpact();
        }
      }
    } else { this.episode.quiet += dt; if (!this.episode.emitted && this.episode.ev) this.emitImpact(); }
    this.dentCooldown -= dt;
    if (this.pendingDent && this.dentCooldown <= 0) {
      const d = this.pendingDent; this.pendingDent = null;
      this.object.updateMatrixWorld();
      const lp = this.object.worldToLocal(d.p.clone());
      const roof = lp.y > this.asset.spec.beltY + 0.12 && this.asset.spec.cls !== 'bus';
      // roof hits (a rollover, something falling on it) crush down on every tier; other local dents
      // are a detail the phone tier skips (its zone morphs carry the crumple)
      if (roof && d.amount > 0.01) { this.roofCrush(lp, Math.min(0.32, d.amount * 2.2)); this.dentCooldown = 0.12; }
      else if (this.quality !== 'low' && d.amount > 0.004) {
        let shape: DentShape | undefined;
        if (d.kind === 'pole') {
          shape = { pole: d.w };
          // centre the bite on the pole itself: the contact manifold drifts toward the hull's corner
          // over the episode, so snap the dent to the pole's axis, on its car-facing surface
          const ax = (d.axis ?? d.p);
          const r = _v.set(d.p.x - ax.x, 0, d.p.z - ax.z);
          const toCar = _v2.set(this.object.position.x - ax.x, 0, this.object.position.z - ax.z).normalize();
          if (r.lengthSq() < 1e-6 || r.normalize().dot(toCar) < 0.3) r.copy(toCar);
          d.p.set(ax.x + r.x * d.w, d.p.y, ax.z + r.z * d.w);
          lp.copy(this.object.worldToLocal(d.p.clone()));
        }
        else if (d.kind === 'flat' && Math.abs(d.n.y) < 0.5) {
          // inward normal in body space: the wall pushes the struck face back toward the car's core
          const ln = d.n.clone().transformDirection(this.object.matrixWorld.clone().invert()); ln.y = 0; ln.normalize();
          const zc = (this.asset.lod0.minZ + this.asset.lod0.maxZ) / 2;
          if (ln.x * -lp.x + ln.z * (zc - lp.z) < 0) ln.negate();
          shape = { flat: [ln.x, 0, ln.z] };
        }
        const amt = Math.min(shape && 'pole' in shape ? 0.26 : 0.2, d.amount * (shape && 'pole' in shape ? 1.35 : 1));
        const rad = shape && 'pole' in shape ? Math.max(0.1, d.w * 2.2 + 0.08) : shape ? 0.6 + Math.min(0.5, d.amount * 4) : 0.45 + Math.min(0.45, d.amount * 3);
        this.dent(d.p, amt, rad, shape); this.dentCooldown = 0.08;
      }
    }

    this.pumpDents();
    // a missing wheel's hub drags on the road: a spark shower while the car moves
    {
      let hub: THREE.Vector3 | null = null;
      const sp = Math.abs(ph.speed);
      for (const w of ph.wheels) if (w.missing && sp > 1.5) { this.object.updateMatrixWorld(); const p = this.object.localToWorld(_v.set(w.hp.x, w.r * 0.45, w.hp.z)); if (p.y - this.groundY < 0.3) { hub = p.setY(this.groundY + 0.05).clone(); break; } }
      const lv = ph.body.linvel();
      this.sparks.update(dt, hub, hub ? 40 + sp * 8 : 0, hub ? _v3.set(lv.x, lv.y, lv.z) : undefined);
    }

    // ---------------------------------------------------- engine systems
    const inp = ph.input;
    if (this.stage === 'destroyed') { inp.throttle = 0; this.engine.running = false; }
    this.crankCooldown -= dt;
    if (this.autoStart && !this.engine.running && this.crankCooldown <= 0 && this.stage !== 'destroyed' && (inp.throttle > 0.1 || inp.throttle < -0.1) && this.canStart) {
      if (this.engine.batteryCharge <= 0.15 && Math.abs(ph.speed) > 3) this.engine.pushStart(Math.abs(ph.speed));
      else this.engine.crank(Math.abs(inp.throttle));
      this.crankCooldown = 2.2;
    }
    const brakePower = inp.brake * ph.p.brakeForce * ph.mass * 9.81 * Math.abs(ph.speed) / 1000;
    this.engine.update(dt, { rpm: ph.rpm, load: ph.load, speed: Math.abs(ph.speed), throttle: inp.throttle, brakePower, radiatorHealth: this.components.radiator, engineHealth: this.components.engine, fuelTankHealth: this.components.fuelTank });
    this.condition.mileage += Math.abs(ph.speed) * dt / 1609.34;

    // ---------------------------------------------------- handling modifiers: condition, damage, weather
    const radial = this.upgrades.includes('radialTyres') || this.condition.tyreType === 'radial';
    const w = this.weather.wet;
    const oil = w * Math.exp(-this.weather.rainMinutes / 6); // first minutes of a storm lift the oil
    ph.mods.mu = Math.max(0.35, 1 - w * (radial ? 0.12 : 0.22) * (1 + 0.6 * this.condition.tyres) - 0.18 * oil);
    ph.mods.brake = this.engine.brakeFade;
    const bentDir = Math.sign(this.zones.right - this.zones.left) || Math.sign(this.condition.alignment) || 1;
    const flatPull = this.components.tyresFlat.reduce((a, f, i) => a + (f && ph.wheels[i].front ? ph.wheels[i].side * 0.012 : 0), 0);
    const missingPull = ph.wheels.reduce((a, w) => a + (w.missing ? w.side * (w.front ? 0.09 : 0.04) : 0), 0);
    ph.mods.steerBias = this.condition.alignment * 0.012 + Math.max(0, this.zones.front - 0.3) * 0.07 * bentDir + flatPull + missingPull;
    ph.mods.engineOn = this.engine.running;
    const stagePower = this.stage === 'destroyed' ? 0 : this.damage > 0.8 ? 0.55 : this.damage > 0.6 ? 0.8 : 1;
    ph.power = this.engine.power * stagePower;

    // ---------------------------------------------------- drive
    ph.step(dt);

    // ---------------------------------------------------- skids
    let skid: SkidEvent | null = null;
    ph.wheels.forEach((wh, i) => {
      if (wh.contact && wh.slip > 2) {
        (skid ??= { speed: ph.speed, wheels: [] }).wheels.push({ index: i, x: wh.point.x, y: wh.point.y, z: wh.point.z, slip: wh.slip, locked: wh.locked, spinning: wh.spinning });
      }
    });
    if (skid) this.emit('skid', skid);

    this.sync();
    this.updateLightsAndFx(dt);
    this.updateGroundLights();
    this.updateParts(dt);
    shardsFor(this.scene).step(dt, this);
    { const lv = ph.body.linvel(); this.preVel.set(lv.x, lv.y, lv.z); } // as it goes into world.step()
    this.stepMs = performance.now() - t0;
  }

  private emitImpact() {
    const ep = this.episode;
    if (!ep.ev || ep.emitted) return;
    ep.emitted = true;
    const severity = impactSeverity(ep.dv);
    this.emit('impact', { ...ep.ev, speedChange: ep.dv, damage: this.damage, severity } satisfies ImpactEvent);
    // debris on the road: lamp lenses and glass chips burst out of the struck end (a few at step 2,
    // a spray at step 3), settle on the ground and glint there for ~45 s
    if (severity >= 2 && this.quality !== 'low') {
      const p = ep.ev.point, c = this.object.position;
      const out = _v.set(p.x - c.x, 0, p.z - c.z).normalize();
      const lamps = (ep.ev.zone === 'front' || ep.ev.zone === 'rear');
      // a mix: glass crumbs (clear, green-edged), amber/red lens bits off the struck end, a few chrome trim slivers
      shardsFor(this.scene).burst(_v2.set(p.x, Math.max(p.y, this.groundY + 0.45), p.z), out, this.physics.body.linvel(), this.groundY,
        severity === 3 ? (lamps ? 90 : 40) : (lamps ? 24 : 8), 0.35, 1, lamps ? { glass: 0.5, lens: 0.4, chrome: 0.1 } : { glass: 0.7, lens: 0.1, chrome: 0.2 });
    }
    ep.ev = null;
  }
  /** Who rammed whom: the vehicle driving into the contact harder. */
  /** Where on THIS car the other one hit, the heading difference, closing and own speed (gameplay's carCollision shape). */
  private carContact(other: Vehicle, closing: number): CarContactEvent {
    const g = this.asset.lod0, lp = this.object.worldToLocal(this.contact.veh.point.clone());
    const rearAxle = Math.max(...g.wheels.map((w) => w.z)), len = g.maxZ - g.minZ;
    const contact: CarContactEvent['contact'] = lp.z > rearAxle - 0.35 ? (Math.abs(lp.x) > g.halfW * 0.45 && lp.z < g.maxZ - 0.15 ? 'rear_quarter' : 'rear') : lp.z < g.minZ + len * 0.22 ? 'front' : 'side';
    const fa = _v.set(0, 0, -1).applyQuaternion(this.object.quaternion), fb = _v2.set(0, 0, -1).applyQuaternion(other.object.quaternion);
    const angleDeg = Math.acos(Math.max(-1, Math.min(1, fa.x * fb.x + fa.z * fb.z))) * 180 / Math.PI;
    const v = this.preVel;
    return { attacker: other.id, attackerDriverId: other.driverId, target: this.id, targetDriverId: this.driverId, contact, closing, angleDeg, targetSpeed: Math.hypot(v.x, v.z), point: this.contact.veh.point.clone() };
  }
  /**
   * Gameplay's notice {kind: 'engineHit'}: rounds into the engine block. The radiator and water
   * jacket go first (steam), then the engine itself; at zero it seizes and dies.
   */
  engineHit(damage: number, shooter: string | null = null) {
    this.hurt('radiator', damage * 0.6, shooter);
    this.hurt('engine', damage, shooter);
    if (this.components.engine <= 0.02 && this.engine.running) this.engine.stop();
  }

  private blame(other: Vehicle | null): { attackerId: string | null; attackerDriverId: string | null; closingSpeed: number } {
    if (!other) return { attackerId: null, attackerDriverId: null, closingSpeed: 0 };
    // velocities from before the contact step (the solver has already evened them out by now)
    const a = this.preVel, b = other.preVel;
    const pa = this.physics.body.translation(), pb = other.physics.body.translation();
    const d = _v2.set(pb.x - pa.x, 0, pb.z - pa.z).normalize();
    const va = a.x * d.x + a.z * d.z, vb = -(b.x * d.x + b.z * d.z);
    const att = va >= vb ? this : other;
    return { attackerId: att.id, attackerDriverId: att.driverId, closingSpeed: va + vb };
  }

  private zoneOf(p: { x: number; y: number; z: number }): Zone {
    _v.set(p.x, p.y, p.z);
    this.object.worldToLocal(_v);
    const g = this.asset.lod0;
    const zc = (g.minZ + g.maxZ) / 2, hl = (g.maxZ - g.minZ) / 2;
    const fz = (_v.z - zc) / hl, fx = _v.x / g.halfW;
    if (Math.abs(fz) > 0.62 && Math.abs(fz) * 1.1 > Math.abs(fx)) return fz < 0 ? 'front' : 'rear';
    return fx > 0 ? 'right' : 'left';
  }

  private sync() {
    const b = this.physics.body;
    const t = b.translation(), r = b.rotation();
    this.object.position.set(t.x, t.y, t.z);
    this.object.quaternion.set(r.x, r.y, r.z, r.w);
    this.physics.wheels.forEach((w, i) => {
      const o = this.wheelObjs[i];
      o.pivot.position.set(w.hp.x, w.hp.y - w.len, w.hp.z);
      o.pivot.rotation.set(0, -w.steer, 0);
      o.pivot.scale.y = w.flat ? 0.8 : 1;
      o.spin.rotation.x = -w.spin;
    });
    this.syncGround();
  }

  /** Lay the contact shadow and light pools on the road: mean wheel contact plane, body heading. */
  private syncGround() {
    const ws = this.physics.wheels;
    const b = this.physics.body;
    const t = b.translation();
    let n = 0, gy = 0;
    _n.set(0, 0, 0);
    for (const w of ws) if (w.contact) { n++; gy += w.point.y; _n.add(w.normal); }
    if (n) {
      gy /= n; _n.normalize();
      this.groundY = gy;
      const h = t.y - gy;
      this.rideH = this.rideH < 0 ? h : this.rideH + (h - this.rideH) * 0.05;
    } else {
      _n.set(0, 1, 0);
      // it has not stood anywhere yet: a car being built 400 m down for the player (prepare.ts) laid its shadow on the street all the same, a black
      // patch on the crossing at the end of the opening film, where the car above it was hidden
      if (this.rideH < 0) this.groundY = t.y;
    }
    // airborne / rolled: fade with height above the last ground seen
    const lift = Math.max(0, t.y - this.groundY - Math.max(0, this.rideH));
    const up = _v2.set(0, 1, 0).applyQuaternion(this.object.quaternion);
    const upright = THREE.MathUtils.clamp((up.y - 0.3) / 0.5, 0, 1);
    const shOp = Math.max(0, 1 - lift / 2.2) * (0.35 + 0.65 * upright);
    if (this.shadowMat) this.shadowMat.opacity = shOp; else bindNum(this.shadowMesh, 'objOpacity', shOp);
    // basis: up = ground normal, forward = body -Z projected onto the ground
    const f = _v.set(0, 0, -1).applyQuaternion(this.object.quaternion);
    f.addScaledVector(_n, -f.dot(_n));
    if (f.lengthSq() < 1e-4) f.set(0, 0, -1);
    f.normalize();
    const r = _v3.crossVectors(f, _n).normalize();
    _m.makeBasis(r, _n, f.negate());
    this.ground.quaternion.setFromRotationMatrix(_m);
    // under the body origin, on the plane through the contacts
    const gyHere = n ? gy : this.groundY;
    this.ground.position.set(t.x, gyHere + 0.012, t.z);
  }

  // ============================================================ lights (see lighting.ts)
  /** Real-light request for the CarLightPool: headlamp centre + aim, rear glow. */
  lightCandidate(cam: THREE.Vector3): LightCandidate | null {
    const alive = this.stage !== 'destroyed';
    const headOn = alive && this.lights.head && !this.components.headlamps;
    const brake = alive && this.brakeLight && !this.components.taillamps;
    const tail = alive && this.lights.head && !this.components.taillamps;
    const beacon = alive && this.lights.beacon && !!this.beaconLocal;
    const reverse = alive && this.physics.reverse && !this.components.taillamps;
    // a cab's rear compartment at night (engine on, the player's cab): a dim practical over the back
    // seat so the partition and the bench back read; a door opening still takes the full dome lamp
    const cabRear = alive && !this.domeOn && this.asset.spec.cls === 'taxi' && this.engine.running && (this.driverId === 'player' || this.isPlayer) && !!this.domeLocal && groundLightLevel() > 0.3;
    const dome = this.domeOn || cabRear;
    const dash = headOn && this.engine.running && (this.driverId === 'player' || this.isPlayer) && !!this.domeLocal;
    if (!headOn && !brake && !tail && !beacon && !reverse && !dome) return null;
    const g = this.asset.lod0;
    const c = this.cand;
    if (beacon) {
      this.object.localToWorld(this.candBeacon.pos.copy(this.beaconLocal!));
      this.candBeacon.angle = this.t * Math.PI * 2 * 1.3 + this.object.rotation.y; // ~78 rpm, like a period gumball
      c.beacon = this.candBeacon;
    } else c.beacon = null;
    if (headOn) {
      const hs = g.lamps.head;
      let y = 0.7;
      if (hs.length) y = hs.reduce((a, p) => a + p[1], 0) / hs.length;
      // just ahead of the bumper, so the car's own nose doesn't shadow the beam
      this.object.localToWorld(this.candHead.pos.set(0, y + 0.05, g.minZ - 0.4));
      this.object.localToWorld(this.candHead.target.set(1.0, y - 0.2, g.minZ - 20)); // down the road, a touch to the kerb (right)
      c.head = this.candHead;
    } else c.head = null;
    if (brake || tail || reverse) {
      this.object.localToWorld(this.candRear.pos.set(0, 0.8, g.maxZ + 0.6));
      this.candRear.brake = brake; this.candRear.reverse = reverse;
      c.rear = this.candRear;
    } else c.rear = null;
    if (dome) { this.object.localToWorld(this.candDome.pos.copy(this.domeLocal!).add(cabRear ? this.rearDomeOffset : ZERO3)); this.candDome.scale = cabRear ? 0.22 : 1; c.dome = this.candDome; } else c.dome = null;
    if (dash) { const d = this.seatLocal('driver'); this.object.localToWorld(this.candDash.pos.set(d.x, this.dashY, d.z - 0.66)); c.dash = this.candDash; } else c.dash = null;
    c.dist2 = this.object.position.distanceToSquared(cam);
    c.priority = this.driverId === 'player' || this.isPlayer ? 1 : 0;
    return c;
  }
  private readonly rearDomeOffset = new THREE.Vector3(0, -0.05, 0.45);
  /** Set by gameplay / the test lot so the player's car always gets real light first. */
  isPlayer = false;
  setRealLights(head: boolean, rear: boolean) { this.real.head = head; this.real.rear = rear; this.updateGroundLights(); }
  /**
   * Wet asphalt at night: each lit lamp leaves a long reflection streaking toward the viewer
   * (headlamps warm white, tail lamps dim red, brake lamps bright red). `level` = wetness x night.
   */
  updateReflections(cam: THREE.Vector3, level: number) {
    const alive = this.stage !== 'destroyed';
    const headOn = alive && this.lights.head && !this.components.headlamps;
    const brake = alive && this.brakeLight && !this.components.taillamps;
    const tail = alive && this.lights.head && !this.components.taillamps;
    const g = this.asset.lod0;
    if (!this.streaks.length) {
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(streakGeometry(), streakMaterials().head); m.renderOrder = -1; m.frustumCulled = false; m.visible = false; this.scene.add(m); this.streaks.push(m); }
    }
    const show = level > 0.01;
    const lamps: [THREE.Vector3, THREE.Material, boolean][] = [];
    const sm = streakMaterials();
    for (const sx of [-1, 1]) lamps.push([new THREE.Vector3(sx * g.halfW * 0.72, 0, g.minZ - 0.05), sm.head, show && headOn]);
    for (const sx of [-1, 1]) lamps.push([new THREE.Vector3(sx * g.halfW * 0.8, 0, g.maxZ + 0.05), brake ? sm.brake : sm.tail, show && (brake || tail)]);
    this.object.updateMatrixWorld();
    lamps.forEach(([lp, mat, on], i) => {
      const m = this.streaks[i];
      m.visible = on;
      if (!on) return;
      const w = this.object.localToWorld(lp.clone());
      const dx = cam.x - w.x, dz = cam.z - w.z, d = Math.hypot(dx, dz) || 1;
      // a lamp only reflects toward a viewer it faces (front lamps forward, rear lamps back)
      const out = this.object.localToWorld(lp.clone().setZ(lp.z + (i < 2 ? -1 : 1))).sub(w);
      if (out.x * dx + out.z * dz <= 0) { m.visible = false; return; }
      // the engine's wet mask: no streak on a dry spot; the streak runs only as far as the road stays wet
      const wet0 = wetAt(w.x, w.z);
      if (wet0 < 0.15) { m.visible = false; return; }
      let len = Math.min(d * 0.85, 4 + 9 * level);
      for (let t = 1; t <= 6; t++) { const f = t / 6; if (wetAt(w.x + (dx / d) * len * f, w.z + (dz / d) * len * f) < 0.15) { len *= (t - 0.5) / 6; break; } }
      m.material = mat;
      m.position.set(w.x, this.groundY + 0.015, w.z);
      m.rotation.set(0, Math.atan2(dx, dz), 0);
      // a rougher (less flooded) surface and a far viewer both smear it wider and longer
      m.scale.set((0.3 + 0.25 * (1 - wet0) + 0.012 * d) * (0.7 + 0.3 * wet0), 1, len * (0.85 + 0.15 * Math.min(1, d / 30)));
    });
  }
  private updateGroundLights() {
    const night = groundLightLevel();
    const alive = this.stage !== 'destroyed';
    const headOn = alive && this.lights.head && !this.components.headlamps;
    const brake = alive && this.brakeLight && !this.components.taillamps;
    const tail = alive && this.lights.head && !this.components.taillamps;
    // the decal pool stays under a real headlight too: the spot is a round cone that lights kerbs
    // and cars, the decal gives the wide, flat low-beam spread a circular cone can't
    this.headPool.visible = night > 0.02 && headOn;
    this.rearPool.visible = night > 0.02 && (brake || tail) && !this.real.rear;
    const gm = groundLightMats();
    this.rearPool.material = brake ? gm.brake : gm.tail;
  }

  // ============================================================ local dents
  /**
   * Push the body in around a world-space point (on top of the zone morphs): a crater of
   * `amount` metres falling off over `radius`, with a little crumple noise. The shared asset
   * geometry is cloned on the first dent so other cars of the same model stay straight.
   */
  /**
   * Roof crush (rollover, a fall onto the roof): the roof and pillars push straight down around a
   * body-local point, the screens crack and, if it is deep, the side glass bursts. Logged with the
   * dents (repair() restores it).
   */
  roofCrush(local: THREE.Vector3, amount: number) {
    const seed = this.variant.seed * 13.1 + this.dentLog.length * 7.7;
    this.queueDent({ x: local.x, y: local.y, z: local.z, amount, radius: 0.9, seed, down: true });
    // the cabin folds, not just the roof skin: the A-pillar tops bow inward (both sides) and the
    // door tops on the side that took it buckle in at the belt
    const sp = this.asset.spec, g = sp.gh, mid = sMid(sp);
    if (amount > 0.06) {
      for (const sx of [-1, 1]) this.queueDent({ x: sx * g.roofHalfW, y: g.roofY - 0.12, z: g.sA1 - mid + 0.05, amount: amount * 0.55, radius: 0.42, seed: seed + sx });
      const side = Math.sign(local.x) || 1;
      this.queueDent({ x: side * this.asset.lod0.halfW, y: sp.beltY + 0.04, z: (g.sA0 + g.sC0) / 2 - mid, amount: amount * 0.45, radius: 0.75, seed: seed + 3 });
      this.queueDent({ x: side * g.roofHalfW, y: g.roofY - 0.1, z: (g.sA1 + g.sC1) / 2 - mid, amount: amount * 0.5, radius: 0.55, seed: seed + 5 }); // the roof rail
    }
    const moved = 0;
    this.roofCrushed = Math.max(this.roofCrushed, amount);
    for (const pane of ['front', 'rear'] as const) if (this.components.glass[pane] < 1) this.setGlass(pane, 1, this.lastSource);
    if (amount > 0.12) for (const pane of ['left', 'right'] as const) if (this.components.glass[pane] < 2) this.setGlass(pane, 2, this.lastSource);
    this.emit('component', { vehicleId: this.id, kind: 'part', detail: `roofCrush:${amount.toFixed(2)}`, source: this.lastSource } satisfies ComponentEvent);
    return moved;
  }
  /** Deepest roof crush so far (m); 0 after repair(). */
  roofCrushed = 0;

  dent(point: { x: number; y: number; z: number }, amount: number, radius = 0.55, shape?: DentShape) {
    this.object.updateMatrixWorld();
    const lp = this.object.worldToLocal(_v.set(point.x, point.y, point.z));
    const d: DentOp = { x: lp.x, y: lp.y, z: lp.z, amount, radius, seed: this.variant.seed * 13.1 + this.dentLog.length * 7.7, ...(shape ? { shape } : {}) };
    this.queueDent(d);
    return 0;
  }

  /** Base (undented) body/hood geometry for the current detail level. */
  private baseGeo() {
    const h = this.hero;
    return { body: h ? h.body : this.asset.lod0.body, hood: h ? h.hood : this.asset.lod0.hood };
  }

  private ensureDentGeo() {
    if (!this.dentGeo) {
      const base = this.baseGeo();
      const body = dentCopy(base.body);
      this.bodyMesh.geometry = body;
      let hood: THREE.BufferGeometry | null = null;
      const hm = this.hoodPivot?.children[0] as THREE.Mesh | undefined;
      if (hm && base.hood) { hood = dentCopy(base.hood); hm.geometry = hood; }
      const extra = new Map<string, THREE.BufferGeometry>();
      for (const name of [...this.doors.map((d) => d.name), 'trunk', 'bumperF', 'bumperR']) {
        const p = this.parts[name];
        if (!p) continue;
        const c = dentCopy(p.mesh.geometry); p.mesh.geometry = c; extra.set(name, c);
      }
      this.dentGeo = { body, hood, extra };
    }
  }
  /** Drop the dented copies (repair, hero swap, dispose); `restore` puts the clean meshes back. */
  private dropDentGeo(restore: boolean) {
    if (!this.dentGeo) return;
    this.dentGeo.body.dispose(); this.dentGeo.hood?.dispose();
    for (const g of this.dentGeo.extra.values()) g.dispose();
    if (restore) {
      const base = this.baseGeo(), g = this.hero ?? this.asset.lod0;
      this.bodyMesh.geometry = base.body;
      const hm = this.hoodPivot?.children[0] as THREE.Mesh | undefined;
      if (hm && base.hood) hm.geometry = base.hood;
      this.doors.forEach((d, i) => { const p = this.parts[d.name], ng = g.doors[i]?.geo; if (p && ng) p.mesh.geometry = ng; });
      if (this.parts.trunk && g.trunkLid) this.parts.trunk.mesh.geometry = g.trunkLid.geo;
      for (const name of ['bumperF', 'bumperR'] as const) { const p = this.parts[name], ng = g[name]; if (p && ng) p.mesh.geometry = ng; }
    }
    this.dentGeo = null;
  }
  /** Displace the dented copies around a dent; returns the moved vertex indices per geometry (normals untouched). */
  private displaceDent(dd: DentOp): DentMoved {
    this.ensureDentGeo();
    const { amount, radius, seed } = dd;
    const g = this.asset.lod0;
    // push toward the body's core (horizontal mostly: cars crumple, they don't flatten)
    const core = _v2.set(0, g.height * 0.45, (g.minZ + g.maxZ) / 2);
    const dirAt = (x: number, y: number, z: number, out: THREE.Vector3) => out.set(core.x - x, (core.y - y) * 0.35, core.z - z).normalize();
    // the wheel arches hold their shape (the wheels stay outside the dent): no deformation within
    // the arch opening plus a 4 cm lip, full deformation 24 cm beyond it
    const arches = g.wheels.map((w) => ({ z: w.z, y: w.y, r: w.r, side: w.side }));
    const archHold = (x: number, y: number, z: number) => {
      let k = 1;
      for (const a of arches) {
        if (x * a.side < 0.2) continue;
        const dyz = Math.hypot(y - a.y, z - a.z);
        k = Math.min(k, smoothstep01((dyz - (a.r + 0.06)) / 0.2));
      }
      return k;
    };
    const one = (geo: THREE.BufferGeometry) => {
      const pos = geo.getAttribute('position') as THREE.BufferAttribute;
      const r2 = radius * radius;
      const d = _v3;
      const moved: number[] = [];
      const pole = dd.shape && 'pole' in dd.shape, flat = dd.shape && 'flat' in dd.shape ? dd.shape.flat : null;
      // the pole's line of travel into the car (horizontal): the channel is measured across it and
      // runs back from the contact into the nose (the bumper face sits ahead of the grille)
      const pd = pole ? dirAt(dd.x, dd.y, dd.z, new THREE.Vector3()).setY(0).normalize() : null;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const dx = x - dd.x, dy = y - dd.y, dz = z - dd.z;
        // a pole dents a vertical channel: distance across it only (horizontal), fading out ~0.5 m
        // above and below the contact; a wall pushes a broad area back flat
        let q: number;
        let depthK = 1;
        if (pd) {
          if (Math.abs(dy) > 0.6) continue;
          const along = dx * pd.x + dz * pd.z, across = dx * pd.z - dz * pd.x;
          if (along < -0.08 || along > 0.6) continue;
          depthK = 1 - smoothstep01((along - 0.25) / 0.35);
          q = across * across;
        }
        else q = dx * dx + dy * dy + dz * dz;
        if (q > r2) continue;
        let f = 1 - Math.sqrt(q) / radius;
        if (pole) f *= (1 - smoothstep01((Math.abs(dy) - 0.3) / 0.3)) * depthK;
        if (flat) f = smoothstep01(f / 0.45); // a plateau: the face goes back flat, the edges fold
        const hold = archHold(x, y, z);
        if (hold <= 0) continue;
        const crumple = 0.75 + 0.5 * Math.sin(x * 23.7 + seed) * Math.sin(y * 19.3 - seed) * Math.sin(z * 17.9 + seed * 0.5);
        if (dd.down && y < this.asset.spec.beltY - 0.02) continue; // the crush stops at the belt line
        if (dd.down) d.set(-x * 0.08, -1, 0).normalize(); // roof crush: straight down, pillars bowing in a little
        else if (flat) d.set(flat[0], flat[1], flat[2]);
        else dirAt(x, y, z, d);
        const k = amount * (flat ? f : f * f * (3 - 2 * f)) * (flat ? 0.9 + 0.2 * (crumple - 0.75) : crumple) * hold;
        pos.setXYZ(i, x + d.x * k, y + d.y * k, z + d.z * k);
        moved.push(i);
      }
      if (moved.length) pos.needsUpdate = true;
      return moved;
    };
    const extra = new Map<string, number[]>();
    for (const [name, geo] of this.dentGeo!.extra) { if (this.components.detached?.includes(name)) continue; const m = one(geo); if (m.length) extra.set(name, m); }
    return { body: one(this.dentGeo!.body), hood: this.dentGeo!.hood ? one(this.dentGeo!.hood) : [], extra };
  }
  /** Re-light the dented area: normals only around the moved vertices. */
  private fixDentNormals(m: DentMoved) {
    if (!this.dentGeo) return;
    partialNormals(this.dentGeo.body, m.body);
    if (this.dentGeo.hood) partialNormals(this.dentGeo.hood, m.hood);
    for (const [name, mv] of m.extra) { const g = this.dentGeo.extra.get(name); if (g) partialNormals(g, mv); }
  }
  /** Apply a dent at once (replays: the hero swap, spawn-time dings). Collisions queue theirs (queueDent). */
  private applyDent(dd: DentOp) {
    const m = this.displaceDent(dd);
    this.fixDentNormals(m);
    return m.body.length + m.hood.length + [...m.extra.values()].reduce((a, x) => a + x.length, 0);
  }
  /**
   * Collision dents are spread over frames and capped across cars (oversight: a pile-up must not
   * deform every car in one frame): each dent is three steps (copy the mesh if needed, move the
   * vertices, re-light around them), one step per car update, and only DEFORM_SLOTS cars at a time
   * hold a slot; the rest wait their turn.
   */
  private queueDent(dd: DentOp) { this.noteDentChips(dd); this.dentLog.push(dd); this.dentJobs.push({ op: dd, stage: this.dentGeo ? 1 : 0, moved: null }); }
  private dentJobs: { op: DentOp; stage: number; moved: DentMoved | null }[] = [];
  /** Feed the paint's chip mask: the deepest DENT_SLOTS dents (a newer dent near an old one merges into it). */
  private chipSlots: { x: number; y: number; z: number; r: number; a: number }[] = [];
  private noteDentChips(dd: DentOp) {
    if (dd.down) return; // roof crush: the pillars buckle, the paint mostly holds
    const near = this.chipSlots.find((c) => Math.hypot(c.x - dd.x, c.y - dd.y, c.z - dd.z) < Math.min(c.r, dd.radius) * 0.5);
    if (near) { near.a += dd.amount; near.r = Math.max(near.r, dd.radius); }
    else { this.chipSlots.push({ x: dd.x, y: dd.y, z: dd.z, r: dd.radius, a: dd.amount }); this.chipSlots.sort((a, b) => b.a - a.a); this.chipSlots.length = Math.min(this.chipSlots.length, DENT_SLOTS); }
    this.syncChips();
  }
  private syncChips() {
    const d = this.mats.u.dents;
    for (let i = 0; i < DENT_SLOTS; i++) {
      const c = this.chipSlots[i];
      (d.p[i].value as THREE.Vector4).set(c?.x ?? 0, c?.y ?? -99, c?.z ?? 0, c?.r ?? 0.001);
      (d.a[i >> 2].value as THREE.Vector4).setComponent(i & 3, c?.a ?? 0);
    }
  }
  private pumpDents() {
    if (!this.dentJobs.length) { deforming.delete(this); return; }
    if (!deforming.has(this)) { if (deforming.size >= DEFORM_SLOTS[this.quality]) return; deforming.add(this); }
    const j = this.dentJobs[0];
    if (j.stage === 0) { this.ensureDentGeo(); j.stage = 1; return; }
    if (j.stage === 1) { j.moved = this.displaceDent(j.op); j.stage = 2; return; }
    this.fixDentNormals(j.moved!);
    this.dentJobs.shift();
    if (!this.dentJobs.length) this.dentsDone();
  }
  /**
   * Run one stage of the queued dents now, outside the per-frame deform slots (a prepared spawn applies its spawn-time
   * dings before it is drawn, so the dented copies are what gets built). Returns true while dents remain.
   */
  stepDents(): boolean {
    const j = this.dentJobs[0];
    if (!j) return false;
    if (j.stage === 0) { this.ensureDentGeo(); j.stage = 1; }
    else if (j.stage === 1) { j.moved = this.displaceDent(j.op); j.stage = 2; }
    else { this.fixDentNormals(j.moved!); this.dentJobs.shift(); if (!this.dentJobs.length) this.dentsDone(); }
    return this.dentJobs.length > 0;
  }
  /** Cars mid-deformation right now (capped by DEFORM_SLOTS). */
  static get deformingNow() { return deforming.size; }
  /** Dents waiting to be applied (0 when the car's mesh is up to date). */
  get pendingDents() { return this.dentJobs.length; }

  // ============================================================ hero detail (player + near ring)
  private hero: GeneratedModel | null = null;
  get isHero() { return !!this.hero; }
  /** Which hero mesh it has, when it has one. */
  heroDetail: HeroDetail = 'near';
  /**
   * Swap LOD0 to the hero mesh (smooth curvature, 48-segment wheels with tread geometry, ~40k
   * tris) or back. Dents are replayed on the new mesh. Use updateHeroRing() rather than calling
   * this directly.
   */
  setHero(on: boolean, now = false, detail: HeroDetail = 'near'): boolean {
    if (on === !!this.hero && (!on || this.heroDetail === detail)) { if (this.heroStage) this.endHeroStage(); return true; }
    const old = this.hero;
    if (on) {
      // never generate on the frame: use the mesh only once the worker has delivered it
      const ready = heroModelIfReady(this.asset.spec, this.variant, detail);
      if (!ready) { void requestHeroModel(this.asset.spec, this.variant, detail).catch(() => undefined); return false; }
      // and never build its render objects on the frame either: stand-ins draw it first, a batch per call
      if (!now && !this.stageHero(ready)) return false;
      holdHero(ready);
      this.endHeroStage();
      this.hero = ready; this.heroDetail = detail;
    } else { if (this.heroStage) this.endHeroStage(); this.hero = null; }
    // gap grime and cavity occlusion (physical tiers, hero cars): one field per model, built off the frame
    this.cavUnsub?.(); this.cavUnsub = null;
    if (this.hero && this.quality !== 'low') {
      const l0 = this.asset.lod0;
      this.cavUnsub = requestCavity(this.asset, () => [l0.body, l0.hood, l0.bumperF, l0.bumperR, l0.trunkLid?.geo, ...l0.doors.map((d) => d.geo)], (f) => { if (!this.disposed) this.mats.setCavity(f, PASSENGER.has(this.asset.spec.cls) ? 1 : 0.35 /* a slab side's seams grew wide black blotches */); });
    } else this.mats.setCavity(null);
    const g = this.hero ?? this.asset.lod0;
    this.dropDentGeo(false); // the new detail level's meshes go on just below
    this.bodyMesh.geometry = g.body;
    this.bodyMesh.updateMorphTargets();
    const hm = this.hoodPivot?.children[0] as THREE.Mesh | undefined;
    if (hm && g.hood) { hm.geometry = g.hood; hm.updateMorphTargets(); }
    for (const name of ['bumperF', 'bumperR'] as const) { const p = this.parts[name], ng = g[name]; if (p && ng) { p.mesh.geometry = ng; p.mesh.updateMorphTargets(); } }
    this.doors.forEach((d, i) => { const p = this.parts[d.name], ng = g.doors[i]?.geo; if (p && ng) { p.mesh.geometry = ng; p.mesh.updateMorphTargets(); } });
    if (this.steerMesh && g.steering) this.steerMesh.geometry = g.steering.geo;
    { const p = this.parts.trunk; if (p && g.trunkLid) { p.mesh.geometry = g.trunkLid.geo; p.mesh.updateMorphTargets(); } }
    this.wheelObjs.forEach((o, i) => {
      const w = this.asset.lod0.wheels[i];
      const lvl = o.lod.levels[0].object;
      lvl.traverse((m) => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).geometry = w.side > 0 ? g.wheelR : g.wheelL; });
    });
    // re-apply the dents to the new mesh through the same frame-spread queue (a swap mid-pile-up must not
    // replay every dent in one frame)
    this.dentJobs = this.dentLog.map((op) => ({ op, stage: 0, moved: null }));
    if (this.one) { if (this.dentJobs.length) this.one.waiting = true; else this.one.setModel(g); }
    if (!this.dentJobs.length) deforming.delete(this);
    this.refreshDamage(true);
    if (old) releaseHero(old); // after the swap: our meshes are off it
    return true;
  }
  /** Each mesh setHero re-points, with the geometry it gets from `g`. */
  private lod0Swaps(g: GeneratedModel): [THREE.Mesh, THREE.BufferGeometry][] {
    const out: [THREE.Mesh, THREE.BufferGeometry][] = [[this.bodyMesh, g.body]];
    const hm = this.hoodPivot?.children[0] as THREE.Mesh | undefined;
    if (hm && g.hood) out.push([hm, g.hood]);
    for (const name of ['bumperF', 'bumperR'] as const) { const p = this.parts[name], ng = g[name]; if (p && ng) out.push([p.mesh, ng]); }
    this.doors.forEach((d, i) => { const p = this.parts[d.name], ng = g.doors[i]?.geo; if (p && ng) out.push([p.mesh, ng]); });
    if (this.steerMesh && g.steering) out.push([this.steerMesh, g.steering.geo]);
    { const p = this.parts.trunk; if (p && g.trunkLid) out.push([p.mesh, g.trunkLid.geo]); }
    this.wheelObjs.forEach((o, i) => {
      const w = this.asset.lod0.wheels[i];
      o.lod.levels[0].object.traverse((m) => { if ((m as THREE.Mesh).isMesh) out.push([m as THREE.Mesh, w.side > 0 ? g.wheelR : g.wheelL]); });
    });
    return out;
  }
  /**
   * Hero swap staging. three builds a node graph per new material + geometry layout (morph targets by id) the first
   * time it draws one, and caches it while any render object uses it: the swap re-points ~40 meshes at new
   * geometries, which was 0.2-0.4 s in one frame on Low (perf's car-enter, the player's car a second after the
   * carjack). Stand-ins (the car's own materials on the hero geometries) draw 400 m below a few per call; the swap
   * then finds every graph built. They stay (hidden) a few frames after it, until the car's own meshes hold them.
   */
  private heroStage: { model: GeneratedModel; group: THREE.Group; queue: THREE.Mesh[]; settle: number } | null = null;
  private heroStageOld: { group: THREE.Group; frames: number } | null = null;
  /** A hero swap is being staged (updateHeroRing stages one car at a time). */
  get heroStaging() { return !!this.heroStage; }
  private stageHero(g: GeneratedModel): boolean {
    if (this.one) return true; // the joined hero mesh has the same layout and materials: nothing to build
    let s = this.heroStage;
    if (s && s.model !== g) { this.endHeroStage(); s = null; }
    if (!s) {
      const parent = this.object.parent; if (!parent) return true;
      const group = new THREE.Group(); group.name = 'hero-stage'; group.userData.mv = this.object.userData.mv;
      group.position.copy(this.object.position); group.position.y -= 400; group.quaternion.copy(this.object.quaternion);
      const queue: THREE.Mesh[] = [];
      for (const [m, geo] of this.lod0Swaps(g)) {
        if (m.geometry === geo) continue;
        const sm = new THREE.Mesh(geo, m.material);
        sm.receiveShadow = m.receiveShadow; sm.castShadow = false; sm.frustumCulled = false; sm.visible = false;
        sm.updateMorphTargets(); group.add(sm); queue.push(sm);
      }
      parent.add(group); group.updateMatrixWorld(true);
      holdHero(g);
      s = this.heroStage = { model: g, group, queue, settle: 2 };
    }
    let n = 0;
    while (s.queue.length && n < HERO_STAGE_BUDGET) { const m = s.queue.shift()!; m.visible = true; n += Math.max(1, m.geometry.groups.length || 1); }
    if (n) return false; // that batch draws on the next frame
    return --s.settle <= 0;
  }
  private endHeroStage() {
    const s = this.heroStage; if (!s) return;
    this.heroStage = null;
    releaseHero(s.model);
    this.retireStage();
    for (const m of s.group.children) m.visible = false;
    this.heroStageOld = { group: s.group, frames: 3 };
  }
  private retireStage() {
    const o = this.heroStageOld; if (!o) return;
    this.heroStageOld = null;
    o.group.removeFromParent();
    for (const m of o.group.children) m.dispatchEvent({ type: 'dispose' } as never); // three drops their render objects (geometry and materials are the car's)
  }
  /** Start building this car's hero mesh in the background (e.g. at spawn for the player). */
  prefetchHero() { return requestHeroModel(this.asset.spec, this.variant); }
  /** Damage zone weights (front, rear, left, right), shared by every panel mesh's userData.dmgW. */
  private dmgW = new THREE.Vector4();
  private dentLog: { x: number; y: number; z: number; amount: number; radius: number; seed: number; down?: boolean }[] = [];
  private mismatchPart: THREE.Mesh | null = null;
  private hornBadge: { tex: THREE.Texture; mat: THREE.Material | null; geo: THREE.BufferGeometry } | null = null;

  // ============================================================ detachable parts (hood, bumpers)
  private holdsAsset = false;
  /** Warm-up only (VehicleInit.warm): every damage-morphed panel drawn with a stand-in of its layout (morphProxy). */
  useMorphProxies(proxy: (g: THREE.BufferGeometry) => THREE.BufferGeometry) {
    // every mesh drawing one of the asset's morphed panels (body, hood, bumpers, doors, deck lid), wherever it hangs
    const l = this.asset.lod0;
    const panels = new Set([l.body, l.hood, l.bumperF, l.bumperR, l.trunkLid?.geo, ...l.doors.map((d) => d.geo)].filter(Boolean));
    this.one?.useProxy();
    this.object.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.layers.mask && panels.has(m.geometry)) { m.geometry = proxy(m.geometry); m.updateMorphTargets(); } });
  }
  private parts: Record<string, { mesh: THREE.Mesh; holder: THREE.Object3D; body: RAPIER.RigidBody | null; sag: number } | undefined> = {};
  /** Doors (LOD0 passenger cars): open amount 0..1 (1 = ~70°), animated toward `target`. */
  private doors: { name: string; side: 1 | -1; z0: number; z1: number; pivot: THREE.Group; angle: number; vel: number; target: number }[] = [];
  private prevVel = new THREE.Vector3();
  private lid: { pivot: THREE.Group; angle: number; vel: number; target: number } | null = null;
  private scuffs!: THREE.InstancedMesh;
  private scuffN = 0;
  private steerPivot: THREE.Group | null = null;
  private steerMesh: THREE.Mesh | null = null;
  private steerAxis = new THREE.Vector3(0, 0, 1);
  private partDebris: { mesh: THREE.Mesh; body: RAPIER.RigidBody }[] = [];
  /** Parts currently off the car. */
  get detachedParts(): string[] { return [...(this.components.detached ?? [])]; }
  /**
   * Knock a part off: it becomes a physics body (debris) that keeps the dents and paint it had.
   * `push` (world, m/s) adds to the car's velocity. Returns false if already off or not present.
   */
  detachPart(name: 'hood' | 'trunk' | 'bumperF' | 'bumperR' | `door${number}`, push?: { x: number; y: number; z: number }, source: string | null = null): boolean {
    const part = this.parts[name];
    const list = (this.components.detached ??= []);
    if (!part || list.includes(name)) return false;
    list.push(name);
    this.object.updateMatrixWorld();
    const mesh = part.mesh;
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const c = bb.getCenter(new THREE.Vector3()), half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    // debris copy in world space (the car's own mesh just hides, so repair() is trivial)
    const debris = new THREE.Mesh(geo, this.mats.array);
    debris.userData.mv = this.object.userData.mv; // drawn outside the car root: its values go with it
    debris.userData.dmgW = (mesh.userData.dmgW as THREE.Vector4 | undefined)?.clone(); // keeps the crumple it had
    // the part's own shadow flags: receiveShadow is in three's build key, so a mismatch built the panel's materials
    // again as it fell off (perf Low drive)
    debris.castShadow = true; debris.receiveShadow = mesh.receiveShadow;
    mesh.matrixWorld.decompose(debris.position, debris.quaternion, debris.scale);
    mesh.visible = false;
    // the plate rides on its bumper
    if (name !== 'hood') for (const pm of this.plateMeshes) if ((pm.position.z < 0) === (name === 'bumperF')) pm.visible = false;
    this.scene.add(debris);
    const lv = this.physics.body.linvel();
    const p = push ?? { x: 0, y: 0, z: 0 };
    const world = this.physics.world;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(debris.position.x, debris.position.y, debris.position.z)
      .setRotation({ x: debris.quaternion.x, y: debris.quaternion.y, z: debris.quaternion.z, w: debris.quaternion.w })
      .setLinvel(lv.x * 0.9 + p.x + (Math.random() - 0.5), lv.y + 1.5 + p.y + Math.random(), lv.z * 0.9 + p.z + (Math.random() - 0.5))
      .setAngvel({ x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 6 })
      .setLinearDamping(0.1).setAngularDamping(0.4).setCanSleep(true));
    // debris hits the world and props, not cars (it starts inside this car's chassis collider).
    // It joins the PROJECTILE membership so wheel rays (WORLD|VEHICLE|PROP) roll over it instead of
    // perching the car on a flat hood.
    world.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(0.03, half.x), Math.max(0.025, half.y), Math.max(0.03, half.z)).setTranslation(c.x, c.y, c.z)
      .setMass(name === 'hood' ? 22 : name.startsWith('door') ? 30 : 14).setFriction(0.6).setRestitution(0.2).setCollisionGroups(groups(G.PROJECTILE, G.WORLD | G.PROP)), body);
    this.partDebris.push({ mesh: debris, body });
    this.emit('component', { vehicleId: this.id, kind: 'part', detail: name, source, point: debris.position.clone() } satisfies ComponentEvent);
    return true;
  }
  // ---- doors: the engine's enter / exit / carjack animations drive these
  private doorFor(seat: SeatId) {
    const sl = this.seatLocal(seat), side = sl.x < 0 ? -1 : 1;
    let best: (typeof this.doors)[number] | null = null, bd = Infinity;
    for (const d of this.doors) if (d.side === side && !this.components.detached?.includes(d.name)) {
      const dz = sl.z < d.z0 ? d.z0 - sl.z : sl.z > d.z1 ? sl.z - d.z1 : 0;
      if (dz < bd) { bd = dz; best = d; }
    }
    return best;
  }
  /** Swing a seat's door toward `open` (0 closed … 1 wide, ~70°). Returns false if the car has no such door (or it is gone). */
  setDoor(seat: SeatId, open: number): boolean {
    const d = this.doorFor(seat);
    if (!d) return false;
    d.target = Math.max(0, Math.min(1, open));
    return true;
  }
  private _doorData: DoorData[] | null = null;
  /** Hinge, handles, doorway, seat and feet per seat, in the car's own space (doors.ts, docs/VEHICLES_DOORS.md). */
  get doorData(): readonly DoorData[] { return (this._doorData ??= doorData(this.asset.spec, this.asset.lod0)); }
  /** A point on a seat's door where the door is now, in the world: its handle, its inside pull, or any shut-door point in car space. */
  onDoor(seat: SeatId, what: 'handle' | 'pull' | P3 = 'handle'): THREE.Vector3 | null {
    const d = this.doorData.find((x) => x.seat === seat); if (!d) return null;
    this.object.updateMatrixWorld();
    return new THREE.Vector3(...onDoor(d, typeof what === 'string' ? d[what] : what, this.doorOpen(seat) ?? 0)).applyMatrix4(this.object.matrixWorld);
  }
  /** Current opening of a seat's door (0..1); null when there is none. */
  doorOpen(seat: SeatId): number | null { const d = this.doorFor(seat); return d ? d.angle : null; }
  /** Deck lid: open toward `open` (0..1, ~65°) for trunk access. False on cars without one (wagons, trucks). */
  setTrunkLid(open: number): boolean {
    if (!this.lid || this.components.detached?.includes('trunk')) return false;
    this.lid.target = Math.max(0, Math.min(1, open));
    return true;
  }
  trunkLidOpen(): number | null { return this.lid && !this.components.detached?.includes('trunk') ? this.lid.angle : null; }
  /**
   * Low-speed knock (sim fenderBender): a shallow dent and scuff marks on the struck panel.
   * `where` = the zone that took it, or a world point; `other` = the other car's id (for events).
   */
  fenderBender(where: Zone | { x: number; y: number; z: number }, other: string | null = null) {
    const g = this.asset.lod0;
    this.object.updateMatrixWorld();
    let lp: THREE.Vector3;
    if (typeof where === 'string') {
      const r = () => (Math.random() - 0.5);
      const zc = (g.minZ + g.maxZ) / 2;
      lp = where === 'front' ? new THREE.Vector3(r() * g.halfW, 0.45, g.minZ + 0.12)
        : where === 'rear' ? new THREE.Vector3(r() * g.halfW, 0.5, g.maxZ - 0.12)
        : new THREE.Vector3((where === 'right' ? 1 : -1) * (g.halfW - 0.03), 0.6, zc + r() * (g.maxZ - g.minZ) * 0.6);
    } else lp = this.object.worldToLocal(new THREE.Vector3(where.x, where.y, where.z));
    const zone = typeof where === 'string' ? where : this.zoneOf(where as THREE.Vector3);
    this.dent(this.object.localToWorld(lp.clone()), 0.012, 0.3);
    // scuffs: two or three streaks across the panel, facing out of it
    this.addScuffs(lp, zone, null, 3, 1);
    this.zones[zone] = Math.min(1, this.zones[zone] + 0.02);
    this.refreshDamage(true);
    this.emit('component', { vehicleId: this.id, kind: 'part', detail: `scuff:${zone}${other ? ':' + other : ''}`, source: other } satisfies ComponentEvent);
  }
  /**
   * Scuff and scratch streaks on a panel (body-local point), laid along `slide` (body-local sliding
   * direction; random when null), stretched by `stretch`. They accumulate (ring buffer of
   * MAX_SCUFFS) until repair().
   */
  private addScuffs(lp: THREE.Vector3, zone: Zone, slide: THREE.Vector3 | null, count: number, stretch: number) {
    const n = new THREE.Vector3(zone === 'front' ? 0 : zone === 'rear' ? 0 : zone === 'right' ? 1 : -1, 0, zone === 'front' ? -1 : zone === 'rear' ? 1 : 0);
    const g = this.asset.lod0;
    // sit on the panel's face (the contact point can be a little inside or outside the skin)
    const p0 = lp.clone();
    if (zone === 'left' || zone === 'right') { p0.x = n.x * (g.halfW - 0.02); p0.z = Math.min(Math.max(p0.z, g.minZ + 0.95), g.maxZ - 0.95); } else p0.z = zone === 'front' ? g.minZ + 0.1 : g.maxZ - 0.1;
    p0.y = Math.min(Math.max(p0.y, 0.45), g.height * 0.6);
    // never over a wheel opening: lift onto the fender above the arch
    if (zone === 'left' || zone === 'right') for (const w of g.wheels) if (Math.hypot(p0.y - w.y, p0.z - w.z) < w.r + 0.14) p0.z = w.z + (w.front ? 1 : -1) * (w.r + 0.32); // onto the door side of the arch
    const t = (slide && slide.lengthSq() > 1e-4 ? slide.clone() : new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5)).addScaledVector(n, -0);
    t.addScaledVector(n, -t.dot(n));
    if (t.lengthSq() < 1e-6) t.set(0, 1, 0).cross(n);
    t.normalize();
    for (let k = 0; k < count; k++) {
      const i = this.scuffN++ % MAX_SCUFFS;
      const x = t.clone().applyAxisAngle(n, (Math.random() - 0.5) * 0.35);
      const y = new THREE.Vector3().crossVectors(n, x);
      const p = p0.clone().add(y.clone().multiplyScalar((Math.random() - 0.5) * 0.14)).addScaledVector(x, (Math.random() - 0.5) * 0.2).addScaledVector(n, 0.012 + k * 0.0015);
      const m = new THREE.Matrix4().makeBasis(x, y, n).setPosition(p);
      m.multiply(new THREE.Matrix4().makeScale((0.7 + Math.random() * 0.6) * stretch, 0.6 + Math.random() * 0.5, 1));
      this.scuffs.setMatrixAt(i, m);
    }
    this.scuffs.count = Math.min(MAX_SCUFFS, this.scuffN);
    this.scuffs.instanceMatrix.needsUpdate = true;
  }
  private scuffCool = 0;
  private carContactCool = 0;
  /** Body velocity as it went into the last world step (for closing speeds at impact). */
  readonly preVel = new THREE.Vector3();
  /** Every door shut (e.g. after the engine's enter animation). */
  closeAllDoors() { for (const d of this.doors) d.target = 0; }
  private updateDoors(dt: number) {
    const lv = this.physics.body.linvel();
    const vel = _v4.set(lv.x, lv.y, lv.z);
    // car acceleration in its own frame: braking (+z, the car faces -z) swings front-hinged doors open,
    // cornering throws the outer door open; airflow at speed blows them shut
    const acc = vel.clone().sub(this.prevVel).divideScalar(Math.max(1e-3, dt)).applyQuaternion(_q.copy(this.object.quaternion).invert());
    this.prevVel.copy(vel);
    const speed = Math.abs(this.physics.speed);
    for (const d of this.doors) {
      if (this.components.detached?.includes(d.name)) continue;
      const zone = d.side > 0 ? 'right' : 'left';
      const unlatched = this.zones[zone] > 0.55;
      if (unlatched) {
        const push = Math.max(0, acc.z) * 0.12 + Math.max(0, -d.side * acc.x) * 0.1 - speed * speed * 0.0012;
        d.vel += (push - d.angle * 1.5 - d.vel * 1.2) * dt * 6;
        d.angle = Math.max(0, Math.min(1.05, d.angle + d.vel * dt));
        if (d.angle === 0 || d.angle === 1.05) d.vel *= -0.3; // bang against the frame / the stop
      } else {
        // animated by the engine (enter / exit), or shut
        const k = Math.min(1, dt * 5);
        d.angle += (d.target - d.angle) * k;
        d.vel = 0;
      }
      d.pivot.rotation.y = d.side * d.angle * DOOR_SWING;
    }
    const lid = this.lid;
    if (lid && !this.components.detached?.includes('trunk')) {
      if (this.zones.rear > 0.6) {
        // latch sprung: the lid bounces on its hinges with the car's pitch and bumps
        const push = 0.35 - Math.max(0, -acc.z) * 0.05 + acc.y * 0.03;
        lid.vel += (push - lid.angle) * dt * 18 - lid.vel * dt * 3;
        lid.angle = Math.max(0, Math.min(1, lid.angle + lid.vel * dt));
      } else lid.angle += (lid.target - lid.angle) * Math.min(1, dt * 4);
      lid.pivot.rotation.x = -lid.angle * 1.13;
    }
  }

  /** Bumpers sag with their zone's damage, then come off; the hood flies on a hard front hit. */
  private updateParts(dt: number) {
    this.updateDoors(dt);
    if (this.steerPivot) {
      // the rim turns with the road wheels (~14:1); positive steer turns it clockwise as the driver sees it
      const front = this.physics.wheels.filter((w) => w.front);
      const turn = front.length ? (front.reduce((a, w) => a + w.steer, 0) / front.length) * 14 : 0;
      this.steerPivot.quaternion.setFromAxisAngle(this.steerAxis, -turn);
    }
    for (const [name, zone] of [['bumperF', 'front'], ['bumperR', 'rear']] as const) {
      const part = this.parts[name];
      if (!part || this.components.detached?.includes(name)) continue;
      const z = this.zones[zone];
      const target = Math.min(1, Math.max(0, (z - 0.3) / 0.4));
      part.sag += (target - part.sag) * Math.min(1, dt * 4);
      // one end drops (the side that took it), the bar twists down
      const side = Math.sign(this.zones.right - this.zones.left) || 1;
      part.holder.rotation.set((zone === 'front' ? 1 : -1) * part.sag * 0.1, 0, side * part.sag * 0.17);
      part.holder.position.y = -part.sag * 0.07;
    }
    for (const d of this.partDebris) {
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z); d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }
  private checkPartLoss(zone: Zone, sev: number, source: string | null) {
    // (0.7 is a 10 m/s speed change, where impactSeverity's third step starts)
    const fwd = _v4.set(0, 0, zone === 'front' ? -1 : 1).applyQuaternion(this.object.quaternion);
    if (zone === 'front' || zone === 'rear') {
      const name = zone === 'front' ? 'bumperF' : 'bumperR';
      if (this.zones[zone] > 0.82 || sev > 0.7) this.detachPart(name, { x: fwd.x * 1.5, y: 0.5, z: fwd.z * 1.5 }, source);
    }
    // the hood stays on, bent open, through one hard blow; it tears off on a very hard one or on a second big hit to a wrecked front
    if (zone === 'front' && (sev > 1.3 || (this.episode.front0 > 0.9 && sev > 0.5))) this.detachPart('hood', { x: fwd.x * 0.5, y: 3, z: fwd.z * 0.5 }, source);
    if (zone === 'rear' && (this.zones.rear > 0.92 || sev > 0.75)) this.detachPart('trunk', { x: fwd.x * 0.5, y: 2.5, z: fwd.z * 0.5 }, source);
    if ((zone === 'left' || zone === 'right') && (this.zones[zone] > 0.88 || sev > 0.6)) {
      const side = zone === 'right' ? 1 : -1;
      const out = _v4.set(side, 0.2, 0).applyQuaternion(this.object.quaternion);
      const d = this.doors.find((x) => x.side === side && !this.components.detached?.includes(x.name));
      if (d) this.detachPart(d.name as `door${number}`, { x: out.x * 2, y: 0.8, z: out.z * 2 }, source);
    }
    // a heavy side hit at a wheel tears it off (the hub and the stub axle give)
    // (by where the blow landed, not the zone label: a hit on a front wheel often reads as 'front')
    this.object.updateMatrixWorld();
    const lpw = this.object.worldToLocal(this.contact.point.clone());
    if (sev > 0.55 && Math.abs(lpw.x) > this.asset.lod0.halfW * 0.7) {
      const side = lpw.x > 0 ? 1 : -1;
      const lp = lpw;
      let best = -1, bd = Infinity;
      this.physics.wheels.forEach((w, i) => { if (w.side === side && !w.missing) { const dz = Math.abs(w.hp.z - lp.z); if (dz < bd) { bd = dz; best = i; } } });
      if (best >= 0 && bd < 1.1) this.detachWheel(best, source);
    }
  }
  /**
   * Tear a wheel off: it rolls away as a spinning debris body, that corner of the car drops onto
   * its hub and drags (sparks while moving), and the car pulls hard to that side. repair() refits it.
   */
  detachWheel(i: number, source: string | null = null): boolean {
    const w = this.physics.wheels[i], o = this.wheelObjs[i];
    const list = (this.components.detached ??= []);
    if (!w || !o || w.missing) return false;
    w.missing = true;
    list.push(`wheel${i}`);
    o.lod.visible = false;
    this.object.updateMatrixWorld();
    const wp = o.pivot.getWorldPosition(new THREE.Vector3());
    const g = this.asset.lod0;
    const debris = new THREE.Mesh(w.side > 0 ? g.wheelR : g.wheelL, this.mats.wheelArray);
    debris.userData.mv = this.object.userData.mv;
    debris.position.copy(wp); debris.quaternion.copy(this.object.quaternion); debris.castShadow = true;
    o.lod.levels[0].object.traverse((m) => { if ((m as THREE.Mesh).isMesh) debris.receiveShadow = m.receiveShadow; }); // the wheel's own (build key)
    this.scene.add(debris);
    const lv = this.physics.body.linvel();
    const out = _v4.set(w.side, 0, 0).applyQuaternion(this.object.quaternion);
    const axle = new THREE.Vector3(1, 0, 0).applyQuaternion(this.object.quaternion);
    const world = this.physics.world;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z)
      .setRotation({ x: debris.quaternion.x, y: debris.quaternion.y, z: debris.quaternion.z, w: debris.quaternion.w })
      .setLinvel(lv.x + out.x * 3, lv.y + 1.2, lv.z + out.z * 3)
      .setAngvel({ x: axle.x * 18, y: axle.y * 18 + (Math.random() - 0.5) * 3, z: axle.z * 18 })
      .setLinearDamping(0.05).setAngularDamping(0.15).setCanSleep(true));
    // a cylinder along the axle (x): Rapier cylinders run along y, so turn it a quarter about z
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    world.createCollider(RAPIER.ColliderDesc.cylinder(this.asset.spec.tireW / 2, w.r).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setMass(22).setFriction(0.9).setRestitution(0.25).setCollisionGroups(groups(G.PROJECTILE, G.WORLD | G.PROP)), body);
    this.partDebris.push({ mesh: debris, body });
    this.emit('component', { vehicleId: this.id, kind: 'tyre', detail: `wheelOff:${i}`, source, point: wp.clone() } satisfies ComponentEvent);
    return true;
  }
  private reattachParts() {
    for (const d of this.partDebris) { this.physics.world.removeRigidBody(d.body); d.mesh.removeFromParent(); }
    this.partDebris = [];
    for (const pm of this.plateMeshes) pm.visible = true;
    // bumpers sag on holders that sit at the origin; doors and the deck lid hang on hinge pivots whose
    // position IS the hinge (resetting it to zero dropped them half a metre after a repair)
    for (const [name, p] of Object.entries(this.parts)) if (p) {
      p.mesh.visible = true; p.sag = 0;
      if (p.holder === this.hoodPivot) continue;
      p.holder.rotation.set(0, 0, 0);
      if (name.startsWith('bumper')) p.holder.position.set(0, 0, 0);
    }
    this.physics.wheels.forEach((w, i) => { if (w.missing) { w.missing = false; this.wheelObjs[i].lod.visible = true; } });
    this.sparks.clear();
    if (this.components.detached) this.components.detached.length = 0;
    for (const d of this.doors) { d.angle = 0; d.vel = 0; d.target = 0; d.pivot.rotation.y = 0; }
    if (this.lid) { this.lid.angle = 0; this.lid.vel = 0; this.lid.target = 0; this.lid.pivot.rotation.x = 0; }
    this.scuffN = 0; this.scuffs.count = 0;
  }

  private updateLightsAndFx(dt: number) {
    const ph = this.physics;
    const L = this.mats.lamps;
    const c = this.components;
    const alive = this.stage !== 'destroyed';
    const blink = Math.floor(this.t * 1.6) % 2 === 0;
    L.headlamp.value = alive && !c.headlamps && this.lights.head ? 1.6 : 0;
    this.mats.headColor.value.setHex(c.headlamps ? 0x2a2a28 : 0xd8dcdc);
    const brake = alive && this.brakeLight;
    L.taillamp.value = c.taillamps || !alive ? 0 : brake ? 2.4 : this.lights.head ? 0.3 : 0;
    L.indicator.value = alive && this.lights.hazard && blink ? 3 : 0;
    L.reverse.value = alive && ph.reverse ? 2 : 0;
    // instrument lighting rides the headlamp switch (with the ignition on); the dome lamp, a door
    const dash = alive && this.lights.head && this.engine.running ? 1 : 0;
    L.gauge.value = dash * 0.55;
    L.needle.value = dash * 1.4;
    L.dome.value = this.domeOn ? 2.2 : 0;
    L.meter.value = alive && this.engine.running ? 1.3 : 0;
    // lit signs (a cab's roof light, a bus destination) are on whenever the engine runs or the lamps are on
    this.decals.setLit(alive && (this.lights.head || this.engine.running), { roof: this.lights.roof, offDuty: this.lights.offDuty });
    if (this.beaconMesh) {
      const phase = (this.t * 2.4) % 1;
      const k = alive && this.lights.beacon ? (phase < 0.35 ? 6 : 0.3) : 0.05;
      if (this.beaconMat) this.beaconMat.emissiveIntensity = k; else bindNum(this.beaconMesh, 'objEmis', k);
    }

    // hood: pops above 45% front damage, flutters with the body's vertical motion
    if (this.hoodPivot) {
      // latch sprung (step 2): ajar a few degrees; a step-3 front: buckled up and open
      const zf = this.zones.front;
      const target = zf > 0.62 ? 0.16 + (zf - 0.62) * 0.36 : zf > 0.3 ? 0.07 + (zf - 0.3) * 0.25 : 0;
      const lv = ph.body.linvel();
      this.hoodAngle += (target - this.hoodAngle) * Math.min(1, dt * 6);
      this.hoodPivot.rotation.x = this.hoodAngle + (target > 0 ? Math.sin(this.t * 23) * 0.012 * Math.min(1, Math.abs(ph.speed) / 10) + lv.y * 0.01 : 0);
    }

    // smoke, steam & fire from the engine bay
    const g = this.asset.lod0;
    const bay = _v.set(0, g.height * 0.62, g.minZ + 0.9);
    if (this.asset.spec.cls === 'bus') bay.set(0, 1.4, g.maxZ - 1.2); // rear engine
    this.object.localToWorld(bay);
    const lv = ph.body.linvel();
    const vel = new THREE.Vector3(lv.x, lv.y, lv.z);
    let smokeRate = 0;
    this.smoke.darkness = 0;
    if (this.stage === 'smoking') { smokeRate = 6 + (this.damage - 0.65) * 40; this.smoke.darkness = THREE.MathUtils.clamp((this.damage - 0.65) / 0.3, 0, 1); }
    else if (this.engine.overheating || (this.components.radiator < 0.6 && this.engine.temp > 95)) { smokeRate = 3 + Math.max(0, this.engine.temp - 105) * 0.4; } // steam
    else if (this.components.engine < 0.5 && this.engine.running) { smokeRate = 3; this.smoke.darkness = 0.6; }
    if (this.stage === 'burning' || this.stage === 'destroyed') { smokeRate = this.stage === 'burning' ? 14 : 3; this.smoke.darkness = 1; }
    this.smoke.update(dt, bay, smokeRate, vel);
    const burning = this.stage === 'burning';
    this.fire.update(dt, bay, burning ? 28 : 0, vel);
    if (burning) {
      // the scene's shared fire light (warm-up adds it, so no light joins the scene mid-game: that relinks every
      // material in view); without one, the car's own light as before
      const host = FIRE_HOSTS.get(this.scene);
      if (host && (!host.owner || host.owner === this || host.owner.disposed || host.owner.stage !== 'burning')) host.owner = this;
      if (host?.owner === this) {
        host.light.position.copy(this.object.localToWorld(_fireP.set(0, g.height * 0.7, g.minZ + 0.9)));
        host.light.intensity = 30 + Math.sin(this.t * 31) * 8 + Math.sin(this.t * 13) * 6;
      } else if (!host) {
        if (!this.fireLight) { this.fireLight = new THREE.PointLight(0xff7a2a, 0, 12, 2); this.object.add(this.fireLight); }
        this.fireLight.position.set(0, g.height * 0.7, g.minZ + 0.9);
        this.fireLight.intensity = 30 + Math.sin(this.t * 31) * 8 + Math.sin(this.t * 13) * 6;
      }
      this.burnT += dt;
      this.mats.u.burnt.value = Math.min(1, this.burnT / 10);
      this.engine.running = false;
      if (this.burnT > 10) {
        this.stage = 'destroyed';
        this.emit('destroyed', { vehicleId: this.id, modelId: this.modelId, position: this.object.position.clone(), source: this.lastSource });
        this.emit('damage', { damage: this.damage, stage: this.stage, zones: { ...this.zones }, source: this.lastSource } satisfies DamageEvent);
      }
    } else {
      const host = FIRE_HOSTS.get(this.scene);
      if (host?.owner === this) { host.owner = null; host.light.intensity = 0; }
      if (this.fireLight) { this.fireLight.removeFromParent(); this.fireLight.dispose(); this.fireLight = null; }
    }
  }

  /** Teleport (tests / respawn). */
  setPose(p: { x: number; y: number; z: number; yaw: number }) {
    const b = this.physics.body;
    _q.setFromAxisAngle(_v.set(0, 1, 0), p.yaw);
    b.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
    b.setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.sync();
  }

  // ============================================================ persistence
  /** Everything needed to rebuild this exact car (HOMES_AND_CARS §2). JSON-safe. */
  serialize(): VehicleSave {
    const t = this.physics.body.translation(), r = this.physics.body.rotation();
    return {
      v: 1, id: this.id, modelId: this.modelId, variant: this.variant.seed, vclass: vclassOf(this.modelId), grade: this.grade,
      trim: this.trim, condition: { ...this.condition }, upgrades: [...this.upgrades],
      paint: this.paint, dirt: this.mats.u.dirt.value as number, plate: this.plate,
      zones: { ...this.zones }, damage: this.damage, stage: this.stage, burnT: this.burnT,
      components: structuredClone(this.components),
      engine: this.engine.snapshot(),
      security: { ...this.security },
      trunk: { capacity: this.trunk.capacity, items: this.trunk.items.map((i) => ({ ...i, meta: i.meta ? { ...i.meta } : undefined })) },
      pose: { x: t.x, y: t.y, z: t.z, qx: r.x, qy: r.y, qz: r.z, qw: r.w },
    };
  }

  private applySave(s: VehicleSave) {
    for (const z of ZONES) this.zones[z] = s.zones[z];
    this.damage = s.damage; this.stage = s.stage as DamageStage; this.burnT = s.burnT;
    this.engine.restore(s.engine);
    for (const pane of ['front', 'rear', 'left', 'right'] as GlassPane[]) {
      const st = s.components.glass[pane];
      this.mats.panes[pane].cracked.value = st >= 1 ? 1 : 0; this.mats.panes[pane].broken.value = st >= 2 ? 1 : 0;
      if (st) this.paneCentre(pane, this.mats.panes[pane].hit.value as THREE.Vector3);
    }
    for (const name of s.components.detached ?? []) {
      const p = this.parts[name as 'hood']; if (p) p.mesh.visible = false;
      if (name !== 'hood') for (const pm of this.plateMeshes) if ((pm.position.z < 0) === (name === 'bumperF')) pm.visible = false;
    }
    if (this.stage === 'destroyed') this.mats.u.burnt.value = 1; else if (this.stage === 'burning') this.mats.u.burnt.value = Math.min(1, this.burnT / 10);
    const b = this.physics.body;
    b.setTranslation({ x: s.pose.x, y: s.pose.y, z: s.pose.z }, true);
    b.setRotation({ x: s.pose.qx, y: s.pose.qy, z: s.pose.qz, w: s.pose.qw }, true);
  }

  /**
   * keepGpu: detach and free the physics but keep materials and geometry alive. three destroys a shader program
   * when its last material goes, so the factory's warm-up cars keep theirs and later cars find the programs linked.
   */
  dispose(keepGpu = false) {
    this.disposed = true;
    if (this.heroStage) this.endHeroStage();
    this.retireStage();
    const fire = FIRE_HOSTS.get(this.scene);
    if (fire?.owner === this) { fire.owner = null; fire.light.intensity = 0; }
    this.cavUnsub?.(); this.cavUnsub = null;
    deforming.delete(this);
    for (const c of this.physics.colliders) OWNER.delete(c.handle);
    this.object.removeFromParent();
    this.ground.removeFromParent();
    shardsFor(this.scene).release(this);
    for (const d of this.partDebris) { this.physics.world.removeRigidBody(d.body); d.mesh.removeFromParent(); }
    for (const m of this.streaks) m.removeFromParent();
    // drop three's render objects for every mesh of ours now (a removed mesh's stay until GC, holding its node
    // graphs and bindings), then let go of the shared asset and hero meshes
    this.object.traverse((o) => o.dispatchEvent({ type: 'dispose' } as never));
    this.ground.traverse((o) => o.dispatchEvent({ type: 'dispose' } as never));
    const releaseShared = () => { if (this.hero) { releaseHero(this.hero); this.hero = null; } if (this.holdsAsset) { this.holdsAsset = false; releaseAsset(this.asset); } };
    if (keepGpu) { this.one?.dispose(); this.one1?.dispose(); releaseShared(); this.physics.dispose(); this.listeners.clear(); return; }
    this.shadowMesh.geometry.dispose(); this.shadowMat?.dispose();
    this.headPool.geometry.dispose(); this.rearPool.geometry.dispose();
    this.dropDentGeo(false);
    this.one?.dispose(); this.one1?.dispose(); this.signs?.dispose();
    this.smoke.dispose(); this.fire.dispose(); this.sparks.dispose();
    this.decals.dispose();
    this.mats.dispose();
    this.beaconMat?.dispose();
    if (this.hornBadge) { this.hornBadge.tex.dispose(); this.hornBadge.mat?.dispose(); this.hornBadge.geo.dispose(); }
    this.scuffs.geometry.dispose();
    this.setCbWhip(false);
    this.plateTex?.dispose(); this.plateMat?.dispose();
    for (const p of this.plateMeshes) p.geometry.dispose();
    this.holes.geometry.dispose(); if (!this.sharedOneOffs) (this.holes.material as THREE.Material).dispose();
    releaseShared();
    this.physics.dispose();
    this.listeners.clear();
  }
}

/** Rust sources for the wear shader: one arch per axle (|x| mirrored), the body's half width and sill. */

/** Plain colour words a witness would use (nearest of a small period palette). */
const COLOUR_WORDS: [string, number][] = [
  ['white', 0xeeeae0], ['black', 0x161616], ['gray', 0x7a7a74], ['silver', 0xb0b0ac], ['red', 0xa02020], ['maroon', 0x5a1a1a],
  ['brown', 0x5a3a22], ['tan', 0xb89a6a], ['yellow', 0xe0b030], ['gold', 0xb08a3a], ['orange', 0xd0601a], ['green', 0x2f6a3a],
  ['light green', 0x9ab088], ['dark green', 0x1f3a26], ['blue', 0x2a4a8a], ['light blue', 0x8aa8c8], ['navy', 0x1a2440], ['cream', 0xe8dcb8], ['primer red', 0x6e3a2a],
];
export function colourName(hex: number): string {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  let best = COLOUR_WORDS[0][0], bd = Infinity;
  for (const [n, c] of COLOUR_WORDS) { const d = (r - ((c >> 16) & 255)) ** 2 * 0.3 + (g - ((c >> 8) & 255)) ** 2 * 0.59 + (b - (c & 255)) ** 2 * 0.11; if (d < bd) { bd = d; best = n; } }
  return best;
}

/** A darker shade of an sRGB hex colour (dash and door cards in the seat's colour family). */
function shade(hex: number, k: number) { const c = (v: number) => Math.round(v * k); return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255); }
