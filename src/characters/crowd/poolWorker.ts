/// <reference lib="webworker" />
/**
 * Loads the baked crowd's list, pictures and meshes off the main thread ({ base, count } → { w, h, people, data, meshes }).
 * One picture after another on the main thread waited for a gap between frames each time: minutes on a slow machine.
 */
import type { BakedPerson } from './bakedPool';
self.onmessage = async (e: MessageEvent) => {
  const { base, count } = e.data as { base: string; count: number };
  try {
    const get = async (u: string) => { const r = await fetch(u); if (!r.ok || /text\/html/.test(r.headers.get('content-type') ?? '')) throw new Error(`${u}: ${r.status}`); return r; };
    const j = (await (await get(base + 'pool.json')).json()) as { w: number; h: number; people: BakedPerson[] }, { w, h } = j, people = j.people.slice(0, count), data = new Uint8Array(w * h * 4 * people.length), meshes: ArrayBuffer[] = [];
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true })!;
    const px = (b: ImageBitmap) => { x.drawImage(b, 0, 0); b.close(); return x.getImageData(0, 0, w, h).data; };
    const pic = async (u: string) => createImageBitmap(await (await get(u)).blob(), { colorSpaceConversion: 'none' });
    let next = 0; const lane = async () => {
      while (next < people.length) {
        const k = next++, p = people[k], [a, b, m] = await Promise.all([pic(`${base}${p.i}.webp`), pic(`${base}${p.i}_m.webp`), get(`${base}${p.i}.bin`).then((r) => r.arrayBuffer())]), rgb = px(a), mask = px(b), L = k * w * h * 4; meshes[k] = m;
        // bottom row first, as the bake's uvs; the hair mask goes in alpha
        for (let y = 0; y < h; y++) { const s = (h - 1 - y) * w * 4, d = L + y * w * 4; for (let q = 0; q < w * 4; q += 4) { data[d + q] = rgb[s + q]; data[d + q + 1] = rgb[s + q + 1]; data[d + q + 2] = rgb[s + q + 2]; data[d + q + 3] = mask[s + q]; } }
      }
    };
    await Promise.all([lane(), lane(), lane(), lane()]);
    (self as unknown as Worker).postMessage({ w, h, people, data, meshes }, [data.buffer, ...meshes]);
  } catch (err) { (self as unknown as Worker).postMessage({ error: String((err as Error)?.message ?? err) }); }
};
