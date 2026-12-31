import { openShell } from './frontSolids';
import * as THREE from 'three/webgpu';
import type { ChunkRequest, ChunkResponse } from './chunkWorker';
import type { ChunkMeshes, MeshArrays } from './meshBuilder';
import type { QualitySettings } from '../engine/quality';
import { heightAt, terrainLoaded } from '../shared/terrain';
import { CHUNK_SIZE } from '../shared/geo';
import { createFacadeMaterial } from '../render/FacadeMaterial';
import { createGroundMaterial } from '../render/GroundMaterial';
import { DryGround } from '../render/dryGround';
import { additiveLight } from '../render/additive';
import { createStreetDecalMaterial } from '../render/streetDecals';
import type { Avoid, Dressing, DressStreet, Mark } from './streets/dressing';
import { dropCovers, setCovers } from './streets/covers';
import { loadReport } from '../engine/debug/LoadReport';
import { streetLightUniforms } from './StreetLights';
import { facadeUniforms } from '../render/FacadeMaterial';
import { powerAt } from './PowerGrid';
import { createPlugMaterial } from '../render/PlugMaterial';
import type { ExteriorHeroes } from './ExteriorHeroes';
import { uv, vec2, vec3, float, length, sub, smoothstep, fract, floor, vertexColor, positionWorld, abs, Discard, If, Fn } from 'three/tsl';
import { SLICE_SUBWAYS, STAIR } from './exteriors/props';
import { cutSheet, type GroundOpening } from './groundSink';

export interface WorldManifest {
  region: { minX: number; maxX: number; minZ: number; maxZ: number };
  chunkSize: number;
  gridRotationDeg: number;
  chunks: { i: number; j: number; key: string; bytes: number; buildings: number; maxHeight: number }[];
  spawn: { x: number; z: number; heading: number };
  /** name/short are display names from content/landmarks.json (never raw OSM names); id is the stable key. */
  heroes: { id: string; name: string; short: string; ids: number[]; x: number; z: number; height: number }[];
  attribution: string;
  stats: Record<string, number>;
}

/** curbstones and street decals draw this far from the camera (m to the chunk's edge): past it a cover is under a pixel tall */
const STREET_R = 90;

/** the parts of a tile's lod0 that belong to its houses, not to the street */
const OF_HOUSES = new Set(['buildings', 'detail', 'plugs', 'spill', 'marquee']);
type ChunkState = {
  key: string; cx: number; cz: number; info: WorldManifest['chunks'][number];
  status: 'idle' | 'loading' | 'ready';
  group?: THREE.Group; lod0?: THREE.Group; lod1?: THREE.Mesh; props?: THREE.Mesh; detail?: THREE.Mesh[]; street?: THREE.Mesh[];
  /** residential street windows in world coordinates [x, y, z, yaw, buildingId, floor]* (props.ts) */
  windows?: Float32Array;
  /** storefront plugs and each unit's quads (vertex starts) in them */
  plugs?: { hide: THREE.BufferAttribute; pos: THREE.BufferAttribute; orig: Float32Array; units: Map<string, number[]> };
  lod: -1 | 0 | 1;
  /** meshes whose CPU-side arrays are still held, waiting for the GPU upload (releaseUploaded) */
  holdCpu?: THREE.Mesh[];
  /** lod1 houses on lod0's ground (setLod) */ under?: boolean;
  /** lod0 meshes (and the physics parts) are resident; false = lod1 shell only (beyond fullRadius) */
  full?: boolean;
  /** a ready shell chunk re-requested from the worker to become full */
  upgrading?: boolean;
  /** stands as its plain shell although close, because a hero of its is not installed yet */
  heroWait?: boolean;
  /** exteriors heroes cut out of this chunk's lod0: it draws its (uncut) lod1 shell until they are installed */
  heroCut?: string[];
};

/** Attributes physics rebuilds chunk colliders from (Physics.build, on every return within its radius) */

function toGeometry(m: MeshArrays): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m.color, 3));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  if (m.uv) g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  if (m.facade) g.setAttribute('facade', new THREE.BufferAttribute(m.facade, 4));
  if (m.wallAO) g.setAttribute('wallAO', new THREE.BufferAttribute(m.wallAO, 2));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/**
 * Chunk streaming: a worker pool fetches + parses + meshes chunks; the main thread only
 * uploads buffers. Each chunk has LOD0 (buildings + ground) and LOD1 (tall shells only).
 * Visibility is chosen by XZ distance from the camera; frustum culling is per chunk mesh.
 */
