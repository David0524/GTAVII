/**
 * Exteriors hero-block hook, the main-thread side (exteriors' plan section 6, oversight 9.4: every tier). For each
 * hero group in exteriors' HERO_GROUPS:
 *   - the chunk worker cuts the procedural shell, props, plugs, lights and detail out of the lod0 chunk meshes inside
 *     the hero's rects (heroCut.ts; physics keeps the shell as a collider source),
 *   - heroWorker builds the hero at the tier's LOD (Ultra 0, High and Medium 1, Low 2) with interiors' sliceBays and
 *     clear glass over their units, and this class makes the meshes with exteriors' node materials,
 *   - the hero is drawn while one of the chunks it overlaps shows its lod0 (beyond the full radius the chunk's plain
 *     lod1 shell is its far LOD) and freed when none of them is resident.
 * `heroIds` is the set of installed heroes (interiors hide the old units on the 2814 fire site); onHeroesChanged fires
 * on every change. The slice's road dressing (exteriors' road.ts) goes in once, on every tier (no gutters at Low).
 * ?heroes=0 turns the hook off (A/B).
 */
import * as THREE from 'three/webgpu';
import { HERO_BUILDINGS, HERO_GROUPS } from './exteriors/buildings';
import { outOfSight } from './exteriors/sight';
import { LOW as LOW_GLOW, TowerSignal } from './exteriors/towerSignal';
import { EXT_MATS, extAtlas } from './exteriors/materials';
import { buildExtMaterial } from './exteriors/nodes';
import { mergeHeroes, type MergedHeroes } from './exteriors/heroMerge';
import type { Arrays, MatKey } from './exteriors/kit';
import { placedGroups, buildPlacedProps } from './exteriors/props';
import { heightAt, loadTerrain } from '../shared/terrain';
import { facadeUniforms } from '../render/FacadeMaterial';
import { exactMinutes, sunPosition, worldClock } from './Clock';
import { compassToWorld } from './Atmosphere';
import { powerAt } from './PowerGrid';
import { frameUniform } from '../render/frameUniform';
import { casterMaterial, mergeCasters, mergePositions, solidCaster } from '../render/shadowCaster';
import * as LAYERS from '../render/warmup';
import type { HeroCut, Rect } from './heroCut';
import type { CastArrays, HeroCast, HeroJob, HeroResult } from './heroWorker';
import { loadReport } from '../engine/debug/LoadReport';
import { WALLS, wetWall } from '../render/wetSurfaces';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { SHADOW_ONLY_LAYER } = LAYERS;
/** engine's split shadow layers (after 9.4): the nearest cascade sees the first, the ones beyond the second. Without them the casters stay on
 *  SHADOW_ONLY_LAYER and every cascade sees all of them, which is cheap enough too */
const NEAR_LAYER = (LAYERS as Record<string, unknown>).SHADOW_NEAR_LAYER as number | undefined, FAR_LAYER = (LAYERS as Record<string, unknown>).SHADOW_FAR_LAYER as number | undefined;
export interface HeroHost {
  lod: 0 | 1 | 2;
  /** does the tier draw shadows? false: no shadow stand-ins are built (Low) */ shadows?: boolean;
  /** the tier's KTX2 picker (render/Textures) */
  loadTexture(base: string): Promise<THREE.Texture>;
  /** the street-lamp field for exteriors' materials (the prop material's emissive: vertexColor · E / pi) and the lights-on wave */
  lampE: any; lightsOn: any;
  /** ENGINE_REQUESTS 11a (exteriors): the lamp field's E/π for a given world normal (pass the normal-mapped one, so brick
   *  and sill relief catch the street lamps); same scale as lampE without the vertex colour */
  lampAt?: (normal: any) => any;
  parent: THREE.Object3D;
  base: string; // data/ url base
  /** has everything in this group (userData.whole) been drawn together? (render/buildBudget) */
  shown?: (group: THREE.Object3D) => boolean;
  /** hold a group whose meshes are in the scene already until it is complete (render/buildBudget.ts) */
  hold?: (group: THREE.Object3D) => void;
}

/** hero parts that cast nothing (exteriors 2026-12-23): see-through glass and lettering (the opaque window panes do cast,
 *  or the sun shines in one front and out of the other: window-shaped patches in the Flatiron's shadow, PERF 23 Dec); printed faces flush on a wall or on a solid
 *  box that casts (fascia, signs, papers); 12 mm louvres and comb wires under a shadow texel (wire, spikes) */
const NO_CAST = new Set<string>(['clearglass', 'streak', 'lettering', 'fascia', 'signs', 'papers', 'wire', 'spikes', 'clockhand']);

/** The slice's road-dressing box (exteriors' board rig), world x0, x1, z0, z1. */
export const ROAD_BBOX: [number, number, number, number] = [-130, 175, -135, 75];

/** Shell cut regions per hero group: the footprint box, or (collapse 'faces') thin slabs along each street face so the
 *  shell's roof and court walls stay (exteriors' board injector, same numbers). Detail is cut 1.6 m further out. */
export function heroCuts(): HeroCut[] {
  const out: HeroCut[] = [];
  for (const [id, parts] of Object.entries(HERO_GROUPS)) {
    const spec = HERO_BUILDINGS[parts[0]]; if (!spec) continue;
    // a row (exteriors' ROWS) is several houses side by side: cut every ground-level part's walls, not only the first's
    const fs = parts.filter((p) => !HERO_BUILDINGS[p].base).flatMap((p) => HERO_BUILDINGS[p].faces);
    const bb = parts.map((p) => HERO_BUILDINGS[p].bbox).reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])]);
    const faces = (grow: number): Rect[] => fs.filter((f) => f.kind === 'street').map((f) => [Math.min(f.a[0], f.b[0]) - grow, Math.max(f.a[0], f.b[0]) + grow, Math.min(f.a[1], f.b[1]) - grow, Math.max(f.a[1], f.b[1]) + grow]);
    const byFaces = spec.collapse === 'faces';
    const polys = parts.flatMap((p) => HERO_BUILDINGS[p].cut ?? []);
    // bare side walls: the shell's own fire escapes there stay behind otherwise. Over a neighbour's roof the strip is thinner, to spare his front
    const side = parts.flatMap((p) => HERO_BUILDINGS[p].lots ?? []).filter((w) => !w.fill && Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 3).map((w): Rect => { const g = w.from ? 1.4 : 1.6; return [Math.min(w.a[0], w.b[0]) - g, Math.max(w.a[0], w.b[0]) + g, Math.min(w.a[1], w.b[1]) - g, Math.max(w.a[1], w.b[1]) + g]; });
    out.push({ id, ...(parts.some((p) => HERO_BUILDINGS[p].distant) ? { distant: true } : {}), ...(polys.length ? { polys } : {}), rects: byFaces ? faces(0.35) : [bb as Rect], detailRects: byFaces ? [...faces(1.6), ...side] : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]] });
  }
  return out;
}

