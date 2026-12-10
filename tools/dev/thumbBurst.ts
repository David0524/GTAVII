/**
 * Thumbnails in flight together, then a resolution step (oversight 9.3, the 1080p black world). Low WebGL at 1920x1080
 * on SwiftShader, on the title (the game loop draws the city behind it): 3 car thumbnails (host.carThumb, vehicles)
 * and 3 item thumbnails (host.itemThumb, engine) at once, then AutoQuality's "resolution 90%" rung (1440x810 ->
 * 1296x729, the step UI filmed going black). Fails unless every thumbnail resolves, the renderer is back on the canvas
 * (no render target) after the burst, and the bare canvas (HUD hidden) stays lit (top 700 px mean >= MIN, default 25:
 * a lit street reads ~45-55, the black frames read 10-12) with the page still answering.
 * Before fb6a9888 + vehicles 4bbceff2 the burst left the renderer on a disposed 512x512 thumbnail target and the
 * resolution step hung the page.
 *   npx vite build && npx tsx tools/dev/thumbBurst.ts            (about 2 min)
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const PORT = Number(process.env.PORT ?? 4794), OUT = process.env.OUT ?? mkdtempSync(path.join(tmpdir(), 'thumbs-')), MIN = Number(process.env.MIN ?? 25);
const ROOT = path.resolve(import.meta.dirname, '../..');
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mean = (f: string) => Number(execFileSync('python3', ['-c', `from PIL import Image,ImageStat;im=Image.open('${f}').convert('L').crop((0,0,1920,700));print(round(ImageStat.Stat(im).mean[0],1))`]).toString().trim());
const fails: string[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${PORT}/?quality=low&webgl=1&time=12:30&warm=0`);
  await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
  await page.waitForFunction(() => !!(window as any).__T74?.autoq && !!(window as any).__T74?.host?.carThumb, null, { timeout: 60_000 });
  await page.evaluate(`(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st); })()`);
  const st = `(() => { const T = window.__T74, r = T.renderer, t = r.getRenderTarget(); return { target: t ? [t.width, t.height] : null, canvas: [r.domElement.width, r.domElement.height], clearAlpha: r.getClearAlpha(), lost: T.contextLost }; })()`;
  const shot = async (name: string) => {
    const f = `${OUT}/${name}.png`;
    await page.screenshot({ path: f, timeout: 30_000 }).catch((e) => { fails.push(`${name}: the page did not answer (${String(e).split('\n')[0]})`); });
    const m = (() => { try { return mean(f); } catch { return NaN; } })();
    const s = await page.evaluate(st).catch(() => null);
    console.log(name, 'mean', m, JSON.stringify(s));
    if (!(m >= MIN)) fails.push(`${name}: mean ${m}`);
    return s as { target: number[] | null } | null;
  };
  await shot('0_before');
  const res = await page.evaluate(`(() => { const h = window.__T74.host;
    const cars = [['bancroft', 'three-quarter'], ['tiverton', 'side'], ['butterfly', 'three-quarter']].map(([id, a]) => h.carThumb({ id, paint: null }, a));
    const items = ['item.revolver_service', 'item.snub', 'item.pump'].map((id) => h.itemThumb(id));
    return Promise.allSettled([...cars, ...items]).then((r) => r.map((x) => x.status === 'fulfilled' ? (x.value && x.value.size) : 'rejected: ' + String(x.reason).slice(0, 80)));
  })()`) as (number | string)[];
  console.log('thumbs', JSON.stringify(res));
  if (res.some((x) => typeof x !== 'number' || x < 500)) fails.push(`thumbnails: ${JSON.stringify(res)}`);
  await page.waitForTimeout(1500);
  const after = await shot('1_after_burst');
  if (after?.target) fails.push(`renderer left on a ${after.target.join('x')} render target after the burst`);
  // the rung's own switch (a Graphics-page change takes the same path; play steps no longer change the resolution, d11463bc)
  await page.evaluate(`(() => { const a = window.__T74.autoq; a['apply'](a.levels.findIndex((l) => l.name === 'resolution 90%'), 'thumbBurst'); })()`);
  await page.waitForTimeout(4000);
  const step = await shot('2_after_step');
  if (step?.target) fails.push(`render target ${step.target.join('x')} after the step`);
  if (errs.length) console.log('page errors:', errs.slice(0, 8).join(' | '));
} finally { await browser.close(); try { process.kill(-server.pid!); } catch { /* */ } }
console.log(fails.length ? `FAIL: ${fails.join('; ')} (shots in ${OUT})` : `PASS: 6 thumbnails at once, renderer back on the canvas, lit through the resolution step; shots in ${OUT}`);
process.exitCode = fails.length ? 1 : 0;
