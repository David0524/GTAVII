/**
 * Shared compressed-texture loading (PBR/probe foundation, step 1): one KTX2 loader (Basis Universal transcoder,
 * workers shared by every stream), tiered by quality preset, with a plain-image fallback.
 *
 *   const tex = await loadTexture(renderer, 'textures/brick_albedo', { quality: 'high' });
 *
 * `base` is the encoder's `out` (tools/textures/ktx2.ts): <base>.json lists the tiers it wrote; the loader takes the
 * largest tier not above the preset's budget (phone 512, medium 1K, high/ultra 2K) and falls back to smaller tiers,
 * then to <base>.png/.webp/.jpg if no KTX2 exists. Colour maps come back sRGB, normal/data maps linear; flipY is false
 * (the encoder flips). GPU sizes per format are in gpuBytes() so streams can budget before they ship.
 */
import * as THREE from 'three/webgpu';

import { tierOrder, type QualityName, type TextureKind } from './textureTiers';
export { TIER_FOR_QUALITY, pickTier, tierOrder, gpuBytes, type QualityName, type TextureKind } from './textureTiers';

type KTX2LoaderT = import('three/examples/jsm/loaders/KTX2Loader.js').KTX2Loader;
let loaderP: Promise<KTX2LoaderT> | null = null;

/** The one KTX2 loader (transcoder in public/basis/, 2 workers). Needs the renderer to detect GPU formats. */
export function ktx2Loader(renderer: THREE.Renderer): Promise<KTX2LoaderT> {
  return loaderP ??= (async () => {
    const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
    const l = new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).setWorkerLimit(2);
    const r = renderer as unknown as { init?(): Promise<void> };
    await r.init?.();
    l.detectSupport(renderer as never);
    return l;
  })();
}

const metaCache = new Map<string, Promise<{ kind: TextureKind; tiers: number[] } | null>>();
const meta = (base: string) => metaCache.get(base) ?? metaCache.set(base, fetch(`${base}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)).get(base)!;

/** Load a texture by encoder base path (relative to BASE_URL or absolute). */
export async function loadTexture(renderer: THREE.Renderer, base: string, o: { quality: QualityName; kind?: TextureKind; fallbackExt?: string[] }): Promise<THREE.Texture> {
  const url = /^(https?:)?\//.test(base) ? base : `${import.meta.env.BASE_URL}${base}`;
  const m = await meta(url), kind = m?.kind ?? o.kind ?? 'color';
  const finish = (t: THREE.Texture) => {
    t.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.quality === 'low' ? 2 : 8;
    return t;
  };
  if (m) {
    const l = await ktx2Loader(renderer);
    for (const tier of tierOrder(m.tiers, o.quality)) {
      try { return finish(await l.loadAsync(`${url}.${tier}.ktx2`)); } catch { /* next tier down */ }
    }
  }
  for (const ext of o.fallbackExt ?? ['webp', 'png', 'jpg']) {
    try { const t = await new THREE.TextureLoader().loadAsync(`${url}.${ext}`); t.flipY = true; return finish(t); } catch { /* next */ }
  }
  throw new Error(`texture ${base}: no KTX2 tier and no fallback image`);
}
