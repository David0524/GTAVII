/**
 * Shop-window display goods (oversight 17 Dec, shoproom_day: "untextured pastel cylinders read as primitives"): one
 * code-drawn atlas, a row of real-looking goods per category, painted front-on with labels, shading and a highlight,
 * on a transparent ground. windowRooms.shopRoomNode samples it (mipmapped, so no stipple at distance) on the display
 * plane behind the glass. Parody brands only (invented names on the labels). Main thread (canvas); built once, lazily.
 *
 * Row r of ROWS covers 4.0 m of display width and 1.2 m of height above the riser (v 0 = riser top).
 */
import * as THREE from 'three/webgpu';

export const GOODS_ROWS = 11;
/** row 0 holds one hero piece per category, in HERO_CELLS cells across (cell c = category c; 0 unused) */
export const HERO_CELLS = 11;
/** per SHOP_KIND_ID: 0 none, 1 bottles, 2 cans and boxes, 3 dress forms and hats, 4 cakes, 5 flowers, 6 magazines,
 *  7 radios and cameras, 8 shoes, 9 toys, 10 jewelry */
export { GOODS_CAT, FALLBACK_KINDS, fallbackShopKind } from './shopKinds';
export const GOODS_W = 1024, GOODS_RH = 160; const W = GOODS_W, RH = GOODS_RH, PAD = 10;
/** perf 9.4: one GPU texture per process even if this module is instanced twice (a duplicate chunk or a second import
 *  path): the textures live on globalThis. Low tier / phones cap them with goodsTexCap(512) before the first use. */
type Reg = { atlas?: THREE.CanvasTexture; atlasCv?: HTMLCanvasElement; strip?: THREE.CanvasTexture; cap: number };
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
/** the full-size atlas canvas (CPU only; the art cards copy slices of it) */
export function goodsAtlasCanvas(): HTMLCanvasElement | null { goodsAtlas(); return REG.atlasCv ?? null; }

const BRANDS = ['PEP-UP', 'COLA-COMA', 'RHINEGILT', 'SHUFFLER', 'OLD CRONY', 'GLENFUDDLE', 'KETCHWELL', 'EMBERLY', 'DEL VISTA', 'CORN CRUNCHIES', 'ZEPHYRTONE', 'RADIOLUX', 'SNAPWELL', 'BUSTLE BROGUES', 'FLEETSHOE'];   // registered in brands.json (narrative e93b39d94); some are deliberate parodies

