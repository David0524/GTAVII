/**
 * Does memory grow on a longer walk, and what are the largest parts?
 * One page; the camera goes by the clock from Madison Square up Fifth to W 34th and over to the Corwin, back, and the same again. The same place on the
 * second round tells growth from streets that are merely loaded. GL draws are dropped (textures and buffers still go up), so it moves in real time.
 * Every 15 s: memory of the page and of the drawing process (ps), JS heap, array buffers, GL textures and buffers (4 bytes a texel; texcat.py has the real formats).
 * At each end of the route: garbage collected first, and the fronts complete. At the last end: textures by size, allocators of both processes, a heap snapshot.
 *   npx tsx tools/perf/memwalk.ts --dist=<dist> --out=perf-out/<name> [--quality=high] [--pace=2.5] [--rounds=2] [--no-snap] [--snap-homes=1,3 (snapshots at these returns, to compare: heapgrow.py)]
 *   then: python3 tools/perf/texcat.py <out>; python3 tools/perf/memdump.py <out>/memdump.json; npx tsx tools/perf/heap.ts <out>/heap.heapsnapshot
 * Software rendering: the drawing process keeps textures in ordinary memory, unpacked if need be; a graphics card holds them in its own.
 */
import { chromium } from 'playwright';
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import { FRONTS } from './frontsready';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const DIST = path.resolve(arg('dist', 'dist-perf')), OUT = path.resolve(arg('out', 'perf-out/memwalk')), Q = arg('quality', 'high'), PACE = +arg('pace', '2.5'), ROUNDS = +arg('rounds', '2');
fs.mkdirSync(OUT, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`; await loadTerrain(`${base}/data/terrain.bin`);
const t0 = Date.now(), say = (m: string) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s] ${m}`);

const ROUTE: [number, number][] = [[-29, -42], [-29, -668], [-245, -668]], legs = ROUTE.slice(1).map((b, i) => Math.hypot(b[0] - ROUTE[i][0], b[1] - ROUTE[i][1])), LEN = legs.reduce((a, b) => a + b, 0);
const pose = (m: number, back: boolean) => { let left = Math.max(0, Math.min(LEN - 0.01, m)), i = 0; while (left >= legs[i]) left -= legs[i++]; const a = ROUTE[i], b = ROUTE[i + 1], f = left / legs[i], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, yaw = -Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + (back ? 180 : 0); return [x, +(1.85 + heightAt(x, z)).toFixed(2), z, +yaw.toFixed(1), 2]; };

