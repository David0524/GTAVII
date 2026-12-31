/**
 * What is the work in the long frames of a walk? Real-time walk at 1.5 m/s on tools/timing/pair.ts's stretches (GL draws dropped), one page, a CPU profile
 * and the GC events of each stretch. A frame callback over --over ms (100) is a stall. For each function: its time (with all it calls) in an average stall
 * and in an average ordinary callback of the same stretch; the difference is what makes the stall. Every stall also gets its own largest differences.
 *   npx tsx tools/perf/stalls.ts --dist=<unminified dist> --out=perf-out/<name> [--quality=high] [--stretches=0,1,3] [--rounds=2] [--sec=20] [--qs=] [--webgpu]
 * It also logs every shader build (three's getNodeBuilderState: graph to source, main thread) with the material, the object and whether the very same source or key was built
 * before: `again` is work done twice. Round 2 walks the same streets again. Software rendering: shares, not real-hardware times.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import { FRONTS } from './frontsready';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const DIST = path.resolve(arg('dist', 'dist-perf')), OUT = path.resolve(arg('out', 'perf-out/stalls')), Q = arg('quality', 'high'), OVER = +arg('over', '100'), SEC = +arg('sec', '20'), ROUNDS = +arg('rounds', '2'), ST = arg('stretches', '0,1,3').split(',').map(Number), PACE = 1.5;
fs.mkdirSync(OUT, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`; await loadTerrain(`${base}/data/terrain.bin`);
const t0 = Date.now(), say = (m: string) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s] ${m}`);
// pair.ts's route and stretches
const ROUTE: [number, number][] = [[-140, -42], [-60, -42], [-29, -42], [11, -48], [28, -60], [62, -92], [40, -110], [-8, -67], [-29, -70], [-29, -140]], LEN = ROUTE.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - ROUTE[i][0], b[1] - ROUTE[i][1]), 0);
const along = (m: number) => { let i = 0, left = Math.max(0, Math.min(m, LEN - 0.01)); for (;;) { const a = ROUTE[i], b = ROUTE[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left < d) { const f = left / d, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; return [x, +(1.85 + heightAt(x, z)).toFixed(2), z, +(-Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI).toFixed(1), 2]; } left -= d; i++; } };

const GPU = process.argv.includes('--webgpu');
const browser = await chromium.launch({ args: [...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(900_000);
if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); // first: this container cannot back a WebGPU canvas, and without the stand-in the game falls back to WebGL2
await page.addInitScript(() => { const g = globalThis as any; g.__name = (f: unknown) => f; Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  g.__cb = []; const raf = g.requestAnimationFrame.bind(g); g.requestAnimationFrame = (f: FrameRequestCallback) => raf((t: number) => { const a = performance.now(); try { f(t); } finally { const b = performance.now(); if (g.__rec) g.__cb.push([a, b]); } });
  if (g.GPUQueue) { const o = g.GPUQueue.prototype.submit; g.GPUQueue.prototype.submit = function (c: unknown) { return g.__drop ? undefined : o.call(this, c); }; }
  const G = WebGL2RenderingContext.prototype as any; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = G[m]; G[m] = function (...a: unknown[]) { return g.__drop ? undefined : o.apply(this, a); }; } });
type TE = { name: string; ph: string; ts: number; dur?: number; pid: number; tid: number; id?: string; args?: any };
const B = await browser.newBrowserCDPSession();
const traced = async (run: () => Promise<void>): Promise<TE[]> => {
  await B.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { recordMode: 'recordUntilFull', traceBufferSizeInKb: 800_000, includedCategories: ['disabled-by-default-v8.cpu_profiler', 'v8', 'devtools.timeline', 'blink.user_timing', '__metadata'], excludedCategories: ['*'] } } as never);
  await run(); const done = new Promise<{ stream: string }>((r) => B.once('Tracing.tracingComplete' as never, r as never)); await B.send('Tracing.end'); const { stream } = await done, parts: Buffer[] = [];
  for (;;) { const c = await B.send('IO.read' as never, { handle: stream, size: 8_000_000 } as never) as { data: string; eof: boolean; base64Encoded?: boolean }; parts.push(Buffer.from(c.data, c.base64Encoded ? 'base64' : 'utf8')); if (c.eof) break; } const all = Buffer.concat(parts);
  fs.writeFileSync(path.join(OUT, 'last-trace.json'), all); return JSON.parse(all.toString()).traceEvents;
};
type Cb = { ms: number; at: number; f: Map<string, number>; self: Map<string, number>; gc: number; gcs: string[] };
/** each frame callback with the time of every function in it (once a sample, so recursion does not count twice) */
const reduce = (T: TE[], cbs: [number, number][], markNow: number): Cb[] => {
  const mark = T.find((e) => e.name === 'stalls0')!, off = mark.ts / 1000 - markNow, pid = mark.pid; // trace ms = page ms + off
  const nodes = new Map<string, { name: string; parent: string | null }>(), S: { t: number; node: string }[] = [];
  const main = T.find((e) => e.pid === pid && e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain')?.tid ?? mark.tid, start = T.filter((e) => e.name === 'Profile' && e.pid === pid && e.tid === main);
  for (const p of start) { let t = p.args.data.startTime; for (const c of T.filter((e) => e.name === 'ProfileChunk' && e.pid === pid && e.id === p.id).sort((a, b) => a.ts - b.ts)) { const d = c.args.data, cp = d.cpuProfile ?? {};
    for (const n of cp.nodes ?? []) nodes.set(`${p.id}/${n.id}`, { name: `${n.callFrame.functionName || '(anonymous)'}${n.callFrame.url ? `:${(n.callFrame.lineNumber ?? 0) + 1}` : ''}`, parent: n.parent === undefined ? null : `${p.id}/${n.parent}` });
    (cp.samples ?? []).forEach((s: number, i: number) => { t += d.timeDeltas[i]; S.push({ t: t / 1000 - off, node: `${p.id}/${s}` }); }); } }
  S.sort((a, b) => a.t - b.t); const gc = T.filter((e) => e.pid === pid && e.tid === main && e.ph === 'X' && /^(MinorGC|MajorGC)$/.test(e.name)).map((e) => ({ t: e.ts / 1000 - off, d: (e.dur ?? 0) / 1000, n: e.name }));
  let i = 0; return cbs.map(([a, b]) => { const f = new Map<string, number>(), self = new Map<string, number>(); while (i < S.length && S[i].t < a) i++;
    for (let k = i; k < S.length && S[k].t < b; k++) { const dt = Math.min(S[k + 1]?.t ?? b, b) - S[k].t, seen = new Set<string>(); let n: string | null = S[k].node; self.set(nodes.get(n)?.name ?? '?', (self.get(nodes.get(n)?.name ?? '?') ?? 0) + dt); while (n) { const x = nodes.get(n); if (!x) break; if (!seen.has(x.name)) { seen.add(x.name); f.set(x.name, (f.get(x.name) ?? 0) + dt); } n = x.parent; } }
    const g = gc.filter((x) => x.t >= a && x.t < b); return { ms: b - a, at: a, f, self, gc: g.reduce((s, x) => s + x.d, 0), gcs: g.map((x) => `${x.n} ${x.d.toFixed(0)}`) }; });
};
const mean = (L: Cb[], k: 'f' | 'self') => { const m = new Map<string, number>(); for (const c of L) for (const [n, v] of c[k]) m.set(n, (m.get(n) ?? 0) + v / L.length); return m; };
const res: unknown[] = [];
const [x, y, z, yaw, p] = along(LEN * 0.3 / 4);
await page.goto(`${base}/?${GPU ? '' : 'webgl=1&'}quality=${Q}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0${process.argv.includes('--nowarm') ? '&warm=0' : ''}&timescale=0&time=13:00&cam=${[x, y, z, yaw, p].join(',')}${arg('qs', '') ? '&' + arg('qs', '') : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
await page.evaluate(() => { const g = window as any, T = g.__T74, N = T.renderer._nodes, orig = N.getForRender, codes = new Map<string, any>(), keys = new Set<unknown>(), log: any[] = (g.__builds = []); for (const [k, v] of N.nodeBuilderCache) { keys.add(k); codes.set(`${v.vertexShader}\u0000${v.fragmentShader}`, 'built before the log began'); }
  N.getForRender = function (ro: any, y?: unknown) { const had = N.get(ro).nodeBuilderState !== undefined, key = had ? 0 : N.getForRenderCacheKey(ro), cached = had || N.nodeBuilderCache.has(key); if (cached) return orig.call(this, ro, y);
    const t = performance.now(), out = orig.call(this, ro, y), ms = performance.now() - t, m = ro.material, src = m?.isShadowPassMaterial ? T.renderer._currentSourceMaterial : null, names: string[] = []; for (let p = ro.object; p; p = p.parent) if (p.name) names.unshift(p.name);
    const code = `${out.vertexShader}\u0000${out.fragmentShader}`, first = codes.get(code), what = `${src ? '[shadow] ' + (src.name || src.type) : m?.name || m?.type} @ ${names.slice(0, 3).join('/') || ro.object?.type}`;
    log.push({ t, ms, what, sameKey: keys.has(key), sameCode: first ? first : null, single: !N.nodeBuilderCache.has(key), attrs: Object.keys(ro.geometry?.attributes ?? {}).sort().join('+'), len: code.length }); keys.add(key); if (!first) codes.set(code, what); return out; }; });
await page.evaluate('window.__drop = true'); { // until nothing new was built for 10 s (the game's own preparation, on unless --nowarm), 4 minutes at most
  let n = -1, still = Date.now(); const end = Date.now() + 240_000; await new Promise((r) => setTimeout(r, 45_000)); while (Date.now() < end && Date.now() - still < 10_000) { const k = await page.evaluate('window.__builds.length') as number; if (k !== n) { n = k; still = Date.now(); } await new Promise((r) => setTimeout(r, 1000)); }
  const b = await page.evaluate(() => { const l = (window as any).__builds.splice(0); return [l.length, l.filter((x: any) => !x.sameCode).length]; }); say(`before the walk: ${b[0]} builds logged, ${b[1]} of them first ones; settled ${Date.now() < end}`); }
say('loaded, interiors ' + await page.evaluate('!!window.__T74.interiors') + ', backend ' + await page.evaluate('String(window.__T74.backend)'));
if (GPU && await page.evaluate('window.__T74.backend') !== 'webgpu') { say('VOID: WebGPU was asked for, the page runs on something else'); process.exit(1); }
for (let round = 1; round <= ROUNDS; round++) for (const st of ST) {
  const from = LEN * (st + 0.3) / 4, P = Array.from({ length: Math.ceil(PACE * SEC / 0.1) + 1 }, (_, i) => along(from + i * 0.1));
  await page.evaluate((q) => (window as any).__T74.setCamera(...q), P[0]); for (let n = 0, end = Date.now() + 180_000; n < 3 && Date.now() < end;) { n = (await page.evaluate(FRONTS) as { ready: boolean }).ready ? n + 1 : 0; await new Promise((r) => setTimeout(r, 700)); }
  let got = { cbs: [] as [number, number][], mark: 0 };
  const T = await traced(async () => { await new Promise((r) => setTimeout(r, 1500)); got = await page.evaluate(async ({ P, pace, sec }) => { const g = window as any, T = g.__T74; g.__cb.length = 0; g.__rec = true; const mark = performance.mark('stalls0').startTime, t = performance.now();
    while (performance.now() - t < sec * 1000) { T.setCamera(...P[Math.min(P.length - 1, Math.floor((performance.now() - t) / 1000 * pace / 0.1))]); await new Promise((r) => setTimeout(r, 15)); } g.__rec = false; return { cbs: g.__cb.slice(), mark }; }, { P, pace: PACE, sec: SEC }); });
  const C = reduce(T, got.cbs, got.mark).filter((c) => c.ms > 5), stall = C.filter((c) => c.ms > OVER), rest = C.filter((c) => c.ms <= OVER).sort((a, b) => a.ms - b.ms), mid = rest.slice(Math.floor(rest.length * 0.25), Math.ceil(rest.length * 0.75));
  const m0 = mean(mid, 'f'), diff = (L: Cb[], k: 'f' | 'self', base: Map<string, number>, n: number) => [...mean(L, k)].map(([f, v]) => [f, v, base.get(f) ?? 0] as const).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2])).slice(0, n);
  say(`\n== round ${round} stretch ${st}: ${C.length} callbacks, middle ${mid.length ? mid[mid.length >> 1].ms.toFixed(0) : '-'} ms, ${stall.length} over ${OVER} ms, longest ${Math.max(0, ...C.map((c) => c.ms)).toFixed(0)}, GC ${C.reduce((a, c) => a + c.gc, 0).toFixed(0)} ms in all, ${stall.reduce((a, c) => a + c.gc, 0).toFixed(0)} in the stalls`);
  if (stall.length && mid.length) {
    console.log('  in an average stall / in an ordinary callback, ms, with all it calls'); for (const [f, a, b] of diff(stall, 'f', m0, 45)) console.log(`   ${a.toFixed(1).padStart(7)} ${b.toFixed(1).padStart(7)}  ${f}`);
    console.log('  itself only'); for (const [f, a, b] of diff(stall, 'self', mean(mid, 'self'), 18)) console.log(`   ${a.toFixed(1).padStart(7)} ${b.toFixed(1).padStart(7)}  ${f}`);
  }
  { const L = (await page.evaluate(() => { const g = window as any, l = g.__builds.splice(0); return { l, kept: g.__T74.kept?.size, reused: g.__T74.kept?.reused, cache: g.__T74.renderer._nodes.nodeBuilderCache.size }; })) as { l: { t: number; ms: number; what: string; sameKey: boolean; sameCode: string | null; single: boolean; attrs: string }[]; kept: number; reused: number; cache: number }, sum = (l: { ms: number }[]) => l.reduce((a, b) => a + b.ms, 0).toFixed(0);
    const again = L.l.filter((b) => b.sameCode), inStall = L.l.filter((b) => stall.some((c) => b.t >= c.at && b.t < c.at + c.ms)), by = new Map<string, { n: number; ms: number; again: number; key: number; single: number }>(); for (const b of L.l) { const k = b.what.replace(/\d+/g, '#'), e = by.get(k) ?? { n: 0, ms: 0, again: 0, key: 0, single: 0 }; e.n++; e.ms += b.ms; if (b.sameCode) e.again++; if (b.sameKey) e.key++; if (b.single) e.single++; by.set(k, e); }
    console.log(`  shader builds since the last stretch: ${L.l.length} in ${sum(L.l)} ms; same source as an earlier one ${again.length} (${sum(again)} ms), same key ${L.l.filter((b) => b.sameKey).length}, never cached ${L.l.filter((b) => b.single).length}; ${inStall.length} (${sum(inStall)} ms) in the stalls. Cache ${L.cache}, unused and kept ${L.kept}, taken up again ${L.reused}`);
    for (const [k, e] of [...by].sort((a, b) => b[1].ms - a[1].ms).slice(0, 24)) console.log(`   ${e.ms.toFixed(0).padStart(6)} ms ${String(e.n).padStart(3)} builds, ${e.again} same source, ${e.key} same key, ${e.single} uncached  ${k}`); (globalThis as any).__b = L.l; }
  res.push({ round, st, builds: (globalThis as any).__b, ordinary: [...m0], callbacks: C.map((c) => ({ ms: +c.ms.toFixed(1), at: +c.at.toFixed(0), gc: +c.gc.toFixed(1), gcs: c.gcs, ...(c.ms > OVER ? { f: [...c.f].filter((e) => e[1] > 3).map((e) => [e[0], +e[1].toFixed(1)]) } : {}) })) }); fs.writeFileSync(path.join(OUT, 'stalls.json'), JSON.stringify(res));
}
{ // what is held at the end, after garbage collection
  const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.enable'); for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage') as { usedSize: number; backingStorageSize?: number };
  const g = await page.evaluate(() => { const T = (window as any).__T74, N = T.renderer._nodes; let text = 0; for (const s of N.nodeBuilderCache.values()) text += (s.vertexShader?.length ?? 0) + (s.fragmentShader?.length ?? 0); return { graphs: N.nodeBuilderCache.size, unusedKept: T.kept?.size, reused: T.kept?.reused, sourceMB: +(text / 1048576).toFixed(1), programs: T.renderer.info.programs?.length ?? null, pedsNear: T.scene.getObjectByName('crowd')?.children.filter((c: any) => c.name.startsWith('character:')).length }; });
  say('at the end: JS heap ' + (h.usedSize / 1048576).toFixed(1) + ' MB, arrays ' + ((h.backingStorageSize ?? 0) / 1048576).toFixed(0) + ' MB, ' + JSON.stringify(g)); }
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 10_000))]); process.exit(0);