export function goodsAtlas(): THREE.CanvasTexture | null {
  if (REG.atlas) return REG.atlas;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = RH * GOODS_ROWS; const g = cv.getContext('2d')!;
  let h = 12345; const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  for (let r = 1; r < GOODS_ROWS; r++) {
    const y0 = r * RH, base = y0 + RH - PAD, top = y0 + PAD, Hm = base - top;   // usable band; 1.2 m tall
    const px = (m: number) => m / 1.2 * Hm;   // metres -> px (vertical); horizontal: 4.0 m over W
    const sx = W / 4.0 / (Hm / 1.2);           // aspect fix: horizontal px per vertical px-metre
    const shade = (x: number, y: number, w: number, hh: number, col: string, round = 0) => {
      g.fillStyle = col; g.beginPath(); if (round) g.roundRect(x, y, w, hh, round); else g.rect(x, y, w, hh); g.fill();
      const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
      g.fillStyle = gr; g.beginPath(); if (round) g.roundRect(x, y, w, hh, round); else g.rect(x, y, w, hh); g.fill();
    };
    const label = (x: number, y: number, w: number, hh: number, bg: string, fg: string, text: string) => {
      g.fillStyle = bg; g.fillRect(x, y, w, hh); g.fillStyle = fg; g.fillRect(x, y + hh * 0.12, w, Math.max(1, hh * 0.08));
      g.font = `bold ${Math.max(5, Math.round(hh * 0.34))}px "Arial Narrow", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(x + w / 2, y + hh * 0.55); const tw = g.measureText(text).width; if (tw > w * 0.9) g.scale(w * 0.9 / tw, 1); g.fillText(text, 0, 0); g.restore();
    };
    let x = 6;
    while (x < W - 40) {
      const gap = 4 + rnd() * 10;
      if (r === 1) {   // bottles: wine, liquor, tonic; label, cap, a glass highlight
        const bw = px(0.08 + rnd() * 0.04) * sx, bh = px(0.26 + rnd() * 0.16), glass = pick(['#2a4a22', '#5a3412', '#6a5a2a', '#24341e', '#8a8a78']);
        const neck = bw * 0.32, shoulder = bh * 0.62;
        shade(x, base - shoulder, bw, shoulder, glass, bw * 0.18); shade(x + (bw - neck) / 2, base - bh, neck, bh - shoulder + 2, glass);
        g.fillStyle = pick(['#c8a040', '#b01a12', '#1a1a1a']); g.fillRect(x + (bw - neck) / 2 - 1, base - bh - 2, neck + 2, bh * 0.08);
        label(x + bw * 0.08, base - shoulder * 0.75, bw * 0.84, shoulder * 0.42, pick(['#f0e6cc', '#e8d8a8', '#ffffff', '#c8281e']), '#1a1a1a', pick(BRANDS));
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + bw * 0.2, base - shoulder + 3, Math.max(1, bw * 0.08), shoulder * 0.5);
        x += bw + gap * 0.5;
      } else if (r === 2) {   // v4.2 (oversight: "pyramids of same-size dots"): mixed packaging, some standing, some laid flat or on their side
        const k2 = Math.floor(rnd() * 6), col = pick(['#c8281e', '#e8c040', '#2a5a9a', '#3a8a4a', '#e07020', '#f4f0e0']);
        if (k2 === 0) { const bw = px(0.2) * sx, bh = px(0.3 + rnd() * 0.08); shade(x, base - bh, bw, bh, col); label(x + bw * 0.08, base - bh * 0.92, bw * 0.84, bh * 0.3, '#ffffff', col, pick(BRANDS)); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, base - bh, bw, 2); x += bw + gap; }   // a cereal box, standing
        else if (k2 === 1) { const bw = px(0.3) * sx, bh = px(0.07); shade(x, base - bh, bw, bh, col); label(x + bw * 0.1, base - bh * 0.85, bw * 0.8, bh * 0.7, '#f4f0e0', col, pick(BRANDS)); x += bw + gap; }   // a box laid flat
        else if (k2 === 2) { const r2 = px(0.05); g.fillStyle = '#b8b8b0'; g.beginPath(); g.arc(x + r2 * sx, base - r2, r2, 0, 6.28); g.fill(); g.strokeStyle = col; g.lineWidth = r2 * 0.5; g.beginPath(); g.arc(x + r2 * sx, base - r2, r2 * 0.7, 0, 6.28); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(x + r2 * sx, base - r2, r2 * 0.2, 0, 6.28); g.fill(); x += r2 * 2 * sx + gap; }   // a can on its side, end-on
        else if (k2 === 3) { const cw = px(0.08) * sx, ch = px(0.12); shade(x, base - ch, cw, ch, '#b8b8b0', 2); label(x + 1, base - ch * 0.8, cw - 2, ch * 0.6, col, '#f4f0e0', pick(BRANDS)); x += cw + gap; }   // a single standing can
        else if (k2 === 4) { const jw = px(0.09) * sx, jh = px(0.14); shade(x, base - jh, jw, jh, pick(['#c86a2a', '#8a1a1a', '#d8c060']), jw * 0.3); g.fillStyle = '#c8c8c0'; g.fillRect(x + jw * 0.1, base - jh - 3, jw * 0.8, 4); label(x + jw * 0.1, base - jh * 0.65, jw * 0.8, jh * 0.35, '#f4ecd8', '#1a1a1a', pick(BRANDS)); x += jw + gap; }   // a jar with its lid
        else { const pw = px(0.14) * sx, ph = px(0.18); g.save(); g.translate(x + pw * 0.5, base); g.rotate(-0.25); shade(-pw / 2, -ph, pw, ph, col); label(-pw * 0.4, -ph * 0.8, pw * 0.8, ph * 0.3, '#ffffff', col, pick(BRANDS)); g.restore(); x += pw * 1.2 + gap; }   // a packet leaning
      } else if (r === 3) {   // a dress form on its stand, or a hat on a stand
        if (rnd() < 0.5) {
          const fw = px(0.36) * sx, fh = px(0.62), col = pick(['#7a1a2a', '#1a3a6a', '#2a2a2a', '#c8b898', '#3a5a3a']), sy = base - px(0.5);
          g.fillStyle = '#2a2420'; g.fillRect(x + fw / 2 - 2, sy, 4, px(0.5)); g.fillRect(x + fw * 0.25, base - 3, fw * 0.5, 3);
          g.fillStyle = col; g.beginPath(); g.moveTo(x + fw * 0.3, sy - fh); g.quadraticCurveTo(x + fw * 0.05, sy - fh * 0.75, x + fw * 0.22, sy - fh * 0.45); g.quadraticCurveTo(x - fw * 0.05, sy - fh * 0.1, x, sy + px(0.18));
          g.lineTo(x + fw, sy + px(0.18)); g.quadraticCurveTo(x + fw * 1.05, sy - fh * 0.1, x + fw * 0.78, sy - fh * 0.45); g.quadraticCurveTo(x + fw * 0.95, sy - fh * 0.75, x + fw * 0.7, sy - fh); g.closePath(); g.fill();
          const gr = g.createLinearGradient(x, 0, x + fw, 0); gr.addColorStop(0, 'rgba(0,0,0,0.4)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fill();
          g.fillStyle = '#c8b898'; g.fillRect(x + fw * 0.44, sy - fh - px(0.05), fw * 0.12, px(0.05));
          x += fw + gap * 2;
        } else {
          const hw = px(0.32) * sx, sh = px(0.3 + rnd() * 0.2), col = pick(['#3a3026', '#5a4a3a', '#1a1a1a', '#6a6a62']);
          g.fillStyle = '#8a7a5a'; g.fillRect(x + hw / 2 - 2, base - sh, 4, sh);
          shade(x + hw * 0.22, base - sh - px(0.11), hw * 0.56, px(0.11), col, 6); g.fillStyle = col; g.beginPath(); g.ellipse(x + hw / 2, base - sh, hw / 2, px(0.025), 0, 0, 6.28); g.fill();
          g.fillStyle = pick(['#8a1a1a', '#1a1a1a', '#c8a040']); g.fillRect(x + hw * 0.22, base - sh - px(0.035), hw * 0.56, px(0.02));
          x += hw + gap;
        }
      } else if (r === 4) {   // cakes and pies on stands
        const cw = px(0.28) * sx, sh = px(0.1 + rnd() * 0.12), ch = px(0.1 + rnd() * 0.08), col = pick(['#f4ecd8', '#6a3a20', '#e8b0b8', '#f0d080']);
        g.fillStyle = '#d8d8d0'; g.fillRect(x + cw / 2 - 2, base - sh, 4, sh); g.fillRect(x, base - sh - 3, cw, 3);
        shade(x + cw * 0.05, base - sh - 3 - ch, cw * 0.9, ch, col, 4); g.fillStyle = pick(['#c8281e', '#f4f0e8', '#3a8a4a']); for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x + cw * (0.15 + q * 0.17), base - sh - 3 - ch, 2.2, 0, 6.28); g.fill(); }
        x += cw + gap;
      } else if (r === 5) {   // flower buckets
        const bw = px(0.22) * sx, bh = px(0.2), fh = px(0.25 + rnd() * 0.25);
        g.fillStyle = '#3a5a2a'; for (let q = 0; q < 6; q++) g.fillRect(x + bw * (0.2 + q * 0.12), base - bh - fh * 0.7, 2, fh * 0.7);
        const fc = pick(['#c8281e', '#e8c040', '#f4f0e8', '#d86aa0', '#e07020', '#8a4ac8']);
        for (let q = 0; q < 9; q++) { g.fillStyle = q % 3 ? fc : '#4a7a3a'; g.beginPath(); g.arc(x + bw * (0.1 + rnd() * 0.8), base - bh - fh * (0.6 + rnd() * 0.4), px(0.03 + rnd() * 0.02), 0, 6.28); g.fill(); }
        shade(x, base - bh, bw, bh, '#7a7e74', 2);
        x += bw + gap;
      } else if (r === 6) {   // magazines face-out on a wire stand, two tiers
        const mw = px(0.2) * sx, mh = px(0.27);
        for (const tier of [0, 1]) { const col = pick(['#c8281e', '#1e3e78', '#f0c020', '#2a6a3a', '#e05a18', '#f4ecd8', '#101010']), yy = base - mh - tier * (mh + px(0.08));
          g.fillStyle = col; g.fillRect(x, yy, mw, mh); g.fillStyle = col === '#f4ecd8' || col === '#f0c020' ? '#1a1a1a' : '#f4f0e8';
          g.font = `900 ${Math.round(mh * 0.16)}px "Arial Narrow", Helvetica, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(pick(['GLOSS', 'TELE-WEEK', 'PRIZE FIGHT', 'BALLPARK', 'STARGAZER', 'GOTHAM']), x + 2, yy + 2, mw - 4);
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + mw * 0.15, yy + mh * 0.35, mw * 0.7, mh * 0.45); g.strokeStyle = '#8a8a80'; g.strokeRect(x, yy + mh - 2, mw, 2); }
        x += mw + gap * 0.4;
      } else if (r === 7) {   // tabletop radios and a camera or two
        if (rnd() < 0.7) { const rw = px(0.3) * sx, rh = px(0.18 + rnd() * 0.06), col = pick(['#5a3a24', '#e8dcc0', '#2a2a2a', '#8a1a1a', '#3a5a6a']);
          shade(x, base - rh, rw, rh, col, 6); g.fillStyle = 'rgba(0,0,0,0.5)'; for (let q = 0; q < 24; q++) { g.beginPath(); g.arc(x + rw * (0.1 + (q % 6) * 0.07), base - rh * (0.25 + Math.floor(q / 6) * 0.16), 1.3, 0, 6.28); g.fill(); }
          g.fillStyle = '#e8d8a0'; g.fillRect(x + rw * 0.58, base - rh * 0.75, rw * 0.32, rh * 0.25); g.fillStyle = '#1a1a1a'; for (const dx of [0.65, 0.84]) { g.beginPath(); g.arc(x + rw * dx, base - rh * 0.28, rh * 0.1, 0, 6.28); g.fill(); }
          x += rw + gap; }
        else { const cw = px(0.16) * sx, chh = px(0.1); shade(x, base - chh, cw, chh, '#1a1a1a', 3); g.fillStyle = '#b8b8b0'; g.fillRect(x, base - chh, cw, chh * 0.3); g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x + cw / 2, base - chh * 0.45, chh * 0.32, 0, 6.28); g.fill(); g.fillStyle = 'rgba(180,200,255,0.5)'; g.beginPath(); g.arc(x + cw / 2 - 2, base - chh * 0.5, chh * 0.1, 0, 6.28); g.fill(); x += cw + gap; }
      } else if (r === 8) {   // shoes in pairs on little risers, side on
        const sw = px(0.28) * sx, rh = px(0.05 + rnd() * 0.15), col = pick(['#3a2414', '#1a1a1a', '#6a3a1a', '#8a1a1a', '#c8b898']);
        g.fillStyle = '#d8d0c0'; g.fillRect(x, base - rh, sw, rh);
        for (const off of [0, 0.1]) { const yy = base - rh, xx = x + sw * off; g.fillStyle = col; g.beginPath(); g.moveTo(xx + sw * 0.05, yy); g.lineTo(xx + sw * 0.85, yy); g.quadraticCurveTo(xx + sw * 0.9, yy - px(0.06), xx + sw * 0.6, yy - px(0.07)); g.lineTo(xx + sw * 0.35, yy - px(0.12)); g.lineTo(xx + sw * 0.1, yy - px(0.12)); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(xx + sw * 0.4, yy - px(0.075), sw * 0.3, 1.5); }
        x += sw + gap;
      } else if (r === 9) {   // toys: boxed sets, a tin robot, a friction car, a top
        const k = Math.floor(rnd() * 4), col = pick(['#b8402c', '#3a5c94', '#c8962c', '#3c7a4a', '#c06a2c']);
        if (k === 0) { const bw = px(0.3) * sx, bh = px(0.2); shade(x, base - bh, bw, bh, col); label(x + bw * 0.1, base - bh * 0.85, bw * 0.8, bh * 0.35, '#f4ecd8', col, pick(['GEMINI', 'PARAGON', 'STARLING', 'WHIRLIGIG'])); x += bw + gap; }
        else if (k === 1) { const rw = px(0.1) * sx; shade(x, base - px(0.12), rw, px(0.12), '#9aa0a6'); shade(x + rw * 0.15, base - px(0.2), rw * 0.7, px(0.08), '#b8bcc0', 2); g.fillStyle = '#c8281e'; g.fillRect(x + rw * 0.3, base - px(0.17), rw * 0.4, px(0.02)); x += rw + gap; }
        else if (k === 2) { const cw = px(0.22) * sx; shade(x, base - px(0.07), cw, px(0.05), col, 4); shade(x + cw * 0.25, base - px(0.11), cw * 0.45, px(0.05), col, 4); g.fillStyle = '#1a1a1a'; for (const dx of [0.2, 0.78]) { g.beginPath(); g.arc(x + cw * dx, base - px(0.02), px(0.02), 0, 6.28); g.fill(); } x += cw + gap; }
        else { const tw = px(0.1) * sx; g.fillStyle = col; g.beginPath(); g.moveTo(x, base - px(0.07)); g.lineTo(x + tw, base - px(0.07)); g.lineTo(x + tw / 2, base); g.fill(); g.fillStyle = '#f0c020'; g.fillRect(x + tw * 0.1, base - px(0.08), tw * 0.8, px(0.015)); x += tw + gap; }
      } else {   // jewelry: velvet busts with necklaces, ring trays
        const bw = px(0.18) * sx, bh = px(0.3 + rnd() * 0.1);
        g.fillStyle = '#1a1a3a'; g.beginPath(); g.moveTo(x, base); g.lineTo(x + bw * 0.2, base - bh * 0.6); g.quadraticCurveTo(x + bw / 2, base - bh * 1.05, x + bw * 0.8, base - bh * 0.6); g.lineTo(x + bw, base); g.fill();
        g.strokeStyle = pick(['#e8c860', '#e8e8f0', '#d8b070']); g.lineWidth = 1.5; g.beginPath(); g.arc(x + bw / 2, base - bh * 0.62, bw * 0.22, 0.3, Math.PI - 0.3); g.stroke(); g.fillStyle = '#c8281e'; g.beginPath(); g.arc(x + bw / 2, base - bh * 0.42, 2, 0, 6.28); g.fill();
        shade(x + bw + 3, base - px(0.04), bw * 0.8, px(0.04), '#3a1a2a', 2); g.fillStyle = '#e8c860'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + bw + 7 + q * bw * 0.18, base - px(0.045), 1.6, 0, 6.28); g.fill(); }
        x += bw * 1.9 + gap;
      }
    }
    void top;
  }
  heroRow(g, rnd);
  REG.atlasCv = cv;
  const tex = new THREE.CanvasTexture(shrink(cv, Math.round(W * goodsAtlasScale()))); tex.name = 'interiors.goodsAtlas';
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4; tex.generateMipmaps = true;
  return (REG.atlas = tex);
}

