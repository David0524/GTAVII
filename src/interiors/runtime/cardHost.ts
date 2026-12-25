/**
 * What the card painters (artCards, photoCards, shopCards, goodsPaint) need from where they run: canvases, fonts, pictures and a texture to
 * wrap the result in. The page and the card worker (cardWorker.ts) paint with the same code, so the pictures are the same. No three import:
 * the worker stays small, and the page hands in its texture maker.
 */
import type * as THREE from 'three/webgpu';
const page = typeof document !== 'undefined';
export const canPaint = page || typeof OffscreenCanvas !== 'undefined';
/** a blank canvas; set width and height before getContext. The worker's are painted by the CPU: as GPU canvases each small card made a trip to the
 *  graphics process and back, and a street's shelves filled at 10 cards a second where that is busy */
export function newCanvas(): HTMLCanvasElement {
  if (page) return document.createElement('canvas');
  const cv = new OffscreenCanvas(1, 1), get = cv.getContext.bind(cv) as (k: string, o: unknown) => unknown; cv.getContext = ((k: string) => get(k, { willReadFrequently: true })) as never; return cv as unknown as HTMLCanvasElement;
}
export const fontSet = (): FontFaceSet => (page ? document.fonts : (self as unknown as { fonts: FontFaceSet }).fonts);

/** the game's address (public files), set by the page for the worker: its own address is the script's */
export const base = { url: ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ?? '/' };
/** pictures asked for while painting (magazine covers, salon prints): they are painted in when they arrive and the texture says needsUpdate */
export const late = { asked: 0 };
interface Pic { width: number; height: number; onload: (() => void) | null; src: string }
export function newImage(): HTMLImageElement {
  late.asked++; if (page) return new Image();
  // in the worker: a decoded bitmap that passes for an image, but drawImage wants the bitmap itself, so it is handed over as `self`
  const p = { onload: null, width: 0, height: 0 } as unknown as Pic & { bitmap?: ImageBitmap };
  Object.defineProperty(p, 'src', { set(u: string) { void fetch(u).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(u)))).then((b) => createImageBitmap(b)).then((m) => { p.bitmap = m; p.width = m.width; p.height = m.height; p.onload?.(); }, () => { /* the drawn stand-in stays */ }); } });
  return p as unknown as HTMLImageElement;
}
/** what drawImage takes for a picture from newImage() */
export const pixels = (i: CanvasImageSource): CanvasImageSource => (i as unknown as { bitmap?: ImageBitmap }).bitmap ?? i;

export interface CardTex { image: HTMLCanvasElement; userData: Record<string, unknown>; needsUpdate: boolean }
let make: ((cv: HTMLCanvasElement, anisotropy: number, name: string) => THREE.Texture) | null = null;
export function cardTextures(f: typeof make) { make = f; }
export const cardTex = (cv: HTMLCanvasElement, anisotropy = 4, name = ''): THREE.Texture => { if (!make) throw new Error('cardTextures() first'); return make(cv, anisotropy, name); };

/** the slots drawn on emitter pages (letters glow, the ground stays dark) */
export const isLitSign = (art?: string) => !!art && /\.litsign(_|$)/.test(art);

/** the plates the game letters itself (artCards.slatCardTexture draws on them) */
export const BLANK_PLATES = ['int.gc.gate_plate_blank', 'int.gc.slat_blank', 'int.gc.slat_time_blank', 'int.gc.slat_track_blank'];
