/**
 * Interiors runtime: streams interiors in around the player (built in workers), portal-culls them,
 * animates doors, keeps Rapier colliders in sync, answers inside()/slots()/markers(), and applies
 * area power (brownouts). No loading screens: an interior is resident before you reach its door.
 */
import { FarRooms, farQuads } from './farRooms';
import { leafRay } from './leaf';
import { OPEN_COUNTERS } from '../facade';
import { doorSides } from './doorSides';
import { isTraced, windowLight } from './daylight';
import { HERO_CHILDREN } from '../heroChildren';
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { placeModels, cellLights, setDayLights } from './models';
import RAPIER from '../../shared/rapier';
import { decodeIndex, unitDoor, facadeDoorRec, isCoreKind, type BuildingIdx, type DoorRec, type IndexFile, type UnitRec, type WireIndex } from '../indexFormat';
import { KINDS, isOpen } from '../catalog';
import type { BuiltInterior, MeshArrays, DoorOut, VariantWhen, CellOut } from '../spec';
import type { WorkerReq, WorkerRes } from '../worker';
import { sunPosition, worldClock } from '../../world/Clock';
import { compassToWorld } from '../../world/Atmosphere';
import { isLitSign } from './cardHost';
import { cardPainter } from './cardPainter';
import { goodsCanvas } from '../goodsPaint';
import { cardVerts, atlasCard, atlasUploaded, atlasRenderer, releaseAtlasCard, syncCardAtlas, cardAtlasMaterial, cardAtlasSize, nearAtlasEnabled, nearAtlasStart, nearAtlasStep, nearAtlasEnd, nearAtlasMaterial, cardRenderer } from './cardAtlas';
import { picOf, picVerts, acquireSheet, releaseSheet, roomArtMaterials } from './roomArt';
import { loadTexture } from '../../render/Textures';
import { goodsTexCap } from '../goodsAtlas';
import { createSunMaterial, createGlassMaterial, createInteriorMaterial, type InteriorLook, setFilmSource, filmUniforms, screenLook, dayLampLook, darkLook, houseLights, HOUSE_UP, viewAdapt, viewInside, roomLevel } from './material';
import { allocLightmap, freeLightmap, lightBlocks, lightmapMB } from './lightmaps';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface InteriorsOpts { quality: Quality; content: { interiors: unknown; places: unknown }; baseUrl?: string; workers?: number; /** instance CC0 prop models (interim until the engine PBR foundation) */ propModels?: boolean;
  /** engine request 9: light a cell's placed prop models from its irradiance volume (engine render/irradianceVolume.ts
   *  lightPropsByVolume); returns a disposer. When given, those cells get no cellLights point lights. */
  lightProps?: (cellMesh: THREE.Object3D, volume: NonNullable<CellOut['irradiance']>) => () => void;
  /** engine Ultra SSR: the materials write the scene pass's 'metalrough' MRT slot (set only when the pass declares it) */
  ssrMRT?: boolean;
  /** engine (16 Dec): volumetric window shafts from built.shafts, High and Ultra. `make` is the engine's
   *  render/lightShaft.ts lightShaft (passed in, so interiors needn't import an engine file); `gate` is the direct-sun
   *  term 0..1. Capped per unit (6 High, 12 Ultra), the first windows of the street front first. */
  shafts?: { gate(): number; make(spec: ShaftSpec): { mesh: THREE.Object3D; dispose(): void } } }
/** engine lightShaft's spec (render/lightShaft.ts LightShaftSpec), the fields interiors fills */
export interface ShaftSpec { from: [number, number, number]; dir: [number, number, number]; length: number; box: { w: number; h: number }; color: [number, number, number]; density: number; sunGated: boolean; gate: () => number }
export interface PowerState { area: string; state: 'on' | 'dim' | 'off' }

import { lightInVolume, softLimit, type PersonLight } from './peopleLight';
import { camPanes, frontPanes } from './camGlass';
import { GROUPS } from '../../shared/physicsGroups';
import { pickCell, WantList, type CellLike } from './locate';
const STREAM_IN = 30, STREAM_OUT = 48, MAX_LIVE = 24;
/** storefront LOD: prop models draw within this distance (m) of a unit's door; ?propnear= overrides (A/B boards) */
const PROP_NEAR = Number(globalThis.location ? new URLSearchParams(globalThis.location.search).get('propnear') ?? 20 : 20) || 20;

interface LiveDoor { out: DoorOut; /** the rooms it can be seen from */ sides: number[]; obj: THREE.Object3D; open: number; target: number; collider: RAPIER.Collider | null; locked: boolean; near?: boolean; /** performance.now() until which openDoor() holds it open */ forced?: number }
interface Live {
  id: string; unit: UnitRec; b: BuildingIdx; built: BuiltInterior;
  group: THREE.Group; matrix: THREE.Matrix4; inv: THREE.Matrix4;
  cells: { opaque: THREE.Mesh; glass: THREE.Mesh | null; visible: boolean }[];
  doors: LiveDoor[];
  look: InteriorLook;
  colliders: RAPIER.Collider[] | null;
  /** colliders still to create (perf 10 Dec: installMsMax 29 ms, a big interior made 800 Rapier cuboids in one frame) */
  colQueue?: number[];
  /** the window panes the camera stays on his side of (camGlass.ts); gone once their collider is made */
  panes?: Float32Array;
  requestedAt: number; readyAt: number;
}

/** 9.5 near card page kill switch: ?intNear=0 */
const NEAR_ON = typeof location === 'undefined' || new URLSearchParams(location.search).get('intNear') !== '0';