/** One draw per material across all heroes (exteriors, 9.5). Ultra too: every hero stands in the merged LOD1, and only the ones near the
 *  camera (NEAR_ON) get their LOD0 built and shown in its place, so a block of 35 fronts doesn't draw every sash. ?heromerge=0 turns it
 *  all off (A/B). */
const MERGE = typeof location === 'undefined' || !new URLSearchParams(location.search).get('heromerge')?.startsWith('0');

/** m from the camera to a hero's footprint box: Ultra's LOD0 shows under ON, goes back to LOD1 over OFF, is freed over DROP */
const VIEWBOX = new THREE.Box3(), LO = new THREE.Vector3(), HI = new THREE.Vector3();
/** toward the sun, for the shadow in the windows' reveals */
const SUN = frameUniform(new THREE.Vector3(0, 1, 0));
/** the Met Life lantern's glow now */
const TOWER = frameUniform(LOW_GLOW), SIGNAL = new TowerSignal();
/** each frame: the game clock (minutes) and the real seconds passed, 0 while time stands still */
export const updateTower = (minutes: number, dt: number) => { TOWER.value = SIGNAL.update(minutes, dt); };
const NEAR_ON = (typeof location !== 'undefined' && +(new URLSearchParams(location.search).get('heronear') ?? 0)) || 26, NEAR_OFF = NEAR_ON + 6, NEAR_DROP = 90; // (?heronear=35 to compare)
/** past FAR_ON a hero draws its LOD2 (flat windows with the lit flag, no reveals: about a twelfth of the triangles), back to the tier's LOD
 *  under FAR_OFF. Low stands in LOD2 throughout. */
const FAR_ON = 90, FAR_OFF = 78;
/** a front once in sight is not hidden again within this many meters of the camera's way: past gaps between houses some switched every meter, and each switch rewrites the index buffers (Fifth, walking: 4.9 a 10 m, now 2.9) */
const SEEN = 12;
/** past MILE_ON a hero is a few quads in one material for every front in the city (exteriors far.ts), on all tiers: chunks hold their cut shells
 *  to 700-1000 m, so four areas' fronts would otherwise all stand in LOD2 behind the houses in view */
const MILE_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('heromile') === '0' ? Infinity : 260, MILE_OFF = 235; // (?heromile=0: A/B)

/** Shadows come from three light casters a hero (heroWorker HeroCast), not from its walls: 600 k triangles for sixty fronts were cast into every
 *  cascade. The houses (not the whole row) within CAST_NEAR cast their window reliefs and real ironwork too, the others simplified fire escapes. ?heroshadow=full: the old way (A/B) */
const LIGHT_CAST = MERGE && (typeof location === 'undefined' || new URLSearchParams(location.search).get('heroshadow') !== 'full'), CAST_NEAR = 26, CAST_FAR = 30,
  /** past this even the simple fire escapes cast nothing: a rail's shadow at that distance is less than a texel of the shadow map (99 houses' escapes were half of all casters) */
  IRON_END = 110, IRON_BACK = 100;
/** a caster whose parts (houses) come and go with the distance: index runs [start, count, x0, x1, z0, z1] */
interface ByPart { mesh: THREE.Mesh; full: Uint32Array; parts: Float32Array; on: Uint8Array; /** cast the parts near the camera, the others, or (split layers) every part within reach */ want: 'near' | 'far' | 'reach' }

const AWAY = typeof location === 'undefined' || new URLSearchParams(location.search).get('heroaway') !== '0'; // (?heroaway=0: A/B)
const SIGHT = typeof location === 'undefined' || new URLSearchParams(location.search).get('herosight') !== '0'; // (?herosight=0: A/B)
const DRAW_BEHIND = typeof location !== 'undefined' && new URLSearchParams(location.search).get('herobehind') === '1';

/** additive light pools (window glow on the wall, shop light on the pavement): black until dusk, so not drawn by day */
const POOLS = new Set<string>(['spill', 'pavespill']);

/** The Empire State's floodlights were off for the fuel shortage from November 1973 and burned again from dusk on July 3, 1974 (narrative's
 *  content/landmarks.json; the day itself rests on one secondary source). date: YYYY-MM-DD, minutes since midnight: the small hours of the 3rd are dark */
export const floodlitOn = (date: string, minutes: number): boolean => date > '1974-07-03' || (date === '1974-07-03' && minutes % 1440 >= 720);
const FLOOD_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('flood') === '1';

interface Installed { behind?: boolean; /** no window of its fronts can be seen past the houses in between (sight.ts); asked every 16 frames, each front in its turn */ hid?: boolean; turn?: number; /** how far the camera had come when one of its windows was last in sight: it stays drawn in full for SEEN m more */ seen?: number; /** where its far version begins (BuildingSpec.farOn) */ farOn?: number; /** its height (m) and whether it is near enough to cast */ tall?: number; casts?: boolean; /** its street fronts, [x, z, nx, nz] of each */ fronts?: number[][]; mile?: Partial<Record<MatKey, Arrays>>; mileShown?: boolean; /** the light casters that are written by the part (nearCasters) */ byPart?: ByPart[]; /** frames spent waiting for its programs; undefined once installed */ pending?: number; /** what it drew as last frame (rev) */ was?: number; /** Ultra's close-up: complete, and frames waited */ nearReady?: boolean; /** its LOD0, waiting for or standing in the shared close-up set */ nearArrays?: Partial<Record<MatKey, Arrays>> | null; far?: Partial<Record<MatKey, Arrays>>; farShown?: boolean; nearShown?: boolean; nearBuilding?: boolean; box?: Rect; arrays?: Partial<Record<MatKey, Arrays>>; id: string; group: THREE.Group | null; chunks: Set<string>; building: boolean; gone: boolean }

const anyLod0 = (chunks: ReadonlySet<string>, lod0: (key: string) => boolean) => { for (const k of chunks) if (lod0(k)) return true; return false; };
const startsWith = (a: Uint32Array, b: Uint32Array) => { for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) return false; return true; };
interface MergedSet { group: THREE.Group; parts: Map<MatKey, MergedHeroes>; shown: string; /** `rev` it was last drawn for */ rev: number }

