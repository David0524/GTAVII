/**
 * Ten shop windows of each area, straight on from 6 m: nobody may look through a shop at bricks or sky (oversight, December 24).
 *   npx tsx tools/integration/windows.ts --dist=<dist> --out=<folder> [--areas=madison,w23,tenderloin,herald,garment,fifth] [--n=10] [--time=13:00] [--gpu] [--q=...]
 * Waits at every window until its fronts are in and no room is pending; the pictures are for looking at, one sheet an area (mont.py or board.py).
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), DIST = path.resolve(opt.dist), GPU = !!opt.gpu;
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`, t0 = Date.now(), say = (s: string) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s] ${s}`);
const browser = await chromium.launch({ args: GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } }); page.setDefaultTimeout(1_500_000); await page.addInitScript('globalThis.__name = (f) => f;');
page.on('pageerror', (e) => { say(`PAGEERROR ${e.message.slice(0, 300)}`); process.exitCode = 1; });
const OUT = path.resolve(opt.out); fs.mkdirSync(OUT, { recursive: true });
const AREAS: Record<string, number[]> = { madison: [-136, 184, -284, 80], w23: [-440, -136, -136, 80], tenderloin: [-640, -60, -800, -330], herald: [-920, -120, -1010, -800], garment: [-1000, -430, -1390, -1010], fifth: [-60, 330, -1010, -330] }; // x0, x1, z0, z1
const want = (opt.areas ?? 'madison,w23,tenderloin,herald').split(','), N = Number(opt.n ?? 10);
await page.goto(`${base}/?${GPU ? '' : 'webgl=1&'}quality=${opt.tier ?? 'high'}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=${opt.time ?? '13:00'}&weather=clear&cam=-29,1.58,-42,103.4,3.7${opt.q ? '&' + opt.q : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await page.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
const go = (p: number[]) => page.evaluate((q) => (window as any).__T74.setCamera(...q), p);
/** tiles, fronts within 60 m, rooms and programs all in, 4 drawn frames in a row */
const quiet = async () => { let n = 0, last = -1; const end = Date.now() + 240_000; while (n < 4 && Date.now() < end) { const [f, busy] = await page.evaluate(`(() => { const T = __T74, H = T.world.heroes, c = T.camera.position, missing = [...H.heroes.values()].some((h) => { const b = h.box ?? H.boxOf(h.id); return Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[1]), Math.max(b[2] - c.z, 0, c.z - b[3])) < 60 && !H.heroIds.has(h.id); }); return [T.drawnFrames, !T.world.idle || missing || (T.builds?.skipped ?? 0) > 0 || (T.links?.stats?.pending ?? 0) > 0 || (T.interiors?.stats?.pending ?? 0) > 0]; })()`) as [number, boolean]; if (busy) n = 0; else if (f !== last) n++; last = f; await page.waitForTimeout(200); } return n >= 4; };
await quiet(); say('up');
for (const a of want) {
  const B = AREAS[a]; await go([(B[0] + B[1]) / 2, 60, (B[2] + B[3]) / 2, 0, -60]); await quiet(); // brings the area's fronts in
  const spots = await page.evaluate(([B, N]) => { const T = (window as any).__T74, H = T.world.heroes, all: { id: string; p: number[] }[] = [];
    for (const id of H.heroes.keys()) for (const [x, z, nx, nz, L] of H.frontsOf(id)) { if (L < 6) continue; const tx = -nz, tz = nx, s = Math.min(L / 2, 6), mx = x + tx * s, mz = z + tz * s; if (mx < B[0] || mx > B[1] || mz < B[2] || mz > B[3]) continue; const cx = mx + nx * 6, cz = mz + nz * 6; all.push({ id, p: [cx, (T.surfaceAt?.(cx, cz) ?? 0) + 1.6, cz, Math.atan2(nx, nz) * 180 / Math.PI, 0] }); }
    all.sort((p, q) => p.p[0] * 0.37 + p.p[2] - q.p[0] * 0.37 - q.p[2]); const pick: typeof all = [], step = all.length / (N as number); for (let i = 0; i < Math.min(N as number, all.length); i++) pick.push(all[Math.floor(i * step + step / 2)]); return pick; }, [B, N] as [number[], number]);
  let i = 0; for (const s of spots) { await go(s.p); const f = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${f + 4}`); const ok = await quiet(), file = path.join(OUT, `${a}_${String(i++).padStart(2, '0')}.png`); await page.screenshot({ path: file }); say(`${path.basename(file)} ${s.id} from ${s.p.map((v) => v.toFixed(1)).join(', ')}${ok ? '' : ' NOT SETTLED'}`); }
  if (!spots.length) { say(`${a}: no fronts found`); process.exitCode = 1; }
}
const ran = await page.evaluate('__T74.backend'); say(`backend ${ran}`); if (ran !== (GPU ? 'webgpu' : 'webgl2')) { say('FAIL: wrong backend'); process.exitCode = 1; }
await browser.close(); srv.close();
