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
    if (P.linksIssued) { (P.issued = P.issued || []).push([t, P.linksIssued]); P.linksIssued = 0; } // [frame t, links issued since the last frame]
    if (P.fb) { P.fb.perFrame.push([P.fb.binds, P.fb.draws]); P.fb.binds = 0; P.fb.draws = 0; }
    last = t; cur = null;
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  P.draws = []; // [t, drawCalls, triangles, phase] once a second (renderer.info of the last frame)
  setInterval(() => {
    const m = performance.memory; if (m) P.heap.push([performance.now(), +(m.usedJSHeapSize / 1048576).toFixed(2), phaseIdx()]);
    const r = window.__T74 && window.__T74.renderer && window.__T74.renderer.info && window.__T74.renderer.info.render;
    if (r) P.draws.push([performance.now(), r.drawCalls ?? r.calls ?? 0, r.triangles ?? 0, phaseIdx()]);
    // vehicles' parked LOD0 promotion (static-car:<model> roots): [t, promoted, shown, phase], with --promo only
    if (globalThis.__perfPromo && window.__T74 && window.__T74.scene) { let n = 0, live = 0; window.__T74.scene.traverse((o) => { if (o.name && o.name.startsWith('static-car:')) { n++; if (o.visible) live++; } }); (P.promo = P.promo || []).push([performance.now(), n, live, phaseIdx()]); }
  }, 1000);
  // hook the game's FrameProfile (main loop sections) once __T74 is up
  const hook = () => {
    const T = window.__T74; if (!T || !T.prof) return setTimeout(hook, 100);
    const prof = T.prof, b = prof.begin.bind(prof), m = prof.mark.bind(prof), en = prof.end.bind(prof);
    let t0 = 0, lastT = 0, sec = null;
    prof.begin = () => { t0 = lastT = performance.now(); sec = {}; b(); };
    prof.mark = (name) => { const t = performance.now(); if (sec) sec[name] = +((sec[name] || 0) + (t - lastT)).toFixed(3); lastT = t; m(name); };
    prof.end = () => { const t = performance.now(); if (sec) { const su = T.sim && T.sim.lastUpdateMs; if (typeof su === 'number') sec['(sim.lastUpdateMs)'] = +su.toFixed(3); try { const cs = T.crowd && T.crowd.object && T.crowd.object.userData && T.crowd.object.userData.crowdStats; if (cs) for (const k of ['cpuMs', 'nearMs', 'near', 'mid', 'far', 'draws', 'instDraws', 'nearDraws', 'shadowDraws']) if (typeof cs[k] === 'number') sec['(crowd.' + k + ')'] = +cs[k].toFixed(3); } catch { /* */ }
      try { const gt = T.gameplay && T.gameplay.g && T.gameplay.g.timings; if (gt) for (const k of ['frameMs', 'preMs', 'pedsMs', 'aiMs', 'worldMs', 'tailMs', 'policeMs']) if (typeof gt[k] === 'number') sec['(gp.' + k + ')'] = +gt[k].toFixed(3); } catch { /* */ } P.sections.push(sec); cur = { cpu: +(t - t0).toFixed(3) }; } sec = null; en(); };
    // which object/material is drawing when the GL backend blocks on a program link (shader compile on first sight)
    const R = T.renderer, ro = R.renderObject;
    let dStack = null;
    const drawWin = () => { const ph = P.phase, t = performance.now(), a = P.phaseAt[P.phaseAt.length - 1][1]; const w = ph === 'dialogue' ? (t - a < 25000 ? 'start' : null) : ph === 'walk' ? 'walk' : null; if (!w) return null;
      const W = ((P.drawBy = P.drawBy || {})[w] = P.drawBy[w] || { frames: 0, last: -1, by: {} }); if (W.last !== P.frames.length) { W.last = P.frames.length; W.frames++; } return W; };
    if (globalThis.__perfDrawBy && R.backend) { // names on links: fragment program -> the object and material queued with it
      const B = R.backend, fl = new WeakMap(), cr = B.createRenderPipeline, gt = B.get;
      B.createRenderPipeline = function (r, ...a) { try { const f = r.pipeline && r.pipeline.fragmentProgram; if (f && !fl.has(f)) fl.set(f, `${path(r.object)} [${r.material.name || r.material.type}]`); } catch { /* */ } return cr.call(this, r, ...a); };
      B.get = function (o) { if (o && o.stage === 'fragment') P.lastFrag = [fl.get(o) || '?', o.name || '?', (o.code || '').length]; return gt.call(this, o); };
    }
    if (globalThis.__perfCounts) { // --counts: node updates and skinned draws per frame, live peds and cars once a second
      const C = (P.counts = { nodes: 0, skinned: 0, skel: 0, frames: 0, rows: [] }); let seen = new Set();
      const nf = R._nodes && R._nodes.nodeFrame; if (nf) for (const k of ['updateBeforeNode', 'updateNode', 'updateAfterNode']) { const f = nf[k]; if (f) nf[k] = function (n) { C.nodes++; return f.call(this, n); }; }
      const r0 = R.renderObject; R.renderObject = function (o, ...r) { if (o.isSkinnedMesh) { C.skinned++; if (o.skeleton) seen.add(o.skeleton); } return r0.call(this, o, ...r); };
      const tick = () => { C.frames++; C.skel += seen.size; seen = new Set(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      setInterval(() => { const T = window.__T74, S = T.sim, n = (a) => (a && (a.length ?? a.size ?? 0)) || 0; C.rows.push([Math.round(performance.now()), P.phase, C.frames, C.nodes, C.skinned, C.skel, n(S && S.peds), n(S && S.vehicles)]); C.frames = C.nodes = C.skinned = C.skel = 0; }, 5000);
    }
    const ro2 = R.renderObject;
    if (typeof ro === 'function') R.renderObject = function (object, scene, camera, geometry, material, ...rest) {
      const prev = P.cur; P.cur = { object, material: material || object.material };
      const win = globalThis.__perfDrawBy ? drawWin() : null; if (!win) {
      try { return ro2.call(this, object, scene, camera, geometry, material, ...rest); } finally { P.cur = prev; }
      }
      // --drawby: draw calls, triangles and own CPU ms per owner and pass, nested renders (PostFX, shadows) taken out
      const I = R.info.render, d0 = I.drawCalls, k0 = I.triangles, q0 = performance.now(), up = dStack; dStack = { d: 0, k: 0, ms: 0 };
      try { return ro2.call(this, object, scene, camera, geometry, material, ...rest); } finally {
        const d = I.drawCalls - d0, k = I.triangles - k0, ms = performance.now() - q0, me = dStack; dStack = up; P.cur = prev;
        if (up) { up.d += d; up.k += k; up.ms += ms; }
        const sn = scene && scene.name || 'Scene', pass = /^Shadow Map/.test(sn) ? 'shadow' : 'main', mt = material || object.material;
        const seg = path(object).split('/'), ix = Math.max(0, seg.findIndex((x) => /^(Scene|Shadow Map)/.test(x)) + 1), key = `${pass}|${seg.slice(ix, ix + 3).join('/').replace(/\d+/g, '#')}|${(mt && (mt.name || mt.type)) || '?'}`;
        const e = (win.by[key] = win.by[key] || [0, 0, 0, 0]); e[0] += d - me.d; e[1] += k - me.k; e[2] += ms - me.ms; e[3]++;
      }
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
    // texture owners at creation (three's backend.createTexture): name / image source / size, for GPU-memory attribution
    try {
      const B = R.backend, ct = B && B.createTexture;
      if (ct) { P.texNames = {}; B.createTexture = function (tex, opts) {
        try { const img = tex.image || (tex.source && tex.source.data) || {}; const src = (img.currentSrc || img.src || '').split('/').pop(); const k = `${tex.name || tex.constructor.name}${src ? ' <' + src.slice(0, 60) + '>' : ''} ${img.width || (opts && opts.width) || '?'}x${img.height || (opts && opts.height) || '?'}${tex.isCompressedTexture ? ' ktx2' : ''}${tex.isRenderTargetTexture ? ' RT' : ''}`;
          P.texNames[k] = (P.texNames[k] || 0) + 1; } catch { /* */ }
        return ct.apply(this, arguments); }; }
    } catch { /* */ }
    P.hooked = true;
  };
  P.links = []; // [t, ms, phase, what]
  const path = (o) => { const n = []; for (let p = o, k = 0; p && k < 6; p = p.parent, k++) n.push(p.name || p.type); return n.reverse().join('/'); };
  // WebGL object counts (create/delete) and live buffer bytes, for soak attribution of non-JS memory growth
  if (globalThis.__perfGL) {
  const G = (P.gl = { created: {}, deleted: {}, bufBytes: 0, texBytes: 0 });
  const GP = WebGL2RenderingContext.prototype, bound = new Map(), bufSize = new WeakMap(), texSize = new WeakMap(), texBound = new Map();
  for (const kind of ['Buffer', 'Texture', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'Program', 'Shader']) {
    const c = GP['create' + kind], d = GP['delete' + kind];
    if (!c || !d) continue;
    GP['create' + kind] = function (...a) { G.created[kind] = (G.created[kind] || 0) + 1; return c.apply(this, a); };
    GP['delete' + kind] = function (o) {
      if (o) { G.deleted[kind] = (G.deleted[kind] || 0) + 1;
        if (kind === 'Buffer') { G.bufBytes -= bufSize.get(o) || 0; bufSize.delete(o); }
        if (kind === 'Texture') { G.texBytes -= texSize.get(o) || 0; texSize.delete(o); const tk = G.texKey && G.texKey.get(o); if (tk) { const e = G.tex2d[tk[0]]; if (e) { e[0]--; e[1] = +(e[1] - tk[1]).toFixed(1); } G.texKey.delete(o); } if (G.arrays) G.arrays.delete(o); } }
      return d.call(this, o);
    };
  }
  const bb = GP.bindBuffer; GP.bindBuffer = function (t, b) { bound.set(t, b); return bb.call(this, t, b); };
  const bd = GP.bufferData; GP.bufferData = function (t, src, ...r) {
    const b = bound.get(t); if (b) { const n = typeof src === 'number' ? src : (src?.byteLength ?? 0); G.bufBytes += n - (bufSize.get(b) || 0); bufSize.set(b, n); }
    return bd.call(this, t, src, ...r);
  };
  const bt = GP.bindTexture; GP.bindTexture = function (t, x) { texBound.set(t, x); return bt.call(this, t, x); };
  const addTex = (t, n) => { const x = texBound.get(t); if (x) { G.texBytes += n - (texSize.get(x) || 0); texSize.set(x, n); } };
  G.tex2d = {}; // 'WxH lvN fF' -> [count, approx MB]: which 2D textures hold the bytes
  // compressed allocations: who calls (the JS stack at texStorage2D, top src frames), for textures three's hook never names
  G.compressedBy = {};
  const callSite = () => { const st = (new Error().stack || '').split('\n').slice(2).map((l) => l.trim()).filter((l) => !/probe\.js|three\.(webgpu|core|tsl)/.test(l)).slice(0, 4).map((l) => l.replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/(assets\/)?/, '(').replace(/\?[^:)]*/, '')).join(' <- '); return st || '(three only)'; };
  const ts2 = GP.texStorage2D; GP.texStorage2D = function (t, lv, f, w, h) { addTex(t, Math.round(w * h * 4 * (lv > 1 ? 1.33 : 1))); { if (f >= 0x8c00 && f !== 35907 && f !== 32856) { const cs = `${w}x${h} f${f} :: ${callSite()}`; G.compressedBy[cs] = (G.compressedBy[cs] || 0) + 1; }
    const k = `${w}x${h} lv${lv} f${f}${t === 0x8513 ? ' cube' : ''}`; const e = (G.tex2d[k] = G.tex2d[k] || [0, 0]); const mb = (w * h * 4 * (lv > 1 ? 1.33 : 1) * (t === 0x8513 ? 6 : 1)) / 1048576; e[0]++; e[1] = +(e[1] + mb).toFixed(1); { const x = texBound.get(t); if (x) (G.texKey = G.texKey || new WeakMap()).set(x, [k, mb]); }
    // owner: the object/material drawing when the texture is first allocated (three uploads on first use, inside renderObject)
    try { const c = P.cur, m = c && c.material, o = c ? `${path(c.object).split('/').slice(0, 3).join('/')} [${m ? (m.name || m.type) : '?'}]` : '(outside renderObject)'; const q = (G.texOwner = G.texOwner || {}); const r = (q[o] = q[o] || [0, 0]); r[0]++; r[1] = +(r[1] + (w * h * 4 * (lv > 1 ? 1.33 : 1)) / 1048576).toFixed(1); } catch { /* */ } } return ts2.call(this, t, lv, f, w, h); };
  const ts3 = GP.texStorage3D; GP.texStorage3D = function (t, lv, f, w, h, d) { addTex(t, Math.round(w * h * d * 4 * (lv > 1 ? 1.33 : 1))); const x = texBound.get(t); if (x) { G.arrays.set(x, { w, h, d, lv, f, filled: 0 }); } return ts3.call(this, t, lv, f, w, h, d); };
  // texture arrays: allocated (texStorage3D) vs filled (layers written by texSubImage3D / compressedTexSubImage3D)
  G.arrays = new Map();
  for (const k of ['texSubImage3D', 'compressedTexSubImage3D']) { const o = GP[k]; if (!o) continue; GP[k] = function (t, level, x, y, z, w, h, d, ...r) { const a = G.arrays.get(texBound.get(t)); if (a && level === 0) a.filled += d; return o.call(this, t, level, x, y, z, w, h, d, ...r); }; }
  G.arrayList = () => { const o = {}; for (const a of G.arrays.values()) { const k = `${a.w}x${a.h}x${a.d} lv${a.lv} f${a.f}`; const e = (o[k] = o[k] || [0, 0]); e[0]++; e[1] = +(e[1] + (a.w * a.h * a.d * 4 * (a.lv > 1 ? 1.33 : 1)) / 1048576).toFixed(1); } return Object.entries(o).sort((x, y) => y[1][1] - x[1][1]); };
  G.arraySummary = () => { const o = { n: 0, layers: 0, filled: 0, empty: 0, emptyList: [] }; for (const a of G.arrays.values()) { o.n++; o.layers += a.d; o.filled += Math.min(a.filled, a.d); if (a.filled === 0) { o.empty++; if (o.emptyList.length < 30) o.emptyList.push(`${a.w}x${a.h}x${a.d} lv${a.lv} f${a.f}`); } } return o; };
  }
  // render passes per frame (x15): framebuffer binds and draw calls at the GL level, counted between rAFs
  if (globalThis.__perfPasses) {
    const F = (P.fb = { binds: 0, draws: 0, perFrame: [] }), GP = WebGL2RenderingContext.prototype;
    const bf = GP.bindFramebuffer; GP.bindFramebuffer = function (t, f) { F.binds++; return bf.call(this, t, f); };
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const o = GP[k]; if (o) GP[k] = function (...a) { F.draws++; return o.apply(this, a); };
    }
  }
  // --linktext: the shader text of the last 48 programs linked, to see why two of them are not one [t, vertex, fragment]
  if (globalThis.__perfLinkText) {
    const GP = WebGL2RenderingContext.prototype, src = new WeakMap(), parts = new WeakMap(), ss = GP.shaderSource, as = GP.attachShader, lp0 = GP.linkProgram;
    P.linkText = [];
    GP.shaderSource = function (s, t) { src.set(s, t); return ss.call(this, s, t); };
    GP.attachShader = function (p, s) { const l = parts.get(p) || []; l.push(s); parts.set(p, l); return as.call(this, p, s); };
    GP.linkProgram = function (p) { P.linkText.push([performance.now(), ...(parts.get(p) || []).map((s) => src.get(s) || '')]); if (P.linkText.length > 48) P.linkText.shift(); return lp0.call(this, p); };
  }
  // the drawing object/material when a program's link is issued (async link paths read its status later, outside it)
  const linkOf = new WeakMap(), lpo = WebGL2RenderingContext.prototype.linkProgram;
  WebGL2RenderingContext.prototype.linkProgram = function (prog) {
    try { const c = P.cur, m = c && c.material; if (c) linkOf.set(prog, `${path(c.object)} [${m ? (m.name || m.type) : '?'}]`);
      const k = m ? (m.name || m.type) : '(no drawing object)'; (P.linkLabels = P.linkLabels || {})[k] = (P.linkLabels[k] || 0) + 1; } catch { /* */ }
    if (globalThis.__perfDrawBy) { const l = P.lastFrag || ['?', '?', 0]; (P.linkLog = P.linkLog || []).push([performance.now(), P.phase, ...l]); if (!linkOf.has(prog)) linkOf.set(prog, l[0]); P.lastFrag = null; }
    P.linksIssued = (P.linksIssued || 0) + 1; return lpo.call(this, prog);
  };
  // audio starts (AudioBufferSourceNode / media elements): does sound begin before the picture? [t, kind]
  P.audioStarts = [];
  try { const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (P.audioStarts.length < 2000) P.audioStarts.push([performance.now(), 'buffer']); return st.apply(this, a); }; } catch { /* */ }
  try { const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { P.audioStarts.push([performance.now(), 'media:' + String(this.currentSrc || this.src).split('/').pop()]); return pl.apply(this, a); }; } catch { /* */ }
  const gpp = WebGL2RenderingContext.prototype.getProgramParameter;
  WebGL2RenderingContext.prototype.getProgramParameter = function (prog, pname) {
    const t = performance.now(), r = gpp.call(this, prog, pname), ms = performance.now() - t;
    if (ms > 2) { const c = P.cur, m = c && c.material; P.links.push([t, +ms.toFixed(1), phaseIdx(), c ? `${path(c.object)} [${m ? (m.name || m.type) : '?'}]` : `(issued by) ${linkOf.get(prog) || '?'}`]); }
    return r;
  };
  hook();
})();
