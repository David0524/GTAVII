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

async function pixels(url: string, S: number): Promise<Uint8ClampedArray | null> {
  try {
    const r = await fetch(url); if (!r.ok) return null; const bm = await createImageBitmap(await r.blob());
    const cv = new OffscreenCanvas(S, S), cx = cv.getContext('2d')!; cx.drawImage(bm, 0, 0, S, S);
    return cx.getImageData(0, 0, S, S).data;
  } catch { return null; }
}
/**
 * Load every slot into the arrays (browser main thread). Safe to call more than once; the first call picks the size:
 * 1024 (desktop High/Ultra) or 512 (Low/Medium, phones). Files follow the engine library layout (albedo, normal GL,
 * orm R=AO G=rough B=metal); the interim detail array packs normal.xy, AO and roughness for the unlit material.
 */
let loading: Promise<void> | null = null;
export function loadSurfaceTextures(base: string, size: 256 | 512 | 1024 = 512): Promise<void> {
  if (loading || typeof OffscreenCanvas === 'undefined') return loading ?? Promise.resolve();
  if (size !== S) {
    S = size;
    albedoArray.image = { data: new Uint8Array(S * S * N * 4).fill(128), width: S, height: S, depth: N } as never;
    detailArray.image = { data: new Uint8Array(S * S * N * 4).fill(128), width: S, height: S, depth: N } as never;
  }
  loading = (async () => {
    const A = albedoArray.image.data as Uint8Array, D = detailArray.image.data as Uint8Array, Mn = meanTex.image.data as Uint8Array;
    await Promise.all(SLOTS.map(async (slot, layer) => {
      const e = (manifest as Record<string, { files: Record<string, string> | string[] }>)[slot];
      const files = Array.isArray(e.files) ? Object.fromEntries(e.files.map((f) => [f.replace(/\.\w+$/, '').split('/').pop()!, f])) : e.files;
      const tier = S <= 512 ? '512/' : '';   // 256 (phones) downsamples the 512 files
      const path = (k: string) => { const f = (files as Record<string, string>)[k]; return f ? `${base}textures/interiors/${slot}/${tier}${f.split('/').pop()}` : null; };
      const [al, nm, om] = await Promise.all(['albedo', 'normal', 'orm'].map((k) => (path(k) ? pixels(path(k)!, S) : Promise.resolve(null))));
      const ao = om, ro = om;
      const off = layer * S * S * 4; let r = 0, g = 0, b = 0;
      for (let i = 0; i < S * S; i++) {
        const o = off + i * 4, p = i * 4;
        if (al) { A[o] = al[p]; A[o + 1] = al[p + 1]; A[o + 2] = al[p + 2]; r += al[p]; g += al[p + 1]; b += al[p + 2]; }
        D[o] = nm ? nm[p] : 128; D[o + 1] = nm ? nm[p + 1] : 128; D[o + 2] = ao ? ao[p] : 255; D[o + 3] = ro ? ro[p + 1] : 180;   // orm: R = AO, G = roughness
      }
      const n = S * S; Mn[layer * 4] = Math.round(r / n); Mn[layer * 4 + 1] = Math.round(g / n); Mn[layer * 4 + 2] = Math.round(b / n); Mn[layer * 4 + 3] = 255;
    }));
    albedoArray.needsUpdate = true; detailArray.needsUpdate = true; meanTex.needsUpdate = true; texturesReady = true;
    // perf memory round (10 Dec): drop the CPU copy once the GPU has it; nothing re-uploads these arrays after the load
    for (const t of [albedoArray, detailArray]) t.onUpdate = () => { (t.image as { data: Uint8Array | null }).data = null; t.onUpdate = null; };
  })();
  return loading;
}
/** Real-world size of one texture repeat per slot (metres), for UVs authored in metres. */
export const metresPerTile = SLOTS.map((s) => ((manifest as Record<string, { metresPerTile?: number }>)[s].metresPerTile ?? 1));
