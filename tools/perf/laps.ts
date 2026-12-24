/**
 * Does memory come back? Laps of the map at car speed; after each lap the same street corner, a pause, a forced garbage
 * collection, and a count of everything: JS heap, array buffers, page and GPU process memory by kind, geometries,
 * textures, programs or pipelines, live GPU buffers and textures by name. A leak grows lap after lap; a cache levels off.
 *   npx tsx tools/perf/laps.ts --quality=high --dist=<dist> --out=perf-out/<name> [--webgl] [--laps=6] [--speed=25] [--real] [--still] [--snaps=1,6]
 * GPU work is dropped (uploads still happen) unless --real. --still: same time without moving, the control.
 */
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const QUALITY = arg('quality', 'high'), DIST = arg('dist', 'dist-perf'), QS = arg('qs', ''), SETTLE = +arg('settle', '4') * 1000;
const [W, H] = arg('size', '960x540').split('x').map(Number);
const OUT = path.resolve(ROOT, arg('out', `perf-out/ab-${QUALITY}`));
fs.mkdirSync(OUT, { recursive: true });
const t00 = Date.now(), prog = (m: string) => console.error(`[${((Date.now() - t00) / 1000).toFixed(0).padStart(4)} s] ${m}`);


// build provenance (oversight 12-17 rig check): the served dist's build time and the worktree commit/tree it was built from
const buildInfo = (() => { try { const d = path.resolve(ROOT, DIST), wt = path.dirname(d); const g = (a: string) => execSync(`git -C ${wt} ${a}`, { encoding: 'utf8' }).trim();
  return { dist: d, distBuilt: fs.statSync(path.join(d, 'index.html')).mtime.toISOString(), head: g('rev-parse HEAD'), tree: g('log -1 --format=%T'), dirty: g('status --porcelain --untracked-files=no').length > 0 }; } catch (e) { return { error: String(e).slice(0, 120) }; } })();
