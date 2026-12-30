import { encodeBC5, encodeBC7, halve } from '../../render/bcEncode';
/** Packing of one interiors surface slot (surfaceTextures.ts): decoded maps → its albedo and detail layers and its mean colour. Runs in surfaceWorker.ts, or on the page where a worker can't. */
export interface SlotJob { id: number; /** block-compress for desktop cards */ bc?: boolean; size: number; urls: [string | null, string | null, string | null] }
/** the same slot block-compressed, each with its full mip chain: colour (BC7), normal x and y (BC5), AO and roughness (BC5) */
export interface SlotBlocks { blocks: Record<RoomMap, Uint8Array[]>; mean: [number, number, number] }
export type RoomMap = 'albedo' | 'relief' | 'wear';
export interface SlotLayers { albedo: Uint8Array | null; detail: Uint8Array; mean: [number, number, number] }

/** al, nm, om: RGBA pixels of albedo, normal and orm (R = AO, G = roughness), any of them missing */
export function packSlot(n: number, al: Uint8ClampedArray | null, nm: Uint8ClampedArray | null, om: Uint8ClampedArray | null): SlotLayers {
  const A = al ? new Uint8Array(n * 4) : null, D = new Uint8Array(n * 4); let r = 0, g = 0, b = 0;
  for (let p = 0; p < n * 4; p += 4) {
    if (al && A) { A[p] = al[p]; A[p + 1] = al[p + 1]; A[p + 2] = al[p + 2]; A[p + 3] = 128; r += al[p]; g += al[p + 1]; b += al[p + 2]; }
    D[p] = nm ? nm[p] : 128; D[p + 1] = nm ? nm[p + 1] : 128; D[p + 2] = om ? om[p] : 255; D[p + 3] = om ? om[p + 1] : 180;
  }
  return { albedo: A, detail: D, mean: [Math.round(r / n), Math.round(g / n), Math.round(b / n)] };
}

/** missing maps: mid grey, flat, unoccluded and fairly rough, as in packSlot */
export function packBlocks(size: number, al: Uint8ClampedArray | null, nm: Uint8ClampedArray | null, om: Uint8ClampedArray | null): SlotBlocks {
  const n = size * size, flat = (v: number[]) => { const o = new Uint8ClampedArray(n * 4); for (let i = 0; i < o.length; i++) o[i] = v[i & 3]; return o; };
  const blocks: SlotBlocks['blocks'] = { albedo: [], relief: [], wear: [] }, mean: [number, number, number] = [0, 0, 0];
  if (al) { for (let i = 0; i < al.length; i += 4) { mean[0] += al[i]; mean[1] += al[i + 1]; mean[2] += al[i + 2]; } for (let c = 0; c < 3; c++) mean[c] = Math.round(mean[c] / n); }
  for (const [map, src] of [['albedo', al ?? flat([128, 128, 128, 255])], ['relief', nm ?? flat([128, 128, 255, 255])], ['wear', om ?? flat([255, 180, 0, 255])]] as [RoomMap, Uint8Array | Uint8ClampedArray][]) {
    for (let s = size, p = src; ; s >>= 1) { blocks[map].push(map === 'albedo' ? encodeBC7(p, s, s) : encodeBC5(p, s, s)); if (s === 1) break; p = halve(p, s, s, map === 'albedo'); }
  }
  return { blocks, mean };
}

async function pixels(url: string, S: number, late: boolean): Promise<Uint8ClampedArray | null> {
  try {
    const r = await fetch(url, late ? ({ priority: 'low' } as RequestInit) : undefined); if (!r.ok) return null; const bm = await createImageBitmap(await r.blob());
    const cv = new OffscreenCanvas(S, S), cx = cv.getContext('2d')!; cx.drawImage(bm, 0, 0, S, S); bm.close();
    return cx.getImageData(0, 0, S, S).data;
  } catch { return null; }
}
/** null: a map that should exist did not arrive (the caller keeps what it shows) */
export async function loadSlot(j: SlotJob, late: boolean): Promise<SlotLayers | SlotBlocks | null> {
  const m = await Promise.all(j.urls.map((u) => (u ? pixels(u, j.size, late) : Promise.resolve(null))));
  if (late && m.some((x, i) => !x && j.urls[i])) return null;
  return j.bc ? packBlocks(j.size, m[0], m[1], m[2]) : packSlot(j.size * j.size, m[0], m[1], m[2]);
}
