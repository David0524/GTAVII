import { shadeInHaze } from '../render/additive';
import { SHADOW_ONLY_LAYER } from './shadowLayer';
import * as THREE from 'three/webgpu';
import { SLOTS, type Slot } from './gen/builder';
import { trafficSlotColor, sharesMaterials, reflective, streetMirror, GLASS_RANGE, GLASS_WEIGHT, crownNormal, paneNormal, CROWN, COAT_GAIN, vehicleSkyNode, type Quality } from './gen/materials';
import { streetReflections } from './streetReflect';
import { DriverFigures } from './driverFigure';
import { busPane } from './gen/busInterior';
import { cabinTone, carPane } from './gen/cabin';
import { bindTex, objTextureNode } from './gen/objTex';
import { skinAtlas, skinUV, skinPanel, seeded, skinLay, VAN_LETTER_UV, VAN_U, VAN_UV, BOX_UV } from './gen/boxSkin';
import { DARK_PAINT, rollDoor, fleetAtlas, fleetLiveryIndex, FLEET_ATLAS_SLOTS, CAB_ROUNDEL_SLOT, VENDOR_SLOT, CAB_SIGN, rearOpenTexture, REAR_TEX } from './gen/decals';
import { sMid } from './gen/spec';
import type { GeneratedModel } from './gen/body';
import { getAsset, hasAsset, requestAsset, variantOf, heroModelIfReady, requestHeroModel, holdHero, releaseHero } from './assets';
import type { ModelSpec } from './gen/spec';
import { MODEL_BY_ID } from './models';
import { staticCarReady, staticCarSteps, type StaticCar } from './staticCar';
import { steerCode, steerOf, type Roll } from './steer';
import { BIKE_BY_ID, buildBike, type BikeSpec } from './twowheel/bikes';
import { resolve } from './registry';
import { VehicleLights, type TrafficInstance } from '../shared/traffic';
import { Fn, If, fwidth, property, uniform, texture, vec2, attribute, interleavedGradientNoise, screenCoordinate, mix, smoothstep, step, float, vec3, vec4, clamp, positionLocal, normalLocal, normalView, sin, mx_noise_float, positionView, positionViewDirection, pow, reflectVector, select } from 'three/tsl';
import { onGround } from './groundQuad';
import { shadowBakeSteps, floorLift, groundPlane, shadowMaterial, headPoolGeometry, groundLightMats, groundLightLevel, headPoolQuad, rearPoolQuad, type Footprint, type LightCandidate } from './lighting';
import { CarInstances, VEH_INST, shareCornersSteps, carP, carN, carDuck, headingWith, carPosition } from './carInstances';
import { TrafficDecals, VEH_DECAL, shadowSlot, type Quad, type ShadowSlot } from './trafficDecals';

/**
 * Split a grouped vehicle geometry into three draw-call-friendly parts:
 *  - paint (tinted per instance via instanceColor)
 *  - fixed (vertex-coloured: chrome, glass, tyres, second colour, ...)
 *  - tail (lamps; instanceColor carries the brake state)
 */
/** The fixed mesh's surface per vertex ('kind'): 0 matte trim, 1 glass, 2 chrome, 3 wood panel, 4 second paint, 5 grille, 6 rubber and underside. */
const KIND: Partial<Record<Slot, number>> = { glass: 1, glassF: 1, glassB: 1, glassL: 1, glassR: 1, chrome: 2, wood: 3, grille: 5, rubber: 6, under: 6 };
interface SplitOpts { paint2?: number; roofColor?: ModelSpec['roofColor']; signWhite: boolean }
function* splitForInstancing(spec: SplitOpts, g: THREE.BufferGeometry) {
  const pos = g.getAttribute('position'), nrm = g.getAttribute('normal'), uvA = g.getAttribute('uv');
  const idx = g.index!;
  const lampUv: number[] = []; // lamps keep their uv: a radial lens coordinate on the round lenses' caps
  const lampUvs: Partial<Record<'tail' | 'head' | 'sign', number[]>> = {};
  const out = { paint: [] as number[], fixed: [] as number[], fixedCol: [] as number[], fixedKind: [] as number[], fixedUv: [] as number[], tail: [] as number[], head: [] as number[], sign: [] as number[], vinyl: [] as number[] };
  const roofFixed = typeof spec.roofColor === 'number' ? spec.roofColor : spec.roofColor === 'paint2' ? spec.paint2 ?? 0xffffff : null;
  const c = new THREE.Color(); let seen = 0;
  const push = (arr: number[], i: number) => arr.push(pos.getX(i), pos.getY(i), pos.getZ(i), nrm.getX(i), nrm.getY(i), nrm.getZ(i));
  for (const grp of g.groups) {
    const slot = SLOTS[grp.materialIndex!] as Slot;
    let target: 'paint' | 'fixed' | 'tail' | 'head' | 'sign' | 'vinyl';
    let col: number | null = null, kind = 0;
    if (slot === 'paint' || (slot === 'roof' && roofFixed === null)) target = 'paint';
    else if (slot === 'vinyl') target = 'vinyl'; // per-instance colour: vinyl, or the paint when the car has none
    else if (slot === 'taillamp') target = 'tail';
    else if (slot === 'headlamp') target = 'head';
    else if (slot === 'white' && spec.signWhite) target = 'sign'; // taxi roof light box / beacons
    else {
      target = 'fixed';
      col = slot === 'paint2' ? spec.paint2 ?? 0xdddddd : slot === 'roof' ? roofFixed! : trafficSlotColor(slot) ?? 0x888888;
      kind = KIND[slot] ?? (slot === 'paint2' || slot === 'roof' ? 4 : 0);
    }
    if (col !== null) c.setHex(col); // setHex already gives linear: converting again drew LOD1's wood, chrome and second paint ~3-7x too dark
    for (let k = grp.start; k < grp.start + grp.count; k++) {
      if (++seen % 8192 === 0) yield;
      const i = idx.getX(k);
      push(out[target], i);
      if (target === 'fixed') { out.fixedCol.push(c.r, c.g, c.b); out.fixedKind.push(kind); out.fixedUv.push(uvA && kind === 6 ? uvA.getX(i) : -1, uvA && kind === 6 ? uvA.getY(i) : -1); }
      else if (target === 'tail' || target === 'head' || target === 'sign') (lampUvs[target] ??= []).push(uvA ? uvA.getX(i) : 0.5, uvA ? uvA.getY(i) : 0.5);
    }
  }
  const mk = (a: number[], col?: number[]) => {
    const geo = new THREE.BufferGeometry();
    const m = a.length / 6, p = new Float32Array(m * 3), n = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = a[i * 6 + k]; n[i * 3 + k] = a[i * 6 + 3 + k]; }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    if (col) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  };
  // draw-call merge (street fill): paint + vinyl in one 'body' mesh and tail + head + sign in one 'lamps' mesh,
  // told apart per vertex by 'part' (body: 0 paint, 1 vinyl; lamps: 0 tail, 1 head, 2 sign)
  const merged = (arrs: number[][]) => {
    const geo = mk(arrs.flat());
    const part: number[] = [];
    arrs.forEach((a, k) => { for (let i = 0; i < a.length; i += 6) part.push(k); });
    geo.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
    return geo;
  };
  yield;
  const fixed = mk(out.fixed, out.fixedCol);
  lampUv.push(...(lampUvs.tail ?? []), ...(lampUvs.head ?? []), ...(lampUvs.sign ?? []));
  fixed.setAttribute('kind', new THREE.Float32BufferAttribute(out.fixedKind, 1));
  fixed.setAttribute('tireUV', new THREE.Float32BufferAttribute(out.fixedUv, 2)); // liveryUV folds it into 'livUV'
  yield;
  const lamps = merged([out.tail, out.head, out.sign]);
  lamps.setAttribute('uv', new THREE.Float32BufferAttribute(lampUv, 2));
  yield;
  return { body: merged([out.paint, out.vinyl]), fixed, lamps };
}

/** A two-wheeler's LOD1 parts merged (frame, steering assembly, wheels) for instancing. */
function bikeGeometry(b: BikeSpec): THREE.BufferGeometry {
  const g = buildBike(b, 1);
  const parts: THREE.BufferGeometry[] = [g.body.clone(), g.steer.clone()];
  for (const w of g.wheels) { const wg = g.wheel.clone(); wg.translate(w.x, w.y, w.z); parts.push(wg); }
  if (g.beacon) {
    const bc = g.beacon.clone();
    for (const grp of bc.groups) if (SLOTS[grp.materialIndex!] === 'taillamp') grp.materialIndex = SLOTS.indexOf('white');
    parts.push(bc);
  }
  return mergeGrouped(parts);
}

const TIRE_UV = 10, GLASS_UV = 40, BUS_UV = 100; // 'livUV' offsets: a tire's plane, a passenger car's glass (both clear of a livery's 0..1)
const posKey = (p: { getX(i: number): number; getY(i: number): number; getZ(i: number): number }, i: number) => `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`;
/** Body + wheels merged into one geometry so a whole car is three instanced draws. */
function* withWheels(spec: ModelSpec, lod: 1 | 2): Generator<void, THREE.BufferGeometry> {
  // models that come with vinyl roofs carry the vinyl panel; cars without one get it painted (per instance)
  const vinyl = spec.vinylChance > 0 ? (spec.cls === 'coupe' ? 'landau' : 'full') : 'none';
  const a = getAsset(spec, { vinyl, whitewall: false, wheelStyle: spec.wheelStyle });
  if (lod === 2) return a.lod2;
  const g = a.lod1;
  const parts: THREE.BufferGeometry[] = [g.body.clone()], steer = new Map<string, number>();
  if (g.beacon) { // police roof beacon: route its red lens to the 'sign' part (via the otherwise unused white slot)
    const bc = g.beacon.clone();
    for (const grp of bc.groups) if (SLOTS[grp.materialIndex!] === 'taillamp') grp.materialIndex = SLOTS.indexOf('white');
    parts.push(bc);
  }
  for (const w of g.wheels) {
    const wg = (w.side > 0 ? g.wheelR : g.wheelL).clone();
    // the wheel's own plane, for the whitewall ring in the shading: 10 + (y, z) / tire radius
    const wp = wg.getAttribute('position'), wu = new Float32Array(wp.count * 2);
    for (let i = 0; i < wp.count; i++) { wu[i * 2] = TIRE_UV + wp.getY(i) / spec.wheelR; wu[i * 2 + 1] = TIRE_UV + wp.getZ(i) / spec.wheelR; }
    wg.setAttribute('uv', new THREE.BufferAttribute(wu, 2));
    wg.translate(w.x, w.y, w.z);
    yield;
    if (w.dual) { const w2 = wg.clone(); w2.translate(-w.side * (spec.tireW + 0.04), 0, 0); parts.push(w2); }
    if (w.front) { const p = wg.getAttribute('position'), code = steerCode(w.x, w.z); for (let i = 0; i < p.count; i++) steer.set(posKey(p, i), code); }
    parts.push(wg);
  }
  yield; const out = mergeGrouped(parts); out.userData.steer = steer;
  return out;
}
/** Merge indexed geometries keeping material groups (same slot indices). */
function mergeGrouped(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], uvs: number[] = []; // uv: the lamps' lens coordinate
  const bySlot = new Map<number, number[]>();
  let base = 0;
  for (const g of gs) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nrm.push(n.getX(i), n.getY(i), n.getZ(i)); uvs.push(u ? u.getX(i) : 0.5, u ? u.getY(i) : 0.5); }
    for (const grp of g.groups) {
      let l = bySlot.get(grp.materialIndex!); if (!l) bySlot.set(grp.materialIndex!, (l = []));
      for (let k = grp.start; k < grp.start + grp.count; k++) l.push(base + g.index!.getX(k));
    }
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const all: number[] = [];
  for (const [mi, l] of [...bySlot.entries()].sort((a, b) => a[0] - b[0])) { out.addGroup(all.length, l.length, mi); all.push(...l); }
  out.setIndex(all);
  return out;
}

interface ModelBatch {
  body: THREE.InstancedMesh; fixed: THREE.InstancedMesh; lamps: THREE.InstancedMesh;
  /** per-instance attributes: paint and vinyl colours on the body; tail, head and sign colours on the lamps */
  att: { liv: { setX(i: number, v: number): unknown }; paint: THREE.InstancedBufferAttribute; vinyl: THREE.InstancedBufferAttribute; wear: THREE.InstancedBufferAttribute; tail: THREE.InstancedBufferAttribute; head: THREE.InstancedBufferAttribute; sign: { setXYZ(i: number, x: number, y: number, z: number): unknown } };
  /** Contact shadow (one quad per car); ground light pools (own counts: only cars with lamps lit). */
  shadow: THREE.InstancedMesh | null; pool: THREE.InstancedMesh | null; brake: THREE.InstancedMesh | null; tailGlow: THREE.InstancedMesh | null;
  /** The same quads as sizes, for the renderer's shared decal meshes (PERF 15x L1b; the four meshes above are then null). */
  quad: { shadow: ShadowSlot; pool: Quad; glow: Quad } | null;
  meshes: THREE.InstancedMesh[]; n: number; np: number; nb: number; nt: number;
  /**
   * Near band shadow casters on the shadow-only layer (the LOD1 meshes don't cast): the LOD1 shape for cars within
   * CAST_NEAR of the camera (their silhouette is visible in the contact shadow), the far band's LOD2 shape beyond.
   */
  casters?: { near: Copies; far: Copies; nn: number; nf: number };
  /** Box trucks and step vans: the open rear (sim `rearOpen`, delivery stops), one quad over the doors; nr open. */
  rear: Copies | null; nr: number;
}
type Copies = THREE.InstancedMesh | CarInstances;
const isInst = (m: Copies): m is CarInstances => (m as CarInstances).isCarInstances === true;
interface ModelDims { minZ: number; maxZ: number; halfW: number; headY: number }

export interface DriverSeat { id: number | string; model: string; variant: number; x: number; y: number; z: number; yaw: number; duck: number }
/**
 * Visual-only traffic: per model and LOD, three InstancedMeshes. No physics bodies.
 * Pass the camera position to setInstances to get LOD selection (else everything is LOD1).
 */
