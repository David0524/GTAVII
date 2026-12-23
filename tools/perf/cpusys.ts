/**
 * Main-thread CPU per frame by system and function, from profiles.json.gz of run.ts runs (sampling profiler, so it sees
 * JS only; (program)/(idle)/GC and native GL calls are listed apart). Self time goes to the leaf function; the system is
 * the nearest src/ caller outside main.ts and the render hooks.
 *   npx tsx tools/perf/cpusys.ts <distA> <runA1,runA2> <distB> <runB1,runB2> [phases=dialogue,walk]
 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { SourceMapConsumer } from 'source-map-js';
const [,, dA, rA, dB, rB, phs = 'dialogue,walk'] = process.argv;
const NATIVE = new Set('getProgramParameter,bufferSubData,bufferData,texSubImage2D,texSubImage3D,texStorage2D,drawElements,drawArrays,drawElementsInstanced,drawArraysInstanced,uniform1i,uniformMatrix4fv,bindBufferBase,bindTexture,bindBuffer,bindVertexArray,useProgram,activeTexture,getUniformBlockIndex,compressedTexSubImage2D,bindFramebuffer,clear,linkProgram,shaderSource,compileShader,createShader,blitFramebuffer,enable,disable,vertexAttribPointer,getUniformLocation,compressedTexSubImage3D,generateMipmap,copyTexSubImage2D,invalidateFramebuffer,drawBuffers,colorMask,depthMask,depthFunc,cullFace,viewport,scissor,fenceSync,getSyncParameter,clientWaitSync,readPixels,checkFramebufferStatus'.split(','));
type Out = { frames: number; loop: number; sys: Map<string, number>; fn: Map<string, number>; apart: Map<string, number>; counts: Record<string, number> };
function load(run: string, dist: string): Out {
  const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(`perf-out/${run}/profiles.json.gz`)).toString()), d = JSON.parse(fs.readFileSync(`perf-out/${run}/probe.json`, 'utf8'));
  const maps: Record<string, any> = {}, cache = new Map<string, [string, string]>();
  const loc = (cf: any): [string, string] => { const k = `${cf.url}:${cf.lineNumber}:${cf.columnNumber}:${cf.functionName}`; let v = cache.get(k); if (v) return v; const b = cf.url.split('/').pop(); let file = b || '(native)', line = '';
    if (b) { const f = `${dist}/assets/${b}.map`; if (!(b in maps)) maps[b] = fs.existsSync(f) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) : null; const o = maps[b]?.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber }); if (o?.source) { file = o.source.replace(/^.*?(?=(src|node_modules)\/)/, '').replace(/^node_modules\/three\/build\/.*/, 'three').replace(/^node_modules\/three\/.*/, 'three-addons'); line = ''; } }
    v = [`${cf.functionName || '(anon)'}`, file]; cache.set(k, v); return v; };
  const out: Out = { frames: 0, loop: 0, sys: new Map(), fn: new Map(), apart: new Map(), counts: {} }; const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
  const at: Record<string, number> = {}; for (const x of d.phaseAt) at[d.phases[x[0]]] = x[1]; const ord: string[] = d.phases;
  const loops: number[] = [];
  for (const ph of phs.split(',')) {
    const p = P[ph]; if (!p) continue; const a = at[ph], b = at[ord[ord.indexOf(ph) + 1]] ?? Infinity;
    const F = d.frames.filter((f: number[]) => f[0] >= a && f[0] < b); out.frames += F.length; for (const f of F) if (f[2] >= 0) loops.push(f[2]);
    for (const f of F) { const s = d.sections[f[4]]; if (s) for (const [k, v] of Object.entries(s)) if (k.startsWith('(crowd.') || k.startsWith('(sim') || !k.startsWith('(')) (out.counts[k] = (out.counts[k] ?? 0) + (v as number)); }
    const by = new Map<number, any>(p.nodes.map((x: any) => [x.id, x])), par = new Map<number, number>(); for (const x of p.nodes) for (const c of x.children ?? []) par.set(c, x.id);
    const kind = new Map<number, [number, string, string]>();
    const classify = (id: number): [number, string, string] => { let r = kind.get(id); if (r) return r; const n = by.get(id), cf = n.callFrame; const [fnn, file] = loc(cf);
      let sysn = 'other', inLoop = false, first = '';
      for (let i: number | undefined = id; i != null; i = par.get(i)) { const [f2, fl] = loc(by.get(i).callFrame); if (fl.startsWith('src/main.ts') || fl.startsWith('src/engine/FrameGuard')) inLoop = true; if (!first && fl.startsWith('src/') && !/^src\/(main\.ts|engine\/FrameGuard|render\/(vertexBuffers|shadowDepthOnly|asyncLinks|PostFX|nodeBuildStats|CachedCSM))/.test(fl)) first = fl; void f2; }
      if (first) { const q = first.split('/'); sysn = q.length > 2 ? q[1] : first; if (/crowd\//.test(first)) sysn = 'crowd'; if (sysn === 'render') sysn = 'render:' + q.slice(2).join('/'); }
      else if (inLoop) sysn = file.startsWith('three') || file.startsWith('src/render') ? `three render (${/project|intersects|frustum/i.test(fnn) ? 'culling' : /shadow/i.test(fnn) ? 'shadow' : /updateMatrix|multiplyMatrices|compose/.test(fnn) ? 'matrices' : /uniform|binding|updateBefore|updateForRender|getValue|update$|updateByType|setValue|get value|nodes?/i.test(fnn) ? 'uniforms/nodes' : /build|setup|generate|getHash|analyze|traverse/i.test(fnn) ? 'node build' : 'other'})` : 'main loop';
      const special = /^\((program|idle|garbage collector|root)\)$/.test(fnn) || (file === '(native)' && NATIVE.has(fnn)) || file.startsWith('probe') || (!file.startsWith('src') && !file.startsWith('three') && NATIVE.has(fnn.replace(/^GP\.|^P\.|^WebGL2RenderingContext\./, '')));
      r = [special ? 0 : 1, special ? (file.startsWith('probe') ? 'probe' : NATIVE.has(fnn) ? 'GL calls' : fnn) : sysn, `${fnn} @ ${file}`]; kind.set(id, r); return r; };
    for (let i = 0; i < p.samples.length; i++) { const dt = p.timeDeltas[i] / 1000; const [js, s, f] = classify(p.samples[i]); if (js) { add(out.sys, s, dt); add(out.fn, `${s} :: ${f}`, dt); } else add(out.apart, s, dt); }
  }
  for (const m of [out.sys, out.fn, out.apart]) for (const [k, v] of m) m.set(k, v / out.frames); for (const k in out.counts) out.counts[k] /= out.frames;
  loops.sort((x, y) => x - y); out.loop = loops[loops.length >> 1]; return out;
}
const A = rA.split(',').map((r) => load(r, dA)), B = rB.split(',').map((r) => load(r, dB));
const mean = (o: Out[], g: (x: Out) => number) => o.reduce((a, x) => a + g(x), 0) / o.length, each = (o: Out[], g: (x: Out) => number) => o.map((x) => g(x).toFixed(1)).join(', ');
console.log(`frames ${A.map((x) => x.frames)} vs ${B.map((x) => x.frames)}; loop CPU median ms ${each(A, (x) => x.loop)} vs ${each(B, (x) => x.loop)}`);
const tot = (x: Out) => [...x.sys.values()].reduce((a, b) => a + b, 0); console.log(`JS self ms/frame: ${each(A, tot)} vs ${each(B, tot)}`);
const tab = (t: string, g: (x: Out) => Map<string, number>, n: number, min = 0) => { const K = new Set([...A, ...B].flatMap((x) => [...g(x).keys()])); const R = [...K].map((k) => [k, mean(A, (x) => g(x).get(k) ?? 0), mean(B, (x) => g(x).get(k) ?? 0)] as [string, number, number]).filter((r) => Math.max(r[1], r[2]) >= min).sort((p, q) => (q[2] - q[1]) - (p[2] - p[1])); console.log(`\n## ${t} (ms/frame: old | new | growth)`); for (const [k, a, b] of n ? R.slice(0, n) : R) console.log(`${each(A, (x) => g(x).get(k) ?? 0).padStart(12)} | ${each(B, (x) => g(x).get(k) ?? 0).padStart(12)} | ${(b - a >= 0 ? '+' : '') + (b - a).toFixed(2)}  ${k}`); };
tab('by system', (x) => x.sys, 0, 0.3); tab('functions by growth', (x) => x.fn, 25); tab('apart (not JS)', (x) => x.apart, 0, 0.3);
console.log('\n## sections and counts per frame'); for (const k of new Set([...A, ...B].flatMap((x) => Object.keys(x.counts)))) console.log(`${each(A, (x) => x.counts[k] ?? 0).padStart(16)} | ${each(B, (x) => x.counts[k] ?? 0).padStart(16)}  ${k}`);