console.error('[build] ' + JSON.stringify(buildInfo));
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const WEBGL = process.argv.includes('--webgl'), ROUNDS = +arg('rounds', '4'), FRAMES = +arg('frames', '60');
const browser = await chromium.launch({ args: [...(WEBGL ? [] : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader']), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300_000);
await page.addInitScript('globalThis.__name = (f) => f;');
await page.addInitScript('globalThis.__perfGL = true;');
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
if (!WEBGL) { await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
  // the garment material needs the adapter's limit until a build asks for it
  await page.addInitScript({ content: `(() => { const r = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = function (d) { return r.call(this, { ...(d || {}), requiredLimits: { ...(d?.requiredLimits || {}), maxInterStageShaderVariables: this.limits.maxInterStageShaderVariables, maxVertexBuffers: this.limits.maxVertexBuffers } }); }; })()` }); }
await page.addInitScript(() => { // __nogpu: drop GPU work
  const g = globalThis as any; g.__nogpu = false;
  if (g.GPUQueue) { const o = GPUQueue.prototype.submit; GPUQueue.prototype.submit = function (c: any) { return g.__nogpu ? undefined : o.call(this, c); }; }
  for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = (WebGL2RenderingContext.prototype as any)[m]; (WebGL2RenderingContext.prototype as any)[m] = function (...a: any[]) { return g.__nogpu ? undefined : o.apply(this, a); }; }
});
// page.evaluate has no timeout of its own: a promise that never settles in the page would hang the run
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A, sec = 420, what = '') => { let t: NodeJS.Timeout; return Promise.race([page.evaluate(fn as never, a as never) as Promise<T>, new Promise<T>((_, no) => { t = setTimeout(() => no(new Error(`no answer in ${sec} s: ${what || String(fn).slice(0, 80)}`)), sec * 1000); })]).finally(() => clearTimeout(t)); };
const LAPS = +arg('laps', '6'), SPEED = +arg('speed', '25'), REAL = process.argv.includes('--real'), STILL = process.argv.includes('--still'), SNAPS = arg('snaps', '').split(',').filter(Boolean).map(Number);
// a loop of streets inside the playable area, 5.6 km: start, up to 42nd St, west to 9th Ave, down, back along 23rd St
const PTS = [[-1.7, -16.5], [-1.7, -1600], [-1200, -1600], [-1200, -16.5], [-1.7, -16.5]];
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, qs: QS, webgl: WEBGL, size: [W, H], speed: SPEED, real: REAL, still: STILL, when: new Date().toISOString() };
const glErr: Record<string, number> = {}, errs: string[] = []; page.on('console', (m) => { const t = m.text(); if (/INVALID_|too many errors|GL_OUT_OF_MEMORY/.test(t)) glErr[t.slice(0, 120)] = (glErr[t.slice(0, 120)] ?? 0) + 1; if (m.type() === 'error' && errs.length < 40) errs.push(t.slice(0, 300)); }); page.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e).slice(0, 300))); page.on('crash', () => { console.log('PAGE CRASHED'); });
const cdp = await page.context().newCDPSession(page);
// resident memory of one Chromium process, split: private (heaps, array buffers) and shared (command and transfer buffers)
const maps = (type: string) => { const pid = execSync('ps -eo pid,args', { encoding: 'utf8' }).split('\n').find((l) => l.includes(`--type=${type}`) && l.includes('chrome-headless-shell'))?.trim().split(' ')[0]; if (!pid) return null; const r = fs.readFileSync(`/proc/${pid}/status`, 'utf8'), g = (k: string) => Math.round(+(r.match(new RegExp(`${k}:\\s+(\\d+)`))?.[1] ?? 0) / 1024); return { rss: g('VmRSS'), priv: g('RssAnon'), shared: g('RssShmem'), peak: g('VmHWM') }; };
const rows: any[] = []; meta.rows = rows;
const count = async (tag: string) => {
  // PERF's own frame log grows by about 1 KB a frame: empty it, or it looks like the game's leak (laps-low-skip, 12-24)
  await ev(() => { const P = (window as any).__perf; for (const k of Object.keys(P)) if (Array.isArray(P[k]) && !['phases', 'phaseAt'].includes(k)) P[k].length = 0; });
  for (let k = 0; k < 3; k++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(1500); }
  const h = await cdp.send('Runtime.getHeapUsage') as any, s = await ev(() => { const g = window as any, T = g.__T74, R = T.renderer, m = R.info.memory, P = g.__perf, W = g.__wgpu, n = (o: any) => { let k = 0; o.traverse(() => k++); return k; };
    return { geoms: m.geometries, textures: m.textures, programs: R._pipelines?.programs ? R._pipelines.programs.vertex.size + R._pipelines.programs.fragment.size : null, pipelines: R._pipelines?.caches?.size ?? null, objects: n(T.scene), children: Object.fromEntries(T.scene.children.map((c: any) => [`${c.name || c.type}#${c.id}`, n(c)])), peds: T.sim?.peds?.length, cars: T.sim?.vehicles?.length, chunks: T.world?.chunks?.size ?? null, gl: P?.gl ? { texMB: Math.round(P.gl.texBytes / 1048576), bufMB: Math.round(P.gl.bufBytes / 1048576), created: { ...P.gl.created }, deleted: { ...P.gl.deleted } } : null, wgpu: W?.totalsNow ? W.totalsNow() : null, frames: T.drawnFrames }; }, undefined, 120, 'count') as any;
  const r = { tag, t: Math.round((Date.now() - t00) / 1000), heapMB: Math.round(h.usedSize / 1048576), heapTotalMB: Math.round(h.totalSize / 1048576), buffersMB: h.backingStorageSize !== undefined ? Math.round(h.backingStorageSize / 1048576) : null, page: maps('renderer'), gpu: maps('gpu-process'), ...s }; rows.push(r);
  const { children, gl, wgpu, ...o } = r as any; console.log(JSON.stringify({ ...o, gl: gl && { texMB: gl.texMB, bufMB: gl.bufMB, live: Object.fromEntries(Object.keys(gl.created).map((k) => [k, gl.created[k] - (gl.deleted[k] ?? 0)])) }, wgpu: wgpu && { buf: wgpu.buf - wgpu.bufX, bufMB: Math.round(wgpu.bufMB), tex: wgpu.tex - wgpu.texX, texMB: Math.round(wgpu.texMB) } })); return r; };
