/**
 * Shop cards for the page: painted in a worker (cardWorker.ts), so filling a shop's shelves costs the page only the copy into the atlas. Painting
 * them here took 2.3 to 2.8 ms a frame on Low while shops loaded (docs/perf/LOW_WALK.md). A browser without OffscreenCanvas, or a worker that
 * fails, paints here as before: same code, same pictures. ?cardworker=0 forces that.
 * A worker's canvas waits for the browser's graphics process whenever its pixels are read or handed over. With a graphics card that is nothing;
 * with software graphics (picture runs, bots) it is 0.3 s a time, and the shelves would stay empty. So a worker that keeps cards waiting is given up.
 */
import * as THREE from 'three/webgpu';
import { base, cardTextures } from './cardHost';
import type { CardAsk, CardGot, CardReq, CardRes } from './cardWorker';

/** a painting on a sheet shared with others: what the atlas copies (cardAtlas.ts blit). The sheet goes with its last painting */
interface Sheet { bmp: ImageBitmap; uses: number }
export interface Piece { width: number; height: number; x: number; y: number; sheet: Sheet }

/** painters running on the page wrap their canvases with this */
export function pageTextures() { cardTextures((cv, anisotropy, name) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; if (name) t.name = name; return t; }); }

type Done = (t: THREE.Texture | null) => void;
class CardPainter {
  private worker: Worker | null = null; private here: typeof import('./artCards') | null = null; private n = 0;
  private asked = new Map<number, { a: CardAsk; done: Done }>(); private texs = new Map<number, { t: THREE.Texture; uses: number }>(); private refOf = new Map<THREE.Texture, number>();
  readonly stats = { painted: 0, reused: 0, late: 0, gaveUp: false }; private since = 0;
  constructor() {
    const off = typeof location !== 'undefined' && /[?&]cardworker=0/.test(location.search);
    if (off || typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined' || typeof OffscreenCanvas.prototype.transferToImageBitmap !== 'function') { this.fallBack(); return; }
    try {
      this.worker = new Worker(new URL('./cardWorker.ts', import.meta.url), { type: 'module' }); this.worker.onmessage = (ev: MessageEvent<CardRes>) => this.got(ev.data);
      this.worker.onerror = (e) => { console.warn('card worker failed, painting on the page', e.message); this.fallBack(); }; this.post({ t: 'base', url: new URL(base.url, location.href).href });
    } catch { this.fallBack(); }
  }
  /** cards asked for and not here yet */
  get waiting() { return this.asked.size; }
  private post(m: CardReq) { this.worker?.postMessage(m); }
  /** once a frame while cards are awaited: 2 s without an answer (6 s for the first, which loads fonts and paints the goods) is too long */
  watch(now: number) {
    if (!this.worker || !this.asked.size) return; const limit = this.stats.painted ? 2000 : 6000;
    if (now - this.since > limit) { console.info(`shop cards: the worker is held up (${Math.round(now - this.since)} ms), painting on the page`); this.stats.gaveUp = true; this.fallBack(); }
  }
  private fallBack() {
    this.worker?.terminate(); this.worker = null; pageTextures();
    void import('./artCards').then(async (m) => { while (!m.paperFontsReady()) await new Promise((r) => setTimeout(r, 30)); this.here = m; let t = performance.now(); for (const [n, q] of this.asked) { this.asked.delete(n); q.done(m.acquireCardTexture(q.a)); if (performance.now() - t > 3) { await new Promise((r) => setTimeout(r, 12)); t = performance.now(); } } this.sweep(); });
  }
  /** the picture for a slot, counted: release() it once for every time it was given. Null: nothing to draw there. Calls back at once when painting on the page */
  paint(slot: CardAsk, done: Done) {
    const a: CardAsk = { id: slot.id, use: slot.use, art: slot.art, text: slot.text, w: slot.w, h: slot.h };
    if (this.here) { done(this.here.acquireCardTexture(a)); return; }
    if (!this.asked.size) this.since = performance.now(); const n = ++this.n; this.asked.set(n, { a, done }); this.post({ t: 'card', n, a });
  }
  release(t: THREE.Texture) {
    const ref = this.refOf.get(t); if (ref === undefined) { this.here?.releaseCardTexture(t); return; }
    this.texs.get(ref)!.uses--; this.post({ t: 'free', ref }); this.sweep();
  }
  /** a painting nobody uses goes, but not while an answer is under way that may still name it */
  private sweep() { if (this.asked.size) return; for (const [ref, e] of this.texs) if (e.uses <= 0) { drop(e.t.image as Piece); e.t.dispose(); this.texs.delete(ref); this.refOf.delete(e.t); } }
  private got(r: CardRes) {
    if (!this.worker) { ('again' in r ? r.bmp : r.sheet)?.close(); return; } this.since = performance.now();
    if ('again' in r) { const e = this.texs.get(r.again); if (!e) { r.bmp.close(); return; } const old = e.t.image as Piece; e.t.image = { width: old.width, height: old.height, x: 0, y: 0, sheet: { bmp: r.bmp, uses: 1 } } satisfies Piece; drop(old); e.t.needsUpdate = true; this.stats.late++; return; }
    const sheet: Sheet | null = r.sheet ? { bmp: r.sheet, uses: 0 } : null; for (const g of r.got) this.card(g, sheet); this.sweep();
  }
  private card(g: CardGot, sheet: Sheet | null) {
    let e = this.texs.get(g.ref); const q = this.asked.get(g.n); this.asked.delete(g.n);
    if (g.at && sheet) { const [x, y, width, height] = g.at, t = new THREE.Texture(); t.image = { width, height, x, y, sheet } satisfies Piece; sheet.uses++; t.colorSpace = THREE.SRGBColorSpace; t.userData.lowScale = g.lowScale; this.texs.set(g.ref, e = { t, uses: 0 }); this.refOf.set(t, g.ref); this.stats.painted++; } else if (e) this.stats.reused++;
    if (e) e.uses++; q?.done(e?.t ?? null);
  }
}
const drop = (p: Piece) => { if (--p.sheet.uses <= 0) p.sheet.bmp.close(); };
let one: CardPainter | null = null;
/** the page's painter, made on first use (the title card warms it) */
export const cardPainter = () => (one ??= new CardPainter());
