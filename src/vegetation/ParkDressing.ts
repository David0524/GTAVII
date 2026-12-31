/**
 * Park furniture (vegetation stream, oversight queue item 4): benches, park lamps and low hoop fences from the
 * exteriors stream's kit (src/world/exteriors/props.ts, owned by exteriors), placed from parks.json.
 *
 *  benches  parks.json benches [x, z, yaw] (sitter faces local +z, same as the kit)       kit LOD: Ultra 0, High 1, Low 2
 *  lamps    parks.json lamps [x, z]: acorn park lamp, globe lit after dusk
 *  fences   parks.json rails [x0, z0, x1, z1] (park edges, gaps at the walks): the 3D hoop fence within the Madison
 *           Square slice on High/Ultra, the alpha-card hoop fence everywhere else and on Low (~2 tris/m)
 * Everything is merged into one mesh per kit material (a handful of draws for every park).
 *
 * The kit is imported optionally (import.meta.glob): until exteriors' props.ts lands, nothing is built and the
 * engine's own Parks furniture stays. When it builds, `dressed` is true; the engine skips its furniture on that
 * (ENGINE_REQUESTS "From vegetation: 3").
 */
import * as THREE from 'three/webgpu';
import { VEG_NEW, type ViewSet } from './view';
import { TreeBatch } from './TreeBatch';
import { railsHere } from './penn';
import { float } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import type { QualityName } from '../render/textureTiers';

type Arrays = { position: Float32Array | number[]; normal: Float32Array | number[]; uv: Float32Array | number[]; color: Float32Array | number[]; index: Uint32Array | Uint16Array | number[] };
const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 }; // Madison Square

interface Placed { x: number; y: number; z: number; yaw: number; sx: number }
interface Proto { items: Placed[]; tris: number; band: 'near' | 'far' | 'all'; lamp: boolean; parts: { batch: Pile; first: number; casts: boolean }[] }
/** everything of one kit material, before and after it becomes one batch */
interface Pile { mat: THREE.Material; key: string; shapes: THREE.BufferGeometry[]; slots: number[]; mats: number[]; casts: boolean; mesh?: TreeBatch; main: number[]; all: number[]; near: number[]; far: number[] }

/**
 * Each prop is built once through the kit (one bench, one lamp, one 3 m fence unit). Everything of one kit material, benches, lamps
 * and fences at both details, is one TreeBatch: one draw. Which ones show is picked on a 0.5 s tick (radius per tier: Low 40 m).
 * Card fences (2 tris per run) stay merged in one static mesh.
 */
/** full-detail furniture radius (m); ?vegdressold: one detail level to the edge of the radius, all casting (A/B) */
const NEAR_M = 25, DRESS_OLD = typeof location !== 'undefined' && location.search.includes('vegdressold');

/** the rows along Madison Square's paths (tools/vegetation/benches.ts), beside parks.json's own */
let rows: Promise<number[][]> | null = null;
export const benchRows = () => (rows ??= !VEG_NEW ? Promise.resolve([]) : fetch(`${import.meta.env.BASE_URL}vegetation/benches.json`).then((r) => r.json()).then((d) => d.benches as number[][]).catch(() => []));

export class ParkDressing {
  readonly root = new THREE.Group();
  dressed = false;
  private protos: Proto[] = [];
  private piles: Pile[] = []; private shown = new Map<Proto, number>();
  private cardTris = 0;
  private t = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private sc = new THREE.Vector3(); private p = new THREE.Vector3();
  readonly radius: number;
  constructor(private quality: QualityName, private view: ViewSet) {
    this.root.name = 'vegetation:park-dressing';
    this.radius = quality === 'low' ? 40 : quality === 'medium' ? 80 : quality === 'high' ? 150 : 200;
  }