const snap = async (tag: string) => { const f = fs.createWriteStream(path.join(OUT, `${tag}.heapsnapshot`)), on = (e: any) => f.write(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', on); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', on); await new Promise<void>((r) => f.end(() => r())); prog(`snapshot ${tag}`); };
try {
  await page.goto(`http://localhost:${PORT}/?${WEBGL ? 'webgl=1&' : ''}quality=${QUALITY}&seed=1974&time=13:58&title=0&autoq=0&adaptive=0&hud=0${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]), undefined, 200);
  await page.waitForTimeout(45_000); if (!REAL) await ev(() => { (window as any).__nogpu = true; });
  // --skipdraw: as mission play's bot does while it walks and drives: the game goes on, no frame is drawn
  if (process.argv.includes('--skipdraw')) console.log('drawing skipped: ' + await ev(() => { const T = (window as any).__T74; if (!T.postfx) return 'NO POSTFX, nothing skipped'; T.postfx.render = () => {}; return 'postfx.render'; }));
  await ev(([x, z]: number[]) => (window as any).__T74.setCamera(x, 1.75, z, 0, -2), PTS[0]); await page.waitForTimeout(15_000); await count('before'); if (SNAPS.includes(0)) await snap('lap0');
  const len = PTS.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1]), 0), secs = len / SPEED; prog(`lap ${Math.round(len)} m, ${Math.round(secs)} s`);
  for (let lap = 1; lap <= LAPS; lap++) {
    if (!STILL) await ev(({ P, v }: { P: number[][]; v: number }) => { const g = window as any, T = g.__T74, t0 = performance.now(); clearInterval(g.__lap); g.__lapDone = false; g.__lap = setInterval(() => { let d = (performance.now() - t0) / 1000 * v; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (d <= L) { const k = d / L; T.setCamera(ax + (bx - ax) * k, 1.75, az + (bz - az) * k, Math.atan2(-(bx - ax), -(bz - az)) * 180 / Math.PI, -2); return; } d -= L; } clearInterval(g.__lap); T.setCamera(P[0][0], 1.75, P[0][1], 0, -2); g.__lapDone = true; }, 50); }, { P: PTS, v: SPEED });
    const peak = { page: 0, gpu: 0 }, end = Date.now() + secs * 1000 + 3000; while (Date.now() < end) { await page.waitForTimeout(5000); const a = maps('renderer'), b = maps('gpu-process'); peak.page = Math.max(peak.page, a?.rss ?? 0); peak.gpu = Math.max(peak.gpu, b?.rss ?? 0); }
    await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]), undefined, 90); await page.waitForTimeout(15_000);
    const r = await count(`lap ${lap}`) as any; r.peak = peak; prog(`lap ${lap} peak while moving: page ${peak.page} MB, GPU ${peak.gpu} MB`); if (SNAPS.includes(lap)) await snap(`lap${lap}`);
  }
  const a = rows[1], z = rows[rows.length - 1], grown = Object.entries(z.children as Record<string, number>).filter(([k]) => !(k in a.children)).length; console.log(`top-level objects after lap 1 ${Object.keys(a.children).length}, at the end ${Object.keys(z.children).length}, new since ${grown}`);
} catch (e) { meta.error = String(e); console.log('ERROR ' + String(e).slice(0, 500)); }
meta.glErrors = glErr; meta.errs = errs; console.log('GL errors ' + JSON.stringify(glErr) + ' console errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 4)));
fs.writeFileSync(path.join(OUT, 'laps.json'), JSON.stringify(meta));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop(); prog(`wrote ${OUT}`); process.exit(0);
