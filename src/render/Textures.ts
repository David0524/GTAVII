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
import { bands, canBand, reserve, sendBands, trade, type Mip } from './bandUpload';
import { queueFine, mipBytes } from './fineTextures';
export { startFineTextures, fineSettled, fineStats, onNearFine, setFineBusy } from './fineTextures';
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
    // every KTX2 texture is named from its URL unless its owner names it (PERF 9.4: 56 unnamed 512² uploads could not be
    // attributed): 'ktx2:<parent dir>/<file>'. Wraps load(), which loadAsync() goes through, so direct users are covered.
    const load = l.load.bind(l);
    l.load = ((url: string, onLoad?: (t: THREE.Texture) => void, ...rest: unknown[]) =>
      (load as (...a: unknown[]) => unknown)(url, (t: THREE.Texture) => { if (!t.name) t.name = ktx2Name(url); onLoad?.(t); }, ...rest)) as typeof l.load;
    return l;
  })();
}

/** 'ktx2:<parent dir>/<file>' from a texture URL (query and BASE_URL dropped) */
export function ktx2Name(url: string): string { const p = url.split('?')[0].split('/').filter(Boolean); return 'ktx2:' + p.slice(-2).join('/'); }

/** textures/first.json (tools/load/first.ts, build step): every texture's kind, tiers and first-file size in one request. */
type Listed = { k: TextureKind; t: number[]; f?: number; /** a cut of the 512 file for Low */ l?: number };
let listP: Promise<Record<string, Listed> | null> | null = null;
const list = () => listP ??= typeof location !== 'undefined' && /[?&]firsttex=0/.test(location.search) ? Promise.resolve(null)
  : fetch(`${import.meta.env?.BASE_URL ?? '/'}textures/first.json`).then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : null)).catch(() => null);

/** does this texture (path from BASE_URL) have a small first file? Not in dev without the build step, nor with ?firsttex=0 */
export const hasFirst = async (base: string) => !!(await list())?.[base]?.f;

