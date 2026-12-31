/**
 * One atlas for every code-drawn art card (perf 9.4 gate: each card had its own MeshBasicNodeMaterial, so every unit that
 * streamed in during street play built nodes). Cards are copied from their canvas textures (artCards.ts) into shelf-packed
 * pages; every card on a page shares that page's single material (created and warmed up front), and each card mesh gets
 * its own small plane whose UVs point at its rect. A page whose cards are all released is cleared and reused.
 * A card whose canvas is redrawn later (a magazine cover's photo arriving) is copied again on the next sync().
 * Uploads are spread out (entry spike): a page is made on the GPU empty, and only the changed cards go up, at most one STAGE square of them a frame, copied into the page on the GPU. The page canvas keeps the full picture, for
 * a lost context and for callers without a renderer.
 */
import * as THREE from 'three/webgpu';
import { createCardMaterial } from './material';
import type { Piece } from './cardPainter';

type Rect = { x: number; y: number; w: number; h: number };
export interface CardAt { mat: THREE.MeshBasicNodeMaterial; page: THREE.Texture; uv: [number, number, number, number] }
interface Entry { tex: THREE.Texture; page: Page; rect: Rect; refs: number; version: number }
interface Page { lit: boolean; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; x: number; y: number; row: number; live: number; dirty: boolean; gpu?: boolean; whole?: boolean }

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
  const p: Page = { lit, cv, g, tex, x: 0, y: 0, row: 0, live: 0, dirty: false };
  pages.push(p); return p;
}
/** The first page's material, for the renderer warm-up (so the first card drawn builds nothing); lit = the emitter pages
 *  (lit signs: letters glow, the ground stays dark). */
export function cardAtlasMaterial(lit = false): THREE.MeshBasicNodeMaterial { return (MATS[+lit] ??= createCardMaterial((pages.find((p) => p.lit === lit) ?? newPage(lit)).tex, lit, true)); }
/** one material for paper, one for lit signs, whatever the page: a material a page built the same shader again in play (loading, 31 Dec). The mesh carries its page: cardPage() */
const MATS: THREE.MeshBasicNodeMaterial[] = [];
export function cardPage(mesh: THREE.Mesh, page: THREE.Texture) { mesh.userData.maps = { card_page: page }; }

