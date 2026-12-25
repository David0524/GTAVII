/**
 * The thing itself: an item as the street draws it (engine itemThumb, transparent 512 px webp), one render per id for
 * the session. Null when the host can't render (no hook, or headless WebGPU readback), so callers keep their drawn icon.
 */
import type { UiHost } from './host/types';
import { goodsPicture } from './goodsArt';

const urls = new Map<string, Promise<string | null>>();
export function itemThumbUrl(host: UiHost, id: string, angle?: number): Promise<string | null> {
  if (!host.itemThumb) return Promise.resolve(null);
  const k = `${id}|${angle ?? ''}`;
  let p = urls.get(k);
  if (!p) { p = host.itemThumb(id, angle).then((b) => URL.createObjectURL(b), () => null); urls.set(k, p); }
  return p;
}
/** Put the thing into `el` (an <img> inside it) once it's ready, if `el` still shows `id`: its picture where there is one (goodsArt.ts), else the street's model. */
export function hydrateItemArt(host: UiHost, el: HTMLElement, id: string, name = '') {
  el.dataset.item = id; const pic = goodsPicture(id, name);
  if (pic) { const i = new Image(); i.alt = ''; i.className = 'goods-pic'; i.onload = () => { if (el.dataset.item === id) el.replaceChildren(i); }; i.src = `${import.meta.env.BASE_URL}${pic}.webp`; return; }
  void itemThumbUrl(host, id).then((url) => { if (url && el.dataset.item === id) el.innerHTML = `<img src="${url}" alt="">`; });
}
