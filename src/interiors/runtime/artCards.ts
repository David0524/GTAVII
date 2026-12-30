/**
 * Procedural art cards for exact-text art slots that are final in code (oversight 10 Dec: the diner menu letter boards are
 * not image-pack art). Engine: for an art slot whose id is in ART_TEXT with kind 'letterboard' (isProceduralArt), use
 * artCardTexture(id, w / h) instead of looking for an image. Main thread (canvas). Cached per id and aspect.
 */
import { drawUsMap } from './usMap';
import { photoTexture, releasePhotos } from './photoCards';
import { isShopArt, drawShopArt } from './shopCards';
import { goodsCanvas, GOODS_W, GOODS_RH } from '../goodsPaint';
import type * as THREE from 'three/webgpu';
import { BLANK_PLATES, base, late, canPaint, cardTex, fontSet, isLitSign, newCanvas, newImage, pixels } from './cardHost';
import { ART_TEXT } from '../artText';

export const isProceduralArt = (id?: string) => !!id && ART_TEXT[id]?.kind === 'letterboard';
/** Art slots that carry `text` (ArtSlotOut.text): narrative's blank art (Grand Central board slats and gate plates) with the
 *  copy set by the game. Engine: use slatCardTexture(slot.art, slot.text, w / h, image) for such slots; pass the ingested
 *  blank image when it has loaded (the letters are drawn over it) or nothing (a drawn blank stands in). */