function place(p: { x: number; y: number; row: number }, w: number, h: number, S = SIZE): Rect | null {
  if (w > S || h > S) return null;
  if (p.x + w > S) { p.x = 0; p.y += p.row + PAD; p.row = 0; }
  if (p.y + h > S) return null;
  const r = { x: p.x, y: p.y, w, h }; p.x += w + PAD; p.row = Math.max(p.row, h); return r;
}
/** a card's picture is a canvas, or a piece of a sheet from the card worker (cardPainter.ts) */
function blit(g: CanvasRenderingContext2D, img: CanvasImageSource | Piece, x: number, y: number, w: number, h: number) { const p = img as Piece; if (p.sheet) g.drawImage(p.sheet.bmp, p.x, p.y, p.width, p.height, x, y, w, h); else g.drawImage(img as CanvasImageSource, x, y, w, h); }
function draw(e: Entry) {
  const img = e.tex.image as CanvasImageSource & { width: number; height: number };
  e.page.g.clearRect(e.rect.x, e.rect.y, e.rect.w, e.rect.h);
  blit(e.page.g, img, e.rect.x, e.rect.y, e.rect.w, e.rect.h); e.page.dirty = true; e.version = e.tex.version; waiting.add(e);
}
/** cards drawn on their page's canvas but not on the GPU yet */
const waiting = new Set<Entry>();
/** how many: a picture taken before they are up shows empty frames (Mercy's menu boards, black on a slow WebGPU run) */
export const atlasWaiting = () => waiting.size;
/** has every one of these cards reached the GPU? (their mesh stays off until then) */
export function atlasUploaded(texs: Iterable<THREE.Texture>): boolean { if (waiting.size) for (const t of texs) { const e = entries.get(t); if (e && waiting.has(e)) return false; } return true; }
interface Copier { initTexture(t: THREE.Texture): void; copyTextureToTexture(src: THREE.Texture, dst: THREE.Texture, region: THREE.Box2, at: THREE.Vector2): void }
let copier: Copier | null = null;
/** Card meshes carry this as onBeforeRender: the first one drawn (the warm-up card) hands the atlas its renderer. */
export function atlasRenderer(this: unknown, renderer: unknown) { const c = renderer as Partial<Copier>; if (c?.copyTextureToTexture && c.initTexture) copier = c as Copier; }
/** the renderer the cards are drawn with, once the first one was (the room pictures load through it) */
export const cardRenderer = () => copier as unknown as THREE.Renderer | null;
const STAGE = 512;
let stageCv: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null = null;
function stageOf(S: number) {
  if (!stageCv) { const cv = document.createElement('canvas'); cv.width = cv.height = S; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.name = 'interiors.cardAtlas.stage'; stageCv = { cv, g: cv.getContext('2d')!, tex }; }
  return stageCv;
}
function flushWaiting() {
  if (!copier) { for (const p of pages) if (p.dirty) { p.tex.needsUpdate = p.whole = true; p.dirty = false; } waiting.clear(); return; }   // no renderer yet: whole pages, on their next draw
  for (const p of pages) if (!p.gpu) {   // first time: make the texture without uploading the page (unless its cards were left to a whole upload above)
    p.tex.source.dataReady = !!p.whole; p.tex.needsUpdate = true; copier.initTexture(p.tex); p.tex.source.dataReady = true; p.gpu = true;
  }
  if (!waiting.size) return;
  const S = Math.min(STAGE, SIZE / 2);
  const stage = stageOf(S);
  stage.g.clearRect(0, 0, S, S);
  const sh = { x: 0, y: 0, row: 0 }, todo: { e: Entry; x: number; y: number }[] = [];
  for (const e of waiting) {
    if (entries.get(e.tex) !== e) { waiting.delete(e); continue; }   // released before it went up
    const r = place(sh, e.rect.w, e.rect.h, S); if (!r) break;
    stage.g.drawImage(e.page.cv, e.rect.x, e.rect.y, e.rect.w, e.rect.h, r.x, r.y, r.w, r.h); todo.push({ e, x: r.x, y: r.y }); waiting.delete(e);
  }
  if (!todo.length) return;
  stage.tex.needsUpdate = true;
  todo.sort((a, b) => pages.indexOf(a.e.page) - pages.indexOf(b.e.page));
  todo.forEach(({ e: { page, rect }, x, y }, i) => {
    // both textures are flipped on upload, so row 0 is the bottom; mipmaps once per page, after its last card
    page.tex.mipmapsAutoUpdate = todo[i + 1]?.e.page !== page; page.dirty = false;
    copier!.copyTextureToTexture(stage.tex, page.tex, new THREE.Box2(new THREE.Vector2(x, S - y - rect.h), new THREE.Vector2(x + rect.w, S - y)), new THREE.Vector2(rect.x, SIZE - rect.y - rect.h));
  });
}

/** Put a card's canvas texture into the atlas (refcounted): returns the material to use and the UV rect (0..1, v up).
 *  lit cards (artCards.isLitSign) go on emitter pages. */
