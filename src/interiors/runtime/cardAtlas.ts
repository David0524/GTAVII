/**
 * One atlas for every code-drawn art card (perf 9.4 gate: each card had its own MeshBasicNodeMaterial, so every unit that
 * streamed in during street play built nodes). Cards are copied from their canvas textures (artCards.ts) into shelf-packed
 * pages; every card on a page shares that page's single material (created and warmed up front), and each card mesh gets
 * its own small plane whose UVs point at its rect. A page whose cards are all released is cleared and reused.
 * A card whose canvas is redrawn later (a magazine cover's photo arriving) is copied again on the next sync().
 */
import * as THREE from 'three/webgpu';
import { createCardMaterial } from './material';

type Rect = { x: number; y: number; w: number; h: number };
interface Entry { tex: THREE.Texture; page: Page; rect: Rect; refs: number; version: number }
interface Page { lit: boolean; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mat: THREE.MeshBasicNodeMaterial; x: number; y: number; row: number; live: number; dirty: boolean }

let SIZE = 2048;
const pages: Page[] = [];
const entries = new Map<THREE.Texture, Entry>();
const PAD = 2;

/** Low tier / phones: 1024 pages (4 MB each instead of 16). Call before the first card. */
/** page size and page count (diagnostics: the gallery label, PERF) */
export function cardAtlasInfo() { return { size: SIZE, pages: pages.length }; }
export function cardAtlasSize(s: 512 | 1024 | 2048) { if (!pages.length) SIZE = s; }   // 512: Low (perf 9.4 Low texture gate)

function newPage(lit = false): Page {
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const g = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  tex.name = `interiors.cardAtlas.${lit ? 'lit' : 'paper'}.${pages.filter((q) => q.lit === lit).length}`;
  const p: Page = { lit, cv, g, tex, mat: createCardMaterial(tex, lit), x: 0, y: 0, row: 0, live: 0, dirty: false };
  pages.push(p); return p;
}
/** The first page's material, for the renderer warm-up (so the first card drawn builds nothing); lit = the emitter pages
 *  (lit signs: letters glow, the ground stays dark). */
export function cardAtlasMaterial(lit = false): THREE.MeshBasicNodeMaterial { return (pages.find((p) => p.lit === lit) ?? newPage(lit)).mat; }

function place(p: Page, w: number, h: number, S = SIZE): Rect | null {
  if (w > S || h > S) return null;
  if (p.x + w > S) { p.x = 0; p.y += p.row + PAD; p.row = 0; }
  if (p.y + h > S) return null;
  const r = { x: p.x, y: p.y, w, h }; p.x += w + PAD; p.row = Math.max(p.row, h); return r;
}
function draw(e: Entry) {
  const img = e.tex.image as CanvasImageSource & { width: number; height: number };
  e.page.g.clearRect(e.rect.x, e.rect.y, e.rect.w, e.rect.h);
  e.page.g.drawImage(img, e.rect.x, e.rect.y, e.rect.w, e.rect.h); e.page.dirty = true; e.version = e.tex.version;
}

/** Put a card's canvas texture into the atlas (refcounted): returns the material to use and the UV rect (0..1, v up).
 *  lit cards (artCards.isLitSign) go on emitter pages. */
export function atlasCard(tex: THREE.Texture, lit = false): { mat: THREE.MeshBasicNodeMaterial; uv: [number, number, number, number] } | null {
  let e = entries.get(tex);
  if (!e) {
    const img = tex.image as { width: number; height: number } | undefined; if (!img?.width) return null;
    const s = Math.min(1, (SIZE / 4) / Math.max(img.width, img.height));   // a single card never takes more than a quarter page
    const w = Math.max(4, Math.round(img.width * s)), h = Math.max(4, Math.round(img.height * s));
    let page: Page | null = null, rect: Rect | null = null;
    for (const p of pages) { if (p.lit !== lit) continue; if (p.live === 0 && (p.x || p.y)) { p.g.clearRect(0, 0, SIZE, SIZE); p.x = p.y = p.row = 0; } rect = place(p, w, h); if (rect) { page = p; break; } }
    if (!page) { page = newPage(lit); rect = place(page, w, h); }
    if (!rect) return null;
    e = { tex, page, rect, refs: 0, version: -1 }; entries.set(tex, e); draw(e);
  }
  e.refs++; e.page.live++;
  const { x, y, w, h } = e.rect;
  return { mat: e.page.mat, uv: [x / SIZE, 1 - (y + h) / SIZE, (x + w) / SIZE, 1 - y / SIZE] };
}
export function releaseAtlasCard(tex: THREE.Texture) {
  const e = entries.get(tex); if (!e) return;
  e.refs--; e.page.live--;
  if (e.refs <= 0) entries.delete(tex);
}
/** Once a frame: re-copy cards whose canvas changed (late photos) and upload the pages that changed. */
export function syncCardAtlas() {
  for (const e of entries.values()) if (e.tex.version !== e.version) draw(e);
  for (const p of pages) if (p.dirty) { p.tex.needsUpdate = true; p.dirty = false; }
}
/** A unit-size plane whose UVs map onto [u0, v0, u1, v1]. */
export function cardPlane(uv: [number, number, number, number]): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(1, 1), a = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) ? uv[2] : uv[0], a.getY(i) ? uv[3] : uv[1]);
  return g;
}

