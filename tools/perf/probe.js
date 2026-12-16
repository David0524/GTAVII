// In-page frame probe for tools/perf/run.ts (injected with addInitScript before the game loads).
// Records, per frame: the rAF interval, the game loop's CPU time (FrameProfile begin..end, with its per-section split),
// plus long tasks, long animation frames (with script attribution) and the JS heap once a second.
// Pure observation: it only wraps __T74.prof's methods; nothing in the game changes behaviour.
(() => {
  const P = (window.__perf = {
    phase: 'boot', t0: performance.now(),
    frames: [],      // [t, intervalMs, cpuMs, phaseIdx, sectionsIdx]
    sections: [],    // per frame section split (only kept for frames with cpu > 0)
    longTasks: [],   // [start, dur, phase]
    loafs: [],       // {start, dur, blocking, phase, scripts:[{src, fn, dur, type}]}
    heap: [],        // [t, usedMB, phase]
    phases: ['boot'], phaseAt: [[0, performance.now()]],
    hooked: false,
  });
  P.setPhase = (name) => { P.phase = name; P.phases.push(name); P.phaseAt.push([P.phases.length - 1, performance.now()]); performance.mark('perf:' + name); };
  const phaseIdx = () => P.phases.length - 1;
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) P.longTasks.push([e.startTime, e.duration, phaseIdx()]); }).observe({ type: 'longtask', buffered: true });
  } catch { /* unsupported */ }
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        P.loafs.push({ start: e.startTime, dur: e.duration, blocking: e.blockingDuration, render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, phase: phaseIdx(),
          scripts: (e.scripts || []).map((s) => ({ src: s.sourceURL + ':' + s.sourceCharPosition, fn: s.sourceFunctionName, inv: s.invoker, type: s.invokerType, dur: s.duration, forced: s.forcedStyleAndLayoutDuration })) });
      }
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch { /* unsupported */ }
  let last = 0;
  let cur = null; // the frame being profiled
  const raf = (t) => {
    if (last) P.frames.push([t, t - last, cur ? cur.cpu : -1, phaseIdx(), cur ? P.sections.length - 1 : -1]);
    last = t; cur = null;
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  P.draws = []; // [t, drawCalls, triangles, phase] once a second (renderer.info of the last frame)
  setInterval(() => {
    const m = performance.memory; if (m) P.heap.push([performance.now(), +(m.usedJSHeapSize / 1048576).toFixed(2), phaseIdx()]);
    const r = window.__T74 && window.__T74.renderer && window.__T74.renderer.info && window.__T74.renderer.info.render;
    if (r) P.draws.push([performance.now(), r.drawCalls ?? r.calls ?? 0, r.triangles ?? 0, phaseIdx()]);
  }, 1000);
  // hook the game's FrameProfile (main loop sections) once __T74 is up
  const hook = () => {
    const T = window.__T74; if (!T || !T.prof) return setTimeout(hook, 100);
    const prof = T.prof, b = prof.begin.bind(prof), m = prof.mark.bind(prof), en = prof.end.bind(prof);
    let t0 = 0, lastT = 0, sec = null;
    prof.begin = () => { t0 = lastT = performance.now(); sec = {}; b(); };
    prof.mark = (name) => { const t = performance.now(); if (sec) sec[name] = +((sec[name] || 0) + (t - lastT)).toFixed(3); lastT = t; m(name); };
    prof.end = () => { const t = performance.now(); if (sec) { P.sections.push(sec); cur = { cpu: +(t - t0).toFixed(3) }; } sec = null; en(); };
    // which object/material is drawing when the GL backend blocks on a program link (shader compile on first sight)
    const R = T.renderer, ro = R.renderObject;
    if (typeof ro === 'function') R.renderObject = function (object, scene, camera, geometry, material, ...rest) {
      const prev = P.cur; P.cur = { object, material: material || object.material };
      try { return ro.call(this, object, scene, camera, geometry, material, ...rest); } finally { P.cur = prev; }
    };
    // node-material setup calls in play (a material rebuilding its node graph after the first frame): which ones
    P.setups = []; // [t, phase, what]
    const NM = T.THREE && T.THREE.NodeMaterial;
    if (NM && NM.prototype && typeof NM.prototype.setup === 'function') {
      const su = NM.prototype.setup;
      NM.prototype.setup = function (builder) {
        try { if (T.screen === 'play') { const o = builder && builder.object; P.setups.push([performance.now(), phaseIdx(), `${o ? path(o) : '?'} [${this.name || this.type}]`]); } } catch { /* */ }
        return su.apply(this, arguments);
      };
    }
    P.hooked = true;
  };
  P.links = []; // [t, ms, phase, what]
  const path = (o) => { const n = []; for (let p = o, k = 0; p && k < 6; p = p.parent, k++) n.push(p.name || p.type); return n.reverse().join('/'); };
  const gpp = WebGL2RenderingContext.prototype.getProgramParameter;
  WebGL2RenderingContext.prototype.getProgramParameter = function (prog, pname) {
    const t = performance.now(), r = gpp.call(this, prog, pname), ms = performance.now() - t;
    if (ms > 2) { const c = P.cur, m = c && c.material; P.links.push([t, +ms.toFixed(1), phaseIdx(), c ? `${path(c.object)} [${m ? (m.name || m.type) : '?'}]` : '(outside renderObject)']); }
    return r;
  };
  hook();
})();
