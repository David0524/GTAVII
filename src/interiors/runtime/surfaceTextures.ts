/**
 * CC0 surface textures for interiors (src/interiors/props/textures.json, fetched by tools/interiors/fetchTextures.ts;
 * ambientCG and Poly Haven, licences in docs/licenses/ASSETS.md). An interim interiors-only path until the engine's
 * shared PBR library (ENGINE_REQUESTS 9) exists; the slot names map one-to-one onto that library later.
 *
 * Two 512x512 texture arrays: albedo (sRGB) and detail (r,g = tangent normal xy, b = AO, a = roughness). The interior
 * material samples them by layer: 'replace' patterns (planks, tile, brick, terrazzo, concrete, lino, parquet) take the
 * texture's structure, tinted by the authored vertex colour over the texture's mean colour; 'detail' patterns keep their
 * procedural layout and take only the texture's luminance variation. The normal and AO maps become cavity shading,
 * because the interior material is unlit (baked light).
 */
import * as THREE from 'three/webgpu';
import { queueFine } from '../../render/fineTextures';
import { loadSlot, type SlotJob, type SlotLayers } from './surfacePack';
import baseManifest from '../props/textures.json';
import ultraManifest from '../props/texturesUltra.json';

/** Base slots (every tier); useUltraSlots() appends the Ultra-only photoscanned sets (texturesUltra.json) before the
 *  material is built, so Low/Medium/High and phones keep exactly the base layers. */
const manifest: Record<string, unknown> = { ...(baseManifest as Record<string, unknown>) };
export const SLOTS = Object.keys(manifest);
export const slotIndex = (name: string) => SLOTS.indexOf(name);
let N = Math.max(1, SLOTS.length); let S = 4;   // 4 x 4 grey stand-ins until loadSurfaceTextures sizes the arrays (was 512: ~70 MB at import)

function blank(fill: number[]) { const d = new Uint8Array(S * S * N * 4); for (let i = 0; i < d.length; i += 4) { d[i] = fill[0]; d[i + 1] = fill[1]; d[i + 2] = fill[2]; d[i + 3] = fill[3]; } return d; }
export const albedoArray = new THREE.DataArrayTexture(blank([128, 128, 128, 255]), S, S, N);
export const detailArray = new THREE.DataArrayTexture(blank([128, 128, 255, 180]), S, S, N);
/** Mean albedo per layer (rgb) in a N x 1 texture: the tint divides by it so authored colours keep their value. */
export const meanTex = new THREE.DataTexture(new Uint8Array(N * 4).fill(128), N, 1);
for (const t of [albedoArray, detailArray]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; }
albedoArray.colorSpace = THREE.SRGBColorSpace; detailArray.colorSpace = THREE.NoColorSpace;
meanTex.colorSpace = THREE.NoColorSpace; meanTex.needsUpdate = true;
export let texturesReady = false;
/** Ultra tier only: add the Ultra sets as extra layers. Call before createInteriorMaterial builds its nodes and before the
 *  first load (the arrays are re-allocated at the next loadSurfaceTextures). */
export function useUltraSlots() {
  for (const [k, v] of Object.entries(ultraManifest as Record<string, unknown>)) if (!(k in manifest)) { manifest[k] = v; SLOTS.push(k); }
  if (SLOTS.length !== N) { N = SLOTS.length; S = -1; meanTex.image = { data: new Uint8Array(N * 4).fill(128), width: N, height: 1 } as never; meanTex.needsUpdate = true; }
}

