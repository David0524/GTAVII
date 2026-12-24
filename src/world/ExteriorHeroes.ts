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
import type { Arrays, MatKey } from './exteriors/kit';
import { casterMaterial, mergeCasters, mergePositions, solidCaster } from '../render/shadowCaster';
import { SHADOW_ONLY_LAYER } from '../render/warmup';
import type { HeroCut, Rect } from './heroCut';
import type { HeroJob, HeroResult } from './heroWorker';
import { powerAt } from './PowerGrid';
import { loadReport } from '../engine/debug/LoadReport';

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
const NO_CAST = new Set<string>(['clearglass', 'streak', 'lettering', 'fascia', 'signs', 'papers', 'wire', 'spikes']);

/** The slice's road-dressing box (exteriors' board rig), world x0, x1, z0, z1. */
export const ROAD_BBOX: [number, number, number, number] = [-130, 175, -135, 75];

/** Shell cut regions per hero group: the footprint box, or (collapse 'faces') thin slabs along each street face so the
 *  shell's roof and court walls stay (exteriors' board injector, same numbers). Detail is cut 1.6 m further out. */
export function heroCuts(): HeroCut[] {
  const out: HeroCut[] = [];
  for (const [id, parts] of Object.entries(HERO_GROUPS)) {
    const spec = HERO_BUILDINGS[parts[0]]; if (!spec) continue;
    const bb = parts.map((p) => HERO_BUILDINGS[p].bbox).reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])]);
    const faces = (grow: number): Rect[] => spec.faces.filter((f) => f.kind === 'street').map((f) => [Math.min(f.a[0], f.b[0]) - grow, Math.max(f.a[0], f.b[0]) + grow, Math.min(f.a[1], f.b[1]) - grow, Math.max(f.a[1], f.b[1]) + grow]);
    const byFaces = spec.collapse === 'faces';
    out.push({ id, rects: byFaces ? faces(0.35) : [bb as Rect], detailRects: byFaces ? faces(1.6) : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]] });
  }
  return out;
}

interface Installed { /** frames spent waiting for its programs; undefined once installed */ pending?: number; id: string; group: THREE.Group | null; chunks: Set<string>; building: boolean; gone: boolean }

export class ExteriorHeroes {
  readonly heroIds = new Set<string>();
  readonly onHeroesChanged = new Set<(ids: ReadonlySet<string>) => void>();
  readonly cuts = heroCuts();
  private heroes = new Map<string, Installed>();
  private worker: Worker;
  private mats = new Map<MatKey, Promise<THREE.Material>>();
  private road: THREE.Group | null = null;
  stats = { built: 0, tris: 0, failed: 0 };

  constructor(private host: HeroHost) {
    this.worker = new Worker(new URL('./heroWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev: MessageEvent<HeroResult>) => { void this.onResult(ev.data); };
    const terrainUrl = new URL(`${host.base}terrain.bin`, location.href).href;
    // the materials (and their textures) start loading now, not when the first hero's arrays arrive: a hero's chunk
    // draws its lod1 shell until the hero is installed (World), so the wait is visible as lower detail
    for (const key of Object.keys(EXT_MATS) as MatKey[]) if (!(host.lod === 2 && key === 'roadgrime')) void this.material(key).catch(() => undefined);
    this.worker.postMessage({ kind: 'road', lod: host.lod, terrainUrl, streetsUrl: new URL(`${host.base}streets.json`, location.href).href, bbox: ROAD_BBOX } satisfies HeroJob);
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
        this.worker.postMessage({ kind: 'hero', id, lod: this.host.lod, terrainUrl: new URL(`${this.host.base}terrain.bin`, location.href).href, seed: 7 } satisfies HeroJob);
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
  update(lod0: (key: string) => boolean) {
    for (const h of this.heroes.values()) {
      if (!h.group) continue;
      if (h.pending === undefined) { h.group.visible = [...h.chunks].some(lod0); continue; }
      // in the scene, but held back by the build budget until every part's program has linked; its chunks keep the plain
      // shell until then. 600: a hero in a hidden scene is never drawn, and must not hold its chunks for good
      if (!this.host.shown!(h.group) && ++h.pending < 600) continue;
      h.pending = undefined; h.group.traverse((o) => { o.frustumCulled = true; }); h.group.visible = [...h.chunks].some(lod0);
      this.heroIds.add(h.id); this.changed();
    }
  }

  private remove(h: Installed) {
    const g = h.group!; h.group = null;
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); });
    this.host.parent.remove(g);
    this.heroes.delete(h.id);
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
    const c = { lampE: this.host.lampE, lightsOn: this.host.lightsOn, lampAt: this.host.lampAt, power: powerAt(), simpleGlass: this.host.lod === 2, ...extra };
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
        return buildExtMaterial(THREE, def, maps, this.ctx({})) as THREE.Material;
      })();
      this.mats.set(key, p);
    }
    return p;
  }

  private async meshes(name: string, arrays: Partial<Record<MatKey, Arrays>>, road: boolean): Promise<THREE.Group> {
    const group = new THREE.Group(); group.name = name;
    for (const [key, a] of Object.entries(arrays) as [MatKey, Arrays][]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
      g.setIndex(new THREE.BufferAttribute(a.index, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, await this.material(key)); mesh.name = `ext_${key}`;
      mesh.receiveShadow = true;
      if (road) mesh.renderOrder = 2;
      else {
        // (transparent parts, neon glow and halos among them, cast nothing)
        mesh.castShadow = !(mesh.material as THREE.Material).transparent && !NO_CAST.has(key);
        if (key === 'streak' || key === 'lettering') mesh.renderOrder = 3;
      }
      group.add(mesh);
    }
    if (!road) for (const c of mergeCasters(group.children as THREE.Mesh[], (g, m) => new THREE.Mesh(g, m), true)) { c.name = 'ext_caster'; group.add(c); }
    return group;
  }

  private async onResult(r: HeroResult) {
    if (!r.ok) { console.warn('exteriors hero', r.id, r.error); this.stats.failed++; const h = this.heroes.get(r.id); if (h) h.building = false; return; }
    if (r.kind === 'road') {
      this.road = await this.meshes('exteriors_road', r.arrays, true);
      this.host.parent.add(this.road);
      loadReport.mark(`exteriors road dressing: ${r.stats.tris} tris, ${this.road.children.length} draws, ${r.stats.ms} ms in the worker`);
      return;
    }
    const h = this.heroes.get(r.id); if (!h) return;
    h.building = false;
    if (h.gone) { this.heroes.delete(r.id); return; } // its chunks left while it was building
    const group = await this.meshes(`exteriors_${r.id}`, r.arrays, false);
    if (h.gone || this.heroes.get(r.id) !== h) { group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); return; }
    group.visible = !!this.host.shown; // update() shows it with its chunks' lod0
    if (this.host.shown) { h.pending = 0; group.traverse((o) => { o.frustumCulled = false; }); }
    h.group = group; this.host.parent.add(group);
    this.stats.built++; this.stats.tris += r.stats.tris;
    group.userData = { hero: r.id, tris: r.stats.tris, lod: this.host.lod, oy: r.stats.oy };
    loadReport.mark(`exteriors hero ${r.id}: LOD${this.host.lod}, ${r.stats.tris} tris, ${group.children.length} draws, ${r.stats.ms} ms in the worker`);
    group.userData.whole = true;
    if (!this.host.shown) { this.heroIds.add(r.id); this.changed(); }
  }
}