export class ExteriorHeroes {
  readonly heroIds = new Set<string>();
  readonly onHeroesChanged = new Set<(ids: ReadonlySet<string>) => void>();
  readonly cuts = heroCuts();
  private heroes = new Map<string, Installed>();
  private worker: Worker;
  private mats = new Map<MatKey, Promise<THREE.Material>>();
  private road: THREE.Group | null = null;
  /** exteriors' placed groups: one-off fronts outside the slice (Penn Station's 8th Ave doors) and the curb's trash, each shown with its
   *  chunk's lod0 */
  private fronts: { group: THREE.Group; key: string; box: THREE.Box3; far: number }[] = [];
  private merged: MergedSet | null = null;
  /** goes up when a hero comes, goes, or changes between hidden, far, standing, near and waiting: only then are the merged indices looked at */
  private rev = 0; private lit: boolean | null = null; private poolsDirty = true;
  /** Ultra's close-ups, one draw per material for all of them: the set that stands, and the one after it while its programs link */
  private close: { set: MergedSet; ids: Set<string> } | null = null; private closeNext: { set: MergedSet; ids: Set<string>; frames: number; done(): void } | null = null;
  private closeBuilding: Promise<void> = Promise.resolve(); private closeQueued: Promise<void> | null = null;
  private next: { set: MergedSet; ids: Set<string>; frames: number; done(): void } | null = null;
  private building: Promise<void> = Promise.resolve(); private nextBuild: Promise<void> | null = null; private frame = 0;
  stats = { built: 0, tris: 0, failed: 0 };
  /** landmarks seen across the city (BuildingSpec.distant): a very light version that stands wherever the hero itself is not drawn, at any
   *  distance; and their floodlit layers (BuildingSpec.flood), drawn after dusk while `floodlit` says so (?flood=1: always) */
  private distant = new Map<string, THREE.Group>(); private floods: THREE.Group[] = [];
  floodlit: () => boolean = () => false;