export class World {
  readonly root = new THREE.Group();
  /** Chunk lifecycle hooks (physics colliders, later: props, audio emitters). */
  readonly onChunkReady = new Set<(c: { key: string; ox: number; oz: number; parts: THREE.BufferGeometry[] }) => void>();
  readonly onChunkUnload = new Set<(key: string) => void>();
  manifest!: WorldManifest;
  private chunks = new Map<string, ChunkState>();
  private workers: Worker[] = [];
  private busy: number[] = []; // jobs in flight per worker
  private static readonly IN_FLIGHT = 3;
  private queue: string[] = [];
  private pendingCount = 0;
  readonly buildingMat = createFacadeMaterial();
  readonly groundMat: ReturnType<typeof createGroundMaterial>;
  /** the same without rain in its shader, and which of the two is out (weather) */
  readonly groundDry: ReturnType<typeof createGroundMaterial>; readonly ground: DryGround;
  /** covers, patches, cellar doors: everything flat that lies on the ground (world/streets/dressing.ts) */
  readonly streetDecalMat: ReturnType<typeof createStreetDecalMaterial>;
  /** Curbstones and street decals, from now on for every chunk. Call before the first update. */
  dressStreets(streets: DressStreet[], avoid: Avoid[], marks: Mark[] = []) { for (const w of this.workers) w.postMessage({ dress: { streets, avoid, marks } }); }
  readonly propMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05 });
  /** Storefront spill on the sidewalk: additive, warm, radial falloff from the door; on with the street lights. */
  readonly spillMat = (() => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); additiveLight(m);
    const d = length(sub(uv(), vec2(0.5, 0.0)).mul(vec2(1.0, 0.85)));
    m.colorNode = vertexColor().mul(float(1).sub(smoothstep(0.0, 0.9, d)).pow(1.6)).mul(streetLightUniforms.lightsOn).mul(powerAt()).mul(0.55);
    return m;
  })();
  /** Marquee bulb bands: rows of round bulbs on a dark band, a slow chase; faint by day, bright at night. */
  readonly marqueeMat = (() => {
    const m = new THREE.MeshBasicNodeMaterial();
    const g = uv().mul(vec2(36, 5));
    const cell = fract(g).sub(0.5), bulb = float(1).sub(smoothstep(0.18, 0.3, length(cell)));
    const chase = smoothstep(0.55, 1.0, fract(floor(g.x).mul(0.25).sub(facadeUniforms.time.mul(1.2))));
    const on = streetLightUniforms.lightsOn.mul(0.85).add(0.15).mul(powerAt());
    m.colorNode = vec3(0.06, 0.05, 0.04).add(vertexColor().mul(bulb).mul(on).mul(float(1.4).add(chase.mul(1.2))));
    return m;
  })();
  /** Exteriors hero-block hook (ExteriorHeroes, set before the first update): chunks cut the heroes' shells out. */
  heroes: ExteriorHeroes | null = null;
  /** x0, x1, z0, z1: where a front opens the house at the ground; the shell's walls inside stop nobody (frontSolids) */
  frontOpen: [number, number, number, number][] = [];
  /** Interiors hookup: cut facades at doors and storefronts (set before the first update). */
  interiorCuts = false;
  readonly plugMat = createPlugMaterial();
  /** Units whose interior is streamed in: their plugs are hidden (kept across chunk reloads). */
  private liveUnits = new Set<string>();
  private unitChunk = new Map<string, string>();
  /** Interiors' runtime reports a unit built (live) or unloaded. */
  setInteriorLive(id: string, live: boolean) {
    if (live) this.liveUnits.add(id); else this.liveUnits.delete(id);
    const key = this.unitChunk.get(id); const c = key ? this.chunks.get(key) : undefined;
    if (c?.plugs) this.applyPlug(c.plugs, id, live);
  }
  /** Hidden plugs are collapsed to zero area (not only discarded in the colour pass): a depth/normal prepass or
   *  shadow pass with an override material ignores the discard and z-fought the live interior into a speckle. */
  private applyPlug(pl: NonNullable<ChunkState['plugs']>, id: string, live: boolean) {
    const a = pl.hide.array as Float32Array, P = pl.pos.array as Float32Array;
    for (const v0 of pl.units.get(id) ?? []) {
      a.fill(live ? 1 : 0, v0, v0 + 4);
      for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) P[(v0 + k) * 3 + c] = live ? pl.orig[v0 * 3 + c] : pl.orig[(v0 + k) * 3 + c];
    }
    pl.hide.needsUpdate = true; pl.pos.needsUpdate = true;
  }
  /** Debug/bench: mesh names to hide in every chunk ('buildings' | 'ground' | 'props' | 'lod1'). */
  readonly debugHide = new Set<string>();
  stats = { ready: 0, lod0: 0, lod1: 0, loading: 0, parseMsTotal: 0, failed: 0, cpuFreedMB: 0, cpuUploadedMB: 0, full: 0, upgrades: 0, downgrades: 0 };
  /**
   * Memory (oversight batch 8: 546 MB of typed arrays at minute 1 on Low, ~330 MB of it lod0 meshes of chunks in the
   * lod1 ring that never draw lod0). A chunk keeps its lod0 meshes only within fullRadius (at least lod0Radius; the
   * host raises it to the physics collider radius); beyond fullRadius + FULL_HYST it drops back to the lod1 shell and
   * is re-requested from the worker when the camera comes back.
   */
  fullRadius = 0;
  private static FULL_HYST = 150;
  private lastCam = new THREE.Vector3(1e9, 0, 1e9);

  constructor(private quality: QualitySettings, private base = import.meta.env.BASE_URL + 'data/') {
    this.root.name = 'world';
    this.groundMat = createGroundMaterial(quality.name === 'low'); this.groundDry = createGroundMaterial(quality.name === 'low', { water: false, detail: this.groundMat.detail }); this.ground = new DryGround(this.groundDry, this.groundMat, new URLSearchParams(location.search).get('dryground') !== '0'); this.streetDecalMat = createStreetDecalMaterial(this.groundMat.detail);
  }

  async load() {
    const below = fetch(this.base + 'interiors/below.json').then((q) => (q.ok ? q.json() : null)).then((d: { cutouts?: GroundOpening[] } | null) => d?.cutouts ?? []).catch(() => [] as GroundOpening[]);
    const r = await fetch(this.base + 'world.json');
    this.manifest = await r.json();
    const S = this.manifest.chunkSize;
    for (const c of this.manifest.chunks) {
      this.chunks.set(c.key, { key: c.key, cx: (c.i + 0.5) * S, cz: (c.j + 0.5) * S, info: c, status: 'idle', lod: -1 });
    }
    const n = Math.max(1, Math.min(this.quality.maxWorkers, (navigator.hardwareConcurrency || 4) - 1));
    for (let k = 0; k < n; k++) {
      const w = new Worker(new URL('./chunkWorker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (ev: MessageEvent<ChunkResponse>) => this.onWorker(k, ev.data);
      this.workers.push(w); this.busy.push(0);
    }
    this.root.add(this.buildTerrainBase(await below));
  }

  /**
   * Terrain base: a coarse heightfield under the whole city and 3 km beyond (heights clamp at the
   * data edge), a little below road level. Hides any gap at the modelled-region edge and reads as
   * distant ground; a huge flat plane catches the rest of the horizon.
   */
  private buildTerrainBase(holes: GroundOpening[] = []): THREE.Object3D {
    const g = new THREE.Group(); g.name = 'terrainBase';
    const R = this.manifest.region, pad = 3000, step = terrainLoaded() ? 40 : 1000;
    const x0 = R.minX - pad, z0 = R.minZ - pad, nx = Math.ceil((R.maxX - R.minX + 2 * pad) / step), nz = Math.ceil((R.maxZ - R.minZ + 2 * pad) / step);
    const geo = new THREE.PlaneGeometry(nx * step, nz * step, nx, nz).rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) + x0 + (nx * step) / 2, z = pos.getZ(k) + z0 + (nz * step) / 2;
      pos.setXYZ(k, x, heightAt(x, z) - 0.35, z);
    }
    // and none over the stairs, ramps and sunken halls inside buildings: it hid Delphine up to the hair on the way down to Herald Square station (M23)
    if (holes.length) { const cut = cutSheet(pos.array, geo.index!.array, holes); geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo.setAttribute('position', new THREE.BufferAttribute(cut.position, 3)); geo.setIndex(new THREE.BufferAttribute(cut.index, 1)); }
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 1 });
    // the BMT stair wells (exteriors 7b) go down through it: no base under their rects, or it lids the stairs at -0.35
    const baseMat = new THREE.MeshStandardNodeMaterial({ color: 0x1a1816, roughness: 1 });
    baseMat.colorNode = Fn(() => {
      for (const [sx, sz, yaw] of SLICE_SUBWAYS) {
        const dx = positionWorld.x.sub(sx), dz = positionWorld.z.sub(sz), c = Math.cos(yaw), s = Math.sin(yaw);
        const lx = dx.mul(c).sub(dz.mul(s)), lz = dx.mul(s).add(dz.mul(c));
        If(abs(lx).lessThan(STAIR.width / 2).and(abs(lz).lessThan(STAIR.length / 2)), () => { Discard(); });
      }
      const k = new THREE.Color(0x1a1816); // linear, as `color` would be
      return vec3(k.r, k.g, k.b);
    })();
    g.add(new THREE.Mesh(geo, baseMat));
    const far = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), mat);
    far.position.y = -12; far.name = 'farGround';
    g.add(far);
    return g;
  }

  /** Called every frame (cheap): decide desired LOD per chunk, enqueue loads, swap visibility. */
  /** `eye`: the camera itself, where camPos is the player's */
  update(camPos: THREE.Vector3, eye?: THREE.Camera) {
    const { lod0Radius, lod1Radius } = this.quality;
    const S = this.manifest.chunkSize;
    const want: { key: string; d: number }[] = [], upgrade: { key: string; d: number }[] = [];
    const fullR = Math.max(lod0Radius, this.fullRadius);
    this.lastCam.copy(camPos);
    let lod0 = 0, lod1 = 0;
    for (const c of this.chunks.values()) {
      const dx = Math.max(Math.abs(camPos.x - c.cx) - S / 2, 0);
      const dz = Math.max(Math.abs(camPos.z - c.cz) - S / 2, 0);
      const d = Math.hypot(dx, dz);
      const target: -1 | 0 | 1 = d <= lod0Radius ? 0 : d <= lod1Radius ? 1 : -1;
      if (target !== -1 && c.status === 'idle') want.push({ key: c.key, d });
      if (c.status === 'ready') {
        if (target === -1 && d > lod1Radius * 1.25) { this.unload(c); continue; }
        if (!c.full && !c.upgrading && d <= fullR + World.FULL_HYST / 2) { c.upgrading = true; upgrade.push({ key: c.key, d }); }
        else if (c.full && d > fullR + World.FULL_HYST) this.toShell(c);
        // a chunk whose lod0 has heroes cut out keeps its lod1 shell (the building whole) until they are installed: no hole
        // while a hero's textures load (25-60 s at boot on the flatiron board), none at all if one fails
        const heroWait = target === 0 && !!c.heroCut?.length && !!this.heroes && c.heroCut.some((id) => !this.heroes!.heroIds.has(id));
        c.heroWait = heroWait; this.setLod(c, c.full ? (heroWait ? 1 : target) : target === 0 ? 1 : target, !!c.full && heroWait);
        if (c.props) c.props.visible = d <= this.quality.propsRadius;
        if (c.street) for (const m of c.street) m.visible = d <= STREET_R && !this.debugHide.has(m.name);
        if (c.detail) for (let q = 0; q < 4; q++) { // quadrant boxes: 100 m, centred +-50 m from the chunk centre
          const qx = c.cx + (q & 1 ? 50 : -50), qz = c.cz + (q & 2 ? 50 : -50);
          const qd = Math.hypot(Math.max(Math.abs(camPos.x - qx) - 50, 0), Math.max(Math.abs(camPos.z - qz) - 50, 0));
          c.detail[q].visible = qd <= this.quality.detailRadius && !c.under && !this.debugHide.has('props');
        }
        if (this.debugHide.size && c.group) c.group.traverse((o) => { if (this.debugHide.has(o.name)) o.visible = false; else if (o.name === 'buildings' || o.name === 'ground') o.visible = true; });
        if (this.debugHide.has('lod1') && c.lod1) c.lod1.visible = false;
        if (c.lod === 0) lod0++; else if (c.lod === 1) lod1++;
      }
    }
    const near = (key: string) => this.chunks.get(key)?.lod === 0; this.heroes?.update(near, camPos, eye);
    // the last hero a block waited for is in: its shell goes in this same picture, not in the next with both of them drawn
    if (this.heroes) { let swapped = false; for (const c of this.chunks.values()) if (c.heroWait && c.full && c.heroCut!.every((id) => this.heroes!.heroIds.has(id))) { c.heroWait = false; this.setLod(c, 0); swapped = true; } if (swapped) this.heroes.update(near, camPos, eye); }
    want.sort((a, b) => a.d - b.d);
    for (const w of want) { const c = this.chunks.get(w.key)!; c.status = 'loading'; this.queue.push(w.key); }
    upgrade.sort((a, b) => a.d - b.d);
    for (const w of upgrade) this.queue.unshift(w.key); // nearest shells first, ahead of new far shells
    let full = 0; for (const c of this.chunks.values()) if (c.full) full++; this.stats.full = full;
    this.pump();
    this.stats.lod0 = lod0; this.stats.lod1 = lod1;
    this.stats.loading = this.queue.length + this.pendingCount;
  }

  /** Undo debugHide: show chunk meshes again and let setLod re-apply LOD visibility next update. */
  clearDebugHide() {
    this.debugHide.clear();
    for (const c of this.chunks.values()) {
      if (!c.group) continue;
      c.group.traverse((o) => { if (o.name === 'buildings' || o.name === 'ground') o.visible = true; });
      c.lod = -1 as -1 | 0 | 1; c.under = false; if (c.lod0) c.lod0.visible = false; if (c.lod1) c.lod1.visible = false;
    }
  }

  /** What is drawn of the city within r of (x, z): changes when a chunk there streams, changes detail or gets its hero building */
  stamp(x: number, z: number, r: number): string {
    const S = this.manifest.chunkSize; let k = '';
    for (const c of this.chunks.values()) if (Math.abs(x - c.cx) < S / 2 + r && Math.abs(z - c.cz) < S / 2 + r) k += `${c.key}${c.status === 'ready' ? c.lod : '-'}${c.full ? 'f' : ''}${c.heroCut?.filter((id) => this.heroes?.heroIds.has(id)).length ?? ''};`;
    return k;
  }

  /** True once every chunk the current camera wants is resident. */
  get idle() { return this.queue.length === 0 && this.pendingCount === 0; }

  /** Chunks whose box lies within r of (x,z): how many exist and how many are resident. Gates the title
   *  and the first view on the NEAR city only; everything else keeps streaming behind play. */
  progressNear(x: number, z: number, r: number): { ready: number; total: number } {
    const S = this.manifest.chunkSize; let ready = 0, total = 0;
    for (const c of this.chunks.values()) {
      const dx = Math.max(Math.abs(x - c.cx) - S / 2, 0), dz = Math.max(Math.abs(z - c.cz) - S / 2, 0);
      if (Math.hypot(dx, dz) > r) continue;
      total++; if (c.status === 'ready') ready++;
    }
    return { ready, total };
  }

  /** What within r of (x,z) still shows a plain shell in place of what is wanted: 'a block' whose full version is on its way, and heroes by id that
   *  are being built or wait for their programs. A shell counts as drawn, so a gate that asks only about drawn meshes lets it through. */
  shellsNear(x: number, z: number, r: number, /** only blocks this view can show */ view?: THREE.Frustum): string[] {
    const S = this.manifest.chunkSize, box = new THREE.Box3(), out = new Set<string>();
    for (const c of this.chunks.values()) {
      if (c.status !== 'ready' || Math.hypot(Math.max(Math.abs(x - c.cx) - S / 2, 0), Math.max(Math.abs(z - c.cz) - S / 2, 0)) > r) continue;
      if (view && !view.intersectsBox(box.set(new THREE.Vector3(c.cx - S / 2, -20, c.cz - S / 2), new THREE.Vector3(c.cx + S / 2, 450, c.cz + S / 2)))) continue;
      if (c.upgrading && !c.full) out.add('a block');
      if (c.heroWait && c.full && this.heroes) for (const id of c.heroCut ?? []) if (!this.heroes.heroIds.has(id)) out.add(id);
    }
    return [...out];
  }

  private pump() {
    for (let round = 0; round < World.IN_FLIGHT; round++) for (let k = 0; k < this.workers.length && this.queue.length; k++) {
      if (this.busy[k] > round) continue;
      const key = this.queue.shift()!;
      this.busy[k]++; this.pendingCount++;
      const c = this.chunks.get(key)!;
      const req: ChunkRequest = { key, url: new URL(`${this.base}chunks/${key}.bin`, location.href).href, terrainUrl: new URL(`${this.base}terrain.bin`, location.href).href, chunkSize: this.manifest.chunkSize, i: c.info.i, j: c.info.j, interiorsUrl: this.interiorCuts ? new URL(`${this.base}interiors/index.json`, location.href).href : undefined, heroCuts: this.heroes?.cuts };
      this.workers[k].postMessage(req);
    }
  }

  private onWorker(k: number, msg: ChunkResponse) {
    this.busy[k] = Math.max(0, this.busy[k] - 1); this.pendingCount = Math.max(0, this.pendingCount - 1);
    if (!msg.ok) { console.warn('chunk failed', msg.key, msg.error); this.stats.failed++; const c = this.chunks.get(msg.key); if (c?.upgrading) c.upgrading = false; else if (c) c.status = 'idle'; this.pump(); return; }
    this.stats.parseMsTotal += msg.parseMs;
    const t0 = performance.now();
    this.install(msg.mesh, msg.heroes, msg.heroShell, msg.dressing);
    loadReport.chunkReady(msg.parseMs, performance.now() - t0);
    this.pump();
  }

  /**
   * Sim's window points (accepted 2026-12-03): open windows on residential street facades, floors 2-5, at the sill,
   * on the same grid the facade shader draws (AC-filled windows excluded). Loaded chunks only (the LOD0 ring around
   * the camera). `yaw` faces out of the window, in the sim's convention: forward = (-sin yaw, -cos yaw).
   */
  windowsNear(x: number, z: number, r: number): { x: number; y: number; z: number; yaw: number; buildingId: number; floor: number }[] {
    const out: { x: number; y: number; z: number; yaw: number; buildingId: number; floor: number }[] = [];
    const r2 = r * r, S = CHUNK_SIZE;
    for (const c of this.chunks.values()) {
      const w = c.windows; if (!w || Math.abs(c.cx - x) > S / 2 + r || Math.abs(c.cz - z) > S / 2 + r) continue;
      for (let k = 0; k < w.length; k += 6) if ((w[k] - x) ** 2 + (w[k + 2] - z) ** 2 <= r2) out.push({ x: w[k], y: w[k + 1], z: w[k + 2], yaw: w[k + 3], buildingId: w[k + 4], floor: w[k + 5] });
    }
    return out;
  }

  private install(m: ChunkMeshes, heroes?: string[], heroShell?: { position: Float32Array; index: Uint32Array } | null, dressing?: Dressing | null) {
    const c = this.chunks.get(m.key);
    if (!c) return;
    const upgrading = !!c.upgrading && c.status === 'ready';
    if (c.status !== 'loading' && !upgrading) return;
    c.upgrading = false;
    // full (lod0 resident) only near the camera; a far chunk keeps the lod1 shell and drops the rest of the message
    const S = this.manifest.chunkSize, dc = Math.hypot(Math.max(Math.abs(this.lastCam.x - c.cx) - S / 2, 0), Math.max(Math.abs(this.lastCam.z - c.cz) - S / 2, 0));
    const fullR = Math.max(this.quality.lod0Radius, this.fullRadius);
    if (!upgrading && dc > fullR + World.FULL_HYST / 2) { this.installShell(c, m); return; }
    if (upgrading) { if (dc > fullR + World.FULL_HYST) return; this.dropGroup(c); this.stats.upgrades++; }
    const group = new THREE.Group(); group.name = `chunk_${m.key}`;
    group.position.set(c.cx, 0, c.cz);
    const lod0 = new THREE.Group();
    const b = new THREE.Mesh(toGeometry(m.buildings), this.buildingMat); b.name = 'buildings';
    const g = new THREE.Mesh(toGeometry(m.ground), this.ground.now); g.name = 'ground';
    b.userData.linkPriority = g.userData.linkPriority = 0.5; // the city before anything standing in it (asyncLinks)
    b.castShadow = b.receiveShadow = true; g.receiveShadow = true;
    const pr = new THREE.Mesh(toGeometry(m.props), this.propMat); pr.name = 'props'; pr.castShadow = true; pr.receiveShadow = true;
    const detail = m.detail.map((d) => { const dm = new THREE.Mesh(toGeometry(d), this.propMat); dm.name = 'detail'; dm.castShadow = true; dm.receiveShadow = true; return dm; });
    const lights: THREE.Mesh[] = [];
    if (m.spill.index.length) { const sm = new THREE.Mesh(toGeometry(m.spill), this.spillMat); sm.name = 'spill'; sm.renderOrder = 2; lights.push(sm); }
    if (m.marquee.index.length) { const mm = new THREE.Mesh(toGeometry(m.marquee), this.marqueeMat); mm.name = 'marquee'; lights.push(mm); }
    const street: THREE.Mesh[] = [];
    if (dressing) setCovers(m.key, dressing.covers);
    if (dressing) for (const [name, mat, a] of [['curbs', this.ground.now, { position: dressing.curb.position, normal: dressing.curb.normal, facade: dressing.curb.facade!, index: dressing.curb.index }], ['streetDecals', this.streetDecalMat, dressing.decals]] as [string, THREE.Material, Record<string, Float32Array | Uint32Array>][]) {
      if (!a.index.length) continue;
      const sg = new THREE.BufferGeometry(); for (const k of Object.keys(a)) if (k !== 'index') sg.setAttribute(k, new THREE.BufferAttribute(a[k], k === 'uv' ? 2 : k === 'facade' || k === 'decal' ? 4 : 3));
      sg.setIndex(new THREE.BufferAttribute(a.index, 1)); sg.computeBoundingSphere(); sg.computeBoundingBox();
      const sm = new THREE.Mesh(sg, mat); sm.name = name; sm.receiveShadow = true; if (name === 'streetDecals') sm.renderOrder = 1; street.push(sm);
    }
    let plugs: ChunkState['plugs'];
    if (m.plugs.index.length) {
      const pg = toGeometry(m.plugs);
      const hide = new THREE.BufferAttribute(new Float32Array(m.plugs.position.length / 3), 1); // not DynamicDrawUsage: three then re-sends it at every draw (318 KB a frame); applyPlug sets needsUpdate
      pg.setAttribute('plugHide', hide);
      const pm = new THREE.Mesh(pg, this.plugMat); pm.name = 'plugs'; pm.receiveShadow = true;
      const units = new Map<string, number[]>();
      for (const u of m.plugUnits) { (units.get(u.id) ?? units.set(u.id, []).get(u.id)!).push(u.v0); this.unitChunk.set(u.id, m.key); }
      const pos = pg.getAttribute('position') as THREE.BufferAttribute;
      plugs = { hide, pos, orig: (pos.array as Float32Array).slice(), units };
      for (const id of units.keys()) if (this.liveUnits.has(id)) this.applyPlug(plugs, id, true);
      lights.push(pm);
    }
    lod0.add(b, g, pr, ...detail, ...lights, ...street);
    const lod1 = new THREE.Mesh(toGeometry(m.buildingsLod1), this.buildingMat); lod1.name = 'lod1';
    group.add(lod0, lod1);
    lod0.visible = false; lod1.visible = false;
    const win = m.windows; for (let k = 0; k < win.length; k += 6) { win[k] += c.cx; win[k + 2] += c.cz; }
    Object.assign(c, { group, lod0, lod1, props: pr, detail, street, plugs, windows: win, status: 'ready', lod: -1, full: true, holdCpu: [b, g, pr, ...detail, ...lights.filter((l) => l.name !== 'plugs'), ...street, lod1] });
    group.userData = { chunk: m.key, stats: m.stats };
    this.root.add(group);
    if (!upgrading) this.stats.ready++;
    // exteriors heroes: their shells were cut from the drawn meshes; physics keeps colliding with them (never drawn)
    const parts = [b.geometry, g.geometry, pr.geometry];
    if (heroShell && this.frontOpen.length) heroShell.index = openShell(heroShell.position, heroShell.index, this.frontOpen, (m.i + 0.5) * this.manifest.chunkSize, (m.j + 0.5) * this.manifest.chunkSize);
    if (heroShell?.index.length) { const hs = new THREE.BufferGeometry(); hs.setAttribute('position', new THREE.BufferAttribute(heroShell.position, 3)); hs.setIndex(new THREE.BufferAttribute(heroShell.index, 1)); parts.push(hs); }
    c.heroCut = heroes?.length && this.heroes ? heroes.slice() : undefined;
    if (heroes?.length) this.heroes?.chunkFull(m.key, heroes);
    for (const cb of this.onChunkReady) cb({ key: m.key, ox: c.cx, oz: c.cz, parts }); // detail props get no colliders (AC units, fire escapes)
  }

  /**
   * Memory (oversight batch 8, heap snapshot at minute 1 on Low: 546 MB of typed-array backing stores, ~370 MB of it
   * chunk vertex arrays three.js keeps after upload). Once every attribute of a chunk mesh is on the GPU, swap its
   * CPU array for an empty one of the same type (count, itemSize and the vertex format stay; bounds are computed
   * first so culling never reads them again). The parts physics builds colliders from keep position and index.
   * Plugs are dynamic (storefront cut-outs rewrite their positions) and are never released.
   */
  /** The renderer's attribute store, for chunk meshes no draw uploads: hidden lod (a near chunk's lod1, a far chunk's
   *  lod0) and attributes the material never reads. Without it their CPU arrays stayed held until unload (perf
   *  2026-12-10: world/chunk# 80.6 MB retained on Low). destroy frees a buffer no draw registered with three's geometry
   *  bookkeeping (Geometries only frees what it saw drawn). */
  gpu?: { upload(a: THREE.BufferAttribute, index: boolean): void; destroy(a: THREE.BufferAttribute): void };
  private disposeGeo(g: THREE.BufferGeometry) {
    if (this.gpu) { for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) this.gpu.destroy(a); if (g.index) this.gpu.destroy(g.index); }
    g.userData.disposedByWorld = true; // heapSnap MESHQ: tells a disposed chunk geometry from one never disposed
    g.dispose();
  }

  /** A chunk mesh leaving for good: its geometry, then a 'dispose' event on the mesh itself. three's RenderObject only
   *  resets on a geometry dispose; it is freed on the object's (or material's) dispose, and until then the scene's
   *  LightsNode 'dispose' listener holds it and the mesh (PERF heap 2026-12-10: detached ground 39 RO, plugs 30 RO). */
  private disposeMesh(m: THREE.Mesh) {
    this.disposeGeo(m.geometry);
    (m as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' });
  }

  releaseUploaded(isUploaded: (a: THREE.BufferAttribute) => boolean, uploadBudget = 4 << 20) {
    let freed = 0, uploaded = 0;
    for (const c of this.chunks.values()) {
      if (!c.holdCpu?.length) continue;
      const physicsParts = new Set<THREE.BufferGeometry>([c.lod0!.getObjectByName('buildings'), c.lod0!.getObjectByName('ground'), c.props].map((m) => (m as THREE.Mesh | undefined)?.geometry).filter(Boolean) as THREE.BufferGeometry[]);
      c.holdCpu = c.holdCpu.filter((m) => {
        const g = m.geometry, attrs = Object.values(g.attributes) as THREE.BufferAttribute[];
        // physics builds its compact collision copy from these (Physics.compact, within pump's budget); until it has, the
        // whole mesh waits here (perf P0 2026-12-10: the kept position + index arrays were 28-39 MB on Low)
        if (physicsParts.has(g) && !g.userData.physicsCopied) return true;
        if (!attrs.every(isUploaded) || (g.index && !isUploaded(g.index))) {
          // not drawn (a hidden lod, or an attribute the material never reads): upload it ourselves, a few MB a second
          if (!this.gpu || uploaded >= uploadBudget) return true;
          for (const a of attrs) if (!isUploaded(a)) { this.gpu.upload(a, false); uploaded += a.array.byteLength; }
          if (g.index && !isUploaded(g.index)) { this.gpu.upload(g.index, true); uploaded += g.index.array.byteLength; }
        }
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (!g.boundingBox) g.computeBoundingBox();
        for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) {
          freed += a.array.byteLength; a.array = new (a.array.constructor as Float32ArrayConstructor)(0);
        }
        if (g.index) { freed += g.index.array.byteLength; g.index.array = new (g.index.array.constructor as Uint32ArrayConstructor)(0); }
        return false;
      });
    }
    this.stats.cpuFreedMB += freed / 1048576; this.stats.cpuUploadedMB += uploaded / 1048576;
    return freed;
  }

  /** A far chunk: the lod1 shell only (no lod0 meshes, no physics parts, no plugs). */
  private installShell(c: ChunkState, m: ChunkMeshes) {
    const group = new THREE.Group(); group.name = `chunk_${m.key}`;
    group.position.set(c.cx, 0, c.cz);
    const lod0 = new THREE.Group();
    const lod1 = new THREE.Mesh(toGeometry(m.buildingsLod1), this.buildingMat); lod1.name = 'lod1';
    group.add(lod0, lod1); lod0.visible = false; lod1.visible = false;
    const win = m.windows; for (let k = 0; k < win.length; k += 6) { win[k] += c.cx; win[k + 2] += c.cz; }
    Object.assign(c, { group, lod0, lod1, props: undefined, detail: undefined, street: undefined, plugs: undefined, windows: win, status: 'ready', lod: -1, full: false, holdCpu: [lod1] });
    group.userData = { chunk: m.key, stats: m.stats };
    this.root.add(group);
    this.stats.ready++;
  }

  /** Full → shell: free the lod0 meshes and the physics parts; the lod1 shell stays drawn. */
  private toShell(c: ChunkState) {
    if (!c.lod0) return;
    c.lod0.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.disposeMesh(o as THREE.Mesh); });
    c.lod0.clear();
    for (const [id, k] of this.unitChunk) if (k === c.key) this.unitChunk.delete(id);
    Object.assign(c, { props: undefined, detail: undefined, street: undefined, plugs: undefined, full: false, lod: -1, under: false, heroCut: undefined });
    if (c.holdCpu) c.holdCpu = c.holdCpu.filter((m) => m === c.lod1);
    this.stats.downgrades++;
    this.heroes?.chunkGone(c.key);
    for (const cb of this.onChunkUnload) cb(c.key); // physics drops the chunk's collider source
  }

  /** Before an upgrade re-installs the chunk: remove the old shell group (its lod1 is rebuilt from the message). */
  private dropGroup(c: ChunkState) {
    if (!c.group) return;
    c.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.disposeMesh(o as THREE.Mesh); });
    this.root.remove(c.group);
    for (const cb of this.onChunkUnload) cb(c.key);
  }

  /** `under`: the houses still stand as plain shells (they wait for their fronts), but the ground, curbs, markings and street props are the real ones.
   *  The shell has no ground of its own: a tile that waited was a black street with people on it (WebGPU High, New Game, 24 Dec) */
  private setLod(c: ChunkState, lod: -1 | 0 | 1, under = false) {
    if ((c.lod === lod && !!c.under === under) || !c.group) return;
    c.lod0!.visible = lod === 0 || under; c.under = under;
    for (const o of c.lod0!.children) if (OF_HOUSES.has(o.name)) o.visible = !under;
    c.lod1!.visible = lod === 1;
    c.lod = lod;
  }

  private unload(c: ChunkState) {
    if (!c.group) return;
    c.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.disposeMesh(o as THREE.Mesh); });
    this.root.remove(c.group);
    Object.assign(c, { group: undefined, lod0: undefined, lod1: undefined, props: undefined, detail: undefined, street: undefined, plugs: undefined, windows: undefined, status: 'idle', lod: -1, full: false, upgrading: false, holdCpu: undefined, heroCut: undefined });
    this.stats.ready--;
    this.heroes?.chunkGone(c.key); dropCovers(c.key);
    for (const cb of this.onChunkUnload) cb(c.key);
  }
}
