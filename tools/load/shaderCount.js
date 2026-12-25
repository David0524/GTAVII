// How many shader graphs are built, and how many of them end in the same text? Every new entry of three's nodeBuilderCache, with its time. measure.ts --shaders
(() => {
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
  const S = (window.__shaders = []); let on = false;
  const f = () => {
    const N = window.__T74?.renderer?._nodes; if (!N?.nodeBuilderCache) return requestAnimationFrame(f); if (on) return; on = true;
    const g = N.getForRender; let now = null; const set = N.nodeBuilderCache.set;
    N.nodeBuilderCache.set = function (k, v) { if (now) { now.vs = hash(v.vertexShader ?? ''); now.fs = hash(v.fragmentShader ?? ''); } return set.call(this, k, v); };
    // names three gives its uniforms and variables by a running number make equal shaders differ in text: a second hash without them
    N.getForRender = function (ro, ...r) { const was = now; now = { at: +(performance.now() / 1000).toFixed(1), mat: ro.material?.name || ro.material?.type, id: ro.material?.id, obj: ro.object?.name || ro.object?.parent?.name || '?' }; const mine = now, t = performance.now(); try { const v = g.call(this, ro, ...r); if (mine.vs) { mine.ms = +(performance.now() - t).toFixed(1); const st = v, bare = (s) => hash((s ?? '').replace(/\d+/g, '#')); mine.bare = bare(st.vertexShader) + bare(st.fragmentShader); S.push(mine); } return v; } finally { now = was; } };
  };
  requestAnimationFrame(f);
})();
