/* NOT YET PROVEN: on the playtest machine the WebGPU device is lost before play, so it has never counted a real frame.
 * PROBE for rig.cjs (GPU=1 PROBE=this file): one row per animation frame, with the passes and draws that went into the canvas's own texture.
 * A frame with a pass but no draw, on the canvas, is an empty picture. window.__wg = { rows, empty } */
(() => {
  const W = window.__wg = { n: 0, rows: [], empty: [], errors: [], f: { get: 0, pass: 0, draw: 0, sub: 0 }, t: performance.now(), hooked: false };
  if (!window.GPUCanvasContext) { W.none = 'no GPUCanvasContext'; return; }
  const tex = new WeakSet(), view = new WeakSet(), pass = new WeakSet(), wrap = (P, k, fn) => { const o = P[k]; P[k] = function (...a) { const r = o.apply(this, a); fn.call(this, r, a); return r; }; };
  wrap(GPUCanvasContext.prototype, 'getCurrentTexture', (r) => { tex.add(r); W.f.get++; });
  wrap(GPUTexture.prototype, 'createView', function (r) { if (tex.has(this)) view.add(r); });
  wrap(GPUCommandEncoder.prototype, 'beginRenderPass', (r, [d]) => { for (const c of d?.colorAttachments ?? []) if (c && (view.has(c.view) || view.has(c.resolveTarget) || tex.has(c.view))) { pass.add(r); W.f.pass++; } });
  for (const k of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles']) if (GPURenderPassEncoder.prototype[k]) wrap(GPURenderPassEncoder.prototype, k, function () { if (pass.has(this)) W.f.draw++; });
  wrap(GPUQueue.prototype, 'submit', () => { W.f.sub++; });
  W.hooked = true;
  const tick = () => { const now = performance.now(), f = W.f, T = window.__T74; W.f = { get: 0, pass: 0, draw: 0, sub: 0 }; W.n++; let g = 0, lv = '', pend = '?', scr = ''; try { g = T?.gameplay?.g?.time ?? 0; scr = T?.screen ?? ''; pend = T?.links?.pending?.() ?? '?'; lv = T?.autoq?.level ?? ''; } catch { /* booting */ }
    const row = `${W.n} ${scr} g${(+g).toFixed(2)} ${Math.round(now - W.t)}ms get${f.get} pass${f.pass} draw${f.draw} submit${f.sub} pending${pend} level${lv}`; W.t = now; W.rows.push(row); if (W.rows.length > 700) W.rows.shift(); if (f.get > 0 && !f.draw) W.empty.push(row); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();