/** what the ear needs of a door that moves; `at` is the middle of the leaf in the world */
export interface DoorSound { action: 'open' | 'close' | 'locked'; at: { x: number; y: number; z: number }; material: 'glass' | 'metal' | 'wood'; /** an old building's door */ old: boolean; /** a small shop's bell */ bell: boolean }
export class Interiors {
  /** the unit whose paper cards are on the near page (Low) */
  private nearId: string | null = null; private nearReady = false; private nearMsAcc = 0;
  private readonly tmpSun = new THREE.Vector3();
  readonly object = new THREE.Group();
  readonly ready: Promise<void>;
  index!: IndexFile;
  private units = new Map<string, { b: BuildingIdx; u: UnitRec }>();
  private byChunk = new Map<number, { b: BuildingIdx; u: UnitRec }[]>();
  private readonly wanted = new WantList((i, j) => this.byChunk.get(ckey(i, j)), STREAM_IN);
  private doorCache = new Map<number, DoorRec[]>();
  private facadeByChunk = new Map<number, BuildingIdx[]>();
  private live = new Map<string, Live>();
  private pending = new Map<string, { seq: number; at: number }>();
  private workers: Worker[] = []; private busy: number[] = []; private queue: string[] = []; private seq = 0;
  private seqToId = new Map<number, string>();
  private mat: ReturnType<typeof createInteriorMaterial>; private ultra = false; private lm = false; private glass = createGlassMaterial(); private sunMat: THREE.MeshBasicNodeMaterial | null = null; private tmpPl = new THREE.Vector3(); private tmpDir = new THREE.Vector3(); private tmpLit = new THREE.Vector3(); private readonly cardGeo = (() => { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3)); return g; })(); private tmpIn = new THREE.Vector3();
  private lastCam = new THREE.Vector3(1e9, 0, 0);
  private power: PowerState[] = [];
  private world: RAPIER.World | null = null;
  private clockMin = 12 * 60;
  private base: string;
  camera: THREE.Camera | null = null;
  /** debug / measurement */
  stats = { nearMs: 0, nearSwaps: 0, live: 0, pending: 0, built: 0, buildMsAvg: 0, buildMsMax: 0, streamMsAvg: 0, streamMsMax: 0, visibleCells: 0, drawCalls: 0, cullMs: 0, colliders: 0, lightmapMB: 0, installMsMax: 0, installMsLast: 0, cardMsMax: 0, lightmapJobs: 0, lightmapMsAvg: 0, lightmapMsMax: 0 };
  /** true when the camera is inside an interior and no street portal is in view (engine may cull the exterior) */
  exteriorHidden = false;
  readonly onBuilt = new Set<(id: string, b: BuiltInterior) => void>();
  /** a door starts to open or shut, or a locked one is tried (one rattle per approach): for the ear. Nothing is allocated unless one does */
  readonly onDoor = new Set<(e: DoorSound) => void>();
  /** engine hookup: a live interior was unloaded (its storefront plug shows again) */
  readonly onUnloaded = new Set<(id: string) => void>();

  constructor(readonly opts: InteriorsOpts) {
    // surface textures: 1K on desktop High/Ultra (user decision: higher-res hero surfaces; 2K waits for KTX2), 512 elsewhere
    // phone budget (engine, 3 Dec: <= 16 MB textures per interior): the shared 20-layer surface arrays cost 2 x 20 x S^2 x 4 B,
    // so Low runs 256^2 (10.5 MB), Medium 512^2 (42 MB, desktop only), High/Ultra on desktop 1024^2
    const phone = /Mobi|Android|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? '');
    this.ultra = opts.quality === 'ultra' && !phone; this.lm = this.ultra || (opts.quality === 'high' && !phone);
    // perf 9.4 Low texture gate: card pages 512 on Low (1 MB each, from 4), 1024 on phones at higher tiers; the card material
    // samples them mipmapped by plain UV, so no LOD bias follows the size
    if (opts.quality === 'low') { cardAtlasSize(512); goodsTexCap(512); } else if (phone) { cardAtlasSize(1024); goodsTexCap(512); }
    this.mat = createInteriorMaterial({ texSize: opts.quality === 'low' || phone ? 256 : (opts.quality === 'high' || opts.quality === 'ultra') ? 1024 : 512, ultra: this.ultra, lightmap: this.lm, ssrMRT: opts.ssrMRT });
    if (opts.ssrMRT || opts.quality === 'low') this.glass = createGlassMaterial({ ssrMRT: !!opts.ssrMRT, low: opts.quality === 'low' });
    this.object.name = 'interiors';
    this.base = opts.baseUrl ?? (import.meta.env?.BASE_URL ?? '/') + 'data/';
    this.ready = this.load();
  }

  private async load() {
    const w = (await (await fetch(this.base + 'interiors/index.json')).json()) as WireIndex;
    this.index = decodeIndex(w, (k) => (KINDS as Record<string, { hours?: [string, string] }>)[k]?.hours);
    try { const cj = (await (await fetch(this.base + 'interiors/collectibles.json')).json()) as { byUnit: Record<string, { id: string; hint: string; near?: string }[]>; tellsByUnit?: Record<string, { tell: string; key: string }[]> }; this.collect = cj.byUnit ?? {}; this.tells = cj.tellsByUnit ?? {}; } catch { this.collect = {}; this.tells = {}; }
    for (const b of this.index.buildings) if (b.facadeDoors.length) { const fd = b.facadeDoors[0]; const key = ckey(Math.floor(fd.x / 200), Math.floor(fd.z / 200)); (this.facadeByChunk.get(key) ?? this.facadeByChunk.set(key, []).get(key)!).push(b); }
    for (const b of this.index.buildings) for (const u of b.units) {
      this.units.set(u.id, { b, u });
      const ci = Math.floor((u.ox + u.ux * u.door.t) / 200), cj = Math.floor((u.oz + u.uz * u.door.t) / 200);
      const key = ckey(ci, cj); (this.byChunk.get(key) ?? this.byChunk.set(key, []).get(key)!).push({ b, u });
    }
    { const q = farQuads(this.index.buildings.flatMap((b) => b.units)); if (q.length) { const far = new FarRooms(q); this.object.add(far.mesh); this.onBuilt.add((id) => far.live(id, true)); this.onUnloaded.add((id) => far.live(id, false)); } }
    this.wanted.reset(); // (updates may have run since the index landed, before the chunks were filled)
    const n = Math.max(1, Math.min(this.opts.workers ?? (this.opts.quality === 'low' ? 1 : 2), (navigator.hardwareConcurrency || 4) - 1));
    for (let k = 0; k < n; k++) {
      const wk = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
      wk.onmessage = (ev: MessageEvent<WorkerRes>) => this.onWorker(k, ev.data);
      this.workers.push(wk); this.busy.push(0);
    }
  }

  // ------------------------------------------------------------------ contract
  doorsForChunk(i: number, j: number): readonly DoorRec[] {
    const key = ckey(i, j); let d = this.doorCache.get(key);   // numeric: nearestDoor calls this 9x a query (perf 10 Dec)
    if (!d) {
      d = (this.byChunk.get(key) ?? []).filter(({ u }) => !OPEN_COUNTERS.has(u.id)).map(({ b, u }) => unitDoor(u, b));
      for (const b of this.facadeByChunk.get(key) ?? []) b.facadeDoors.forEach((fd, k) => d!.push(facadeDoorRec(fd, b, k)));
      this.doorCache.set(key, d);
    }
    return d;
  }
  /**
   * Gameplay's door action (DoorsBinding.open): hold a door open for 8 s so the player can walk through, on top of the
   * auto-open within 1.7 m. `id` is a doorsForChunk record id (a unit id: its street door) or a full door id
   * ('<unit>:street', '<unit>:basement', ...). Locked doors stay shut. Returns false if no door matches (an interior not
   * streamed in yet is remembered and opened when it loads).
   */
  openDoor(id: string): boolean {
    const until = performance.now() + 8000, want = id.includes(':') ? id : `${id}:street`;
    let hit = false;
    for (const L of this.live.values()) for (const d of L.doors) if (d.out.id === want) { d.forced = until; hit = true; }
    if (!hit && this.units.has(want.split(':')[0])) { this.pendingOpen.set(want, until); return true; }
    return hit;
  }
  private pendingOpen = new Map<string, number>();
  unit(id: string) { return this.units.get(id); }
  allUnits() { return this.units.values(); }

  update(dt: number, player: { x: number; y: number; z: number }, clock: { minutes: number; date: string }, camera?: THREE.Camera) {
    if (!this.index) return;
    if (camera) this.camera = camera;
    this.clockMin = clock.minutes;
    const now = performance.now();
    // 1. stream: units whose door is within STREAM_IN of the player (nearby chunks only)
    const want = this.wanted.at(player);
    for (let k = 0; k < want.length && k < MAX_LIVE; k++) { const w = want[k]; if (!this.live.has(w.id) && !this.pending.has(w.id) && !this.queue.includes(w.id)) this.queue.push(w.id); }
    // drop queued items that went out of range (ensure()'d ones stay, first), keep nearest first
    for (const [id, until] of this.ensured) if (until < now) this.ensured.delete(id);
    if (this.queue.length) {
      const rank = new Map<string, number>(); for (const w of want) rank.set(w.id, w.d);
      for (const id of this.ensured.keys()) if (!this.live.has(id)) rank.set(id, -1);
      this.queue = this.queue.filter((id) => rank.has(id)).sort((p, q) => rank.get(p)! - rank.get(q)!);
    }
    this.pump();
    // 2. unload far ones (never the one we're in)
    const inside = this.inside(player.x, player.y, player.z);
    // viewer adaptation: looking in from the daytime street, the rooms sit darker than the street (eye adapted to daylight);
    // inside they read at their own level; from the dark street a lit room is the brightest thing there is (baked lighting measured a
    // loan shop at a third of the sidewalk its own window lights). Eased over ~1 s so walking through a door doesn't pop
    { const m = clock.minutes, day = Math.max(0, Math.min(1, (Math.min(m - 5 * 60, 20 * 60 - m)) / 90));
      const cam = this.camera ? this.camera.getWorldPosition(this.tmpPl) : null, inCam = cam ? this.inside(cam.x, cam.y - 0.9, cam.z) : inside;
      const target = inCam ? 1 : 1 - 0.55 * day + 1.6 * (1 - day), cut = !cam || this.lastCam.distanceToSquared(cam) > 9, ease = cut ? 1 : Math.min(1, dt * 2.5); if (cam) this.lastCam.copy(cam);   // a cut to another place: no easing, or every cut pumps
      viewAdapt.value += (target - viewAdapt.value) * ease;
      const traced = inCam && this.live.get(inCam.interiorId)?.look.traced ? 1 : 0; viewInside.value += (traced - viewInside.value) * ease; }
    // 9.5 near card page (Low): the unit the camera is inside gets its paper cards at full size; ?intNear=0 turns it off
    { const cam = this.camera ? this.camera.getWorldPosition(this.tmpPl) : null, inC = cam ? this.inside(cam.x, cam.y - 0.9, cam.z) : inside;
      // inside a unit, or (oversight: the player at the threshold reading the window cards) within 3 m of a unit's frontage on
      // the street side and facing it
      let want: string | null = NEAR_ON && nearAtlasEnabled() ? inC?.interiorId ?? null : null;
      if (NEAR_ON && nearAtlasEnabled() && !want && cam && this.camera) {
        const fwd = this.camera.getWorldDirection(this.tmpDir); let best = 3;
        for (const L of this.live.values()) {
          const u = L.unit, ax = cam.x - u.ox, az = cam.z - u.oz, s0 = Math.max(0, Math.min(u.w, ax * u.ux + az * u.uz));
          const px = u.ox + u.ux * s0, pz = u.oz + u.uz * s0, dx = px - cam.x, dz = pz - cam.z, d = Math.hypot(dx, dz);
          if (d < best && d > 1e-3 && (dx * fwd.x + dz * fwd.z) / d > 0.5 && (ax * u.nx + az * u.nz) < 0.5) { best = d; want = L.id; }   // facing it, and not behind the frontage line
        }
      }
      if (want && !this.live.get(want)?.group.userData.cardsReady) want = null;   // its cards are still being drawn
      type NearFn = ((m: Map<THREE.Texture, unknown> | null) => void) | undefined;
      if (want !== this.nearId) { const prev = this.nearId ? this.live.get(this.nearId) : undefined; if (this.nearReady) (prev?.group.userData.cardsNear as NearFn)?.(null); nearAtlasEnd();
        this.nearId = want; this.nearReady = false; this.nearMsAcc = 0; const L = want ? this.live.get(want) : undefined; (L?.group.userData.cardsNearStart as (() => void) | undefined)?.(); }
      // pack ~3 ms a frame (oversight: spread the entry cost over 2-3 frames); swap the meshes when the page is complete
      if (this.nearId && !this.nearReady) { const tn = performance.now(), m = nearAtlasStep(3); this.nearMsAcc += performance.now() - tn;
        if (m) { const L = this.live.get(this.nearId); const t1 = performance.now(); (L?.group.userData.cardsNear as NearFn)?.(m); this.nearMsAcc += performance.now() - t1; this.nearReady = true;
          this.stats.nearMs = +this.nearMsAcc.toFixed(2); this.stats.nearSwaps++; } } }
    for (const L of this.live.values()) {
      const dx = L.unit.ox + L.unit.ux * L.unit.door.t - player.x, dz = L.unit.oz + L.unit.uz * L.unit.door.t - player.z;
      if (Math.hypot(dx, dz) > STREAM_OUT && inside?.interiorId !== L.id && !this.insideBox(L, player) && !this.ensured.has(L.id)) this.unload(L);
    }
    // 3. doors, lights by clock/power
    for (const L of this.live.values()) this.tickInterior(L, dt, player);
    // 4. portal culling
    const t0 = performance.now();
    if (this.camera) this.cull(this.camera);
    this.stats.cullMs = performance.now() - t0;
    if (typeof document !== 'undefined') { this.stepCards(player); syncCardAtlas(); }
    this.stats.live = this.live.size; this.stats.pending = this.pending.size + this.queue.length + this.cardJobs.size + this.picWaits.size + this.picLoads;
    void now;
  }

  /** units whose art cards are still being drawn: draws until the given time, true when done */
  private cardJobs = new Map<string, (until: number) => boolean>(); private cardLast = 0;
  /** units whose wall pictures (roomArt.ts) are on their way */
  private picWaits = new Map<string, () => void>(); private picLoads = 0;
  /** a few ms of card drawing a frame, the unit nearest the player first */
  private stepCards(player: { x: number; z: number }) {
    if (this.picWaits.size && cardRenderer()) for (const [k, go] of [...this.picWaits]) if (!this.cardJobs.has(k)) go();
    if (!this.cardJobs.size) return;
    // 3 ms at any playable rate; a tenth of a slow frame (a picture run on the software renderer took minutes to fill the shelves,
    // so shops were photographed empty: "thin stock"). While a shop waits for its paintings the next one starts
    const t = performance.now(), gap = Math.min(4000, t - this.cardLast), until = t + Math.max(3, gap > 100 ? gap * 0.1 : 0); this.cardLast = t; cardPainter().watch(t);
    const far = (k: string) => { const u = this.units.get(k)?.u; return u ? Math.hypot(u.ox + u.ux * u.door.t - player.x, u.oz + u.uz * u.door.t - player.z) : 1e9; };
    for (const { k } of [...this.cardJobs.keys()].map((k) => ({ k, d: far(k) })).sort((p, q) => p.d - q.d).slice(0, 4)) { if (this.cardJobs.get(k)!(until)) this.cardJobs.delete(k); if (performance.now() >= until) break; }
    this.stats.cardMsMax = Math.max(this.stats.cardMsMax, performance.now() - t);
  }

  colliders(world: RAPIER.World) {
    this.world = world;
    let n = 0;
    for (const L of this.live.values()) {
      if (!L.colliders || L.colQueue?.length) this.makeColliders(L, world, 6);
      n += (L.colliders?.length ?? 0) + L.doors.filter((d) => d.collider).length;
    }
    this.stats.colliders = n; this.stats.lightmapMB = +lightmapMB().toFixed(1);
  }

  /** interiorId: the streamed hero; unit: the content interior the point is in (a child unit such as interior.corwin_9f when
   *  its cell is tagged, else interiorId), for home checks and per-room tone */
  /**
   * The room's light on a person at a world point (runtime/peopleLight.ts): soft light from above and from below, one main light and the world
   * direction toward it, at this hour and power. False outside every loaded room and where a cell has no probes; `out` is then left alone.
   * No memory and no allocation: easing, and snapping on a cut, are the caller's.
   */
  /** The room a world point is in, as a box in its own frame, and its light at local points (the crowd reads whole rooms: characters/render/roomVolume.ts). Null outdoors. */
  roomRound(x: number, y: number, z: number): { key: string; box: CellOut['box']; inv: THREE.Matrix4; light(x: number, y: number, z: number, out: PersonLight): void } | null {
    const p = this.tmpLit; let bL: Live | null = null, bC = -1, bs = Infinity;
    for (const L of this.live.values()) { p.set(x, y, z).applyMatrix4(L.inv); const hit = pickCell(L.built.cells, [p.x, p.y, p.z]); if (hit && hit.score < bs) { const i = L.built.cells.indexOf(hit.cell as CellOut); if (L.built.cells[i]?.irradiance) { bL = L; bC = i; bs = hit.score; } } }
    if (!bL) return null; const L = bL, c = L.built.cells[bC], look = L.cells[bC].opaque.userData.interior as InteriorLook;
    return { key: `${L.id}/${bC}`, box: c.box, inv: L.inv, light: (a, b, d, out) => { lightInVolume(c.irradiance!, a, b, d, look, out); softLimit(out); const k = roomLevel.value * viewAdapt.value; for (const q of [out.fillUp, out.fillDown, out.key]) for (let i = 0; i < 3; i++) q[i] *= k; } };
  }
  lightAt(x: number, y: number, z: number, out: PersonLight): boolean {
    const p = this.tmpLit; let bL: Live | null = null, bC = -1, bs = Infinity;
    for (const L of this.live.values()) { p.set(x, y, z).applyMatrix4(L.inv); const hit = pickCell(L.built.cells, [p.x, p.y, p.z]); if (hit && hit.score < bs) { const i = L.built.cells.indexOf(hit.cell as CellOut); if (L.built.cells[i]?.irradiance) { bL = L; bC = i; bs = hit.score; } } }
    if (!bL) return false;
    p.set(x, y, z).applyMatrix4(bL.inv); lightInVolume(bL.built.cells[bC].irradiance!, p.x, p.y, p.z, bL.cells[bC].opaque.userData.interior as InteriorLook, out);
    softLimit(out);
    { const k = roomLevel.value * viewAdapt.value; for (const c of [out.fillUp, out.fillDown, out.key]) for (let i = 0; i < 3; i++) c[i] *= k; }   // as bright on screen as the wall beside
    p.set(out.dir[0], out.dir[1], out.dir[2]).transformDirection(bL.matrix); out.dir[0] = p.x; out.dir[1] = p.y; out.dir[2] = p.z; return true;
  }
  inside(x: number, y: number, z: number): { interiorId: string; unit: string; kind: string; roomVolume: number; reverb: string; cell: string } | null {
    // every live interior's best containing cell (never a variant; the highest floor at or below, then the smallest box),
    // and the best across interiors: overlapping volumes (a hero over the shops of its own building) resolve to the unit
    // whose floor the player is on (gameplay, 10 Dec: Teddy's bed read as the ground-floor laundromat or as nothing)
    const p = this.tmpIn; let best: { L: Live; c: CellLike; score: number } | null = null;
    for (const L of this.live.values()) {
      p.set(x, y + 0.9, z).applyMatrix4(L.inv);
      const hit = pickCell(L.built.cells, [p.x, p.y, p.z]);
      if (hit?.cell.outdoor && p.z < 0 && p.y < 3) continue; // before the house front, at street height: that is the street (the sidewalk under the Arden's fire escape, M8)
      if (hit && (!best || hit.score < best.score)) best = { L, c: hit.cell, score: hit.score };
    }
    if (!best) return null;
    const { L, c } = best, b = c.box;
    return { interiorId: L.id, unit: c.unit ?? L.id, kind: L.unit.kind, roomVolume: Math.round((b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2])), reverb: L.built.reverb, cell: c.name };
  }

  /** NPC role slots in world space (sim occupancy): every SlotOut field passes through (pose, line, order, serves, prio,
   *  hours, tag, walk, booth); yaw is the world facing, (sin yaw, cos yaw), the same convention as local. */
  slots(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return [];
    const hy = this.frameYaw(L);
    return L.built.slots.map((s) => { const v = new THREE.Vector3(s.x, s.y, s.z).applyMatrix4(L.matrix); const up = v.y - s.y, q = s.sitting; return { ...s, ...(q ? { sitting: { top: q.top + up, floor: q.floor + up, ...(q.table !== undefined ? { table: q.table + up } : {}) } } : {}), x: v.x, y: v.y, z: v.z, yaw: this.toWorldHeading(L, s.yaw, hy) }; });
  }
  /** the stools of its lunch counter, in the world (engine/sitMeal) */
  stools(interiorId: string) {
    const L = this.live.get(interiorId), S = L?.built.stools; if (!L || !S) return []; const hy = this.frameYaw(L);
    return S.map(([x, z, yaw, seat]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(L.matrix); return { x: v.x, y: v.y, z: v.z, yaw: this.toWorldHeading(L, yaw, hy), seat, pose: 'sit' }; });
  }
  /** a locked door inside a building: open when the job wants the room behind it, and always from within (the furrier's vault had no way in for M14, M15
   *  and M18, and would have shut behind him) */
  private letsThrough(L: Live, d: { street: boolean; cellA: number; cellB: number }, at: { x: number; y: number; z: number }): boolean {
    if (d.street) return false;
    if (this.openRoom && [d.cellA, d.cellB].some((k) => L.built.cells[k]?.name === this.openRoom)) return true; // the room itself is named (M21: the records, whose keys Marjorie has just given him)
    const own = (k: number) => { const c = L.built.cells[k]; return c?.unit ?? (c && HERO_CHILDREN[c.name] ? c.name : undefined); }; // (a child room of one cell bears only its name: the records shut behind Teddy once the ledger was copied, M21)
    for (const k of [d.cellA, d.cellB]) { const c = L.built.cells[k], id = own(k); if (!c || !id || own(k === d.cellA ? d.cellB : d.cellA) === id) continue;
      if (id === this.openRoom) return true; const b = c.box; if (at.x > b[0] && at.x < b[3] && at.z > b[2] && at.z < b[5] && at.y > b[1] - 1 && at.y < b[4]) return true; }
    return false;
  }
  /** a unit whose street door is open whatever the hour: the story sends the player there now (missions) */
  openFor: string | null = null;
  /** the very room a job has the player in or on his way to: a locked door inside the building that leads to it is open to him */
  openRoom: string | null = null;
  /** The middle of a cell's floor by the cell's name (with `near`, its point nearest to there), in the world; null: not built, or no such cell. */
  cellSpot(interiorId: string, cell: string, near?: { x: number; y: number; z: number }): { x: number; y: number; z: number } | null {
    const L = this.live.get(interiorId), c = L?.built.cells.find((q) => !q.variant && q.name === cell); if (!L || !c) return null;
    const b = c.box, v = new THREE.Vector3((b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2);
    if (near) { const q = new THREE.Vector3(near.x, near.y, near.z).applyMatrix4(L.inv), in1 = (x: number, lo: number, hi: number) => (hi - lo < 1.2 ? (lo + hi) / 2 : Math.max(lo + 0.6, Math.min(hi - 0.6, x))); v.x = in1(q.x, b[0], b[3]); v.z = in1(q.z, b[2], b[5]); }
    v.applyMatrix4(L.matrix); return { x: v.x, y: v.y, z: v.z };
  }
  /** The sidewalk just outside a unit's street door, built or not (missions send the player there); null: no such unit. */
  entrance(unitId: string): { x: number; y: number; z: number } | null {
    const e = this.units.get(unitId); if (!e) return null;
    const d = unitDoor(e.u, e.b); return { x: d.x - e.u.nx * 1.5, y: d.y, z: d.z - e.u.nz * 1.5 };
  }
  /** World floor points just inside each street door (0.6 m in from the closed leaf's middle): where served customers
   *  walk out and arrivals walk in (sim occupancy). */
  /** `out`: a step outside it; `into`: the way in, level (unit) */
  /** the interiors that stand built now */
  liveIds(): IterableIterator<string> { return this.live.keys(); }
  streetDoors(interiorId: string): { id: string; x: number; y: number; z: number; out: { x: number; z: number }; into: { x: number; z: number } }[] {
    const L = this.live.get(interiorId); if (!L) return [];
    return L.built.doors.filter((d) => d.street).map((d) => {
      const mx = d.hinge[0] + Math.cos(d.yaw) * d.w / 2, mz = d.hinge[2] - Math.sin(d.yaw) * d.w / 2;
      let nx = Math.sin(d.yaw), nz = Math.cos(d.yaw);   // perpendicular to the leaf; point it into the door's interior cell
      const c = L.built.cells[d.cellA]; if (c && ((c.box[0] + c.box[3]) / 2 - mx) * nx + ((c.box[2] + c.box[5]) / 2 - mz) * nz < 0) { nx = -nx; nz = -nz; }
      const v = new THREE.Vector3(mx + nx * 0.6, d.hinge[1], mz + nz * 0.6).applyMatrix4(L.matrix);
      const w = new THREE.Vector3(mx - nx * 0.9, d.hinge[1], mz - nz * 0.9).applyMatrix4(L.matrix); return { id: d.id, x: v.x, y: v.y, z: v.z, out: { x: w.x, z: w.z }, into: { x: (v.x - w.x) / 1.5, z: (v.z - w.z) / 1.5 } };
    });
  }
  /** the shut shop whose street door he stands at: when it opens ("06:00"); null: none, or it is open */
  shutHere(p: { x: number; y: number; z: number }): string | null {
    for (const L of this.live.values()) { const h = L.unit.hours; if (!h || isCoreKind(L.unit.kind) || L.id === this.openFor || isOpen(h, this.clockMin)) continue; for (const d of this.streetDoors(L.id)) if (Math.abs(d.y - p.y) < 1.5 && Math.hypot(d.out.x - p.x, d.out.z - p.z) < 1.3) return h[0]; }
    return null;
  }
  /** World state for story decor (content/foreshadow.json): the engine/mission runtime installs this. */
  private story: { flag(id: string): boolean; quest(id: string): 'unmet' | 'active' | 'done' } = { flag: () => false, quest: () => 'unmet' };
  /** collectibles resolved to units (buildIndex), passed into each unit's build */
  private collect: Record<string, { id: string; hint: string; near?: string }[]> = {};
  private tells: Record<string, { tell: string; key: string }[]> = {};
  setWorldState(w: { flag(id: string): boolean; quest(id: string): 'unmet' | 'active' | 'done' }) { this.story = w; }
  /** Does a variant's condition hold now? before = quest unmet; after = quest done; all/none = flags. */
  variantOn(w: VariantWhen): boolean {
    if ((w.from && worldClock.date < w.from) || (w.until && worldClock.date > w.until)) return false;
    if (w.quest) { const q = this.story.quest(w.quest); if (w.show === 'after' ? q !== 'done' : q !== 'unmet') return false; }
    if (w.all && !w.all.every((f) => this.story.flag(f))) return false;
    if (w.none && w.none.some((f) => this.story.flag(f))) return false;
    return true;
  }
  /** All marker types are in spec.ts MarkerType (brief contract plus economy/time/burglary additions). */
  markers(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return [];
    const hy = this.frameYaw(L);
    return L.built.markers.map((m) => { const v = new THREE.Vector3(m.x, m.y, m.z).applyMatrix4(L.matrix); return { id: m.id, type: m.type, x: v.x, y: v.y, z: v.z, name: m.name, ...(m.shop ? { shop: m.shop } : {}), ...(m.type === 'camera' && m.yaw !== undefined ? { yaw: this.toWorldHeading(L, m.yaw, hy), pitch: m.pitch ?? 0 } : {}) }; });
  }
  /**
   * The cinema screen (Velvet Moon; any interior with a Pat.Film surface): feed it a texture (e.g. a render target from a
   * second camera; graded B&W with gate weave, grain, scratches and flicker), pick one of the built-in reels
   * (0 skyline, 1 doorway silhouette, 2 headlights; null = cycle every 7 s) or stop the projector (dark screen).
   * The film material is shared, so this drives whichever screen is on show. setPlaying(false) also drops the screen's
   * spill on the house (baked into screen-lit cells' window channel, see screenLook) and the projector beam.
   */
  screen(_interiorId: string) {
    return {
      setSource: (tex: THREE.Texture | null) => setFilmSource(tex),
      setShot: (n: 0 | 1 | 2 | null) => { filmUniforms.shot.value = n ?? -1; },
      setPlaying: (on: boolean) => { filmUniforms.play.value = on ? 1 : 0; },
      /** house lights up or down in screen-lit cells (sconces, downlights, ceiling wash; warm). Independent of the projector. */
      setHouseLights: (up: boolean) => { houseLights.level = up ? HOUSE_UP : 1; },
    };
  }
  /**
   * Stealth markup in world space, keyed by the narrative's names (gameplay's stealth verbs):
   * posts[name] -> { at: [x, z], y, yaw, props }, patrols[name] -> { loop, points: [{ name, at: [x, z], y }] },
   * zones[name] -> { x, z, y, r, restricted }. yaw uses the slots() heading convention. Empty until the interior is live.
   */
  stealth(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return null;
    const w = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(L.matrix), hy = this.frameYaw(L), S = L.built.stealth;
    const posts: Record<string, { at: [number, number]; y: number; yaw: number; props?: string[] }> = {};
    for (const p of S.posts) { const v = w(p.x, p.y, p.z); posts[p.name] = { at: [v.x, v.z], y: v.y, yaw: this.toWorldHeading(L, p.yaw, hy), props: p.props }; }
    const patrols: Record<string, { loop: boolean; points: { name: string; at: [number, number]; y: number }[] }> = {};
    for (const p of S.patrols) patrols[p.name] = { loop: p.loop, points: p.points.map((q) => { const v = w(q.x, q.y, q.z); return { name: q.name, at: [v.x, v.z] as [number, number], y: v.y }; }) };
    const zones: Record<string, { x: number; z: number; y: number; r: number; restricted: boolean }> = {};
    for (const z of S.zones) { const v = w(z.x, z.y, z.z); zones[z.name] = { x: v.x, z: v.z, y: v.y, r: z.r, restricted: z.restricted }; }
    return { posts, patrols, zones };
  }
  /**
   * Every payphone in the live interiors, world space: stand point, facing (slots convention), the handset (ring sound
   * source) and its ring window. Gameplay's "a payphone rings as the lead walks past" picks from these; scripted calls
   * use the name. Desk phones are not listed (no ring window).
   */
  payphones() {
    const out: { id: string; interior: string; name?: string; at: [number, number]; y: number; yaw: number; src: [number, number, number]; ring: [string, string] }[] = [];
    for (const [id, L] of this.live) {
      const hy = this.frameYaw(L);
      for (const m of L.built.markers) {
        if (m.type !== 'payphone' || !m.ring || !m.src) continue;
        const v = new THREE.Vector3(m.x, m.y, m.z).applyMatrix4(L.matrix), s = new THREE.Vector3(...m.src).applyMatrix4(L.matrix);
        out.push({ id: m.id, interior: id, name: m.name, at: [v.x, v.z], y: v.y, yaw: this.toWorldHeading(L, m.yaw ?? 0, hy), src: [s.x, s.y, s.z], ring: m.ring });
      }
    }
    return out;
  }
  /** Art slots (generated posters, menus, photos) in world space. */
  /** Art slots in world space. texKey: one texture per image (slots that share an art id, or a brand with no art id, share
   *  it: load once, reference many); texPx: the texture's longest side for the slot's physical size, ~512 px per metre,
   *  a power of two in 128..1024 (a 0.25 m notice needs 128, not 1024²). The art pack should key and size by these. */
  artSlots(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return [];
    const f = L.built.frame, hy = this.frameYaw(L);
    const px = (m: number) => { let p = 128; while (p < Math.min(1024, m * 512)) p *= 2; return p; };
    const maxM = new Map<string, number>();
    const keyOf = (a: { art?: string; brand?: string; use: string; w: number; h: number }) => a.art ?? a.brand ?? `${a.use}:${a.w.toFixed(2)}x${a.h.toFixed(2)}`;
    for (const a of L.built.art) { const k2 = keyOf(a); maxM.set(k2, Math.max(maxM.get(k2) ?? 0, a.w, a.h)); }   // a shared image is sized for its largest slot
    return L.built.art.map((a) => { const v = new THREE.Vector3(a.x, a.y, a.z).applyMatrix4(L.matrix); const texKey = keyOf(a); return { ...a, texKey, texPx: px(maxM.get(texKey) ?? Math.max(a.w, a.h)), x: v.x, y: v.y, z: v.z, nx: f.ux * a.nx + f.nx * a.nz, nz: f.uz * a.nx + f.nz * a.nz, ...(a.ny ? { yaw: this.toWorldHeading(L, a.yaw ?? 0, hy) } : {}) }; });
  }
  /** Elevator banks in world space (engine Elevators.ts via elevatorBanks()): shaft centre, cab facing, stops as world y. */
  movers(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return [];
    const f = L.built.frame;
    return L.built.movers.map((m) => {
      const v = new THREE.Vector3(m.x, 0, m.z).applyMatrix4(L.matrix);
      // local heading -> world heading in the engine convention: forward = (-sin h, -cos h) (PlayerController,
      // Elevators.standPoint), the same as slots() and stealth(); was (sin, -cos), wrong for doors facing +-x
      void f;
      return { id: m.id, x: v.x, z: v.z, yaw: this.toWorldHeading(L, m.yaw, 0), w: m.w, d: m.d, stops: m.stops.map((y) => y + f.oy), labels: m.labels, deadWhen: m.deadWhen, deadStop: m.deadStop, ...(m.deadY !== undefined ? { deadY: m.deadY + f.oy } : {}) };
    });
  }
  /** Traversal marks (roof hatches, roof-edge ledges; MOVEMENT.md, ENGINE_REQUESTS 10) in world space. */
  traversal(interiorId: string) {
    const L = this.live.get(interiorId); if (!L) return [];
    const f = L.built.frame, w = (p: [number, number, number]): [number, number, number] => { const v = new THREE.Vector3(...p).applyMatrix4(L.matrix); return [v.x, v.y, v.z]; };
    return (L.built.traversal ?? []).map((t) => ({ ...t, a: w(t.a), b: w(t.b), n: t.n ? [f.ux * t.n[0] + f.nx * t.n[1], f.uz * t.n[0] + f.nz * t.n[1]] as [number, number] : undefined, ...(t.land !== undefined ? { land: t.land + f.oy } : {}), ...(t.ground !== undefined ? { ground: t.ground + f.oy } : {}) }));
  }
  /** Ladders of every resident interior, world space (engine Ladders.ts): a fire escape or a roof's ladder is climbed from outside the interior it belongs to. The same objects each call while it is resident. */
  ladders() {
    const all: ReturnType<Interiors['traversal']> = [];
    for (const [id, L] of this.live) {
      if (!L.built.traversal?.some((t) => t.kind === 'ladder' || t.kind === 'drop_ladder')) continue;
      let own = this.ladderOf.get(L); if (!own) this.ladderOf.set(L, own = this.traversal(id).filter((t) => t.kind === 'ladder' || t.kind === 'drop_ladder')); all.push(...own);
    }
    return all;
  }
  private ladderOf = new WeakMap<Live, ReturnType<Interiors['traversal']>>();
  /** Ensure an interior is built (missions, previews); resolves when resident. */
  private leafO = new THREE.Vector3(); private leafD = new THREE.Vector3();
  /** how far along a ray (world) an open door leaf stands before it, null: none within `len`. Shut ones have their collider */
  leafAt(x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number): number | null {
    let best: number | null = null;
    for (const L of this.live.values()) { let o: THREE.Vector3 | null = null;
      for (const d of L.doors) { if (d.collider || d.out.glazed || d.open < 0.08) continue;
        if (!o) { o = this.leafO.set(x, y, z).applyMatrix4(L.inv); this.leafD.set(dx, dy, dz).transformDirection(L.inv); }
        const t = leafRay(d.out.hinge, d.out.w, d.out.h, d.obj.rotation.y, o, this.leafD, best ?? len); if (t !== null) best = t; } }
    return best;
  }
  /** Build (or return) an interior by unit id; a child id (HERO_CHILDREN: the IND platform, the Corwin basement) builds its
   *  parent and resolves with it; the child is the parent's cell named with the child id. */
  /** Debug (gameplay M1.3, 10 Dec): a door's live state: open 0..1, target, locked, whether its leaf collider exists, and
   *  whether the player was within reach on the last update. id: a full door id or a unit id (its street door). */
  doorState(id: string) {
    const want = id.includes(':') ? id : `${id}:street`;
    for (const L of this.live.values()) for (const d of L.doors) if (d.out.id === want) return { interior: L.id, open: d.open, target: d.target, locked: d.locked, collider: !!d.collider, near: !!d.near, forcedMs: Math.max(0, (d.forced ?? 0) - performance.now()) };
    return { interior: null, live: false, pending: this.pendingOpen.has(want) };
  }
  private ensured = new Map<string, number>();
  ensure(id: string): Promise<BuiltInterior> {
    id = HERO_CHILDREN[id] ?? id;
    const L = this.live.get(id); if (L) return Promise.resolve(L.built);
    this.ensured.set(id, performance.now() + 60000);   // held at the front of the queue for a minute (perf 10 Dec: the STREAM_IN re-filter dropped it)
    if (!this.pending.has(id) && !this.queue.includes(id)) this.queue.unshift(id);
    this.pump();
    return new Promise((res) => { const f = (bid: string, b: BuiltInterior) => { if (bid === id) { this.onBuilt.delete(f); res(b); } }; this.onBuilt.add(f); });
  }

  /** area: 'all' | 'building:<id>' | 'interior:<id>' | 'chunk:<i>_<j>' | 'district:<name>' | 'rect:x0,z0,x1,z1' */
  setPower(area: string, state: 'on' | 'dim' | 'off') {
    this.power = this.power.filter((p) => p.area !== area);
    if (!(area === 'all' && state === 'on')) this.power.push({ area, state });
    if (area === 'all' && state === 'on') this.power = [];
  }
  powerAt(b: BuildingIdx, u: UnitRec): 'on' | 'dim' | 'off' {
    let s: 'on' | 'dim' | 'off' = 'on';
    for (const p of this.power) {
      const [k, v] = p.area.split(':');
      let hit = k === 'all';
      if (k === 'building') hit = +v === b.id;
      else if (k === 'interior') hit = v === u.id;
      else if (k === 'chunk') hit = v === `${b.i}_${b.j}`;
      else if (k === 'district') hit = v === b.district;
      else if (k === 'rect') { const [x0, z0, x1, z1] = v.split(',').map(Number); hit = u.ox >= Math.min(x0, x1) && u.ox <= Math.max(x0, x1) && u.oz >= Math.min(z0, z1) && u.oz <= Math.max(z0, z1); }
      if (hit) s = p.state;
    }
    return s;
  }

  dispose() { for (const L of [...this.live.values()]) this.unload(L); for (const w of this.workers) w.terminate(); }

  // ------------------------------------------------------------------ streaming
  private pump() {
    for (let k = 0; k < this.workers.length && this.queue.length; k++) {
      if (this.busy[k]) continue;
      const id = this.queue.shift()!; const e = this.units.get(id); if (!e) continue;
      const seq = ++this.seq; this.busy[k] = seq; this.pending.set(id, { seq, at: performance.now() }); this.seqToId.set(seq, id);
      const { b, u } = e;
      const msg: WorkerReq = {
        seq, chunkUrl: new URL(`${this.base}chunks/${b.i}_${b.j}.bin`, location.href).href,
        req: { unit: u, building: { id: b.id, use: b.use, style: b.style, year: b.year, floors: b.floors, fh: b.fh, top: b.top, gAvg: b.gAvg, district: b.district, roof: b.roof, address: b.address, cond: b.cond }, quality: this.opts.quality, deferLightmap: this.ultra, lightBlocks: lightBlocks(), street: this.index.streets[u.street] ?? '', ...(this.collect[u.id] ? { collectibles: this.collect[u.id] } : {}), ...(this.tells[u.id] ? { tells: this.tells[u.id] } : {}) },
      };
      this.workers[k].postMessage(msg);
    }
  }
  /** The Ultra interior material (one for every interior; lightmap layer per object), for engine to precompile at startup
   *  (renderer.compileAsync on a stand-in mesh with position/normal/color/uv/pat/light/uv2). Null below Ultra or on phones. */
  ultraInteriorMaterial(): THREE.Material | null { return this.ultra ? this.mat : null; }
  /**
   * Compile every shared interior program (the cell/door material, glass, window sun patches) before the first interior
   * draws (perf 10 Dec: a 1.3-2.1 s link at the first interior, another per interior for the sun patches). All tiers.
   * Engine: call once behind the period card, `await interiors.warmup(renderer, camera, scene)`, in place of the
   * ultraInteriorMaterial stand-in. Stand-ins sit 10 km under the street and are removed afterwards.
   */
  /** engine's warm-up framework (render/warmup.ts registerWarmup('interiors', (g) => interiors.warmProvider(g))): one
   *  cell/door mesh, one glass pane and one sun patch on the shared materials, drawn for real by the title warm pass */
  warmProvider(group: THREE.Group): () => void {
    const { grp, dispose } = this.standIns(); group.add(grp);
    return () => { group.remove(grp); dispose(); };
  }
  private standIns() {
    const g = new THREE.BufferGeometry(), a = (n: number) => new THREE.BufferAttribute(new Float32Array(3 * n), n);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1e4, 0, 1, -1e4, 0, 0, -1e4, 1]), 3));
    for (const [k, n] of [['normal', 3], ['color', 3], ['uv', 2], ['pat', 4], ['light', 4]] as const) g.setAttribute(k, a(n));
    if (this.lm) g.setAttribute('uv2', a(2));
    g.setIndex([0, 1, 2]);
    const look: InteriorLook = { lampPower: 1, lampTint: new THREE.Color(1, 1, 1), window: new THREE.Color(0.6, 0.6, 0.6), ambient: 0.015, flicker: 0, haze: 0 };
    const grp = new THREE.Group(); grp.name = 'interiors_warmup';
    if (typeof document !== 'undefined') { cardPainter(); goodsCanvas()?.getContext('2d')?.getImageData(0, 0, 1, 1);   /* (the shop windows' goods: painted under the title, not at the first window) */ const card = new THREE.Mesh(this.cardGeo, cardAtlasMaterial()); card.name = 'card_warm'; card.onBeforeRender = atlasRenderer; card.position.y = -1e4; card.frustumCulled = false; grp.add(card); if (nearAtlasEnabled() && NEAR_ON) { const nc = new THREE.Mesh(this.cardGeo, nearAtlasMaterial()); nc.name = 'card_near_warm'; nc.position.y = -1e4; nc.frustumCulled = false; grp.add(nc); } for (const m of roomArtMaterials()) { const pw = new THREE.Mesh(this.cardGeo, m); pw.name = 'card_pic_warm'; pw.position.y = -1e4; pw.frustumCulled = false; grp.add(pw); } const lit = new THREE.Mesh(this.cardGeo, cardAtlasMaterial(true)); lit.name = 'card_warm_lit'; lit.position.y = -1e4; lit.frustumCulled = false; grp.add(lit); }
    for (const [m, order, name] of [[this.mat, 0, 'cell_warm'], [this.mat, 0, 'door_warm'], [this.glass, 2, 'glass_warm'], [(this.sunMat ??= createSunMaterial()), 1, 'sun_warm']] as [THREE.Material, number, string][]) {
      const me = new THREE.Mesh(g, m); me.name = name; me.userData.interior = look; me.userData.lmLayer = -1; me.userData.sunBoxes = []; me.renderOrder = order; me.frustumCulled = false; grp.add(me);
    }
    return { grp, dispose: () => g.dispose() };
  }
  async warmup(renderer: { compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<unknown> }, camera: THREE.Camera, scene: THREE.Scene): Promise<number> {
    const t0 = performance.now(), { grp, dispose } = this.standIns();
    scene.add(grp);
    atlasRenderer.call(null, renderer);
    try { await renderer.compileAsync(grp, camera, scene); } finally { scene.remove(grp); dispose(); }
    return performance.now() - t0;
  }
  /** Build any unit on the worker pool (gallery and tools: the main thread never runs the generator or the bake). */
  buildAsync(b: BuildingIdx, u: UnitRec, quality: Quality = this.opts.quality, extra: { cond?: number; debug?: boolean } = {}): Promise<BuiltInterior> {
    return new Promise((resolve, reject) => {
      const seq = ++this.seq; this.ext.set(seq, { resolve, reject });
      const msg = { seq, chunkUrl: new URL(`${this.base}chunks/${b.i}_${b.j}.bin`, location.href).href,
        req: { unit: u, building: { id: b.id, use: b.use, style: b.style, year: b.year, floors: b.floors, fh: b.fh, top: b.top, gAvg: b.gAvg, district: b.district, roof: b.roof, address: b.address, cond: extra.cond ?? b.cond }, quality, lightBlocks: lightBlocks(), street: this.index.streets[u.street] ?? '', ...(extra.debug ? { debug: true } : {}) } } as WorkerReq;
      const k = this.busy.findIndex((x) => !x); this.workers[k >= 0 ? k : 0].postMessage(msg);
    });
  }
  private ext = new Map<number, { resolve: (b: BuiltInterior) => void; reject: (e: unknown) => void }>();
  private onWorker(k: number, r: WorkerRes) {
    if (r.ok && 'lightmapFor' in r) { this.lateLightmap(r.lightmapFor, r.lightmap, r.uv2, r.ms); return; }   // no worker slot: it baked between builds
    { const x = this.ext.get(r.seq); if (x) { this.ext.delete(r.seq); if (r.ok) x.resolve(r.built); else x.reject(r.error); return; } }
    this.busy[k] = 0;
    const id = this.seqToId.get(r.seq); this.seqToId.delete(r.seq);
    const p = id ? this.pending.get(id) : undefined;
    if (id) this.pending.delete(id);
    if (!r.ok) { console.warn('interior build failed', id, r.error); this.pump(); return; }
    if (id && p && !this.live.has(id)) {
      const t0 = performance.now();
      this.install(id, r.built, p.at);
      const up = performance.now() - t0;
      this.stats.built++;
      const ms = performance.now() - p.at;
      this.stats.streamMsAvg += (ms - this.stats.streamMsAvg) / this.stats.built; this.stats.streamMsMax = Math.max(this.stats.streamMsMax, ms);
      this.stats.buildMsAvg += (r.ms - this.stats.buildMsAvg) / this.stats.built; this.stats.buildMsMax = Math.max(this.stats.buildMsMax, r.ms);
      this.stats.installMsMax = Math.max(this.stats.installMsMax, up); this.stats.installMsLast = +up.toFixed(1);   // main-thread cost of entering (meshes, colliders, lightmap layer copy)
    }
    this.pump();
  }

  /** The deferred Ultra lightmap of an interior (worker deferLightmap): into a free layer, each cell mesh's uv2 swapped in
   *  place. If the interior is not live yet the atlas waits for its install; if it was unloaded it is dropped. */
  private lateLightmap(id: string, lm: NonNullable<BuiltInterior['lightmap']>, uv2: (Float32Array | null)[], ms: number) {
    this.stats.lightmapJobs++; this.stats.lightmapMsAvg += (ms - this.stats.lightmapMsAvg) / this.stats.lightmapJobs; this.stats.lightmapMsMax = Math.max(this.stats.lightmapMsMax, ms);
    const L = this.live.get(id);
    if (!L) { if (this.pending.has(id) || this.queue.includes(id)) this.lateLm.set(id, { lm, uv2 }); return; }
    const layer = allocLightmap(id, lm); if (layer < 0) return;
    L.cells.forEach((c, i) => {
      const u = uv2[i]; if (!u) return;
      const g = c.opaque.geometry, a = g.getAttribute('uv2') as THREE.BufferAttribute | undefined;
      if (a && a.count * 2 === u.length) { a.array = u; a.needsUpdate = true; } else g.setAttribute('uv2', new THREE.BufferAttribute(u, 2));
      c.opaque.userData.lmLayer = layer;
    });
  }
  private lateLm = new Map<string, { lm: NonNullable<BuiltInterior['lightmap']>; uv2: (Float32Array | null)[] }>();
  private install(id: string, built: BuiltInterior, requestedAt: number) {
    const e = this.units.get(id)!; const f = built.frame;
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(f.ux, 0, f.uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.nx, 0, f.nz)).setPosition(f.ox, f.oy, f.oz);
    const group = new THREE.Group(); group.name = `interior_${id}`; group.matrixAutoUpdate = false; group.matrix.copy(m); group.matrixWorldNeedsUpdate = true;
    const look: InteriorLook = { lampPower: 1, lampTint: new THREE.Color(1, 1, 1), window: new THREE.Color(0.6, 0.6, 0.6), ambient: 0.015, flicker: 0, haze: built.haze ?? 0 };
    if (built.tv) { const t = built.tv, p = new THREE.Vector3(t[0], t[1], t[2]).applyMatrix4(m); look.tv = new THREE.Vector4(p.x, p.y, p.z, 1); look.tvDir = new THREE.Vector3(t[3], 0, t[4]).transformDirection(m); }
    const scrLook = screenLook(look);   // screen-lit cells: the window channel carries the switched screen spill
    let modelsLoading = !!(this.opts.propModels && built.models?.length); const hold = () => modelsLoading;   // keep CPU arrays until the prop models have read the cell meshes
    const sunMat = built.cells.some((c) => c.sun) ? (this.sunMat ??= createSunMaterial()) : null;   // shared: the furniture boxes ride on each sun mesh (userData.sunBoxes)
    // Ultra: the interior's lightmap goes into a free layer of the shared arrays (no per-interior material or compile); every
    // mesh on the Ultra material carries uv2
    const ultraMat = this.lm, lmLayer = ultraMat && built.lightmap ? allocLightmap(id, built.lightmap) : -1;
    const mat = this.mat;
    const geomU = (m: MeshArrays) => geom(m, ultraMat);
    const tagLm = (o: THREE.Object3D) => { o.userData.lmLayer = lmLayer; return o; };
    const glassByLook = new Map<InteriorLook, CellOut[]>(), own = camPanes(built.cells.map((c) => (c.variant ? null : c.glass)));   // read before the meshes let go of their arrays
    const street = built.doors.filter((d) => d.street && Math.abs(d.hinge[2]) < 1.6).map((d) => { const a = d.hinge[0], b = a + Math.cos(d.yaw) * d.w; return [Math.min(a, b) - 0.05, Math.max(a, b) + 0.05, d.h] as const; });
    const front = street.length && e.u.kind !== 'hero' ? frontPanes(built.box, street) : null, panes = front ? new Float32Array([...own, ...front]) : own;
    const cells = built.cells.map((c) => {
      const dw = c.darkWhen ?? (c.variant ? built.cells[c.variant.of]?.darkWhen : undefined);
      const cl = dw ? darkLook(look, () => this.variantOn(dw.when), dw.spill) : c.lampDay !== undefined ? dayLampLook(c.screenLit ? scrLook : look, c.lampDay, c) : c.screenLit ? scrLook : look;
      const opaque = tagLm(new THREE.Mesh(geomU(c.opaque), mat)) as THREE.Mesh; opaque.name = `cell_${c.name}`; opaque.userData.interior = cl; opaque.matrixAutoUpdate = false; opaque.onBeforeRender = atlasRenderer;   // (any room hands over the renderer: a room whose walls carry only pictures draws no card)
      releaseOnDraw(opaque, c as unknown as { [k: string]: unknown }, 'opaque', hold);
      group.add(opaque);
      if (c.sun && sunMat) { const sm = new THREE.Mesh(geom(c.sun), sunMat); sm.userData.interior = look; sm.userData.sunBoxes = built.sunBoxes ?? []; (group.userData.sunMeshes ??= []).push(sm); sm.renderOrder = 1; sm.matrixAutoUpdate = false; opaque.add(sm); }   // a child: shown and culled with its cell
      let glass: THREE.Mesh | null = null;
      // glass of plain cells sharing a look merges below into one mesh per look (15x pass, lever 2); variant cells keep their own
      if (c.glass && !c.variant) { const l = glassByLook.get(cl) ?? (glassByLook.set(cl, []).get(cl)!); l.push(c); }
      else if (c.glass) { glass = new THREE.Mesh(geom(c.glass), this.glass); glass.userData.interior = cl; glass.renderOrder = 2; glass.matrixAutoUpdate = false; group.add(glass); releaseOnDraw(glass, c as unknown as { [k: string]: unknown }, 'glass', hold); }
      return { opaque, glass, visible: true };
    });
    for (const [cl, list] of glassByLook) {
      const g = list.length === 1 ? geom(list[0].glass!) : mergeGeometries(list.map((c) => geom(c.glass!)));
      if (!g) continue;
      const gm = new THREE.Mesh(g, this.glass); gm.userData.interior = cl; gm.userData.sharedGlass = true; gm.renderOrder = 2; gm.matrixAutoUpdate = false; group.add(gm);
      for (const c of list) { cells[built.cells.indexOf(c)].glass = gm; if (list.length > 1) (c as unknown as { glass?: unknown }).glass = undefined; }   // the merged copy owns the data now
      if (list.length === 1) releaseOnDraw(gm, list[0] as unknown as { [k: string]: unknown }, 'glass', hold);
    }
    const doors: LiveDoor[] = built.doors.map((d) => {
      const obj = new THREE.Group(); obj.name = `door_${d.id}`; obj.position.set(d.hinge[0], d.hinge[1], d.hinge[2]); obj.rotation.y = d.yaw;
      const [solid, glazing] = splitDoor(d.mesh);
      const dm = tagLm(new THREE.Mesh(geomU(solid), mat)) as THREE.Mesh; dm.userData.interior = look; obj.add(dm);
      if (glazing) { const gm = new THREE.Mesh(geom(glazing), this.glass); gm.userData.interior = look; gm.renderOrder = 2; obj.add(gm); }
      group.add(obj);
      return { out: d, sides: doorSides(d, built.cells), obj, open: 0, target: 0, collider: null, locked: d.locked };
    });
    // a corridor's closed doors draw as one mesh; a door on the move draws by itself (updateShutDoors)
    { const floors = new Map<number, LiveDoor[]>(); for (const d of doors) { const f = Math.round(d.out.hinge[1] * 2); floors.set(f, [...(floors.get(f) ?? []), d]); }
      const shut: ShutDoors[] = [];
      for (const list of floors.values()) { if (list.length < 3) continue;
        const parts = list.map((d) => { d.obj.updateMatrix(); return ((d.obj.children[0] as THREE.Mesh).geometry as THREE.BufferGeometry).clone().applyMatrix4(d.obj.matrix); }), g = mergeGeometries(parts); if (!g) continue;
        const all = (g.index!.array as Uint32Array).slice(), ranges: [number, number][] = []; let at = 0; for (const p of parts) { ranges.push([at, p.index!.count]); at += p.index!.count; }
        g.computeBoundingSphere(); g.computeBoundingBox(); const me = tagLm(new THREE.Mesh(g, mat)) as THREE.Mesh; me.name = 'doors_shut'; me.userData.interior = look; me.matrixAutoUpdate = false; group.add(me);
        shut.push({ mesh: me, doors: list, all, ranges, moving: '' }); }
      group.userData.shutDoors = shut; }
    if (this.opts.propModels && built.models?.length) {
      const meshes = cells.map((c) => c.opaque), lp = this.opts.lightProps;
      // the volume of a variant cell is its parent's (variants are lit as the parent)
      const vol = (i: number) => { const c = built.cells[i]; const p = c.variant ? built.cells.find((q) => q.id === c.variant!.of) : c; return p?.irradiance ?? c.irradiance ?? null; };
      if (!lp) group.userData.dayLights = cellLights(built, meshes);
      void placeModels((import.meta.env?.BASE_URL ?? '/'), built, meshes).then(() => {
        group.userData.propsDirty = true;
        group.updateMatrixWorld(true);
        if (lp && this.live.get(id)?.group === group) {
          const withModels = new Set(built.models.map((q) => q.cell)), disp: (() => void)[] = [];
          // a cell with models but no irradiance volume (Low, or none baked) gets a flat warm one from its box, so its props are
          // still lit only by the room (engine 10 Dec: they fell back to the outdoor lights and read hot pink)
          const flat = (c: CellOut) => { const [x0, y0, z0, x1, y1, z1] = c.box, d = new Float32Array(8 * 4); for (let q = 0; q < 8; q++) d.set([0.42, 0.38, 0.32, 1], q * 4);
            return { origin: [x0, y0, z0] as [number, number, number], cell: Math.max(x1 - x0, y1 - y0, z1 - z0, 0.5), dims: [2, 2, 2] as [number, number, number], data: d }; };
          meshes.forEach((m, i) => { if (!withModels.has(built.cells[i].id)) return; const v = vol(i) ?? flat(built.cells[i]); disp.push(lp(m, v)); });
          group.userData.lightPropsDispose = disp;
        }
      }).finally(() => { modelsLoading = false; });
    }
    // art cards drawn in code (engine 16 Dec: no engine art-slot path): printed notices, directories, covers, slats and letter
    // boards, on the unit's group, their canvas textures refcounted and released on unload. Story-variant decor (a.when)
    // and image-pack art are not drawn here.
    if (typeof document !== 'undefined') {
      const c0 = built.cells[0], cardLook = c0?.lampDay !== undefined ? dayLampLook(look, c0.lampDay, c0) : look;   // cards take the first cell's lamps and daylight
      const cardTex: THREE.Texture[] = [];
      type CardE = { a: BuiltInterior['art'][number]; t: THREE.Texture; lit: boolean; at: { mat: THREE.MeshBasicNodeMaterial; uv: [number, number, number, number] } };
      const entries: CardE[] = [];
      // all of a unit's cards on one atlas page merge into ONE mesh (perf, 15x pass: 36 card draws from the street on High).
      // near: the near page's rects for the cards on it (Low, camera inside this unit), else every card on its normal page
      const meshCards = (near: Map<THREE.Texture, CardE['at']> | null) => {
        for (const o of [...group.children]) if (o.name === 'art_cards') { group.remove(o); (o as THREE.Mesh).geometry.dispose(); }
        const byKey = new Map<string, { mat: THREE.Material; lod?: 'near' | 'far'; when?: VariantWhen; pos: number[]; uv: number[]; nrm: number[]; col: number[] }>();
        for (const { a, t, at: at0 } of entries) {
          const at = near?.get(t) ?? at0;
          const dated = a.when && !a.when.lod ? a.when : undefined, key = `${at.mat.uuid}${a.when ? JSON.stringify(a.when) : ''}`; let acc = byKey.get(key); if (!acc) byKey.set(key, acc = { mat: at.mat, lod: a.when?.lod, when: dated, pos: [], uv: [], nrm: [], col: [] });
          cardVerts(a, at.uv, acc);
        }
        for (const acc of byKey.values()) {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3));
          g.computeBoundingSphere(); const me = new THREE.Mesh(g, acc.mat); me.name = 'art_cards'; me.onBeforeRender = atlasRenderer; me.userData.cardLook = cardLook; if (acc.lod) { me.userData.lod = acc.lod; me.visible = (acc.lod === 'near') === !!group.userData.goodsNear; } if (acc.when) { me.userData.when = acc.when; me.visible = this.variantOn(acc.when); } group.add(me);
        }
      };
      // Drawing the cards was most of an install (up to half a second for a pawnshop): a worker paints them (cardPainter.ts), a few asked for ahead
      // so that a nearer shop can cut in; here they are only copied to their page, for a few ms a frame in update(), in the slots' order.
      // The card meshes appear once every card is on the GPU.
      const picList = built.art.flatMap((a) => { const p = picOf(a); return p ? [{ a, p }] : []; }), picPages = new Set<string>();   // the owner's pictures hang there (below)
      const slots = built.art.filter((a) => !picOf(a)), got: (THREE.Texture | null | undefined)[] = []; let next = 0, asked = 0, gone = false;
      const ask = () => { const k = asked++; cardPainter().paint(slots[k], (t) => { if (gone) { if (t) cardPainter().release(t); return; } got[k] = t; if (t) cardTex.push(t); }); };
      this.cardJobs.set(id, (until) => {
        while (next < slots.length) {
          while (asked < slots.length && asked < next + 64) { ask(); if (performance.now() >= until) break; }
          const t = got[next]; if (t === undefined) return false; const a = slots[next++]; if (!t) continue;
          const lit = isLitSign(a.art), at = atlasCard(t, lit); if (!at) continue;   // one shared material per atlas page (perf 9.4 gate: no node setup per card)
          entries.push({ a, t, lit, at });
          if (performance.now() >= until) return false;
        }
        if (!atlasUploaded(cardTex)) return false;
        meshCards(null); group.userData.cardsReady = true; return true;
      });
      // the owner's pictures: their sheets load once the room stands (never before play); a sheet that fails brings its drawn cards
      if (picList.length) this.picWaits.set(id, () => {
        this.picWaits.delete(id); const q = this.opts.quality, load = (b: string) => loadTexture(cardRenderer()!, b, { quality: q as never, kind: 'color', fallbackExt: [] });
        for (const page of new Set(picList.map((e) => e.p.page))) {
          picPages.add(page); this.picLoads++;
          acquireSheet(page, load).then((mat) => {
            if (this.live.get(id)?.group !== group) return;
            const by = new Map<string, { when?: VariantWhen; pos: number[]; uv: number[]; nrm: number[]; col: number[] }>();
            for (const { a, p } of picList) if (p.page === page) { const k2 = a.when ? JSON.stringify(a.when) : ''; let acc = by.get(k2); if (!acc) by.set(k2, acc = { when: a.when, pos: [], uv: [], nrm: [], col: [] }); picVerts(a, p, acc, q !== 'low'); }
            for (const acc of by.values()) {
              const g = new THREE.BufferGeometry(); for (const [n, v, k2] of [['position', acc.pos, 3], ['uv', acc.uv, 2], ['normal', acc.nrm, 3], ['color', acc.col, 3]] as [string, number[], number][]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, k2));
              g.computeBoundingSphere(); const me = new THREE.Mesh(g, mat); me.name = 'art_pics'; me.userData.cardLook = cardLook; if (acc.when?.lod) { me.userData.lod = acc.when.lod; me.visible = (acc.when.lod === 'near') === !!group.userData.goodsNear; } else if (acc.when) { me.userData.when = acc.when; me.visible = this.variantOn(acc.when); } group.add(me);
            }
          }, (err) => {
            if (this.live.get(id)?.group !== group) return; console.warn(`[interiors] room pictures ${page}:`, err);
            for (const { a } of picList.filter((e) => e.p.page === page)) cardPainter().paint(a, (t) => { if (!t) return; if (gone) { cardPainter().release(t); return; } cardTex.push(t); const lit = isLitSign(a.art), at = atlasCard(t, lit); if (at) { entries.push({ a, t, lit, at }); meshCards(null); } });
          }).finally(() => { this.picLoads--; });
        }
      });
      // 9.5 near page (cardAtlas.ts): Low re-packs this unit's paper cards at full size while the camera is inside it
      // start: begin packing this unit's paper cards (time-sliced by nearAtlasStep in update); apply: re-mesh onto the near page
      // (or back onto the normal pages with null)
      group.userData.cardsNearStart = () => nearAtlasStart(entries.filter((e) => !e.lit).map((e) => e.t));
      group.userData.cardsNear = (m: Map<THREE.Texture, CardE['at']> | null) => meshCards(m);
      group.userData.cardsDispose = () => { gone = true; this.picWaits.delete(id); for (const pg of picPages) releaseSheet(pg); for (const e of entries) releaseAtlasCard(e.t); for (const t of cardTex) cardPainter().release(t); };
    }
    // window shafts (engine lightShaft via opts.shafts): in the unit frame, so the group's matrix carries them to the world
    const sh = this.opts.shafts, q = this.opts.quality as string;
    if (sh && built.shafts?.length && (q === 'high' || q === 'ultra')) {
      const disp: (() => void)[] = [];
      for (const s of built.shafts.slice(0, q === 'ultra' ? 12 : 6)) {
        const o = sh.make({ from: s.from, dir: s.dir, length: s.length, box: { w: s.box[0], h: s.box[1] }, color: s.color, density: s.density, sunGated: true, gate: sh.gate });
        o.mesh.traverse((c) => { c.userData.shared = true; }); group.add(o.mesh); disp.push(() => o.dispose());
      }
      group.userData.shaftsDispose = disp;
    }
    this.object.add(group); group.updateMatrixWorld(true);
    const L: Live = { id, unit: e.u, b: e.b, built, group, matrix: m, inv: m.clone().invert(), cells, doors, look, colliders: null, panes, requestedAt, readyAt: performance.now() };
    this.live.set(id, L);
    if (this.world) this.makeColliders(L, this.world, 4);
    for (const cb of this.onBuilt) cb(id, built);
    { const q = this.lateLm.get(id); if (q) { this.lateLm.delete(id); this.stats.lightmapJobs--; this.lateLightmap(id, q.lm, q.uv2, this.stats.lightmapMsAvg); } }
  }
  private unload(L: Live) {
    if (L.colliders && this.world) for (const c of L.colliders) this.world.removeCollider(c, false);
    for (const d of L.doors) if (d.collider && this.world) this.world.removeCollider(d.collider, false);
    freeLightmap(L.id);
    for (const d of (L.group.userData.lightPropsDispose as (() => void)[] | undefined) ?? []) d();
    for (const d of (L.group.userData.shaftsDispose as (() => void)[] | undefined) ?? []) d();
    if (this.nearId === L.id) { this.nearId = null; this.nearReady = false; nearAtlasEnd(); }
    this.cardJobs.delete(L.id); (L.group.userData.cardsDispose as (() => void) | undefined)?.();
    L.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); else if ((o as THREE.Mesh).isMesh && !o.userData.shared) (o as THREE.Mesh).geometry.dispose(); });
    // perf soak 3a883d02 (cell_stair +16.5 MB, never entered): drop the CPU arrays too, so an outside reference to the group,
    // a mesh or the built interior can't keep the vertex buffers alive (worker arrays on built.cells, never-drawn cells'
    // geometry that releaseOnDraw never emptied)
    L.group.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh || o.userData.shared || (o as THREE.InstancedMesh).isInstancedMesh) return; const g = me.geometry;
      for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) (a as { array: ArrayLike<number> }).array = EMPTY_F32;
      if (g.index) (g.index as { array: ArrayLike<number> }).array = EMPTY_U32; me.onAfterRender = THREE.Object3D.prototype.onAfterRender; });
    for (const c of L.built.cells) { const cc = c as unknown as { opaque?: unknown; glass?: unknown; sun?: unknown; irradiance?: unknown }; cc.opaque = undefined; cc.glass = undefined; cc.sun = undefined; cc.irradiance = undefined; }
    // perf (retainer from the soak snapshot): three's renderer keeps a RenderObject per drawn (mesh, lights) until the OBJECT
    // fires 'dispose' (geometry.dispose() doesn't drop it), and a drawn mesh's .parent held the whole unit group. Fire it on
    // every object of the unit, then detach them all
    const objs: THREE.Object3D[] = []; L.group.traverse((o) => { objs.push(o); });
    for (const o of objs) o.dispatchEvent({ type: 'dispose' } as never);
    for (const o of objs) if (o !== L.group) o.removeFromParent();
    L.group.clear(); L.cells.length = 0;
    this.object.remove(L.group);
    this.live.delete(L.id);
    for (const cb of this.onUnloaded) cb(L.id);
  }
  private insideBox(L: Live, p: { x: number; y: number; z: number }) {
    const v = new THREE.Vector3(p.x, p.y + 0.5, p.z).applyMatrix4(L.inv); const b = L.built.box;
    return v.x >= b[0] - 1 && v.x <= b[3] + 1 && v.z >= b[2] - 1 && v.z <= b[5] + 1 && v.y >= b[1] - 1 && v.y <= b[4] + 1;
  }

  // ------------------------------------------------------------------ physics
  /** Create an interior's colliders a few milliseconds at a time: walkable slabs (floors, stairs, ramps) first, then the
   *  rest, so the floor is there before the first frame and big interiors don't stall install (perf 10 Dec). */
  private makeColliders(L: Live, world: RAPIER.World, budgetMs: number): RAPIER.Collider[] {
    const out: RAPIER.Collider[] = L.colliders ?? (L.colliders = []);
    if (!L.colQueue) {
      const all = L.built.colliders.map((_, i) => i), flat = (i: number) => { const c = L.built.colliders[i]; return c.pitch || c.h[1] <= 0.12; };
      L.colQueue = [...all.filter(flat), ...all.filter((i) => !flat(i))].reverse();   // popped from the end: floors first
    }
    if (L.panes?.length) {
      const v = L.panes, p = new THREE.Vector3(); for (let k = 0; k < v.length; k += 3) p.fromArray(v, k).applyMatrix4(L.matrix).toArray(v, k);
      out.push(world.createCollider(RAPIER.ColliderDesc.trimesh(v, Uint32Array.from({ length: v.length / 3 }, (_, k) => k)).setCollisionGroups(GROUPS.glass)));
    }
    L.panes = undefined;
    const t0 = performance.now();
    while (L.colQueue.length && performance.now() - t0 < budgetMs) {
      const c = L.built.colliders[L.colQueue.pop()!];
      const { pos, quat } = this.worldBox(L, c.c, c.yaw, c.pitch ?? 0);
      const desc = RAPIER.ColliderDesc.cuboid(c.h[0], c.h[1], c.h[2]).setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setFriction(0.8);
      const col = world.createCollider(desc); (col as unknown as { userData?: unknown }).userData = { interior: L.id, cover: !!c.cover, breakable: c.breakable };
      out.push(col);
    }
    return out;
  }
  /** Local cuboid pose -> world, handling mirrored frames (cuboids are symmetric, so flip an axis). */
  private worldBox(L: Live, c: [number, number, number], yaw: number, pitch: number) {
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')).setPosition(c[0], c[1], c[2]);
    const w = L.matrix.clone().multiply(local);
    const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(); w.extractBasis(ax, ay, az);
    if (ax.clone().cross(ay).dot(az) < 0) az.negate();
    const rot = new THREE.Matrix4().makeBasis(ax.normalize(), ay.normalize(), az.normalize());
    const quat = new THREE.Quaternion().setFromRotationMatrix(rot);
    return { pos: new THREE.Vector3().setFromMatrixPosition(w), quat };
  }

  // ------------------------------------------------------------------ per-frame interior state
  private tickInterior(L: Live, dt: number, player: { x: number; y: number; z: number }) {
    // storefront LOD (15x pass): a unit's placed prop models draw only while the player is within PROP_NEAR (20 m) of its door (or
    // inside it); from the street beyond that the room's baked shell, cards and glass carry it. Hysteresis 2 m.
    { const dx = L.unit.ox + L.unit.ux * L.unit.door.t - player.x, dz = L.unit.oz + L.unit.uz * L.unit.door.t - player.z, d = Math.hypot(dx, dz);
      const was = L.group.userData.propsOn !== false, on = this.insideBox(L, player) || d < (was ? PROP_NEAR + 2 : PROP_NEAR);
      // shelf goods (sliceHero.ts): modelled while the player is inside or within ~5 m of the frontage, painted strips beyond
      const u = L.unit, ax = player.x - u.ox, az = player.z - u.oz, sf = Math.max(0, Math.min(u.w, ax * u.ux + az * u.uz)), df = Math.hypot(ax - u.ux * sf, az - u.uz * sf);
      const gw = !!L.group.userData.goodsNear, gn = this.insideBox(L, player) || df < (gw ? 6 : 5);
      if (gn !== gw) { L.group.userData.goodsNear = gn; for (const o of L.group.children) if (o.userData.lod) o.visible = (o.userData.lod === 'near') === gn; }
      if (on !== was || L.group.userData.propsDirty) { L.group.userData.propsOn = on; L.group.userData.propsDirty = false; L.group.traverse((o) => { if (o.userData.prop) o.visible = on; }); } }
    const pw = this.powerAt(L.b, L.unit);
    const open = L.id === this.openFor || isOpen(L.unit.hours, this.clockMin);
    const shop = !isCoreKind(L.unit.kind);
    const m = this.clockMin;
    const day = Math.max(0, Math.min(1, (Math.min(m - 5 * 60, 20 * 60 - m)) / 90)); // 0 night .. 1 day (dawn ~05-06:30, dusk ~18:30-20)
    // lamps: on while open (shops), always (cores); a dim night light in closed shops; brownout states
    // closed shops after dusk leave the window display lit (exteriors 5d / oversight: the night shopfront glows, goods in
    // silhouette; matches exteriors' far-bay shop glass at ~30%); by day a closed shop is just dark inside
    let lamp = shop ? (open ? 1 : day < 0.5 ? L.built.cells[0]?.lampShut ?? 0.35 : 0.12) : (m > 23 * 60 || m < 6 * 60 ? 0.75 : 1);
    if (pw === 'dim') lamp *= 0.45; else if (pw === 'off') lamp = 0;
    setDayLights(L.group.userData.dayLights, day);
    L.look.day = day; L.look.lampPower = lamp; L.look.flicker = pw === 'dim' ? 1 : 0;
    // window light: daylight (warm, low-key per STYLE_GUIDE) or night street light (sodium)
    windowLight(L.look.window, day, L.look.traced ??= isTraced(L.built.cells), pw === 'off' ? 0.35 : 1);
    L.look.ambient = 0.004 + day * 0.02;
    // direct sun for the window sun patches (kit/sun.ts): the game date and clock, into this interior's frame
    { const sp = sunPosition(worldClock.date, m), w = compassToWorld(sp.azimuth, sp.elevation, this.tmpSun).transformDirection(L.inv);
      (L.look.sun ??= new THREE.Vector4()).set(w.x, w.y, w.z, Math.max(0, Math.min(1, sp.elevation / 8))); }
    { const on = (L.look.sun?.w ?? 0) > 0; for (const sm of (L.group.userData.sunMeshes as THREE.Object3D[] | undefined) ?? []) sm.visible = on; }   // no sun: no patch draws
    // doors: open automatically for the player when unlocked; street doors also lock out of hours
    const pl = this.tmpPl.set(player.x, player.y, player.z).applyMatrix4(L.inv);
    for (const d of L.doors) {
      d.locked = (d.out.locked && !this.letsThrough(L, d.out, pl)) || (d.out.street && shop && !open);
      const hx = d.out.hinge[0] + Math.cos(d.out.yaw) * d.out.w / 2, hz = d.out.hinge[2] - Math.sin(d.out.yaw) * d.out.w / 2;
      // near: within 1.7 m of the leaf in plan, and the player's y (feet, capsule centre or eye) within 2.5 m of the sill
      const near = Math.hypot(pl.x - hx, pl.z - hz) < 1.7 && pl.y > d.out.hinge[1] - 1.0 && pl.y < d.out.hinge[1] + 2.5;
      const po = this.pendingOpen.get(d.out.id); if (po !== undefined) { d.forced = po; this.pendingOpen.delete(d.out.id); }
      const wasNear = d.near, wasTarget = d.target;
      d.near = near;
      d.target = (near || (d.forced ?? 0) > performance.now()) && !d.locked ? 1 : 0;
      if (this.onDoor.size && !/:street.*b$/.test(d.out.id)) {   // (the second leaf of a pair makes no sound of its own)
        const action = d.target !== wasTarget ? (d.target ? 'open' : 'close') : near && !wasNear && d.locked && d.open < 0.08 ? 'locked' : null;
        if (action) this.soundDoor(L, d.out, action, hx, hz, shop);
      }
      const prev = d.open;
      d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.4);
      if (d.open !== prev) d.obj.rotation.y = d.out.yaw + d.out.swing * easeDoor(d.open) * 1.7;
      // collider only while (nearly) closed
      if (this.world) {
        // a door the player is opening (target 1) loses its collider at once, not after the first 8% of the swing
        const shut = d.open < 0.08 && d.target === 0;
        if (shut && !d.collider) {
          const c: [number, number, number] = [hx, d.out.hinge[1] + d.out.h / 2, hz];
          const { pos, quat } = this.worldBox(L, c, d.out.yaw, 0);
          d.collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(d.out.w / 2, d.out.h / 2, 0.05).setTranslation(pos.x, pos.y, pos.z).setRotation(quat));
        } else if (!shut && d.collider) { this.world.removeCollider(d.collider, false); d.collider = null; }
      }
    }
  }
  private soundDoor(L: Live, o: DoorOut, action: DoorSound['action'], hx: number, hz: number, shop: boolean) {
    const at = new THREE.Vector3(hx, o.hinge[1] + o.h / 2, hz).applyMatrix4(L.matrix), k = L.unit.kind;
    const e: DoorSound = { action, at: { x: at.x, y: at.y, z: at.z }, material: o.street && o.glazed ? 'glass' : k === 'loft' || k === 'garage' || /basement|fire|gate|service/.test(o.id) ? 'metal' : 'wood',
      old: k === 'tenement' || k === 'sro' || /corwin|arden/.test(L.id), bell: o.street && shop && k !== 'hero' && k !== 'cinema_lobby' };
    for (const f of this.onDoor) f(e);
  }
  private frameYaw(L: Live) { return Math.atan2(-L.built.frame.nx, -L.built.frame.nz); }
  private toWorldHeading(L: Live, localYaw: number, _hy: number) {
    // local heading dir: (-sin y, -cos y) in local x/z -> world via u/n
    const lx = -Math.sin(localYaw), lz = -Math.cos(localYaw), f = L.built.frame;
    const wx = f.ux * lx + f.nx * lz, wz = f.uz * lx + f.nz * lz;
    return Math.atan2(-wx, -wz);
  }

  // ------------------------------------------------------------------ portal culling
  private cull(camera: THREE.Camera) {
    camera.updateMatrixWorld();
    const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const cam = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    let vis = 0, draws = 0, anyInsideHidesExterior = false;
    for (const L of this.live.values()) {
      const local = cam.clone().applyMatrix4(L.inv);
      const visible = new Set<number>();
      // a room may stand in another (Whitlock's office in the banking hall): from all he is in, or it was gone as soon as its door was out of the picture (M16)
      const start: number[] = [];
      for (const c of L.built.cells) { if (c.variant) continue; const b = c.box; if (local.x >= b[0] - 0.05 && local.x <= b[3] + 0.05 && local.y >= b[1] - 0.05 && local.y <= b[4] + 0.05 && local.z >= b[2] - 0.05 && local.z <= b[5] + 0.05) start.push(c.id); }
      // a yard or an alley is no room: only when he is in no closed cell (missions 1: locate.ts cameraCell)
      { const shut = start.filter((id) => !L.built.cells.find((c) => c.id === id)?.outdoor); if (shut.length) start.splice(0, start.length, ...shut); }
      const mvp = vp.clone().multiply(L.matrix);
      let streetVisible = false;
      const walk = (cell: number, rect: Rect, depth: number) => {
        visible.add(cell);
        if (depth > 8) return;
        for (const p of L.built.portals) {
          const other = p.a === cell ? p.b : p.b === cell ? p.a : -2;
          if (other === -2) continue;
          const r = portalRect(p.pts, mvp, local);
          if (!r) continue;
          const ir = intersect(rect, r); if (!ir) continue;
          if (other === -1) { streetVisible = true; continue; }
          if (visible.has(other) && depth > 0) continue;
          walk(other, ir, depth + 1);
        }
      };
      if (start.length) {
        for (const c of start) walk(c, { x0: -1, y0: -1, x1: 1, y1: 1 }, 0);
        if (!streetVisible) anyInsideHidesExterior = true;
      } else {
        // from outside: through street portals that face the camera
        for (const p of L.built.portals) {
          if (p.b !== -1) continue;
          const r = portalRect(p.pts, mvp, local); if (!r) continue;
          walk(p.a, r, 1);
        }
      }
      for (const c of L.cells) if (c.glass?.userData.sharedGlass) c.glass.visible = false;   // merged glass: on if any of its cells is
      const seenGlass = new Set<THREE.Object3D>();
      for (const c of L.cells) {
        const id = L.cells.indexOf(c), cb = L.built.cells[id];
        const on = cb.variant ? visible.has(cb.variant.of) && (cb.variant.when.lod ? (cb.variant.when.lod === 'near') === !!L.group.userData.goodsNear : this.variantOn(cb.variant.when)) : visible.has(id) || !!cb.outdoor;
        c.opaque.visible = on; c.visible = on;
        if (c.glass) { if (c.glass.userData.sharedGlass) { if (on) c.glass.visible = true; } else c.glass.visible = on; }
        if (on) { vis++; draws += 1; if (c.glass && !seenGlass.has(c.glass)) { seenGlass.add(c.glass); draws++; } }
      }
      for (const o of L.group.children) if (o.userData.when) o.visible = this.variantOn(o.userData.when as VariantWhen);   // dated cards
      const anyVis = visible.size > 0;
      const doorSeen = (d: LiveDoor) => d.out.street || !d.sides.length || d.sides.some((i) => visible.has(i) || !!L.built.cells[i]?.outdoor);   // a door shows with any room beside it (doorSides.ts)
      for (const d of L.doors) { d.obj.visible = anyVis && doorSeen(d); d.obj.children[0].visible = true; if (d.obj.visible) draws += d.obj.children.length; }
      for (const s of (L.group.userData.shutDoors as ShutDoors[] | undefined) ?? []) draws -= updateShutDoors(s);
    }
    this.exteriorHidden = anyInsideHidesExterior;
    this.stats.visibleCells = vis; this.stats.drawCalls = draws;
  }
}

