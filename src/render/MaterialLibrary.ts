/**
 * PBR material library, runtime side (PBR step 2). Sets are built by tools/textures/materials.ts from
 * content/materials.json (CC0, ambientCG) into public/textures/materials/<id>/{albedo,normal,orm} (KTX2, tiered by
 * quality via Textures.ts). Every set is square and shares one size per tier, so sets combine into texture arrays.
 *
 *   const lib = materialLibrary(renderer, quality);
 *   const brick = await lib.set('brick_tenement');               // { albedo, normal, orm, tile, mean }
 *   const ground = await lib.array(['asphalt_road', 'sidewalk']); // { albedo, normal, orm } CompressedArrayTextures
 *
 * Shaders use `pbrArrayLayer()`: TextureNodes on 1×1 placeholder arrays that are swapped for the real arrays when
 * they arrive (one recompile), plus a `ready` uniform (0 → 1) so materials can blend PBR in without a pop to
 * placeholder values. ORM channels: R = AO, G = roughness, B = metalness, A = height.
 */
import * as THREE from 'three/webgpu';
import { texture, uniform, select } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;
import { hasFirst, loadTexture, type QualityName } from './Textures';
import { bands, canBand, reserve, sendBands, type Mip } from './bandUpload';
import { queueFine, mipBytes } from './fineTextures';

export interface MaterialSetInfo { id: string; tile: number; source: string; use: string; /** mean linear albedo (for detail-ratio shading) */ mean?: [number, number, number] }
export interface MaterialSet { albedo: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; tile: number; mean: [number, number, number] }
export interface MaterialArray { albedo: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; ids: string[]; tiles: number[]; means: [number, number, number][]; /** mip levels in the chain (read before the CPU chain is dropped) */ levels: number }
type Map3 = 'albedo' | 'normal' | 'orm';

/**
 * Stack same-size, same-format compressed textures (each with a full mip chain) into one CompressedArrayTexture.
 * Mip level i of the array holds every layer's level i back to back, which is the layout three uploads with
 * compressedTexImage3D / writeTexture. Exported for interiors' per-type arrays (docs/TEXTURES.md).
 */
export function assembleArray(layers: THREE.Texture[]): THREE.Texture {
  const ts = layers as THREE.CompressedTexture[];
  const f = ts[0];
  if (!f.mipmaps?.length) throw new Error('assembleArray: layer 0 has no mip chain (not a compressed texture)');
  for (const t of ts) {
    if (t.format !== f.format || t.mipmaps.length !== f.mipmaps.length || (t.mipmaps[0] as { width: number }).width !== (f.mipmaps[0] as { width: number }).width) {
      throw new Error('assembleArray: layers differ in format, size or mip count');
    }
  }
  const mips = (f.mipmaps as { data: ArrayBufferView; width: number; height: number }[]).map((m0, level) => {
    const parts = ts.map((t) => (t.mipmaps[level] as { data: Uint8Array }).data);
    const n = parts.reduce((s, p) => s + p.byteLength, 0);
    const data = new Uint8Array(n); let o = 0;
    for (const p of parts) { data.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), o); o += p.byteLength; }
    return { data, width: m0.width, height: m0.height };
  });
  const arr = new THREE.CompressedArrayTexture(mips as never, mips[0].width, mips[0].height, ts.length, f.format, f.type);
  arr.colorSpace = f.colorSpace; arr.wrapS = arr.wrapT = THREE.RepeatWrapping;
  arr.anisotropy = f.anisotropy; arr.minFilter = THREE.LinearMipmapLinearFilter; arr.magFilter = THREE.LinearFilter;
  arr.generateMipmaps = false; arr.needsUpdate = true;
  return arr;
}

/** An array sized for `layers` (their format, size and mips) with nothing in it yet: putLayer fills it one by one
 *  (pageCopy), or bandUpload.ts straight on the card. */