export class TrafficRenderer {
  readonly object = new THREE.Group();
  private batches = new Map<string, [ModelBatch, ModelBatch]>();
  private builtFrame = -1;
  private dims = new Map<string, ModelDims>();
  private shadowMats: THREE.Material[] = [];
  private resolveCache = new Map<string, Map<number, { modelId: string; paint: THREE.Color; vinyl: THREE.Color; wear: [number, number, number]; livery: number }>>();
  private lampCols = {
    // brake, running tail and headlamp match the LOD0 lenses' measured radiance (test lot, 9 m: 2.4, 0.31, 2.2 mean)
    brake: new THREE.Color(0xff1a0a).multiplyScalar(2.75), tailRun: new THREE.Color(0xff1a0a).multiplyScalar(0.35), tailOff: new THREE.Color(0x4a0806),
    reverse: new THREE.Color(0xffffff).multiplyScalar(1.6), amber: new THREE.Color(0xff9a20).multiplyScalar(2),
    headOn: new THREE.Color(0xfff0cc).multiplyScalar(2), headOff: new THREE.Color(0x8a8780),
    signOn: new THREE.Color(0xfff2d0).multiplyScalar(1.8), signOff: new THREE.Color(0xc8c4b8),
    offDuty: new THREE.Color().setRGB(8, 8, -8), // (blue below zero: the outer lamps are lit, not the number)
    destDay: new THREE.Color(0xffc870).multiplyScalar(0.9), destNight: new THREE.Color(0xffc870).multiplyScalar(1.6), // a coach's roll sign band
    beacon: new THREE.Color(0xff2010).multiplyScalar(3), beaconOff: new THREE.Color(0x5a0a08),
  };
  private mats: { paint: THREE.Material; fixed: THREE.Material; lamp: THREE.Material; merged?: THREE.Material };
  /** Merged batches (PERF 15x L1): whether a promoted moving car keeps its instance's lamps (the shader's switch). */
  private movingU = uniform(0);
  private _m = new THREE.Matrix4(); private _q = new THREE.Quaternion(); private _p = new THREE.Vector3(); private _s = new THREE.Vector3(1, 1, 1); private _y = new THREE.Vector3(0, 1, 0);
  /** Seconds to dither a car in when it first appears (and out when it goes). */
  fadeTime = 0.4;
  private fades = new Map<string, { t: number; seen: number; gone: boolean; last: TrafficInstance; /** Its place last frame: x, y, z, yaw. */ was: Float64Array; roll: Roll }>();
  private frame = 0;
  private lastT = -1;
  /** Distance (m) beyond which the box impostor is used. */
  lod2Distance: number;
  /**
   * Parked renderer only (its cars never move): the nearest `lod0Near` cars within `lod0Radius` are drawn as LOD0
   * static cars (createStaticCar, merged: ~12 draw calls each), one new car per frame, staged out of view for a few
   * frames before it replaces its instance. 0 = off. Suggested: 6-8 (High/Ultra), 3-4 (Low/Medium).
   */
  lod0Near = 0;
  private readonly order: number[] = [];
  private readonly orderD: number[] = [];
  lod0Radius = 22;
  /**
   * Moving traffic (oversight VISUAL_BAR, exteriors 1b): the promoted LOD0 cars follow their instances every frame,
   * keep the instance's lamps (the static car has none), and a vehicle's reach grows with its length, so a bus or a
   * box truck beside the camera is promoted before a coupe further off. createTrafficRenderer sets it.
   */
  moving = false;
  /**
   * Parked renderer (PERF 15x, L2): the last full pass's inputs. While the list, the promotions, the lamp state and
   * the night pools are unchanged and the camera has moved less than `slack` (the distance to the nearest LOD or
   * shadow-caster band edge), the instance buffers already hold this frame: no matrices, no uploads. `?parkskip=0`.
   */
  private still = { n: -1, num: new Float64Array(0), vc: [] as string[], cx: 0, cz: 0, slack: -1, pools: false, promo: '', dirty: true };
  /** Frames the parked renderer skipped (PERF probes). */
  skipped = 0;
  private lastPromo = -1e9;
  private decals: TrafficDecals | null = null;
  private promo = new Map<string, { car: StaticCar; live: boolean; settle: number; hidden: THREE.Material[]; compiling: boolean; modelId: string; variant: number; fine: GeneratedModel | null }>();
  /**
   * Engine's async precompile (render/warmup.ts, faab24b7): compiles an object's node graphs and programs in sliced
   * steps, in the frame's own render context. When set, a promoted car waits hidden (in the scene) until it
   * resolves, instead of turning its materials on one per frame. Must never reject.
   */
  get precompile() { return this._precompile; }
  set precompile(f: ((object: THREE.Object3D) => Promise<void>) | null) {
    this._precompile = f;
    // PERF A/B `?parkedpromo=1`: engine sets precompile only on its parked renderer, so that is the one promoted here
    // (the same tier counts as createTrafficRenderer's { parked: true }), without a main.ts change
    if (f && this.lod0Near === 0 && PARKED_PROMO) this.lod0Near = parkedLod0Near(this.quality);
  }
  private _precompile: ((object: THREE.Object3D) => Promise<void>) | null = null;
  lastMs = 0;

