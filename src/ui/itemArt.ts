/**
 * The thing itself: an item as the street draws it (engine itemThumb, transparent 512 px webp), one render per id for
 * the session. Null when the host can't render (no hook, or headless WebGPU readback), so callers keep their drawn icon.
 */
import type { UiHost } from './host/types';

const urls = new Map<string, Promise<string | null>>();
export function itemThumbUrl(host: UiHost, id: string, angle?: number): Promise<string | null> {
  if (!host.itemThumb) return Promise.resolve(null);
  const k = `${id}|${angle ?? ''}`;
  let p = urls.get(k);
  if (!p) { p = host.itemThumb(id, angle).then((b) => URL.createObjectURL(b), () => null); urls.set(k, p); }
  return p;
}
/** Put the render into `el` (an <img> inside it) once it's ready, if `el` still shows `id`. */
export function hydrateItemArt(host: UiHost, el: HTMLElement, id: string) {
  el.dataset.item = id;
  void itemThumbUrl(host, id).then((url) => { if (url && el.dataset.item === id) el.innerHTML = `<img src="${url}" alt="">`; });
}
