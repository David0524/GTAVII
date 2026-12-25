/**
 * The second half of a texture's download (tools/load/first.ts cuts the first): Textures.ts shows a texture from its small
 * first file and hands it over here; the full file is fetched later, at low network priority, and takes
 * its place in the same texture object, one upload step a frame. The first file is the full file's own small mip levels, so a
 * surface far enough away to sample those does not change at all when the full one arrives.
 * Nothing is fetched before startFineTextures() (the menu is up: from then on the network is free).
 * A file that fails (a dropped connection) is asked for again, quietly: after 2 s, doubling to a minute, or at once when the
 * browser is back online. Until then the first file stays on show.
 * No three import: tested in Node.
 */
/** one frame's upload; returns the bytes it sent, for the records */
export type FineStep = () => number | void;
export interface FineJob { url: string; /** lower first; startDistance(url) unless given */ order?: number; /** fetched, unpacked: the steps that put it up, one a frame */ load(): Promise<FineStep[]> }

/**
 * The new game's start (E 23rd & 5th), nearest first: metres from the player to the nearest surface that shows the texture, measured
 * by tools/load/swap.ts at engine 654e2fa9. What is not listed comes after what is. Elsewhere (a loaded game) the order is only
 * less apt; everything arrives.
 */
export const NEAR_M = 15;
const START_M: [string, number][] = [
  ['characters/rb/lead_teddy', 1.5], ['characters/rbg/mh_teddy_khaki_n', 2], ['characters/rbg/mh_h_shirt_tie_n', 2.5], // on screen in the opening's close-ups
  ['textures/streets/cover_', 3], ['textures/streets/', 1],
  ['materials/asphalt_road', 1], ['textures/exteriors/asphalt_patched/', 3.7], ['textures/exteriors/limestone_ashlar/', 3.9], ['textures/exteriors/brick_painted/', 5], ['textures/exteriors/stone_trim/', 5.6],
  ['textures/materials/cast_iron_painted/', 5.7], ['textures/exteriors/signs/winsigns', 5.8], ['textures/exteriors/signs/fascia', 6.5], ['textures/exteriors/iron_black/', 6.6], ['textures/exteriors/signs/upperletters', 9.8],
  ['textures/exteriors/signs/signs2', 12.5], ['textures/exteriors/signs/neon', 12.6], ['textures/exteriors/signs/', 14],
  ['characters/rbg/', 14.5], // passers-by's clothes: before the player walks among them
  ['textures/interiors/', 15.2], ['vehicles/', 15.5], ['characters/', 16], ['textures/exteriors/terracotta_glazed_buff/', 17.2], ['materials/', 20], ['vegetation/', 25], ['textures/exteriors/brick_red_pressed/', 31.5],
];
/** seen from above only: after everything else, but they do come (a rooftop chase, the camera over the roofs) */
const LAST = ['textures/materials/tar_roof/', 'textures/exteriors/slate_roof/'];
export const startDistance = (url: string) => (LAST.some((p) => url.startsWith(p)) ? 1000 : null) ?? START_M.find(([p]) => url.startsWith(p))?.[1] ?? 60;

/** near ones six at a time (each waits for a free main thread between its steps: two at a time left the link idle), the rest two */
const NEAR_AT_ONCE = 6, AT_ONCE = 2;
type Queued = FineJob & { order: number; tries: number; due: number };
/** what the player stands on goes alone (six files side by side, so a fast line loses nothing): with only first files in, it is the one
 *  surface that looks softer (pictures of 2026-12-24), and on a slow line it would share with five others */
const ALONE_M = 1; let alone = false;
let queue: Queued[] = [], active = 0, started = false, waiting: (() => void)[] = [], timer: ReturnType<typeof setTimeout> | null = null;
export const fineStats = { queued: 0, /** still to come of what stands within NEAR_M of the start */ nearLeft: 0, done: 0, retried: 0, broken: 0, /** frames an upload waited for shader builds */ heldFrames: 0, /** every step: url, its number, bytes, ms on the main thread */ steps: [] as [string, number, number, number][] };
let nextFrame: (cb: () => void) => void = (cb) => (typeof requestAnimationFrame === 'undefined' ? setTimeout(cb, 0) : requestAnimationFrame(() => cb()));
let retryMs = 2000;
/** upload steps leave here one a frame, a job's in a row */
const ready: { steps: FineStep[]; next: number; url: string; near: boolean }[] = []; let ticking = false;
/** Never more than one step a frame, and none in a frame that builds shaders (`busy`, asked once a frame). A scene that never
 *  stops building must not keep the street coarse for good: after PATIENCE frames one step goes all the same. */
let busy: () => boolean = () => false, held = 0; const PATIENCE = 600;
export function setFineBusy(f: () => boolean) { busy = f; }
const tick = () => {
  if (busy() && ++held < PATIENCE) { fineStats.heldFrames++; nextFrame(tick); return; }
  held = 0; step();
  if (ready.length) nextFrame(tick); else { ticking = false; settle(); }
};
const step = () => {
  const j = ready[0], t = performance.now(); let bytes = 0;
  try { bytes = j.steps[j.next++]?.() || 0; if (j.next >= j.steps.length) { ready.shift(); fineStats.done++; } } catch (e) { ready.shift(); fineStats.broken++; console.warn(`[textures] ${j.url}`, e); }
  if (ready[0] !== j && j.near && !--fineStats.nearLeft) nearDone.splice(0).forEach((f) => f());
  const ms = performance.now() - t; fineStats.steps.push([j.url, j.next, bytes, +ms.toFixed(2)]);
};
const nearDone: (() => void)[] = [];
/** called once, when everything near the start has its full size */
export function onNearFine(f: () => void) { nearDone.push(f); }
const settle = () => { if (!active && !queue.length && !ready.length) for (const r of waiting.splice(0)) r(); };
const pump = () => {
  if (timer) { clearTimeout(timer); timer = null; }
  while (started && !alone && active < NEAR_AT_ONCE) {
    const now = Date.now(); let k = -1;
    for (let i = 0; i < queue.length; i++) if (queue[i].due <= now && (k < 0 || queue[i].order < queue[k].order)) k = i;
    if (k < 0 || (active >= AT_ONCE && queue[k].order > NEAR_M)) break;
    const [job] = queue.splice(k, 1); active++; const only = job.order <= ALONE_M; if (only) alone = true;
    job.load().then((steps) => { ready.push({ steps, next: 0, url: job.url, near: job.order <= NEAR_M }); if (!ticking) { ticking = true; nextFrame(tick); } },
      () => { fineStats.retried++; job.due = Date.now() + Math.min(60_000, retryMs * 2 ** job.tries++); queue.push(job); })
      .finally(() => { active--; if (only) alone = false; pump(); settle(); });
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
export function resetFine(frame?: typeof nextFrame, retry = 2000) { if (timer) clearTimeout(timer); timer = null; queue = []; active = 0; alone = false; started = false; waiting = []; ready.length = 0; ticking = false; busy = () => false; held = 0; retryMs = retry; Object.assign(fineStats, { queued: 0, nearLeft: 0, done: 0, retried: 0, broken: 0, heldFrames: 0, steps: [] }); if (frame) nextFrame = frame; }
/** bytes of a compressed texture's mips (of one layer, when it has several) */
export const mipBytes = (t: { mipmaps?: unknown }, layers = 1) => ((t.mipmaps ?? []) as { data?: { byteLength: number } }[]).reduce((n, m) => n + (m.data?.byteLength ?? 0), 0) / layers;
