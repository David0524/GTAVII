/**
 * Procedural art cards for exact-text art slots that are final in code (oversight 10 Dec: the diner menu letter boards are
 * not image-pack art). Engine: for an art slot whose id is in ART_TEXT with kind 'letterboard' (isProceduralArt), use
 * artCardTexture(id, w / h) instead of looking for an image. Main thread (canvas). Cached per id and aspect.
 */
import * as THREE from 'three/webgpu';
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
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  g.fillStyle = t.paper ?? '#141412'; g.fillRect(0, 0, W, H);
  const lines = t.lines ?? [];
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let y = 0; y < H; y += H / 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const rows = [t.title, '', ...lines], lh = H / (rows.length + 1), px = Math.min(lh * 0.62, (W * 0.9) / Math.max(...rows.map((r) => r.length)) / 0.62);
  g.font = `bold ${Math.round(px)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  let hsh = 48271 * 977; const rnd = () => { hsh = (hsh * 16807) % 2147483647; return hsh / 2147483647; }; for (let q = 0; q < 8; q++) rnd();   // warmed up: the first draws of a small seed sit near 0
  rows.forEach((row, ri) => { const y = lh * (ri + 1), x0 = ri === 0 ? (W - g.measureText(row).width) / 2 : W * 0.05; let x = x0;
    for (const ch of row) { const w = g.measureText(ch).width; if (ch !== ' ' && (ri === 0 || x === x0 || rnd() > 0.006)) { g.save(); g.translate(x + w / 2, y + (rnd() - 0.5) * px * 0.08); g.rotate((rnd() - 0.5) * 0.08); g.fillStyle = '#eceae2'; g.fillText(ch, -w / 2, 0); g.restore(); } x += w * 1.02; } });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
}

/**
 * A split-flap slat or gate plate with its copy: off-white condensed capitals on a black flap with the hinge line across
 * the middle (destination and time slats), gold numerals on black for track slats and gate plates. Over the ingested
 * blank image when given. Deterministic; cached per art id, text, aspect and image presence.
 */
export function slatCardTexture(art: string, text: string, aspect: number, image?: CanvasImageSource, H = 128): THREE.Texture {
  if (isPaperArt(art) && !image) return paperCardTexture(art, text, aspect);
  const key = `slat:${art}:${text}:${aspect.toFixed(2)}:${image ? 1 : 0}:${H}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(32, Math.min(2048, Math.round(H * aspect)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const gold = /track|gate_plate/.test(art);
  if (image) g.drawImage(image, 0, 0, W, H);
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
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
}

/** Printed paper slots with their copy in ArtSlotOut.text (the Madison Sq rooms, oversight mad_v2): magazine covers
 *  ("MASTHEAD|cover line|cover line"), posted notices and rate cards ("TITLE|row|row"), price cards ("$1.98"). */
export const isPaperArt = (art: string) => /\.(mag|notice|ratecard|price|dir)(_|$)/.test(art);
function paperCardTexture(art: string, text: string, aspect: number): THREE.Texture {
  const kind = /\.mag/.test(art) ? 'mag' : /\.price/.test(art) ? 'price' : /\.dir/.test(art) ? 'dir' : 'notice', H = kind === 'price' ? 64 : kind === 'dir' ? 512 : 256;
  const key = `paper:${art}:${text}:${aspect.toFixed(2)}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(32, Math.min(1024, Math.round(H * aspect)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const [title, ...rows] = text.split('|');
  const fit = (t: string, px: number, maxW: number, font: string) => { const F = (q: number) => `${font} ${Math.round(q)}px "Helvetica Neue Condensed", "Arial Narrow", Helvetica, Arial, sans-serif`; g.font = F(px); const w = g.measureText(t).width, out = w > maxW ? px * (maxW / w) : px; g.font = F(out); return out; };
  if (kind === 'mag') {
    drawCover(g, W, H, title, rows, rnd, null);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex);
    // photo layouts: a CC0 photograph (Poly Haven previews, public/textures/interiors/covers) drawn in when it loads
    const lay = coverLayout(title);
    if (lay === 'photo' && typeof Image !== 'undefined') { const img = new Image(); img.onload = () => { drawCover(g, W, H, title, rows, mkRnd(title), img); tex.needsUpdate = true; }; img.src = `${COVER_BASE}textures/interiors/covers/c${hashStr(title) % 8}.jpg`; }
    return tex;
  } else if (kind === 'dir') {
    // a lobby directory: grooved black felt, the building's name in gold, white push-in letters for the tenants and floors
    g.fillStyle = '#121210'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let y = 0; y < H; y += H / 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#d8b860'; g.textAlign = 'center'; g.textBaseline = 'top'; fit(title, H * 0.06, W * 0.9, 'bold'); g.fillText(title, W / 2, H * 0.04);
    g.fillStyle = '#ecebe2'; g.textAlign = 'left'; g.font = `bold ${Math.round(Math.min(H * 0.05, (H * 0.8) / Math.max(1, rows.length) * 0.75))}px "Courier New", Courier, monospace`;
    rows.forEach((r, i) => { g.save(); g.translate(W * 0.07, H * 0.15 + i * (H * 0.8 / Math.max(10, rows.length))); g.rotate((rnd() - 0.5) * 0.01); g.fillText(r, 0, 0); g.restore(); });
  } else if (kind === 'price') {
    g.fillStyle = '#f6f0e0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b02a20'; g.lineWidth = Math.max(1, H * 0.06); g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(title, H * 0.62, W * 0.85, 'bold'); g.fillText(title, W / 2, H * 0.55);
  } else {
    g.fillStyle = '#efe6cc'; g.fillRect(0, 0, W, H); for (let q = 0; q < 60; q++) { g.fillStyle = `rgba(120,100,60,${rnd() * 0.06})`; g.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.3, rnd() * H * 0.2); }
    g.fillStyle = '#18161a'; g.textAlign = 'center'; g.textBaseline = 'top'; const tp = fit(title, H * 0.12, W * 0.9, 'bold'); g.fillText(title, W / 2, H * 0.06);
    g.fillRect(W * 0.08, H * 0.08 + tp * 1.15, W * 0.84, Math.max(1, H * 0.008));
    g.font = `${Math.round(Math.min(H * 0.065, (H * 0.7) / Math.max(1, rows.length) * 0.8))}px "Courier New", Courier, monospace`; g.textAlign = 'left';
    rows.forEach((r, i) => g.fillText(r, W * 0.08, H * 0.12 + tp * 1.3 + i * (H * 0.72 / Math.max(6, rows.length))));
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
}

const COVER_BASE: string = ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ?? '/';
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
    if (img) { const s = Math.max(W / img.width, H / img.height); g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, W, H); }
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
export function acquireCardTexture(a: { art?: string; text?: string; w: number; h: number }): THREE.Texture | null {
  const aspect = a.w / Math.max(0.05, a.h);
  const t = a.text && a.art ? slatCardTexture(a.art, a.text, aspect) : isProceduralArt(a.art) ? artCardTexture(a.art!, aspect) : null;
  if (t) refs.set(t, (refs.get(t) ?? 0) + 1);
  return t;
}
export function releaseCardTexture(t: THREE.Texture) {
  const n = (refs.get(t) ?? 1) - 1; if (n > 0) { refs.set(t, n); return; }
  refs.delete(t); for (const [k, v] of cache) if (v === t) cache.delete(k); t.dispose();
}