/*
 * Near page (9.5 prototype; oversight, card512 A/B: "Low saves the memory without soft lettering at a shop door"). With 512
 * pages (Low), the paper cards of the ONE unit the camera is inside are re-packed at full size into a single 1024 page; on
 * leaving, the page shrinks back to 4x4. The page and its material are made once and kept (the material is warmed with
 * the rest), so entering a shop compiles nothing; only the texture is re-allocated. Lit signs stay on their 512 page
 * (large glowing letters, not small print). Peak on Low inside a shop: one 1024 page + two 512 pages, still under the old
 * two 1024 pages.
 */
const NEAR = 1024;
let nearPg: Page | null = null;
/** true when card pages are small enough that the near page is worth it (Low) */
export function nearAtlasEnabled(): boolean { return SIZE < 1024; }
function nearPageOf(): Page {
  if (nearPg) return nearPg;
  const cv = document.createElement('canvas'); cv.width = cv.height = 4; const g = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.name = 'interiors.cardAtlas.near';
  return (nearPg = { lit: false, cv, g, tex, mat: createCardMaterial(tex, false), x: 0, y: 0, row: 0, live: 0, dirty: false });
}
/** the near page's material, for the warm-up (so the first shop entered builds nothing) */
export function nearAtlasMaterial(): THREE.MeshBasicNodeMaterial { return nearPageOf().mat; }
type NearMap = Map<THREE.Texture, { mat: THREE.MeshBasicNodeMaterial; uv: [number, number, number, number] }>;
let nearJob: { texs: THREE.Texture[]; i: number; out: NearMap } | null = null;
/** Start packing these (paper) card textures into the near page at full size. The GPU texture keeps its old (4x4) image
 *  until nearAtlasStep finishes, so a half-packed page is never shown. */
export function nearAtlasStart(texs: THREE.Texture[]) {
  const p = nearPageOf(); p.cv.width = p.cv.height = NEAR; p.x = p.y = p.row = 0;   // resizing clears the canvas
  nearJob = { texs, i: 0, out: new Map() };
}
/** Pack cards for up to budgetMs (oversight: spread the entry cost over frames). Returns the material and UV rects once every
 *  card is placed (and flags the upload), else null. Cards that don't fit are left out (they stay on their normal page). */
export function nearAtlasStep(budgetMs: number): NearMap | null {
  if (!nearJob) return null;
  const p = nearPageOf(), j = nearJob, t0 = performance.now();
  while (j.i < j.texs.length && (j.i === 0 || performance.now() - t0 < budgetMs)) {
    const t = j.texs[j.i++], img = t.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!img?.width) continue;
    const s = Math.min(1, (NEAR / 4) / Math.max(img.width, img.height)), w = Math.max(4, Math.round(img.width * s)), h = Math.max(4, Math.round(img.height * s));
    const r = place(p, w, h, NEAR); if (!r) continue;
    p.g.drawImage(img, r.x, r.y, r.w, r.h);
    j.out.set(t, { mat: p.mat, uv: [r.x / NEAR, 1 - (r.y + r.h) / NEAR, (r.x + r.w) / NEAR, 1 - r.y / NEAR] });
  }
  if (j.i < j.texs.length) return null;
  nearJob = null; p.tex.dispose(); p.tex.needsUpdate = true;   // new size: the GPU texture is re-created
  return j.out;
}
/** Pack all at once (gallery). */
export function nearAtlasBegin(texs: THREE.Texture[]): NearMap { nearAtlasStart(texs); return nearAtlasStep(Infinity)!; }
/** Shrink the near page back to 4x4 (frees its GPU memory). */
export function nearAtlasEnd() { nearJob = null; if (!nearPg || nearPg.cv.width === 4) return; nearPg.cv.width = nearPg.cv.height = 4; nearPg.tex.dispose(); nearPg.tex.needsUpdate = true; }
