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
    W.canvasTex = s.tex; W.dev = s.c.device; return s.tex;
  };
  // The stand-in never presents, so nothing would make the page wait for SwiftShader: it ran more than a minute behind and
  // the unfinished work filled the GPU process (docs/perf/webgpu.md). Hold each frame until the GPU has finished all but the
  // last one, as a real canvas does. W.wait = false runs free.
  W.wait = globalThis.__wgpuFree !== true;
  const raf = globalThis.requestAnimationFrame.bind(globalThis); let q = [], ids = 0, armed = false, prev = null;
  const done = () => W.dev0 && W.wait ? W.dev0.queue.onSubmittedWorkDone().catch(() => {}) : null;
  const tick = async () => { const p = prev; prev = done(); if (p) await p; const run = q; q = []; armed = false; const t = performance.now(); for (const e of run) if (e[1]) { try { e[1](t); } catch (x) { setTimeout(() => { throw x; }); } } };
  globalThis.requestAnimationFrame = (cb) => { q.push([++ids, cb]); if (!armed) { armed = true; raf(tick); } return ids; };
  globalThis.cancelAnimationFrame = (id) => { for (const e of q) if (e[0] === id) e[1] = null; };
  const rd = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (d) {
    const dev = await rd.call(this, d); W.devices++; W.dev0 = dev;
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
  // totals sampled every 10 s: [t, phase, {created / destroyed counts, live buffer and texture MB, uploads}]. Only explicit
  // destroy() is seen; objects left to the garbage collector still count as live here
  const T = { buf: 0, bufX: 0, bufMB: 0, tex: 0, texX: 0, texMB: 0, bind: 0, layout: 0, view: 0, submit: 0, writeN: 0, writeMB: 0 }, bytes = new WeakMap();
  const bpp = (f) => /bc1|bc4|etc2-rgb8|eac-r11/.test(f) ? 0.5 : /^bc|^etc2|^eac|^astc/.test(f) ? 1 : /rgba32/.test(f) ? 16 : /rgba16/.test(f) ? 8 : /^r8/.test(f) ? 1 : /^(rg8|r16|depth16)/.test(f) ? 2 : 4;
  const wrap = (P, m, fn) => { const o = P[m]; P[m] = function (...a) { const r = o.apply(this, a); fn(r, a, this); return r; }; };
  wrap(D, 'createBuffer', (r, [d]) => { T.buf++; T.bufMB += d.size / 1048576; bytes.set(r, d.size / 1048576); });
  wrap(D, 'createTexture', (r, [d]) => { const z = d.size, w = z.width ?? z[0], h = z.height ?? z[1] ?? 1, n = z.depthOrArrayLayers ?? z[2] ?? 1, b = w * h * n * bpp(d.format) * (d.mipLevelCount > 1 ? 1.33 : 1) * (d.sampleCount || 1) / 1048576; T.tex++; T.texMB += b; bytes.set(r, b); });
  wrap(GPUBuffer.prototype, 'destroy', (r, a, o) => { if (bytes.has(o)) { T.bufX++; T.bufMB -= bytes.get(o); bytes.delete(o); } });
  wrap(GPUTexture.prototype, 'destroy', (r, a, o) => { if (bytes.has(o)) { T.texX++; T.texMB -= bytes.get(o); bytes.delete(o); } });
  wrap(D, 'createBindGroup', () => { T.bind++; }); wrap(D, 'createBindGroupLayout', () => { T.layout++; }); wrap(GPUTexture.prototype, 'createView', () => { T.view++; });
  wrap(GPUQueue.prototype, 'submit', () => { T.submit++; }); wrap(GPUQueue.prototype, 'writeBuffer', (r, a) => { T.writeN++; T.writeMB += (a[4] !== undefined ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : a[2].byteLength) / 1048576; });
  W.totalsNow = () => ({ ...T });
  // textures by format: [live, MB as asked for, MB if the driver keeps them as plain pixels], and render passes by target.
  // SwiftShader may unpack compressed textures, so the last figure is an upper guess, not a measurement
  const TF = (W.texByFormat = {}), tf = new WeakMap(); W.passBy = {}; const live = new Map(); let tid = 0;
  W.plainTextures = () => { const o = {}; for (const [l, mb] of live.values()) { const e = (o[l] ??= [0, 0]); e[0]++; e[1] += mb; } return Object.entries(o).map(([l, e]) => [l, e[0], +e[1].toFixed(2)]).sort((a, b) => b[2] - a[2]); };
  wrap(D, 'createTexture', (r, [d]) => { const mb = bytes.get(r) ?? 0, c = bpp(d.format) < 2 && /^(bc|etc2|eac|astc)/.test(d.format), k = `${d.format}${d.sampleCount > 1 ? ' x' + d.sampleCount : ''}`, raw = c ? mb / bpp(d.format) * 4 : mb, e = (TF[k] ??= [0, 0, 0]); e[0]++; e[1] += mb; e[2] += raw; const id = ++tid; if (!/^(bc|etc2|eac|astc)/.test(d.format)) live.set(id, [`${d.label || '(no name)'} ${r.width}x${r.height}x${r.depthOrArrayLayers} ${k}${d.usage & 16 ? ' target' : ''}`, mb]); tf.set(r, [k, mb, raw, id]); });
  wrap(GPUTexture.prototype, 'destroy', (r, a, o) => { const x = tf.get(o); if (x) { tf.delete(o); live.delete(x[3]); const e = TF[x[0]]; e[0]--; e[1] -= x[1]; e[2] -= x[2]; } });
  const vt = new WeakMap(); wrap(GPUTexture.prototype, 'createView', (r, a, o) => { vt.set(r, o); });
  wrap(GPUCommandEncoder.prototype, 'beginRenderPass', (r, [d]) => { const c = [...(d.colorAttachments ?? [])].filter(Boolean), v = c[0]?.view ?? d.depthStencilAttachment?.view, t = v instanceof GPUTexture ? v : vt.get(v), k = t ? `${t.label || d.label || ''} ${t.width}x${t.height} ${c.map((x) => (x.view instanceof GPUTexture ? x.view : vt.get(x.view))?.format).join('+') || 'depth only'}` : `? ${d.label}`; W.passBy[k] = (W.passBy[k] ?? 0) + 1; });
  // the stand-in canvas as a base64 PNG
  W.readCanvas = async () => {
    const t = W.canvasTex, d = W.dev, w = t.width, h = t.height, row = Math.ceil(w * 4 / 256) * 256, b = d.createBuffer({ size: row * h, usage: 9 }), e = d.createCommandEncoder();
    e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [w, h]); d.queue.submit([e.finish()]); await b.mapAsync(1);
    const s = new Uint8Array(b.getMappedRange()), o = new ImageData(w, h), bgr = t.format.startsWith('bgra');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * row + x * 4, j = (y * w + x) * 4; o.data[j] = s[i + (bgr ? 2 : 0)]; o.data[j + 1] = s[i + 1]; o.data[j + 2] = s[i + (bgr ? 0 : 2)]; o.data[j + 3] = 255; }
    b.destroy(); const c = new OffscreenCanvas(w, h); c.getContext('2d').putImageData(o, 0, 0); const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(r);
  };
  W.totals = []; setInterval(() => { W.totals.push([now(), ph(), Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Math.round(v)]))]); }, 10000);
})();
