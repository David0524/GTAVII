/**
 * Pictures of the running game from the places the reference photographs were taken, to hold beside them.
 *   npx vite build --outDir <dist>            on the branch to be judged
 *   npx tsx tools/research/game_view.ts <dist> <views.json> <outDir> [--only=a,b] [--part=1/2] [--time=13:00] [--empty]
 *   --scale=1: with the clock running (some houses are cut out of the plain city model only as game time passes); --wait=60: seconds to wait then
 *   --empty: as few cars and walkers as the game allows (0 counts as unset there), so that nothing hides a front
 * views.json: { name: { at: [x, eye height above the sidewalk, z], to: [x, height, z], fov?, size?: [w, h], time? } }
 * WebGL2 on the processor: right for shapes, windows and color relations, says nothing about speed. A view that never settles is reported.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--')), opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => [...a.slice(2).split('='), ''].slice(0, 2)));
const [dist, file, out] = pos; if (!out) { console.error('usage: game_view.ts <dist> <views.json> <outDir>'); process.exit(1); }
const views = JSON.parse(fs.readFileSync(file, 'utf8')), [k, n] = (opt.part ?? '1/1').split('/').map(Number);
const names = Object.keys(views).filter((v) => !opt.only || opt.only.split(',').includes(v)).filter((_, i) => i % n === k - 1);
fs.mkdirSync(out, { recursive: true });
const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const root = path.resolve(dist), srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url!, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
for (const v of names) {
  const s = views[v], [w, h] = s.size ?? [900, 1200], t0 = Date.now(), page = await browser.newPage({ viewport: { width: 240, height: 320 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(400_000); await page.addInitScript('globalThis.__name = (f) => f;');
  try {
    const dx = s.to[0] - s.at[0], dz = s.to[2] - s.at[2], yaw = (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch = (Math.atan2(s.to[1] - s.at[1], Math.hypot(dx, dz)) * 180) / Math.PI;
    const q = new URLSearchParams({ webgl: '1', quality: 'high', look: 'hdr', gi: '1', clouds: 'clear', fresh: '1', title: '0', hud: '0', minimap: '0', sound: '0', seed: '1974', autoq: '0', adaptive: '0', warm: '0', timescale: opt.scale ?? '0', time: s.time ?? opt.time ?? '13:00', weather: 'clear', camrel: '1', ...(opt.empty === undefined ? {} : { maxveh: '1', peds: '1' }), cam: `${s.at.join(',')},${yaw.toFixed(2)},${pitch.toFixed(2)}` });
    await page.goto(`http://localhost:${(srv.address() as any).port}/?${q}`);
    await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
    const idle = () => Promise.race([page.evaluate('__T74.whenIdle()').then(() => true, () => false), new Promise<boolean>((r) => setTimeout(() => r(false), 200_000))]);
    const a = await idle(); await page.setViewportSize({ width: w, height: h });
    await page.evaluate((fov) => { const c = (window as any).__T74.camera; if (fov) { c.fov = fov; c.updateProjectionMatrix(); } }, s.fov ?? 0);
    const b = await idle(), f0 = (await page.evaluate('__T74.drawnFrames')) as number; await page.waitForFunction(`__T74.drawnFrames >= ${f0 + 4}`, undefined, { polling: 200 });
    const lit = await page.waitForFunction('(__T74.gi?.mix ?? 1) >= 1', undefined, { polling: 500, timeout: 300_000 }).then(() => true, () => false); // the light off walls and ground fades in
    if (opt.wait) await page.waitForTimeout(+opt.wait * 1000);
    const at = await page.evaluate('(({x,y,z}) => [x,y,z].map((v) => +v.toFixed(1)))(__T74.camera.position)') as number[];
    await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}' });
    await page.screenshot({ path: path.join(out, `${v}.png`), timeout: 240_000 });
    console.log(v, a && b && lit ? 'settled' : 'NOT SETTLED', `${((Date.now() - t0) / 1000).toFixed(0)} s, camera ${at.join(' ')}${Math.hypot(at[0] - s.at[0], at[2] - s.at[2]) > 1 ? ' MOVED' : ''}`);
  } catch (e) { failed = 1; console.log(v, 'FAILED', (e as Error).message.slice(0, 300)); }
  await page.close();
}
await browser.close(); srv.close(); srv.closeAllConnections(); process.exit(failed);
