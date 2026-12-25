/** Are the fronts really in? `__T74.whenIdle()` does not wait for them: a block keeps its plain shell until the next merged set has been DRAWN complete,
 *  counted in frames, which takes minutes in software. Every measurement or picture of a front must wait for this first. `FRONTS` runs in the page. */
export const FRONTS = `(() => { const T = window.__T74, W = T.world; let H = T.__fronts;
  if (!H) for (const o of [W, ...Object.values(W)]) if (o && typeof o === 'object' && o.heroes instanceof Map && 'next' in o) { H = T.__fronts = o; break; }
  if (!H) return { found: false, ready: /[?&]heroes=0/.test(location.search) && !!W.idle }; // (?heroes=0: the plain block, nothing to wait for)
  const l = [...H.heroes.values()].filter((h) => !h.gone), wait = l.filter((h) => !h.group || h.pending !== undefined).map((h) => h.id);
  return { found: true, fronts: l.length, waiting: wait, next: !!H.next, nextBuild: !!H.nextBuild, idle: !!W.idle, skipped: T.builds?.skipped ?? 0, links: T.links?.pending?.() ?? 0,
    ready: l.length > 0 && !wait.length && !H.next && !H.nextBuild && !!W.idle && !(T.builds?.skipped > 0) && !(T.links?.pending?.() > 0) }; })()`;