export function atlasCard(tex: THREE.Texture, lit = false): CardAt | null {
  let e = entries.get(tex);
  if (!e) {
    const img = tex.image as { width: number; height: number } | undefined; if (!img?.width) return null;
    const s = Math.min(1, (SIZE / 4) / Math.max(img.width, img.height)) * (SIZE <= 512 ? (tex.userData.lowScale as number | undefined) ?? 1 : 1);   // (lowScale: pack fronts at half size on Low; the near page has them whole) a single card never takes more than a quarter page
    const w = Math.max(4, Math.round(img.width * s)), h = Math.max(4, Math.round(img.height * s));
    let page: Page | null = null, rect: Rect | null = null;
    for (const p of pages) { if (p.lit !== lit) continue; if (p.live === 0 && (p.x || p.y)) { p.g.clearRect(0, 0, SIZE, SIZE); p.x = p.y = p.row = 0; } rect = place(p, w, h); if (rect) { page = p; break; } }
    if (!page) { page = newPage(lit); rect = place(page, w, h); }
    if (!rect) return null;
    e = { tex, page, rect, refs: 0, version: -1 }; entries.set(tex, e); draw(e);
  }
  e.refs++; e.page.live++;
  const { x, y, w, h } = e.rect;
  return { mat: cardAtlasMaterial(lit), page: e.page.tex, uv: [x / SIZE, 1 - (y + h) / SIZE, (x + w) / SIZE, 1 - y / SIZE] };
}
export function releaseAtlasCard(tex: THREE.Texture) {
  const e = entries.get(tex); if (!e) return;
  e.refs--; e.page.live--;
  if (e.refs <= 0) entries.delete(tex);
}
/** Once a frame: re-copy cards whose canvas changed (late photos) and upload the pages that changed. */
export function syncCardAtlas() {
  for (const e of entries.values()) if (e.tex.version !== e.version) draw(e);
  if (nearPg && !nearJob) for (const [t, e] of nearCards) if (t.version !== e.version) { const { x, y, w, h } = e.rect; nearPg.g.clearRect(x, y, w, h); blit(nearPg.g, t.image as CanvasImageSource, x, y, w, h); e.version = t.version; nearPg.dirty = true; }
  if (nearPg?.dirty && !nearJob) { nearPg.tex.needsUpdate = true; nearPg.dirty = false; }
  flushWaiting();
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
  return (nearPg = { lit: false, cv, g, tex, x: 0, y: 0, row: 0, live: 0, dirty: false });
}
/** the near page's material, for the warm-up (so the first shop entered builds nothing) */
export function nearAtlasPage(): THREE.Texture { return nearPageOf().tex; }
type NearMap = Map<THREE.Texture, CardAt>;
/** what is on the near page now, so a picture that loads later (salon prints, magazine photographs) is copied there too */
const nearCards = new Map<THREE.Texture, { rect: Rect; version: number }>();
let nearJob: { texs: THREE.Texture[]; i: number; out: NearMap; fit: number; tile: number } | null = null;
const nearSize = (t: THREE.Texture, fit: number): [number, number] => { const im = t.image as { width: number; height: number } | undefined; if (!im?.width) return [0, 0]; const s = Math.min(1, (NEAR / 4) / Math.max(im.width, im.height)) * fit; return [Math.max(4, Math.round(im.width * s)), Math.max(4, Math.round(im.height * s))]; };
/** Start packing these (paper) card textures into the near page at full size. The GPU texture keeps its old (4x4) image
 *  until nearAtlasStep finishes, so a half-packed page is never shown. */
export function nearAtlasStart(texs: THREE.Texture[]) {
  nearCards.clear(); const p = nearPageOf(); p.cv.width = p.cv.height = NEAR; p.x = p.y = p.row = 0;   // resizing clears the canvas
  // tallest first, and all a little smaller when they would not fit: a card left behind on its 512 page is soft at the door
  // and costs its own draw. The trial is placement only (no canvas work)
  const list = [...new Set(texs)].sort((a, b) => nearSize(b, 1)[1] - nearSize(a, 1)[1]); let fit = 1;
  for (; fit > 0.4; fit *= 0.94) { p.x = p.y = p.row = 0; if (list.every((t) => { const [w, h] = nearSize(t, fit); return !w || place(p, w, h, NEAR); })) break; }
  p.x = p.y = p.row = 0; nearJob = { texs: list, i: 0, out: new Map(), fit, tile: 0 };
}
/** Pack cards for up to budgetMs (oversight: spread the entry cost over frames). Returns the material and UV rects once every
 *  card is placed (and flags the upload), else null. Cards that don't fit are left out (they stay on their normal page). */