export function emptyArray(layers: THREE.Texture[], pageCopy = true): THREE.CompressedArrayTexture {
  const ts = layers as THREE.CompressedTexture[], f = ts[0];
  for (const t of ts) if (t.format !== f.format || t.mipmaps.length !== f.mipmaps.length || t.mipmaps[0].width !== f.mipmaps[0].width) throw new Error('emptyArray: layers differ in format, size or mip count');
  const mips = f.mipmaps.map((m) => ({ data: new Uint8Array(pageCopy ? (m.data as unknown as Uint8Array).byteLength * ts.length : 0), width: m.width, height: m.height }));
  const arr = new THREE.CompressedArrayTexture(mips as never, mips[0].width, mips[0].height, ts.length, f.format, f.type);
  arr.colorSpace = f.colorSpace; arr.wrapS = arr.wrapT = THREE.RepeatWrapping; arr.anisotropy = f.anisotropy;
  arr.minFilter = THREE.LinearMipmapLinearFilter; arr.magFilter = THREE.LinearFilter; arr.generateMipmaps = false;
  return arr;
}
/** Layer k from a texture, whose own mips are let go; only this layer goes to the GPU at the next upload. */
export function putLayer(arr: THREE.CompressedArrayTexture, from: THREE.Texture, k: number) {
  const t = from as THREE.CompressedTexture;
  t.mipmaps.forEach((m, l) => { const d = m.data as unknown as Uint8Array; (arr.mipmaps[l].data as unknown as Uint8Array).set(d, d.byteLength * k); });
  t.mipmaps = [] as never; t.dispose();
  arr.addLayerUpdate(k); arr.needsUpdate = true;
}

const keepCpu = () => typeof location !== 'undefined' && location.search.includes('keepcpu');
/** Drop a compressed (array) texture's CPU mip chain once the renderer has uploaded it (it is never re-uploaded). */
function dropMipsAfterUpload<T extends THREE.Texture>(t: T): T {
  if (keepCpu()) return t;
  const prev = t.onUpdate;
  t.onUpdate = (tex: THREE.Texture) => {
    prev?.call(t, tex);
    const c = tex as unknown as THREE.CompressedTexture;
    if (c.mipmaps?.length) c.mipmaps = [] as never;
    t.onUpdate = prev ?? null;
  };
  return t;
}

/**
 * One array out of single files that share size and format (streets' ground and covers): from their small first files at once, the
 * tier's own beside it later (fineTextures.ts), one band of one layer a frame, and `use` is called again with that once it is complete.
 * Without first files (dev, a folder not in FIRST of tools/load/first.ts) or on Low the tier's own come at once. `use` puts the array
 * into the texture nodes; same format and layer count, so nothing recompiles. The page keeps no copy.
 */
export async function loadLayers(renderer: THREE.Renderer, urls: string[], o: { quality: QualityName; name: string; colorSpace?: string; anisotropy?: number; use(a: THREE.Texture): void }): Promise<void> {
  const get = (late: boolean) => Promise.all(urls.map((u) => loadTexture(renderer, u, { quality: o.quality, upload: false, ...(late ? { full: true, late: true } : {}) })));
  const free = (t: THREE.Texture) => { if (!keepCpu()) (t as THREE.CompressedTexture).mipmaps = [] as never; t.dispose(); };
  const style = <T extends THREE.Texture>(a: T): T => { a.colorSpace = (o.colorSpace ?? THREE.NoColorSpace) as never; a.name = `${o.name}[${urls.length}]`; a.anisotropy = o.anisotropy ?? (o.quality === 'low' ? 2 : 8); return a; };
  const small = await get(false), first = dropMipsAfterUpload(style(assembleArray(small))); small.forEach(free); o.use(first);
  if (o.quality === 'low' || !(await hasFirst(urls[0]))) return;
  queueFine({ url: urls[0], load: async () => {
    const all = await get(true), mips = all.map((t) => (t as THREE.CompressedTexture).mipmaps as unknown as Mip[]), direct = mips.every((m) => canBand(renderer, m));
    let b: THREE.CompressedArrayTexture | null = null;
    const steps = direct ? mips.flatMap((m, k) => bands(m, k).map((step, i, of) => () => {
      if (!b) { b = style(emptyArray(all, false)); reserve(renderer, b); }
      const sent = sendBands(renderer, b, step); if (i === of.length - 1) free(all[k]); return sent;
    })) : all.map((t, k) => () => { const g = b ??= style(emptyArray(all)); putLayer(g, t, k); (renderer as unknown as { initTexture(t: THREE.Texture): void }).initTexture(g); return mipBytes(g, all.length); });
    return [...steps, () => { o.use(b!); if (!keepCpu()) b!.mipmaps = [] as never; first.dispose(); }];
  } });
}