const server = await chromium.launchServer({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] }), root = server.process().pid!, browser = await chromium.connect(server.wsEndpoint());
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(900_000);
let crashed = false; page.on('crash', () => { crashed = true; say('PAGE CRASHED'); void server.kill(); setTimeout(() => process.exit(1), 5000); }); const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
await page.addInitScript('globalThis.__name = (f) => f; globalThis.__perfGL = true; Element.prototype.requestPointerLock = function () { return Promise.resolve(); };');
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
await page.addInitScript(() => { const G = WebGL2RenderingContext.prototype as any, g = globalThis as any; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = G[m]; G[m] = function (...a: unknown[]) { return g.__drop ? undefined : o.apply(this, a); }; } });
/** MB by kind of process, of this browser only */
const proc = () => { const up = new Map<number, number>(), info: { pid: number; mb: number; type: string }[] = []; for (const l of execSync('ps -eo pid=,ppid=,rss=,args=', { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')) { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/); if (!m) continue; up.set(+m[1], +m[2]); info.push({ pid: +m[1], mb: +m[3] / 1024, type: m[4].match(/--type=([\w-]+)/)?.[1] ?? 'browser' }); }
  const mine = (p: number) => { for (let k = 0; p && k < 12; k++) { if (p === root) return true; p = up.get(p) ?? 0; } return false; }, o: Record<string, number> = {}; for (const i of info) if (mine(i.pid)) o[i.type] = Math.round((o[i.type] ?? 0) + i.mb); return o; };
const cdp = await page.context().newCDPSession(page), rows: Record<string, unknown>[] = []; let had = new Map<string, number>();
const sample = async (where: string, gc = false) => {
  if (gc) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); await new Promise((r) => setTimeout(r, 3000)); }
  const h = await cdp.send('Runtime.getHeapUsage') as { usedSize: number; backingStorageSize?: number }, p = proc();
  const g = await page.evaluate(() => { const w = window as any, G = w.__perf.gl, I = w.__T74.renderer.info.memory, live = (k: string) => (G.created[k] ?? 0) - (G.deleted[k] ?? 0); return { glTex: Math.round(G.texBytes / 1048576), glBuf: Math.round(G.bufBytes / 1048576), textures: live('Texture'), buffers: live('Buffer'), programs: live('Program'), geometries: I?.geometries }; });
  const r = { s: Math.round((Date.now() - t0) / 1000), where, gc, page: p.renderer, gpu: p['gpu-process'], heap: Math.round(h.usedSize / 1048576), arrays: Math.round((h.backingStorageSize ?? 0) / 1048576), ...g }; rows.push(r); say(JSON.stringify(r)); fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify(rows));
  if (gc) { const t = await page.evaluate(() => { const G = (window as any).__perf.gl; return { t: G.tex2d, a: G.arrayList() }; }) as { t: Record<string, [number, number]>; a: Record<string, [number, number]> }, now = new Map(Object.entries({ ...t.t, ...t.a }).map(([k, v]) => [k, v[0]])); // which textures came or went since the last end
    const d = [...new Set([...now.keys(), ...had.keys()])].map((k) => [k, (now.get(k) ?? 0) - (had.get(k) ?? 0)] as const).filter((e) => e[1]); if (had.size) say('textures since the last end: ' + d.map(([k, n]) => `${n > 0 ? '+' : ''}${n} ${k}`).join('; ')); had = now; }
};
const fronts = async () => { const end = Date.now() + 300_000; for (let n = 0; n < 3;) { const f = await page.evaluate(FRONTS) as { ready: boolean }; n = f.ready ? n + 1 : 0; if (Date.now() > end) { say('fronts not complete after 5 min ' + JSON.stringify(f).slice(0, 300)); return false; } await new Promise((r) => setTimeout(r, 1000)); } return true; };
let failed = false; const SNAPS = arg('snap-homes', '').split(',').filter(Boolean).map(Number);
const snap = async (name: string) => { const fd = fs.openSync(path.join(OUT, name), 'w'), on = (e: { chunk: string }) => { fs.writeSync(fd, e.chunk); }; cdp.on('HeapProfiler.addHeapSnapshotChunk', on); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', on); fs.closeSync(fd); say(name + ' written'); };
try {
  await page.goto(`${base}/?webgl=1&quality=${Q}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&time=13:00&cam=${pose(0, false).join(',')}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('window.__drop = true'); await page.evaluate('Promise.race([__T74.whenIdle(), new Promise((r) => setTimeout(r, 120000))])');
  await new Promise((r) => setTimeout(r, 45_000)); if (!await page.evaluate('!!window.__T74.interiors')) { say('VOID: no interiors in this start'); void server.kill(); process.exit(3); } await fronts(); say('interiors ' + await page.evaluate('!!window.__T74.interiors') + ' (a start with title=0 can come up without them, and is lighter: 15X, 12-30)'); await sample('start', true);
  for (let n = 1; n <= ROUNDS; n++) for (const back of [false, true]) {
    const a = Date.now(); let next = a + 15_000;
    for (;;) { const m = (Date.now() - a) / 1000 * PACE; if (m >= LEN) break; await page.evaluate((p) => (window as any).__T74.setCamera(...p), pose(back ? LEN - m : m, back)); await new Promise((r) => setTimeout(r, 100)); if (Date.now() > next) { next += 15_000; await sample(`${n}${back ? ' back' : ' out'} ${Math.round(back ? LEN - m : m)} m`); } }
    await page.evaluate((p) => (window as any).__T74.setCamera(...p), pose(back ? 0 : LEN, back)); await new Promise((r) => setTimeout(r, 15_000)); await fronts(); await sample(`${n} ${back ? 'home' : 'far end'}`, true); if (back && SNAPS.includes(n)) await snap(`heap-home${n}.heapsnapshot`);
  }
  const notes = await page.evaluate(() => { const P = (window as any).__perf, G = P.gl, by = (o: any, k: number) => Object.entries(o ?? {}).sort((a: any, b: any) => (b[1][k] ?? b[1]) - (a[1][k] ?? a[1])); return { texNames: JSON.stringify(Object.entries(P.texNames ?? {}).sort((a: any, b: any) => b[1] - a[1])), gl: JSON.stringify({ created: G.created, deleted: G.deleted, texMB: G.texBytes / 1048576, bufMB: G.bufBytes / 1048576, arrays: G.arraySummary(), arrayList: G.arrayList(), tex2d: by(G.tex2d, 1).filter((e: any) => e[1][0] > 0), texOwner: by(G.texOwner, 1).slice(0, 60) }) }; });
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ meta: { build: { dist: DIST }, notes, errors } }));
  { // allocators of every process (Chromium's memory-infra), before the snapshot swells the page
    const B = await browser.newBrowserCDPSession(); await B.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { recordMode: 'recordUntilFull', includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } } as never);
    const d = await Promise.race([B.send('Tracing.requestMemoryDump' as never, { levelOfDetail: 'detailed' } as never), new Promise((r) => setTimeout(() => r('no answer'), 120_000))]); say('memory dump ' + JSON.stringify(d));
    const done = new Promise<{ stream: string }>((r) => B.once('Tracing.tracingComplete' as never, r as never)); await B.send('Tracing.end'); const { stream } = await done, out = fs.openSync(path.join(OUT, 'memdump.json'), 'w'); for (;;) { const c = await B.send('IO.read' as never, { handle: stream } as never) as { data: string; eof: boolean; base64Encoded?: boolean }; fs.writeSync(out, Buffer.from(c.data, c.base64Encoded ? 'base64' : 'utf8')); if (c.eof) break; } fs.closeSync(out);
  }
  if (!process.argv.includes('--no-snap')) { const fd = fs.openSync(path.join(OUT, 'heap.heapsnapshot'), 'w'); cdp.on('HeapProfiler.addHeapSnapshotChunk', (e) => { fs.writeSync(fd, e.chunk); }); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); fs.closeSync(fd); say('heap snapshot written'); }
} catch (e) { failed = true; say('ERROR ' + String(e).slice(0, 400)); }
say(`page errors ${errors.length} ${errors[0] ?? ''}`);
await Promise.race([server.kill(), new Promise((r) => setTimeout(r, 10_000))]); process.exit(failed || crashed ? 1 : 0);
