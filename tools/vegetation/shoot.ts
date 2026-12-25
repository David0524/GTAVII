/**
 * Vegetation captures: starts the vite dev server (or uses --url), opens veglab.html (or the game) per shot with
 * WebGL2 (headless WebGPU on SwiftShader loses its device), waits for __veg.ready (or the game's settle), writes JPGs.
 *   npx tsx tools/vegetation/shoot.ts <out_dir> "<name>|<query>" ...   [--page veglab.html|index.html] [--w 1280 --h 720] [--wait ms]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const board = args.includes('--board'); if (board) args.splice(args.indexOf('--board'), 1); // approval boards: autoq=0 (full resolution, slower)
const page0 = opt('page', 'veglab.html'), W = Number(opt('w', '1280')), Hh = Number(opt('h', '720')), wait = Number(opt('wait', '1500')), port = Number(opt('port', '5179'));
const [outDir, ...shots] = args;
fs.mkdirSync(outDir, { recursive: true });
const ROOT = path.resolve(import.meta.dirname, '../..');
// reuse a dev server already on the port, else start one
const up = await fetch(`http://localhost:${port}/${page0}`).then((r) => r.ok).catch(() => false);
const server = up ? null : spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
if (server) { server.stdout!.resume(); server.stderr!.resume(); } // drain pipes; readiness is polled over HTTP below
for (let i = 0; server && i < 120; i++) { if (await fetch(`http://localhost:${port}/${page0}`).then((r) => r.ok).catch(() => false)) break; await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
try {
  for (const s of shots) {
    const [name, q] = s.split('|');
    const page = await browser.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1 });
    const logs: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text()); }); page.on('pageerror', (e) => logs.push(String(e)));
    const t0 = Date.now();
    const game = page0 === 'index.html';
    await page.goto(game ? `http://localhost:${port}/?webgl=1&fresh=1&title=0&hud=0&minimap=0&camrel=1&timescale=0&${board ? 'autoq=0&' : ''}${q}` : `http://localhost:${port}/${page0}?webgl=1&nohud=1&${q}`, { timeout: 180000 });
    if (game) {
      page.setDefaultTimeout(600000);
      await page.waitForFunction(() => (window as any).__T74, null, { timeout: 300000, polling: 1000 });
      await page.evaluate(() => (window as any).__T74.whenIdle());
      // trees: wait until the vegetation field has built its buckets (or give up: blob fallback)
      await page.waitForFunction(() => { let f: any = null; (window as any).__T74.scene.traverse((o: any) => { if (o.userData?.field) f = o.userData.field; }); return !f || f.complete; }, null, { timeout: 120000, polling: 1000 }).catch(() => undefined);
      await page.evaluate(() => (window as any).__T74.frames.reset());
    } else await page.waitForFunction(() => (window as any).__veg?.ready, null, { timeout: 300000, polling: 500 });
    await page.waitForTimeout(wait);
    // settle the heap before reading it (usedJSHeapSize without a GC swings by tens of MB)
    await page.evaluate(async () => { for (let i = 0; i < 3; i++) { (window as any).gc?.(); await new Promise((r) => setTimeout(r, 300)); } });
    // precise heap via CDP (performance.memory is bucketed in Chromium): collect garbage, then read V8's used size
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
    const hu = (await cdp.send('Runtime.getHeapUsage')) as { usedSize: number; embedderHeapUsedSize?: number; backingStorageSize?: number };
    const heapUsed = hu.usedSize; // V8 heap; ArrayBuffer backing stores (geometry, textures in flight) are reported apart
    const backingMB = +(((hu.backingStorageSize ?? 0) + (hu.embedderHeapUsedSize ?? 0)) / 1048576).toFixed(1);
    const stats0 = await page.evaluate(() => {
      const w = window as any;
      if (!w.__T74) return w.__veg.stats;
      let f: any = null; w.__T74.scene.traverse((o: any) => { if (o.userData?.field) f = o.userData.field; });
      const i = w.__T74.renderer.info.render, s = w.__T74.frames.summary();
      return { vegHeap: w.__vegHeap, veg: f?.stats ?? 'blob fallback', drawCalls: i.drawCalls, triangles: i.triangles, avgMs: +s.avg.toFixed(1), heapMB: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576) };
    });
    const stats = typeof stats0 === 'object' && stats0 ? { ...stats0, heapMB: +(heapUsed / 1048576).toFixed(1), backingMB, liveMB: +(heapUsed / 1048576 + backingMB).toFixed(1) } : stats0;
    await page.screenshot({ path: path.join(outDir, `${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log(name, `${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(stats));
    if (logs.length) console.log('  console:', logs.slice(0, 5).join(' | ').slice(0, 600));
    await page.close();
  }
} finally { await browser.close(); server?.kill(); }