/** the packing worker, made at the first load and let go once every slot has its full size */
let worker: Worker | null = null, jobs = 0; const waiting = new Map<number, (r: SlotLayers | null) => void>();
function slot(job: Omit<SlotJob, 'id'>, late: boolean): Promise<SlotLayers | null> {
  const id = ++jobs, here = () => loadSlot({ ...job, id }, late);
  if (typeof Worker === 'undefined') return here();
  try {
    if (!worker) {
      worker = new Worker(new URL('./surfaceWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (ev: MessageEvent<{ id: number; r: SlotLayers | null }>) => { const f = waiting.get(ev.data.id); waiting.delete(ev.data.id); f?.(ev.data.r); };
      worker.onerror = () => { const w = [...waiting.values()]; waiting.clear(); worker = null; for (const f of w) f(null); };
    }
    // (urls are made absolute: a worker resolves them against its own script)
    return new Promise((res) => { waiting.set(id, res); worker!.postMessage({ ...job, urls: job.urls.map((u) => u && new URL(u, location.href).href), id, late }); });
  } catch { return here(); }
}
/**
 * Load every slot into the arrays. Safe to call more than once; the first call picks the size: 1024 (desktop High/Ultra)
 * or 512 (Low/Medium, phones). Files follow the engine library layout (albedo, normal GL, orm R=AO G=rough B=metal); the
 * interim detail array packs normal.xy, AO and roughness for the unlit material (surfacePack.ts, in a worker).
 * At 1024 the 512 files fill the arrays first (5 MB instead of 18), and the 1024 ones take their place slot by slot once
 * the engine lets full textures come (render/fineTextures.ts), one slot's two layers a frame.
 */
let loading: Promise<void> | null = null;
export function loadSurfaceTextures(base: string, size: 256 | 512 | 1024 = 512): Promise<void> {
  if (loading || typeof OffscreenCanvas === 'undefined') return loading ?? Promise.resolve();
  if (size !== S) {
    S = size;
    albedoArray.image = { data: new Uint8Array(S * S * N * 4).fill(128), width: S, height: S, depth: N } as never;
    detailArray.image = { data: new Uint8Array(S * S * N * 4).fill(128), width: S, height: S, depth: N } as never;
  }
  const px = S, layer = px * px * 4;
  const urls = (name: string, tier: string) => {
    const e = (manifest as Record<string, { files: Record<string, string> | string[] }>)[name];
    const files = (Array.isArray(e.files) ? Object.fromEntries(e.files.map((f) => [f.replace(/\.\w+$/, '').split('/').pop()!, f])) : e.files) as Record<string, string>;
    return ['albedo', 'normal', 'orm'].map((k) => (files[k] ? `${base}textures/interiors/${name}/${tier}${files[k].split('/').pop()}` : null)) as SlotJob['urls'];
  };
  const put = (k: number, r: Omit<SlotLayers, 'detail'> & { detail: Uint8Array | null }) => {
    if (r.albedo) (albedoArray.image.data as Uint8Array).set(r.albedo, k * layer);
    if (r.detail) (detailArray.image.data as Uint8Array).set(r.detail, k * layer);
    (meanTex.image.data as Uint8Array).set([...r.mean, 255], k * 4);
  };
  // perf memory round (10 Dec): drop the CPU copy once the GPU has it and nothing re-uploads these arrays any more
  const up = new Set<THREE.Texture>(); let last = false;
  for (const t of [albedoArray, detailArray]) t.onUpdate = () => { up.add(t); if (last) { (t.image as { data: Uint8Array | null }).data = null; t.onUpdate = null; } };
  const release = () => {
    last = true; worker?.terminate(); worker = null;
    // an array whose last upload is already done gets no further onUpdate: its copy goes here
    for (const t of [albedoArray, detailArray]) if (up.has(t) && !t.layerUpdates.size) { (t.image as { data: Uint8Array | null }).data = null; t.onUpdate = null; }
  };

  loading = (async () => {
    await Promise.all(SLOTS.map(async (name, k) => { const r = await slot({ size: px, urls: urls(name, '512/') }, false); if (r) put(k, r); }));   // 256 (phones) downsamples the 512 files
    if (px <= 512) release();
    albedoArray.needsUpdate = true; detailArray.needsUpdate = true; meanTex.needsUpdate = true; texturesReady = true;
    if (px <= 512) return;
    let left = SLOTS.length;
    SLOTS.forEach((name, k) => queueFine({ url: `textures/interiors/${name}`, load: async () => {
      const r = await slot({ size: px, urls: urls(name, '') }, true);
      if (!r) throw new Error('a map did not arrive');
      // an array not on the GPU yet goes up whole at its first draw: a layer update then would leave the others empty
      const send = (t: THREE.DataArrayTexture) => { if (up.has(t)) { t.addLayerUpdate(k); t.needsUpdate = true; } };
      return [() => { put(k, { ...r, detail: null }); send(albedoArray); meanTex.needsUpdate = true; return layer; }, () => { put(k, { ...r, albedo: null }); send(detailArray); if (--left === 0) release(); return layer; }];
    } }));
  })();
  return loading;
}
/** Real-world size of one texture repeat per slot (metres), for UVs authored in metres. */
export const metresPerTile = SLOTS.map((s) => ((manifest as Record<string, { metresPerTile?: number }>)[s].metresPerTile ?? 1));