  constructor(readonly maxInstances: number, private readonly quality: Quality) {
    this.object.name = 'vehicle-traffic';
    this.lod2Distance = quality === 'low' ? 60 : quality === 'medium' ? 110 : 160;
    this.mats = {
      paint: new THREE.MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0.1 }),
      fixed: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }),
      lamp: new THREE.MeshBasicNodeMaterial({}),
    };
    for (const m of Object.values(this.mats)) fadeMask(m);
    wearTint(this.mats.paint as THREE.MeshStandardNodeMaterial, this.quality === 'low');
    fixedLook(this.mats.fixed as THREE.MeshStandardNodeMaterial, this.quality === 'low');
    // the street panorama the physics cars reflect: glass and chrome read as glass and chrome, paint has a sheen
    reflective(this.mats.paint, 0.9); reflective(this.mats.fixed, 1.1);
    lampColours(this.mats.lamp as THREE.MeshBasicNodeMaterial);
    if (VEH_MERGE) { this.mats.merged = mergedLook(this.quality === 'low', this.movingU, MIRROR && (this.quality === 'high' || this.quality === 'ultra'), VEH_LEAN && this.quality === 'low'); reflective(this.mats.merged, 1); }
    if (VEH_DECAL) this.decals = new TrafficDecals(maxInstances + 32, this.object);
  }

  /**
   * Whether a model's batch exists or can be made without generating geometry here: a model never seen before
   * has its two trims (the base, and the vinyl trim LOD1 draws) built in the worker first, and its instances wait
   * a frame or two (PERF a5b2c0c8 Low, Corwin: 270 ms frame, builder extractRegions/make on the main thread).
   */
  private ready(modelId: string): boolean {
    if (this.batches.has(modelId)) return true;
    const spec = MODEL_BY_ID.get(modelId);
    if (!spec) return true; // bikes: small, built here
    const vinyl: 'none' | 'full' | 'landau' = spec.vinylChance > 0 ? (spec.cls === 'coupe' ? 'landau' : 'full') : 'none';
    let ok = true;
    for (const v of [{ vinyl: 'none' as const, whitewall: false, wheelStyle: spec.wheelStyle }, { vinyl, whitewall: false, wheelStyle: spec.wheelStyle }]) {
      if (hasAsset(spec, v)) continue;
      ok = false; void requestAsset(spec, v).catch(() => undefined);
    }
    return ok;
  }

  private batch(modelId: string, lod: 0 | 1): ModelBatch {
    if (!this.batches.has(modelId)) this.stepBatch(modelId, Infinity);
    return this.batches.get(modelId)![lod];
  }
  private making = new Map<string, Generator<void, void>>();
  /** A model's first car: its meshes in steps, `ms` a frame; true when they are there. */
  private stepBatch(modelId: string, ms: number): boolean {
    let it = this.making.get(modelId); if (!it) this.making.set(modelId, (it = this.batchSteps(modelId)));
    if (!runFor(it, ms)) return false;
    this.making.delete(modelId); return true;
  }
  private *batchSteps(modelId: string): Generator<void, void> {
    {
      const spec = MODEL_BY_ID.get(modelId);
      const bike = BIKE_BY_ID.get(modelId);
      if (!spec && !bike) throw new Error(`unknown vehicle model ${modelId}`);
      let fp: Footprint, headY = 0.7;
      if (spec) {
        const a = getAsset(spec, { vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle }).lod0;
        fp = { halfW: a.halfW, minZ: a.minZ, maxZ: a.maxZ, wheels: a.wheels.map((w) => ({ x: w.x, z: w.z, r: w.r, w: w.dual ? spec.tireW * 2 + 0.04 : spec.tireW })), lift: floorLift(spec) };
        if (a.lamps.head.length) headY = a.lamps.head.reduce((s, p) => s + p[1], 0) / a.lamps.head.length;
      } else {
        const g = buildBike(bike!, 1);
        fp = { halfW: g.halfW * 0.55, minZ: g.minZ, maxZ: g.maxZ, wheels: g.wheels.map((w) => ({ x: w.x, z: w.z, r: bike!.wheelR, w: bike!.tireW + 0.04 })) };
        headY = 0.85;
      }
      this.dims.set(modelId, { minZ: fp.minZ, maxZ: fp.maxZ, halfW: fp.halfW, headY });
      yield;
      const bake = yield* shadowBakeSteps('traffic:' + modelId, fp);
      // share tiers: one shadow material for every model (each mesh samples its own bake), so a model first seen in
      // play (a carjack's replacement) builds nothing; else one per model
      let smat: THREE.Material | null = null;
      if (this.decals) { /* the shared decal's */ }
      else if (sharesMaterials(this.quality)) smat = sharedTrafficShadow();
      else { smat = shadowMaterial(bake.tex); fadeMask(smat); this.shadowMats.push(smat); }
      const shadowGeo = groundPlane(bake.w, bake.l, bake.cz);
      const poolGeo = headPoolGeometry(fp.minZ, fp.halfW);
      const glowQ = rearPoolQuad(fp.maxZ, fp.halfW), glowGeo = groundPlane(glowQ.w, glowQ.l, glowQ.cz);
      const gm = groundLightMats();
      const quad: ModelBatch['quad'] = this.decals ? { shadow: shadowSlot('traffic:' + modelId, bake, MODEL_BY_ID.size + BIKE_BY_ID.size), pool: headPoolQuad(fp.minZ, fp.halfW), glow: glowQ } : null;
      const door = spec ? rearDoorQuad(spec) : null;
      yield;
      const mk = function* (this: TrafficRenderer, lodLevel: 1 | 2, far?: ModelBatch): Generator<void, ModelBatch> {
        const whole = spec ? yield* withWheels(spec, lodLevel) : null, steer = whole?.userData.steer as Map<string, number> | undefined; yield;
        const parts = spec
          ? yield* splitForInstancing({ paint2: spec.paint2, roofColor: spec.roofColor, signWhite: spec.cls !== 'icecream' && (spec.cls === 'taxi' || !!getAsset(spec, { vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle }).lod1.beacon) }, whole!)
          : yield* splitForInstancing({ paint2: bike!.paint2, signWhite: !!bike!.police }, bikeGeometry(bike!));
        yield;
        liveryUV(parts.fixed, spec);
        if (lodLevel === 1 && spec?.cls === 'taxi') parts.fixed = withCabDecals(parts.fixed, getAsset(spec, { vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle }).lod0.decals);
        boxAttr(parts.body, spec); boxAttr(parts.fixed, spec);
        if (INST) {
          boxAttr(parts.lamps, spec);
          const add = (m: CarInstances, name: string) => { m.name = name; m.castShadow = false; this.object.add(m); return m; };
          yield;
          const all = yield* mergeSegs(parts.body, parts.fixed, parts.lamps, steer); yield;
          const geo = yield* shareCornersSteps(all); yield;
          const body = add(new CarInstances(geo, this.mats.merged!, this.maxInstances,
            [['instPaint', 4], ['instVinyl', 4], ['instWear', 4], ['instTail', 4], ['instHead', 4], ['instFade', 1]]), 'traffic-paint');
          body.castShadow = lodLevel === 1; body.receiveShadow = false;
          const A = { paint: body.value('instPaint'), vinyl: body.value('instVinyl'), wear: body.value('instWear'), tail: body.value('instTail'), head: body.value('instHead') };
          const att = { ...A, liv: { setX: (i: number, v: number) => A.wear.setW(i, v) }, sign: { setXYZ: (i: number, x: number, y: number, z: number) => { A.paint.setW(i, x); A.vinyl.setW(i, y); A.tail.setW(i, z); } } };
          const rear = door ? add(new CarInstances(door, rearOpenMaterial(), this.maxInstances), 'traffic-rear-open') : null;
          let casters: ModelBatch['casters'];
          if (far && spec && LOD2_CAST) {
            yield;
            const cap = this.maxInstances, mkC = function* (g: THREE.BufferGeometry, name: string): Generator<void, CarInstances> { const c = add(new CarInstances(yield* positionsOnly([g]), casterMaterial(), cap, [['instFade', 1]]), name); c.castShadow = true; c.layers.set(SHADOW_ONLY_LAYER); return c; };
            casters = { near: yield* mkC(body.geometry, 'traffic-caster-near'), far: yield* mkC(far.body.geometry, 'traffic-caster'), nn: 0, nf: 0 };
            body.castShadow = false;
          }
          return { body, fixed: body, lamps: body, att, shadow: null, pool: null, brake: null, tailGlow: null, quad, meshes: [body], n: 0, np: 0, nb: 0, nt: 0, rear, nr: 0, casters } as unknown as ModelBatch;
        }
        const im = (geo0: THREE.BufferGeometry, mat: THREE.Material, colored: boolean, fadeable = true) => {
          const geo = geo0.clone(); // each mesh owns its geometry: the fade attribute is per mesh
          const m = new THREE.InstancedMesh(geo, mat, this.maxInstances);
          m.count = 0; m.frustumCulled = false;
          if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances * 3), 3);
          if (fadeable) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances).fill(1), 1); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('instFade', a); }
          m.castShadow = lodLevel === 1;
          this.object.add(m);
          return m;
        };
        // PERF 15x L1: one mesh and one draw for body, trim and lamps (vertex 'seg' picks the look); ?vehmerge=0 three
        const merged = this.mats.merged;
        if (merged) boxAttr(parts.lamps, spec);
        const body = merged ? im(yield* shareCornersSteps(yield* mergeSegs(parts.body, parts.fixed, parts.lamps)), merged, false) : im(parts.body, this.mats.paint, false);
        const fixed = merged ? body : im(parts.fixed, this.mats.fixed, false), lamps = merged ? body : im(parts.lamps, this.mats.lamp, false);
        const n4 = merged ? 4 : 3;
        const ia = (m: THREE.InstancedMesh, name: string) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances * n4), n4); x.setUsage(THREE.DynamicDrawUsage); m.geometry.setAttribute(name, x); return x; };
        const paintA = ia(body, 'instPaint'), vinylA = ia(body, 'instVinyl'), wearA = ia(body, 'instWear'), tailA = ia(lamps, 'instTail');
        const headA = merged ? (() => { const x = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances * 3), 3); x.setUsage(THREE.DynamicDrawUsage); body.geometry.setAttribute('instHead', x); return x; })() : ia(lamps, 'instHead');
        // packed (merged): the livery slot in instWear.w, the sign colour in the w of paint, vinyl and tail
        const liv: { setX(i: number, v: number): unknown } = merged ? { setX: (i: number, v: number) => wearA.setW(i, v) } : (() => { const l = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances).fill(-1), 1); l.setUsage(THREE.DynamicDrawUsage); fixed.geometry.setAttribute('instLivery', l); return l; })();
        if (merged) for (let i = 0; i < this.maxInstances; i++) wearA.setW(i, -1);
        const sign: { setXYZ(i: number, x: number, y: number, z: number): unknown } = merged ? { setXYZ: (i: number, x: number, y: number, z: number) => { paintA.setW(i, x); vinylA.setW(i, y); tailA.setW(i, z); } } : ia(lamps, 'instSign');
        body.name = 'traffic-paint';
        if (lamps !== body) lamps.castShadow = false; // (the merged mesh is the whole car: this took its sun shadow away) small and emissive: nothing to gain in the shadow pass
        const att = { liv, paint: paintA, vinyl: vinylA, wear: wearA, tail: tailA, head: headA, sign };
        const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, fadeable: boolean) => { const m = im(geo, mat, false, fadeable); m.castShadow = false; m.renderOrder = -1; return m; };
        const shadow = smat ? flat(shadowGeo, smat, true) : null;
        if (shadow && sharesMaterials(this.quality)) bindTex(shadow, bake.tex);
        const pool = quad ? null : flat(poolGeo, gm.head, false), brake = quad ? null : flat(glowGeo, gm.brake, false), tailGlow = quad ? null : flat(glowGeo, gm.tail, false);
        let rear: THREE.InstancedMesh | null = null;
        if (door) { rear = new THREE.InstancedMesh(door, rearOpenMaterial(), this.maxInstances); rear.count = 0; rear.frustumCulled = false; rear.castShadow = false; rear.name = 'traffic-rear-open'; this.object.add(rear); }
        // near band: the shadow pass draws the far band's coarse shape (one draw, LOD2 tris) on the shadow-only layer;
        // the LOD1 meshes no longer cast. Off: ?vehcast=lod1.
        let casters: ModelBatch['casters'];
        if (far && spec && LOD2_CAST && body.castShadow) {
          const self = this, mkC = function* (geos: THREE.BufferGeometry[], name: string): Generator<void, THREE.InstancedMesh> {
            const c = new THREE.InstancedMesh(yield* positionsOnly(geos), casterMaterial(), self.maxInstances);
            const fa = new THREE.InstancedBufferAttribute(new Float32Array(self.maxInstances).fill(1), 1); fa.setUsage(THREE.DynamicDrawUsage);
            c.geometry.setAttribute('instFade', fa);
            c.count = 0; c.frustumCulled = false; c.castShadow = true; c.receiveShadow = false;
            c.layers.set(SHADOW_ONLY_LAYER); c.name = name;
            self.object.add(c); return c;
          };
          const g = (b: { body: THREE.InstancedMesh; fixed: THREE.InstancedMesh }) => b.fixed === b.body ? [b.body.geometry] : [b.body.geometry, b.fixed.geometry];
          casters = { near: yield* mkC(g({ body, fixed }), 'traffic-caster-near'), far: yield* mkC(g(far), 'traffic-caster'), nn: 0, nf: 0 };
          body.castShadow = fixed.castShadow = false;
        }
        return { body, fixed, lamps, att, shadow, pool, brake, tailGlow, quad, meshes: [...(merged ? [body] : [body, fixed, lamps]), ...(shadow ? [shadow] : [])], n: 0, np: 0, nb: 0, nt: 0, rear, nr: 0, casters };
      };
      const make = mk.bind(this), farB = yield* make(2); yield;
      this.batches.set(modelId, [yield* make(1, farB), farB]);
    }
  }

  private resolved(vclass: TrafficInstance['vclass'], variant: number) {
    let byV = this.resolveCache.get(vclass); if (!byV) this.resolveCache.set(vclass, (byV = new Map()));
    let r = byV.get(variant);
    if (!r) {
      const x = resolve(vclass, variant);
      const spec = MODEL_BY_ID.get(x.modelId);
      const v = spec ? variantOf(spec, variant) : null;
      const paint = new THREE.Color(x.paint);
      const boxed = !!spec && !!skinPanel(spec);
      r = { modelId: x.modelId, paint, vinyl: v && v.vinyl !== 'none' ? new THREE.Color(v.vinylColor) : paint, wear: v ? [v.dirt, v.wear.rust, v.wear.age] : [0.3, 0, 0], livery: boxed && v ? fleetLiveryIndex(v.seed) + LAY_STEP * skinLay(v.seed) : spec?.cls === 'taxi' ? CAB_ROUNDEL_SLOT : spec?.cls === 'icecream' ? VENDOR_SLOT + (spec.livery === 'coffee' ? 1 : 0) : v?.whitewall ? WHITEWALL : -1 };
      byV.set(variant, r);
    }
    return r;
  }

  /**
   * Seats of the moving cars drawn in full detail this frame, for a real seated figure each (the simple cars have a driver of
   * their own in the glass, gen/cabin.ts): the hip joint in the world, the car's heading, how far ducked. Reused every frame.
   */
  readonly drivers: DriverSeat[] = [];
  /** Plain figures in those seats, one draw. False once real ones are seated from `drivers`. `?vehdrivers=0`: empty seats. */
  driverFigures = DRIVERS;
  private figures: DriverFigures | null = null;
  /** Drivers on their way down or up: 0.25 s to duck at `alarmed`, a second and a half to look up again. */
  private readonly ducking = new Map<unknown, { k: number; at: number }>();
  private ducked(it: TrafficInstance, dt: number): number {
    const { id, alarmed } = it as TrafficInstance & { id?: number | string; alarmed?: boolean };
    if (id === undefined) return alarmed ? 1 : 0;
    let s = this.ducking.get(id);
    if (!s) { if (!alarmed) return 0; if (this.ducking.size > 64) this.ducking.clear(); this.ducking.set(id, (s = { k: 0, at: this.frame })); }
    if (s.at !== this.frame) { s.at = this.frame; s.k = Math.min(1, Math.max(0, s.k + (alarmed ? dt / 0.25 : -dt / 1.5))); }
    if (!s.k && !alarmed) this.ducking.delete(id);
    return s.k;
  }

  /** Instances follow the shared contract (src/shared/traffic.ts); light bits drive the lamp parts. */
  setInstances(list: readonly TrafficInstance[], camera?: THREE.Vector3, lit?: { litHead: Set<string>; litRear: Set<string> }) {
    const t0 = performance.now();
    this.movingU.value = this.moving ? 1 : 0;
    if (this.moving && camera && (this.quality === 'high' || this.quality === 'ultra')) streetReflections(this.object, camera, true);
    const dt = this.lastT < 0 ? 1e9 : Math.min(0.25, (t0 - this.lastT) / 1000);
    const first = this.lastT < 0;
    this.lastT = t0; this.frame++; this.drivers.length = 0;
    const pools = groundLightLevel() > 0.02;
    const d2 = this.lod2Distance * this.lod2Distance;
    const blink = Math.floor(t0 / 380) % 2 === 0;
    const L = this.lampCols;
    const step = this.fadeTime > 0 ? dt / this.fadeTime : 1e9;
    const draw = (it: TrafficInstance, idx: number, fade: number, was?: Float64Array, steer = 0) => {
      const r = this.resolved(it.vclass, it.variant);
      if (!this.ready(r.modelId)) { S.dirty = true; return; }
      // at most one new model batch per frame (two LODs of meshes, geometry clones, bakes): a street of models
      // first seen together comes in over a few frames (PERF Corwin, Low: 32-42 ms in setInstances)
      if (!this.batches.has(r.modelId)) { S.dirty = true; if (this.builtFrame === this.frame) return; this.builtFrame = this.frame; if (!this.stepBatch(r.modelId, this.frame < 120 ? 30 : STEP_MS)) return; }
      if (fade > 0 && fade < 1 || fade < 0 && fade > -1 || idx < 0) S.dirty = true; // dithering in or out
      if (it.lights & (VehicleLights.Hazard | VehicleLights.IndicatorLeft | VehicleLights.IndicatorRight | VehicleLights.Siren)) S.dirty = true; // blinks
      if (camera) { const d = Math.hypot(it.x - camera.x, it.z - camera.z); slack = Math.min(slack, Math.abs(d - this.lod2Distance), Math.abs(d - CAST_NEAR)); }
      const far = camera ? (it.x - camera.x) ** 2 + (it.z - camera.z) ** 2 > d2 : false;
      const b = this.batch(r.modelId, far ? 1 : 0);
      if (b.n >= this.maxInstances) return;
      this._q.setFromAxisAngle(this._y, it.yaw);
      this._m.compose(this._p.set(it.x, it.y, it.z), this._q, this._s);
      const i = b.n++, duck = this.moving ? this.ducked(it, dt) : 0, heading = duck ? headingWith(it.yaw, duck) : it.yaw;
      if (this.moving && fade < 0) {
        const spec = MODEL_BY_ID.get(r.modelId), id = (it as { id?: number | string }).id;
        if (spec && id !== undefined) {
          const [sx, sy, sz] = spec.seats.driver, c = Math.cos(it.yaw), s = Math.sin(it.yaw);
          this.drivers.push({ id, model: r.modelId, variant: it.variant, x: it.x + sx * c + sz * s, y: it.y + sy, z: it.z + sz * c - sx * s, yaw: it.yaw, duck });
          if (this.driverFigures) {
            if (!this.figures) { this.figures = new DriverFigures(10); this.object.add(this.figures.mesh); }
            const n = typeof id === 'number' ? id : it.variant; this.figures.add(it.x + sx * c + sz * s, it.y + sy, it.z + sz * c - sx * s, it.yaw, spec.gh.roofY - sy, duck, (((n * 0.6180339) % 1) + 1) % 1);
          }
        }
      }
      for (const m of b.meshes) {
        if (isInst(m)) m.place(i, it.x, it.y, it.z, m === b.body ? heading : it.yaw, was); else m.setMatrixAt(i, this._m);
        const fa = m.geometry.getAttribute('instFade') as THREE.InstancedBufferAttribute | undefined;
        // moving promoted cars keep the instance's lamps (lit tail, brake, head, sign): the static car has none
        // (a merged batch takes the signed fade: its shader keeps the lamps of a promoted moving car)
        if (fa) fa.setX(i, fade >= 0 || (m === b.body && b.lamps === b.body) ? fade : m === b.shadow || (this.moving && m === b.lamps) ? -fade : 0);
      }
      if (b.quad) this.decals!.addShadow(this._m, b.quad.shadow, Math.abs(fade));
      if (b.casters) {
        const C = b.casters, nearC = !camera || (it.x - camera.x) ** 2 + (it.z - camera.z) ** 2 < CAST_NEAR * CAST_NEAR;
        const m = nearC ? C.near : C.far, j = nearC ? C.nn++ : C.nf++;
        if (isInst(m)) m.place(j, it.x, it.y, it.z, it.yaw); else m.setMatrixAt(j, this._m);
        // a promoted car's shadow stays with its instance's shadow-only caster (the LOD0 car doesn't cast: a second
        // caster doubled it, and its shadow-pass builds were a ~60 ms frame)
        (m.geometry.getAttribute('instFade') as THREE.InstancedBufferAttribute).setX(j, Math.abs(fade));
      }
      const A = b.att;
      A.paint.setXYZ(i, r.paint.r, r.paint.g, r.paint.b); A.vinyl.setXYZ(i, r.vinyl.r, r.vinyl.g, r.vinyl.b);
      A.wear.setXYZ(i, r.wear[0], r.wear[1], r.wear[2]); A.liv.setX(i, r.livery);
      // delivery stop: the rear doors open over the instance and over its LOD0 car alike (same transform)
      // (a promoted car comes in with fade < 0, the instance masked under its LOD0 car: the quad still draws, 2 cm
      // behind the LOD0 car's closed doors; engine repro: High 20:50, box_truck 1695 drawn shut)
      if (b.rear && Math.abs(fade) > 0.5 && (it as { rearOpen?: boolean }).rearOpen) { const k = b.nr++; if (isInst(b.rear)) b.rear.place(k, it.x, it.y, it.z, it.yaw, was); else b.rear.setMatrixAt(k, this._m); }
      const lt = it.lights;
      if (pools && idx >= 0 && (fade > 0.5 || (this.moving && fade < -0.5))) {
        const key = litKey(idx);
        if (lt & VehicleLights.Head) { if (b.quad) this.decals!.addPool(this._m, b.quad.pool); else b.pool!.setMatrixAt(b.np++, this._m); }
        if (!lit?.litRear.has(key)) {
          if (lt & VehicleLights.Brake) { if (b.quad) this.decals!.addBrake(this._m, b.quad.glow); else b.brake!.setMatrixAt(b.nb++, this._m); }
          else if (lt & VehicleLights.Head) { if (b.quad) this.decals!.addTail(this._m, b.quad.glow); else b.tailGlow!.setMatrixAt(b.nt++, this._m); }
        }
      }
      const flash = blink && (lt & (VehicleLights.Hazard | VehicleLights.IndicatorLeft | VehicleLights.IndicatorRight)) !== 0;
      const tc = flash ? L.amber : lt & VehicleLights.Brake ? L.brake : lt & VehicleLights.Reverse ? L.reverse : lt & VehicleLights.Head ? L.tailRun : L.tailOff;
      const hc = lt & VehicleLights.Head ? L.headOn : L.headOff;
      const cls = MODEL_BY_ID.get(r.modelId)?.cls, police = cls !== 'taxi' && cls !== 'bus'; // emergency beacons (cars and police bikes) follow the Siren bit
      const sc = cls === 'bus' ? (lt & VehicleLights.Head ? L.destNight : L.destDay) : police ? (lt & VehicleLights.Siren && blink ? L.beacon : L.beaconOff) : lt & OFF_DUTY ? L.offDuty : lt & VehicleLights.RoofLight ? L.signOn : L.signOff;
      A.tail.setXYZ(i, tc.r, tc.g, tc.b); A.head.setXYZ(i, hc.r, hc.g, hc.b); if (isInst(b.body)) A.head.setW(i, steer); A.sign.setXYZ(i, sc.r, sc.g, sc.b);
    };
    if (this.lod0Near > 0 && camera) this.promote(list, camera);
    else if (this.promo.size) this.unpromoteAll();
    if (!this.moving && PARK_SKIP && camera && !lit && this.unchanged(list, camera, pools)) { this.skipped++; this.lastMs = performance.now() - t0; return; }
    const S = this.still; S.dirty = this.moving || !PARK_SKIP || !camera || !!lit; let slack = 1e9;
    for (const pair of this.batches.values()) for (const b of pair) { b.n = 0; b.np = 0; b.nb = 0; b.nt = 0; b.nr = 0; if (b.casters) { b.casters.nn = 0; b.casters.nf = 0; } }
    this.decals?.begin(); this.figures?.begin();
    // live instances: new keys (sim view id, else class+variant) dither in over fadeTime
    // the nearest first: a car standing in front hides the ones behind it before their paint is worked out
    const order = this.order; order.length = list.length;
    for (let i = 0; i < list.length; i++) order[i] = i;
    if (camera && NEAR_FIRST) { const D = this.orderD; for (let i = 0; i < list.length; i++) D[i] = (list[i].x - camera.x) ** 2 + (list[i].z - camera.z) ** 2; order.sort((a, b) => D[a] - D[b]); }
    order.forEach((idx) => {
      const it = list[idx];
      const key = keyOf(it);
      let f = this.fades.get(key);
      if (!f) { f = { t: first ? 1 : 0, seen: 0, gone: false, last: it, was: Float64Array.of(it.x, it.y, it.z, it.yaw), roll: { x: it.x, z: it.z, yaw: it.yaw, to: 0, at: 0 } }; this.fades.set(key, f); }
      f.gone = false; f.seen = this.frame; f.last = it;
      f.t = Math.min(1, f.t + step);
      // a car drawn as LOD0 keeps only its contact shadow here (fade 0 masks the instance's body, trim and lamps)
      const pr = this.promo.get(key);
      if (pr?.live && this.moving) { pr.car.object.position.set(it.x, it.y, it.z); pr.car.object.rotation.y = it.yaw; }
      const spec = this.moving ? MODEL_BY_ID.get(this.resolved(it.vclass, it.variant).modelId) : undefined, steer = spec ? steerOf(f.roll, it, spec.wheelbase, dt) : 0;
      if (pr?.live && this.moving) pr.car.steer?.(steer);
      const dr = this.doorsOpen.size ? this.doorsOpen.get(key) : undefined;
      if (dr) { dr.t += Math.min(dt, 0.25); if (pr?.live) pr.car.door?.(dr.side, dr.rear, doorSwing(dr.t / dr.dur)); if (dr.t >= dr.dur) this.doorsOpen.delete(key); }
      draw(it, idx, pr?.live ? -f.t : f.t, f.was, steer);
      f.was[0] = it.x; f.was[1] = it.y; f.was[2] = it.z; f.was[3] = it.yaw;
    });
    // instances that left: dither out where they were last seen
    for (const [key, f] of this.fades) {
      if (f.seen === this.frame) continue;
      f.gone = true;
      f.t -= step;
      if (f.t <= 0) { this.fades.delete(key); continue; }
      draw(f.last, -1, f.t, undefined, f.roll.at);
    }
    for (const pair of this.batches.values()) for (const b of pair) {
      for (const m of b.meshes as Copies[]) {
        if (isInst(m)) { m.show(b.n); continue; }
        m.count = b.n;
        if (b.n) {
          upload(m.instanceMatrix, b.n); if (m.instanceColor) upload(m.instanceColor, b.n);
          for (const k in m.geometry.attributes) { const x = m.geometry.attributes[k] as THREE.InstancedBufferAttribute; if (x.isInstancedBufferAttribute) upload(x, b.n); }
        }
        m.visible = b.n > 0;
      }
      if (b.casters) {
        const C = b.casters;
        for (const [m, n] of [[C.near, C.nn], [C.far, C.nf]] as [Copies, number][]) {
          if (isInst(m)) { m.show(n); continue; }
          m.count = n; m.visible = n > 0;
          if (n) { upload(m.instanceMatrix, n); upload(m.geometry.getAttribute('instFade') as THREE.InstancedBufferAttribute, n); }
        }
      }
      if (b.rear && isInst(b.rear)) {
        // one hidden far below when none is open: its program builds with the batch's
        if (!b.nr && b.n) b.rear.place(0, 0, -1e4, 0, 0);
        b.rear.show(Math.max(b.nr, b.n ? 1 : 0));
      } else if (b.rear) {
        // drawn with the batch even when none is open (one instance at zero scale): its program builds with the batch's
        if (!b.nr && b.n) b.rear.setMatrixAt(0, ZERO_M);
        b.rear.count = Math.max(b.nr, b.n ? 1 : 0); b.rear.visible = b.n > 0;
        if (b.n) upload(b.rear.instanceMatrix, b.rear.count);
      }
      if (!b.quad) for (const [m, n] of [[b.pool, b.np], [b.brake, b.nb], [b.tailGlow, b.nt]] as [THREE.InstancedMesh, number][]) {
        m.count = n; m.visible = n > 0;
        if (n) upload(m.instanceMatrix, n);
      }
    }
    this.decals?.flush();
    if (!S.dirty && camera) this.remember(list, camera, pools, slack);
    else S.n = -1;
    this.figures?.end();
    this.lastMs = performance.now() - t0;
  }

  /** The promotions' state as a short key (at most lod0Near entries): a car going live changes its instance's fade. */
  private promoKey() { let k = ''; for (const [key, p] of this.promo) if (p.live) k += key + ','; return k; }
  private remember(list: readonly TrafficInstance[], cam: THREE.Vector3, pools: boolean, slack: number) {
    const S = this.still, n = list.length;
    if (S.num.length < n * 6) S.num = new Float64Array(Math.max(64, n * 6 * 1.5) | 0);
    S.vc.length = n;
    for (let i = 0; i < n; i++) {
      const it = list[i], o = i * 6;
      S.num[o] = it.x; S.num[o + 1] = it.y; S.num[o + 2] = it.z; S.num[o + 3] = it.yaw; S.num[o + 4] = lightsKey(it); S.num[o + 5] = it.variant;
      S.vc[i] = it.vclass;
    }
    S.n = n; S.cx = cam.x; S.cz = cam.z; S.slack = slack - 0.05; S.pools = pools; S.promo = this.promoKey();
  }
  private unchanged(list: readonly TrafficInstance[], cam: THREE.Vector3, pools: boolean): boolean {
    const S = this.still, n = list.length;
    if (S.n !== n || pools !== S.pools || Math.hypot(cam.x - S.cx, cam.z - S.cz) >= S.slack) return false;
    for (let i = 0; i < n; i++) {
      const it = list[i], o = i * 6;
      if (it.x !== S.num[o] || it.y !== S.num[o + 1] || it.z !== S.num[o + 2] || it.yaw !== S.num[o + 3] || lightsKey(it) !== S.num[o + 4] || it.variant !== S.num[o + 5] || it.vclass !== S.vc[i]) return false;
    }
    return this.promoKey() === S.promo;
  }

  private promote(list: readonly TrafficInstance[], cam: THREE.Vector3) {
    const R2 = this.lod0Radius * this.lod0Radius, keep2 = R2 * 1.3;
    const near: { it: TrafficInstance; key: string; d2: number }[] = [];
    for (const it of list) {
      // to the nearest point of its body: a truck's center is 5 m off while its side is at your shoulder
      const far = 9 + this.lod0Radius * 3;
      if (Math.abs(it.x - cam.x) > far || Math.abs(it.z - cam.z) > far) continue;
      let d2 = bodyDist2(it, this.dims.get(this.resolved(it.vclass, it.variant).modelId), cam);
      if (this.moving) { const k = this.sizeK(it); d2 /= k * k; } // screen size: a 12 m bus at 30 m ~ a car at 12 m
      const key = keyOf(it);
      if (this.doorsOpen.has(key)) d2 /= 4;
      if (d2 > keep2 || widthPx(it, this.dims.get(this.resolved(it.vclass, it.variant).modelId), cam) < (this.promo.has(key) ? DETAIL_PX * 0.8 : DETAIL_PX) && !this.doorsOpen.has(key)) continue;
      if ((this.fades.get(key)?.t ?? 0) < 1 && !this.promo.has(key)) continue; // still dithering in
      near.push({ it, key, d2 });
    }
    near.sort((a, b) => a.d2 - b.d2);
    const rank = new Map(near.map((x, i) => [x.key, i]));
    // drop: gone from the list, past the keep radius, or two places out of the ring (hysteresis)
    for (const [key, p] of this.promo) {
      const r = rank.get(key);
      if (r === undefined || r >= this.lod0Near + 2) { this.dropPromo(key, p); }
    }
    // a newcomer closer than a car already in the ring takes its place (it used to wait for that car to fall two places
    // out, so with the ring full the nearest one or two stayed LOD1 beside the camera)
    if (performance.now() - this.lastPromo >= PROMO_GAP_MS) { const out = displaced(near, this.promo, this.lod0Near, R2); if (out) this.dropPromo(out, this.promo.get(out)!); }
    // stage: built 400 m down with every material hidden, then one material turned on per frame (each costs a
    // node build, 10-40 ms for the paint on a slow CPU: all twelve in one frame was a 260-340 ms hitch); moved into
    // place a few frames after the last
    for (const p of this.promo.values()) {
      if (p.live || p.compiling) continue;
      const m = p.hidden.pop();
      if (m) { m.visible = true; continue; }
      if (--p.settle > 0) continue;
      p.car.object.position.y += STAGE_DEPTH;
      p.car.object.traverse((o) => { o.frustumCulled = true; });
      p.live = true;
    }
    if (FINE_NEAR && this.closeUps(near)) return;
    if (this.building) { // begun: finished even if it is out of reach by now (the drop above takes it next frame)
      const r = this.building(); if (!r) return;
      this.building = null; r();
      return;
    }
    // add: one new car at a time (none while one is staging), nearest first, at least PROMO_GAP_MS apart
    if (this.promo.size >= this.lod0Near || performance.now() - this.lastPromo < PROMO_GAP_MS) return;
    for (const p of this.promo.values()) if (!p.live) return;
    for (const x of near) {
      if (x.d2 > R2 || this.promo.size >= this.lod0Near) break;
      if (this.promo.has(x.key)) continue;
      const r = this.resolved(x.it.vclass, x.it.variant);
      const spec = MODEL_BY_ID.get(r.modelId);
      if (!spec) continue; // two-wheelers stay instanced
      try {
        // a trim the instances never drew: built in the worker (PERF 9.4 Low walk: ~40 ms of builder work on the main
        // thread when it was generated here); the next car meanwhile, this one once it has landed
        const v = variantOf(spec, x.it.variant);
        if (!hasAsset(spec, v)) { void requestAsset(spec, v).catch(() => undefined); continue; }
        if (STEP_MS < Infinity && !staticCarReady(r.modelId, x.it.variant)) continue; // a truck's sides, in the worker as well
        let car!: StaticCar;
        const it = staticCarSteps(this.object, r.modelId, { x: x.it.x, y: x.it.y - STAGE_DEPTH, z: x.it.z, yaw: x.it.yaw }, { variant: x.it.variant, quality: this.quality, merged: true, onGround: true, share: true });
        const enter = () => {
        const hidden = new Set<THREE.Material>();
        // materials another promoted car draws (the share tiers' per-signature sets: paint, glass, lamps) stay on:
        // hiding them while this car staged blanked the live car's paint for a few frames, its dark inner skin showing
        // (oversight: a near bus flashing black on promotion)
        const inUse = new Set<THREE.Material>();
        for (const p of this.promo.values()) p.car.object.traverse((o) => { const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (mm) for (const m of Array.isArray(mm) ? mm : [mm]) inUse.add(m); });
        car.object.traverse((o) => {
          o.frustumCulled = false;
          // the instance under it keeps casting the car's shadow (it only fades its colour out): a second caster
          // doubled it, and its shadow-pass node builds were a ~60 ms frame when the car went live
          o.castShadow = false;
          const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
          if (mm) for (const m of Array.isArray(mm) ? mm : [mm]) if (m.visible && !m.userData.shared && !m.userData.shareReused && !inUse.has(m)) hidden.add(m); // shared ones: other cars show them
        });
        const entry = { car, live: false, settle: 2, hidden: [] as THREE.Material[], compiling: false, modelId: r.modelId, variant: x.it.variant, fine: null as GeneratedModel | null };
        if (this.precompile) {
          // the engine compiles it off the frame, hidden from the frames until it resolves. compileAsync gathers what
          // to compile synchronously, as the call starts, and skips invisible objects: visible only around the call.
          entry.compiling = true;
          const done = () => { if (this.promo.get(x.key) !== entry) return; entry.compiling = false; car.object.visible = true; };
          let pending: Promise<void>;
          try { pending = this.precompile(car.object); } finally { car.object.visible = false; }
          pending.then(done, done);
        } else {
          for (const m of hidden) m.visible = false;
          entry.hidden = [...hidden];
        }
        this.promo.set(x.key, entry);
        this.lastPromo = performance.now();
        };
        this.building = () => { try { const t0 = performance.now(); do { const n = it.next(); if (n.done) { car = n.value; return enter; } } while (performance.now() - t0 < STEP_MS); return null; } catch (e) { console.warn('[vehicles] parked LOD0', r.modelId, e); this.building = null; return null; } };
        const now = STEP_MS === Infinity ? this.building() : null; if (now) { this.building = null; now(); }
      } catch (e) { console.warn('[vehicles] parked LOD0', r.modelId, e); }
      break;
    }
  }
  /** Length relative to a 4.8 m sedan, 1..2.5 (buses and trucks reach further in the promotion ring). */
  private sizeK(it: TrafficInstance) {
    const d = this.dims.get(this.resolved(it.vclass, it.variant).modelId);
    const len = d ? d.maxZ - d.minZ : 4.8;
    return Math.min(2.5, Math.max(1, len / 4.8));
  }
  /** The near car being built: a step a frame; gives what puts it on stage once it is whole. */
  private building: (() => (() => void) | null) | null = null;
  /** The one or two cars right beside the camera draw a finer mesh of themselves; true on the frame one changes over. */
  private closeUps(near: readonly { key: string; d2: number }[]): boolean {
    if (this.quality !== 'high' && this.quality !== 'ultra') return false;
    let rank = 0; const keep = new Set<string>(); let want: { key: string } | null = null;
    for (const x of near) {
      const p = this.promo.get(x.key); if (!p?.live || !p.car.closeUp) continue;
      const spec = MODEL_BY_ID.get(p.modelId)!; if (!spec.photo) continue;
      if (rank < FINE_NEAR + (p.fine ? 1 : 0) && x.d2 < (p.fine ? FINE_OUT : FINE_IN) ** 2) { keep.add(x.key); if (!p.fine && !want) want = x; }
      rank++;
    }
    let fine = 0;
    for (const [k, p] of this.promo) if (p.fine) { if (keep.has(k)) { fine++; continue; } p.car.closeUp!(null); releaseHero(p.fine); p.fine = null; return true; }
    if (!want || fine >= FINE_NEAR) return false;
    const p = this.promo.get(want.key)!, spec = MODEL_BY_ID.get(p.modelId)!, v = variantOf(spec, p.variant), g = heroModelIfReady(spec, v, 'street');
    if (!g) { void requestHeroModel(spec, v, 'street').catch(() => undefined); return false; }
    holdHero(g); p.fine = g; p.car.closeUp!(g);
    return true;
  }
  private unpromoteAll() { for (const [k, p] of this.promo) this.dropPromo(k, p); }
  /** Dispose a promoted car; one dropped mid-staging turns its still-hidden materials back on (a later car of the same set draws them). */
  private dropPromo(key: string, p: { car: { dispose(): void }; hidden: THREE.Material[]; fine: GeneratedModel | null }) {
    for (const m of p.hidden) m.visible = true;
    p.hidden.length = 0;
    p.car.dispose(); this.promo.delete(key);
    if (p.fine) { releaseHero(p.fine); p.fine = null; }
  }

  /**
   * A door on a car near the camera opens, lets someone through and shuts again within `duration` seconds: the sim's
   * `carDoor { vehicle, door: 'rear_r' | 'rear_l' | 'front_r' | 'front_l', duration }`. Only cars drawn in full detail
   * have doors; the car moves up in that queue while its door is in use. No draw, no upload of its own.
   */
  carDoor(e: { vehicle: number | string; door: string; duration: number }) {
    this.doorsOpen.set('i' + e.vehicle, { side: e.door.endsWith('_l') ? -1 : 1, rear: e.door.startsWith('rear'), t: 0, dur: Math.max(0.6, e.duration) });
  }
  private doorsOpen = new Map<string, { side: 1 | -1; rear: boolean; t: number; dur: number }>();

  /** Drop instances by sim view id at once, with no dither-out (a promoted car's physics body replaces it). */
  cut(ids: Iterable<number | string>) { for (const id of ids) this.fades.delete('i' + id); this.still.n = -1; }

  /**
   * Real-light requests for traffic near the camera (headlamps on, or braking), for CarLightPool.
   * Keys are 'traffic:<index in list>'; pass the pool back to setInstances to hide their ground pools.
   */
  lightCandidates(list: readonly TrafficInstance[], camera: THREE.Vector3, radius = 45): LightCandidate[] {
    const out: LightCandidate[] = [];
    const r2 = radius * radius;
    list.forEach((it, i) => {
      const lt = it.lights;
      if (!(lt & (VehicleLights.Head | VehicleLights.Brake))) return;
      const d2 = (it.x - camera.x) ** 2 + (it.z - camera.z) ** 2;
      if (d2 > r2) return;
      const r = this.resolved(it.vclass, it.variant);
      if (!this.batches.has(r.modelId)) return; // not drawn yet
      const d = this.dims.get(r.modelId)!;
      const s = Math.sin(it.yaw), c = Math.cos(it.yaw);
      const at = (z: number, y: number) => new THREE.Vector3(it.x + s * z, it.y + y, it.z + c * z);
      out.push({
        key: litKey(i), dist2: d2,
        head: lt & VehicleLights.Head ? { pos: at(d.minZ - 0.4, d.headY), target: at(d.minZ - 20, d.headY - 0.1) } : null,
        rear: { pos: at(d.maxZ + 0.6, 0.8), brake: !!(lt & VehicleLights.Brake) },
      });
    });
    return out;
  }

  dispose() {
    this.figures?.dispose(); this.figures = null;
    this.unpromoteAll();
    for (const pair of this.batches.values()) for (const b of pair) for (const m of [...b.meshes, b.pool, b.brake, b.tailGlow, ...(b.casters ? [b.casters.near, b.casters.far] : [])]) if (m) { m.geometry.dispose(); (m as THREE.InstancedMesh).dispose?.(); }
    this.decals?.dispose();
    for (const m of this.shadowMats) m.dispose();
    Object.values(this.mats).forEach((m) => m.dispose());
    this.object.removeFromParent();
  }
}

