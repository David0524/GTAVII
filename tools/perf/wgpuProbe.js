// --webgpu runs: device losses, uncaptured errors and pipeline creation, from outside the game (P.wgpu in probe.json).
// Losses and errors also go to the console with a [wgpu] tag, so the run log keeps them if the page dies.
(() => {
  const W = (globalThis.__wgpu = { adapters: 0, devices: 0, lost: [], errors: [], errorCount: 0, sync: [], async: [], bundles: 0, executed: 0 });
  if (!globalThis.GPUAdapter) { W.missing = true; return; }
  const ph = () => globalThis.__perf?.phase ?? null, now = () => Math.round(performance.now());
  // This container's Chromium cannot back a WebGPU canvas (SharedImageBackingFactory fails for WebgpuSwapChainTexture), and
  // the failure takes the whole device with it. Hand the game a plain texture of the canvas's size instead: everything
  // renders, only the final present to the page is missing (screenshots of the canvas stay blank).
  const C = GPUCanvasContext.prototype, conf = new WeakMap();
  C.configure = function (c) { conf.set(this, { c, tex: null }); W.offscreenCanvas = true; };
  C.unconfigure = function () { conf.get(this)?.tex?.destroy(); conf.delete(this); };
  C.getConfiguration = function () { return conf.get(this)?.c ?? null; };
  C.getCurrentTexture = function () {
    const s = conf.get(this), { width, height } = this.canvas;
    if (!s.tex || s.tex.width !== width || s.tex.height !== height) { s.tex?.destroy(); s.tex = s.c.device.createTexture({ label: 'canvas-standin', size: [width, height], format: s.c.format, usage: (s.c.usage ?? 16) | 16 | 1 }); }
    return s.tex;
  };
  const rd = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (d) {
    const dev = await rd.call(this, d); W.devices++;
    W.interStage = { asked: d?.requiredLimits?.maxInterStageShaderVariables ?? null, device: dev.limits.maxInterStageShaderVariables, adapter: this.limits.maxInterStageShaderVariables };
    W.adapter = { vendor: this.info?.vendor, architecture: this.info?.architecture, fallback: this.info?.isFallbackAdapter };
    dev.lost.then((i) => { W.lost.push([now(), ph(), i.reason, i.message.slice(0, 300)]); console.error(`[wgpu] device lost at ${now()} ms: ${i.reason} ${i.message.slice(0, 200)}`); });
    dev.addEventListener('uncapturederror', (e) => { W.errorCount++; if (W.errors.length < 30) { W.errors.push([now(), ph(), e.error.constructor.name, e.error.message.slice(0, 400)]); console.error(`[wgpu] ${e.error.constructor.name}: ${e.error.message.slice(0, 200)}`); } });
    return dev;
  };
  // [start ms, phase, blocking ms, label] for the sync call; [start ms, phase, ms until resolved, label] for the async one
  const D = GPUDevice.prototype, cs = D.createRenderPipeline, ca = D.createRenderPipelineAsync, cb = D.createRenderBundleEncoder;
  D.createRenderPipeline = function (d) { const t = performance.now(), r = cs.call(this, d); W.sync.push([Math.round(t), ph(), +(performance.now() - t).toFixed(2), d.label ?? '']); return r; };
  // failed pipelines keep their shader: the object draws nothing, and three only logs a label. three reuses (and resets) the
  // descriptor, so read it before returning
  const code = new WeakMap(), sm = D.createShaderModule; W.failed = [];
  D.createShaderModule = function (d) { const m = sm.call(this, d); code.set(m, d.code); return m; };
  D.createRenderPipelineAsync = function (d) {
    const t = performance.now(), label = d.label ?? '', vs = code.get(d.vertex?.module), fs = code.get(d.fragment?.module), r = ca.call(this, d), w = [Math.round(t), ph(), -1, label]; W.async.push(w);
    r.then(() => { w[2] = Math.round(performance.now() - t); }, (e) => { w[2] = -2; if (W.failed.length < 20) W.failed.push({ t: w[0], phase: w[1], label, message: e.message.slice(0, 500), vertex: vs, fragment: fs }); });
    return r;
  };
  D.createRenderBundleEncoder = function (d) { W.bundles++; return cb.call(this, d); };
  const X = GPURenderPassEncoder.prototype.executeBundles; GPURenderPassEncoder.prototype.executeBundles = function (b) { W.executed++; return X.call(this, b); };
})();
