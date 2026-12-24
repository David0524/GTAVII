/**
 * The second half of a texture's download (tools/load/first.ts cuts the first): Textures.ts shows a texture from its small
 * first file and hands it over here; the full file is fetched later, two at a time and at low network priority, and takes
 * its place in the same texture object, one upload a frame. The first file is the full file's own small mip levels, so a
 * surface far enough away to sample those does not change at all when the full one arrives.
 * Nothing is fetched before startFineTextures() (the menu is up: from then on the network is free).
 * No three import: tested in Node.
 */
export interface FineJob { url: string; /** lower first */ order: number; /** fetched, unpacked and ready to go up */ load(): Promise<() => void> }

const AT_ONCE = 2;
let queue: FineJob[] = [], active = 0, started = false, waiting: (() => void)[] = [];
export const fineStats = { queued: 0, done: 0, failed: 0 };
let nextFrame: (cb: () => void) => void = (cb) => (typeof requestAnimationFrame === 'undefined' ? setTimeout(cb, 0) : requestAnimationFrame(() => cb()));
/** uploads leave here one a frame */
const ready: (() => void)[] = []; let ticking = false;
const tick = () => {
  const f = ready.shift();
  if (f) { try { f(); fineStats.done++; } catch (e) { fineStats.failed++; console.warn('[textures] full size', e); } }
  if (ready.length) nextFrame(tick); else { ticking = false; settle(); }
};
const settle = () => { if (!active && !queue.length && !ready.length) for (const r of waiting.splice(0)) r(); };
const pump = () => {
  while (started && active < AT_ONCE && queue.length) {
    let k = 0; for (let i = 1; i < queue.length; i++) if (queue[i].order < queue[k].order) k = i;
    const [job] = queue.splice(k, 1); active++;
    job.load().then((up) => { ready.push(up); if (!ticking) { ticking = true; nextFrame(tick); } }, (e) => { fineStats.failed++; console.warn(`[textures] ${job.url}: the first size stays`, e); })
      .finally(() => { active--; pump(); settle(); });
  }
};
export function queueFine(job: FineJob) { queue.push(job); fineStats.queued++; pump(); }
/** Let the full files come (main.ts, once the menu is up). ?finetex=0 keeps the first ones, for A/B. */
export function startFineTextures() { if (typeof location !== 'undefined' && /[?&]finetex=0/.test(location.search)) return; started = true; pump(); }
/** Every full texture asked for so far is in place (screenshots, tests). */
export function fineSettled(): Promise<void> { return new Promise((r) => { waiting.push(r); settle(); }); }
/** tests */
export function resetFine(frame?: typeof nextFrame) { queue = []; active = 0; started = false; waiting = []; ready.length = 0; ticking = false; Object.assign(fineStats, { queued: 0, done: 0, failed: 0 }); if (frame) nextFrame = frame; }