/** Squared distance on the ground from a point to a vehicle's footprint (0 inside it), or to its center when the size is unknown. */
/** Cars are drawn nearest first. `?vehorder=0`: in the list's order. */
const NEAR_FIRST = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehorder') !== '0'; } catch { return true; } })();
/** Full detail only for a car at least this wide on a 720-line screen (`?vehpx=0`: by distance alone). */
const DETAIL_PX = (() => { try { return Number(new URLSearchParams(globalThis.location?.search ?? '').get('vehpx') ?? 300); } catch { return 300; } })();
/** How many pixels wide a car's near face stands on a 720-line screen (50 degrees high): long from the side, narrow from the front. */
export function widthPx(it: { x: number; z: number; yaw: number }, dims: { minZ: number; maxZ: number; halfW: number } | undefined, cam: { x: number; z: number }): number {
  const dx = it.x - cam.x, dz = it.z - cam.z, d = Math.hypot(dx, dz), L = dims ? dims.maxZ - dims.minZ : 5.4, W = dims ? dims.halfW * 2 : 2;
  if (d < 3) return Infinity;
  const along = Math.abs((dx * Math.sin(it.yaw) + dz * Math.cos(it.yaw)) / d), wide = L * Math.sqrt(1 - Math.min(1, along * along)) + W * along;
  return (wide / Math.max(1.5, d - (L * along + W * Math.sqrt(1 - Math.min(1, along * along))) / 2)) * 772;
}
export function bodyDist2(it: { x: number; z: number; yaw: number }, d: { minZ: number; maxZ: number; halfW: number } | undefined, p: { x: number; z: number }): number {
  const dx = p.x - it.x, dz = p.z - it.z;
  if (!d) return dx * dx + dz * dz;
  const s = Math.sin(it.yaw), c = Math.cos(it.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.max(0, Math.abs(lx) - d.halfW) ** 2 + Math.max(0, d.minZ - lz, lz - d.maxZ) ** 2;
}
/**
 * The promoted car that gives up its place when the ring is full and one of the nearest `cap` cars still waits:
 * the furthest one, if it is clearly further (1.3 x) than the one waiting. `near` is sorted nearest first.
 */
export function displaced(near: readonly { key: string; d2: number }[], promo: ReadonlyMap<string, { live: boolean }>, cap: number, r2 = Infinity): string | null {
  if (promo.size < cap) return null;
  for (const p of promo.values()) if (!p.live) return null; // one is staging: the next frame decides
  const want = near.slice(0, cap).find((x) => !promo.has(x.key) && x.d2 <= r2);
  if (!want) return null;
  for (let i = near.length - 1; i >= 0; i--) if (promo.has(near[i].key)) return near[i].d2 > want.d2 * 1.69 + 0.25 ? near[i].key : null;
  return null;
}

/** How far a door is open through its use (0..1 of the time): out in the first quarter, held, shut in the last. */
export const doorSwing = (k: number) => { const e = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }; return e(k / 0.25) * (1 - e((k - 0.75) / 0.23)); };
const STAGE_DEPTH = 400;
/** Least time between two parked-car promotions. */
const PROMO_GAP_MS = 250;

