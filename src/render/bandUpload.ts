/**
 * Compressed textures go to the card in bands: about 1.5 MB a step instead of up to 5.6 for a whole 2048 map. The bands fill a
 * texture nobody draws; when it is complete it changes places with the visible one, so a half-filled map is never seen.
 * three has no call for this: the texture's memory is reserved through three (source.dataReady = false: created, not filled),
 * the bands go to the graphics API directly, and the swap exchanges the two textures' GPU handles in three's own records.
 * `canBand` says whether that is possible; where it isn't, the callers upload whole, as before (?bands=0 forces that).
 */
import type * as THREE from 'three/webgpu';

export const BAND_BYTES = 1.5e6;
export interface Mip { data: Uint8Array; width: number; height: number }
export interface Band { level: number; layer: number; y: number; w: number; h: number; row: number; data: Uint8Array }

/** bytes of one row of 4x4 blocks, or 0 when the data are not blocks (a card without the format gets plain pixels) */
export function blockRow(m: Mip): number { const bw = Math.ceil(m.width / 4), bh = Math.ceil(m.height / 4), b = m.data.byteLength / bw / bh; return b === 8 || b === 16 ? bw * b : 0; }

/** a mip chain cut into steps of at most `max` bytes (a single row of blocks may be larger); small levels share a step */
export function bands(mips: Mip[], layer = 0, max = BAND_BYTES): Band[][] {
  const steps: Band[][] = []; let cur: Band[] = [], n = 0;
  mips.forEach((m, level) => {
    const row = blockRow(m), rows = Math.ceil(m.height / 4);
    for (let r = 0; r < rows;) {
      let k = Math.min(rows - r, Math.floor((max - n) / row));
      if (k < 1) { if (cur.length) { steps.push(cur); cur = []; n = 0; continue; } k = 1; }
      cur.push({ level, layer, y: r * 4, w: m.width, h: Math.min(m.height - r * 4, k * 4), row, data: m.data.subarray(r * row, (r + k) * row) }); n += k * row; r += k;
    }
  });
  if (cur.length) steps.push(cur); return steps;
}

/** the parts of WebGPU's own objects used here */
type GpuDevice = { queue: { writeTexture(to: object, data: Uint8Array, layout: object, size: object): void } };
type Rec = { texture?: object; textureGPU?: WebGLTexture; glTextureType?: number; glFormat?: number };
type R = { initTexture(t: THREE.Texture): void; backend: { isWebGPUBackend?: boolean; device?: GpuDevice; gl?: WebGL2RenderingContext; state?: { bindTexture(type: number, t: WebGLTexture): void }; get(t: THREE.Texture): Rec } };

export function canBand(renderer: unknown, mips: Mip[]): boolean {
  if (typeof location !== 'undefined' && /[?&]bands=0/.test(location.search)) return false;
  const b = (renderer as R).backend; return !!mips.length && mips.every((m) => blockRow(m) > 0) && typeof b?.get === 'function' && (b.isWebGPUBackend ? !!b.device : !!b.gl && typeof b.state?.bindTexture === 'function');
}
/** memory on the card for all of the texture's levels, nothing in it yet */
export function reserve(renderer: unknown, t: THREE.Texture) { t.source.dataReady = false; t.needsUpdate = true; (renderer as R).initTexture(t); t.source.dataReady = true; }

/** one step's bands into a reserved texture; returns the bytes */
export function sendBands(renderer: unknown, t: THREE.Texture, step: Band[]): number {
  const b = (renderer as R).backend, d = b.get(t); let n = 0;
  if (!b.isWebGPUBackend) b.state!.bindTexture(d.glTextureType!, d.textureGPU!);
  for (const s of step) {
    n += s.data.byteLength;
    if (b.isWebGPUBackend) b.device!.queue.writeTexture({ texture: d.texture!, mipLevel: s.level, origin: { x: 0, y: s.y, z: s.layer } }, s.data, { bytesPerRow: s.row, rowsPerImage: Math.ceil(s.h / 4) }, { width: Math.ceil(s.w / 4) * 4, height: Math.ceil(s.h / 4) * 4, depthOrArrayLayers: 1 });
    else if ((t as THREE.CompressedArrayTexture).isCompressedArrayTexture) b.gl!.compressedTexSubImage3D(d.glTextureType!, s.level, 0, s.y, s.layer, s.w, s.h, 1, d.glFormat!, s.data);
    else b.gl!.compressedTexSubImage2D(d.glTextureType!, s.level, 0, s.y, s.w, s.h, d.glFormat!, s.data);
  }
  return n;
}

/** `shown` takes over the filled texture's memory, size and format; `filled` is spent */
export function trade(renderer: unknown, shown: THREE.CompressedTexture, filled: THREE.CompressedTexture) {
  const b = (renderer as R).backend, k = b.isWebGPUBackend ? 'texture' : 'textureGPU';
  shown.dispose();
  shown.mipmaps = filled.mipmaps.map((m) => ({ data: new Uint8Array(0), width: m.width, height: m.height })) as never;
  shown.image = { width: filled.image.width, height: filled.image.height } as never; shown.format = filled.format; shown.onUpdate = null;
  reserve(renderer, shown); // a fresh record, so that every material binds it anew
  const a = b.get(shown) as Record<string, unknown>, f = b.get(filled) as Record<string, unknown>;
  [a[k], f[k]] = [f[k], a[k]];
  const keep = (globalThis as { __bandKeep?: unknown[] }).__bandKeep; if (keep && keep.length < 6) keep.push({ name: shown.name, gpu: a[k], top: filled.mipmaps[0] }); // tools/load/swap.ts reads some back
  filled.dispose();
}
