// Texture memory counted at the graphics API: every storage allocation and its release, in both backends. __tex.mb(), __tex.big(n)
(() => {
  const live = new Map(); let peak = 0;
  const T = (globalThis.__tex = { live, peak: () => peak / 1048576, mb: () => [...live.values()].reduce((s, v) => s + v.b, 0) / 1048576, big: (n = 8) => [...live.values()].sort((a, b) => b.b - a.b).slice(0, n).map((v) => `${(v.b / 1048576).toFixed(1)} ${v.d}`), made: 0, freed: 0 });
  const add = (k, b, d) => { live.set(k, { b, d }); T.made++; const s = [...live.values()].reduce((x, v) => x + v.b, 0); if (s > peak) peak = s; };
  const mips = (w, h, d, n, block, bytes) => { let s = 0; for (let l = 0; l < n; l++) s += Math.ceil(Math.max(1, w >> l) / block) * Math.ceil(Math.max(1, h >> l) / block) * bytes * d; return s; };
  const G = globalThis.WebGL2RenderingContext?.prototype;
  if (G) {
    const bound = new WeakMap(), bt = G.bindTexture, del = G.deleteTexture;
    G.bindTexture = function (t, x) { const m = bound.get(this) ?? {}; m[t] = x; bound.set(this, m); return bt.call(this, t, x); };
    // compressed: DXT1 / ETC2 RGB 8 bytes a 4x4 block, the rest 16; plain formats by their bytes a pixel
    const px = (f) => { const c8 = [0x8dbb, 0x8dbc, 0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x9274, 0x9275, 0x8d64], c16 = [0x8dbd, 0x8dbe, 0x83f2, 0x83f3, 0x8c4e, 0x8c4f, 0x8e8c, 0x8e8d, 0x93b0, 0x93d0, 0x9278, 0x9279]; if (c8.includes(f)) return [4, 8]; if (c16.includes(f)) return [4, 16];
      return [1, { 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x881a: 8, 0x8814: 16, 0x822e: 4, 0x822f: 4 }[f] ?? 4]; };
    for (const [n, three] of [['texStorage2D', false], ['texStorage3D', true]]) { const o = G[n]; G[n] = function (t, l, f, w, h, d) { const [k, b] = px(f); add(bound.get(this)?.[t], mips(w, h, three ? d : t === 0x8513 ? 6 : 1, l, k, b), `${w}x${h}x${three ? d : 1} 0x${f.toString(16)}`); return o.apply(this, arguments); }; }
    G.deleteTexture = function (x) { if (live.delete(x)) T.freed++; return del.call(this, x); };
  }
  const D = globalThis.GPUDevice?.prototype;
  if (D) {
    const ct = D.createTexture, ds = GPUTexture.prototype.destroy;
    D.createTexture = function (o) { const t = ct.call(this, o), s = o.size, [w, h, d] = Array.isArray(s) ? [s[0], s[1] ?? 1, s[2] ?? 1] : [s.width, s.height ?? 1, s.depthOrArrayLayers ?? 1], f = o.format;
      const [k, b] = /^bc1|^bc4|etc2-rgb8unorm/.test(f) ? [4, 8] : /^bc|^astc|^etc2/.test(f) ? [4, 16] : [1, /rgba16/.test(f) ? 8 : /rgba32/.test(f) ? 16 : /^r8/.test(f) ? 1 : /^(rg8|r16)/.test(f) ? 2 : 4];
      add(t, mips(w, h, d, o.mipLevelCount ?? 1, k, b) * (o.sampleCount ?? 1), `${w}x${h}x${d} ${f} ${o.label ?? ''}`); return t; };
    GPUTexture.prototype.destroy = function () { if (live.delete(this)) T.freed++; return ds.call(this); };
  }
})();