/** Stable identity for fading: the sim's view id when present, else class + variant. */
function keyOf(it: TrafficInstance): string {
  const id = (it as TrafficInstance & { id?: number | string }).id;
  if (id === undefined) return it.vclass + ':' + it.variant;
  let k = idKeys.get(id);
  if (!k) { if (idKeys.size > 8192) idKeys.clear(); idKeys.set(id, (k = 'i' + id)); }
  return k;
}
/** Per-frame keys, made once each (zero steady garbage): instance ids, and the light pool's 'traffic:' + list index. */
const idKeys = new Map<number | string, string>(), litKeys: string[] = [];
const litKey = (i: number) => (litKeys[i] ??= 'traffic:' + i);
let trafficShadow: THREE.MeshBasicNodeMaterial | null = null;
/** The share tiers' traffic contact shadow: black, alpha from the drawn mesh's own bake, faded per instance. */
function sharedTrafficShadow() {
  if (!trafficShadow) {
    const m = shadeInHaze(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }));
    m.colorNode = vec4(0, 0, 0, (objTextureNode() as { a: unknown }).a as never);
    fadeMask(m); onGround(m);
    m.name = 'veh-shared-traffic-shadow'; m.userData.pinBuilds = true;
    trafficShadow = m;
  }
  return trafficShadow;
}
/**
 * Vertex/instance attribute reads for the LOD1 looks. The merged batch packs them to stay within WebGL2's 16 vertex
 * attributes (its unpacked union was 21 and failed to link): 'kps' = (kind, part, seg), 'lvb' = (livUV, vbox), the lamps'
 * lens uv in 'color'.xy, the livery slot in instWear.w, the sign colour in the w of instPaint, instVinyl and instTail.
 */
/** Lamps that burn toward you, curved flanks under the street lights, more road dirt on the sills. `?vehnight=0`: as before. */
const NIGHTLY = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehnight') !== '0'; } catch { return true; } })();
/** Seats, wheel and the far windows followed through a car's glass (gen/cabin.ts). `?vehcabin=0`: the drawn-on seats. */
const CABIN = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehcabin') !== '0'; } catch { return true; } })();
let MIRRORED = false; // the glass gets the real reflection, so none is painted into its color
let PACKED = false;
/** Batches drawn by CarInstances (carInstances.ts): the merged look with the shared ground quads. */
const INST = VEH_INST && (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehmerge') !== '0'; } catch { return true; } })() && VEH_DECAL;
/** On the car, not in the world: with InstancedMesh these are the world's, and the patterns slid along a moving car. */
const posC = (): any => (INST ? carP : positionLocal), nrmC = (): any => (INST ? carN : normalLocal);
function at(name: string, type: 'float' | 'vec2' | 'vec3'): any {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  if (!PACKED) return attribute(name, type);
  const v4 = (n: string): any => attribute(n, 'vec4');
  switch (name) {
    case 'kind': return v4('kps').x; case 'part': return v4('kps').y; case 'seg': return v4('kps').z;
    case 'livUV': return v4('lvb').xy; case 'vbox': return v4('lvb').zw;
    case 'instHead': return INST ? v4('instHead').xyz : attribute(name, 'vec3');
    case 'uv': return attribute('color', 'vec3').xy;
    case 'instLivery': return v4('instWear').w;
    case 'instWear': case 'instPaint': case 'instVinyl': case 'instTail': return v4(name).xyz;
    case 'instSign': return vec3(v4('instPaint').w, v4('instVinyl').w, v4('instTail').w);
    default: return attribute(name, type);
  }
}
/**
 * PERF 15x L1 (`?vehmerge=0` off): a model-band's body, trim and lamps as one mesh, one draw. The three looks are the
 * separate materials' own nodes, picked per vertex by 'seg' (0 body, 1 trim, 2 lamps); the lamps are emissive over a
 * black base (the unlit lamp material's colour). A merged batch's 'instFade' is signed: below 0 the car is drawn as
 * LOD0, and the lamps stay only on moving traffic (the static car has none).
 */
const VEH_MERGE = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehmerge') !== '0'; } catch { return true; } })();
/** High and Ultra: paint and glass of the traffic's near level mirror the street panorama as the close cars do (`?vehmirror=0` for the painted-on one). */
const DRIVERS = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehdrivers') !== '0'; } catch { return true; } })();
const MIRROR = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehmirror') !== '0'; } catch { return true; } })();
/**
 * One of two looks per pixel, `k` 0 or 1 over a whole triangle: a branch, so a pixel pays for its own look only. As a
 * mix every pixel of the merged mesh ran paint, trim and lamps, about 11 noises and 5 texture reads against 4 and none
 * before the merge. Same picture (texture gradients hold: a triangle never straddles). `?vehbranch=0` mixes as before.
 */
const BRANCH = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehbranch') !== '0'; } catch { return true; } })();
const pick = (off: any, on: any, k: any): any => (BRANCH ? select(k.greaterThan(0.5), on, off) : mix(off, on, k)); // eslint-disable-line @typescript-eslint/no-explicit-any
/**
 * Low: past some 25 m the paint's dust, streaks and grain are finer than a pixel or two, so they fade out from 18 m and
 * a pixel beyond 26 m doesn't work them out (up to four noises each). `?vehlean=0`: at every distance.
 */
const VEH_LEAN = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehlean') !== '0'; } catch { return true; } })();
let LEAN = false;
/** On Low the paint's tone, its dust and the grime's edge read one noise (three elsewhere): `own` is the place each reads otherwise. */
let DUST: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
/** Where in the noise this car's dirt lies: without it a row of cabs carried the same stain on the same door. `?vehsame=1` as before. */
const OWN_DIRT = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehsame') !== '1'; } catch { return true; } })();
const own1 = (): any => (OWN_DIRT ? (at('instWear', 'vec3') as any).dot(vec3(61.7, 43.3, 87.1)) : float(0)); // eslint-disable-line @typescript-eslint/no-explicit-any
const dust = (own: any): any => (LEAN ? (DUST ??= grit((posC() as any).mul(2.6).add(vec3(0, 0, own1())))) : grit(own.add(vec3(0, 0, own1())))); // eslint-disable-line @typescript-eslint/no-explicit-any
function grit(at: any): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!LEAN) return mx_noise_float(at);
  const near: any = smoothstep(float(-26), float(-18), (positionView as any).z); // eslint-disable-line @typescript-eslint/no-explicit-any
  return select(near.greaterThan(0), (mx_noise_float(at) as any).mul(near), float(0)); // eslint-disable-line @typescript-eslint/no-explicit-any
}
/** `on(off)` where `k` is 1, else `off`: `off` is worked out once, ahead of the branch (as a pick, both halves spelled it out). */
const over = (off: any, k: any, on: (c: any) => any): any => (BRANCH ? (Fn(() => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const c: any = off.toVar(); If(k.greaterThan(0.5), () => { c.assign(on(c)); }); return c; // eslint-disable-line @typescript-eslint/no-explicit-any
}) as any)() : mix(off, on(off), k)); // eslint-disable-line @typescript-eslint/no-explicit-any
function mergedLook(halfAtlas: boolean, movingU: any, mirrored = false, lean = false): THREE.Material {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  PACKED = true; LEAN = lean;
  MIRRORED = mirrored;
  const a = new THREE.MeshStandardNodeMaterial() as any; DUST = null; wearTint(a, halfAtlas);
  const f = new THREE.MeshStandardNodeMaterial() as any; DUST = null; fixedLook(f, halfAtlas, movingU); MIRRORED = false;
  const l = new THREE.MeshBasicNodeMaterial() as any; lampColours(l);
  const lens = LENS ? lensLook() : null; // (here: `at` reads the packed attributes only while PACKED)
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, metalness: 0.1 });
  const seg: any = at('seg', 'float');
  const isF: any = (step(float(0.5), seg) as any).mul(step(seg, float(1.5))), isL: any = step(float(1.5), seg);
  m.aoNode = lod1AO();
  let glow: any;
  if (BRANCH) {
    // one choice for the whole look: the color runs first and leaves the rest for three to read
    const rough: any = property('float', 'vehRough'), metal: any = property('float', 'vehMetal'); const own: any = property('vec3', 'vehGlow'); glow = own; // (`own` in the body: it runs at build, when `glow` has the mirror added, and writing there wiped the mirror)
    m.colorNode = (Fn(() => {
      if (NIGHTLY) (normalView as any).x.toVar(); // the bent normal is worked out here, for every branch below
      const c: any = vec3(0, 0, 0).toVar(); rough.assign(0.2); metal.assign(0); own.assign(vec3(0, 0, 0));
      If(isL.greaterThan(0.5), () => { if (lens) { c.assign(lens); rough.assign(0.12); } own.assign(l.colorNode); })
        .ElseIf(isF.greaterThan(0.5), () => { c.assign(f.colorNode); rough.assign(f.roughnessNode); metal.assign(f.metalnessNode); own.assign(f.emissiveNode); })
        .Else(() => { c.assign(a.colorNode); rough.assign(a.roughnessNode); metal.assign(a.metalnessNode); });
      return c;
    }) as any)();
    m.roughnessNode = rough; m.metalnessNode = metal;
  } else {
    m.colorNode = pick(pick(a.colorNode, f.colorNode, isF), vec3(0, 0, 0), isL);
    m.roughnessNode = pick(pick(a.roughnessNode, f.roughnessNode, isF), float(0.2), isL);
    m.metalnessNode = pick(pick(a.metalnessNode, f.metalnessNode, isF), float(0), isL);
    glow = pick(vec3(0, 0, 0), f.emissiveNode, isF);
  }
  if (mirrored) {
    // one read for both: paint under its lacquer (duller with dirt and age; vinyl has none; truck enamel a fifth), glass sharp.
    // The weights are the close cars' (gen/materials)
    const w: any = at('instWear', 'vec3'), gl: any = isF.mul((step(float(0.5), at('kind', 'float')) as any).mul(step(at('kind', 'float'), float(1.5))));
    const pt: any = float(1).sub(isF).mul(float(1).sub(isL)).mul(float(1).sub(at('part', 'float') as any)), up: any = smoothstep(float(0.75), float(0.35), (nrmC().y as any).abs());
    const dull: any = clamp((w.x as any).mul(0.35).add(w.z.mul(0.35)), 0, 0.7), truck: any = step(float(-0.5), (at('vbox', 'vec2') as any).x);
    const flatN: any = normalView; let dome: any = flatN;
    if (CROWN) { // the lamps' light runs along a curved side too, not only the mirror
      const slab: any = slabK(), q: any = posC();
      // thin flat sheet is never quite flat: what it mirrors swims a little between its ribs
      const wave: any = vec3(sin(q.z.mul(5.3).add(q.y.mul(2.1)).add(q.x.mul(4.1))), sin(q.y.mul(6.7).add(q.x.mul(5.9)).add(q.z.mul(1.7))), 0).mul(0.022).mul(slab.max(truck));
      const bent: any = (mix(flatN, crownNormal(q, normalView, nrmC().y, float(1).sub(slab.mul(0.85))), pt.mul(float(1).sub(truck))) as any).add(wave.mul(pt)).normalize();
      if (NIGHTLY) m.normalNode = bent; else dome = bent;
    }
    const roof: any = NIGHTLY ? mix(float(1), float(0.45), smoothstep(float(1.15), float(1.3), posC().y as any).mul(float(1).sub(truck)).mul(float(1).sub(gl))) : float(1); // dust lies on a roof
    // glass bends up and down as the close cars' does: curved only across, one lamp head stood as a white bar from the top of a rear window to its foot (coach panes stay flat)
    const pane: any = CROWN && NIGHTLY ? gl.mul(smoothstep(float(1.7), float(1.5), posC().y as any)) : null;
    if (pane) dome = (mix(flatN, paneNormal(posC(), nrmC().x), pane) as any).normalize();
    const seen: any = streetMirror(mix(CROWN ? float(COAT_GAIN * 0.7) : up.mul(3.2).add(3.8), float(GLASS_WEIGHT), gl), mix(dull.mul(0.3).add(0.06), float(0.05), gl), pt.mul(float(1).sub(dull)).mul(mix(float(1), float(0.2), truck)).mul(roof).add(gl), dome, pane ? float(0) : mix(float(4), float(GLASS_RANGE), gl));
    if (seen) glow = glow.add(seen);
  }
  m.emissiveNode = BRANCH ? glow : pick(glow, l.colorNode, isL); // (a lamp has no share in the mirror's weights)
  const fa: any = attribute('instFade', 'float');
  (m as any).maskNode = (interleavedGradientNoise(screenCoordinate.xy) as any).lessThan(mix(fa.max(0), fa.abs(), isL.mul(movingU)));
  if (INST) (m as any).positionNode = carPosition;
  m.name = 'veh-traffic-merged';
  PACKED = LEAN = false; DUST = null;
  return m;
}
/** Concatenates the split parts (non-indexed) into one geometry with a per-vertex 'seg', filling missing attributes. */
function* mergeSegs(body: THREE.BufferGeometry, fixed: THREE.BufferGeometry, lamps: THREE.BufferGeometry, steer?: Map<string, number>): Generator<void, THREE.BufferGeometry> {
  const gs = [body, fixed, lamps], out = new THREE.BufferGeometry();
  const n = gs.reduce((a, g) => a + g.getAttribute('position').count, 0);
  const made = (name: string, size: number) => { const a = new Float32Array(n * size); out.setAttribute(name, new THREE.BufferAttribute(a, size)); return a; };
  const pos = made('position', 3), nrm = made('normal', 3), col = made('color', 3), kps = made('kps', 4), lvb = made('lvb', 4);
  // only the front wheels' corners are in `steer`: ask for those alone (a text key each)
  let z0 = Infinity, z1 = -Infinity; if (steer) for (const k of steer.keys()) { const z = +k.slice(k.lastIndexOf(',') + 1); if (z < z0) z0 = z; if (z > z1) z1 = z; }
  let at = 0;
  for (let seg = 0; seg < gs.length; seg++) {
    const g = gs[seg], arr = (name: string) => g.getAttribute(name)?.array as Float32Array | undefined;
    const P = g.getAttribute('position'), C = arr('color'), K = arr('kind'), R = arr('part'), U = arr('uv'), L = arr('livUV'), V = arr('vbox');
    pos.set(P.array as Float32Array, at * 3); nrm.set(arr('normal')!, at * 3); if (C) col.set(C, at * 3); else if (!U) col.fill(1, at * 3, (at + P.count) * 3);
    for (let i = 0; i < P.count; i++) {
      if (i % 6144 === 6143) yield;
      const o = at + i;
      if (!C && U) { col[o * 3] = U[i * 2]; col[o * 3 + 1] = U[i * 2 + 1]; }
      // w: a front wheel's kingpin (carInstances steerCode)
      kps[o * 4] = K ? K[i] : -1; kps[o * 4 + 1] = R ? R[i] : 0; kps[o * 4 + 2] = seg; kps[o * 4 + 3] = steer?.size && P.getZ(i) >= z0 && P.getZ(i) <= z1 ? steer.get(posKey(P, i)) ?? 0 : 0;
      lvb[o * 4] = L ? L[i * 2] : -1; lvb[o * 4 + 1] = L ? L[i * 2 + 1] : -1; lvb[o * 4 + 2] = V ? V[i * 2] : 0; lvb[o * 4 + 3] = V ? V[i * 2 + 1] : 0;
    }
    at += P.count;
  }
  return out;
}
/** Screen-door dissolve driven by the per-instance 'instFade' attribute (stays in the opaque pass). */
function fadeMask(m: THREE.Material) {
  (m as unknown as { maskNode: unknown }).maskNode = (interleavedGradientNoise(screenCoordinate.xy) as unknown as { lessThan(x: unknown): unknown }).lessThan(attribute('instFade', 'float'));
}