const libs = new Map<string, ReturnType<typeof create>>();
export function materialLibrary(renderer: THREE.Renderer, quality: QualityName) {
  const k = quality; // one renderer per page
  return libs.get(k) ?? libs.set(k, create(renderer, quality)).get(k)!;
}

function create(renderer: THREE.Renderer, quality: QualityName) {
  const base = 'textures/materials';
  let indexP: Promise<Map<string, MaterialSetInfo>> | null = null;
  const index = () => indexP ??= fetch(`${import.meta.env.BASE_URL}${base}/index.json`).then((r) => r.json())
    .then((j: { sets: MaterialSetInfo[] }) => new Map(j.sets.map((s) => [s.id, s])));
  const sets = new Map<string, Promise<MaterialSet>>();
  /** full: the tier's own files; else the small first ones where they exist (tools/load/first.ts) */
  const set = (id: string, full = true) => sets.get(id + full) ?? sets.set(id + full, (async () => {
    const info = (await index()).get(id);
    if (!info) throw new Error(`material set ${id} is not in ${base}/index.json`);
    const [albedo, normal, orm] = await Promise.all((['albedo', 'normal', 'orm'] as Map3[]).map((m) => loadTexture(renderer, `${base}/${id}/${m}`, { quality, upload: false, full })));
    // normal/ORM are capped at 1K (repo policy) while albedo goes to 2K: arrays need one size per map, which holds.
    return { albedo, normal, orm, tile: info.tile, mean: info.mean ?? [0.5, 0.5, 0.5] };
  })()).get(id + full)!;
  /** full: the tier's own files; else the small first ones (tools/load/first.ts) where they exist */
  const array = async (ids: string[], full = true): Promise<MaterialArray> => {
    const all = await Promise.all(ids.map((id) => set(id, full)));
    const out: MaterialArray = {
      albedo: dropMipsAfterUpload(assembleArray(all.map((s) => s.albedo))), normal: dropMipsAfterUpload(assembleArray(all.map((s) => s.normal))),
      orm: dropMipsAfterUpload(assembleArray(all.map((s) => s.orm))), ids, tiles: all.map((s) => s.tile), means: all.map((s) => s.mean),
      levels: (all[0].albedo as THREE.CompressedTexture).mipmaps?.length ?? 1,
    };
    // named for the texture census (PERF 9.4 gate: these were the unnamed 512² compressed uploads besides the 2D ones)
    out.albedo.name = `matlib:albedo[${ids.length}]`; out.normal.name = `matlib:normal[${ids.length}]`; out.orm.name = `matlib:orm[${ids.length}]`;
    // perf (High heap, PERF 2026-12-10): the per-set layers were cached with their CPU mip chains (~35 MB) after being
    // copied into the arrays. Nothing draws a layer, so forget them; a later array asking for the same set refetches it
    // (HTTP cache). ?keepcpu keeps them.
    if (!keepCpu()) for (const id of ids) { sets.delete(id + full); }
    if (!keepCpu()) for (const s of all) for (const t of [s.albedo, s.normal, s.orm]) { (t as THREE.CompressedTexture).mipmaps = [] as never; t.dispose(); }
    return out;
  };
  /** a set's full maps behind everything else, not kept (the caller takes their mips) */
  const fresh = async (id: string): Promise<MaterialSet> => {
    const info = (await index()).get(id); if (!info) throw new Error(`material set ${id} is not in ${base}/index.json`);
    const [albedo, normal, orm] = await Promise.all((['albedo', 'normal', 'orm'] as Map3[]).map((m) => loadTexture(renderer, `${base}/${id}/${m}`, { quality, upload: false, full: true, late: true })));
    return { albedo, normal, orm, tile: info.tile, mean: info.mean ?? [0.5, 0.5, 0.5] };
  };
  const upload = (t: THREE.Texture) => (renderer as unknown as { initTexture(t: THREE.Texture): void }).initTexture(t);
  return { index, set, array, fresh, upload, quality, renderer };
}

