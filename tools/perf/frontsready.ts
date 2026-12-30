/** Are the fronts really in? `__T74.whenIdle()` does not wait for them: a block keeps its plain shell until the next merged set has been DRAWN complete,
 *  counted in frames, which takes minutes in software. Every measurement or picture of a front must wait for this first.
 *  `FRONTS` is a string to run in the page: `(await page.evaluate(FRONTS)).ready`. Move the camera, let a few frames be drawn, then ask until it says
 *  ready three times running: a move calls up new blocks. The build must keep its property names (vite build --minify false). Not ready after
 *  5 minutes: the run is void, don't time it. `waiting` names the fronts that are missing. */
export const FRONTS = `(() => { const T = window.__T74, W = T.world; let H = T.__fronts;
  if (!H) for (const o of [W, ...Object.values(W)]) if (o && typeof o === 'object' && o.heroes instanceof Map && 'next' in o) { H = T.__fronts = o; break; }
  if (!H) return { found: false, ready: /[?&]heroes=0/.test(location.search) && !!W.idle }; // (?heroes=0: the plain block, nothing to wait for)
  const l = [...H.heroes.values()].filter((h) => !h.gone), wait = l.filter((h) => !h.group || h.pending !== undefined || (H.heroIds && !H.heroIds.has(h.id))).map((h) => h.id); // heroIds: its blocks have given up the plain building
  return { found: true, fronts: l.length, waiting: wait, next: !!H.next, nextBuild: !!H.nextBuild, close: !!(H.closeNext || H.closeQueued), idle: !!W.idle, skipped: T.builds?.skipped ?? 0, links: T.links?.pending?.() ?? 0,
    ready: l.length > 0 && !wait.length && !H.next && !H.nextBuild && !H.closeNext && !H.closeQueued && !!W.idle && !(T.builds?.skipped > 0) && !(T.links?.pending?.() > 0) }; })()`;
