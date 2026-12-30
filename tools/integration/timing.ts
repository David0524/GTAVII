/**
 * How long the same test run takes on two builds: one fixed camera route, the same number of drawn frames, half by day and half by
 * night, people and traffic running. Prints seconds to load, seconds per frame and the whole run. Give it the machine to itself.
 *
 *   npx tsx tools/integration/timing.ts --dist=<dist> --out=<file.json> --tier=low --frames=900 [--q=extra&params]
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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(1_800_000);
let errors = 0; const errorText: string[] = []; page.on('pageerror', (e) => { errors++; errorText.push((e.stack ?? e.message).slice(0, 600)); });
await page.addInitScript('globalThis.__name = (f) => f;');
// headless Chromium floods a page with mouse events once the mouse is locked, and frames collapse (PERF): never let it lock, and count who asked
await page.addInitScript(`globalThis.__lockAsked = 0; Element.prototype.requestPointerLock = function () { globalThis.__lockAsked++; return Promise.resolve(); };`);
const g0 = Date.now();
await page.goto(`${base}/?webgl=1&quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&cam=${poses[0].join(',')}${opt.q ? '&' + opt.q : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
const loadS = (Date.now() - g0) / 1000;
const r = await page.evaluate(async ({ poses }) => {
  const T = (window as any).__T74, times: number[] = [], draws: number[] = [], tris: number[] = [], half = Math.ceil(poses.length / 2); let night = false;
  const start = performance.now(); let last = start;
  for (let k = 0; k < poses.length; k++) {
    if (!night && k >= half) { night = true; T.worldClock.minutes = 22 * 60 + 30; }
    T.setCamera(...poses[k]); const n = T.drawnFrames; await new Promise<void>((res) => { const t = () => (T.drawnFrames > n ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); });
    const now = performance.now(); times.push(now - last); last = now; draws.push(T.renderer.info.render.drawCalls); tris.push(T.renderer.info.render.triangles);
  }
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
  return { routeS: (performance.now() - start) / 1000, msMean: times.reduce((s, x) => s + x, 0) / times.length, msMedian: med(times), msP95: q(times, 0.95), msDay: med(times.slice(0, half)), msNight: med(times.slice(half)), draws: med(draws), tris: med(tris), quality: T.quality, mouseLocked: !!document.pointerLockElement, lockAsked: (globalThis as any).__lockAsked, guard: T.frameGuard?.total ?? null };
}, { poses });
const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.collectGarbage'); const heapMB = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576);
const res = { dist: DIST, tier: TIER, frames: N, loadS: +loadS.toFixed(1), ...r, totalS: +(loadS + r.routeS).toFixed(1), heapMB, errors, errorText, missing: [...missing] };
fs.writeFileSync(opt.out, JSON.stringify(res, null, 1));
console.log(`${path.basename(DIST)} ${TIER}: load ${res.loadS} s, ${N} frames in ${r.routeS.toFixed(1)} s = ${(r.msMean / 1000).toFixed(3)} s a frame (median ${(r.msMedian / 1000).toFixed(3)}, day ${(r.msDay / 1000).toFixed(3)}, night ${(r.msNight / 1000).toFixed(3)}), whole run ${res.totalS} s, draws ${r.draws}, tris ${(r.tris / 1e6).toFixed(2)}M, heap ${heapMB} MB, page errors ${errors}${errors ? ` (${errorText[0].slice(0, 160)})` : ''}, frame errors ${r.guard}, missing ${missing.size}, mouse locked ${r.mouseLocked} (asked ${r.lockAsked})`);
await Promise.race([browser.close(), new Promise((x) => setTimeout(x, 15_000))]); srv.close(); srv.closeAllConnections(); process.exit(r.mouseLocked ? 1 : 0); // a locked run does not count
