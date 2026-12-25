/// <reference lib="webworker" />
/** Paints the shops' cards (artCards.ts) off the page's thread and hands them over as finished bitmaps. The page side is cardPainter.ts. */
import type * as THREE from 'three/webgpu';
import { acquireCardTexture, paperFontsReady, releaseCardTexture } from './artCards';
import { base, cardTextures, late } from './cardHost';

export interface CardAsk { id?: string; use?: string; art?: string; text?: string; w: number; h: number }
export type CardReq = { t: 'base'; url: string } | { t: 'card'; n: number; a: CardAsk } | { t: 'free'; ref: number };
/** ref: the painting (cards alike share one; 0: nothing to draw). at: where a new painting stands on the sheet */
export interface CardGot { n: number; ref: number; at?: [x: number, y: number, w: number, h: number]; lowScale?: number }
/** the answers to several cards, their new paintings together on one sheet (handing over a bitmap waits for the graphics process: once a sheet,
 *  not once a card); or one painting again, repainted (a cover's photograph came) */
export type CardRes = { got: CardGot[]; sheet?: ImageBitmap } | { again: number; bmp: ImageBitmap };

type Tex = THREE.Texture & { needsUpdate: boolean };
const W = self as unknown as DedicatedWorkerGlobalScope, refOf = new Map<THREE.Texture, number>(), texOf = new Map<number, THREE.Texture>(); let last = 0;
const send = (r: CardRes) => { const b = 'bmp' in r ? r.bmp : r.sheet; W.postMessage(r, b ? [b] : []); };
cardTextures((cv, anisotropy) => {
  const t = { image: cv, userData: {}, anisotropy, dispose() { const r = refOf.get(t as never); if (r) { refOf.delete(t as never); texOf.delete(r); } } } as unknown as Tex;
  // painted over later: the new pixels follow
  Object.defineProperty(t, 'needsUpdate', { set() { const ref = refOf.get(t); if (ref) void createImageBitmap(t.image as unknown as OffscreenCanvas).then((bmp) => send({ again: ref, bmp })); } });
  return t;
});

const jobs: Extract<CardReq, { t: 'card' | 'free' }>[] = []; let running = false;
const SHEET = 1024, PAD = 2; let got: CardGot[] = [], sheet: OffscreenCanvas | null = null, x = 0, y = 0, row = 0;
function handOver() { if (got.length) send(sheet ? { got, sheet: sheet.transferToImageBitmap() } : { got }); got = []; sheet = null; x = y = row = 0; }
/** a place for a painting on the open sheet, or on a new one */
function place(w: number, h: number): [number, number] {
  if (x + w > SHEET) { x = 0; y += row + PAD; row = 0; }
  if (sheet && (y + h > sheet.height || w > sheet.width)) handOver();
  sheet ??= new OffscreenCanvas(Math.max(SHEET, w), Math.max(SHEET, h)); const p: [number, number] = [x, y]; x += w + PAD; row = Math.max(row, h); return p;
}
/** one after another, in the order they came: a release must not overtake the card before it */
async function run() {
  running = true; while (!paperFontsReady()) await new Promise((r) => setTimeout(r, 15));
  while (jobs.length) {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      if (j.t === 'free') { const t = texOf.get(j.ref); if (t) releaseCardTexture(t); continue; }
      const asked = late.asked; let t: THREE.Texture | null = null; try { t = acquireCardTexture(j.a); } catch (e) { console.warn('shop card failed', j.a.art ?? j.a.use, e); }
      if (!t) { got.push({ n: j.n, ref: 0 }); continue; }
      let ref = refOf.get(t); if (ref) { got.push({ n: j.n, ref }); continue; }
      refOf.set(t, ref = ++last); texOf.set(ref, t); const cv = t.image as unknown as OffscreenCanvas, { width: w, height: h } = cv, p = place(w, h); sheet!.getContext('2d')!.drawImage(cv, p[0], p[1]);
      got.push({ n: j.n, ref, at: [p[0], p[1], w, h], lowScale: t.userData.lowScale as number | undefined });
      if (late.asked === asked) cv.width = cv.height = 1;   // it lives on the sheet now; only a canvas that will be painted on again keeps its pixels
    }
    handOver(); await new Promise((r) => setTimeout(r, 0));   // (requests that came in meanwhile make the next sheet)
  }
  running = false;
}
W.onmessage = (ev: MessageEvent<CardReq>) => { const m = ev.data; if (m.t === 'base') { base.url = m.url; return; } jobs.push(m); if (!running) void run(); };