/** 1×1×n placeholder array: lets a material compile before the real array arrives. */
function placeholder(n: number, rgba: [number, number, number, number], color: boolean) {
  const data = new Uint8Array(4 * n);
  for (let i = 0; i < n; i++) data.set(rgba, i * 4);
  const t = new THREE.DataArrayTexture(data, 1, 1, n);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

/**
 * Shader-side handle on a material array. `sample(map, uv, layer)` makes a texture node on a 1×1 placeholder array
 * and remembers it; `load(lib)` swaps the real array into every node made (one recompile), sets the per-layer
 * tile/mean uniforms and raises `ready` 0 → 1 so materials blend PBR in instead of popping to placeholder values.
 * (A node made with `.sample()` is a clone holding its own `value`, which is why sampling goes through here.)
 */
export function pbrArrayLayer(ids: string[]) {
  const n = ids.length;
  const ph: Record<Map3, THREE.Texture> = {
    albedo: placeholder(n, [255, 255, 255, 255], true), normal: placeholder(n, [128, 128, 255, 255], false), orm: placeholder(n, [255, 200, 0, 128], false),
  };
  const made: { map: Map3; node: { value: THREE.Texture } }[] = [];
  const ready = uniform(0);
  const lowLevel = uniform(0);
  const tiles = ids.map(() => uniform(1));
  const means = ids.map(() => uniform(new THREE.Vector3(1, 1, 1)));
  /** Pick a per-layer node by a (float) layer index node. */
  const pick = <T,>(list: T[], layer: Node) => list.slice(1).reduce((acc: Node, v, i) => select(layer.greaterThan(i + 0.5), v as Node, acc), list[0] as Node);
  return {
    ids, ready, tiles, means, pick,
    /** Mip level that keeps ~16 texels per tile: `sample(..., lowLevel)` gives a set's low-frequency part, which
     *  callers divide out (high-pass) so a stock set's large blotches don't repeat on the tile grid. */
    lowLevel,
    sample(map: Map3, uvNode: Node, layer: Node, level?: Node): Node {
      let t = texture(ph[map], uvNode).depth(layer);
      if (level !== undefined) t = t.level(level);
      made.push({ map, node: t as unknown as { value: THREE.Texture } });
      return t as unknown as Node;
    },
    async load(lib: ReturnType<typeof materialLibrary>) {
      const use = (a: MaterialArray) => { for (const m of made) m.node.value = a[m.map]; lowLevel.value = Math.max(0, a.levels - 5); };
      const a = await lib.array(ids, false);
      use(a);
      // the full arrays later, beside the first ones, a layer's one map a frame; shown once complete (fineTextures.ts). Same
      // format and layer count, so no material or pipeline changes
      if (lib.quality !== 'low' && await hasFirst(`textures/materials/${ids[0]}/albedo`)) queueFine({ url: `materials/${ids.join('+')}`, load: async () => {
        // the street's two sets together, the walls' five one after the other
        const all: MaterialSet[] = ids.length <= 2 ? await Promise.all(ids.map((id) => lib.fresh(id))) : []; if (!all.length) for (const id of ids) all.push(await lib.fresh(id));
        const maps: Map3[] = ['albedo', 'normal', 'orm'], b = {} as Record<Map3, THREE.CompressedArrayTexture>;
        const mipsOf = (m: Map3, k: number) => (all[k][m] as THREE.CompressedTexture).mipmaps as unknown as Mip[];
        const steps = maps.every((m) => ids.every((_, k) => canBand(lib.renderer, mipsOf(m, k)))) ? maps.flatMap((m) => ids.flatMap((_, k) => bands(mipsOf(m, k), k).map((step, i, of) => () => {
          if (!b[m]) { b[m] = emptyArray(all.map((s) => s[m]), false); b[m].name = `matlib:${m}[${n}]`; reserve(lib.renderer, b[m]); }
          const sent = sendBands(lib.renderer, b[m], step); if (i === of.length - 1) { (all[k][m] as THREE.CompressedTexture).mipmaps = [] as never; all[k][m].dispose(); }
          return sent;
        }))) : maps.flatMap((m) => ids.map((_, k) => () => {
          const grow = b[m] ??= emptyArray(all.map((s) => s[m])); if (!k) grow.name = `matlib:${m}[${n}]`;
          putLayer(grow, all[k][m], k); lib.upload(grow); return mipBytes(grow, n);
        }));
        return [...steps, () => {
          use({ ...a, ...b, levels: b.albedo.mipmaps.length });
          for (const m of maps) { b[m].mipmaps = [] as never; a[m].dispose(); }
        }];
      } });
      a.tiles.forEach((t, i) => { tiles[i].value = t; });
      a.means.forEach((m, i) => means[i].value.set(m[0], m[1], m[2]));
      ready.value = 1;
      return a;
    },
  };
}
