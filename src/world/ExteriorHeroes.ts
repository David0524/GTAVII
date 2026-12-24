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
import { EXT_MATS, extAtlas } from './exteriors/materials';
import { buildExtMaterial } from './exteriors/nodes';
import { mergeHeroes, type MergedHeroes } from './exteriors/heroMerge';
import type { Arrays, MatKey } from './exteriors/kit';
import { placedGroups, buildPlacedProps } from './exteriors/props';
import { heightAt, loadTerrain } from '../shared/terrain';
import { facadeUniforms } from '../render/FacadeMaterial';
import { casterMaterial, mergeCasters, mergePositions, solidCaster } from '../render/shadowCaster';
import { SHADOW_ONLY_LAYER } from '../render/warmup';
import type { HeroCut, Rect } from './heroCut';
import type { HeroJob, HeroResult } from './heroWorker';
import { loadReport } from '../engine/debug/LoadReport';
import { WALLS, wetWall } from '../render/wetSurfaces';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface HeroHost {
  lod: 0 | 1 | 2;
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
    out.push({ id, rects: byFaces ? faces(0.35) : [bb as Rect], detailRects: byFaces ? faces(1.6) : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]] });
  }
  return out;
}

/** One draw per material across all heroes (exteriors, 9.5). Ultra too: every hero stands in the merged LOD1, and only the ones near the
 *  camera (NEAR_ON) get their LOD0 built and shown in its place, so a block of 35 fronts doesn't draw every sash. ?heromerge=0 turns it
 *  all off (A/B). */
const MERGE = typeof location === 'undefined' || !new URLSearchParams(location.search).get('heromerge')?.startsWith('0');

/** m from the camera to a hero's footprint box: Ultra's LOD0 shows under ON, goes back to LOD1 over OFF, is freed over DROP */
const NEAR_ON = 35, NEAR_OFF = 42, NEAR_DROP = 90;
/** past FAR_ON a hero draws its LOD2 (flat windows with the lit flag, no reveals: about a twelfth of the triangles), back to the tier's LOD
 *  under FAR_OFF. Low stands in LOD2 throughout. */
const FAR_ON = 90, FAR_OFF = 78;

/** additive light pools (window glow on the wall, shop light on the pavement): black until dusk, so not drawn by day */
const POOLS = new Set<string>(['spill', 'pavespill']);

