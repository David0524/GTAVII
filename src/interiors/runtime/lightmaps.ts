/**
 * Ultra lightmaps (bake.ts bakeLightmap): shared texture arrays, one layer per resident interior, so the Ultra interior
 * material is compiled once and every interior samples its own layer through a per-object uniform (InteriorLook-style
 * userData.lmLayer). No per-interior material or shader compile when entering (perf P0, 10 Dec).
 *   lamp: RGBA8 RGBM (rgb * a * LM_RANGE), window: RGBA8, R sqrt-encoded (v^2 * LM_WIN), G and B the light's direction along the face. Linear filtering, no mipmaps (engine:
 *   mips bleed across charts; the bake pads every chart instead). Budget: LM_LAYERS x (8 + 8) MB = 48 MB, under the
 *   engine's 48 MB cap; an interior that finds no free layer keeps its vertex bake.
 */
import * as THREE from 'three/webgpu';
import { LM_W, LM_H } from '../bake';

export const LM_LAYERS = 3;
/** The shared arrays, made on first use (the Ultra material or the first Ultra install): Low/High never allocate the
 *  40 MB (perf memory round, 10 Dec: the arrays were built at import on every tier). */
let arrays: { lamp: THREE.DataArrayTexture; win: THREE.DataArrayTexture } | null = null;
export function lmTextures() {
  if (arrays) return arrays;
  const lamp = new THREE.DataArrayTexture(new Uint8Array(LM_W * LM_H * 4 * LM_LAYERS), LM_W, LM_H, LM_LAYERS);
  const win = new THREE.DataArrayTexture(new Uint8Array(LM_W * LM_H * 4 * LM_LAYERS), LM_W, LM_H, LM_LAYERS);
  for (const t of [lamp, win]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; }
  return (arrays = { lamp, win });
}

const owner: (string | null)[] = new Array(LM_LAYERS).fill(null);

/** Copy an interior's atlas into a free layer; returns the layer, or -1 when every layer is taken (vertex bake stays). */
export function allocLightmap(id: string, lm: { w: number; h: number; rgbm: Uint8Array; win: Uint8Array }): number {
  let layer = owner.indexOf(id); if (layer < 0) layer = owner.indexOf(null);
  if (layer < 0 || lm.w > LM_W || lm.h > LM_H) return -1;
  owner[layer] = id;
  const { lamp: lmLamp, win: lmWin } = lmTextures(), A = lmLamp.image.data as Uint8Array, B = lmWin.image.data as Uint8Array, base = layer * LM_W * LM_H;
  for (let y = 0; y < lm.h; y++) {
    A.set(lm.rgbm.subarray(y * lm.w * 4, (y + 1) * lm.w * 4), (base + y * LM_W) * 4);
    B.set(lm.win.subarray(y * lm.w * 4, (y + 1) * lm.w * 4), (base + y * LM_W) * 4);
  }
  for (const t of [lmLamp, lmWin]) { t.addLayerUpdate(layer); t.needsUpdate = true; }
  return layer;
}
export function freeLightmap(id: string) { const l = owner.indexOf(id); if (l >= 0) owner[l] = null; }
/** Resident lightmap memory (MB) for the engine's texture-budget overlay. */
export function lightmapMB() { return owner.filter(Boolean).length * (LM_W * LM_H * 8) / 1048576; }
export const lightmapBudgetMB = (LM_W * LM_H * 8 * LM_LAYERS) / 1048576;