const metaCache = new Map<string, Promise<{ kind: TextureKind; tiers: number[] } | null>>();
const meta = (base: string) => metaCache.get(base) ?? metaCache.set(base, fetch(`${base}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)).get(base)!;

/** Load a texture by encoder base path (relative to BASE_URL or absolute). */
/**
 * A KTX2 texture's transcoded mips stay on the CPU after the GPU has them (three keeps `mipmaps[].data`). PERF heap
 * diff 05e75c7f: +10.9 MB of them on Low, reached from exteriors' ORM aoNode. Once uploaded (onUpdate), the data goes
 * (sizes kept); a texture never uploaded keeps it (MaterialLibrary assembles its arrays from these, then drops them
 * itself). ?keepcpu keeps everything, as in MaterialLibrary.
 */
function releaseAfterUpload(t: THREE.Texture) {
  const c = t as THREE.CompressedTexture;
  if (!c.isCompressedTexture || typeof location !== 'undefined' && location.search.includes('keepcpu')) return;
  const prev = t.onUpdate;
  t.onUpdate = (tex: THREE.Texture) => {
    prev?.call(t, tex);
    if (c.mipmaps?.length) c.mipmaps = c.mipmaps.map((m) => ({ ...m, data: new Uint8Array(0) })) as never;
    t.onUpdate = null;
  };
}

/**
 * Low-tier size cap by path (oversight 9.4 gate, PERF gate-9.4-fe5e9c27: 56 × 512² KTX2 on Low, ~16 MB, were exteriors'
 * facade PBR sets and vegetation's tex/ maps). A compressed texture whose path starts with one of `prefixes` loses its
 * leading mips until it is no wider than `px` (a 512 file serves 256: a quarter of the GPU bytes, no new files). Set
 * before the loads start; ?texcap=0 turns it off. Heads and garments are not on the list; `except` keeps
 * lettering atlases (exteriors' signs) at full size.
 */
let cap: { px: number; prefixes: string[]; except: string[] } | null = null;
export function setTextureCap(px: number, prefixes: string[], except: string[] = []) { cap = { px, prefixes, except }; }
function applyCap(base: string, t: THREE.Texture) {
  const c = t as THREE.CompressedTexture;
  if (!cap || !c.isCompressedTexture || !c.mipmaps?.length || !cap.prefixes.some((p) => base.startsWith(p)) || cap.except.some((p) => base.startsWith(p))) return;
  if (c.mipmaps[0].width <= cap.px) return; // already capped (KTX2Loader shares one texture between concurrent loads)
  const keep = c.mipmaps.filter((m) => m.width <= cap!.px);
  if (!keep.length) return;
  c.mipmaps = keep as never;
  c.image = { width: keep[0].width, height: keep[0].height } as never;
  c.name = (c.name || ktx2Name(base)) + `@${keep[0].width}`;
}

const fineQueued = new WeakSet<THREE.Texture>();
const lowPriority = (url: string) => fetch(url, { priority: 'low' } as RequestInit).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); });
/** unpack a KTX2 file fetched at low priority */
export async function fetchKtx2Late(l: KTX2LoaderT, url: string): Promise<THREE.CompressedTexture> {
  const buf = await lowPriority(url);
  return new Promise((res, rej) => { void (l as unknown as { parse(b: ArrayBuffer, ok: (t: THREE.CompressedTexture) => void, no: (e: unknown) => void): void }).parse(buf, res, rej); });
}
function fineLater(renderer: THREE.Renderer, l: KTX2LoaderT, t: THREE.Texture, url: string, base: string) {
  if (fineQueued.has(t)) return; fineQueued.add(t); // callers of one file share its texture
  let gone = false; const onGone = () => { gone = true; }; t.addEventListener('dispose', onGone);
  queueFine({ url: base, load: async () => {
    if (gone) return [];
    const full = await fetchKtx2Late(l, url);
    if (canBand(renderer, full.mipmaps as never)) {
      // filled out of sight, band by band (bandUpload.ts), with the look of the one it stands in for
      full.colorSpace = t.colorSpace; full.wrapS = t.wrapS; full.wrapT = t.wrapT; full.anisotropy = t.anisotropy; full.minFilter = t.minFilter; full.magFilter = t.magFilter; full.name = t.name;
      const steps = bands(full.mipmaps as unknown as Mip[]);
      return steps.map((step, k) => () => {
        if (gone) { if (k) full.dispose(); return 0; }
        if (!k) reserve(renderer, full);
        const n = sendBands(renderer, full, step);
        if (k === steps.length - 1) { t.removeEventListener('dispose', onGone); trade(renderer, t as THREE.CompressedTexture, full); }
        return n;
      });
    }
    return [() => {
      t.removeEventListener('dispose', onGone);
      if (gone) return 0; // its owner let it go meanwhile
      const c = t as THREE.CompressedTexture;
      // another size is another GPU texture: free the first one, then this version is created afresh and rebound (same
      // object, same format, so no material or pipeline changes)
      t.dispose();
      c.mipmaps = full.mipmaps; c.image = { width: full.image.width, height: full.image.height } as never; c.format = full.format;
      const bytes = mipBytes(full); releaseAfterUpload(t); t.needsUpdate = true;
      (renderer as unknown as { initTexture?(t: THREE.Texture): void }).initTexture?.(t);
      return bytes;
    }];
  } });
}

export async function loadTexture(renderer: THREE.Renderer, base: string, o: { quality: QualityName; kind?: TextureKind; fallbackExt?: string[]; /** true: the tier's own file at once, no small one first */ full?: boolean; /** with full: behind everything else (low network priority) */ late?: boolean; /** false: a source that is never drawn (MaterialLibrary's array layers): keep its CPU data, no GPU copy */ upload?: boolean }): Promise<THREE.Texture> {
  const url = /^(https?:)?\//.test(base) ? base : `${import.meta.env.BASE_URL}${base}`;
  const L = (await list())?.[url.startsWith(import.meta.env.BASE_URL) ? url.slice(import.meta.env.BASE_URL.length) : url];
  const m = L ? { kind: L.k, tiers: L.t } : await meta(url), kind = m?.kind ?? o.kind ?? 'color';
  const finish = (t: THREE.Texture) => {
    applyCap(base, t);
    t.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.quality === 'low' ? 2 : 8;
    // KTX2Loader hands concurrent loads of one file the SAME texture (its task cache is keyed by the fetched buffer): a
    // drawn caller's release above then emptied MaterialLibrary's array layers before it stacked them (P0 2026-12-17:
    // 34 x GL_INVALID_VALUE compressedTexSubImage3D on WebGL, roof/cast-iron arrays short). A source-only caller gets
    // its own object (the mip list is copied; the releases replace lists, never the shared mip records; the upload waits a
    // task so the copy is taken first).
    if (o.upload === false) return (t as THREE.CompressedTexture).isCompressedTexture ? t.clone() : t;
    {
      releaseAfterUpload(t);
      // upload now rather than on first draw, so the CPU copy goes now: a material not yet drawn (a hero round the
      // corner) held its maps' data indefinitely (PERF 05e75c7f: 5 MB of them on Low after the release above)
      // One task later: every caller sharing this texture (KTX2Loader's task cache, below) has run its finish by then, so
      // a source-only caller has taken its copy before the release empties the data
      if ((t as THREE.CompressedTexture).isCompressedTexture) setTimeout(() => { try { (renderer as unknown as { initTexture?(t: THREE.Texture): void }).initTexture?.(t); } catch { /* uploads on first draw instead */ } }, 0);
    }
    return t;
  };
  if (m) {
    const l = await ktx2Loader(renderer);
    const want = tierOrder(m.tiers, o.quality)[0], low = !!cap && cap.prefixes.some((p) => base.startsWith(p)) && !cap.except.some((p) => base.startsWith(p));
    // the small first file now, the tier's own later into the same texture (fineTextures.ts); a tier no larger than the
    // first file is fetched itself. Low's capped maps have a cut of their own and nothing follows
    if (low && cap!.px === 256 && L?.l) try { return finish(await l.loadAsync(`${url}.low.ktx2`)); } catch { /* the 512 file, capped, below */ }
    if (L?.f && !low && o.full !== true && want > L.f) {
      try {
        const t = finish(await l.loadAsync(`${url}.first.ktx2`));
        if (o.upload !== false) fineLater(renderer, l, t, `${url}.${want}.ktx2`, base);
        return t;
      } catch { /* the tier itself, below */ }
    }
    if (o.late) return finish(await fetchKtx2Late(l, `${url}.${want}.ktx2`)); // its own size or nothing: a dropped connection is retried (fineTextures.ts), not settled for less
    for (const tier of tierOrder(m.tiers, o.quality)) {
      try { return finish(await l.loadAsync(`${url}.${tier}.ktx2`)); } catch { /* next tier down */ }
    }
  }
  for (const ext of o.fallbackExt ?? ['webp', 'png', 'jpg']) {
    try { const t = await new THREE.TextureLoader().loadAsync(`${url}.${ext}`); t.flipY = true; return finish(t); } catch { /* next */ }
  }
  throw new Error(`texture ${base}: no KTX2 tier and no fallback image`);
}