/**
 * Distant traffic matches the near cars' seeded wear (per-instance 'instWear' = dirt, rust, age):
 * the instance paint colour is multiplied by this tint, so grime darkens and warms the lower body,
 * rust browns the rocker band, and age lightens the up-facing panels.
 */
/** Lamps merged in one mesh: the vertex 'part' picks the instance's tail (0), head (1) or sign (2) colour. */
/**
 * A lens by the light that falls on it, not by a glow of its own: a chrome rim, red plastic with fluted ribs, the reflector's
 * two bowls and their bulbs a few centimeters behind it (they slide as you pass), headlamps silvered. `?vehlens=0`: painted bars.
 */
const LENS = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehlens') !== '0'; } catch { return true; } })();
function lensLook(lit = false): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const uv: any = at('uv', 'vec2'), part: any = at('part', 'float'), p: any = posC(), v: any = positionViewDirection, near: any = smoothstep(float(16), float(5), (positionView as any).z.negate());
  const e: any = vec2(0.5, 0.5).sub(uv.sub(0.5).abs()), rim: any = smoothstep(float(0.03), float(0.022), e.x).max(smoothstep(float(0.1), float(0.075), e.y));
  const slope: any = (normalView as any).xy.sub(v.xy), q: any = uv.add(vec2(slope.x.mul(0.06), slope.y.mul(0.2)));
  const bowl: any = vec2(q.x.mul(2).fract().sub(0.5).mul(1.7), q.y.sub(0.5)).length();
  const flute: any = (sin(p.x.add(p.z).mul(500)) as any).mul(0.22).mul(near).add(0.8), tier: any = float(1).sub(smoothstep(float(0.03), float(0.015), q.y.mul(3).fract().sub(0.5).abs()).mul(0.45));
  const red: any = mix(vec3(0.085, 0.006, 0.005), vec3(0.36, 0.022, 0.014), smoothstep(float(0.52), float(0.12), bowl)).add(vec3(0.3, 0.05, 0.03).mul(smoothstep(float(0.11), float(0.05), bowl))).mul(flute).mul(tier);
  // lit: the bulbs burn in their bowls, the ribs draw lines across, the rim stays dark
  if (lit) return mix(float(0.62), float(1.45), smoothstep(float(0.5), float(0.08), bowl)).add(smoothstep(float(0.2), float(0.04), bowl).mul(NIGHTLY ? 1.6 : 0)).mul(flute.mul(1.15)).mul(tier).mul(float(1).sub(rim.mul(0.96)));
  const r: any = (uv.sub(0.5) as any).length().mul(2), hq: any = (uv.add(slope.mul(0.1)).sub(0.5) as any).length().mul(2);
  const prism: any = (sin(p.x.mul(420)) as any).mul(0.14).mul(near).add(0.86);
  const clear: any = mix(mix(float(0.42), float(0.12), smoothstep(float(0.12), float(0.75), hq)).mul(prism), float(0.36), smoothstep(float(0.86), float(0.93), r));
  return mix(mix(red, vec3(0.5, 0.5, 0.49), rim), vec3(1, 0.99, 0.96).mul(clear), step(float(0.5), part)).mul(step(part, float(1.5)));
}
function lampColours(m: THREE.MeshBasicNodeMaterial) {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const part: any = at('part', 'float');
  const base: any = mix(mix(at('instTail', 'vec3') as any, at('instHead', 'vec3'), step(float(0.5), part)), at('instSign', 'vec3'), step(float(1.5), part));
  // a lens over a reflector, in the shading (no triangles): a hot core where the lens faces the eye, darker toward its
  // rim, and fine prism ribs (horizontal on tail lenses, a dimple grain on headlamps)
  const p: any = posC(), facing: any = normalView.z.abs();
  // radial lens coordinate (the round lenses' cap uv; boxes give a soft vignette): a hot core, a bright reflector ring
  const r: any = ((at('uv', 'vec2') as any).sub(0.5) as any).length().mul(2);
  const radial: any = mix(float(1.2), float(0.55), smoothstep(float(0.15), float(0.95), r)).add(smoothstep(float(0.6), float(0.75), r).mul(smoothstep(float(0.95), float(0.8), r)).mul(0.35));
  const head: any = step(float(0.5), part).mul(step(part, float(1.5)));
  // a lit headlamp: the LOD0 lens's hot core (about 4x the paper white) falling to about 1x at the rim, not a flat disc
  const litHead: any = head.mul(step(float(1), (at('instHead', 'vec3') as any).x));
  // a sealed beam throws its light ahead: seen from the front the brightest thing in the street, from the side a dim lens
  const ahead: any = NIGHTLY ? pow((normalView as any).dot(positionViewDirection).clamp(0, 1), float(6)) : float(0);
  // the filament's image in the middle, then the ribbed glass around it, dimmer by far: evenly bright, the whole lens burned out to a flat white disc or box
  const ribbed: any = (sin(p.x.mul(300)) as any).mul(0.3).mul(smoothstep(float(22), float(8), (positionView as any).z.negate())).add(1);
  const beam: any = NIGHTLY ? mix(float(1.3).add(ahead.mul(9)), float(0.17).add(ahead.mul(0.22)).mul(ribbed), smoothstep(float(0.08), float(0.55), r)).mul(mix(float(1), float(0.55), smoothstep(float(0.8), float(1), r))) : mix(float(2.05), float(0.5), smoothstep(float(0.1), float(1.1), r));
  // tail lenses are evenly lit, as LOD0's (radial only on the headlamps)
  const core: any = mix(float(0.55).add(facing.pow(3).mul(0.25)).mul(mix(float(1.2), radial, head)), beam, litHead); // <1 at the rim: a near-white lens keeps its gradient
  const ribs: any = mix((sin(p.y.mul(420)) as any).mul(0.12).add(0.94), (grit(p.mul(160)) as any).mul(0.14).add(0.97), head);
  // a coach's roll sign (the only 'sign' part above 2.4 m; taxi signs and beacons sit lower): a plain lit amber bar
  // at LOD1, a touch dimmer than the lamp colour so it reads as a backlit blind rather than a cream panel (the
  // lettering lives on the LOD0 atlas)
  const busSign: any = step(float(1.5), part).mul(step(float(2.4), p.y));
  const signK: any = mix(float(1), float(0.72), busSign);
  // an unlit lens gives back the daylight; the colors in lampCols are its night level (brake and running colors are above 0.2)
  const off: any = mix(step((at('instTail', 'vec3') as any).x, float(0.2)).mul(2.2), step((at('instHead', 'vec3') as any).x, float(0.9)).mul(0.9), head).mul(step(part, float(1.5)));
  const lit: any = mix(step(float(0.2), (at('instTail', 'vec3') as any).x), step(float(0.9), (at('instHead', 'vec3') as any).x), head);
  const byDay: any = LENS && PACKED && BRANCH ? mix(float(0.15), float(1), lit.max(step(float(1.5), part))) : float(1).add(off.mul(smoothstep(float(0.5), float(1), vehicleSkyNode())));
  const shape: any = LENS && PACKED && BRANCH ? mix(lensLook(true), float(1), step(float(0.5), part)) : float(1);
  m.colorNode = base.mul(shape).mul(core).mul(mix(ribs, float(1), step(float(1.5), part))).mul(signK).mul(byDay); // the sign box stays flat
}

/**
 * The fixed mesh by surface ('kind'): glass dark and glossy (the reflection does the work, as on the near cars),
 * chrome a polished metal, wood panels with lengthwise planks and grain, second paint glossy like the paint.
 */
/**
 * 'livUV' on the fixed geometry: the cargo box's side panels mapped onto the LOD0 fleet decal's rect (gen/body:
 * 80% of the box length at 4:1, centred, 0.1 m above the box middle), mirrored per side so the name reads
 * front to back on both. Everything else gets -1 (no livery). The faces are planar, so per-vertex UVs
 * interpolate exactly.
 */
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
/** Uploads only the live instances (the buffers are sized for maxInstances). */
function upload(a: THREE.BufferAttribute, n: number) {
  a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true;
}
/**
 * The layer only shadow cameras see: engine's SHADOW_ONLY_LAYER (render/warmup.ts, fa0de6a8; = 30). Every cascade
 * (and the single sun map) enables 0 and 30 from its first shadowed frame; no other camera sees 30.
 */
export { SHADOW_ONLY_LAYER };
/** Inside this distance (m) a near-band car casts with its own LOD1 shape (oversight gate: contact shadows within ~8 m). */
const CAST_NEAR = 15;
/** The lamp bits plus a delivery stop's open rear (both change what the instance draws). */
const lightsKey = (it: TrafficInstance) => it.lights + ((it as { rearOpen?: boolean }).rearOpen ? 1 << 20 : 0);
/** PERF 15x L2 kill switch: `?parkskip=0` rebuilds the parked instances every frame. */
const PARK_SKIP = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('parkskip') !== '0'; } catch { return true; } })();
const LOD2_CAST = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehcast') !== 'lod1'; } catch { return true; } })();
let casterMat: THREE.MeshBasicNodeMaterial | null = null;
/** The near-band shadow casters' material: depth only (never drawn in a colour pass), dithered with the fade. */
function casterMaterial() {
  if (!casterMat) { casterMat = new THREE.MeshBasicNodeMaterial(); fadeMask(casterMat); if (INST) (casterMat as unknown as { positionNode: unknown }).positionNode = carPosition; casterMat.name = 'veh-shared-caster'; casterMat.shadowSide = THREE.DoubleSide; /* the simple car is open underneath: back faces alone let the sun through hood and trunk */ casterMat.userData.vehShadow = true; casterMat.userData.pinBuilds = true; }
  return casterMat;
}
/** One position-only geometry from several (indexed or not): a shadow caster needs nothing else. */
function* positionsOnly(geos: THREE.BufferGeometry[]): Generator<void, THREE.BufferGeometry> {
  let nv = 0, ni = 0;
  for (const g of geos) { const n = g.getAttribute('position').count; nv += n; ni += g.index ? g.index.count : n; }
  const pos = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, i = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = p.count;
    for (let k = 0; k < n; k++) { pos[(v + k) * 3] = p.getX(k); pos[(v + k) * 3 + 1] = p.getY(k); pos[(v + k) * 3 + 2] = p.getZ(k); }
    if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.getX(k) + v; else for (let k = 0; k < n; k++) idx[i++] = v + k;
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1));
  yield;
  return yield* shareCornersSteps(out.index ? out.toNonIndexed() : out);
}
/** Nothing a car needs as it comes near takes more of one frame than this (ms), a step in hand finished. `?vehsteps=0`: all at once. */
const STEP_MS = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehsteps') === '0' ? Infinity : 1.5; } catch { return 1.5; } })();
/** Runs `it` for `ms`; true at its end. */
function runFor(it: Generator<void, unknown>, ms: number): boolean { const t0 = performance.now(); do { if (it.next().done) return true; } while (performance.now() - t0 < ms); return false; }
const PARKED_PROMO = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('parkedpromo') === '1'; } catch { return false; } })();
/** Cars per renderer that draw the close-up mesh, from this near (m, to the body) and until this far; High and Ultra. `?vehfine=0`: none. */
const FINE_NEAR = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehfine') !== '0' ? 2 : 0; } catch { return 2; } })(), FINE_IN = 9, FINE_OUT = 12;
/** Near parked cars drawn as LOD0 by tier (createTrafficRenderer { parked: true }). */
export function parkedLod0Near(q: Quality) { return q === 'low' ? 3 : q === 'medium' ? 4 : q === 'high' ? 6 : 8; }
/** Near moving traffic drawn as LOD0 by tier (createTrafficRenderer without { parked }); `?movpromo=0` off. */
export function movingLod0Near(q: Quality) { return MOVING_PROMO_OFF ? 0 : q === 'low' ? 2 : q === 'medium' ? 3 : q === 'high' ? 5 : 6; }
/**
 * createTrafficRenderer's `parked`: given at all it is the parked renderer (true promotes its nearest cars to LOD0, false
 * doesn't: the game's WebGL path, 9.4 link freeze). Only undefined is moving traffic, which promotes and never skips frames.
 */
export function trafficMode(q: Quality, parked?: boolean) {
  return parked === undefined ? { moving: true, lod0Near: movingLod0Near(q) } : { moving: false, lod0Near: parked ? parkedLod0Near(q) : 0 };
}
const MOVING_PROMO_OFF = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('movpromo') === '0'; } catch { return false; } })();
/**
 * The open rear of a box truck or step van (sim `rearOpen`): a quad 2 cm behind the rear doors, the size of the
 * door opening (the box's roll-up door, the step van's rear doors), facing +z. Its texture is the open load space.
 */