  constructor(private host: HeroHost) {
    this.worker = new Worker(new URL('./heroWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev: MessageEvent<HeroResult>) => { void this.onResult(ev.data); };
    // the materials (and their textures) start loading now, not when the first hero's arrays arrive: a hero's chunk
    // draws its lod1 shell until the hero is installed (World), so the wait is visible as lower detail
    for (const key of Object.keys(EXT_MATS) as MatKey[]) if (!(host.lod === 2 && key === 'roadgrime')) void this.material(key).catch(() => undefined);
    for (const [id, parts] of Object.entries(HERO_GROUPS)) for (const part of ['distant', 'flood'] as const) if (parts.some((p) => HERO_BUILDINGS[p][part])) this.worker.postMessage({ kind: 'hero', id, lod: 2, part, terrainUrl: new URL(`${this.host.base}terrain.bin`, location.href).href, seed: 7 } satisfies HeroJob);
    void this.placeFronts().catch((e) => console.warn('exteriors fronts', e));
  }

  private async placeFronts() {
    await loadTerrain();
    for (const p of placedGroups(heightAt)) {
      if (p.id.startsWith('clutter_')) continue; // the curb's trash is streets' for the whole map (data/curbtrash.json, StreetFurniture)
      const group = await this.meshes(`exteriors_${p.id}`, buildPlacedProps(p.items, this.host.lod).finish(), false);
      group.visible = false; this.host.parent.add(group);
      this.fronts.push({ group, key: p.key, box: new THREE.Box3().setFromObject(group), far: p.far });
    }
  }

  /** Warm-up provider (render/warmup): one small quad per exteriors material at this LOD, so a hero coming into view
   *  links no programs (the materials are the ones heroes use). Returns the quads' dispose. */
  async warm(group: THREE.Group, signal?: AbortSignal): Promise<() => void> {
    const meshes: THREE.Mesh[] = [];
    for (const key of Object.keys(EXT_MATS) as MatKey[]) {
      if (signal?.aborted) break;
      if (this.host.lod === 2 && key === 'roadgrime') continue;
      const m = await this.material(key).catch(() => null); if (!m) continue;
      const g = new THREE.PlaneGeometry(1, 1);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.5), 3));
      const mesh = new THREE.Mesh(g, m); mesh.position.x = meshes.length * 1.2; mesh.receiveShadow = true;
      mesh.castShadow = !m.transparent && !solidCaster(m) && !NO_CAST.has(key) && !['roadgrime', 'roadpatch', 'manhole'].includes(key);
      group.add(mesh); meshes.push(mesh);
    }
    // the merged casters' shadow programs (render/shadowCaster)
    for (const side of [THREE.FrontSide, THREE.DoubleSide] as const) {
      const q = new THREE.PlaneGeometry(1, 1), c = new THREE.Mesh(mergePositions([q]), casterMaterial(side)); q.dispose();
      c.castShadow = true; c.layers.set(SHADOW_ONLY_LAYER); group.add(c); meshes.push(c);
    }
    return () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } };
  }

  /** A chunk became full (lod0 resident) with these heroes cut out of it. */
  chunkFull(key: string, heroes: string[]) {
    for (const id of heroes) {
      let h = this.heroes.get(id);
      if (!h) { h = { id, group: null, chunks: new Set(), building: false, gone: false }; this.heroes.set(id, h); }
      h.chunks.add(key); h.gone = false;
      if (!h.group && !h.building) {
        h.building = true;
        this.post(id, this.standLod);
      }
    }
  }

  /** A chunk dropped its lod0 (shell or unloaded). */
  chunkGone(key: string) {
    for (const h of this.heroes.values()) {
      if (!h.chunks.delete(key) || h.chunks.size) continue;
      h.gone = true;
      if (h.group) this.remove(h);
    }
  }

  /** Per frame: a hero shows while one of its chunks draws lod0. */
  update(lod0: (key: string) => boolean, cam?: { x: number; z: number }, eye?: THREE.Camera) {
    this.frame++; this.updateBehind(eye);
    this.settle();
    for (const h of this.heroes.values()) {
      if (!h.group) continue;
      if (h.pending === undefined) { h.group.visible = anyLod0(h.chunks, lod0); continue; }
      // merged: its group only casts, and its picture waits in the next merged set (settle)
      if (MERGE) { h.group.visible = false; continue; }
      // in the scene, but held back by the build budget until every part's program has linked; its chunks keep the plain
      // shell until then. 600: a hero in a hidden scene is never drawn, and must not hold its chunks for good
      if (!this.host.shown!(h.group) && ++h.pending < 600) continue;
      h.pending = undefined; h.group.traverse((o) => { o.frustumCulled = true; }); h.group.visible = anyLod0(h.chunks, lod0);
      this.heroIds.add(h.id); this.changed();
    }
    for (const f of this.fronts) f.group.visible = lod0(f.key) && (!cam || Math.hypot(Math.max(f.box.min.x - cam.x, 0, cam.x - f.box.max.x), Math.max(f.box.min.z - cam.z, 0, cam.z - f.box.max.z)) < f.far);
    { const p = sunPosition(worldClock.date, exactMinutes()); compassToWorld(p.azimuth, p.elevation, SUN.value); }
    for (const [id, g] of this.distant) g.visible = !(this.heroIds.has(id) && this.heroes.get(id)?.group?.visible);
    if (this.floods.length) { const on = (this.host.lightsOn?.value ?? 0) > 0.25 && (FLOOD_ON || this.floodlit()); for (const g of this.floods) g.visible = on; }
    if (cam) this.updateNear(cam);
    for (const h of this.heroes.values()) { const now = (h.group?.visible ? 1 : 0) | (h.farShown ? 2 : 0) | (h.nearShown ? 4 : 0) | (h.pending !== undefined ? 8 : 0) | (h.arrays ? 16 : 0) | (h.nearReady ? 32 : 0) | (h.mileShown ? 64 : 0) | (h.behind ? 128 : 0); if (now !== h.was) { h.was = now; this.rev++; this.poolsDirty = true; } }
    this.showMerged();
    // (the mesh, not the material: the warm-up still has to link these programs by day)
    const lit = (this.host.lightsOn?.value ?? 1) > 0.002;
    if (lit === this.lit && !this.poolsDirty) return;
    this.lit = lit; this.poolsDirty = false;
    const pools = (g?: THREE.Group | null) => { if (g?.visible) for (const o of g.children as THREE.Mesh[]) if (POOLS.has(o.userData.key)) o.visible = lit && o.geometry.drawRange.count > 0; };
    pools(this.merged?.group); pools(this.close?.set.group); for (const h of this.heroes.values()) pools(h.group);
  }

  private get merging() { return MERGE; }
  /** the LOD every hero stands at (Ultra's near ones get LOD0 on top) */
  private get standLod(): 0 | 1 | 2 { return this.host.lod === 0 && MERGE ? 1 : this.host.lod; }
  /** fronts hidden by the houses in between draw their far version (sight.ts) */ sight = SIGHT; private ring = 5; /** meters the camera has come */ private come = 0; private was = { x: NaN, z: NaN }; private turns = 0; /** the camera over the sidewalk (m) */ private eyeUp = 1.7;
  private frontsOf(id: string): number[][] {
    return (HERO_GROUPS[id] ?? []).filter((q) => !HERO_BUILDINGS[q].lift).flatMap((q) => HERO_BUILDINGS[q].faces).filter((f) => f.kind === 'street' && (f.minLod ?? 0) < 2).map((f) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) || 1; return [f.a[0], f.a[1], -(f.b[1] - f.a[1]) / L, (f.b[0] - f.a[0]) / L, L]; }).filter((f) => f[4] > 1.5);
  }
  private boxOf(id: string): Rect {
    const bs = (HERO_GROUPS[id] ?? [id]).map((p) => HERO_BUILDINGS[p].bbox);
    return bs.reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])] as Rect, bs[0] as Rect);
  }
  /** The merged meshes span the block, so nothing culls a front in them: leave out the ones behind the camera. Wide of the picture's edge (100 degrees
   *  off the line of sight), so that it is looked at again only after a turn of 20 degrees or 3 m, and the index buffers are rewritten seldom. The
   *  shadow casters are meshes of their own and stay. ?herobehind=1 draws them all (A/B) */
  private look = { x: NaN, z: NaN, fx: 0, fz: 0, n: -1 };
  private updateBehind(eye?: THREE.Camera) {
    if (!eye || !MERGE || DRAW_BEHIND) return;
    this.eyeUp = Math.max(1.7, eye.matrixWorld.elements[13] - heightAt(eye.matrixWorld.elements[12], eye.matrixWorld.elements[14]));
    const e = eye.matrixWorld.elements, L = this.look, x = e[12], z = e[14], fl = Math.hypot(e[8], e[10]), fx = -e[8] / (fl || 1), fz = -e[10] / (fl || 1), level = fl > 0.57; // (looking steeply up or down, everything round the camera can show)
    if (L.n === this.heroes.size && Math.hypot(x - L.x, z - L.z) < 3 && (level ? fx * L.fx + fz * L.fz > 0.94 : !L.fx && !L.fz)) return;
    Object.assign(L, { x, z, fx: level ? fx : 0, fz: level ? fz : 0, n: this.heroes.size });
    for (const h of this.heroes.values()) {
      const b = (h.box ??= this.boxOf(h.id)), d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]));
      h.behind = level && d > 12 && [[b[0], b[2]], [b[1], b[2]], [b[0], b[3]], [b[1], b[3]]].every(([px, pz]) => (px - x) * fx + (pz - z) * fz < -0.17 * Math.hypot(px - x, pz - z));
    }
  }
  /** the fronts standing now, with their street level (fire escapes' collision, escapeParts.ts) */
  *standing(): Iterable<{ id: string; oy: number }> { for (const h of this.heroes.values()) if (h.group && Number.isFinite(h.group.userData.oy)) yield { id: h.id, oy: h.group.userData.oy as number }; }
  /** which heroes draw their LOD2 and, on Ultra, their LOD0 */
  private full: THREE.Frustum | null = null;
  /** Until it is given null, every front standing in this view is drawn in its tier's full version at any distance, not its far or mile one: for a shot that looks
   *  at the square from a roof, where the far version is a flat slab. All versions are in the drawn set already, so it holds from the next frame and costs
   *  triangles only (the opening: 1.98 to 2.41 million). Change it at a cut, never during a shot, and not on Medium or Low: the caller sees to that. */
  fullIn(view: THREE.Frustum | null) { this.full = view ? view.clone() : null; }
  private tallOf(h: Installed): number {
    return (h.tall ??= Math.max(...(HERO_GROUPS[h.id] ?? [h.id]).map((q) => { const s = HERO_BUILDINGS[q]; return (s.base ?? 0) + (s.lift ?? 0) + Math.max(s.roofH, ...(s.mass?.masses.map((m) => m.h) ?? [0])); })));
  }
  private updateNear(cam: { x: number; z: number }) {
    if (!MERGE) return;
    if (this.host.lod === 0) this.settleClose();
    // as far as the camera comes in 24 frames at this speed, 5 m at least; it settles back slowly, and after a jump at once
    { const step = Math.hypot(cam.x - this.was.x, cam.z - this.was.z); if (step > 0) this.come += step; if (step < 4) this.ring = Math.min(25, Math.max(5, this.ring * 0.98, step * 24)); this.was.x = cam.x; this.was.z = cam.z; }
    for (const h of this.heroes.values()) {
      if (!h.group || !h.arrays) continue;
      const b = (h.box ??= this.boxOf(h.id)), d = Math.hypot(Math.max(b[0] - cam.x, 0, cam.x - b[1]), Math.max(b[2] - cam.z, 0, cam.z - b[3]));
      const whole = this.full !== null && this.full.intersectsBox(VIEWBOX.set(LO.set(b[0], -20, b[2]), HI.set(b[1], this.tallOf(h) + 30, b[3])));
      h.mileShown = !whole && !!h.mile && d > (h.mileShown ? MILE_OFF : MILE_ON);
      // a house whose every street front faces away stands on the next street, behind the block: its far version (the side walls are in it) from 25 m
      const back = AWAY && d > 25 && (h.fronts ??= this.frontsOf(h.id)).length > 0 && h.fronts.every(([x, z, nx, nz]) => (cam.x - x) * nx + (cam.z - z) * nz < (h.farShown ? 0.5 : -0.5));
      const ask = this.sight && !back && d > 25 && d < FAR_ON + 5; if (!ask) { h.hid = undefined; h.seen = undefined; } else if (h.hid === undefined || (this.frame + (h.turn ??= this.turns++)) % 16 === 0) { const out = outOfSight(h.id, cam.x, cam.z, this.eyeUp, this.ring); if (!out) h.seen = this.come; h.hid = out && (h.seen === undefined || this.come - h.seen >= SEEN); }
      h.farShown = !whole && !!h.far && !h.mileShown && (back || h.hid === true || d > (h.farOn ??= Math.min(FAR_ON, ...(HERO_GROUPS[h.id] ?? []).map((q) => HERO_BUILDINGS[q].farOn ?? FAR_ON))) - (h.farShown ? FAR_ON - FAR_OFF : 0));
      if (LIGHT_CAST) {
        // a shadow is as long as the sun is low: at noon in June a third of the building's height, four times it with the sun 14 degrees up. A front that stands
        // farther off than 110 m and its own shadow casts nothing one can see
        const sy = Math.min(0.999, Math.max(0.2425, SUN.value.y)), reach = 110 + this.tallOf(h) * Math.sqrt(1 / (sy * sy) - 1); h.casts = d < (h.casts === false ? reach : reach + 25);
        for (const o of h.group.children) if (o.userData.whole) o.visible = h.casts;
        for (const c of h.byPart ?? []) { this.writeParts(c, cam, CAST_NEAR, CAST_FAR); if (!h.casts) c.mesh.visible = false; else c.mesh.visible = c.mesh.geometry.drawRange.count > 0; }
      }
      else { const now = h.mileShown ? 2 : h.farShown ? 1 : 0; for (const o of h.group.children) o.visible = (o.userData.far ?? 0) === now; }
      if (this.host.lod !== 0) continue;
      if (d < NEAR_ON && !h.nearArrays && !h.nearBuilding) { h.nearBuilding = true; this.post(h.id, 0, true); }
      if (d > NEAR_DROP && h.nearArrays) { h.nearArrays = null; h.nearReady = false; } // (its buffers go with the next set)
      h.nearShown = !!h.nearReady && h.group.visible && d < (h.nearShown ? NEAR_OFF : NEAR_ON);
    }
  }
  private post(id: string, lod: 0 | 1 | 2, detail = false) { this.worker.postMessage({ kind: 'hero', id, lod, detail, far: MERGE && !detail && lod < 2, mile: MERGE && !detail, cast: LIGHT_CAST && this.shade && !detail, terrainUrl: new URL(`${this.host.base}terrain.bin`, location.href).href, seed: 7 } satisfies HeroJob); }
  /** The next merged set waits here for the build budget: it is drawn, but held back until every part's program has linked. The set before
   *  it stands until then, and the heroes that come with it (`ids`) count as installed only then: their chunks keep the plain shell. */
  private settle() {
    const N = this.next; if (!N) return;
    this.draw(N.set, N.ids);
    // (all of them gone again: nothing to wait for, and the sets behind this one must not wait either)
    const wanted = [...N.ids].some((id) => this.heroes.get(id)?.pending !== undefined);
    // (with nobody new in it the set before still stands for the rest: freed before this one had ever been drawn, whole materials were missing after a jump)
    // Nobody new in it, as after leaving a street: the set before, which has been drawn, stands on for all of them, and this one gives way as soon as
    // another is asked for. It used to hold up the fronts of a street the player came back to, for as long as 600 frames when nothing of it was in view
    // (it is never drawn then, so the budget cannot call it complete). Not swapped in unseen: fronts were missing for two frames at first sight
    if (!wanted && this.heroIds.size && this.merged) {
      if (this.nextBuild) { this.next = null; this.host.parent.remove(N.set.group); this.free(N.set.group); N.done(); return; }
      if (!(N.set.group.children as THREE.Mesh[]).some((o) => o.visible && o.geometry.drawRange.count > 0)) return;
    }
    if ((wanted || this.heroIds.size) && !this.host.shown!(N.set.group) && ++N.frames < 600) return;
    this.next = null; this.swap(N.set);
    let any = false;
    for (const id of N.ids) { const h = this.heroes.get(id); if (h?.group && h.arrays && h.pending !== undefined) { h.pending = undefined; this.heroIds.add(id); any = true; } }
    N.done(); if (any) this.changed();
  }
  private swap(set: MergedSet) {
    for (const o of set.group.children as THREE.Mesh[]) o.frustumCulled = true;
    const old = this.merged; this.merged = set; set.rev = -1; this.poolsDirty = true; this.showMerged();
    if (old) { this.host.parent.remove(old.group); this.free(old.group); }
  }
  private showMerged() { if (this.merged) this.draw(this.merged); if (this.close) this.drawClose(this.close.set); }
  /** the next close-up set is drawn but held back until it is complete; LOD1, or the set before it, stands until then */
  private settleClose() {
    const N = this.closeNext; if (!N) return;
    const mine = [...N.ids].filter((id) => this.heroes.get(id)?.nearArrays && this.heroes.get(id)?.group?.visible);
    this.runs(N.set, new Set(mine)); N.set.group.visible = true;
    if (this.host.shown && mine.length && !this.host.shown(N.set.group) && ++N.frames < 600) return;
    this.closeNext = null; const old = this.close; this.close = { set: N.set, ids: N.ids }; N.set.rev = -1;
    for (const o of N.set.group.children) o.frustumCulled = true;
    for (const h of this.heroes.values()) h.nearReady = !!h.nearArrays && N.ids.has(h.id);
    if (old) { this.host.parent.remove(old.set.group); this.free(old.set.group); }
    this.rev++; this.poolsDirty = true; N.done();
  }
  private drawClose(M: MergedSet) {
    if (M.rev === this.rev) return;
    M.rev = this.rev;
    const ids = new Set<string>(); for (const h of this.heroes.values()) if (h.nearShown && !h.behind) ids.add(h.id);
    M.group.visible = ids.size > 0; this.runs(M, ids);
  }
  /** one build at a time, and calls made meanwhile share the next: walking up a row brings its fronts one by one */
  private rebuildClose(): Promise<void> {
    return (this.closeQueued ??= this.closeBuilding.then(() => { this.closeQueued = null; return (this.closeBuilding = (async () => {
      const src = new Map<string, Partial<Record<MatKey, Arrays>>>(); for (const h of this.heroes.values()) if (h.group && h.nearArrays) src.set(h.id, h.nearArrays);
      if (!src.size) return;
      const set = await this.mergedSet(src, 0, 'exteriors_near', true); set.group.visible = false; this.hold(set.group);
      await new Promise<void>((done) => { this.closeNext = { set, ids: new Set(src.keys()), frames: 0, done }; });
    })()); }));
  }
  /** a merged set draws the visible heroes' index runs, and `also` these; written only when that changes */
  private draw(M: MergedSet, also?: ReadonlySet<string>) {
    if (M.rev === this.rev) return;
    M.rev = this.rev;
    const ids = new Set<string>(); for (const h of this.heroes.values()) if (((h.group?.visible && !h.behind) || also?.has(h.id)) && h.arrays && !h.nearShown) ids.add(h.mileShown ? `${h.id}~mile` : h.farShown ? `${h.id}~far` : h.id);
    this.runs(M, ids, also);
  }
  /** writes the index runs of these fronts into a merged set's meshes */
  private runs(M: MergedSet, ids: ReadonlySet<string>, also?: ReadonlySet<string>) {
    const key = [...ids].sort().join(); if (key === M.shown) return;
    M.shown = key; this.poolsDirty = true;
    const done = new Map<MergedHeroes, Partial<Record<MatKey, Uint32Array>>>();
    for (const o of M.group.children as THREE.Mesh[]) {
      const k = o.userData.key as MatKey, m = M.parts.get(k)!; let idx = done.get(m); if (!idx) done.set(m, (idx = m.indexFor(ids)));
      const run = idx[k]!, a = o.geometry.index!;
      // only the materials whose run changed go up again, and only as far as the run reaches
      if (o.geometry.drawRange.count !== run.length || !startsWith(a.array as Uint32Array, run)) {
        (a.array as Uint32Array).set(run); o.geometry.setDrawRange(0, run.length);
        if (run.length) { a.clearUpdateRanges(); a.addUpdateRange(0, run.length); a.needsUpdate = true; }
      }
      // (light pools add up: beside the set before it, they would shine twice for a frame)
      o.visible = run.length > 0 && !(also && POOLS.has(k) && this.merged?.parts.has(k));
    }
  }
  /** Builds the merged meshes from every installed hero (at an install or a removal). One build at a time; calls made while it runs share
   *  the next one, so a row of fronts streaming in costs a build or two, not one each. */
  private rebuild(): Promise<void> {
    return (this.nextBuild ??= this.building.then(() => { this.nextBuild = null; return (this.building = this.buildMerged()); }));
  }
  /** until the next drawn frame (a hidden tab draws none: 100 ms) */
  private nextFrame(): Promise<void> {
    const f = this.frame; return new Promise((res) => { const t0 = performance.now(), look = () => (this.frame !== f || performance.now() - t0 > 100 ? res() : void setTimeout(look, 4)); look(); });
  }
  /** About 6 ms or 4 MB of materials a frame (all at once for the first set, behind the loading screen or a bare street): merging all of them took 50-70 ms in one go, and the buffers went up to the GPU together. Each new mesh waits
   *  beside the old set, drawing nothing (its buffers go up), and the sets change over in one frame at the end. */
  private async buildMerged(): Promise<void> {
    const src = new Map<string, Partial<Record<MatKey, Arrays>>>();
    for (const h of this.heroes.values()) if (h.group && h.arrays) { src.set(h.id, h.arrays); if (h.far) src.set(`${h.id}~far`, h.far); if (h.mile) src.set(`${h.id}~mile`, h.mile); }
    const set = await this.mergedSet(src, this.standLod, 'exteriors_merged', !!this.merged), group = set.group;
    const ids = new Set([...this.heroes.values()].filter((h) => h.pending !== undefined && src.has(h.id)).map((h) => h.id));
    if (!this.host.shown || (!ids.size && !this.heroIds.size)) { this.swap(set); return; } // (no build budget, or nobody left)
    this.hold(group);
    await new Promise<void>((done) => { this.next = { set, ids, frames: 0, done }; });
  }
  private async mergedSet(src: ReadonlyMap<string, Partial<Record<MatKey, Arrays>>>, lod: 0 | 1 | 2, name: string, pace: boolean): Promise<MergedSet> {
    const group = new THREE.Group(), parts = new Map<MatKey, MergedHeroes>(); group.name = name; this.host.parent.add(group);
    // (Low folds small trims into other materials, so its set, a tenth of the size, is merged whole)
    const steps = lod === 2 ? [src] : [...new Set([...src.values()].flatMap((a) => Object.keys(a) as MatKey[]))].map((k) => new Map([...src].flatMap(([id, a]) => (a[k] ? [[id, { [k]: a[k] }] as [string, Partial<Record<MatKey, Arrays>>]] : []))));
    let t0 = performance.now(), bytes = 0;
    for (const step of steps) {
      const m = mergeHeroes(step, lod);
      for (const a of Object.values(m.arrays)) bytes += a!.position.byteLength * 2 + a!.uv.byteLength + a!.color.byteLength + a!.index.byteLength;
      // (the meshes own the index they rewrite; indexFor reads the full one)
      const own = Object.fromEntries(Object.entries(m.arrays).map(([k, a]) => [k, { ...a, index: a!.index.slice() }])) as Partial<Record<MatKey, Arrays>>;
      const g = await this.meshes('step', own, false, false);
      for (const o of [...g.children] as THREE.Mesh[]) { parts.set(o.userData.key as MatKey, m); o.geometry.setDrawRange(0, 0); o.frustumCulled = false; group.add(o); }
      if (pace && (performance.now() - t0 > 6 || bytes > 4e6)) { await this.nextFrame(); t0 = performance.now(); bytes = 0; }
    }
    return { group, parts, shown: '\0', rev: -1 };
  }
  private hold(g: THREE.Group) { if (this.host.hold) this.host.hold(g); else g.userData.whole = true; }
  private free(g: THREE.Group) {
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); });
  }

  private remove(h: Installed) {
    const g = h.group!; h.group = null;
    this.free(g);
    this.host.parent.remove(g);
    this.heroes.delete(h.id); this.rev++;
    h.nearArrays = null; h.nearReady = h.nearShown = false;
    if (h.arrays) { this.showMerged(); void this.rebuild(); }
    if (this.heroIds.delete(h.id)) this.changed();
  }

  private changed() { for (const cb of this.onHeroesChanged) try { cb(this.heroIds); } catch (e) { console.warn('heroesChanged listener', e); } }

  /** One material per kit key and LOD, shared by every hero and by the street prop kits (StreetFurniture; textures from
   *  the tier's picker). `flash`: a separate 'globe' material whose glow is multiplied by that per-instance node. */
  materialWith(key: MatKey, flash: unknown): Promise<THREE.Material> {
    const def = EXT_MATS[key], tex = (b: string) => this.host.loadTexture(b);
    return (async () => {
      const maps = def.set ? await (async () => { const [albedo, normal, orm] = await Promise.all([tex(`${def.set}/albedo`), tex(`${def.set}/normal`), tex(`${def.set}/orm`)]); return { albedo, normal, orm }; })() : null;
      return buildExtMaterial(THREE, def, maps, this.ctx({ flash })) as THREE.Material;
    })();
  }
  /** the material context for exteriors' buildExtMaterial (lampAt rides along for ExtCtx.lampAt, request 11a) */
  private ctx(extra: { flash?: unknown }) {
    const c = { lampE: this.host.lampE, lightsOn: this.host.lightsOn, minutes: facadeUniforms.minutes, tower: TOWER, lampAt: this.host.lampAt, power: powerAt(), sunDir: SUN, simpleGlass: this.host.lod === 2, ...extra };
    return c as Parameters<typeof buildExtMaterial>[3];
  }
  /** a set that can't load must not hold its whole block back behind the old walls: say so once, and draw it plain (decals: not at all) */
  private plain(key: MatKey, e: unknown) {
    const def = EXT_MATS[key], file = def.png ?? def.set ?? key; this.stats.failed++;
    console.error(`exteriors: ${file} did not load (material '${key}'); its walls are drawn plain. Is public/${file} in this build?`, e);
    const t = (r: number, g: number, b: number, a: number, srgb = false) => { const d = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); if (srgb) d.colorSpace = THREE.SRGBColorSpace; d.wrapS = d.wrapT = THREE.RepeatWrapping; d.needsUpdate = true; return d; };
    return def.png ? { albedo: t(128, 122, 112, 0, true), normal: null, orm: null } : { albedo: t(150, 140, 126, 255, true), normal: t(128, 128, 255, 255), orm: t(255, 205, 0, 255) };
  }
  /** The tier's kit LOD (Ultra 0, High/Medium 1, Low 2). */
  get lod() { return this.host.lod; }
  /** does this tier draw shadows? Without them nothing is built to cast one */
  private get shade() { return this.host.shadows !== false; }
  material(key: MatKey): Promise<THREE.Material> {
    let p = this.mats.get(key);
    if (!p) {
      const def = EXT_MATS[key], tex = (b: string) => this.host.loadTexture(b);
      p = (async () => {
        const load = async () => def.png ? { albedo: await (extAtlas(def, (b) => this.host.loadTexture(b)) ?? (async () => { const t = await new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}${def.png}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })()), normal: null, orm: null }
          : def.set ? await (async () => { const [albedo, normal, orm] = await Promise.all([tex(`${def.set}/albedo`), tex(`${def.set}/normal`), tex(`${def.set}/orm`)]); return { albedo, normal, orm }; })() : null;
        const maps = await load().catch((e) => this.plain(key, e));
        const m = buildExtMaterial(THREE, def, maps, this.ctx({})) as THREE.Material;
        return WALLS[key] ? wetWall(m, { ...WALLS[key], glow: true }) : m; // rain on the fronts (weather)
      })();
      this.mats.set(key, p);
    }
    return p;
  }

  private async meshes(name: string, arrays: Partial<Record<MatKey, Arrays>>, road: boolean, casters = true): Promise<THREE.Group> {
    const group = new THREE.Group(); group.name = name;
    for (const [key, a] of Object.entries(arrays) as [MatKey, Arrays][]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
      g.setIndex(new THREE.BufferAttribute(a.index, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, await this.material(key)); mesh.name = `ext_${key}`; mesh.userData.key = key;
      mesh.receiveShadow = true;
      if (road) mesh.renderOrder = 2;
      else {
        // (transparent parts, neon glow and halos among them, cast nothing)
        mesh.castShadow = this.shade && !(mesh.material as THREE.Material).transparent && !NO_CAST.has(key);
        if (key === 'streak' || key === 'lettering') mesh.renderOrder = 3;
      }
      group.add(mesh);
    }
    if (!road && !casters) for (const o of group.children as THREE.Mesh[]) { if (solidCaster(o.material as THREE.Material)) o.castShadow = false; } // the per-hero casters cast
    if (!road && casters && this.shade) for (const c of mergeCasters(group.children as THREE.Mesh[], (g, m) => new THREE.Mesh(g, m), true)) { c.name = 'ext_caster'; group.add(c); }
    return group;
  }

  /** the light casters: two-sided, so no sun comes through a front lit from behind */
  private caster(a: CastArrays, layers: (number | undefined)[]): THREE.Mesh {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, casterMaterial(THREE.DoubleSide)); m.name = 'ext_caster'; m.castShadow = true; m.receiveShadow = false;
    if (NEAR_LAYER === undefined || FAR_LAYER === undefined) m.layers.set(SHADOW_ONLY_LAYER); else { m.layers.set(layers[0]!); for (const l of layers) m.layers.enable(l!); }
    return m;
  }
  private byPart(mesh: THREE.Mesh, a: CastArrays, want: ByPart['want']): ByPart {
    mesh.geometry.index!.setUsage(THREE.DynamicDrawUsage); mesh.geometry.setDrawRange(0, 0); mesh.visible = false;
    return { mesh, full: a.index.slice(), parts: a.parts!, on: new Uint8Array(a.parts!.length / 6).fill(3), want };
  }
  private casters(name: string, cast: HeroCast): { group: THREE.Group; byPart: ByPart[] } {
    const group = new THREE.Group(), byPart: ByPart[] = []; group.name = name;
    for (const [k, a] of Object.entries(cast) as [keyof HeroCast, CastArrays | undefined][]) {
      if (!a) continue;
      const m = this.caster(a, k === 'near' ? [NEAR_LAYER] : k === 'iron' ? [FAR_LAYER] : [NEAR_LAYER, FAR_LAYER]); group.add(m);
      // (with one layer for every cascade a house casts either its real ironwork or the simple one. The stand-in always casts: without it the sun came
      // through every window of the houses within 26 m)
      // (with engine's split layers the simple ironwork also stays while its house is near, for the farther cascades; past IRON_END it goes all the same)
      if (a.parts && k !== 'stand') byPart.push(this.byPart(m, a, k === 'near' ? 'near' : NEAR_LAYER === undefined ? 'far' : 'reach')); else m.userData.whole = true;
    }
    return { group, byPart };
  }
  /** draws the runs of the parts nearer than `on` (or, for 'far', of the others), written only when one of them changes sides */
  private writeParts(c: ByPart, cam: { x: number; z: number }, on: number, off: number) {
    const P = c.parts, n = c.on.length; let moved = false;
    for (let i = 0; i < n; i++) {
      const o = i * 6, d = Math.hypot(Math.max(P[o + 2] - cam.x, 0, cam.x - P[o + 3]), Math.max(P[o + 4] - cam.z, 0, cam.z - P[o + 5])), now = d < (c.on[i] === 1 ? off : on) ? 1 : d > (c.on[i] === 2 ? IRON_BACK : IRON_END) ? 2 : 0; // near, farther off, out of reach
      if (now !== c.on[i]) { c.on[i] = now; moved = true; }
    }
    if (!moved) return;
    const ix = c.mesh.geometry.index!, out = ix.array as Uint32Array; let k = 0;
    for (let i = 0; i < n; i++) if (c.want === 'reach' ? c.on[i] !== 2 : c.on[i] === (c.want === 'near' ? 1 : 0)) { out.set(c.full.subarray(P[i * 6], P[i * 6] + P[i * 6 + 1]), k); k += P[i * 6 + 1]; }
    ix.needsUpdate = true; c.mesh.geometry.setDrawRange(0, k); c.mesh.visible = k > 0;
  }

  private async onResult(r: HeroResult) {
    if (!r.ok) { console.warn('exteriors hero', r.id, r.part ?? '', r.error); this.stats.failed++; const h = this.heroes.get(r.id); if (h && !r.detail && !r.part) h.building = false; return; } // (a failed close-up leaves LOD1 standing; a failed far version or floodlight is not the building itself)
    if (r.kind === 'road') {
      this.road = await this.meshes('exteriors_road', r.arrays, true);
      this.host.parent.add(this.road);
      loadReport.mark(`exteriors road dressing: ${r.stats.tris} tris, ${this.road.children.length} draws, ${r.stats.ms} ms in the worker`);
      return;
    }
    if (r.part) { const flood = r.part === 'flood', g = await this.meshes(`exteriors_${r.id}_${r.part}`, r.arrays, false, !flood); g.visible = !flood; this.host.parent.add(g); if (flood) this.floods.push(g); else this.distant.set(r.id, g); return; }
    const h = this.heroes.get(r.id); if (!h) return;
    if (r.detail) { // Ultra's close-up: draws only; the LOD1 casters keep casting
      h.nearBuilding = false; if (h.gone || !h.group) return;
      h.nearArrays = r.arrays; void this.rebuildClose();
      return;
    }
    h.building = false;
    if (h.gone) { this.heroes.delete(r.id); return; } // its chunks left while it was building
    const light = r.cast && this.casters(`exteriors_${r.id}`, r.cast), group = light ? light.group : this.merging && !this.shade ? new THREE.Group() : await this.meshes(`exteriors_${r.id}`, r.arrays, false); h.byPart = light?.byPart;
    if (h.gone || this.heroes.get(r.id) !== h) { group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); return; }
    group.visible = !!this.host.shown && !MERGE; // update() shows it with its chunks' lod0
    if (this.host.shown) { h.pending = 0; if (!MERGE) group.traverse((o) => { o.frustumCulled = false; }); }
    if (this.merging) {
      // only the shadow casters stay per hero (each culls on its own in the cascades)
      for (const o of [...group.children] as THREE.Mesh[]) if (o.name !== 'ext_caster') { group.remove(o); o.geometry.dispose(); }
      for (const [arr, far] of [[r.far, 1], [r.mile, 2]] as const) { // (?heroshadow=full) a far hero casts from what it draws
        if (!arr || r.cast || !this.shade) continue;
        const g2 = await this.meshes('far', Object.fromEntries(Object.entries(arr).map(([k, a]) => [k, { ...a }])) as typeof r.far & object, false);
        for (const o of [...g2.children] as THREE.Mesh[]) if (o.name === 'ext_caster') { o.userData.far = far; o.visible = false; group.add(o); } else o.geometry.dispose();
        if (h.gone || this.heroes.get(r.id) !== h) { this.free(group); return; }
      }
      h.arrays = r.arrays; h.far = r.far; h.mile = r.mile; group.userData.oy = r.stats.oy; h.group = group; await this.rebuild(); // (its height first: whoever asks for standing() during the wait builds on it)
      if (h.gone || h.group !== group) return;
    }
    h.group = group; this.host.parent.add(group);
    this.stats.built++; this.stats.tris += r.stats.tris;
    group.userData = { hero: r.id, tris: r.stats.tris, lod: this.host.lod, oy: r.stats.oy };
    loadReport.mark(`exteriors hero ${r.id}: LOD${this.host.lod}, ${r.stats.tris} tris, ${group.children.length} draws, ${r.stats.ms} ms in the worker`);
    group.userData.whole = !MERGE;
    if (!this.host.shown) { this.heroIds.add(r.id); this.changed(); }
  }
}
