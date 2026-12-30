/**
 * Interiors x15 A/B harness (PERF plan, docs/perf/x15-plans/interiors.md): one fixed interior view, measured as PERF asks:
 * 5 consecutive frame times (min / median / max, SwiftShader proxy), draw calls, the runtime's cull stats, and a screenshot
 * for tools/interiors/deltae.py (CIEDE2000). Run each view with the lever off and on, interleaved, a few times.
 *
 *   npx tsx tools/interiors/perfab.ts "<gallery query>" out.png [--quality high] [--t 22:40] [--settle 5000] [--runs 3]
 * Prints one JSON line per run. Needs `npm run build` first.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { distCaption } from './distCheck';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const [q, out] = args;
const quality = opt('quality', 'high'), t = opt('t', '22:40'), settle = +opt('settle', '5000'), runs = +opt('runs', '1'), port = +opt('port', '4176');

const caption = distCaption(ROOT); console.log(caption);   // refuses a stale dist/ (oversight rig check)
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (let run = 0; run < runs; run++) {
    const page = await browser.newPage({ viewport: { width: +opt('w', '1280'), height: +opt('h', '720') }, deviceScaleFactor: 1 });
    await page.goto(`http://localhost:${port}/?interiors=1&webgl=1&quality=${quality}&t=${t}&${q}`);
    await page.waitForFunction(() => (window as any).__INT?.ready, null, { timeout: 180_000 });
    await page.waitForTimeout(settle);
    // a string, not a function: tsx's esbuild would inject its __name helper, which the page doesn't have
    const m = await page.evaluate(`new Promise((res) => {
      const d = window.__INT, ts = [], draws = [];
      const step = (now) => { ts.push(now); draws.push(d.renderer.info.render.drawCalls); if (ts.length < 6) requestAnimationFrame(step); else {
        const dt = ts.slice(1).map((v, i) => v - ts[i]).sort((a, b) => a - b), s = (d.interiors && d.interiors.stats) || {};
        res({ minMs: +dt[0].toFixed(1), medMs: +dt[2].toFixed(1), maxMs: +dt[4].toFixed(1), draws: Math.max(...draws), tris: d.renderer.info.render.triangles, visibleCells: s.visibleCells, cullMs: s.cullMs, drawCallsInt: s.drawCalls });
      } };
      requestAnimationFrame(step);
    })`) as Record<string, unknown>;
    if (run === 0 && out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await page.screenshot({ path: out }); }
    console.log(JSON.stringify({ run, quality, ...m, caption }));
    await page.close();
  }
} finally { await browser.close(); try { process.kill(-server.pid!, 'SIGTERM'); } catch { server.kill(); } }