function rearDoorQuad(spec: ModelSpec): THREE.BufferGeometry | null {
  const c = spec.cargo?.[0];
  const box = spec.cls === 'boxtruck' && c?.kind === 'box';
  if (!box && spec.cls !== 'stepvan') return null;
  const a = getAsset(spec, { vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle }).lod0;
  const y0 = box ? c!.y0 + 0.1 : 0.62, y1 = box ? c!.y1 - 0.1 : a.height - 0.32;
  // the rear face: the furthest-back vertex facing +z near the centreline, inside the door's height (not the bumper)
  const pos = a.body.getAttribute('position'), nrm = a.body.getAttribute('normal');
  let z = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (nrm.getZ(i) > 0.85 && Math.abs(pos.getX(i)) < 0.3 && y > y0 + 0.2 && y < y1 - 0.2) z = Math.max(z, pos.getZ(i));
  }
  if (!isFinite(z)) return null;
  const w = box ? c!.hw * 2 - 0.16 : Math.min(a.halfW * 2 - 0.34, 1.7);
  // the opening (rows REAR_TEX.opening of the texture). A pull-out step was tried and floated under the rear bumper,
  // which is the step on both models; the tread/riser rows are kept for a step fitted to the bumper later.
  const zr = z + 0.02;
  const v = (row: number) => 1 - row / REAR_TEX.H;
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
  const rect = (c0: number[], c1: number[], c2: number[], c3: number[], n: number[], v0: number, v1: number) => {
    const b = P.length / 3;
    P.push(...c0, ...c1, ...c2, ...c3); for (let k = 0; k < 4; k++) N.push(...n);
    U.push(0, v0, 1, v0, 1, v1, 0, v1); I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  rect([-w / 2, y0, zr], [w / 2, y0, zr], [w / 2, y1, zr], [-w / 2, y1, zr], [0, 0, 1], v(REAR_TEX.opening[1]), v(REAR_TEX.opening[0]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
/** `VehicleLights.OffDuty`, which the sim adds to shared/traffic.ts. */
const OFF_DUTY = 256;
/** 'instLivery' of a car on whitewalls (a livery is >= 0, none is -1). */
const WHITEWALL = -2;
/** A vendor hatch's own light, as on the detailed van (gen/decals `practical`). */
const HATCH_GLOW = 0.55;
/** A cab's door roundels (two 16-sided discs just off the doors) and roof sign faces (two quads), on the trim mesh, textured from the livery atlas. */
function withCabDecals(fixed: THREE.BufferGeometry, decals: { kind: string; pos: number[]; normal: number[]; w: number; h: number }[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], L: number[] = [], S = 16;
  for (const d of decals) {
    if (d.kind === 'taxiSign') {
      const f = Math.sign(d.normal[2]), v = (i: number, j: number) => { P.push(d.pos[0] + f * (i - 0.5) * 0.458, d.pos[1] + (0.5 - j) * d.h, d.pos[2] + f * 0.006); N.push(0, 0, f); L.push((CAB_SIGN.x + 1 + i * (CAB_SIGN.w - 2)) / 1024, 1 - (CAB_SIGN.y + 1 + j * (CAB_SIGN.h - 2)) / 256); };
      v(0, 1); v(1, 1); v(1, 0); v(0, 1); v(1, 0); v(0, 0);
    }
    if (d.kind !== 'knight') continue;
    const sx = Math.sign(d.normal[0]), r = d.w / 2 * 0.93, x = d.pos[0] + sx * 0.012;
    const v = (a: number, k: number) => { const y = Math.sin(a) * r * k, z = -sx * Math.cos(a) * r * k; P.push(x, d.pos[1] + y, d.pos[2] + z); N.push(sx, 0, 0); L.push(0.5 + Math.cos(a) * k * 0.93 * 0.125, 0.5 + Math.sin(a) * k * 0.93 * 0.5); };
    for (let k = 0; k < S; k++) { const a = (k / S) * Math.PI * 2, b = ((k + 1) / S) * Math.PI * 2; v(0, 0); v(a, 1); v(b, 1); }
  }
  const n = P.length / 3, out = new THREE.BufferGeometry();
  const add: Record<string, number[]> = { position: P, normal: N, livUV: L, color: new Array(n * 3).fill(0.01), kind: new Array(n).fill(0) };
  for (const k in add) { const a = fixed.getAttribute(k), arr = new Float32Array(a.array.length + add[k].length); arr.set(a.array as Float32Array); arr.set(add[k], a.array.length); out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize)); }
  return out;
}
let rearMat: THREE.MeshStandardNodeMaterial | null = null;
function rearOpenMaterial() {
  if (!rearMat) { rearMat = new THREE.MeshStandardNodeMaterial({ map: rearOpenTexture(), roughness: 0.88, metalness: 0 }); if (INST) (rearMat as unknown as { positionNode: unknown }).positionNode = carPosition; rearMat.name = 'traffic-rear-open'; }
  return rearMat;
}

/** Trucks whose cab is seen into: 'livUV' x another TRUCK_UV on, y from the height a car's belt would have under this driver. */
const CABS = new Set(['boxtruck', 'stepvan', 'garbage', 'ambulance', 'fire', 'icecream', 'pickup', 'van']), TRUCK_UV = 10;
const PASSENGER = new Set(['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi']);
function liveryUV(geo: THREE.BufferGeometry, spec: ModelSpec | undefined) {
  const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal'), kind = geo.getAttribute('kind');
  const uv = new Float32Array(pos.count * 2).fill(-1);
  const tire = geo.getAttribute('tireUV');
  if (tire) { for (let i = 0; i < uv.length; i++) if (tire.array[i] > TIRE_UV - 2) uv[i] = tire.array[i]; geo.deleteAttribute('tireUV'); }
  // a car's glass: metres behind the driver's hip and above the belt, for the seats seen through it
  if (spec && kind && PASSENGER.has(spec.cls)) for (let i = 0; i < pos.count; i++) if (kind.getX(i) === 1) { uv[i * 2] = GLASS_UV + pos.getZ(i) - spec.seats.driver[2]; uv[i * 2 + 1] = GLASS_UV + pos.getY(i) - spec.beltY; }
  if (spec && kind && CABS.has(spec.cls)) for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i) - spec.seats.driver[2]; if (kind.getX(i) === 1 && z < 0.9) { uv[i * 2] = GLASS_UV + TRUCK_UV + z; uv[i * 2 + 1] = GLASS_UV + pos.getY(i) - spec.seats.driver[1] - 0.27; } }
  if (spec?.cls === 'bus' && kind) for (let i = 0; i < pos.count; i++) if (kind.getX(i) === 1) { uv[i * 2] = BUS_UV + pos.getZ(i); uv[i * 2 + 1] = BUS_UV + pos.getY(i) - spec.beltY; }
  if (nrm) vendorUV(geo, spec, uv, 0, 0.012); // the hatch: what is seen through it
  const c = spec?.cls === 'boxtruck' ? spec.cargo?.[0] : undefined;
  if (c && c.kind === 'box' && nrm && kind) {
    const mid = sMid(spec!), zc = (c.s0 + c.s1) / 2 - mid, w = (c.s1 - c.s0) * 0.8, h = Math.min(w / 4, (c.y1 - c.y0) * 0.6), yc = (c.y0 + c.y1) / 2 + 0.1;
    for (let i = 0; i < pos.count; i++) {
      const nx = nrm.getX(i), x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(kind.getX(i) - 4) > 0.5 || Math.abs(nx) < 0.7 || Math.abs(x) < c.hw - 0.15 || y < c.y0 - 0.05 || y > c.y1 + 0.05) continue;
      const sx = Math.sign(nx);
      uv[i * 2] = 0.5 - sx * (z - zc) / w; uv[i * 2 + 1] = (y - yc) / h + 0.5;
    }
  }
  geo.setAttribute('livUV', new THREE.Float32BufferAttribute(uv, 2));
}

/** 'vbox' x on the plain sheets of vans and delivery trucks. */
const SLAB_U = -6, SLABS = new Set(['icecream', 'van', 'stepvan']);
const slabK = (): any => { const x: any = (at('vbox', 'vec2') as any).x; return (step(float(SLAB_U - 0.5), x) as any).mul(step(x, float(SLAB_U + 0.5))); }; // eslint-disable-line @typescript-eslint/no-explicit-any
/** 'vbox' offset of a vendor van's sides: their pictures share the fleet atlas (gen/decals VENDOR_SLOT). */
const VEND_U = -20;
/** A vendor van's box sides (or its hatch, `out` meters outside them) laid on their picture. Triangle soup. */
function vendorUV(geo: THREE.BufferGeometry, spec: ModelSpec | undefined, uv: Float32Array, off: number, out: number) {
  const c = spec?.cls === 'icecream' ? spec.cargo?.find((k) => k.kind === 'box') : undefined; if (!c || geo.index) return;
  const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal'), mid = sMid(spec!), z0 = c.s0 - mid, z1 = c.s1 - mid, hatch = spec!.extras.includes('serviceWindow');
  for (let t = 0; t + 2 < pos.count; t += 3) {
    let y = 0, on = true;
    for (let i = t; i < t + 3; i++) { y += pos.getY(i) / 3; if (Math.abs(nrm.getX(i)) < 0.7 || Math.abs(Math.abs(pos.getX(i)) - c.hw - out) > 0.003 || pos.getZ(i) < z0 - 0.01 || pos.getZ(i) > z1 + 0.01) on = false; }
    if (!on || y < c.y0 || y > c.y1) continue;
    for (let i = t; i < t + 3; i++) {
      const f = (pos.getZ(i) - z0) / (z1 - z0), kerb = pos.getX(i) > 0;
      uv[i * 2] = off + 0.5 * (kerb ? 1 - f : f) + (kerb && hatch ? 0.5 : 0); uv[i * 2 + 1] = (pos.getY(i) - c.y0) / (c.y1 - c.y0);
    }
  }
}

/** 'vbox' on the instanced geometry: the truck skin's atlas uv (gen/boxSkin) on the sheet it covers, (-1, -1) elsewhere. */
function boxAttr(geo: THREE.BufferGeometry, spec: ModelSpec | undefined) {
  const kind = geo.getAttribute('kind'), part = geo.getAttribute('part'), box = spec?.cls === 'boxtruck';
  const uv = skinUV(geo, spec, (i) => (box ? !!kind && Math.abs(kind.getX(i) - 4) < 0.5 : !!part && part.getX(i) < 0.5));
  if (part) vendorUV(geo, spec, uv, VEND_U, 0);
  // the rest of a van's sheet metal: SLAB_U, and how far out its sides stand
  if (part && spec && SLABS.has(spec.cls)) { const pos = geo.getAttribute('position'); let hw = 0; for (let i = 0; i < pos.count; i++) if (part.getX(i) < 0.5) hw = Math.max(hw, Math.abs(pos.getX(i))); for (let i = 0; i < pos.count; i++) if (uv[i * 2] > -1.5 && uv[i * 2] < -0.5) { uv[i * 2] = SLAB_U; uv[i * 2 + 1] = hw; } }
  geo.setAttribute('vbox', new THREE.Float32BufferAttribute(uv, 2));
}
/** A truck's 'instLivery' is its livery slot plus LAY_STEP times its skin lay; these read them back (negatives pass through). */
const LAY_STEP = 64;
const layOf = (li: any): any => li.add(0.5).max(0).div(LAY_STEP).floor();
const liveryOf = (li: any): any => li.sub(layOf(li).mul(LAY_STEP));
/** The truck skin over a color: seams, rivets, rails, streaks and the roll-up door. One texture read. */
function skinned(col: any, half: boolean): any {
  const vb: any = at('vbox', 'vec2'), van: any = step(float(VAN_U - 0.5), vb.x), uv: any = vb.sub(vec2(van.mul(VAN_U), float(0)));
  const [x0, y0, x1, y1] = VAN_UV;
  // this truck's lay: the side mirrored and started at another sheet, inside its own area of the atlas; the roll-up door stays
  const lay: any = layOf(at('instLivery', 'float')), ax: any = mix(float(BOX_UV[0]), float(x0), van), aw: any = mix(float(BOX_UV[2] - BOX_UV[0]), float(x1 - x0), van);
  const s: any = uv.x.sub(ax).div(aw), mir: any = step(float(4.5), lay);
  const moved: any = ax.add(mix(s, float(1).sub(s), mir).add(lay.sub(mir.mul(5)).mul(0.2)).fract().mul(aw));
  const onSide: any = van.max(step(float(BOX_UV[1] - 0.002), uv.y)).mul(step(float(0.5), lay));
  const t: any = texture(skinAtlas(half, (g) => rollDoor(g, seeded(5))), vec2(mix(uv.x, moved, onSide), uv.y).clamp(0.001, 0.999));
  const inside: any = (step(float(x0), uv.x) as any).mul(step(uv.x, float(x1))).mul(step(float(y0), uv.y)).mul(step(uv.y, float(y1)));
  return over(col, step(float(-0.5), vb.x), (c) => mix(c, t.rgb, t.a.mul(step(float(-0.5), vb.x)).mul(mix(float(1), inside, van))));
}
/** A van's lettering on its own paint: the fleet atlas's slot, in cream on dark paint as gen/decals draws it. */
function vanLetters(col: any, luma: any, half: boolean): any {
  const vb: any = at('vbox', 'vec2'), li: any = liveryOf(at('instLivery', 'float')), [x, y, w, h] = VAN_LETTER_UV, N = FLEET_ATLAS_SLOTS;
  const vend: any = step(vb.x, float(VEND_U / 2)), u: any = mix(vb.sub(vec2(x + VAN_U, y)).div(vec2(w, h)), vb.sub(vec2(VEND_U, 0)), vend);
  const on: any = (step(float(0), u.x) as any).mul(step(u.x, float(1))).mul(step(float(0), u.y)).mul(step(u.y, float(1))).mul(step(float(-0.5), li));
  const t: any = texture(fleetAtlas(half), vec2(u.x.clamp(0.002, 0.998), (float(N - 1).sub(li.max(0)).add(u.y.clamp(0.01, 0.99)) as any).div(N)));
  const cream: any = mix(vec3(0.82, 0.74, 0.51), vec3(0.01, 0.009, 0.006), step(float(0.5), t.g));
  return over(col, step(float(VAN_U - 0.5), vb.x).max(vend), (c) => mix(c, mix(t.rgb, cream, step(luma, float(DARK_PAINT))), t.a.mul(on)));
}

