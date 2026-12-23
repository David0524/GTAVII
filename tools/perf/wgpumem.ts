/**
 * Where the GPU process's memory goes on WebGPU. One page, timed segments, memory sampled every 5 s:
 *   stand     fixed view up 5th Ave, sim on
 *   wait      the same, but each frame waits until the GPU has finished all but the last one (wgpuProbe.js, W.wait)
 *   nocrowd   the same view with the crowd hidden
 *   move      the camera travels up and down 5th Ave, so streaming works
 *   trip      1 km north and back at 3 m/s (667 s), then stays at the start: do distant chunks give their buffers back?
 *   move+wait both
 * A backlog of unfinished GPU work grows memory in stand and not in wait. A leak grows it in both.
 *   npx tsx tools/perf/wgpumem.ts --quality=high --dist=<dist> --out=perf-out/<name> [--segs=stand,wait,stand,nocrowd,move] [--sec=120] [--qs=post=0]
 *   --control: a plain three.js scene instead of the game (tools/perf/wgpuControl.ts), same probe and segments (stand, wait)
 */
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import http from 'node:http';
import { build } from 'esbuild';
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const CONTROL = process.argv.includes('--control'), DIST = arg('dist', 'dist-perf'), QUALITY = arg('quality', 'high'), QS = arg('qs', ''), SEC = +arg('sec', '120'), MAXGB = +arg('maxgb', '11');
const SEGS = arg('segs', CONTROL ? 'stand,wait,stand' : 'stand,wait,stand,nocrowd,move').split(','), OUT = path.resolve(ROOT, arg('out', 'perf-out/wgpumem'));
const [W, H] = arg('size', '960x540').split('x').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const t00 = Date.now(), prog = (m: string) => console.log(`[${((Date.now() - t00) / 1000).toFixed(0).padStart(4)} s] ${m}`);
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
let stop = () => {};
if (CONTROL) {
  const js = (await build({ entryPoints: [path.join(import.meta.dirname, 'wgpuControl.ts')], bundle: true, format: 'esm', write: false, target: 'esnext' })).outputFiles[0].text;
  const srv = http.createServer((q, r) => { const isJs = q.url!.startsWith('/c.js'); r.setHeader('content-type', isJs ? 'text/javascript' : 'text/html'); r.end(isJs ? js : '<!doctype html><body style="margin:0"><script type=module src=/c.js></script>'); }).listen(PORT); stop = () => srv.close();
} else {
  const server = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
  stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } }; process.on('exit', stop);
  for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
}
const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.addInitScript('globalThis.__name = (f) => f;');
// --bc-only: hide ETC2 and ASTC, as nearly every desktop card does, so the loader has to use BC (or plain pixels)
if (process.argv.includes('--bc-only')) await page.addInitScript(() => { const P = (globalThis as any).GPUSupportedFeatures.prototype, h = P.has, no = (f: string) => /etc2|astc/.test(f); P.has = function (f: string) { return !no(f) && h.call(this, f); }; for (const m of ['values', 'keys', Symbol.iterator]) { const o = P[m]; P[m] = function* () { for (const f of o.call(this)) if (!no(f)) yield f; }; } });
await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
await page.addInitScript(() => {
  const g = globalThis as any, M = (g.__mem = { frames: 0, submits: 0, done: 0, live: {} as Record<string, [number, number]>, dev: null as any });
  const bump = (k: string, n: number, mb: number) => { const e = (M.live[k] ??= [0, 0]); e[0] += n; e[1] += mb; };
  // live objects by kind and label, digits dropped; an object leaves on destroy() or when it is garbage collected
  const gone = new WeakSet(), fin = new FinalizationRegistry((h: any) => { if (!h.x) { h.x = 1; bump(h.k, -1, -h.mb); } }), held = new WeakMap();
  const track = (P: any, m: string, kind: string, size: (d: any) => number) => { const o = P[m]; if (!o) return; P[m] = function (d: any) { const r = o.call(this, d), h = { k: `${kind}:${String(d?.label ?? '').replace(/\d+/g, '#').slice(0, 60)}`, mb: size(d) / 1048576, x: 0 }; if (kind !== 'encoder') M.dev ??= this; bump(h.k, 1, h.mb); held.set(r, h); fin.register(r, h); return r; }; };
  const D = (g.GPUDevice as any).prototype;
  track(D, 'createBuffer', 'buffer', (d) => d.size); track(D, 'createTexture', 'texture', () => 0); track(D, 'createBindGroup', 'bindGroup', () => 0); track(D, 'createCommandEncoder', 'encoder', () => 0); track(D, 'createQuerySet', 'querySet', () => 0); track(D, 'createShaderModule', 'shader', () => 0); track(D, 'createRenderPipeline', 'pipeline', () => 0);
  for (const T of ['GPUBuffer', 'GPUTexture', 'GPUQuerySet']) { const P = g[T].prototype, o = P.destroy; P.destroy = function () { const h = held.get(this); if (h && !h.x && !gone.has(this)) { h.x = 1; bump(h.k, -1, -h.mb); } return o.call(this); }; }
  const Q = g.GPUQueue.prototype, sub = Q.submit; Q.submit = function (c: any) { M.submits++; return sub.call(this, c); };
  // how far behind the GPU is: every second, ask to be told when everything submitted so far has finished
  (M as any).lag = null; (M as any).asked = []; setInterval(() => { if (!M.dev) return; const n = M.submits, t = performance.now(), a = [n, t]; (M as any).asked.push(a); M.dev.queue.onSubmittedWorkDone().then(() => { M.done = Math.max(M.done, n); (M as any).lag = performance.now() - t; (M as any).asked = (M as any).asked.filter((x: any) => x !== a); }); }, 1000);
  const raf = g.requestAnimationFrame.bind(g);
  const count = () => { M.frames++; raf(count); }; raf(count);
});
page.on('console', (m) => { if (/\[wgpu\]|PAGEERR/.test(m.text())) prog(m.text().slice(0, 260)); }); page.on('pageerror', (e) => prog('PAGEERROR ' + String(e).slice(0, 200)));
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A, sec = 120) => { let t: NodeJS.Timeout; return Promise.race([page.evaluate(fn as never, a as never) as Promise<T>, new Promise<T>((_, no) => { t = setTimeout(() => no(new Error(`no answer in ${sec} s`)), sec * 1000); })]).finally(() => clearTimeout(t)); };
const rss = () => { const r: Record<string, number> = {}; for (const l of execSync('ps -eo rss=,args= | grep chrome-headless-shell | grep -v grep', { encoding: 'utf8' }).trim().split('\n')) { const m = l.trim().match(/^(\d+)\s+(.*)$/); if (!m) continue; const ty = m[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser'; r[ty] = Math.round((r[ty] ?? 0) + +m[1] / 1024); } return r; };
type S = { t: number; seg: string; gpu: number; page: number; browser: number; frames: number; submits: number; behind: number; oldest: number; lag: number | null; drawn: number | null; writeN: number; buf: number; bufMB: number; tex: number; texMB: number; geoms: number | null; z: number | null };
const samples: S[] = [], meta: Record<string, unknown> = { control: CONTROL, quality: QUALITY, qs: QS, dist: DIST, segs: SEGS, sec: SEC, size: [W, H] };
const sample = async (seg: string) => { const r = rss(), s = await ev(() => { const g = window as any, M = g.__mem, T = g.__wgpu.totalsNow(); return { frames: M.frames, submits: M.submits, behind: M.submits - M.done, oldest: M.asked.length ? Math.round(performance.now() - M.asked[0][1]) : 0, lag: M.lag && Math.round(M.lag), drawn: g.__T74?.drawnFrames ?? g.__drawn ?? null, writeN: T.writeN, buf: T.buf - T.bufX, bufMB: Math.round(T.bufMB), tex: T.tex - T.texX, texMB: Math.round(T.texMB), geoms: g.__T74?.renderer.info.memory.geometries ?? null, z: g.__T74 ? Math.round(g.__T74.camera.position.z) : null }; });
  samples.push({ t: Math.round((Date.now() - t00) / 1000), seg, gpu: r['gpu-process'] ?? 0, page: r.renderer ?? 0, browser: r.browser ?? 0, ...s }); return samples[samples.length - 1]; };
const live = () => ev(() => ({ ...(window as any).__mem.live })) as Promise<Record<string, [number, number]>>;
const slope = (z: S[]) => { const n = z.length, mx = z.reduce((a, s) => a + s.t, 0) / n, my = z.reduce((a, s) => a + s.gpu, 0) / n; return 60 * z.reduce((a, s) => a + (s.t - mx) * (s.gpu - my), 0) / z.reduce((a, s) => a + (s.t - mx) ** 2, 0); };
try {
  await page.goto(CONTROL ? `http://localhost:${PORT}/?${QS}` : `http://localhost:${PORT}/?quality=${QUALITY}&seed=1974&time=14:00&timescale=0&autoq=0&adaptive=0&hud=0&sound=0&cam=-1.7,1.75,-16.5,-5,-4${QS ? '&' + QS : ''}`, { waitUntil: 'domcontentloaded' });
  if (CONTROL) await page.waitForFunction(() => (window as any).__drawn > 5, undefined, { timeout: 300_000 });
  else { await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 }); await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]), undefined, 200); }
  await page.waitForTimeout(CONTROL ? 5000 : 45_000);
  prog('ready ' + JSON.stringify(await sample('ready')));
  const rows: unknown[] = []; meta.rows = rows; let over = false;
  for (const [i, seg] of SEGS.entries()) {
    meta[`hid${i}`] = await ev((seg: string) => { const g = window as any, T = g.__T74; g.__wgpu.wait = seg.includes('wait'); const names: string[] = []; if (T) for (const c of T.scene.children) if (/crowd|ped/i.test(c.name)) { names.push(c.name); if (seg === 'nocrowd') { c.__v ??= c.visible; c.visible = false; } else if (c.__v !== undefined) { c.visible = c.__v; delete c.__v; } }
      clearInterval(g.__mv); if (seg.includes('move') && T) { const t0 = performance.now(); g.__mv = setInterval(() => { const s = (performance.now() - t0) / 1000 * 3, z = -16.5 - (s % 400 < 200 ? s % 400 : 400 - s % 400); T.setCamera(-1.7, 1.75, z, -5, -4); }, 200); }
      if (seg.includes('trip') && T) { const t0 = performance.now(); g.__mv = setInterval(() => { const s = (performance.now() - t0) / 1000 * 3, z = -16.5 - Math.max(0, s < 1000 ? s : 2000 - s); T.setCamera(-1.7, 1.75, z, -5, -4); }, 200); } return names; }, seg);
    const l0 = await live(), a = samples.length; const end = Date.now() + SEC * 1000;
    while (Date.now() < end) { await page.waitForTimeout(5000); const s = await sample(seg); if (s.gpu > MAXGB * 1024) { over = true; prog(`GPU process over ${MAXGB} GB: stopping`); break; } }
    const l1 = await live(), z = samples.slice(a), grown = Object.entries(l1).map(([k, v]) => [k, v[0] - (l0[k]?.[0] ?? 0), +(v[1] - (l0[k]?.[1] ?? 0)).toFixed(1)] as [string, number, number]).filter((x) => x[1] || x[2]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 12);
    const f = z[0], e = z[z.length - 1], row = { i, seg, gpuFrom: f.gpu, gpuTo: e.gpu, mbPerMin: Math.round(slope(z)), page: [f.page, e.page], drawnPerSec: e.drawn !== null ? +((e.drawn - f.drawn!) / (e.t - f.t)).toFixed(2) : null, submitsPerSec: +((e.submits - f.submits) / (e.t - f.t)).toFixed(0), writesPerSec: Math.round((e.writeN - f.writeN) / (e.t - f.t)), submitsBehind: [f.behind, e.behind], oldestUnfinishedMs: [f.oldest, e.oldest], lagMs: [f.lag, e.lag], buffers: [f.buf, e.buf], bufMB: [f.bufMB, e.bufMB], textures: [f.tex, e.tex], texMB: [f.texMB, e.texMB], grown };
    rows.push(row); prog(JSON.stringify(row)); if (over) break;
  }
  meta.live = Object.fromEntries(Object.entries(await live()).filter((x) => x[1][0]).sort((a, b) => b[1][0] - a[1][0]).slice(0, 80));
  { const g0 = await ev(() => { const g = window as any; return { p: { ...g.__wgpu.passBy }, n: g.__T74?.drawnFrames ?? g.__drawn ?? 0, s: g.__mem.submits }; }) as any; await page.waitForTimeout(+arg('passsec', '60') * 1000); const g1 = await ev(() => { const g = window as any; return { p: { ...g.__wgpu.passBy }, n: g.__T74?.drawnFrames ?? g.__drawn ?? 0, s: g.__mem.submits, tex: g.__wgpu.texByFormat }; }) as any, n = Math.max(1, g1.n - g0.n);
    meta.passes = Object.entries(g1.p).map(([k, v]) => [k, +(((v as number) - (g0.p[k] ?? 0)) / n).toFixed(2)]).filter((x) => x[1]).sort((a, b) => (b[1] as number) - (a[1] as number)); meta.texByFormat = g1.tex; prog(`per frame over ${n} frames: submits ${((g1.s - g0.s) / n).toFixed(1)}, passes ${JSON.stringify(meta.passes)}`); prog('textures by format [live, MB, MB unpacked] ' + JSON.stringify(Object.fromEntries(Object.entries(g1.tex).map(([k, v]) => [k, (v as number[]).map(Math.round)])))); }
  meta.features = await ev(() => { const f = (window as any).__wgpu.dev0?.features; return f ? ['bc', 'etc2', 'astc'].map((x) => `${x} ${f.has('texture-compression-' + x)}`) : null; }); prog('compression features ' + JSON.stringify(meta.features));
  meta.plain = await ev(() => (window as any).__wgpu.plainTextures()); prog('textures not compressed, by label [n, MB]: ' + JSON.stringify((meta.plain as any[]).slice(0, 60)));
  meta.frameState = await ev(() => JSON.stringify((window as any).__T74?.frameState ?? null)); prog(`frameState ${meta.frameState}`);
  const w = await ev(() => { const w = (window as any).__wgpu; return { lost: w.lost, errorCount: w.errorCount, errors: w.errors.slice(0, 5), failed: w.failed.map((f: any) => f.label) }; }); meta.wgpu = w; prog('wgpu ' + JSON.stringify(w).slice(0, 900));
  // can the picture be read back once the page waits for the GPU?
  if (!CONTROL) try { await ev(() => { (window as any).__wgpu.wait = true; }); await page.waitForTimeout(3000); const t = Date.now(), b = await ev(() => (window as any).__wgpu.readCanvas(), undefined, 300) as string; fs.writeFileSync(path.join(OUT, 'view.png'), Buffer.from(b, 'base64')); prog(`picture read back in ${Date.now() - t} ms`); } catch (e) { prog('picture failed: ' + e); }
} catch (e) { meta.error = String(e); prog('ERROR ' + String(e).slice(0, 400)); }
meta.samples = samples; fs.writeFileSync(path.join(OUT, 'wgpumem.json'), JSON.stringify(meta));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop(); prog('done'); process.exit(0);
