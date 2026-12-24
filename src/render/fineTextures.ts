/**
 * The second half of a texture's download (tools/load/first.ts cuts the first): Textures.ts shows a texture from its small
 * first file and hands it over here; the full file is fetched later, at low network priority, and takes
 * its place in the same texture object, one upload step a frame (more behind the card). The first file is the full file's own small mip levels, so a
 * surface far enough away to sample those does not change at all when the full one arrives.
 * Nothing is fetched before startFineTextures() (the menu is up: from then on the network is free).
 * A file that fails (a dropped connection) is asked for again, quietly: after 2 s, doubling to a minute, or at once when the
 * browser is back online. Until then the first file stays on show.
 * No three import: tested in Node.
 */
export interface FineJob { url: string; /** lower first; startDistance(url) unless given */ order?: number; /** fetched, unpacked: the steps that put it up, one a frame */ load(): Promise<(() => void)[]> }

/**
 * The new game's start (E 23rd & 5th), nearest first: metres from the player to the nearest surface that shows the texture, measured
 * by tools/load/swap.ts at engine 654e2fa9. What is not listed comes after what is. Elsewhere (a loaded game) the order is only
 * less apt; everything arrives.
 */
export const NEAR_M = 15;
const START_M: [string, number][] = [
  ['materials/asphalt_road', 1], ['textures/exteriors/asphalt_patched/', 3.7], ['textures/exteriors/limestone_ashlar/', 3.9], ['textures/exteriors/brick_painted/', 5], ['textures/exteriors/stone_trim/', 5.6],
  ['textures/materials/cast_iron_painted/', 5.7], ['textures/exteriors/signs/winsigns', 5.8], ['textures/exteriors/signs/fascia', 6.5], ['textures/exteriors/iron_black/', 6.6], ['textures/exteriors/signs/upperletters', 9.8],
  ['textures/exteriors/signs/signs2', 12.5], ['textures/exteriors/signs/neon', 12.6], ['textures/exteriors/signs/', 14],
  ['vehicles/', 15.5], ['characters/', 16], ['textures/exteriors/terracotta_glazed_buff/', 17.2], ['materials/', 20], ['vegetation/', 25], ['textures/exteriors/brick_red_pressed/', 31.5], ['textures/interiors/', 32],
];
export const startDistance = (url: string) => START_M.find(([p]) => url.startsWith(p))?.[1] ?? 60;

/** near ones six at a time (each waits for a free main thread between its steps: two at a time left the link idle), the rest two */
const NEAR_AT_ONCE = 6, AT_ONCE = 2;
type Queued = FineJob & { order: number; tries: number; due: number };
let queue: Queued[] = [], active = 0, started = false, waiting: (() => void)[] = [], timer: ReturnType<typeof setTimeout> | null = null;
/** stepMs: the longest step's time on the main thread (the upload calls) */
export const fineStats = { queued: 0, /** still to come of what stands within NEAR_M of the start */ nearLeft: 0, done: 0, retried: 0, broken: 0, stepMs: 0, /** which that was */ slowest: '' };
let nextFrame: (cb: () => void) => void = (cb) => (typeof requestAnimationFrame === 'undefined' ? setTimeout(cb, 0) : requestAnimationFrame(() => cb()));
let retryMs = 2000;
/** upload steps leave here one a frame, a job's in a row */
const ready: { steps: (() => void)[]; next: number; url: string; near: boolean }[] = []; let ticking = false;
/** while this says so (the card covers the picture) up to HIDDEN_STEPS go up a frame */
let hidden: () => boolean = () => false; const HIDDEN_STEPS = 6;
export function setFineHidden(f: () => boolean) { hidden = f; }
const tick = () => {
  for (let n = hidden() ? HIDDEN_STEPS : 1; n > 0 && ready.length; n--) step();
  if (ready.length) nextFrame(tick); else { ticking = false; settle(); }
};
const step = () => {
  const j = ready[0], t = performance.now();
  try { j.steps[j.next++]?.(); if (j.next >= j.steps.length) { ready.shift(); fineStats.done++; } } catch (e) { ready.shift(); fineStats.broken++; console.warn(`[textures] ${j.url}`, e); }
  if (ready[0] !== j && j.near && !--fineStats.nearLeft) nearDone.splice(0).forEach((f) => f());
  const ms = performance.now() - t; if (ms > fineStats.stepMs) { fineStats.stepMs = ms; fineStats.slowest = `${j.url} #${j.next}`; }
};
const nearDone: (() => void)[] = [];
/** called once, when everything near the start has its full size */
export function onNearFine(f: () => void) { nearDone.push(f); }
const settle = () => { if (!active && !queue.length && !ready.length) for (const r of waiting.splice(0)) r(); };
const pump = () => {
  if (timer) { clearTimeout(timer); timer = null; }
  while (started && active < NEAR_AT_ONCE) {
    const now = Date.now(); let k = -1;
    for (let i = 0; i < queue.length; i++) if (queue[i].due <= now && (k < 0 || queue[i].order < queue[k].order)) k = i;
    if (k < 0 || (active >= AT_ONCE && queue[k].order > NEAR_M)) break;
    const [job] = queue.splice(k, 1); active++;
    job.load().then((steps) => { ready.push({ steps, next: 0, url: job.url, near: job.order <= NEAR_M }); if (!ticking) { ticking = true; nextFrame(tick); } },
      () => { fineStats.retried++; job.due = Date.now() + Math.min(60_000, retryMs * 2 ** job.tries++); queue.push(job); })
      .finally(() => { active--; pump(); settle(); });
  }
  // wake for the next retry (a file that is due but held back by the limits goes when an active one ends)
  const later = queue.filter((q) => q.due > Date.now()); if (started && later.length) timer = setTimeout(pump, Math.max(1, Math.min(...later.map((q) => q.due)) - Date.now()));
};
if (typeof window !== 'undefined') window.addEventListener?.('online', () => { for (const q of queue) q.due = 0; pump(); });
export function queueFine(job: FineJob) { const order = job.order ?? startDistance(job.url); if (order <= NEAR_M) fineStats.nearLeft++;
  queue.push({ ...job, order, tries: 0, due: 0 }); fineStats.queued++; pump(); }
/** Let the full files come (main.ts, once the menu is up). ?finetex=0 keeps the first ones, for A/B. */
export function startFineTextures() { if (typeof location !== 'undefined' && /[?&]finetex=0/.test(location.search)) return; started = true; pump(); }
/** Every full texture asked for so far is in place (screenshots, tests). */
export function fineSettled(): Promise<void> { return new Promise((r) => { waiting.push(r); settle(); }); }
/** tests */
export function resetFine(frame?: typeof nextFrame, retry = 2000) { if (timer) clearTimeout(timer); timer = null; queue = []; active = 0; started = false; waiting = []; ready.length = 0; ticking = false; hidden = () => false; retryMs = retry; Object.assign(fineStats, { queued: 0, nearLeft: 0, done: 0, retried: 0, broken: 0, stepMs: 0, slowest: '' }); if (frame) nextFrame = frame; }
