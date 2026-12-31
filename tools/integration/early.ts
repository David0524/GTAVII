/**
 * What a player sees in the FIRST seconds at a place: people whose own bodies are still loading wear borrowed ones, and those too must be clearly adults (oversight, 12-31).
 *   npx tsx tools/integration/early.ts --dist=<dist> --out=<dir> --tier=low|high --at=x,y,z --to=x,y,z --time=21:30 [--name=w42] [--shots=2,8,20] (seconds after the first drawn frame)
 * One page, never waits for the street to settle; the last picture is taken 90 s in, for comparison. Writes how many bodies were still being built at each.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out), name = opt.name ?? 'early';
fs.mkdirSync(OUT, { recursive: true }); const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r));
const [x, y, z] = opt.at.split(',').map(Number), [a, b, c] = opt.to.split(',').map(Number), yaw = Math.atan2(-(a - x), -(c - z)) * 180 / Math.PI, pitch = Math.atan2(b - y, Math.hypot(a - x, c - z)) * 180 / Math.PI;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: +(opt.w ?? 960), height: +(opt.h ?? 540) } }); page.setDefaultTimeout(900_000);
page.on('pageerror', (e) => console.log(`page error: ${e.message.slice(0, 200)}`)); await page.addInitScript('globalThis.__name = (f) => f;');
await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?webgl=1&quality=${opt.tier ?? 'high'}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&story=0&time=${opt.time ?? '21:30'}&weather=clear&cam=${[x, y, z, yaw.toFixed(1), pitch.toFixed(1)].join(',')}`);
await page.waitForFunction('window.__T74 && __T74.drawnFrames > 0', undefined, { polling: 100 }); const t0 = Date.now();
for (const s of [...(opt.shots ?? '2,8,20').split(',').map(Number), 90]) { await page.waitForTimeout(Math.max(0, t0 + s * 1000 - Date.now())); const f = `${name}_${opt.tier ?? 'high'}_${s}s.jpg`; await page.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 90, timeout: 300_000 });
  console.log(f, 'taken', ((Date.now() - t0) / 1000).toFixed(0), 's in,', JSON.stringify(await page.evaluate(`({ frames: __T74.drawnFrames, bodiesWaiting: window.__crowd?.pendingBuilds ?? null, peds40m: (__T74.sim?.peds ?? []).filter?.((p) => Math.hypot(p.x - ${x}, p.z - (${z})) < 40).length ?? null })`))); }
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 10_000))]); srv.close(); srv.closeAllConnections(); process.exit(0);
