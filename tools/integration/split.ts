/**
 * How long the same test run takes on two builds: one fixed camera route, the same number of drawn frames, half by day and half by
 * night, people and traffic running. Prints seconds to load, seconds per frame and the whole run. Give it the machine to itself.
 *
 *   npx tsx tools/integration/timing.ts --dist=<dist> --out=<file.json> --tier=low --frames=900 [--q=extra&params]
 *
 * The route runs twice: once for real, then again with every GL draw dropped (PERF's method, tools/perf/budget.ts), which leaves the
 * main thread alone. Pixel work is the difference. Timed runs carry no hooks: one clock pair a frame round the animation callbacks,
 * nothing on GL until the draws are dropped. --events is a run of its own that counts links and uploads, for the ten slowest frames and
 * what happened in them; its milliseconds are not to be compared.
 *
 * On a software renderer this is the cost of a test run on this machine, not a frame rate on a graphics card.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), TIER = opt.tier ?? 'low', N = +(opt.frames ?? 600);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const missing = new Set<string>();
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { missing.add(q.url!.split('?')[0]); r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const base = `http://localhost:${(srv.address() as { port: number }).port}`;
await loadTerrain(`${base}/data/terrain.bin`);
// x, z, eye height above the ground: along W 23rd, past the Flatiron, through the park's south end, up Fifth
const ROUTE: [number, number, number][] = [[-140, -42, 1.7], [-60, -42, 1.7], [-29, -42, 1.7], [11, -48, 1.7], [28, -60, 1.7], [62, -92, 1.7], [40, -110, 1.7], [-8, -67, 1.7], [-29, -70, 1.7], [-29, -140, 1.7]];
const at = (t: number) => { const u = Math.min(t, 0.99999) * (ROUTE.length - 1), i = Math.floor(u), f = u - i, a = ROUTE[i], b = ROUTE[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2]]; };
const poses = Array.from({ length: N }, (_, k) => { const t = (k % Math.ceil(N / 2)) / Math.ceil(N / 2), [x, z, h] = at(t), [x2, z2] = at(Math.min(1, t + 0.02)); return [x, +(h + heightAt(x, z) + 0.15).toFixed(2), z, +(-Math.atan2(x2 - x, -(z2 - z)) * 180 / Math.PI).toFixed(1), 2]; });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(1_800_000);
let errors = 0; const errorText: string[] = []; page.on('pageerror', (e) => { errors++; errorText.push((e.stack ?? e.message).slice(0, 600)); });
await page.addInitScript('globalThis.__name = (f) => f;');
// headless Chromium floods a page with mouse events once the mouse is locked, and frames collapse (PERF): never let it lock, and count who asked
await page.addInitScript(`globalThis.__lockAsked = 0; Element.prototype.requestPointerLock = function () { globalThis.__lockAsked++; return Promise.resolve(); };`);
// timed runs: only the ms inside animation callbacks
await page.addInitScript(() => {
  const g = globalThis as any, E = (g.__ev = { cpu: 0 }), raf = g.requestAnimationFrame.bind(g);
  g.requestAnimationFrame = (f: FrameRequestCallback) => raf((t: number) => { const a = performance.now(); try { f(t); } finally { E.cpu += performance.now() - a; } });
});
// --events: links and uploads with the ms they held the main thread
if (opt.events) await page.addInitScript(() => {
  const g = globalThis as any, E = Object.assign(g.__ev, { links: 0, tex: 0, texKB: 0, buf: 0, bufKB: 0, glMs: 0, ask: 0, askMs: 0 }), G = WebGL2RenderingContext.prototype as any;
  const wrap = (m: string, note: (a: any[]) => void) => { const o = G[m]; if (o) G[m] = function (...a: any[]) { const t = performance.now(), v = o.apply(this, a); E.glMs += performance.now() - t; note(a); return v; }; };
  const bytes = (a: any[]) => { for (const x of a) if (x?.byteLength) return x.byteLength; return 0; };
  for (const m of ['texImage2D', 'texImage3D', 'texSubImage2D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexImage3D', 'compressedTexSubImage2D', 'compressedTexSubImage3D', 'generateMipmap']) wrap(m, (a) => { E.tex++; E.texKB += bytes(a) / 1024; });
  for (const m of ['bufferData', 'bufferSubData']) wrap(m, (a) => { E.buf++; E.bufKB += bytes(a) / 1024; });
  wrap('linkProgram', () => { E.links++; });
  { const o = G.getProgramParameter; G.getProgramParameter = function (...a: any[]) { const t = performance.now(), v = o.apply(this, a); E.ask++; E.askMs += performance.now() - t; return v; }; }
});
const g0 = Date.now();
await page.goto(`${base}/?webgl=1&quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&cam=${poses[0].join(',')}${opt.q ? '&' + opt.q : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
const loadS = (Date.now() - g0) / 1000;
const drive = (real: boolean) => page.evaluate(async ({ poses, real }) => {
  const g = globalThis as any, T = g.__T74, E = g.__ev, half = Math.ceil(poses.length / 2), F: Record<string, number>[] = []; let night = false;
  const nums = (p: string, o: any) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [p + k, v as number]));
  const look = () => ({ ...E, heap: (performance as any).memory?.usedJSHeapSize / 1048576, ...nums('world.', T.world?.stats), ...nums('heroes.', T.world?.heroes?.stats), ...nums('links.', T.links?.stats) }) as Record<string, number>;
  T.worldClock.minutes = 13 * 60;
  // the draws are dropped by an empty function, put in only now: the real run calls GL untouched
  const G = WebGL2RenderingContext.prototype as any, DR = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'], own = DR.map((m) => G[m]); if (!real) for (const m of DR) G[m] = () => undefined;
  const wait = async (n: number) => { for (let k = 0; k < n; k++) { const d = T.drawnFrames; await new Promise<void>((res) => { const t = () => (T.drawnFrames > d ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); }); } };
  if (!real) { T.setCamera(...poses[0]); await wait(20); }
  const start = performance.now(); let last = start, was = look();
  for (let k = 0; k < poses.length; k++) {
    if (!night && k >= half) { night = true; T.worldClock.minutes = 22 * 60 + 30; }
    T.setCamera(...poses[k]); await wait(1);
    const now = performance.now(), is = look(), f: Record<string, number> = { k, ms: now - last, draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles };
    for (const x of Object.keys(is)) { const d = is[x] - (was[x] ?? 0); if (d) f[x] = +d.toFixed(2); } F.push(f); last = now; was = is;
  }
  DR.forEach((m, i) => { G[m] = own[i]; });
  const q = (x: string, p: number, l = F) => { const a = l.map((f) => f[x] ?? 0).sort((u, v) => u - v); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; }, mean = (x: string) => F.reduce((s, f) => s + (f[x] ?? 0), 0) / F.length;
  return { routeS: (performance.now() - start) / 1000, msMean: mean('ms'), msMedian: q('ms', 0.5), msP95: q('ms', 0.95), msDay: q('ms', 0.5, F.slice(0, half)), msNight: q('ms', 0.5, F.slice(half)), cpuMedian: q('cpu', 0.5), cpuMean: mean('cpu'), cpuP95: q('cpu', 0.95), cpuDay: q('cpu', 0.5, F.slice(0, half)), cpuNight: q('cpu', 0.5, F.slice(half)), bufKB: q('bufKB', 0.5), draws: q('draws', 0.5), tris: q('tris', 0.5),
    worst: [...F].sort((x, y) => y.ms - x.ms).slice(0, 10), quality: T.quality, mouseLocked: !!document.pointerLockElement, lockAsked: g.__lockAsked, guard: T.frameGuard?.total ?? null };
}, { poses, real });
const r = await drive(true), main = await drive(false);
const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.collectGarbage'); const heapMB = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576);
const res = { dist: DIST, tier: TIER, frames: N, loadS: +loadS.toFixed(1), ...r, main, totalS: +(loadS + r.routeS).toFixed(1), heapMB, errors, errorText, missing: [...missing] };
fs.writeFileSync(opt.out, JSON.stringify(res, null, 1));
console.log(`${path.basename(DIST)} ${TIER}: load ${res.loadS} s, ${N} frames in ${r.routeS.toFixed(1)} s = ${(r.msMean / 1000).toFixed(3)} s a frame (median ${(r.msMedian / 1000).toFixed(3)}, day ${(r.msDay / 1000).toFixed(3)}, night ${(r.msNight / 1000).toFixed(3)}), main thread alone ${main.cpuMedian.toFixed(1)} ms (mean ${main.cpuMean.toFixed(1)}, day ${main.cpuDay.toFixed(1)}, night ${main.cpuNight.toFixed(1)}, ${opt.events ? `COUNTING RUN, times not to be compared; buffers ${(main.bufKB / 1024).toFixed(2)} MB a frame` : 'no hooks'}), whole run ${res.totalS} s, draws ${r.draws}, tris ${(r.tris / 1e6).toFixed(2)}M, heap ${heapMB} MB, page errors ${errors}${errors ? ` (${errorText[0].slice(0, 160)})` : ''}, frame errors ${r.guard}, missing ${missing.size}, mouse locked ${r.mouseLocked} (asked ${r.lockAsked})`);
await Promise.race([browser.close(), new Promise((x) => setTimeout(x, 15_000))]); srv.close(); srv.closeAllConnections(); process.exit(r.mouseLocked ? 1 : 0); // a locked run does not count
