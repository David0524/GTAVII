/**
 * Shop-window display goods (oversight 17 Dec, shoproom_day: "untextured pastel cylinders read as primitives"): one
 * code-drawn atlas, a row of real-looking goods per category, painted front-on with labels, shading and a highlight,
 * on a transparent ground. windowRooms.shopRoomNode samples it (mipmapped, so no stipple at distance) on the display
 * plane behind the glass. Parody brands only (invented names on the labels). Main thread (canvas); built once, lazily.
 *
 * Row r of ROWS covers 4.0 m of display width and 1.2 m of height above the riser (v 0 = riser top).
 */
import * as THREE from 'three/webgpu';
import { goodsCanvas, GOODS_W } from './goodsPaint';

/** per SHOP_KIND_ID: 0 none, 1 bottles, 2 cans and boxes, 3 dress forms and hats, 4 cakes, 5 flowers, 6 magazines,
 *  7 radios and cameras, 8 shoes, 9 toys, 10 jewelry */
export { GOODS_CAT, FALLBACK_KINDS, fallbackShopKind } from './shopKinds';
export { GOODS_ROWS, HERO_CELLS, GOODS_W, GOODS_RH } from './goodsPaint';
const W = GOODS_W;
/** perf 9.4: one GPU texture per process even if this module is instanced twice (a duplicate chunk or a second import
 *  path): the textures live on globalThis. Low tier / phones cap them with goodsTexCap(512) before the first use. */
type Reg = { atlas?: THREE.CanvasTexture; strip?: THREE.CanvasTexture; cap: number };
const REG: Reg = ((globalThis as Record<symbol, Reg>)[Symbol.for('gtavii.interiors.goodsTex')] ??= { cap: 1024 });
/** Cap the GPU width of the goods atlas and the street strip (512 on Low / phones; the default 1024). Call before first use. */
export function goodsTexCap(px: 512 | 1024) { if (!REG.atlas && !REG.strip) REG.cap = px; }
/** texels of the GPU atlas per texel of the full-size canvas (1 or 0.5): windowRooms scales its LOD by it */
export function goodsAtlasScale(): number { return Math.min(1, REG.cap / W); }
/** the street strip's GPU width (its LOD bias is set for 2048 and shifted by log2(width / 2048)) */
export function streetStripWidth(): number { return Math.min(1024, REG.cap); }
/** a smaller copy of a canvas for upload (the full-size one stays CPU-side as the art cards' source) */
function shrink(cv: HTMLCanvasElement, w: number): HTMLCanvasElement {
  if (w >= cv.width) return cv;
  const out = document.createElement('canvas'); out.width = w; out.height = Math.round(cv.height * w / cv.width);
  const g = out.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, out.width, out.height); return out;
}
export function goodsAtlas(): THREE.CanvasTexture | null {
  if (REG.atlas) return REG.atlas;
  if (typeof document === 'undefined') return null;
  const cv = goodsCanvas()!;
  const tex = new THREE.CanvasTexture(shrink(cv, Math.round(W * goodsAtlasScale()))); tex.name = 'interiors.goodsAtlas';
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4; tex.generateMipmaps = true;
  return (REG.atlas = tex);
}

/**
 * Shop-glass reflection source (oversight v4.2: "stop drawing the reflected facade per pixel; sample a pre-filtered,
 * mipmapped source"): the far side of the avenue as one long strip, 120 m wide and 30 m tall, painted once and
 * pre-blurred: dark kerb and cars at the bottom, facades of varied tone with their window grids and rooflines in the
 * middle, a sky gradient above. windowRooms samples it with trilinear filtering and a positive LOD bias (soft glass).
 * u = metres along the street / 120 (repeat), v = height / 30 (v 0 = street level).
 */
export function streetStrip(): THREE.CanvasTexture | null {
  if (REG.strip) return REG.strip;
  if (typeof document === 'undefined') return null;
  const SW = 2048, SH = 512, mx = SW / 120, my = SH / 30;
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const g = cv.getContext('2d')!;
  let h = 777; const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const sky = g.createLinearGradient(0, 0, 0, SH); sky.addColorStop(0, '#9eb4cc'); sky.addColorStop(0.6, '#b8c8d8'); sky.addColorStop(1, '#c8d4de'); g.fillStyle = sky; g.fillRect(0, 0, SW, SH);
  const Y = (m: number) => SH - m * my;
  for (let x = 0; x < 120;) {
    const w = 9 + rnd() * 16, top = 6 + rnd() * 10, tone = rnd();
    const col = tone < 0.4 ? [104, 62, 46] : tone < 0.75 ? [128, 122, 112] : [132, 112, 82], pitch = 2.4 + rnd() * 1.0;
    g.fillStyle = `rgb(${col.join(',')})`; g.fillRect(x * mx, Y(top), w * mx + 1, top * my);
    g.fillStyle = `rgba(${col.map((c) => Math.round(c * 0.7)).join(',')},1)`; g.fillRect(x * mx, Y(top), w * mx + 1, 0.5 * my);   // cornice
    for (let fy = 3.3; fy < top - 1; fy += 3.3) for (let fx = x + 0.6; fx < x + w - 1; fx += pitch) { g.fillStyle = rnd() < 0.15 ? '#5a5e64' : '#2c2e32'; g.fillRect(fx * mx, Y(fy + 2.1), pitch * 0.55 * mx, 1.6 * my); }
    if (rnd() < 0.5) { g.fillStyle = '#3a3226'; g.fillRect((x + w * 0.3) * mx, Y(top + 1.6), 2.2 * mx, 1.6 * my); }   // a water tank or bulkhead
    x += w;
  }
  g.fillStyle = '#2a2826'; g.fillRect(0, Y(2.2), SW, 2.2 * my);   // the far sidewalk in shadow, shopfronts
  for (let x = 0; x < 120; x += 4 + rnd() * 6) { g.fillStyle = ['#3a3836', '#2a3a4a', '#5a2a22', '#c8a040', '#1e1e1e'][Math.floor(rnd() * 5)]; g.fillRect(x * mx, Y(1.4), (3.6 + rnd()) * mx, 1.2 * my); }   // parked cars
  g.fillStyle = '#1a1a1a'; g.fillRect(0, Y(0.3), SW, 0.3 * my);
  // pre-blur (the glass is never a sharp mirror); the mips then carry it to distance without aliasing
  const tmp = document.createElement('canvas'); tmp.width = SW; tmp.height = SH; const t2 = tmp.getContext('2d')!; t2.filter = 'blur(3px)'; t2.drawImage(cv, 0, 0); g.clearRect(0, 0, SW, SH); g.drawImage(tmp, 0, 0);
  // perf 9.4: uploaded at 1024 x 256 (512 x 128 on Low); windowRooms samples it at mip >= 2.5 of the 2048 strip, so the
  // top mips were never read: same image, a quarter of the memory
  const strip = new THREE.CanvasTexture(shrink(cv, streetStripWidth())); strip.name = 'interiors.streetStrip'; strip.colorSpace = THREE.SRGBColorSpace; strip.wrapS = THREE.RepeatWrapping; strip.generateMipmaps = true;
  strip.minFilter = THREE.LinearMipmapLinearFilter; strip.magFilter = THREE.LinearFilter; strip.anisotropy = 4;
  return (REG.strip = strip);
}