interface Installed { /** frames spent waiting for its programs; undefined once installed */ pending?: number; /** what it drew as last frame (rev) */ was?: number; /** Ultra's close-up: complete, and frames waited */ nearReady?: boolean; nearWait?: number; far?: Partial<Record<MatKey, Arrays>>; farShown?: boolean; near?: THREE.Group | null; nearShown?: boolean; nearBuilding?: boolean; box?: Rect; arrays?: Partial<Record<MatKey, Arrays>>; id: string; group: THREE.Group | null; chunks: Set<string>; building: boolean; gone: boolean }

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
  private next: { set: MergedSet; ids: Set<string>; frames: number; done(): void } | null = null;
  private building: Promise<void> = Promise.resolve(); private nextBuild: Promise<void> | null = null; private frame = 0;
  stats = { built: 0, tris: 0, failed: 0 };

  constructor(private host: HeroHost) {
    this.worker = new Worker(new URL('./heroWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev: MessageEvent<HeroResult>) => { void this.onResult(ev.data); };
    const terrainUrl = new URL(`${host.base}terrain.bin`, location.href).href;
    // the materials (and their textures) start loading now, not when the first hero's arrays arrive: a hero's chunk
    // draws its lod1 shell until the hero is installed (World), so the wait is visible as lower detail
    for (const key of Object.keys(EXT_MATS) as MatKey[]) if (!(host.lod === 2 && key === 'roadgrime')) void this.material(key).catch(() => undefined);
    this.worker.postMessage({ kind: 'road', lod: host.lod, terrainUrl, streetsUrl: new URL(`${host.base}streets.json`, location.href).href, bbox: ROAD_BBOX } satisfies HeroJob);
    void this.placeFronts().catch((e) => console.warn('exteriors fronts', e));
  }

  private async placeFronts() {
    await loadTerrain();
    for (const p of placedGroups(heightAt)) {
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
  update(lod0: (key: string) => boolean, cam?: { x: number; z: number }) {
    this.frame++;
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
    if (cam) this.updateNear(cam);
    for (const h of this.heroes.values()) { const now = (h.group?.visible ? 1 : 0) | (h.farShown ? 2 : 0) | (h.nearShown ? 4 : 0) | (h.pending !== undefined ? 8 : 0) | (h.arrays ? 16 : 0) | (h.near?.visible ? 32 : 0); if (now !== h.was) { h.was = now; this.rev++; this.poolsDirty = true; } }
    this.showMerged();
    // (the mesh, not the material: the warm-up still has to link these programs by day)
    const lit = (this.host.lightsOn?.value ?? 1) > 0.002;
    if (lit === this.lit && !this.poolsDirty) return;
    this.lit = lit; this.poolsDirty = false;
    const pools = (g?: THREE.Group | null) => { if (g?.visible) for (const o of g.children as THREE.Mesh[]) if (POOLS.has(o.userData.key)) o.visible = lit && o.geometry.drawRange.count > 0; };
    pools(this.merged?.group); for (const h of this.heroes.values()) { pools(h.group); pools(h.near); }
  }

  private get merging() { return MERGE; }
  /** the LOD every hero stands at (Ultra's near ones get LOD0 on top) */
  private get standLod(): 0 | 1 | 2 { return this.host.lod === 0 && MERGE ? 1 : this.host.lod; }
  private boxOf(id: string): Rect {
    const bs = (HERO_GROUPS[id] ?? [id]).map((p) => HERO_BUILDINGS[p].bbox);
    return bs.reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])] as Rect, bs[0] as Rect);
  }
  /** which heroes draw their LOD2 and, on Ultra, their LOD0 */
  private updateNear(cam: { x: number; z: number }) {
    if (!MERGE) return;
    for (const h of this.heroes.values()) {
      if (!h.group || !h.arrays) continue;
      const b = (h.box ??= this.boxOf(h.id)), d = Math.hypot(Math.max(b[0] - cam.x, 0, cam.x - b[1]), Math.max(b[2] - cam.z, 0, cam.z - b[3]));
      h.farShown = !!h.far && d > (h.farShown ? FAR_OFF : FAR_ON);
      for (const o of h.group.children) o.visible = !!o.userData.far === h.farShown;
      if (this.host.lod !== 0) continue;
      if (d < NEAR_ON && !h.near && !h.nearBuilding) { h.nearBuilding = true; this.post(h.id, 0, true); }
      if (d > NEAR_DROP && h.near) { this.free(h.near); this.host.parent.remove(h.near); h.near = null; h.nearReady = false; h.nearWait = 0; }
      if (h.near && !h.nearReady) { // drawn, but held back by the build budget until it is complete; LOD1 stands until then
        h.near.visible = h.group.visible && d < NEAR_ON;
        if (!this.host.shown || this.host.shown(h.near) || (h.near.visible && (h.nearWait = (h.nearWait ?? 0) + 1) >= 600)) { h.nearReady = true; h.near.traverse((o) => { o.frustumCulled = true; }); }
      }
      h.nearShown = !!h.near && !!h.nearReady && h.group.visible && d < (h.nearShown ? NEAR_OFF : NEAR_ON);
      if (h.near && h.nearReady) h.near.visible = h.nearShown;
    }
  }
  private post(id: string, lod: 0 | 1 | 2, detail = false) { this.worker.postMessage({ kind: 'hero', id, lod, detail, far: MERGE && !detail && lod < 2, terrainUrl: new URL(`${this.host.base}terrain.bin`, location.href).href, seed: 7 } satisfies HeroJob); }
  /** The next merged set waits here for the build budget: it is drawn, but held back until every part's program has linked. The set before
   *  it stands until then, and the heroes that come with it (`ids`) count as installed only then: their chunks keep the plain shell. */
  private settle() {
    const N = this.next; if (!N) return;
    this.draw(N.set, N.ids);
    // (all of them gone again: nothing to wait for, and the sets behind this one must not wait either)
    const wanted = [...N.ids].some((id) => this.heroes.get(id)?.pending !== undefined);
    if (wanted && !this.host.shown!(N.set.group) && ++N.frames < 600) return;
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
  private showMerged() { if (this.merged) this.draw(this.merged); }
  /** a merged set draws the visible heroes' index runs, and `also` these; written only when that changes */
  private draw(M: MergedSet, also?: ReadonlySet<string>) {
    if (M.rev === this.rev) return;
    M.rev = this.rev;
    const ids = new Set<string>(); for (const h of this.heroes.values()) if ((h.group?.visible || also?.has(h.id)) && h.arrays && !h.nearShown) ids.add(h.farShown ? `${h.id}~far` : h.id);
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
    for (const h of this.heroes.values()) if (h.group && h.arrays) { src.set(h.id, h.arrays); if (h.far) src.set(`${h.id}~far`, h.far); }
    const lod = this.standLod, group = new THREE.Group(), parts = new Map<MatKey, MergedHeroes>(); group.name = 'exteriors_merged'; this.host.parent.add(group);
    // (Low folds small trims into other materials, so its set, a tenth of the size, is merged whole)
    const steps = lod === 2 ? [src] : [...new Set([...src.values()].flatMap((a) => Object.keys(a) as MatKey[]))].map((k) => new Map([...src].flatMap(([id, a]) => (a[k] ? [[id, { [k]: a[k] }] as [string, Partial<Record<MatKey, Arrays>>]] : []))));
    const pace = !!this.merged; let t0 = performance.now(), bytes = 0;
    for (const step of steps) {
      const m = mergeHeroes(step, lod);
      for (const a of Object.values(m.arrays)) bytes += a!.position.byteLength * 2 + a!.uv.byteLength + a!.color.byteLength + a!.index.byteLength;
      // (the meshes own the index they rewrite; indexFor reads the full one)
      const own = Object.fromEntries(Object.entries(m.arrays).map(([k, a]) => [k, { ...a, index: a!.index.slice() }])) as Partial<Record<MatKey, Arrays>>;
      const g = await this.meshes('step', own, false, false);
      for (const o of [...g.children] as THREE.Mesh[]) { parts.set(o.userData.key as MatKey, m); o.geometry.setDrawRange(0, 0); o.frustumCulled = false; group.add(o); }
      if (pace && (performance.now() - t0 > 6 || bytes > 4e6)) { await this.nextFrame(); t0 = performance.now(); bytes = 0; }
    }
    const set: MergedSet = { group, parts, shown: '\0', rev: -1 }, ids = new Set([...this.heroes.values()].filter((h) => h.pending !== undefined && src.has(h.id)).map((h) => h.id));
    if (!ids.size) { this.swap(set); return; } // nothing new to wait for (or no build budget)
    group.userData.whole = true;
    await new Promise<void>((done) => { this.next = { set, ids, frames: 0, done }; });
  }
  private free(g: THREE.Group) {
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); });
  }

  private remove(h: Installed) {
    const g = h.group!; h.group = null;
    this.free(g);
    this.host.parent.remove(g);
    this.heroes.delete(h.id); this.rev++;
    if (h.near) { this.free(h.near); this.host.parent.remove(h.near); h.near = null; }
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
    const c = { lampE: this.host.lampE, lightsOn: this.host.lightsOn, minutes: facadeUniforms.minutes, lampAt: this.host.lampAt, simpleGlass: this.host.lod === 2, ...extra };
    return c as Parameters<typeof buildExtMaterial>[3];
  }
  /** The tier's kit LOD (Ultra 0, High/Medium 1, Low 2). */
  get lod() { return this.host.lod; }
  material(key: MatKey): Promise<THREE.Material> {
    let p = this.mats.get(key);
    if (!p) {
      const def = EXT_MATS[key], tex = (b: string) => this.host.loadTexture(b);
      p = (async () => {
        const maps = def.png ? { albedo: await (extAtlas(def, (b) => this.host.loadTexture(b)) ?? (async () => { const t = await new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}${def.png}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })()), normal: null, orm: null }
          : def.set ? await (async () => { const [albedo, normal, orm] = await Promise.all([tex(`${def.set}/albedo`), tex(`${def.set}/normal`), tex(`${def.set}/orm`)]); return { albedo, normal, orm }; })() : null;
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
        mesh.castShadow = !(mesh.material as THREE.Material).transparent && !NO_CAST.has(key);
        if (key === 'streak' || key === 'lettering') mesh.renderOrder = 3;
      }
      group.add(mesh);
    }
    if (!road && !casters) for (const o of group.children as THREE.Mesh[]) { if (solidCaster(o.material as THREE.Material)) o.castShadow = false; } // the per-hero casters cast
    if (!road && casters) for (const c of mergeCasters(group.children as THREE.Mesh[], (g, m) => new THREE.Mesh(g, m), true)) { c.name = 'ext_caster'; group.add(c); }
    return group;
  }

  private async onResult(r: HeroResult) {
    if (!r.ok) { console.warn('exteriors hero', r.id, r.error); this.stats.failed++; const h = this.heroes.get(r.id); if (h && !r.detail) h.building = false; return; } // (a failed close-up leaves LOD1 standing)
    if (r.kind === 'road') {
      this.road = await this.meshes('exteriors_road', r.arrays, true);
      this.host.parent.add(this.road);
      loadReport.mark(`exteriors road dressing: ${r.stats.tris} tris, ${this.road.children.length} draws, ${r.stats.ms} ms in the worker`);
      return;
    }
    const h = this.heroes.get(r.id); if (!h) return;
    if (r.detail) { // Ultra's close-up: draws only; the LOD1 casters keep casting
      const near = await this.meshes(`exteriors_${r.id}_near`, r.arrays, false, false); h.nearBuilding = false;
      if (h.gone || !h.group || this.heroes.get(r.id) !== h) { this.free(near); return; }
      near.visible = false; near.userData.whole = true; if (this.host.shown) near.traverse((o) => { o.frustumCulled = false; });
      h.near = near; h.nearReady = false; h.nearWait = 0; this.host.parent.add(near);
      return;
    }
    h.building = false;
    if (h.gone) { this.heroes.delete(r.id); return; } // its chunks left while it was building
    const group = await this.meshes(`exteriors_${r.id}`, r.arrays, false);
    if (h.gone || this.heroes.get(r.id) !== h) { group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); return; }
    group.visible = !!this.host.shown && !MERGE; // update() shows it with its chunks' lod0
    if (this.host.shown) { h.pending = 0; if (!MERGE) group.traverse((o) => { o.frustumCulled = false; }); }
    if (this.merging) {
      // only the shadow casters stay per hero (each culls on its own in the cascades)
      for (const o of [...group.children] as THREE.Mesh[]) if (o.name !== 'ext_caster') { group.remove(o); o.geometry.dispose(); }
      if (r.far) { // and a far hero casts from its LOD2
        const g2 = await this.meshes('far', Object.fromEntries(Object.entries(r.far).map(([k, a]) => [k, { ...a }])) as typeof r.far, false);
        for (const o of [...g2.children] as THREE.Mesh[]) if (o.name === 'ext_caster') { o.userData.far = true; o.visible = false; group.add(o); } else o.geometry.dispose();
        if (h.gone || this.heroes.get(r.id) !== h) { this.free(group); return; }
      }
      h.arrays = r.arrays; h.far = r.far; h.group = group; await this.rebuild();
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
