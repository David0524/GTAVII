/**
 * Ultra lightmaps (bake.ts bakeLightmap): shared texture arrays, one layer per resident interior, so the Ultra interior
 * material is compiled once and every interior samples its own layer through a per-object uniform (InteriorLook-style
 * userData.lmLayer). No per-interior material or shader compile when entering (perf P0, 10 Dec).
 *   lamp: RGBA8 RGBM (rgb * a * LM_RANGE), window: RGBA8, R sqrt-encoded (v^2 * LM_WIN), G and B the light's direction along the face. Linear filtering, no mipmaps (engine:
 *   mips bleed across charts; the bake pads every chart instead). Budget: LM_LAYERS x (8 + 8) MB = 48 MB, under the
 *   engine's 48 MB cap; an interior that finds no free layer keeps its vertex bake.
 *   Where the card reads BC6H and BC7 (desktop) the worker sends both compressed (lightBlocks.ts) and the arrays take a quarter: 12 MB, on the
 *   card and in the page. On when useLightBlocks(renderer) ran before the material was built. Off: ?lightbc=0
 */
import * as THREE from 'three/webgpu';
import { LM_W, LM_H, LM_RANGE } from '../bake';
import { toBlocks } from '../lightBlocks';

export const LM_LAYERS = 3;
let blocks = false;
/** Turns compression on if this renderer's card can (BC6H and BC7 come together: one extension on WebGL, one feature on WebGPU) */
export function useLightBlocks(r: unknown): boolean {
  if (arrays) return blocks;   // the material is built: too late to change
  if (typeof location !== 'undefined' && /[?&]lightbc=0/.test(location.search)) return (blocks = false);
  const R = r as { hasFeature?(n: string): boolean; backend?: { gl?: WebGL2RenderingContext } }, gl = R.backend?.gl;
  return (blocks = gl ? !!gl.getExtension('EXT_texture_compression_bptc') : !!R.hasFeature?.('texture-compression-bc'));
}
export const lightBlocks = () => blocks;
/** The shared arrays, made on first use (the Ultra material or the first Ultra install): Low/High never allocate the
 *  40 MB (perf memory round, 10 Dec: the arrays were built at import on every tier). */
type LightArray = THREE.DataArrayTexture | THREE.CompressedArrayTexture;
let arrays: { lamp: LightArray; win: LightArray } | null = null;
const bytes = (t: LightArray) => (blocks ? (t as THREE.CompressedArrayTexture).mipmaps[0].data : (t as THREE.DataArrayTexture).image.data) as unknown as Uint8Array;
export function lmTextures() {
  if (arrays) return arrays;
  const make = (f: THREE.CompressedPixelFormat): LightArray => blocks
    ? new THREE.CompressedArrayTexture([{ data: new Uint8Array(LM_W * LM_H * LM_LAYERS), width: LM_W, height: LM_H }] as never, LM_W, LM_H, LM_LAYERS, f, f === THREE.RGB_BPTC_UNSIGNED_Format ? THREE.HalfFloatType : THREE.UnsignedByteType)
    : new THREE.DataArrayTexture(new Uint8Array(LM_W * LM_H * 4 * LM_LAYERS), LM_W, LM_H, LM_LAYERS);
  const lamp = make(THREE.RGB_BPTC_UNSIGNED_Format), win = make(THREE.RGBA_BPTC_Format);
  for (const t of [lamp, win]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; }
  return (arrays = { lamp, win });
}

const owner: (string | null)[] = new Array(LM_LAYERS).fill(null);

/** Copy an interior's atlas into a free layer; returns the layer, or -1 when every layer is taken (vertex bake stays). */
export function allocLightmap(id: string, lm: { w: number; h: number; rgbm: Uint8Array; win: Uint8Array; blocks?: boolean }): number {
  let layer = owner.indexOf(id); if (layer < 0) layer = owner.indexOf(null);
  if (layer < 0 || lm.w > LM_W || lm.h > LM_H) return -1;
  if (blocks) toBlocks(lm, LM_RANGE);   // (a room not built by the worker)
  owner[layer] = id;
  const { lamp: lmLamp, win: lmWin } = lmTextures(), A = bytes(lmLamp), B = bytes(lmWin);
  // a row of pixels, or a row of 4 x 4 blocks of 16 bytes: both are 4 bytes a pixel wide
  const rows = blocks ? lm.h / 4 : lm.h, from = lm.w * 4, to = LM_W * 4, base = layer * to * (blocks ? LM_H / 4 : LM_H);
  for (let y = 0; y < rows; y++) { A.set(lm.rgbm.subarray(y * from, (y + 1) * from), base + y * to); B.set(lm.win.subarray(y * from, (y + 1) * from), base + y * to); }
  for (const t of [lmLamp, lmWin]) { t.addLayerUpdate(layer); t.needsUpdate = true; }
  return layer;
}
export function freeLightmap(id: string) { const l = owner.indexOf(id); if (l >= 0) owner[l] = null; }
/** Resident lightmap memory (MB) for the engine's texture-budget overlay. */
export function lightmapMB() { return owner.filter(Boolean).length * (LM_W * LM_H * (blocks ? 2 : 8)) / 1048576; }