export const hasSlotText = (a: { text?: string }) => !!a.text;
const cache = new Map<string, THREE.Texture>();
/** Grooved black felt with white push-in letters, a hair crooked, the odd letter missing (deterministic per board). */
export function artCardTexture(id: string, aspect: number, H = 512): THREE.Texture | null {
  const t = ART_TEXT[id]; if (!t || t.kind !== 'letterboard') return null;
  const key = `${id}:${aspect.toFixed(2)}:${H}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(64, Math.min(2048, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  g.fillStyle = t.paper ?? '#141412'; g.fillRect(0, 0, W, H);
  const lines = t.lines ?? [];
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let y = 0; y < H; y += H / 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const rows = [t.title, '', ...lines], lh = H / (rows.length + 1), px = Math.min(lh * 0.62, (W * 0.9) / Math.max(...rows.map((r) => r.length)) / 0.62);
  g.font = `bold ${Math.round(px)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  let hsh = 48271 * 977; const rnd = () => { hsh = (hsh * 16807) % 2147483647; return hsh / 2147483647; }; for (let q = 0; q < 8; q++) rnd();   // warmed up: the first draws of a small seed sit near 0
  rows.forEach((row, ri) => { const y = lh * (ri + 1), x0 = ri === 0 ? (W - g.measureText(row).width) / 2 : W * 0.05; let x = x0;
    for (const ch of row) { const w = g.measureText(ch).width; if (ch !== ' ' && (ri === 0 || x === x0 || rnd() > 0.006)) { g.save(); g.translate(x + w / 2, y + (rnd() - 0.5) * px * 0.08); g.rotate((rnd() - 0.5) * 0.08); g.fillStyle = '#eceae2'; g.fillText(ch, -w / 2, 0); g.restore(); } x += w * 1.02; } });
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/**
 * A split-flap slat or gate plate with its copy: off-white condensed capitals on a black flap with the hinge line across
 * the middle (destination and time slats), gold numerals on black for track slats and gate plates. Over the ingested
 * blank image when given. Deterministic; cached per art id, text, aspect and image presence.
 */
/** Grand Central's gate plates and train-board slats: the letters go on the owner's enamel plate. Until that small picture is in, on a drawn one. */
const plates = new Map<string, { img: HTMLImageElement; wait: (() => void)[] | null }>();
function plateLater(art: string, text: string, aspect: number, H: number): THREE.Texture | null {
  if (!canPaint) return null;
  let p = plates.get(art);
  if (!p) { const q = p = { img: newImage(), wait: [] as (() => void)[] | null }; plates.set(art, q); q.img.onload = () => { const w = q.wait ?? []; q.wait = null; for (const f of w) f(); }; q.img.src = `${base.url}textures/interiors/art/blank_${art.split('.').pop()}.webp`; }
  if (!p.wait) return slatCardTexture(art, text, aspect, p.img, H);
  const key = `plate:${art}:${text}:${aspect.toFixed(2)}:${H}`, hit = cache.get(key); if (hit) return hit;
  late.asked++;   // (painted again when the plate comes)
  const { img } = p, t = slatCardTexture(art, text, aspect, undefined, H, true); cache.set(key, t);
  p.wait.push(() => { if (cache.get(key) !== t) return; const c = slatCardTexture(art, text, aspect, img, H); (t.image as HTMLCanvasElement).getContext('2d')!.drawImage(c.image as HTMLCanvasElement, 0, 0); t.needsUpdate = true; });
  return t;
}
export function slatCardTexture(art: string, text: string, aspect: number, image?: CanvasImageSource, H = 128, plain = false): THREE.Texture {
  if (isToyRow(art)) return toyRowTexture(text, aspect);
  if (/\.flapboard(_|$)/.test(art)) return flapBoardTexture(text, aspect);
  { const gm = /\.goods_row(\d+)/.exec(art); if (gm) return goodsRowTexture(+gm[1], text, aspect); }
  if (isShopArt(art)) return shopTexture(art, text, aspect, 1.2);
  if (/\.litsign_map(_|$)/.test(art)) return routeMapTexture(text, aspect);
  if (/\.litsign_poster(_|$)/.test(art)) return posterCardTexture(text, aspect);   // a backlit ad lightbox: the poster on an emitter page
  if (isLitSign(art)) return signCardTexture(art, text, aspect);
  if (isPosterArt(art)) return posterCardTexture(text, aspect, /_faded/.test(art));
  if (/\.paper_/.test(art)) return sheetTexture(art, text, aspect);
  if (/\.brass_plate/.test(art)) return plateTexture(text, aspect);
  if (/\.lunette/.test(art)) return lunetteTexture(+text || 0, aspect);
  if (/\.clock(_|$)/.test(art)) return clockCardTexture(text);
  if (isPaperArt(art) && !image) return paperCardTexture(art, text, aspect);
  if (!image && !plain && BLANK_PLATES.includes(art)) { const t = plateLater(art, text, aspect, H); if (t) return t; }
  const key = `slat:${art}:${text}:${aspect.toFixed(2)}:${image ? 1 : 0}:${H}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(32, Math.min(2048, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const gold = /track|gate_plate/.test(art);
  if (image) g.drawImage(pixels(image), 0, 0, W, H);
  else {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1c1c1a'); gr.addColorStop(0.48, '#121211'); gr.addColorStop(0.52, '#0a0a09'); gr.addColorStop(1, '#161615'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, W, Math.max(1, H * 0.03));
  }
  const px = H * (art.includes('gate_plate') ? 0.42 : 0.66);
  g.font = `bold ${Math.round(px)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif`;
  g.textBaseline = 'middle'; g.textAlign = gold || art.includes('time') ? 'center' : 'left';
  const x = g.textAlign === 'center' ? W / 2 : H * 0.25, maxW = W - H * 0.4, tw = g.measureText(text).width;
  g.save(); g.translate(x, H * 0.53); if (tw > maxW) g.scale(maxW / tw, 1);
  g.fillStyle = gold ? '#e0b85a' : '#ecebe2'; g.fillText(text, 0, 0); g.restore();
  // the hinge: a hairline across the middle of every flap
  g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, H * 0.5 - Math.max(1, H * 0.012), W, Math.max(1, H * 0.024));
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/** Printed paper slots with their copy in ArtSlotOut.text (the Madison Sq rooms, oversight mad_v2): magazine covers
 *  ("MASTHEAD|cover line|cover line"), posted notices and rate cards ("TITLE|row|row"), price cards ("$1.98"). */
export const isPaperArt = (art: string) => /\.(mag|notice|ratecard|price|dir|turncard|usmap)(_|$)/.test(art);
function paperCardTexture(art: string, text: string, aspect: number): THREE.Texture {
  const kind = /\.mag/.test(art) ? 'mag' : /\.price/.test(art) ? 'price' : /\.dir/.test(art) ? 'dir' : /\.turncard/.test(art) ? 'turncard' : /\.usmap/.test(art) ? 'usmap' : 'notice', H = kind === 'price' ? 64 : kind === 'usmap' ? 768 : kind === 'dir' || /\.ratecard/.test(art) ? 512 : 256;
  const key = `paper:${art}:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(32, Math.min(kind === 'usmap' ? 1280 : 1024, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const [title, ...rows] = text.split('|');
  const fit = (t: string, px: number, maxW: number, font: string) => { const F = (q: number) => `${font} ${Math.round(q)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif`; g.font = F(px); const w = g.measureText(t).width, out = w > maxW ? px * (maxW / w) : px; g.font = F(out); return out; };
  if (kind === 'mag') {
    drawCover(g, W, H, title, rows, rnd, null);
    const tex = cardTex(cv, 4); cache.set(key, tex);
    // photo layouts: a CC0 photograph (Poly Haven previews, public/textures/interiors/covers) drawn in when it loads
    const lay = coverLayout(title);
    if (lay === 'photo' && canPaint) { const img = newImage(); img.onload = () => { drawCover(g, W, H, title, rows, mkRnd(title), img); tex.needsUpdate = true; }; img.src = `${base.url}textures/interiors/covers/c${hashStr(title) % 8}.jpg`; }
    return tex;
  } else if (kind === 'usmap') { drawUsMap(g, W, H, title, rows[0] ?? '', rnd);
  } else if (kind === 'dir') {
    // a lobby directory: grooved black felt, the building's name in gold, white push-in letters for the tenants and floors
    g.fillStyle = '#121210'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let y = 0; y < H; y += H / 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#d8b860'; g.textAlign = 'center'; g.textBaseline = 'top'; fit(title, H * 0.06, W * 0.9, 'bold'); g.fillText(title, W / 2, H * 0.04);
    g.fillStyle = '#ecebe2'; g.textAlign = 'left'; g.font = `bold ${Math.round(Math.min(H * 0.05, (H * 0.8) / Math.max(1, rows.length) * 0.75))}px "Courier New", Courier, monospace`;
    rows.forEach((r, i) => { g.save(); g.translate(W * 0.07, H * 0.15 + i * (H * 0.8 / Math.max(10, rows.length))); g.rotate((rnd() - 0.5) * 0.01); g.fillText(r, 0, 0); g.restore(); });
  } else if (kind === 'turncard') {
    // the card that is turned over in a shop's door: one word in poster type, a thin rule, a line under it, yellowed at the string
    const shut = title === 'CLOSED', ink = shut ? '#efe4c8' : '#1f3a6a'; g.fillStyle = shut ? '#8e2218' : '#e6dabb'; g.fillRect(0, 0, W, H); g.strokeStyle = ink; g.lineWidth = H * 0.018; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(title, H * 0.56, W * 0.84, 'bold'); g.fillText(title, W / 2, H * 0.44); g.font = `bold ${Math.round(H * 0.105)}px Georgia, "Times New Roman", serif`; g.fillText(rows[0] ?? '', W / 2, H * 0.8);
    for (let q = 0; q < 40; q++) { g.fillStyle = `rgba(90,66,30,${rnd() * 0.07})`; g.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.3, rnd() * H * 0.15); } g.fillStyle = '#2a2420'; g.beginPath(); g.arc(W / 2, H * 0.085, H * 0.018, 0, 7); g.fill();
  } else if (kind === 'price') {
    g.fillStyle = '#f6f0e0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b02a20'; g.lineWidth = Math.max(1, H * 0.06); g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(title, H * 0.62, W * 0.85, 'bold'); g.fillText(title, W / 2, H * 0.55);
  } else {
    // aged notice paper (oversight Corwin v2: "glowing white rectangles"): yellowed stock at a realistic albedo, foxing, a
    // darker curl along one edge, tape at the top corners, and now and then a torn-off corner (alpha cut)
    const base = ['#d8caa4', '#d2c29a', '#ddd0ae', '#cdbb90'][Math.floor(rnd() * 4)];
    g.fillStyle = base; g.fillRect(0, 0, W, H); for (let q = 0; q < 60; q++) { g.fillStyle = `rgba(120,96,50,${rnd() * 0.08})`; g.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.3, rnd() * H * 0.2); }
    { const e = Math.floor(rnd() * 4), cg = e < 2 ? g.createLinearGradient(e ? W : 0, 0, e ? W * 0.82 : W * 0.18, 0) : g.createLinearGradient(0, e > 2 ? H : 0, 0, e > 2 ? H * 0.85 : H * 0.15); cg.addColorStop(0, 'rgba(70,50,20,0.35)'); cg.addColorStop(1, 'rgba(70,50,20,0)'); g.fillStyle = cg; g.fillRect(0, 0, W, H); }
    g.fillStyle = '#18161a'; g.textAlign = 'center'; g.textBaseline = 'top'; const tp = fit(title, H * 0.12, W * 0.9, 'bold'); g.fillText(title, W / 2, H * 0.06);
    g.fillRect(W * 0.08, H * 0.08 + tp * 1.15, W * 0.84, Math.max(1, H * 0.008));
    let rp = Math.min(H * 0.065, (H * 0.7) / Math.max(1, rows.length) * 0.8); const rf = () => { g.font = `${rp.toFixed(1)}px "Courier New", Courier, monospace`; }; rf(); g.textAlign = 'left';
    const rw = Math.max(1, ...rows.map((r) => g.measureText(r).width)); if (rw > W * 0.84) { rp *= W * 0.84 / rw; rf(); }   // the longest line fits the sheet
    rows.forEach((r, i) => g.fillText(r, W * 0.08, H * 0.12 + tp * 1.3 + i * (H * 0.72 / Math.max(6, rows.length))));
    g.fillStyle = 'rgba(214,200,150,0.55)'; for (const sx of [0, 1]) { g.save(); g.translate(sx ? W * 0.88 : W * 0.12, H * 0.03); g.rotate((sx ? 0.5 : -0.5) + (rnd() - 0.5) * 0.3); g.fillRect(-W * 0.1, -H * 0.025, W * 0.2, H * 0.06); g.restore(); }   // tape
    if (rnd() < 0.3) { g.save(); g.globalCompositeOperation = 'destination-out'; const c = rnd() < 0.5; g.beginPath(); g.moveTo(c ? 0 : W, H); g.lineTo(c ? W * (0.15 + rnd() * 0.15) : W * (0.85 - rnd() * 0.15), H); g.lineTo(c ? 0 : W, H * (0.8 - rnd() * 0.12)); g.fill(); g.restore(); }   // torn corner
  }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

const hashStr = (t: string) => { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const mkRnd = (t: string) => { let h = hashStr(t) || 1; return () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; }; };
/** The cover layout family per title (oversight mad_v3: "every cover is the same clip-art template"). */
function coverLayout(title: string): 'photo' | 'illustrated' | 'type' | 'mast' { return (['photo', 'illustrated', 'type', 'mast', 'photo', 'illustrated'] as const)[hashStr(title) % 6]; }
/** A 1974 newsstand cover in one of four layouts: a full-bleed photograph under the masthead, a painted poster illustration
 *  in a white border, a type-only cover of stacked headlines, or a masthead with a numbered list of cover lines and an inset;
 *  a price box (75 cents or so) and, on some, the new UPC bars. Invented titles only. */
function drawCover(g: CanvasRenderingContext2D, W: number, H: number, title: string, rows: string[], rnd: () => number, img: HTMLImageElement | null) {
  const lay = coverLayout(title), PAL: [string, string, string][] = [['#c8281e', '#f4ecd8', '#1a1a1a'], ['#1e3e78', '#f8d848', '#ffffff'], ['#f0c020', '#1a1a1a', '#c8281e'], ['#2a6a3a', '#f4ecd8', '#f0c020'], ['#7a1a4a', '#f4ecd8', '#f8a060'], ['#e05a18', '#ffffff', '#1a1a1a'], ['#101010', '#e8c040', '#ffffff'], ['#f4ecd8', '#c8281e', '#1e3e78']];
  const [bg, fg, ac] = PAL[hashStr(title + 'p') % PAL.length];
  const font = (w: string, px: number, fam = '"Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif') => { g.font = `${w} ${Math.round(px)}px ${fam}`; };
  const fitText = (t: string, px: number, maxW: number, w = 'bold', fam?: string) => { font(w, px, fam); const tw = g.measureText(t).width; if (tw > maxW) font(w, px * (maxW / tw), fam); };
  g.textBaseline = 'top'; g.textAlign = 'left';
  const masthead = (y: number, col: string, shadow: boolean) => { fitText(title, H * 0.15, W * 0.9, '900'); if (shadow) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillText(title, W * 0.055, y + H * 0.006); } g.fillStyle = col; g.fillText(title, W * 0.05, y); };
  const price = (x: number, y: number, col: string) => { font('bold', H * 0.04); const t = `${[50, 60, 75, 75, 95, 1][Math.floor(rnd() * 6)] === 1 ? '$1' : `${[50, 60, 75, 75, 95][Math.floor(rnd() * 5)]}\u00a2`}`; const w = g.measureText(t).width + H * 0.02; g.strokeStyle = col; g.lineWidth = Math.max(1, H * 0.006); g.strokeRect(x - w, y, w, H * 0.055); g.fillStyle = col; g.fillText(t, x - w + H * 0.01, y + H * 0.008); };
  const barcode = () => { if (hashStr(title + 'b') % 3) return; const bx = W * 0.07, by = H * 0.83, bw = W * 0.22, bh = H * 0.11; g.fillStyle = '#ffffff'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#111'; let x = bx + bw * 0.06; while (x < bx + bw * 0.94) { const w = (1 + Math.floor(rnd() * 3)) * bw * 0.012; g.fillRect(x, by + bh * 0.08, w, bh * 0.7); x += w + (1 + Math.floor(rnd() * 2)) * bw * 0.012; } };
  if (lay === 'photo') {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (img) { const s = Math.max(W / img.width, H / img.height); g.drawImage(pixels(img), (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, W, H); }
    else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8aa0b0'); gr.addColorStop(1, '#4a4030'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    masthead(H * 0.02, fg === '#1a1a1a' ? '#ffffff' : fg, true);
    font('bold', H * 0.05); rows.forEach((r, i) => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(r, W * 0.065, H * 0.62 + i * H * 0.075 + H * 0.004); g.fillStyle = i ? '#ffffff' : '#f8e050'; g.fillText(r, W * 0.06, H * 0.62 + i * H * 0.075); });
    price(W * 0.95, H * 0.2, '#ffffff'); barcode();
  } else if (lay === 'illustrated') {
    g.fillStyle = '#f2ead6'; g.fillRect(0, 0, W, H);
    const ix = W * 0.06, iy = H * 0.2, iw = W * 0.88, ih = H * 0.74;
    const sky = g.createLinearGradient(0, iy, 0, iy + ih); sky.addColorStop(0, ac === '#ffffff' ? '#f0b060' : ac); sky.addColorStop(1, bg); g.fillStyle = sky; g.fillRect(ix, iy, iw, ih);
    g.fillStyle = 'rgba(255,240,200,0.85)'; g.beginPath(); g.arc(ix + iw * (0.25 + rnd() * 0.5), iy + ih * 0.3, iw * 0.14, 0, Math.PI * 2); g.fill();   // a painted sun
    g.fillStyle = 'rgba(20,20,30,0.75)'; g.beginPath(); g.moveTo(ix, iy + ih); let x = ix; while (x < ix + iw) { const bw = iw * (0.05 + rnd() * 0.08), bh = ih * (0.2 + rnd() * 0.45); g.lineTo(x, iy + ih - bh); g.lineTo(x + bw, iy + ih - bh); x += bw; } g.lineTo(ix + iw, iy + ih); g.closePath(); g.fill();   // a skyline in silhouette
    g.fillStyle = 'rgba(255,230,150,0.9)'; for (let q = 0; q < 40; q++) g.fillRect(ix + rnd() * iw, iy + ih * (0.62 + rnd() * 0.35), W * 0.008, H * 0.01);   // lit windows
    fitText(title, H * 0.13, W * 0.9, 'bold italic', 'Georgia, "Times New Roman", serif'); g.fillStyle = bg === '#f4ecd8' ? '#c8281e' : bg; g.fillText(title, W * 0.05, H * 0.035);
    font('bold', H * 0.04); g.fillStyle = '#f8f0d8'; rows.forEach((r, i) => g.fillText(r, ix + W * 0.03, iy + H * 0.02 + i * H * 0.055));
    price(W * 0.95, H * 0.15, '#1a1a1a');
  } else if (lay === 'type') {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = fg; g.fillRect(0, 0, W, H * 0.13); fitText(title, H * 0.09, W * 0.9, '900'); g.fillStyle = bg; g.fillText(title, W * 0.05, H * 0.02);
    const words = rows.join(' ').toUpperCase().split(/\s+/).filter(Boolean); let y = H * 0.17;
    words.forEach((w, i) => { if (y > H * 0.86) return; fitText(w, H * 0.16, W * 0.9, '900'); g.fillStyle = i % 2 ? ac : fg; g.fillText(w, W * 0.05, y); y += H * 0.15; });
    price(W * 0.95, H * 0.88, fg); barcode();
  } else {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, W, H); g.fillStyle = bg === '#f4ecd8' ? '#1e3e78' : bg; g.fillRect(0, 0, W, H * 0.22);
    masthead(H * 0.035, fg === bg ? '#ffffff' : fg, false);
    g.fillStyle = '#1a1a1a'; font('bold', H * 0.042); const list = [...rows, 'Letters', 'The Week in Review', 'Crossword'];
    list.forEach((r, i) => { g.fillStyle = i % 2 ? '#1a1a1a' : (ac === '#ffffff' ? '#c8281e' : ac); g.fillText(`${i + 1}  ${r}`, W * 0.06, H * 0.27 + i * H * 0.075); });
    const ix = W * 0.55, iy = H * 0.62, iw = W * 0.38, ih = H * 0.3, gr = g.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, `hsl(${Math.floor(rnd() * 360)},30%,60%)`); gr.addColorStop(1, `hsl(${Math.floor(rnd() * 360)},25%,30%)`); g.fillStyle = gr; g.fillRect(ix, iy, iw, ih); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.strokeRect(ix, iy, iw, ih);
    price(W * 0.95, H * 0.24, '#1a1a1a'); barcode();
  }
}

/** Runtime (engine 16 Dec: "the engine has no art-slot path; wire them on your side"): the card texture for an art slot
 *  the code draws itself (copy in `text`, or a procedural letter board), else null (image-pack art). Refcounted: each live
 *  interior acquires its cards and releases them on unload; a texture whose count reaches 0 is disposed and uncached. */
const refs = new Map<THREE.Texture, number>();
/** a hero-shop panel (shopCards.ts), painted at ~420 px a metre so a 30 cm row of jars doesn't take a wall panel's atlas space */
function shopTexture(art: string, text: string, aspect: number, metres: number): THREE.Texture {
  const px = /shop_(pack|gear)/.test(art) ? Math.round(metres * 900 / 16) * 16 : Math.round(Math.max(96, Math.min(512, metres * 420)) / 32) * 32, key = `shop:${art}:${text}:${aspect.toFixed(2)}:${px}`, hit = cache.get(key); if (hit) return hit;
  const tex = cardTex(drawShopArt(art, text, aspect, px), 8); tex.userData.lowScale = /shop_pack/.test(art) ? 0.45 : /shop_gear/.test(art) ? 0.6 : 0.8; cache.set(key, tex);
  if (/shop_hair/.test(art) && canPaint) {   // the salon prints (tools/interiors/salon_prints.py): one sheet of eight
    const cv = tex.image as HTMLCanvasElement, i = +text.replace(/\D/g, '') % 8, img = newImage();
    img.onload = () => { const w = img.width / 4, h = img.height / 2, m = cv.width * 0.075, dw = cv.width - 2 * m, dh = cv.height - 2 * m, sh = Math.min(h, w * dh / dw); cv.getContext('2d')!.drawImage(pixels(img), (i % 4) * w, Math.floor(i / 4) * h, w, sh, m, m, dw, dh); tex.needsUpdate = true; };
    img.src = `${base.url}textures/interiors/salon/portraits.webp`;
  }
  return tex;
}
/** engraved brass: number plates and photo captions */
function plateTexture(text: string, aspect: number): THREE.Texture {
  const key = `plate:${text}:${aspect.toFixed(2)}`, hit = cache.get(key); if (hit) return hit; const H = 96, W = Math.round(H * aspect), cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!, rnd = mkRnd(text);
  const gr = g.createLinearGradient(0, 0, W * 0.3, H); gr.addColorStop(0, '#a98b52'); gr.addColorStop(0.45, '#c4a468'); gr.addColorStop(1, '#7a6034'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let q = 0; q < 90; q++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '50,36,14' : '240,220,170'},${rnd() * 0.1})`; g.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.4, 1 + rnd() * 2); }
  g.strokeStyle = 'rgba(40,28,10,0.7)'; g.lineWidth = 3; g.strokeRect(5, 5, W - 10, H - 10); let px = H * 0.62; const F = () => { g.font = `bold ${px}px "T74 Schola", "Times New Roman", Georgia, serif`; }; F(); const w = g.measureText(text).width; if (w > W * 0.86) { px *= W * 0.86 / w; F(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,236,190,0.5)'; g.fillText(text, W / 2 + 1.5, H * 0.53 + 1.5); g.fillStyle = '#1e150a'; g.fillText(text, W / 2, H * 0.53);
  for (const [x, y] of [[H * 0.14, H / 2], [W - H * 0.14, H / 2]]) { g.fillStyle = '#5a4522'; g.beginPath(); g.arc(x, y, H * 0.045, 0, 7); g.fill(); }
  const t = cardTex(cv, 8); cache.set(key, t); return t;
}
/** the game's own typewriter and handwriting (public/fonts, OFL and GUST licenses); papers wait for them, a failed load falls back */
let fonts: 'no' | 'loading' | 'ready' = 'no';
export function paperFontsReady(): boolean {
  if (fonts === 'no') { if (typeof FontFace === 'undefined') { fonts = 'ready'; return true; } fonts = 'loading';
    void Promise.allSettled([['T74 Cursor', 'T74Cursor-400'], ['Patrick Hand', 'PatrickHand-400'], ['Caveat', 'Caveat-400-700'], ['T74 Schola', 'T74Schola-700']].map(async ([n, f]) => { fontSet().add(await new FontFace(n, `url(${base.url}fonts/${f}.woff2)`, n === 'Caveat' ? { weight: '400 700' } : {}).load()); })).then(() => { fonts = 'ready'; }); }
  return fonts === 'ready';
}
/** A sheet of paper from the room: typewriter ink with uneven strikes, or marker and pen; folds, a coffee ring, tape or a tack */
function sheetTexture(art: string, text: string, aspect: number): THREE.Texture {
  const key = `sheet:${art}:${text}:${aspect.toFixed(2)}`, hit = cache.get(key); if (hit) return hit;
  const H = aspect > 1.2 ? 320 : 512, W = Math.round(H * aspect), cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!, rnd = mkRnd(text + art), hand = /hand/.test(art), rows = text.split('|');
  g.fillStyle = /yellow/.test(art) ? '#d8bd52' : hand ? ['#dcd4bd', '#d3c8a6', '#cfd0c4'][Math.floor(rnd() * 3)] : ['#dbd2ba', '#d6ccb0', '#ddd6c4'][Math.floor(rnd() * 3)]; g.fillRect(0, 0, W, H);
  for (let q = 0; q < 900; q++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '90,70,40' : '255,250,235'},${rnd() * 0.07})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 5, 1 + rnd() * 1.5); }
  { const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(110,80,30,0)'); v.addColorStop(1, 'rgba(110,80,30,0.26)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  for (const y of rnd() < 0.7 ? [H / 3 + rnd() * 8, H * 2 / 3 + rnd() * 8] : [H / 2]) { g.fillStyle = 'rgba(70,55,30,0.16)'; g.fillRect(0, y, W, 1.6); g.fillStyle = 'rgba(255,252,240,0.3)'; g.fillRect(0, y + 1.8, W, 1.6); }   // folds
  if (rnd() < 0.22) { g.strokeStyle = 'rgba(96,60,24,0.22)'; g.lineWidth = 5; g.beginPath(); g.arc(W * rnd(), H * (0.5 + rnd() * 0.4), Math.min(W, H) * 0.17, rnd() * 6, rnd() * 6 + 4.6); g.stroke(); }
  // lines: the first one bigger, everything fitted to the width and the height
  const base = (hand ? 1.18 : 1) * Math.min(H * 0.105, H * 0.8 / (rows.length + 0.6) / 1.35), face = hand ? (rnd() < 0.5 ? '"Caveat", cursive' : '"Patrick Hand", cursive') : '"T74 Cursor", "Courier New", Courier, monospace', ink = hand ? ['#1d2440', '#1a1a1c', '#5a1712'][Math.floor(rnd() * 3)] : '#1b1920';
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; let y = H * 0.09 + base;
  rows.forEach((r, i) => { let px = i === 0 && rows.length > 2 ? base * 1.35 : base; const F = () => { g.font = `${hand || i === 0 ? 'bold ' : ''}${px}px ${face}`; }; F(); const w = g.measureText(r).width; if (w > W * 0.84) { px *= W * 0.84 / w; F(); }
    let x = hand ? W * 0.09 + rnd() * W * 0.03 : (W - g.measureText(r).width) / 2; const rise = hand ? (rnd() - 0.4) * 0.03 : 0; for (const ch of r) { const cw = g.measureText(ch).width; g.save(); g.translate(x, y + (x - W / 2) * -rise + (rnd() - 0.5) * px * (hand ? 0.09 : 0.045)); if (hand) g.rotate((rnd() - 0.5) * 0.09); g.globalAlpha = hand ? 0.9 : 0.62 + rnd() * 0.36; g.fillStyle = ink; g.fillText(ch, 0, 0); if (!hand && rnd() < 0.3) g.fillText(ch, 0.6, 0.3); g.restore(); x += cw; }
    if (i === 0 && !hand && rows.length > 2) { g.globalAlpha = 0.75; g.fillStyle = ink; g.fillRect(W * 0.1, y + px * 0.3, W * 0.8, 1.8); g.globalAlpha = 1; } y += Math.max(px * 1.4, base * 1.3) + (i === 0 ? base * 0.35 : 0); });
  if (rnd() < 0.6) { g.fillStyle = 'rgba(196,172,104,0.5)'; for (const s of [0, 1]) { g.save(); g.translate(s ? W * 0.93 : W * 0.07, H * 0.035); g.rotate((s ? 0.7 : -0.7) + (rnd() - 0.5) * 0.4); g.fillRect(-W * 0.09, -H * 0.022, W * 0.18, H * 0.044); g.restore(); } } else { g.fillStyle = ['#8a1c14', '#c8a030', '#d8d4c8'][Math.floor(rnd() * 3)]; g.beginPath(); g.arc(W / 2 + rnd() * 8, H * 0.035, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(W / 2 + 2, H * 0.031, 2.4, 0, 7); g.fill(); }
  const t = cardTex(cv, 8); cache.set(key, t); return t;
}
export function acquireCardTexture(a: { id?: string; use?: string; art?: string; text?: string; w: number; h: number }): THREE.Texture | null {
  const aspect = a.w / Math.max(0.01, a.h), typed = !a.text && a.art ? ART_TEXT[a.art] : undefined;
  if (typed && typed.kind !== 'letterboard' && typed.kind !== 'map') a = { ...a, text: [typed.title, ...(typed.lines ?? [])].join('|'), art: 'int.paper_typed' };   // copy that never got a picture: set it in type (they hung blank)
  const t = a.use === 'photo' && !a.art && !a.text ? photoTexture(a.id ?? '', aspect) : a.text && isShopArt(a.art ?? '') ? shopTexture(a.art!, a.text, aspect, Math.max(a.w, a.h)) : a.text && a.art ? slatCardTexture(a.art, a.text, aspect) : isProceduralArt(a.art) ? artCardTexture(a.art!, aspect) : null;
  if (t) refs.set(t, (refs.get(t) ?? 0) + 1);
  return t;
}
export function releaseCardTexture(t: THREE.Texture) {
  const n = (refs.get(t) ?? 1) - 1; if (n > 0) { refs.set(t, n); return; }
  refs.delete(t); for (const [k, v] of cache) if (v === t) cache.delete(k); releasePhotos(t); t.dispose();
}

/** Low-tier showcase impostor (oversight reshoot v3: "kids' blocks"): one riser row of period toys painted on a transparent
 *  card, seen from the front: tin robots, friction cars, boxed sets with printed lids, tops, a doll, soldiers, each with a
 *  little price tag, shaded from above. text = "seed:row". Alpha-cut by the card material. */
export const isToyRow = (art: string) => /\.toyrow(_|$)/.test(art);
function toyRowTexture(text: string, aspect: number): THREE.Texture {
  const key = `toyrow:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const H = 96, W = Math.max(64, Math.min(1024, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const cols = ['#b8402c', '#3a5c94', '#c8962c', '#3c7a4a', '#c06a2c', '#6a4a8a', '#9aa0a6', '#d8d0bc'];
  const n = Math.max(3, Math.round(W / (H * 0.9))), cw = W / n, base = H * 0.96;
  const shade = (x: number, y: number, w: number, hh: number, col: string) => { const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = col; g.fillRect(x, y, w, hh); g.fillStyle = gr; g.globalAlpha = 0.45; g.fillRect(x, y, w, hh); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x, y, w, Math.max(1, hh * 0.08)); };
  for (let q = 0; q < n; q++) {
    const cx = cw * (q + 0.5), col = cols[Math.floor(rnd() * cols.length)], kind = Math.floor(rnd() * 6), s = cw * 0.8;
    if (kind === 0) {   // tin robot: legs, body with a dial panel, head with a visor, antenna
      shade(cx - s * 0.18, base - s * 0.22, s * 0.12, s * 0.22, '#5a5e62'); shade(cx + s * 0.06, base - s * 0.22, s * 0.12, s * 0.22, '#5a5e62');
      shade(cx - s * 0.26, base - s * 0.62, s * 0.52, s * 0.4, col); g.fillStyle = '#e8dcb0'; g.fillRect(cx - s * 0.12, base - s * 0.52, s * 0.24, s * 0.12);
      shade(cx - s * 0.18, base - s * 0.86, s * 0.36, s * 0.24, '#a8b0b8'); g.fillStyle = '#e0a030'; g.fillRect(cx - s * 0.13, base - s * 0.79, s * 0.26, s * 0.07);
      g.fillStyle = '#c02020'; g.fillRect(cx - 1, base - s * 0.98, 2, s * 0.12);
    } else if (kind === 1) {   // friction car, side on: body, cabin with windows, wheels
      shade(cx - s * 0.45, base - s * 0.26, s * 0.9, s * 0.16, col); shade(cx - s * 0.22, base - s * 0.4, s * 0.42, s * 0.14, col);
      g.fillStyle = '#b8c8d0'; g.fillRect(cx - s * 0.18, base - s * 0.37, s * 0.15, s * 0.09); g.fillRect(cx + 0.0, base - s * 0.37, s * 0.15, s * 0.09);
      g.fillStyle = '#141414'; for (const wx of [-0.27, 0.27]) { g.beginPath(); g.arc(cx + wx * s, base - s * 0.09, s * 0.09, 0, 6.3); g.fill(); }
    } else if (kind === 2) {   // boxed set: a lid with a printed panel and title band
      const bw = s * 0.8, bh = s * (0.45 + rnd() * 0.35); shade(cx - bw / 2, base - bh, bw, bh, col);
      g.fillStyle = '#f0e8d0'; g.fillRect(cx - bw * 0.38, base - bh * 0.86, bw * 0.76, bh * 0.2); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(cx - bw * 0.3, base - bh * 0.6, bw * 0.6, bh * 0.4);
    } else if (kind === 3) {   // spinning top
      g.fillStyle = col; g.beginPath(); g.moveTo(cx - s * 0.28, base - s * 0.3); g.lineTo(cx + s * 0.28, base - s * 0.3); g.lineTo(cx, base); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(cx - s * 0.28, base - s * 0.32, s * 0.56, s * 0.05); g.fillStyle = '#3a2a1a'; g.fillRect(cx - 1.5, base - s * 0.44, 3, s * 0.14);
    } else if (kind === 4) {   // doll: skirt, bodice, head, hair
      g.fillStyle = col; g.beginPath(); g.moveTo(cx - s * 0.22, base); g.lineTo(cx + s * 0.22, base); g.lineTo(cx + s * 0.08, base - s * 0.4); g.lineTo(cx - s * 0.08, base - s * 0.4); g.fill();
      shade(cx - s * 0.08, base - s * 0.58, s * 0.16, s * 0.18, '#e8e0d0'); g.fillStyle = '#e8c0a0'; g.beginPath(); g.arc(cx, base - s * 0.67, s * 0.1, 0, 6.3); g.fill();
      g.fillStyle = '#6a4020'; g.beginPath(); g.arc(cx, base - s * 0.7, s * 0.105, Math.PI, 6.3); g.fill();
    } else {   // a line of toy soldiers
      for (let t = 0; t < 3; t++) { const sx = cx + (t - 1) * s * 0.26; shade(sx - s * 0.06, base - s * 0.4, s * 0.12, s * 0.4, t % 2 ? '#2a3a6a' : '#8a2020'); g.fillStyle = '#1a1a1a'; g.fillRect(sx - s * 0.05, base - s * 0.5, s * 0.1, s * 0.1); }
    }
    if (rnd() < 0.6) { g.fillStyle = '#f4ecd8'; g.fillRect(cx + s * 0.18, base - s * 0.14, s * 0.22, s * 0.12); g.fillStyle = '#b02020'; g.fillRect(cx + s * 0.18, base - s * 0.14, s * 0.22, 1.5); }   // price tag
  }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/** Backlit station signs (Penn m09: "blank black slabs"): white condensed capitals on a dark enamel face, drawn arrows
 *  (tokens <<, >>, ^^, vv), lines split by '|'. Art ids '*.litsign*' go on the atlas's emitter pages (the letters glow).
 *  '*.litsign_board': a departures board, the title in white over amber rows "TIME~DESTINATION~TRACK". */
export { isLitSign };
function signCardTexture(art: string, text: string, aspect: number): THREE.Texture {
  const board = /litsign_board/.test(art), H = board ? 512 : 160;
  const key = `sign:${art}:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(64, Math.min(2048, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  if (/litsign_cream/.test(art)) {   // a lunch counter's price box: milk glass gone cream, brown words, the price in orange ("words|price"; without a price one word in orange)
    const [w1, price] = text.split('|'), T = (t: string, y: number, px: number, col: string, sp = 0) => { g.font = `900 ${Math.round(px)}px "Helvetica Neue Condensed", "Arial Narrow", Impact, Helvetica, Arial, sans-serif`; const w = g.measureText(t).width, m = W * 0.88 / w; g.save(); g.translate(W / 2, y); g.scale(Math.min(1, m), 1); g.fillStyle = col; g.fillText(t, sp, 0); g.restore(); };
    const q = g.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.62); q.addColorStop(0, '#f0d9a0'); q.addColorStop(1, '#c9a868'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; const r = mkRnd(text);
    if (price) { T(w1, H * 0.29, H * 0.3, '#3c1c0c'); T(price, H * 0.69, H * 0.5, '#c23c08'); } else T(w1, H * 0.53, H * 0.66, '#c23c08');
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(70,40,10,${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() < 0.5 ? 0 : H * 0.86, W * (0.05 + r() * 0.2), H * 0.14); }
    const t2 = cardTex(cv, 4); cache.set(key, t2); return t2;
  }
  const amber = /litsign_amber/.test(art);   // the 1974 Penn ticket fascia: backlit amber panels, white letters (NARA 556685)
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, amber ? '#e0902c' : '#16191c'); gr.addColorStop(1, amber ? '#b8641a' : '#0c0e10'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const rnd = mkRnd(text);
  for (let q = 0; q < 6; q++) { g.fillStyle = `rgba(90,80,60,${0.05 + rnd() * 0.06})`; g.fillRect(rnd() * W, rnd() * H, W * (0.05 + rnd() * 0.2), H * 0.06); }   // grime streaks on the enamel
  const F = (px: number) => `bold ${Math.round(px)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif`;
  const lines = text.split('|');
  if (board) {
    const [title, ...rows] = lines, lh = H / (rows.length + 2.2);
    g.font = F(lh * 0.8); g.fillStyle = '#f2f0e8'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(title, W * 0.03, lh * 0.75);
    g.fillStyle = 'rgba(240,236,220,0.5)'; g.fillRect(W * 0.03, lh * 1.4, W * 0.94, Math.max(1, H * 0.004));
    rows.forEach((row, i) => { const y = lh * (i + 2.2); const [t, d, tr] = row.split('~');
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(W * 0.03, y - lh * 0.42, W * 0.94, lh * 0.84);
      g.font = F(lh * 0.66); g.fillStyle = i % 4 === 3 ? '#e0a040' : '#f0b850';
      g.textAlign = 'left'; g.fillText(t ?? '', W * 0.05, y); g.fillText(d ?? '', W * 0.2, y); g.textAlign = 'right'; g.fillText(tr ?? '', W * 0.95, y); });
  } else {
    const lh = H / lines.length;
    lines.forEach((ln, i) => {
      const y = lh * (i + 0.53); let t = ln.trim(); const L = t.startsWith('<<'), R = t.endsWith('>>'), U = t.includes('^^'), D = t.includes('vv');
      t = t.replace('<<', '').replace('>>', '').replace('^^', '').replace('vv', '').trim();
      let px = lh * 0.6; const aw = lh * 0.66; g.textBaseline = 'middle'; g.textAlign = 'center';
      const maxW = W - (L || R || U || D ? aw * 2.6 : H * 0.3);
      g.font = F(px); let tw = g.measureText(t).width; if (tw > maxW / 0.82) { px = Math.max(lh * 0.27, px * (maxW / 0.82) / tw); g.font = F(px); tw = g.measureText(t).width; }   // smaller first, then condensed (no squash)
      g.save(); g.translate(W / 2 + (L ? aw * 0.6 : 0) - (R ? aw * 0.6 : 0), y); if (tw > maxW) g.scale(maxW / tw, 1); g.fillStyle = '#f2f0e8'; g.fillText(t, 0, 0); g.restore();
      const arrow = (cx: number, dir: number) => { g.save(); g.translate(cx, y); g.rotate(dir); g.fillStyle = '#f2f0e8'; g.beginPath(); const s2 = lh * 0.3;
        g.moveTo(s2, 0); g.lineTo(0, -s2); g.lineTo(0, -s2 * 0.4); g.lineTo(-s2, -s2 * 0.4); g.lineTo(-s2, s2 * 0.4); g.lineTo(0, s2 * 0.4); g.lineTo(0, s2); g.closePath(); g.fill(); g.restore(); };
      if (L) arrow(aw * 0.9, Math.PI); if (R) arrow(W - aw * 0.9, 0); if (U) arrow(W - aw * 0.9, -Math.PI / 2); if (D) arrow(W - aw * 0.9, Math.PI / 2);
    });
  }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/** 1974 transit posters with copy (art '*.poster*', text "BRAND|tag line|style"): a flat colour field, the brand in heavy
 *  condensed type, a simple graphic (sun, bottle, cup, plane, frank, price ticket, awning, cab, pie, old man, chevron, by style), the tag line, paper age at the edges. */
export const isPosterArt = (art: string) => /\.poster(_|$)/.test(art);
function posterCardTexture(text: string, aspect: number, faded = false): THREE.Texture {
  const key = `poster:${text}:${aspect.toFixed(2)}:${faded ? 1 : 0}`; const hit = cache.get(key); if (hit) return hit;
  const H = 384, W = Math.max(64, Math.min(1024, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const [brand, tag = '', style = 'sun'] = text.split('|'), rnd = mkRnd(text);
  const PAL: [string, string, string][] = [['#c8281e', '#f4ecd8', '#f0c020'], ['#1e3e78', '#f4ecd8', '#f0a020'], ['#f0c020', '#1a1a1a', '#c8281e'], ['#2a5a3a', '#f4ecd8', '#e8d060'], ['#e05a18', '#fff4e0', '#1a1a1a'], ['#f4ecd8', '#1a1a1a', '#c8281e'], ['#3a2a5a', '#f4d8a0', '#e06080']];
  // colors the brand book fixes: Mercy's red, Fumbels blue, Kodger burnt orange and cream, Chock Full o' Nerves black and yellow
  const [bg, fg, ac] = ({ ticket: ['#f4ecd8', '#b0201c', '#c8281e'], awning: ['#f4ecd8', '#1e3e78', '#1e3e78'], cab: ['#f0b818', '#161412', '#161412'], oldman: ['#c8581c', '#f8ecd0', '#f8ecd0'] } as Record<string, [string, string, string]>)[style] ?? (brand.startsWith('CHOCK') ? ['#f0c020', '#1a1a1a', '#1a1a1a'] : PAL[hashStr(brand) % PAL.length]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.26; g.fillStyle = ac; g.strokeStyle = ac; g.lineWidth = R * 0.12;
  if (style === 'sun') { g.beginPath(); g.arc(cx, cy, R * 0.7, 0, 6.283); g.fill(); for (let q = 0; q < 12; q++) { const a = q * 0.5236; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85); g.lineTo(cx + Math.cos(a) * R * 1.2, cy + Math.sin(a) * R * 1.2); g.stroke(); } }
  else if (style === 'ticket') {   // a price ticket on its string: arrow end, punched hole, never anything star-like
    g.save(); g.translate(cx, cy); g.rotate(-0.16); g.beginPath(); g.moveTo(-R * 1.25, 0); g.lineTo(-R * 0.75, -R * 0.55); g.lineTo(R * 1.15, -R * 0.55); g.lineTo(R * 1.15, R * 0.55); g.lineTo(-R * 0.75, R * 0.55); g.closePath(); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(-R * 0.82, 0, R * 0.12, 0, 6.283); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = R * 0.035; g.beginPath(); g.moveTo(-R * 0.82, 0); g.quadraticCurveTo(-R * 1.3, -R * 0.7, -R * 0.9, -R * 1.1); g.stroke();
    g.fillStyle = bg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(R * 0.62)}px Rockwell, "Roboto Slab", Georgia, serif`; g.fillText('$4.99', R * 0.24, R * 0.02); g.restore(); }
  else if (style === 'awning') {   // a striped shop awning with a scalloped edge
    const n = 9, w = (R * 2.4) / n, x0 = cx - R * 1.2; for (let q = 0; q < n; q++) { g.fillStyle = q % 2 ? '#fffaf0' : ac; const a = x0 + q * w, b = a + w, in0 = cx + (a - cx) * 0.8, in1 = cx + (b - cx) * 0.8; g.beginPath(); g.moveTo(in0, cy - R * 0.6); g.lineTo(in1, cy - R * 0.6); g.lineTo(b, cy + R * 0.25); g.arc((a + b) / 2, cy + R * 0.25, w / 2, 0, Math.PI); g.closePath(); g.fill(); }
    g.fillStyle = ac; g.fillRect(cx - R, cy - R * 0.68, R * 2, R * 0.1); }
  else if (style === 'cab') {   // the door roundel: a black chess knight on taxi yellow
    g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.fill(); g.fillStyle = '#161412'; const X = (x: number) => cx + x * R, Y = (y: number) => cy + y * R;
    g.beginPath(); g.moveTo(X(-0.42), Y(0.66)); g.lineTo(X(0.46), Y(0.66)); g.quadraticCurveTo(X(0.62), Y(-0.2), X(0.1), Y(-0.56)); g.lineTo(X(0.06), Y(-0.78)); g.lineTo(X(-0.12), Y(-0.56)); g.quadraticCurveTo(X(-0.34), Y(-0.4), X(-0.58), Y(-0.02)); g.lineTo(X(-0.46), Y(0.16)); g.quadraticCurveTo(X(-0.2), Y(0.1), X(-0.02), Y(-0.02)); g.quadraticCurveTo(X(-0.04), Y(0.3), X(-0.42), Y(0.66)); g.closePath(); g.fill(); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(X(-0.16), Y(-0.28), R * 0.05, 0, 6.283); g.fill(); }
  else if (style === 'pie') {   // a slice behind its little glass door
    g.lineWidth = R * 0.08; g.strokeRect(cx - R * 0.95, cy - R * 0.75, R * 1.9, R * 1.5); g.beginPath(); g.moveTo(cx - R * 0.65, cy + R * 0.3); g.lineTo(cx + R * 0.6, cy + R * 0.3); g.lineTo(cx + R * 0.6, cy - R * 0.1); g.closePath(); g.fill(); g.fillStyle = fg; g.fillRect(cx - R * 0.75, cy + R * 0.36, R * 1.5, R * 0.07); g.beginPath(); g.arc(cx + R * 0.8, cy + R * 0.05, R * 0.06, 0, 6.283); g.fill(); }
  else if (style === 'oldman') {   // a squinting old man's head in a circle
    const ink = '#5a2410'; g.beginPath(); g.arc(cx, cy, R * 1.05, 0, 6.283); g.fill(); g.fillStyle = '#e8a878'; g.beginPath(); g.ellipse(cx, cy + R * 0.08, R * 0.56, R * 0.7, 0, 0, 6.283); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.ellipse(cx + e * R * 0.6, cy + R * 0.08, R * 0.13, R * 0.2, 0, 0, 6.283); g.fill(); }
    g.fillStyle = '#fffaf0'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(cx + e * R * 0.55, cy - R * 0.22, R * 0.14, R * 0.24, e * 0.3, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(cx + e * R * 0.24, cy - R * 0.17, R * 0.2, R * 0.06, e * 0.22, 0, 6.283); g.fill(); } g.beginPath(); g.ellipse(cx, cy + R * 0.36, R * 0.3, R * 0.09, 0, 0, 6.283); g.fill();
    g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = R * 0.05; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(cx + e * R * 0.12, cy); g.quadraticCurveTo(cx + e * R * 0.24, cy + R * 0.05, cx + e * R * 0.38, cy - R * 0.03); g.stroke(); g.lineWidth = R * 0.025; for (const a of [-0.1, 0.02, 0.14]) { g.beginPath(); g.moveTo(cx + e * R * 0.42, cy + a * R * 0.4); g.lineTo(cx + e * R * 0.52, cy + a * R); g.stroke(); } g.lineWidth = R * 0.05; }
    g.lineWidth = R * 0.04; g.beginPath(); g.moveTo(cx + R * 0.02, cy - R * 0.05); g.quadraticCurveTo(cx + R * 0.2, cy + R * 0.24, cx - R * 0.05, cy + R * 0.25); g.stroke(); g.beginPath(); g.moveTo(cx - R * 0.2, cy + R * 0.52); g.quadraticCurveTo(cx, cy + R * 0.56, cx + R * 0.22, cy + R * 0.48); g.stroke(); g.lineWidth = R * 0.025; for (const y of [-0.42, -0.34]) { g.beginPath(); g.moveTo(cx - R * 0.26, cy + y * R); g.quadraticCurveTo(cx, cy + (y - 0.05) * R, cx + R * 0.26, cy + y * R); g.stroke(); } }
  else if (style === 'bottle') { g.beginPath(); g.moveTo(cx - R * 0.12, cy - R * 1.2); g.lineTo(cx + R * 0.12, cy - R * 1.2); g.lineTo(cx + R * 0.14, cy - R * 0.6); g.quadraticCurveTo(cx + R * 0.45, cy - R * 0.4, cx + R * 0.42, cy); g.lineTo(cx + R * 0.42, cy + R * 1.1); g.lineTo(cx - R * 0.42, cy + R * 1.1); g.lineTo(cx - R * 0.42, cy); g.quadraticCurveTo(cx - R * 0.45, cy - R * 0.4, cx - R * 0.14, cy - R * 0.6); g.closePath(); g.fill(); g.fillStyle = fg; g.fillRect(cx - R * 0.42, cy + R * 0.1, R * 0.84, R * 0.4); }
  else if (style === 'cup') { g.beginPath(); g.moveTo(cx - R * 0.6, cy - R * 0.3); g.lineTo(cx + R * 0.6, cy - R * 0.3); g.lineTo(cx + R * 0.45, cy + R * 0.7); g.lineTo(cx - R * 0.45, cy + R * 0.7); g.closePath(); g.fill(); g.beginPath(); g.arc(cx + R * 0.66, cy + R * 0.1, R * 0.22, -1.4, 1.4); g.stroke(); for (const dx of [-0.25, 0, 0.25]) { g.beginPath(); g.moveTo(cx + dx * R, cy - R * 0.5); g.quadraticCurveTo(cx + dx * R + R * 0.15, cy - R * 0.8, cx + dx * R, cy - R * 1.1); g.lineWidth = R * 0.06; g.stroke(); } }
  else if (style === 'plane') { g.beginPath(); g.ellipse(cx, cy, R * 1.1, R * 0.16, -0.2, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(cx - R * 0.1, cy); g.lineTo(cx - R * 0.5, cy + R * 0.8); g.lineTo(cx - R * 0.25, cy + R * 0.8); g.lineTo(cx + R * 0.3, cy); g.fill(); g.beginPath(); g.moveTo(cx - R * 0.2, cy - R * 0.05); g.lineTo(cx - R * 0.55, cy - R * 0.7); g.lineTo(cx - R * 0.32, cy - R * 0.7); g.lineTo(cx + R * 0.2, cy - R * 0.1); g.fill(); }
  else if (style === 'figure') {
    // a 1970s fashion lightbox (Penn ref NARA 556703): standing figures in long coats and wide trousers, posed, in silhouette
    // on the lit field, a hat or a scarf here and there; wide cards get a row of them
    const n = W > H * 1.6 ? 3 : 1, fh = H * 0.62, top = H * 0.2;
    for (let i = 0; i < n; i++) {
      const fx = n === 1 ? cx : W * (0.22 + i * 0.28) + (rnd() - 0.5) * W * 0.04, lean = (rnd() - 0.5) * 0.12, col = i % 2 ? ac : fg;
      g.save(); g.translate(fx, top); g.rotate(lean); g.fillStyle = col;
      g.beginPath(); g.ellipse(0, fh * 0.06, fh * 0.045, fh * 0.06, 0, 0, 6.283); g.fill();                              // head
      if (rnd() < 0.5) { g.beginPath(); g.ellipse(0, fh * 0.015, fh * 0.11, fh * 0.022, 0, 0, 6.283); g.fill(); }      // a wide hat brim
      g.beginPath(); g.moveTo(-fh * 0.08, fh * 0.13); g.lineTo(fh * 0.08, fh * 0.13); g.lineTo(fh * 0.15, fh * 0.72); g.lineTo(-fh * 0.15, fh * 0.72); g.closePath(); g.fill();   // the coat
      g.fillRect(-fh * 0.1, fh * 0.72, fh * 0.08, fh * 0.26); g.fillRect(fh * 0.03, fh * 0.72, fh * 0.08, fh * 0.26);  // flared legs
      g.fillStyle = bg; g.fillRect(-fh * 0.012, fh * 0.2, fh * 0.024, fh * 0.5);                                         // the coat's front edge
      g.restore();
    }
  }
  else if (style === 'frank') { g.beginPath(); g.ellipse(cx, cy, R * 1.0, R * 0.3, -0.15, 0, 6.283); g.fill(); g.fillStyle = '#c8602a'; g.beginPath(); g.ellipse(cx, cy - R * 0.04, R * 1.15, R * 0.13, -0.15, 0, 6.283); g.fill(); g.strokeStyle = '#f0d020'; g.lineWidth = R * 0.05; g.beginPath(); for (let q = 0; q <= 8; q++) g.lineTo(cx - R * 0.8 + q * R * 0.2, cy - R * 0.06 + (q % 2 ? -1 : 1) * R * 0.05 + q * R * 0.03); g.stroke(); }
  else { for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(cx - R, cy + R * (q * 0.45 - 0.3)); g.lineTo(cx, cy + R * (q * 0.45 - 0.8)); g.lineTo(cx + R, cy + R * (q * 0.45 - 0.3)); g.lineWidth = R * 0.2; g.stroke(); } }
  const font = (px: number, w = '900') => `${w} ${Math.round(px)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif`;
  const fitLine = (t: string, y: number, px: number, col: string, w?: string) => { g.font = font(px, w); const tw = g.measureText(t).width, s = Math.min(1, (W * 0.88) / tw); g.save(); g.translate(W / 2, y); g.scale(s, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  fitLine(brand, H * 0.13, H * 0.13, fg); fitLine(tag, H * 0.87, H * 0.055, fg, 'bold');
  // paper age: a yellowed vignette, a torn corner, a scuff
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(120,100,60,0)'); vg.addColorStop(1, 'rgba(90,70,40,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (rnd() < 0.5) { g.fillStyle = 'rgba(220,210,190,0.9)'; g.beginPath(); const c = rnd() < 0.5; g.moveTo(c ? 0 : W, H); g.lineTo(c ? W * 0.12 : W * 0.88, H); g.lineTo(c ? 0 : W, H * 0.9); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(rnd() * W * 0.6, rnd() * H, W * 0.4, H * 0.01);
  if (faded) {   // '*.poster_faded' (Corwin v2: "pristine saturated red"): years in a lobby: ~30% faded toward the paper, sun-bleached at the top, the corners rubbed
    g.fillStyle = 'rgba(190,172,136,0.34)'; g.fillRect(0, 0, W, H);
    const sb = g.createLinearGradient(0, 0, 0, H * 0.5); sb.addColorStop(0, 'rgba(230,220,190,0.25)'); sb.addColorStop(1, 'rgba(230,220,190,0)'); g.fillStyle = sb; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(200,184,150,0.7)'; for (const [cx2, cy2] of [[0, 0], [W, 0], [0, H], [W, H]]) { g.beginPath(); g.arc(cx2, cy2, Math.min(W, H) * (0.04 + rnd() * 0.05), 0, 6.283); g.fill(); }
  }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/** A 1968 station clock face (art '*.clock', text "H:MM"): white dial, black baton markers, black hands, a red sweep hand,
 *  the maker's line; the square card is alpha-cut to the round dial (the housing shows round it). */
function clockCardTexture(text: string): THREE.Texture {
  const key = `clock:${text}`; const hit = cache.get(key); if (hit) return hit;
  const S = 256, cv = newCanvas(); cv.width = cv.height = S; const g = cv.getContext('2d')!, c = S / 2, R = S * 0.48;
  g.fillStyle = '#f4f2ea'; g.beginPath(); g.arc(c, c, R, 0, 6.283); g.fill();
  g.fillStyle = '#141414'; for (let q = 0; q < 60; q++) { const big = q % 5 === 0; g.save(); g.translate(c, c); g.rotate(q * 0.10472); g.fillRect(-(big ? 4 : 1.5), -R * 0.93, big ? 8 : 3, R * (big ? 0.18 : 0.07)); g.restore(); }
  g.font = 'bold 11px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('STANDARD ELECTRO-TIME', c, c + R * 0.38);
  const [h, m] = text.split(':').map(Number), hand = (a: number, len: number, w: number, col: string) => { g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = col; g.fillRect(-w / 2, -R * len, w, R * len + R * 0.12); g.restore(); };
  hand(((h % 12) + m / 60) * 0.5236, 0.55, 10, '#141414'); hand(m * 0.10472, 0.82, 7, '#141414'); hand(((m * 7) % 60) * 0.10472, 0.86, 2.5, '#c8281e');
  g.fillStyle = '#141414'; g.beginPath(); g.arc(c, c, 7, 0, 6.283); g.fill();
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/**
 * A 1970s split-flap departures board (Penn photoreal pass, oversight 17 Dec: "split-flap texture and real wear"): a
 * header painted on the frame; each row a run of individual flaps (dark grey, a hinge gap across the middle, white
 * condensed characters, the time and track in yellow), flaps a shade apart in tone, the odd one sitting a hair proud or
 * stuck mid-turn showing the top of the next character, dust settled along the top edges, the frame scuffed.
 * text = "TITLE|time~destination~track|...". Not lit: the board's own downlights carry it.
 */
function flapBoardTexture(text: string, aspect: number): THREE.Texture {
  const key = `flap:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const H = 640, W = Math.max(256, Math.min(2048, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const rnd = mkRnd(text), [title, ...rows] = text.split('|');
  g.fillStyle = '#16171a'; g.fillRect(0, 0, W, H);   // the frame
  for (let q = 0; q < 40; q++) { g.fillStyle = `rgba(150,140,120,${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 30, 1 + rnd() * 2); }   // scuffs on the frame
  const hh = H * 0.11; g.fillStyle = '#e8e4d8'; g.font = `bold ${Math.round(hh * 0.62)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(title.replace(/\s+/g, ' '), W * 0.025, hh * 0.6, W * 0.95);
  g.fillStyle = 'rgba(232,228,216,0.4)'; g.fillRect(W * 0.025, hh * 1.05, W * 0.95, 2);
  const rh = (H - hh * 1.3) / Math.max(rows.length, 1), cols = Math.floor(W / (rh * 0.62)), cw = (W * 0.95) / cols, x0 = W * 0.025;
  const F = (px: number) => `bold ${Math.round(px)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, sans-serif`;
  rows.forEach((row, i) => {
    const [tm = '', dest = '', tr = ''] = row.split('~'), y = hh * 1.3 + i * rh, fh = rh * 0.86;
    const line = (tm.padEnd(6) + dest).slice(0, cols - 3).padEnd(cols - 3) + tr.padStart(3);
    for (let c = 0; c < cols; c++) {
      const fx = x0 + c * cw, tone = 24 + Math.floor(rnd() * 12), proud = rnd() < 0.04 ? 1.5 : 0;
      g.fillStyle = `rgb(${tone},${tone},${tone + 2})`; g.fillRect(fx + 1, y + proud, cw - 2, fh);
      const gr = g.createLinearGradient(0, y, 0, y + fh); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(0.48, 'rgba(0,0,0,0)'); gr.addColorStop(0.52, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0.03)'); g.fillStyle = gr; g.fillRect(fx + 1, y + proud, cw - 2, fh);
      const ch = line[c] ?? ' ', yellow = c < 5 || c >= cols - 3;
      if (ch !== ' ') { g.fillStyle = yellow ? '#e8c050' : '#ecebe4'; g.font = F(fh * 0.78); g.textAlign = 'center'; g.fillText(ch, fx + cw / 2, y + fh * 0.53 + proud); }
      g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(fx + 1, y + fh * 0.5 - 0.75 + proud, cw - 2, 1.5);   // the hinge gap
      if (rnd() < 0.012) { g.fillStyle = '#2a2a2c'; g.fillRect(fx + 1, y + fh * 0.18, cw - 2, fh * 0.32); g.fillStyle = 'rgba(236,235,228,0.7)'; g.fillRect(fx + cw * 0.3, y + fh * 0.2, cw * 0.4, fh * 0.06); }   // stuck mid-turn
      g.fillStyle = 'rgba(160,150,130,0.12)'; g.fillRect(fx + 1, y + proud, cw - 2, 1.5);   // dust on the top edge
    }
  });
  const vg = g.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,30,20,0.18)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);   // grime toward the bottom
  const tex = cardTex(cv, 8); cache.set(key, tex); return tex;
}

/**
 * '*.litsign_map': the backlit route map on the 1974 Penn concourse (NARA 556704, Pickerell, Apr 1974): a cream panel lit
 * from behind, a title bar, the railroad drawn as bold coloured lines with station dots and names. Text "TITLE|SUBTITLE".
 */
function routeMapTexture(text: string, aspect: number): THREE.Texture {
  const key = `map:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const H = 320, W = Math.max(64, Math.min(1536, Math.round(H * aspect)));
  const cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const [title = 'ROUTES', sub = ''] = text.split('|');
  const bg = g.createRadialGradient(W / 2, H * 0.55, H * 0.2, W / 2, H * 0.55, W * 0.7); bg.addColorStop(0, '#f2cc84'); bg.addColorStop(1, '#c8984e');   // ~3200 K backlight through yellowed acrylic
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2e3550'; g.fillRect(0, 0, W, H * 0.17);
  g.fillStyle = '#fff4e0'; g.font = `bold ${Math.round(H * 0.11)}px Helvetica, Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText(title, W * 0.025, H * 0.087);
  g.font = `${Math.round(H * 0.06)}px Helvetica, Arial, sans-serif`; g.textAlign = 'right'; g.fillText(sub, W * 0.975, H * 0.087); g.textAlign = 'left';
  // the network in map units (x 0..1 west-east, y 0..1 north-south), lines [colour, stations]
  const P: Record<string, [number, number]> = { MONTREAL: [0.62, 0.08], ALBANY: [0.58, 0.32], BUFFALO: [0.28, 0.3], CHICAGO: [0.04, 0.42], BOSTON: [0.93, 0.3], PROVIDENCE: [0.88, 0.38], 'NEW HAVEN': [0.74, 0.47], 'NEW YORK': [0.66, 0.55], 'MONTAUK': [0.95, 0.52], PHILADELPHIA: [0.56, 0.66], HARRISBURG: [0.4, 0.63], PITTSBURGH: [0.2, 0.6], BALTIMORE: [0.48, 0.75], WASHINGTON: [0.43, 0.82], RICHMOND: [0.42, 0.94], 'NEWPORT NEWS': [0.56, 0.95] };
  const L: [string, string[]][] = [['#c8281e', ['BOSTON', 'PROVIDENCE', 'NEW HAVEN', 'NEW YORK', 'PHILADELPHIA', 'BALTIMORE', 'WASHINGTON', 'RICHMOND', 'NEWPORT NEWS']], ['#1e3e78', ['NEW YORK', 'ALBANY', 'BUFFALO', 'CHICAGO']], ['#2a7a3a', ['ALBANY', 'MONTREAL']], ['#e0901c', ['PHILADELPHIA', 'HARRISBURG', 'PITTSBURGH', 'CHICAGO']], ['#7a3a8a', ['NEW YORK', 'MONTAUK']]];
  const mx = (p: [number, number]) => W * 0.05 + p[0] * W * 0.9, my = (p: [number, number]) => H * 0.24 + p[1] * H * 0.7;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [c, st] of L) { g.strokeStyle = c; g.lineWidth = H * 0.028; g.beginPath(); st.forEach((n, i) => { const p = P[n]; i ? g.lineTo(mx(p), my(p)) : g.moveTo(mx(p), my(p)); }); g.stroke(); }
  g.font = `bold ${Math.round(H * 0.045)}px Helvetica, Arial, sans-serif`;
  for (const [n, p] of Object.entries(P)) {
    const big = n === 'NEW YORK'; g.fillStyle = '#fff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = H * 0.008;
    g.beginPath(); g.arc(mx(p), my(p), H * (big ? 0.03 : 0.018), 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#1a1a1a'; g.fillText(n, mx(p) + H * 0.03, my(p) - H * 0.035);
  }
  const tex = cardTex(cv, 8); cache.set(key, tex); return tex;
}

/**
 * '*.goods_rowN' (oversight, slice sidewalk review: display goods read as primitives): a slice of the shop-window goods
 * atlas (goodsAtlas.ts: painted, labelled parody packaging on a transparent ground), row N, at true scale (a row is 4.0 m
 * across and 1.2 m tall; the card shows the bottom `h` of it, h from the card's aspect at 0.5 m tall). The text seeds
 * where along the row the slice starts, so neighbouring windows differ. Alpha-cut on the card material.
 */
function goodsRowTexture(row: number, text: string, aspect: number): THREE.Texture {
  const key = `goods:${row}:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const src = goodsCanvas() ?? undefined;
  const H = 256, W = Math.max(32, Math.min(2048, Math.round(H * aspect))), half = W > 1024 ? 0.5 : 1;   // the card atlas keeps 512 px of a card at most: a long shelf is drawn at half size, at a quarter of the cost
  const cv = newCanvas(); cv.width = Math.round(W * half); cv.height = H * half; const g = cv.getContext('2d')!; g.scale(half, half);
  if (row === 11) { g.save(); const sxF = W / (H * aspect); g.scale(sxF, 1); drawFacings(g, H * aspect, H, hashStr(text)); g.restore(); }   // drawn at true aspect, squeezed if the canvas is capped
  else if (src) {
    const bandH = GOODS_RH * (0.5 / 1.2), sw = Math.min(GOODS_W, GOODS_W * (0.5 * aspect) / 4.0), sx = (hashStr(text) % 1000) / 1000 * (GOODS_W - sw);
    const r = Math.max(1, Math.min(10, row)), sy = (r + 1) * GOODS_RH - 10 - bandH;
    g.drawImage(src, sx, sy, sw, bandH, 0, 0, W, H);
  }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}

/**
 * Row 11, shelf facings (oversight, slice review: "bodega shelves read as tiny cubes"; the window row 2 is sparse by
 * design): a grocery shelf packed edge to edge, the way a 1974 bodega stocked it. Cereal and soap boxes stand tall, cans
 * sit two high, jars and bottles fill in, in runs of 2-6 of the same product with its label facing out. The goods take
 * 70-95% of the card's height (the gap to the shelf above). Drawn per card from its text seed, so no two shelves match.
 */
function drawFacings(g: CanvasRenderingContext2D, W: number, H: number, seed: number) {
  let h = seed || 1; const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const GROCERY = ['PEP-UP', 'COLA-COMA', 'KETCHWELL', 'EMBERLY', 'DEL VISTA', 'CORN RUBBLE'];   // grocery names from goodsAtlas.BRANDS (registered)
  const COLS = ['#c8281e', '#e8c040', '#2a5a9a', '#3a8a4a', '#e07020', '#f4f0e0', '#7a1a4a', '#1e3e78', '#d8c060', '#8a1a1a'];
  const side = (x: number, y: number, w: number, hh: number, col: string) => {
    g.fillStyle = col; g.fillRect(x, y, w, hh);
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = gr; g.fillRect(x, y, w, hh);
  };
  const label = (x: number, y: number, w: number, hh: number, bg: string, fg: string, t: string) => {
    g.fillStyle = bg; g.fillRect(x, y, w, hh); g.fillStyle = fg;
    g.font = `bold ${Math.max(6, Math.round(hh * 0.42))}px "Arial Narrow", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(x + w / 2, y + hh / 2); const tw = g.measureText(t).width; if (tw > w * 0.9) g.scale(w * 0.9 / tw, 1); g.fillText(t, 0, 0); g.restore();
  };
  const base = H - 1;
  for (let x = rnd() * 6; x < W - 4;) {
    const kind = Math.floor(rnd() * 5), col = pick(COLS), brand = pick(GROCERY), run = 2 + Math.floor(rnd() * 5);
    for (let n = 0; n < run && x < W - 4; n++) {
      if (kind === 0 || kind === 1) {   // a tall box (cereal, soap powder, crackers)
        const bw = H * (kind ? 0.34 : 0.46), bh = H * (kind ? 0.72 : 0.9);
        side(x, base - bh, bw, bh, col); label(x + bw * 0.08, base - bh * 0.85, bw * 0.84, bh * 0.26, n % 2 ? '#ffffff' : '#f4ecd8', col, brand);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, base - bh, bw, 2); x += bw + 1;
      } else if (kind === 2) {   // cans, two high
        const cw = H * 0.22, ch = H * 0.36;
        for (const y0 of [base - ch, base - 2 * ch - 1]) { side(x, y0, cw, ch, '#b8b8b0'); label(x + 1, y0 + ch * 0.18, cw - 2, ch * 0.64, col, '#f4f0e0', brand); g.fillStyle = '#8a8a84'; g.fillRect(x, y0, cw, 2); }
        x += cw + 1;
      } else if (kind === 3) {   // jars with lids
        const jw = H * 0.26, jh = H * 0.46;
        side(x, base - jh, jw, jh, pick(['#c86a2a', '#8a1a1a', '#d8c060', '#5a3a1a'])); g.fillStyle = '#c8c8c0'; g.fillRect(x + jw * 0.08, base - jh - H * 0.05, jw * 0.84, H * 0.05);
        label(x + jw * 0.1, base - jh * 0.7, jw * 0.8, jh * 0.4, '#f4ecd8', '#1a1a1a', brand); x += jw + 2;
      } else {   // bottles (ketchup, soda, bleach)
        const bw = H * 0.2, bh = H * (0.6 + rnd() * 0.25), sh = bh * 0.62, nk = bw * 0.36, glass = pick(['#8a1a12', '#2a4a22', '#e8e8e0', '#5a3412']);
        side(x, base - sh, bw, sh, glass); side(x + (bw - nk) / 2, base - bh, nk, bh - sh + 2, glass);
        g.fillStyle = pick(['#c8a040', '#b01a12', '#f4f0e0']); g.fillRect(x + (bw - nk) / 2 - 1, base - bh - 2, nk + 2, H * 0.04);
        label(x + bw * 0.06, base - sh * 0.8, bw * 0.88, sh * 0.4, '#f4ecd8', '#1a1a1a', brand); x += bw + 2;
      }
    }
    if (rnd() < 0.12) x += H * (0.3 + rnd() * 0.6);   // a gap where stock sold through
  }
}

/** Paint the shared goods picture now (the title card), so the first shop window met in play does not pay for it (50 ms). */
export function warmGoods() { const c = goodsCanvas(); c?.getContext('2d')?.getImageData(0, 0, 1, 1); }

/** A painted lunette of 1912 under sixty years of varnish and smoke: one draped figure in a jewel's color on a gold ground, a garland, a
 *  low parapet. Our own drawing (the hotel's are known only from a sentence: "jewels as female figures"). */
function lunetteTexture(n: number, aspect: number): THREE.Texture {
  const key = `lunette:${n}`; const hit = cache.get(key); if (hit) return hit;
  const H = 384, W = Math.round(H * aspect), cv = newCanvas(); cv.width = W; cv.height = H; const g = cv.getContext('2d')!, rnd = mkRnd(`lunette${n}`);
  const [robe, deep, light] = [['#7a2028', '#3e0f16', '#b0545a'], ['#22566a', '#0f2c3a', '#5c97a6'], ['#3a6a44', '#183420', '#7aa27a'], ['#7a5a96', '#34244a', '#aa90c0'], ['#a8782a', '#5a3a10', '#d8b468'], ['#8a5a54', '#48282a', '#c89a90'], ['#48688a', '#1e3048', '#90aac4'], ['#6a6a5a', '#30302a', '#a8a690']][n % 8];
  const bg = g.createRadialGradient(W / 2, H * 0.75, H * 0.1, W / 2, H * 0.75, W * 0.6); bg.addColorStop(0, '#b8924e'); bg.addColorStop(0.6, '#8a6832'); bg.addColorStop(1, '#4a3418'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,220,140' : '40,24,8'},${0.03 + rnd() * 0.06})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 8 + rnd() * 46, 3 + rnd() * 12, rnd() * 3, 0, 7); g.fill(); }
  g.fillStyle = '#6a5a40'; g.fillRect(0, H * 0.86, W, H * 0.14); g.fillStyle = '#8c7a58'; g.fillRect(0, H * 0.85, W, H * 0.025); g.fillStyle = '#3e3220'; for (let x = 6; x < W; x += H * 0.12) g.fillRect(x, H * 0.91, H * 0.07, H * 0.06);
  // garlands swung to the corners
  for (const e of [-1, 1]) for (let i = 0; i < 46; i++) { const t = i / 45, x = W / 2 + e * (H * 0.34 + t * W * 0.33), y = H * (0.44 + 0.3 * Math.sin(t * Math.PI) * 0.7 + t * 0.2); g.fillStyle = ['#3a4a24', '#55642e', '#7a3a2c', '#a88a3a'][Math.floor(rnd() * 4)]; g.beginPath(); g.ellipse(x + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 16, 5 + rnd() * 6, 3 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); }
  // the figure: seated on the parapet, the drapery running out along it
  const s = n % 2 ? -1 : 1; g.save(); g.translate(W / 2, 0); g.scale(s, 1); const u = H / 100;
  const cloth = g.createLinearGradient(-30 * u, 0, 48 * u, 0); cloth.addColorStop(0, deep); cloth.addColorStop(0.35, robe); cloth.addColorStop(0.55, light); cloth.addColorStop(0.7, robe); cloth.addColorStop(1, deep);
  g.fillStyle = cloth; g.beginPath(); g.moveTo(-10 * u, 42 * u); g.bezierCurveTo(-17 * u, 58 * u, -22 * u, 76 * u, -26 * u, 87 * u); g.lineTo(62 * u, 88 * u); g.bezierCurveTo(48 * u, 80 * u, 36 * u, 76 * u, 28 * u, 68 * u); g.bezierCurveTo(20 * u, 60 * u, 12 * u, 56 * u, 9 * u, 42 * u); g.closePath(); g.fill();
  g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const t = i / 25, x0 = (-8 + t * 15) * u, x1 = (-24 + t * 80) * u; g.strokeStyle = i % 3 ? deep : light; g.globalAlpha = 0.3 + rnd() * 0.25; g.lineWidth = (0.5 + rnd() * 1.1) * u; g.beginPath(); g.moveTo(x0, (44 + rnd() * 5) * u); g.bezierCurveTo(x0 + (x1 - x0) * 0.15, 62 * u, x0 + (x1 - x0) * 0.55, (70 + rnd() * 6) * u, x1, 87 * u); g.stroke(); } g.globalAlpha = 1;
  const skin = '#b88a62', shade = '#7a5236'; g.strokeStyle = shade; g.lineWidth = 5.4 * u; g.beginPath(); g.moveTo(8 * u, 36 * u); g.quadraticCurveTo(20 * u, 44 * u, 25 * u, 33 * u); g.stroke(); g.strokeStyle = skin; g.lineWidth = 4.2 * u; g.stroke(); g.strokeStyle = skin; g.lineWidth = 4.6 * u; g.beginPath(); g.moveTo(-9 * u, 37 * u); g.quadraticCurveTo(-16 * u, 50 * u, -8 * u, 60 * u); g.stroke();
  g.fillStyle = cloth; g.beginPath(); g.ellipse(0, 41 * u, 10 * u, 11 * u, 0, 0, 7); g.fill(); g.fillStyle = skin; g.fillRect(-2.2 * u, 25 * u, 4.4 * u, 8 * u); g.beginPath(); g.ellipse(0.6 * u, 21 * u, 4.6 * u, 6 * u, 0.12, 0, 7); g.fill(); g.fillStyle = 'rgba(90,54,30,.5)'; g.beginPath(); g.ellipse(-1.6 * u, 22 * u, 2.6 * u, 5 * u, 0.1, 0, 7); g.fill();
  g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(-1.2 * u, 17.6 * u, 6.2 * u, 5 * u, -0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(-5.6 * u, 21 * u, 2.6 * u, 3.4 * u, 0, 0, 7); g.fill(); g.fillStyle = light; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((-4 + i * 2.2) * u, (14.6 + Math.abs(i - 2) * 0.5) * u, 0.9 * u, 0, 7); g.fill(); } const gl = g.createRadialGradient(26 * u, 28 * u, 0, 26 * u, 28 * u, 7 * u); gl.addColorStop(0, '#fff0c8'); gl.addColorStop(0.35, light); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.beginPath(); g.arc(26 * u, 28 * u, 7 * u, 0, 7); g.fill(); g.restore();
  // the years: brown varnish, drips from a leak, a net of cracks
  g.fillStyle = 'rgba(44,28,10,.55)'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const x = rnd() * W, l = H * (0.2 + rnd() * 0.6), d = g.createLinearGradient(0, 0, 0, l); d.addColorStop(0, 'rgba(210,190,150,.16)'); d.addColorStop(1, 'rgba(210,190,150,0)'); g.fillStyle = d; g.fillRect(x, 0, 4 + rnd() * 14, l); }
  g.strokeStyle = 'rgba(20,12,4,.35)'; g.lineWidth = 0.8; for (let i = 0; i < 60; i++) { let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 4; q++) { x += (rnd() - 0.5) * 34; y += (rnd() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
  const tex = cardTex(cv, 4); cache.set(key, tex); return tex;
}