function fixedLook(m: THREE.MeshStandardNodeMaterial, halfAtlas = false, movingU?: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const k: any = at('kind', 'float'), p: any = posC();
  const is = (v: number): any => (step(float(v - 0.5), k) as any).mul(step(k, float(v + 0.5)));
  const glass = is(1), wood = is(3), paint2 = is(4), grille = is(5), rubber = is(6);
  // grille (a flat dark panel at LOD1): a chrome egg-crate in the shading, ~3.5 cm cells, no triangles
  const cell = (v: any, n: number): any => { const f: any = v.mul(n).fract(); return smoothstep(float(0.14), float(0.06), f.min(float(1).sub(f)) as any); };
  const bars: any = clamp((cell(p.x, 28) as any).add(cell(p.y, 22)), 0, 1).mul(grille);
  const chrome: any = is(2).add(bars);
  // wood: planks along the car (~0.14 m), each a shade of its own, fine grain streaks along them
  const plank: any = (p.y.mul(7).floor() as any);
  const shade: any = (grit(vec3(plank.mul(3.7), 0, 0)) as any).mul(0.18);
  const grain: any = (grit(vec3(p.z.mul(1.3), p.y.mul(55), p.x.mul(2))) as any).mul(0.5).add(0.5);
  const f: any = p.y.mul(7).fract(), seam: any = smoothstep(float(0.0), float(0.07), (f.min(float(1).sub(f)) as any)); // 0 at a plank joint
  const woodTint: any = (float(1.0).add(grain.mul(0.6)).add(shade) as any).mul(mix(float(0.55), float(1), seam));
  // the vertex colour read here (not vertexColors: that multiplies after, and the grille bars must lift a near-black panel)
  m.vertexColors = false;
  // a cargo box's sides (second paint above 1.7 m: only boxes reach it): vertical ribs every ~0.64 m, a shadowed
  // post with a lit edge beside it, so the box reads as built panels at LOD1 rather than one flat slab
  const side: any = smoothstep(float(0.6), float(0.85), (nrmC().x as any).abs()).mul(paint2).mul(step((at('vbox', 'vec2') as any).x, float(-0.5))).mul(step(float(1.7), p.y));
  const rf: any = p.z.div(0.64).fract();
  const rib: any = (smoothstep(float(0.06), float(0.0), rf) as any).add(smoothstep(float(0.94), float(1.0), rf));
  const ribLit: any = (smoothstep(float(0.06), float(0.1), rf) as any).mul(smoothstep(float(0.16), float(0.1), rf));
  const ribK: any = mix(float(1), float(1).sub(rib.mul(0.45)).add(ribLit.mul(0.12)), side);
  const base: any = mix((attribute('color', 'vec3') as any).mul(pick(float(1), woodTint, wood)).mul(ribK), vec3(0.42, 0.42, 0.4), bars);
  // a box truck's fleet livery from the shared atlas: 'livUV' maps the box-side panel onto the LOD0 decal's rect
  // (outside it, or on any other part, it is -1), 'instLivery' picks the slot (-1 none); canvas rows run top-down
  const lu: any = at('livUV', 'vec2'), li: any = liveryOf(at('instLivery', 'float'));
  const inR: any = (step(float(0), lu.x) as any).mul(step(lu.x, float(1))).mul(step(float(0), lu.y)).mul(step(lu.y, float(1))).mul(step(float(-0.5), li));
  const N = FLEET_ATLAS_SLOTS;
  const lt: any = texture(fleetAtlas(halfAtlas), vec2(lu.x.clamp(0.002, 0.998), (float(N - 1).sub(li.max(0)).add(lu.y.clamp(0.01, 0.99)) as any).div(N)));
  // glass: not a black hole; the sky and the street over it toward grazing angles (the panorama alone read near black)
  const nv: any = (normalView as any).dot(positionViewDirection).abs().clamp(0, 1);
  // (oversight round 2: still read as black holes) a sky gradient down each pane: bright sky at the top of the glass,
  // the darker street and building band reflected low, brighter again toward grazing
  const skyK: any = clamp((pow(float(1).sub(nv), float(2)) as any).mul(0.55).add(smoothstep(float(0.95), float(1.5), posC().y as any).mul(0.45)).add(smoothstep(float(1.6), float(2.4), posC().y as any).mul(0.25)).add(smoothstep(float(0.2), float(0.9), nrmC().y as any).mul(0.3)).add(0.12), 0, 1);
  // glass as LOD0 reads it (oversight round 3, side by side at 25-35 m): the dark cabin through it, plus the reflection
  // weighted by Fresnel (about 0.1 face-on, rising toward grazing); the reflected ray's horizon is a sharp line, the
  // street and buildings below it dark, the sky above it brighter toward the zenith
  const ry: any = (reflectVector as any).y;
  const above: any = smoothstep(float(-0.015), float(0.03), ry);
  const street: any = mix(vec3(0.03, 0.033, 0.036), vec3(0.07, 0.066, 0.062), smoothstep(float(-0.5), float(-0.03), ry));
  const sky: any = mix(vec3(0.42, 0.47, 0.54), vec3(0.62, 0.67, 0.74), smoothstep(float(0.05), float(0.6), ry));
  const fres: any = float(0.1).add((pow(float(1).sub(nv), float(3)) as any).mul(0.75));
  // (HDR audit) the reflection is painted into the albedo, so the scene's lights light it: at night, with the sky
  // dark, only the street band and a trace of sky stay (else the street lamps lit a day sky in every pane)
  const day: any = vehicleSkyNode();
  // through the panes of a car: the street beyond, dim, with the seat backs dark against it (a bench from the side,
  // two headrests over a bench from the front and rear)
  const coach: any = glass.mul(step(float(BUS_UV - 20), lu.x)).greaterThan(0.5);
  const cab: any = step(float(GLASS_UV - 10), lu.x), truckCab: any = step(float(GLASS_UV + TRUCK_UV / 2), lu.x), gz: any = lu.x.sub(GLASS_UV).sub(truckCab.mul(TRUCK_UV)), gy: any = lu.y.sub(GLASS_UV);
  const paneS: any = smoothstep(float(0.35), float(0.65), (nrmC().x as any).abs());
  const backAt = (z: number, top: number): any => { const lean: any = gz.sub(z).sub(gy.mul(0.2)); return (smoothstep(float(0.1), float(0.075), lean.abs()) as any).mul(smoothstep(float(top + 0.02), float(top - 0.02), gy)); };
  const seatS: any = (backAt(0.24, 0.42) as any).max(backAt(1.19, 0.2));
  const ends: any = smoothstep(float(0.17), float(0.14), (p.x as any).abs().sub(0.38).abs()).mul(smoothstep(float(0.44), float(0.4), gy)).max(smoothstep(float(0.16), float(0.12), gy));
  const seats: any = clamp(mix(ends, seatS, paneS), 0, 1);
  const inCoach = (what: 'col' | 'glow'): any => { const ny: any = nrmC(); return busPane(mix(p.x, lu.x.sub(BUS_UV), step(float(0.5), ny.x.abs())), lu.y.sub(BUS_UV), ny.x, ny.z, day)[what]; };
  const car: any = mix(vec3(0.018, 0.02, 0.022), mix(vec3(0.04, 0.038, 0.036), vec3(0.012, 0.012, 0.012), seats), cab);
  const tone: any = cabinTone((at('instPaint', 'vec3') as any).add((at('instWear', 'vec3') as any).mul(0.37))), lean = LEAN; // (wear too: cabs are all one paint)
  const pane = CABIN ? (Fn(() => { const c: any = car.toVar(); If(cab.greaterThan(0.5), () => { c.assign(carPane(vec3(p.x, gy, gz), nrmC(), tone, day, lean, INST && movingU ? { on: movingU, duck: carDuck } : undefined, truckCab)); }); return c; }) as any)() : car;
  const through: any = select(coach, inCoach('col'), pane); // a coach shows its cabin (a branch: the cars don't pay for it)
  const glassCol: any = MIRRORED ? through : mix(through, mix(street, sky.mul(mix(float(0.12), float(1), day)), above), fres.mul(mix(float(0.85), float(1.1), skyK)).mul(mix(float(1), float(0.72), cab)));
  // every painted or bare part (the step van's and the box truck's bodies live in this mesh), not glass/chrome/wood
  const plain: any = clamp(float(1).sub(glass).sub(chrome).sub(wood), 0, 1);
  // tires and the underside stay near black: a trace of dust, not the doors' sandy film (it read as pale discs at night)
  const painted: any = plain.mul(float(1).sub(rubber));
  // a whitewall: a ring in the shading on the tire's outer side, by its own plane's radius (same band as LOD0's)
  const tr: any = (vec2(lu.x.sub(TIRE_UV), lu.y.sub(TIRE_UV)) as any).length();
  const ring: any = (smoothstep(float(0.64), float(0.67), tr) as any).mul(smoothstep(float(0.9), float(0.87), tr)).mul(rubber)
    .mul(step(float(0.3), (nrmC().x as any).mul(p.x.sign()))).mul(step(li, float(-1.5)));
  const body: any = pick(roadGrime(mix(base, vec3(0.62, 0.6, 0.56), ring).mul(mix(float(1), lod1Weather(float(0.6)), painted)), painted.add(rubber.mul(0.1))), glassCol, glass);
  m.colorNode = believable(skinned(over(body, step(float(0), lu.x).mul(step(lu.x, float(1.01))), (c) => mix(c, lt.rgb, lt.a.mul(inR))), halfAtlas)); // the box truck's load box (paint2) and its doors
  m.roughnessNode = mix(mix(mix(mix(float(0.62), float(0.06), glass), float(0.16), chrome), float(0.5), wood), float(0.34), paint2).add(rubber.mul(0.28));
  // a cab's roof sign lit from inside (the merged mesh carries the instance's sign color; ?vehmerge=0 keeps it unlit)
  if (PACKED) {
    const sg: any = at('instSign', 'vec3');
    const across: any = lu.x.sub(CAB_SIGN.x / 1024).div(CAB_SIGN.w / 1024), number: any = step(float(CAB_SIGN.lamp), float(0.5).sub(float(0.5).sub(across).abs())); // 1 on the medallion number, 0 on the OFF DUTY lamps
    const lamp: any = mix(number, float(1).sub(number), step(sg.z, float(0)));
    m.emissiveNode = lt.rgb.mul(sg.abs()).mul(lamp).mul(step(float(1), sg.x)).mul(inR).mul(step(float(CAB_SIGN.x / 1024), lu.x)).mul(step(float(CAB_ROUNDEL_SLOT - 0.5), li)).mul(step(li, float(CAB_ROUNDEL_SLOT + 0.5)))
      .add(lt.rgb.mul(inR).mul(step(float(VENDOR_SLOT - 0.5), li)).mul(HATCH_GLOW)) // the bulb in a vendor's hatch is always on
      .add(select(coach, inCoach('glow'), vec3(0, 0, 0)).mul(step(float(1), (at('instHead', 'vec3') as any).x)));
  }
  m.aoNode = lod1AO();
  m.metalnessNode = mix(mix(float(0.05), float(0.6), chrome), float(0), glass); // part metal: the canyon panorama is dark, full metal read black at Low
}

/**
 * LOD1 weathering both instanced materials share (oversight VISUAL_BAR: vans, trucks and buses at 15-40 m read as
 * flat plastic): rain streaks down the upright sides from the roof line, a broad tonal variation (no panel is one
 * flat colour), and panel seams every ~1.15 m along vans and boxes. A multiplier on the base colour; no texture.
 */
function lod1Weather(amount: any): any {
  const p: any = posC(), n: any = nrmC();
  const upright: any = smoothstep(float(0.55), float(0.85), (n.x as any).abs());
  const streak: any = (smoothstep(float(0.5), float(0.85), grit(vec3(p.z.mul(6.5).add(own1()), p.y.mul(0.35), p.x.sign().mul(3.1))) as any) as any)
    .mul(smoothstep(float(0.4), float(1.4), p.y)).mul(upright);
  const broad: any = (dust(p.mul(0.9).add(5.3)) as any).mul(0.15);
  // value breakup that carries at 20-40 m (oversight): the roof catches the sky, the sides run lighter at the top,
  // the sills sit in road grime and arch shadow
  const roof: any = smoothstep(float(0.35), float(0.85), n.y).mul(0.08);
  // the sky rim: roof and shoulder faces brighten toward grazing, the line a skylit body shows against the street
  const nv: any = (normalView as any).dot(positionViewDirection).abs().clamp(0, 1);
  const rim: any = (pow(float(1).sub(nv), float(3)) as any).mul(smoothstep(float(0.05), float(0.6), n.y)).mul(0.45)
    .add(smoothstep(float(0.08), float(0.4), n.y).mul(smoothstep(float(0.85), float(0.45), n.y)).mul(0.18));
  const sideGrad: any = mix(float(0.02), float(0.1), smoothstep(float(0.45), float(2.4), p.y)).mul(upright);
  const sill: any = (smoothstep(float(1.05), float(0.35), p.y) as any).mul(0.45);
  const sf: any = p.z.div(1.15).fract();
  const seam: any = (smoothstep(float(0.012), float(0.0), (sf.min(float(1).sub(sf)) as any)) as any).mul(upright).mul(step((at('vbox', 'vec2') as any).x, float(-0.5))).mul(step(float(0.6), p.y));
  const day: any = vehicleSkyNode(); // the roof's sky and the sky rim fade with the sky (HDR audit: lamp-lit at night)
  return float(1).add(broad).add(roof.add(rim).mul(mix(float(0.15), float(1), day))).add(sideGrad).sub(sill).sub(streak.mul(amount).mul(0.5)).sub(seam.mul(0.55));
}

/**
 * No surface gives back more light than it gets: the brightening above took a white bus roof to 1.6 and it glowed.
 * Up-facing panels stop lower: a city roof carries soot, and nobody washes the top of a bus or a load box.
 */
function believable(c: any): any {
  const top: any = mix(float(0.78), float(0.42), smoothstep(float(0.5), float(0.95), nrmC().y));
  const k: any = (c.x as any).max(c.y).max(c.z);
  return c.mul(top.div(k.max(top)));
}

/** A van's own sheet: hinges on its rear doors, the road's film on its back with hand marks by the handle, spray behind the wheels, rust from the lower edge up. */
function vanSheet(col: any, w: any): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const p: any = posC(), n: any = nrmC(), hw: any = (at('vbox', 'vec2') as any).y, ax: any = p.x.abs();
  const back: any = smoothstep(float(0.5), float(0.8), n.z), side: any = smoothstep(float(0.5), float(0.8), n.x.abs());
  const N1: any = (dust(vec3(p.x.mul(3.1).add(p.z.mul(2.3)), p.y.mul(2.2), 1.7)) as any).mul(0.5).add(0.5), N2: any = (grit(vec3(p.x.mul(13).add(p.z.mul(11)), p.y.mul(9), 4.1)) as any).mul(0.5).add(0.5);
  const px: any = fwidth(p.y).max(0.002), box = (dx: any, dy: any, a: number, b: number): any => (smoothstep(px, float(0), dx.abs().sub(a)) as any).mul(smoothstep(px, float(0), dy.abs().sub(b)));
  // film: thickest low down on the back (the air pulls the road's dirt up there), rubbed off where hands go
  const hands: any = smoothstep(float(0.09), float(0.24), vec2(p.x.sub(0.08), p.y.sub(1.0).mul(0.8)).length());
  const film: any = back.mul(smoothstep(float(2.1), float(0.55), p.y)).mul(N1.mul(0.7).add(0.35)).mul(hands.mul(0.75).add(0.25)).mul(w.x.mul(0.6).add(0.34))
    .add(side.mul(smoothstep(float(0.95), float(0.42), p.y)).mul(N1.mul(0.5).add(0.3)).mul(w.x.mul(0.5).add(0.3)));
  let c: any = mix(col, vec3(0.165, 0.145, 0.12), film.min(0.72));
  // rust: a ragged edge along the bottom, a run under each hinge
  const patch: any = smoothstep(float(0.5), float(0.78), N1.add(w.y.mul(0.25))), low: any = smoothstep(float(0.66), float(0.44), p.y.add(N2.mul(0.16)));
  const rag: any = low.mul(patch).mul(back.max(side)).mul(smoothstep(float(0.25), float(0.6), N2).mul(0.6).add(0.4));
  c = mix(c, mix(vec3(0.19, 0.075, 0.03), vec3(0.07, 0.04, 0.025), N1), rag.mul(0.7));
  const hy: any = p.y.sub(0.8).abs().min(p.y.sub(1.28).abs()).min(p.y.sub(1.76).abs()), hx: any = ax.sub(hw.sub(0.12));
  c = mix(c, vec3(0.03, 0.028, 0.025), back.mul(box(hx, hy.sub(0.018), 0.05, 0.05)).mul(0.75)); // its shadow and the grime round it
  c = mix(c, col.mul(0.9).add(0.03), back.mul(box(hx, hy, 0.04, 0.032)));
  return c;
}

function wearTint(m: THREE.MeshStandardNodeMaterial, halfAtlas = false) {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const w: any = at('instWear', 'vec3');
  const p: any = posC(), n: any = nrmC();
  const noise: any = (dust(p.mul(3.1)) as any).mul(0.5).add(0.5);
  const low: any = smoothstep(float(0.95), float(0.15), p.y);
  const grime: any = clamp(low.mul(0.7).add(noise.mul(0.3)).sub(0.25), 0, 1).mul(w.x);
  const rocker: any = (smoothstep(float(0.55), float(0.25), p.y) as any).mul(smoothstep(float(0.4), float(0.8), n.x.abs())).mul(smoothstep(float(0.4), float(0.75), w.y.add(noise.sub(0.5).mul(0.6))));
  const up: any = smoothstep(float(0.3), float(0.85), n.y);
  // sun fade: the up-facing panels go pale and chalky, LOD0's own formula (gen/materials), plus its clearcoat's gray sky film
  const ip: any = at('instPaint', 'vec3'), luma: any = ip.dot(vec3(0.299, 0.587, 0.114));
  const faded: any = mix(ip, mix(ip, vec3(luma, luma, luma).mul(0.8).add(0.14), float(0.45)), clamp(w.z, 0, 0.85).mul(up));
  // the film is a reflection: there at a grazing look along the hood, gone from above (roofs read silver from a window)
  const film: any = pow(float(1).sub((normalView as any).dot(positionViewDirection).abs().clamp(0, 1)), float(3));
  const paint: any = mix(faded, vec3(0.33, 0.32, 0.31), up.mul(film).mul(MIRRORED ? 0 : 0.55)).mul(mix(float(1), float(0.7), up));
  let tint: any = mix(vec3(1, 1, 1), vec3(0.6, 0.53, 0.45), grime.mul(0.2));
  tint = mix(tint, vec3(0.62, 0.36, 0.2), rocker.mul(0.8));
  // paint and vinyl merged in one mesh (vertex 'part' 1 = vinyl): the vinyl keeps its own colour, no wear tint, and is matte
  const vin: any = at('part', 'float');
  m.colorNode = mix(roadGrime(paint.mul(tint).mul(lod1Weather(w.x.mul(0.7).add(0.3))), float(0.3).add(w.x.mul(0.4))), at('instVinyl', 'vec3'), vin); // (a van's sides: skinned below)
  m.colorNode = over(m.colorNode, slabK().mul(float(1).sub(vin)), (c) => vanSheet(c, w));
  m.colorNode = believable(skinned(vanLetters(m.colorNode, luma, halfAtlas), halfAtlas));
  m.roughnessNode = mix(mix(float(0.3), float(0.55), w.z.add(w.x.mul(0.5)).min(1)), float(0.78), vin); // glossy, duller with age and dirt
  m.metalnessNode = mix(float(0.1), float(0), vin);
  m.aoNode = lod1AO();
}

/**
 * Road grime up the lower doors (oversight round 3): a dusty grey-brown film that thickens toward the sills and the
 * wheel arches' spray line, on upright and lower faces, broken by a soft noise so it reads as film, not a band.
 */
function roadGrime(col: any, k: any): any {
  const p: any = posC(), n: any = nrmC();
  const up: any = smoothstep(float(0.85), float(0.12), p.y);
  const brk: any = (dust(vec3(p.z.mul(2.3), p.y.mul(5.0), p.x.sign().mul(1.7))) as any).mul(0.25).add(0.85);
  const side: any = smoothstep(float(0.2), float(0.7), (n.x as any).abs().add(n.z.abs().mul(0.6)));
  const sill: any = NIGHTLY ? (smoothstep(float(0.62), float(0.28), p.y.add(brk.sub(0.85).mul(0.6))) as any).mul(0.45) : float(0); // spray off the wheels: heaviest under the rub strip
  return mix(col, vec3(0.3, 0.27, 0.23), clamp(up.mul(brk).mul(side).mul(0.55).mul(k).add(sill.mul(side).mul(k)), 0, NIGHTLY ? 0.7 : 0.6));
}

/**
 * LOD1 occlusion (oversight round 2: lighting, not noise, sells a car at 20-40 m): a dark band under the sills and
 * round the wheels (the body's lowest ~0.7 m sees mostly the car's own underside and the road), and downward faces
 * (sill undersides, arch lips, bumper bottoms) darker still. Ambient/IBL only, so the sun and lamps still model it.
 */
function lod1AO(): any {
  const p: any = posC(), n: any = nrmC();
  const band: any = smoothstep(float(0.1), float(0.75), p.y);
  const down: any = smoothstep(float(-0.7), float(-0.15), n.y);
  return mix(float(0.16), float(1), band).mul(mix(float(0.3), float(1), down));
}
