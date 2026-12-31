/**
 * The walk table grows by a few hundred rows whenever one more person is ready, and three only knows whole textures: all of it went to the card each time (19 ms a frame in the
 * first two minutes at Madison Square; perf, 31 Dec). Here only the new rows go, straight into the texture three made, as render/bandUpload.ts does for compressed ones.
 */
import type * as THREE from 'three/webgpu';

export interface Rect { x: number; y: number; w: number; h: number; data: Uint16Array<ArrayBuffer> }
type Rec = { texture?: object; textureGPU?: WebGLTexture; glTextureType?: number; glFormat?: number; glType?: number };
type R = { _textures?: { get(t: THREE.Texture): { version?: number; initialized?: boolean } }; backend: { isWebGPUBackend?: boolean; device?: { queue: { writeTexture(to: object, data: Uint16Array, layout: object, size: object): void } }; gl?: WebGL2RenderingContext; state?: { bindTexture(type: number, t: WebGLTexture): void; pixelStorei?(name: number, v: number | boolean): void }; get(t: THREE.Texture): Rec } };

/** the frames `at`..`at + frames` as rectangles: a column of the table holds `rows` frames, then the next begins. `data`: packFrames (bake.ts), `texels` RGBA texels a frame */
export function rects(data: Uint16Array<ArrayBuffer>, at: number, frames: number, rows: number, texels: number): Rect[] {
  const out: Rect[] = []; for (let f = 0; f < frames;) { const y = (at + f) % rows, h = Math.min(frames - f, rows - y); out.push({ x: Math.floor((at + f) / rows) * texels, y, w: texels, h, data: data.subarray(f * texels * 4, (f + h) * texels * 4) }); f += h; } return out;
}
/** into the texture on the card. false: it is not there yet, or three still has an older whole one to send (then mark it changed as usual: one upload takes all) */
export function sendRows(renderer: unknown, t: THREE.DataTexture, list: Rect[]): boolean {
  const r = renderer as R | null; if (!r?.backend || typeof r._textures?.get !== 'function' || (typeof location !== 'undefined' && location.search.includes('wholeatlas'))) return false;
  const known = r._textures.get(t); if (!known?.initialized || known.version !== t.version) return false;
  const b = r.backend, d = b.get(t);
  if (b.isWebGPUBackend) { if (!b.device || !d?.texture) return false; for (const q of list) b.device.queue.writeTexture({ texture: d.texture, origin: { x: q.x, y: q.y } }, q.data, { bytesPerRow: q.w * 8, rowsPerImage: q.h }, { width: q.w, height: q.h, depthOrArrayLayers: 1 }); return true; }
  const gl = b.gl, s = b.state; if (!gl || !s?.pixelStorei || !d?.textureGPU || d.glFormat === undefined || d.glType === undefined) return false;
  s.bindTexture(d.glTextureType!, d.textureGPU); s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); s.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  for (const q of list) gl.texSubImage2D(d.glTextureType!, 0, q.x, q.y, q.w, q.h, d.glFormat, d.glType, q.data);
  return true;
}