  async build(dataBase: string, loadTex: (base: string) => Promise<THREE.Texture>, lightsOn?: unknown, lawnAt?: (x: number, z: number) => boolean) {
    const props = import.meta.glob('../world/exteriors/props.ts'), mats = import.meta.glob('../world/exteriors/materials.ts'), nodes = import.meta.glob('../world/exteriors/nodes.ts');
    const lp = Object.values(props)[0], lm = Object.values(mats)[0], ln = Object.values(nodes)[0];
    if (!lp || !lm || !ln) return; // kit not merged yet: the engine's Parks furniture stays
    const [P, M, N] = await Promise.all([lp(), lm(), ln()]) as [any, any, any]; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!P.buildPlacedProps) return;
    const data = await fetch(`${dataBase}parks.json`).then((r) => r.json()); data.benches = [...(data.benches ?? []), ...await benchRows()];
    const lod = this.quality === 'ultra' ? 0 : this.quality === 'low' ? 2 : 1;
    const y = (x: number, z: number) => heightAt(x, z) + CURB_HEIGHT;
    const ctx = { lampE: float(0), lightsOn: lightsOn ?? float(0), simpleGlass: lod === 2 };
    const matCache = new Map<string, Promise<THREE.Material | null>>();
    const material = (key: string) => matCache.get(key) ?? matCache.set(key, (async () => {
      const def = M.EXT_MATS[key]; if (!def) return null;
      const maps = def.set ? await Promise.all([loadTex(`${def.set}/albedo`), loadTex(`${def.set}/normal`), loadTex(`${def.set}/orm`)]).then(([albedo, normal, orm]) => ({ albedo, normal, orm })).catch(() => null) : null;
      return N.buildExtMaterial(THREE, def, maps, ctx) as THREE.Material;
    })()).get(key)!;
    const geom = (a: Arrays) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(a.position as number[], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(a.normal as number[], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv as number[], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(a.color as number[], 3));
      const idx = a.index as ArrayLike<number>;
      g.setIndex(new THREE.BufferAttribute((a.position as ArrayLike<number>).length / 3 > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
      g.computeBoundingSphere();
      return g;
    };
    // fences: clamp each run 0.15 m into the lawn (never over the pavers), split into 3 m units near the slice
    const benches: Placed[] = (data.benches ?? []).map(([x, z, yaw]: number[]) => ({ x, y: y(x, z), z, yaw, sx: 1 }));
    const lamps: Placed[] = (data.lamps ?? []).map(([x, z]: number[]) => ({ x, y: y(x, z), z, yaw: 0, sx: 1 }));
    const units: Placed[] = [], cards: { id: string; x: number; y: number; z: number; yaw: number; len: number }[] = [];
    for (const [ax, az, bx, bz] of railsHere(data.rails)) {
      let x0 = ax, z0 = az, x1 = bx, z1 = bz; const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) continue;
      const nx = -(z1 - z0) / L, nz = (x1 - x0) / L, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (lawnAt) { const s = lawnAt(mx + nx, mz + nz) ? 1 : lawnAt(mx - nx, mz - nz) ? -1 : 0; x0 += nx * 0.15 * s; z0 += nz * 0.15 * s; x1 += nx * 0.15 * s; z1 += nz * 0.15 * s; }
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);
      const inSlice = mx > SLICE.minX && mx < SLICE.maxX && mz > SLICE.minZ && mz < SLICE.maxZ;
      if (inSlice && lod < 2) {
        const n = Math.max(1, Math.round(L / 3)), piece = L / n;
        for (let k = 0; k < n; k++) { const t = k / n, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; units.push({ x: px, y: y(px, pz), z: pz, yaw, sx: piece / 3 }); }
      } else cards.push({ id: 'hoopfence_card', x: x0, y: y(x0, z0), z: z0, yaw, len: L });
    }
    // past NEAR_M every tier but Low draws the kit's lightest version, and distant fences cast no shadow: 14 mm rods were 800
    // triangles per 3 m out to 200 m on Ultra (225k drawn, 218k more in the shadow passes; 2026-12-23)
    const bands: ['near' | 'far' | 'all', number][] = lod < 2 && !DRESS_OLD ? [['near', lod], ['far', 2]] : [['all', lod]];
    // prototypes: one of each, at the origin, split by kit material
    const piles = new Map<string, Pile>(), up = new THREE.Vector3(0, 1, 0);
    for (const [band, lv] of bands) for (const [item, list] of [[{ id: 'bench', seed: 7 }, benches], [{ id: 'parklamp' }, lamps], [{ id: 'hoopfence', len: 3, seed: 3 }, units]] as const) {
      if (!list.length) continue;
      const proto: Proto = { items: list, tris: 0, band, lamp: item.id === 'parklamp', parts: [] };
      for (const [key, a] of Object.entries(P.buildPlacedProps([{ x: 0, y: 0, z: 0, yaw: 0, ...item }], lv).finish() as Record<string, Arrays>)) {
        if (!a?.position || !(a.position as ArrayLike<number>).length) continue;
        const mat = await material(key); if (!mat) continue;
        const pile = piles.get(key) ?? piles.set(key, { mat, key, shapes: [], slots: [], mats: [], casts: false, main: [], all: [], near: [], far: [] }).get(key)!, casts = key !== 'globe' && !(band === 'far' && item.id === 'hoopfence');
        proto.parts.push({ batch: pile, first: pile.slots.length, casts }); pile.casts ||= casts; const slot = pile.shapes.push(geom(a)) - 1;
        for (const it of list) { pile.slots.push(slot); this.m.compose(this.p.set(it.x, it.y, it.z), this.q.setFromAxisAngle(up, it.yaw), this.sc.set(it.sx, 1, 1)); pile.mats.push(...this.m.elements); }
        proto.tris += (a.index as ArrayLike<number>).length / 3;
      }
      this.protos.push(proto);
    }
    for (const q of piles.values()) { q.mesh = new TreeBatch(`vegetation:dress:${q.key}`, q.shapes, Uint8Array.from(q.slots), Float32Array.from(q.mats), q.mat, this.view); q.mesh.castShadow = q.casts; this.piles.push(q); this.root.add(q.mesh); }
    // card fences: merged, 2 tris per run
    if (cards.length) for (const [key, a] of Object.entries(P.buildPlacedProps(cards, lod).finish() as Record<string, Arrays>)) {
      if (!a?.position || !(a.position as ArrayLike<number>).length) continue;
      const mat = await material(key); if (!mat) continue;
      const mesh = new THREE.Mesh(geom(a), mat); mesh.receiveShadow = true; mesh.name = `vegetation:dress:cards:${key}`;
      this.root.add(mesh); this.cardTris += (a.index as ArrayLike<number>).length / 3;
    }
    this.dressed = this.root.children.length > 0;
  }

  /** pick the props within the tier's radius (0.5 s tick) */
  update(dt: number, cam: THREE.Vector3, view: ViewSet, turned = false) {
    if (((this.t -= dt) > 0 && !turned) || !this.protos.length) return;
    this.t = 0.5;
    const R = this.radius; for (const q of this.piles) { q.main = []; q.all = []; q.near = []; q.far = []; }
    for (const pr of this.protos) {
      let seen = 0;
      pr.items.forEach((it, i) => {
        const d = Math.hypot(it.x - cam.x, it.z - cam.z); if (d > R || (pr.band === 'near' && d > NEAR_M) || (pr.band === 'far' && d <= NEAR_M)) return;
        const pass = view.sees(it.x, it.y + 2, it.z, 3.6); if (pass) seen++;
        // far cascades (13 cm a texel and up): only the lamp posts show
        for (const { batch: q, first, casts } of pr.parts) { const id = first + i; q.all.push(id); if (pass) q.main.push(id); if (casts) { q.near.push(id); if (pr.lamp) q.far.push(id); } }
      });
      this.shown.set(pr, seen);
    }
    for (const q of this.piles) q.mesh!.setLists(q.main, q.all, q.near, q.far);
  }

  /** visible instanced tris plus the merged card fences */
  get tris() { return this.protos.reduce((s, p) => s + p.tris * (this.shown.get(p) ?? 0), 0) + this.cardTris; }
  get draws() { return this.root.children.filter((c) => c.visible).length; }
}