/** Row 0: the bay's hero piece per category (oversight: "3-5x the rest"), each filling its cell's band (1.4 m tall). */
function heroRow(g: CanvasRenderingContext2D, rnd: () => number) {
  const CW = W / HERO_CELLS, top = PAD, base = RH - PAD, Hb = base - top, M = 5;
  const sh = (x: number, y: number, w: number, h: number, col: string, r = 0) => { g.fillStyle = col; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill();
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.14)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
  const lab = (x: number, y: number, w: number, h: number, bg: string, t: string) => { g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = '#1a1a1a'; g.font = `bold ${Math.max(5, Math.round(h * 0.45))}px "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h * 0.55, w * 0.9); };
  for (let c = 1; c < HERO_CELLS; c++) {
    const x0 = c * CW + M, w = CW - 2 * M, cx = x0 + w / 2, Y = (f: number) => base - Hb * f;   // f = fraction of 1.4 m
    g.fillStyle = 'rgba(8,6,4,0.5)'; g.beginPath(); g.ellipse(cx + w * 0.06, base - 2, w * 0.48, 4, 0, 0, 6.28); g.fill();   // its cast shadow on the cloth
    if (c === 1) { const bw = w / 3.4; for (let row = 0; row < 3; row++) for (let q = 0; q < 3 - row; q++) { const bx = x0 + w * 0.04 + q * bw * 1.1 + row * bw * 0.55, by = Y(0.22 * (row + 1)); sh(bx, by, bw, Hb * 0.2, ['#2a4a22', '#5a3412', '#6a5a2a'][q % 3], bw * 0.2); lab(bx + bw * 0.1, by + Hb * 0.07, bw * 0.8, Hb * 0.07, '#f0e6cc', 'RHINEGILT'); } }
    else if (c === 2) {   // v4.2: three wrapped boxes stacked with a lean: printed wrap, bevelled lids, string and a bow on the top one
      const B = [[0.86, 0.3, '#c8281e', 0.0], [0.66, 0.26, '#2a5a9a', 0.05], [0.48, 0.24, '#e8c040', -0.06]] as [number, number, string, number][];
      let yb = base;
      for (const [fw, fh, col, lean] of B) { const bw = w * fw, bh = Hb * fh; g.save(); g.translate(cx, yb); g.rotate(lean);
        sh(-bw / 2, -bh, bw, bh, col, 2);
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let q = -6; q < 8; q++) { g.beginPath(); g.moveTo(-bw / 2 + q * bw / 7, -bh); g.lineTo(-bw / 2 + q * bw / 7 + bh * 0.6, 0); g.stroke(); }   // printed wrap
        g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-bw / 2 - 2, -bh, bw + 4, bh * 0.16); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-bw / 2 - 2, -bh + bh * 0.16, bw + 4, 2);   // the lid, its bevel and shadow line
        g.fillStyle = '#f4ecd8'; g.fillRect(-1.5, -bh, 3, bh);   // the string
        g.restore(); yb -= bh * 0.98; }
      g.fillStyle = '#c8281e'; g.beginPath(); g.ellipse(cx - 6, yb + 2, 6, 3.5, -0.5, 0, 6.28); g.ellipse(cx + 6, yb + 2, 6, 3.5, 0.5, 0, 6.28); g.fill();   // the bow
    }
    else if (c === 3) { const col = ['#7a1a2a', '#1a3a6a', '#2a2a2a'][Math.floor(rnd() * 3)]; g.fillStyle = '#2a2420'; g.fillRect(cx - 2, Y(0.36), 4, Hb * 0.36); g.fillRect(cx - w * 0.25, base - 4, w * 0.5, 4);
      g.fillStyle = col; g.beginPath(); g.moveTo(cx - w * 0.2, Y(0.98)); g.quadraticCurveTo(cx - w * 0.42, Y(0.85), cx - w * 0.26, Y(0.66)); g.quadraticCurveTo(cx - w * 0.48, Y(0.45), cx - w * 0.46, Y(0.3)); g.lineTo(cx + w * 0.46, Y(0.3)); g.quadraticCurveTo(cx + w * 0.48, Y(0.45), cx + w * 0.26, Y(0.66)); g.quadraticCurveTo(cx + w * 0.42, Y(0.85), cx + w * 0.2, Y(0.98)); g.closePath(); g.fill();
      const gr = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = gr; g.fill(); g.fillStyle = '#e8d8a0'; g.fillRect(cx - 1.5, Y(0.95), 3, Hb * 0.25); }
    else if (c === 4) { g.fillStyle = '#d8d8d0'; g.fillRect(cx - 2, Y(0.3), 4, Hb * 0.3); g.fillRect(cx - w * 0.45, Y(0.3) - 3, w * 0.9, 3); for (let q = 0; q < 3; q++) { const tw = w * (0.8 - q * 0.2); sh(cx - tw / 2, Y(0.3 + (q + 1) * 0.16) - 3, tw, Hb * 0.16, ['#f4ecd8', '#e8b0b8', '#f4ecd8'][q], 3); } g.fillStyle = '#c8281e'; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(cx - w * 0.3 + q * w * 0.12, Y(0.47) - 3, 2.5, 0, 6.28); g.fill(); } }
    else if (c === 5) { sh(cx - w * 0.22, Y(0.4), w * 0.44, Hb * 0.4, '#8a8478', 4); g.fillStyle = '#3a5a2a'; for (let q = 0; q < 9; q++) g.fillRect(cx - w * 0.3 + q * w * 0.07, Y(0.75), 2, Hb * 0.35); for (let q = 0; q < 26; q++) { g.fillStyle = q % 4 ? ['#c8281e', '#e8c040', '#f4f0e8', '#d86aa0'][q % 4] : '#4a7a3a'; g.beginPath(); g.arc(cx + (rnd() - 0.5) * w * 0.85, Y(0.62 + rnd() * 0.36), 3 + rnd() * 3, 0, 6.28); g.fill(); } }
    else if (c === 6) { g.fillStyle = '#6a6a62'; g.fillRect(cx - 1.5, Y(1.0), 3, Hb); for (let r2 = 0; r2 < 4; r2++) for (let q = 0; q < 2; q++) { const mx = cx - w * 0.45 + q * w * 0.47, my = Y(0.96 - r2 * 0.22); g.fillStyle = ['#c8281e', '#1e3e78', '#f0c020', '#2a6a3a', '#e05a18', '#101010', '#f4ecd8', '#7a1a4a'][(r2 * 2 + q) % 8]; g.fillRect(mx, my, w * 0.43, Hb * 0.19); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(mx + 2, my + 2, w * 0.36, 3); } }
    else if (c === 7) { sh(x0 + w * 0.05, Y(0.72), w * 0.9, Hb * 0.72, '#5a3a24', 4); g.fillStyle = '#3a2416'; g.fillRect(x0 + w * 0.15, Y(0.62), w * 0.7, Hb * 0.3); g.fillStyle = 'rgba(0,0,0,0.45)'; for (let q = 0; q < 7; q++) g.fillRect(x0 + w * 0.18 + q * w * 0.095, Y(0.6), 2, Hb * 0.26); g.fillStyle = '#e8d8a0'; g.fillRect(x0 + w * 0.2, Y(0.25), w * 0.6, Hb * 0.06); g.fillStyle = '#c8a040'; for (const dx of [0.3, 0.7]) { g.beginPath(); g.arc(x0 + w * dx, Y(0.12), 3.5, 0, 6.28); g.fill(); } }
    else if (c === 8) { for (let q = 0; q < 3; q++) { const sw = w * (0.95 - q * 0.25), sy = Y(0.18 + q * 0.22); g.fillStyle = '#d8d0c0'; g.fillRect(cx - sw / 2, sy, sw, Hb * 0.22 * (q === 0 ? 1 : 0.15)); for (let s2 = 0; s2 < 3 - q; s2++) { const xx = cx - sw / 2 + sw * (0.08 + s2 * 0.3), col = ['#3a2414', '#1a1a1a', '#8a1a1a', '#c8b898'][(q + s2) % 4]; g.fillStyle = col; g.beginPath(); g.moveTo(xx, sy); g.lineTo(xx + sw * 0.26, sy); g.quadraticCurveTo(xx + sw * 0.28, sy - Hb * 0.04, xx + sw * 0.17, sy - Hb * 0.05); g.lineTo(xx + sw * 0.1, sy - Hb * 0.08); g.lineTo(xx + sw * 0.02, sy - Hb * 0.08); g.closePath(); g.fill(); } } }
    else if (c === 9) { sh(cx - w * 0.28, Y(0.42), w * 0.56, Hb * 0.4, '#9aa0a6', 3); sh(cx - w * 0.2, Y(0.62), w * 0.4, Hb * 0.19, '#b8bcc0', 3); g.fillStyle = '#c8281e'; g.fillRect(cx - w * 0.12, Y(0.56), w * 0.24, Hb * 0.04); g.fillStyle = '#f0c020'; for (const dx of [-0.08, 0.08]) { g.beginPath(); g.arc(cx + w * dx, Y(0.54), 2.5, 0, 6.28); g.fill(); } g.fillStyle = '#6a6e72'; for (const dx of [-0.2, 0.08]) g.fillRect(cx + w * dx, Y(0.02), w * 0.12, Hb * 0.02); g.fillRect(cx - w * 0.2, Y(0.0) - Hb * 0.02, w * 0.12, Hb * 0.02); g.fillRect(cx + w * 0.08, Y(0.0) - Hb * 0.02, w * 0.12, Hb * 0.02); g.fillRect(cx - w * 0.17, Y(0.02), w * 0.08, Hb * 0.02); g.fillStyle = '#9aa0a6'; g.fillRect(cx - w * 0.2, Y(0.02), w * 0.14, -(Hb * 0.0)); g.fillRect(cx - 1, Y(0.7), 2, Hb * 0.07); }
    else if (c === 10) { g.fillStyle = '#1a1a3a'; g.beginPath(); g.moveTo(cx - w * 0.45, base); g.lineTo(cx - w * 0.3, Y(0.45)); g.quadraticCurveTo(cx, Y(0.95), cx + w * 0.3, Y(0.45)); g.lineTo(cx + w * 0.45, base); g.fill(); g.strokeStyle = '#e8c860'; g.lineWidth = 2; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(cx, Y(0.5) + q * 5, w * (0.18 + q * 0.06), 0.35, Math.PI - 0.35); g.stroke(); } g.fillStyle = '#c8281e'; g.beginPath(); g.arc(cx, Y(0.3), 3.5, 0, 6.28); g.fill(); }
  }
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