export function nearAtlasStep(budgetMs: number): NearMap | null {
  if (!nearJob) return null;
  const p = nearPageOf(), j = nearJob, t0 = performance.now();
  while (j.i < j.texs.length && (j.i === 0 || performance.now() - t0 < budgetMs)) {
    const t = j.texs[j.i++], img = t.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!img?.width) continue;
    const [w, h] = nearSize(t, j.fit), r = place(p, w, h, NEAR); if (!r) continue;
    blit(p.g, img, r.x, r.y, r.w, r.h); nearCards.set(t, { rect: r, version: t.version });
    j.out.set(t, { mat: cardAtlasMaterial(), page: p.tex, uv: [r.x / NEAR, 1 - (r.y + r.h) / NEAR, (r.x + r.w) / NEAR, 1 - r.y / NEAR] });
  }
  if (j.i < j.texs.length) return null;
  if (copier && budgetMs < Infinity) {   // the page goes up in squares, one a frame; its cards show it after the last
    const S = Math.min(STAGE, SIZE / 2), n = NEAR / S, tx = (j.tile % n) * S, ty = Math.floor(j.tile / n) * S;
    if (j.tile === 0) { p.tex.dispose(); p.tex.source.dataReady = false; p.tex.needsUpdate = true; copier.initTexture(p.tex); p.tex.source.dataReady = true; }
    const st = stageOf(S); st.g.clearRect(0, 0, S, S); st.g.drawImage(p.cv, tx, ty, S, S, 0, 0, S, S); st.tex.needsUpdate = true;
    p.tex.mipmapsAutoUpdate = j.tile === n * n - 1;
    copier.copyTextureToTexture(st.tex, p.tex, new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(S, S)), new THREE.Vector2(tx, NEAR - ty - S));
    if (++j.tile < n * n) return null;
    nearJob = null; return j.out;
  }
  nearJob = null; p.tex.dispose(); p.tex.needsUpdate = true;   // new size: the GPU texture is re-created
  return j.out;
}
/** Pack all at once (gallery). */
export function nearAtlasBegin(texs: THREE.Texture[]): NearMap { nearAtlasStart(texs); return nearAtlasStep(Infinity)!; }
/** Shrink the near page back to 4x4 (frees its GPU memory). */
export function nearAtlasEnd() { nearJob = null; nearCards.clear(); if (!nearPg || nearPg.cv.width === 4) return; nearPg.cv.width = nearPg.cv.height = 4; nearPg.tex.dispose(); nearPg.tex.needsUpdate = true; }

/**
 * A card's triangles in the unit's frame, for the merged card mesh: a flat plane, or (ArtSlotOut.curve) a label wrapped
 * round the front of a can or bottle. Vertex colour r = lamp shade, g = daylight (createCardMaterial).
 */
export function cardVerts(a: { x: number; y: number; z: number; w: number; h: number; nx: number; nz: number; ny?: number; yaw?: number; shade?: number; sky?: number; curve?: number; use?: string }, uv: [number, number, number, number], out: { pos: number[]; uv: number[]; nrm: number[]; col: number[] }) {
  const [u0, v0, u1, v1] = uv, sh = a.shade ?? 1, sky = a.sky ?? 0, shine = a.use === 'sign' ? -0.45 : 0;
  const push = (p: number[], n: number[], u: number, v: number, k = 1) => { out.pos.push(p[0], p[1], p[2]); out.nrm.push(n[0], n[1], n[2]); out.uv.push(u, v); out.col.push(sh * k, sky * k, shine); };
  const quad = (c: number[][], n: number[][], us: number[], ks: number[]) => { for (const q of [0, 1, 2, 0, 2, 3]) push(c[q], n[q], us[q], q < 2 ? v0 : v1, ks[q]); };
  if (a.curve) {
    const r = a.curve + 0.0012, th = Math.min(1.45, a.w / a.curve / 2), base = Math.atan2(a.nx, a.nz), S = 6;
    for (let s = 0; s < S; s++) { const t0 = -th + 2 * th * s / S, t1 = -th + 2 * th * (s + 1) / S, P = (t: number, y: number) => [a.x + Math.sin(base + t) * r, a.y + y, a.z + Math.cos(base + t) * r], Nn = (t: number) => [Math.sin(base + t), 0, Math.cos(base + t)], K = (t: number) => 0.45 + 0.6 * Math.max(0, Math.cos(t + 0.35));   // the round of the can: lit from the left, falling off
      const ua = u0 + (u1 - u0) * s / S, ub = u0 + (u1 - u0) * (s + 1) / S; quad([P(t0, -a.h / 2), P(t1, -a.h / 2), P(t1, a.h / 2), P(t0, a.h / 2)], [Nn(t0), Nn(t1), Nn(t1), Nn(t0)], [ua, ub, ub, ua], [K(t0), K(t1), K(t1), K(t0)]); }
    return;
  }
  const m = new THREE.Object3D(); m.scale.set(a.w, a.h, 1);
  if (a.ny) { m.rotation.x = -Math.PI / 2; m.rotation.z = a.yaw ?? 0; m.position.set(a.x, a.y + 0.004, a.z); } else { m.rotation.y = Math.atan2(a.nx, a.nz); m.position.set(a.x + a.nx * 0.006, a.y, a.z + a.nz * 0.006); }
  m.updateMatrix(); const v = new THREE.Vector3(), n = v.set(0, 0, 1).transformDirection(m.matrix).toArray(), c = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => v.set(x, y, 0).applyMatrix4(m.matrix).toArray());
  quad(c, [n, n, n, n], [u0, u1, u1, u0], [1, 1, 1, 1]);
}
