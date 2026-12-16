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
import { float } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import type { QualityName } from '../render/textureTiers';

type Arrays = { position: Float32Array | number[]; normal: Float32Array | number[]; uv: Float32Array | number[]; color: Float32Array | number[]; index: Uint32Array | Uint16Array | number[] };
const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 }; // Madison Square

export class ParkDressing {
  readonly root = new THREE.Group();
  dressed = false;
  tris = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:park-dressing'; }

  async build(dataBase: string, loadTex: (base: string) => Promise<THREE.Texture>, lightsOn?: unknown) {
    const props = import.meta.glob('../world/exteriors/props.ts'), mats = import.meta.glob('../world/exteriors/materials.ts'), nodes = import.meta.glob('../world/exteriors/nodes.ts');
    const lp = Object.values(props)[0], lm = Object.values(mats)[0], ln = Object.values(nodes)[0];
    if (!lp || !lm || !ln) return; // kit not merged yet: the engine's Parks furniture stays
    const [P, M, N] = await Promise.all([lp(), lm(), ln()]) as [any, any, any]; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!P.buildPlacedProps) return;
    const data = await fetch(`${dataBase}parks.json`).then((r) => r.json());
    const lod = this.quality === 'ultra' ? 0 : this.quality === 'low' ? 2 : 1;
    const y = (x: number, z: number) => heightAt(x, z) + CURB_HEIGHT;
    const items: { id: string; x: number; y: number; z: number; yaw: number; len?: number; seed?: number }[] = [];
    // parks.json benches face the walk since engine 6a074a97 (1.2 m clear of rails and stairs); the kit's sitter faces local +z
    for (const [x, z, yaw] of data.benches ?? []) items.push({ id: 'bench', x, y: y(x, z), z, yaw, seed: Math.round(x * 7 + z) });
    for (const [x, z] of data.lamps ?? []) items.push({ id: 'parklamp', x, y: y(x, z), z, yaw: 0 });
    for (const [x0, z0, x1, z1] of data.rails ?? []) {
      const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.5) continue;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const inSlice = mx > SLICE.minX && mx < SLICE.maxX && mz > SLICE.minZ && mz < SLICE.maxZ;
      items.push({ id: inSlice && lod < 2 ? 'hoopfence' : 'hoopfence_card', x: x0, y: y(x0, z0), z: z0, yaw: Math.atan2(-(z1 - z0), x1 - x0), len, seed: Math.round(x0 * 3 + z0) });
    }
    // one kit per cell, so each cell's meshes frustum-cull on their own (all parks merged would always draw); cells are
    // large (draws = visible cells x kit materials): 900 m on Low (draws matter most on phones), 600 m elsewhere
    const CELL = this.quality === 'low' ? 900 : 600;
    const cells = new Map<string, typeof items>();
    for (const it of items) { const k = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(it); }
    const ctx = { lampE: float(0), lightsOn: lightsOn ?? float(0), simpleGlass: lod === 2 };
    const matCache = new Map<string, Promise<THREE.Material | null>>();
    const material = (key: string) => matCache.get(key) ?? matCache.set(key, (async () => {
      const def = M.EXT_MATS[key]; if (!def) return null;
      const maps = def.set ? await Promise.all([loadTex(`${def.set}/albedo`), loadTex(`${def.set}/normal`), loadTex(`${def.set}/orm`)]).then(([albedo, normal, orm]) => ({ albedo, normal, orm })).catch(() => null) : null;
      return N.buildExtMaterial(THREE, def, maps, ctx) as THREE.Material;
    })()).get(key)!;
    for (const cellItems of cells.values()) for (const [key, a] of Object.entries(P.buildPlacedProps(cellItems, lod).finish() as Record<string, Arrays>)) {
      if (!a || !a.position || !(a.position as ArrayLike<number>).length) continue;
      const mat = await material(key); if (!mat) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(a.position as number[], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(a.normal as number[], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv as number[], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(a.color as number[], 3));
      const idx = a.index as ArrayLike<number>;
      g.setIndex(new THREE.BufferAttribute((a.position as ArrayLike<number>).length / 3 > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = key !== 'globe'; mesh.receiveShadow = true; mesh.name = `vegetation:dress:${key}`;
      this.root.add(mesh); this.tris += idx.length / 3;
    }
    this.dressed = this.root.children.length > 0;
  }

  /** meshes in view are what draw; this counts all built (cells x materials) */
  get draws() { return this.root.children.length; }
}
