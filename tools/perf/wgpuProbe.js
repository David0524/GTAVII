// --webgpu runs: device losses, uncaptured errors and pipeline creation, from outside the game (P.wgpu in probe.json).
// Losses and errors also go to the console with a [wgpu] tag, so the run log keeps them if the page dies.
(() => {
  const W = (globalThis.__wgpu = { adapters: 0, devices: 0, lost: [], errors: [], errorCount: 0, sync: [], async: [], bundles: 0, executed: 0 });
  if (!globalThis.GPUAdapter) { W.missing = true; return; }
  const ph = () => globalThis.__perf?.phase ?? null, now = () => Math.round(performance.now());
  const rd = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (d) {
    const dev = await rd.call(this, d); W.devices++;
    W.adapter = { vendor: this.info?.vendor, architecture: this.info?.architecture, fallback: this.info?.isFallbackAdapter };
    dev.lost.then((i) => { W.lost.push([now(), ph(), i.reason, i.message.slice(0, 300)]); console.error(`[wgpu] device lost at ${now()} ms: ${i.reason} ${i.message.slice(0, 200)}`); });
    dev.addEventListener('uncapturederror', (e) => { W.errorCount++; if (W.errors.length < 30) { W.errors.push([now(), ph(), e.error.constructor.name, e.error.message.slice(0, 400)]); console.error(`[wgpu] ${e.error.constructor.name}: ${e.error.message.slice(0, 200)}`); } });
    return dev;
  };
  // [start ms, phase, blocking ms, label] for the sync call; [start ms, phase, ms until resolved, label] for the async one
  const D = GPUDevice.prototype, cs = D.createRenderPipeline, ca = D.createRenderPipelineAsync, cb = D.createRenderBundleEncoder;
  D.createRenderPipeline = function (d) { const t = performance.now(), r = cs.call(this, d); W.sync.push([Math.round(t), ph(), +(performance.now() - t).toFixed(2), d.label ?? '']); return r; };
  D.createRenderPipelineAsync = function (d) { const t = performance.now(), r = ca.call(this, d), w = [Math.round(t), ph(), -1, d.label ?? '']; W.async.push(w); r.then(() => { w[2] = Math.round(performance.now() - t); }, () => { w[2] = -2; }); return r; };
  D.createRenderBundleEncoder = function (d) { W.bundles++; return cb.call(this, d); };
  const X = GPURenderPassEncoder.prototype.executeBundles; GPURenderPassEncoder.prototype.executeBundles = function (b) { W.executed++; return X.call(this, b); };
})();
