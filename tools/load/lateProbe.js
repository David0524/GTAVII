// what the near street (engine/nearStreet.ts) still waits for, and since when: measure.ts --late.
// Per tracked mesh: asked (first listed), first met by a picture, drawn whole; per shader build and program: when, how long, for whom.
(() => {
  const S = (v) => +(v / 1000).toFixed(2), L = (window.__late = { frames: [], meshes: new Map(), builds: [], holds: [], links: [], queued: [] });
  let hooked = false, last = 0, was = false;
  const hook = (T) => {
    hooked = true; const r = T.renderer, N = r._nodes, P = r._pipelines;
    // once per render object and program: a call that returns at once was not a build
    const wrap = (o, k, what, who) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function (...a) { const t = performance.now(), v = f.apply(this, a), ms = performance.now() - t; if (ms > 1) L.builds.push({ at: S(t), ms: +ms.toFixed(1), what, who: who(a) }); return v; }; };
    const name = (ro) => { let n = ro?.object?.name || '', m = ro?.material?.name || ro?.material?.type; for (let o = ro?.object; o; o = o.parent) if (/^(character:|vehicle)/.test(o.name)) n = o.name; return `${n || '?'} / ${m}`; };
    const st = (T.asyncLinks ?? T.links)?.stats; L.stats = st; // names in the order they were linked (asyncLinks.ts keeps the last 32)
    if (st) { const push = st.recent.push; st.recent.push = function (e) { L.links.push(e); return push.call(this, e); }; }
    const B = r.backend, c = B.createRenderPipeline; B.createRenderPipeline = function (ro, p) { L.queued.push([S(performance.now()), name(ro), p === null]); return c.call(this, ro, p); };
    wrap(N, 'getForRender', 'graph', (a) => name(a[0])); wrap(P, 'getForRender', 'program', (a) => name(a[0]));
  };
  const f = () => {
    requestAnimationFrame(f); const T = window.__T74, t = performance.now(); if (!T?.renderer?._nodes) return; if (!hooked) hook(T);
    L.frames.push([S(t), +(t - last).toFixed(0), T.builds.stats.builds, L.stats?.pending ?? -1]); last = t;
    // what still shows its plain shell within 200 m of the camera, whenever that or the screen changes
    if (T.world?.shellsNear) { const c = T.camera.position, w = T.world.shellsNear(c.x, c.z, 200), k = `${T.screen} ${w.join(',')}`; if (k !== L.shell) { L.shell = k; (L.shells ??= []).push([S(t), T.screen, w, T.builds.skipped, L.stats?.pending]); } }
    const n = T.nearStreet; if (n.holding !== was) { was = n.holding; L.holds.push({ at: S(t), holding: was, ...(was ? {} : n.last) }); }
    if (!n.track) return;
    for (const m of n.near) { const s = n.track.get(m); let e = L.meshes.get(m.uuid + L.holds.length); if (!e) { let who = m.name; for (let o = m; o; o = o.parent) if (/^character:/.test(o.name)) who = `${o.name} ${m.name}`; const g = m.geometry; L.meshes.set(m.uuid + L.holds.length, (e = { hold: L.holds.length, name: who, material: [m.material].flat().map((x) => x?.name || x?.type).join('+'), kB: Math.round(Object.values(g.attributes).reduce((b, a) => b + (a.array?.byteLength ?? 0), g.index?.array?.byteLength ?? 0) / 1024), asked: S(t), met: 0, ok: 0 })); }
      if (s && s.frame >= 0 && !e.met) e.met = S(t); if (s?.ok && !e.ok) e.ok = S(t); }
  };
  requestAnimationFrame(f);
})();
