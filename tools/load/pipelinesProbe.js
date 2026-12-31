// Records every render and compute pipeline the page makes: shader texts and settings, as plain data (tools/load/pipelines.ts, and later the first-start list).
(() => {
  if (!globalThis.GPUDevice) return; const D = GPUDevice.prototype, W = (globalThis.__pipes = { list: [], texts: new Map(), ms: 0 }), of = new WeakMap(), T = W.texts;
  const text = (code) => { if (!T.has(code)) T.set(code, T.size); return T.get(code); };
  const wrap = (k, f) => { const was = D[k]; D[k] = function (d) { const r = was.call(this, d); f(r, d); return r; }; };
  wrap('createShaderModule', (r, d) => of.set(r, text(d.code)));
  wrap('createBindGroupLayout', (r, d) => of.set(r, { entries: JSON.parse(JSON.stringify([...d.entries])) }));
  wrap('createPipelineLayout', (r, d) => of.set(r, [...d.bindGroupLayouts].map((l) => (l ? of.get(l) : null))));
  const plain = (d) => { const o = {}; for (const k of ['primitive', 'depthStencil', 'multisample']) if (d[k]) o[k] = JSON.parse(JSON.stringify(d[k])); o.layout = d.layout === 'auto' ? 'auto' : of.get(d.layout);
    for (const s of ['vertex', 'fragment', 'compute']) if (d[s]) { const { module, ...rest } = d[s]; o[s] = { ...JSON.parse(JSON.stringify(rest)), text: of.get(module) }; } return o; };
  for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync']) { const was = D[k]; D[k] = function (d) { const x = { label: d.label ?? '', t: Math.round(performance.now()), ...plain(d) }; W.list.push(x); const r = was.call(this, d); if (k.endsWith('Async')) r.then(() => { x.done = Math.round(performance.now()); }, () => {}); return r; }; }
})();
