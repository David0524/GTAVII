// --popin: how long things in the main view stay undrawn after three first asks for them (delayed build, then shader link).
// P.popin.recs: [asked ms, phase, wait ms (-1: still missing at the end), metres to the surface when asked, name, material,
// spread (1: instanced, batched or wider than 60 m, where the distance says little)]
// P.popin.frames: [t, phase, asked for but not drawn, of those within 15 m]
// Built and drawn within the same call is not late, however long it took (that is a long frame, not a missing object). Recipe from engine, 12-23. Before the game's own loop has a player camera nothing is recorded.
(() => {
  const start = () => {
    const T = window.__T74, P = window.__perf, R = T && T.renderer; if (!R || !R.backend || !R._renderObjectDirect || !P) return setTimeout(start, 200);
    const seen = new WeakMap(), O = (P.popin = { recs: [], frames: [] }), waiting = new Set(); let miss = 0, near = 0;
    const path = (o) => { let s = ''; for (let x = o, n = 0; x && !x.isScene && n < 4; x = x.parent, n++) s = `${x.name || x.type}/${s}`; return s.slice(0, 90); };
    const rec = (o, m) => { let a = seen.get(o); if (!a) seen.set(o, (a = new Map())); let r = a.get(m); if (!r) {
      const g = o.geometry; if (g && !g.boundingSphere) { try { g.computeBoundingSphere(); } catch { /* released arrays */ } } const b = g && g.boundingSphere; let d = NaN, wide = 1;
      if (b && b.center) { const e = o.matrixWorld.elements, c = b.center, k = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])), p = T.camera.matrixWorld.elements;
        d = Math.max(0, Math.hypot(e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12] - p[12], e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] - p[13], e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14] - p[14]) - b.radius * k); wide = o.isInstancedMesh || o.isBatchedMesh || b.radius * k > 30 ? 1 : 0; }
      r = [Math.round(performance.now()), P.phases.length - 1, -1, Number.isFinite(d) ? +d.toFixed(1) : -1, '', '', wide]; r.o = o; r.m = m; a.set(m, r); waiting.add(r); } return r; };
    const main = (c) => c === T.camera || (c && c.isPerspectiveCamera && c.parent === T.camera.parent && c.uuid === T.camera.uuid);
    const old = R._renderObjectDirect; let cur = null;
    const wrap = function (o, m, s, c, ...rest) { if (!main(c) || !s || !s.isScene) return old.call(this, o, m, s, c, ...rest); const r = rec(o, m); cur = r; old.call(this, o, m, s, c, ...rest); cur = null; if (r[2] < 0) { r.late = true; miss++; if (!r[6] && r[3] >= 0 && r[3] < 15) near++; } };
    if (R._handleObjectFunction === old) R._handleObjectFunction = wrap; R._renderObjectDirect = wrap;
    const B = R.backend, dr = B.draw; B.draw = function (ro, ...a) { const out = dr.call(this, ro, ...a); if (cur && cur[2] < 0) { cur[2] = Math.round(performance.now() - cur[0]); waiting.delete(cur); if (cur.late) { cur[4] = path(cur.o); cur[5] = String(cur.m.name || cur.m.type).slice(0, 60); O.recs.push(cur.slice(0, 7)); } cur.o = cur.m = null; } return out; };
    const tick = () => { if (miss) O.frames.push([Math.round(performance.now()), P.phases.length - 1, miss, near]); miss = near = 0; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    P.popinEnd = () => { for (const r of waiting) if (r.o) { r[4] = path(r.o); r[5] = String(r.m.name || r.m.type).slice(0, 60); O.recs.push(r.slice(0, 7)); } waiting.clear(); };
  };
  start();
})();
