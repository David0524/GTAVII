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
const page0 = opt('page', 'veglab.html'), W = Number(opt('w', '1280')), Hh = Number(opt('h', '720')), wait = Number(opt('wait', '1500')), port = Number(opt('port', '5179'));
const [outDir, ...shots] = args;
fs.mkdirSync(outDir, { recursive: true });
const ROOT = path.resolve(import.meta.dirname, '../..');
// reuse a dev server already on the port, else start one
const up = await fetch(`http://localhost:${port}/${page0}`).then((r) => r.ok).catch(() => false);
const server = up ? null : spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
if (server) await new Promise<void>((res, rej) => { const t = setTimeout(() => rej(new Error('vite timeout')), 60000); server.stdout!.on('data', (d) => { if (String(d).includes('Local')) { clearTimeout(t); res(); } }); });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const s of shots) {
    const [name, q] = s.split('|');
    const page = await browser.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1 });
    const logs: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text()); }); page.on('pageerror', (e) => logs.push(String(e)));
    const t0 = Date.now();
    await page.goto(`http://localhost:${port}/${page0}?webgl=1&nohud=1&${q}`, { timeout: 180000 });
    await page.waitForFunction(() => (window as any).__veg?.ready, null, { timeout: 300000, polling: 500 });
    await page.waitForTimeout(wait);
    const stats = await page.evaluate(() => (window as any).__veg.stats);
    await page.screenshot({ path: path.join(outDir, `${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log(name, `${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(stats));
    if (logs.length) console.log('  console:', logs.slice(0, 5).join(' | ').slice(0, 600));
    await page.close();
  }
} finally { await browser.close(); server?.kill(); }