// ---------------------------------------------------------------- helpers
interface Rect { x0: number; y0: number; x1: number; y1: number }
const intersect = (a: Rect, b: Rect): Rect | null => { const r = { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) }; return r.x0 < r.x1 && r.y0 < r.y1 ? r : null; };
const _v = new THREE.Vector4();
/** Screen-space (NDC) bounds of a portal, or null if it faces away / is off screen. Conservative near the camera. */
function portalRect(pts: [number, number, number][], mvp: THREE.Matrix4, camLocal: THREE.Vector3): Rect | null {
  // portal plane distance from the camera: if the camera is very close and within the portal extent, use full screen
  const [a, b, , d] = pts;
  const ex = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ey = new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
  const n = ex.clone().cross(ey).normalize();
  const rel = camLocal.clone().sub(new THREE.Vector3(a[0], a[1], a[2]));
  const dist = rel.dot(n);
  const u = rel.dot(ex) / ex.lengthSq(), v = rel.dot(ey) / ey.lengthSq();
  if (Math.abs(dist) < 0.6 && u > -0.3 && u < 1.3 && v > -0.3 && v < 1.3) return { x0: -1, y0: -1, x1: 1, y1: 1 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = 0;
  for (const p of pts) {
    _v.set(p[0], p[1], p[2], 1).applyMatrix4(mvp);
    if (_v.w < 0.05) { behind++; continue; }
    const sx = _v.x / _v.w, sy = _v.y / _v.w;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  if (behind === 4) return null;
  if (behind > 0) return { x0: -1, y0: -1, x1: 1, y1: 1 }; // straddles the camera plane: conservative
  return intersect({ x0, y0, x1, y1 }, { x0: -1, y0: -1, x1: 1, y1: 1 });
}
/**
 * Drop a mesh's CPU-side vertex arrays once the GPU has them (oversight 9 Dec, the heap step on Corwin's elevator ride):
 * on the mesh's first draw, cache its bounds, swap every attribute's array for an empty one (attribute.count keeps the
 * draw size; nothing updates these buffers again) and empty the BuiltInterior's copy too, so the typed arrays are
 * garbage. Meshes that are never drawn keep their arrays (they have not been uploaded). hold(): a predicate that keeps the
 * arrays a while longer (the prop models read the cell meshes while they load).
 */
function releaseOnDraw(mesh: THREE.Mesh, owner: { [k: string]: unknown } | null, key: string, hold: () => boolean) {
  const prev = mesh.onAfterRender;
  mesh.onAfterRender = function (this: THREE.Object3D, ...args: Parameters<THREE.Object3D["onAfterRender"]>) {
    prev.apply(this, args);
    if (hold()) return;
    mesh.onAfterRender = prev;
    queueMicrotask(() => {
      const g = mesh.geometry; g.computeBoundingSphere(); g.computeBoundingBox();
      for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) (a as { array: ArrayLike<number> }).array = EMPTY_F32;
      if (g.index) (g.index as { array: ArrayLike<number> }).array = EMPTY_U32;
      if (owner && owner[key]) owner[key] = { position: EMPTY_F32, normal: EMPTY_F32, color: EMPTY_F32, uv: EMPTY_F32, pat: EMPTY_F32, light: EMPTY_F32, index: EMPTY_U32 };
    });
  } as THREE.Object3D['onAfterRender'];
}
const EMPTY_F32 = new Float32Array(0), EMPTY_U32 = new Uint32Array(0);
/** chunk (i, j) as one number for the per-chunk maps (no string per lookup) */
const ckey = (i: number, j: number) => (i + 512) * 1024 + (j + 512);
function geom(m: MeshArrays, uv2 = false) {
  const g = new THREE.BufferGeometry();
  if (uv2) g.setAttribute('uv2', new THREE.BufferAttribute(m.uv2 ?? new Float32Array((m.position.length / 3) * 2).fill(-1), 2));
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m.color, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  g.setAttribute('pat', new THREE.BufferAttribute(m.pat, 4));
  g.setAttribute('light', new THREE.BufferAttribute(m.light, 4));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
/** The closed doors of one floor in one mesh: `all` = every door's triangles, `ranges` = each door's share of them */
interface ShutDoors { mesh: THREE.Mesh; doors: LiveDoor[]; all: Uint32Array | Uint16Array; ranges: [number, number][]; /** which doors were left out last time */ moving: string }
/** Doors standing shut leave their own mesh hidden and draw in the floor's mesh; returns how many draws that saves. */
function updateShutDoors(s: ShutDoors): number {
  let saved = 0, moving = ''; for (const d of s.doors) { if (d.open > 0) { moving += `${s.doors.indexOf(d)},`; continue; } if (d.obj.visible) saved++; d.obj.children[0].visible = false; }
  if (moving !== s.moving) { s.moving = moving; const ix = s.mesh.geometry.index!; let n = 0;
    s.doors.forEach((d, i) => { if (d.open > 0) return; const [a, c] = s.ranges[i]; (ix.array as Uint32Array).set(s.all.subarray(a, a + c), n); n += c; });
    ix.needsUpdate = true; s.mesh.geometry.setDrawRange(0, n); }
  s.mesh.visible = saved > 0; return Math.max(0, saved - 1);
}
/** Door meshes carry glazing tagged pat.x = -1: split into solid + glass. */
function splitDoor(m: MeshArrays): [MeshArrays, MeshArrays | null] {
  const nv = m.position.length / 3; const isG = new Uint8Array(nv); let any = false;
  for (let v = 0; v < nv; v++) if (m.pat[v * 4] < -0.5) { isG[v] = 1; any = true; }
  if (!any) return [m, null];
  const pick = (g: number): MeshArrays => {
    const map = new Int32Array(nv).fill(-1); let c = 0; for (let v = 0; v < nv; v++) if (isG[v] === g) map[v] = c++;
    const sub = (a: Float32Array, k: number) => { const r = new Float32Array(c * k); for (let v = 0; v < nv; v++) if (map[v] >= 0) for (let q = 0; q < k; q++) r[map[v] * k + q] = a[v * k + q]; return r; };
    const idx: number[] = []; for (let t = 0; t < m.index.length; t += 3) if (isG[m.index[t]] === g) idx.push(map[m.index[t]], map[m.index[t + 1]], map[m.index[t + 2]]);
    const pat = sub(m.pat, 4); for (let q = 0; q < pat.length; q += 4) if (pat[q] < 0) pat[q] = 0;
    return { position: sub(m.position, 3), normal: sub(m.normal, 3), color: sub(m.color, 3), uv: sub(m.uv, 2), pat, light: sub(m.light, 4), index: new Uint32Array(idx) };
  };
  return [pick(0), pick(1)];
}
const easeDoor = (t: number) => t * t * (3 - 2 * t);
