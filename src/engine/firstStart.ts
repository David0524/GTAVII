import { preparePipelines, type Held, type PipelineDevice, type PipelineList } from './preparePipelines';

/**
 * The game's shaders, prepared from the first moment on (preparePipelines.ts), and the first start of a version: then the opening picture (index.html's #loading)
 * stays until they are done, says why, and its line shows how far it is. Any other start
 * prepares nothing: the list has no order of need, and went ahead of what the player waits for (docs/load/DESKTOP.md: 38 s from the click to play instead of 24 to 30).
 * The list is made after each build: `npx tsx tools/load/pipelines.ts --dist=dist --into=dist`. Without one all is as before. ?prepare=0: off.
 */
export const SKIP_MS = 10_000;
/** narrative's words (content/ui/loading.json, `firstStart`): built into the program, so that they are there before anything is read */
export interface FirstWords { title: string; skipKeys: string; skipPad: string; skipTouch: string }
export const skipLine = (w: FirstWords, by: 'keys' | 'pad' | 'touch') => ({ keys: w.skipKeys, pad: w.skipPad, touch: w.skipTouch })[by];
/** what he has in hand, as far as one can tell before he has touched anything */
export const inHand = (): 'keys' | 'pad' | 'touch' => (navigator.getGamepads?.().some((g) => !!g) ? 'pad' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');
const MARK = 't74.shaders';

export interface FirstStartHost {
  /** the graphics device; null on WebGL2 */ device: PipelineDevice | null;
  /** the list for this tier, or null */ load(): Promise<(PipelineList & { id: string }) | null>;
  store: Pick<Storage, 'getItem' | 'setItem'>;
  /** the opening picture */ card: HTMLElement | null;
  /** calls back at the next key, click or controller button; returns how to stop listening */ onKey(f: () => void): () => void;
  words: FirstWords; by?(): 'keys' | 'pad' | 'touch';
  /** the player wants less motion */ still?(): boolean;
  /** longest wait for the list itself, ms */ listMs?: number; skipMs?: number;
}
export class FirstStart {
  held: Held | null = null; done = 0; all = 0; first = false; private ready: Promise<void>; private known!: () => void; private listed = new Promise<void>((r) => { this.known = r; }); private go!: () => void; private skipped = new Promise<void>((r) => { this.go = r; });
  constructor(private h: FirstStartHost) { this.ready = this.run().catch((e) => { console.warn('[shaders] not prepared', e); }); }
  private async run() {
    if (!this.h.device) return; const list = await this.h.load().catch(() => null); if (!list?.pipes.length) { this.known(); return; }
    let had: string | null = null; try { had = this.h.store.getItem(MARK); } catch { /* storage blocked: every start is a first one, and a key ends it */ }
    this.first = had !== list.id; if (!this.first) { this.known(); return; }
    this.all = list.pipes.length; const undo = this.show(); this.known();
    try { this.held = await preparePipelines(this.h.device, list, { onProgress: (p) => { this.done = p.done + p.failed; this.draw(); } }); } finally { undo(); }
    try { this.h.store.setItem(MARK, list.id); } catch { /* as above */ }
  }
  private line: HTMLElement | null = null; private count: HTMLElement | null = null;
  /** the number is what is done; the line is on its way to the next step (two seconds long, index.html), unless motion is unwelcome */
  private draw() {
    if (this.count) this.count.textContent = `${this.done} of ${this.all}`;
    this.line?.style.setProperty('transform', `scaleX(${Math.min(1, (this.done + (this.h.still?.() ? 0 : 0.9)) / this.all)})`);
  }
  private show() {
    const c = this.h.card; if (!c) return () => undefined; const say = c.querySelector('span'); c.classList.add('first'); if (say) say.textContent = this.h.words.title;
    this.line = c.querySelector('b'); this.count = c.querySelector('em'); this.draw(); let stop = () => {};
    const t = setTimeout(() => { if (say) say.innerText = `${this.h.words.title}\n${skipLine(this.h.words, this.h.by?.() ?? 'keys')}`; stop = this.h.onKey(this.go); }, this.h.skipMs ?? SKIP_MS);
    return () => { clearTimeout(t); stop(); };
  }
  /** before the menu: at once, but at a version's first start when the shaders are done, or the player has gone on (the rest follows by itself) */
  async wait() { if (!this.h.device) return; await Promise.race([this.listed, this.skipped, new Promise((r) => setTimeout(r, this.h.listMs ?? 3000))]); if (this.first) await Promise.race([this.ready, this.skipped]); }
}
/** the list as it lies beside the game (gzip) */
export async function readList(url: string): Promise<(PipelineList & { id: string }) | null> {
  const r = await fetch(url).catch(() => null); if (!r?.ok || !r.body || /html/.test(r.headers.get('content-type') ?? '')) return null;
  return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json() as PipelineList & { id: string };
}
export const nextKey = (f: () => void) => {
  const on = () => f(), pad = setInterval(() => { if (navigator.getGamepads?.().some((g) => g?.buttons.some((b) => b.pressed))) f(); }, 100);
  addEventListener('keydown', on, true); addEventListener('pointerdown', on, true); return () => { clearInterval(pad); removeEventListener('keydown', on, true); removeEventListener('pointerdown', on, true); };
};
