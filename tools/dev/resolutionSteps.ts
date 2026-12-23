/**
 * Resolution steps keep a lit frame (oversight 9.3, the 1080p black world UI filmed after AutoQuality's resolution step).
 * Low WebGL at 1920x1080 on SwiftShader: step AutoQuality to 60% and back to the preset twice, screenshot the bare canvas
 * (HUD hidden) after each, and fail unless every frame's top 700 px mean is >= MIN (default 25; a lit street reads ~45-50,
 * UI's black frames read 10-12). Prints the renderer state with each step.
 *   npx vite build && npx tsx tools/dev/resolutionSteps.ts            (on the title: about 1 min)
 *   PLAY=1 npx tsx tools/dev/resolutionSteps.ts                        (New game, cutscene skipped, in play: ~10 min)
 *   STEPS='preset,resolution 90%,...' SETTLE=ms OUT=dir Q='extra=params'
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const PORT = Number(process.env.PORT ?? 4793), OUT = process.env.OUT ?? mkdtempSync(path.join(tmpdir(), 'resstep-')), MIN = Number(process.env.MIN ?? 25);
const ROOT = path.resolve(import.meta.dirname, '../..');
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mean = (f: string) => execFileSync('python3', ['-c', `from PIL import Image,ImageStat;im=Image.open('${f}').convert('L').crop((0,0,1920,700));print(round(ImageStat.Stat(im).mean[0],1))`]).toString().trim();
try {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${PORT}/?quality=low&webgl=1&time=12:30&${process.env.Q ?? ''}`);
  await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
  await page.waitForFunction(() => !!(window as any).__T74?.autoq, null, { timeout: 60_000 });
  if (process.env.PLAY === '1') {
    await page.evaluate(`[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click()`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 300_000, polling: 500 });
    await page.evaluate(`(() => { const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3); })()`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 300_000, polling: 1000 });
  }
  await page.evaluate(`(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st); })()`);
  const diag = `(() => { const T = window.__T74, r = T.renderer, v = new T.THREE.Vector4(), s = new T.THREE.Vector2(); r.getViewport(v); r.getSize(s);
    const pf = T.postfx, rt = r.getRenderTarget();
    return { aq: T.autoq && T.autoq.describe(), pr: r.getPixelRatio(), size: [s.x, s.y], vp: [v.x, v.y, v.z, v.w].map(Math.round), canvas: [r.domElement.width, r.domElement.height], rt: rt ? [rt.width, rt.height] : null,
      aspect: +T.camera.aspect.toFixed(3), calls: r.info.render.calls, tris: r.info.render.triangles, lost: T.contextLost, guard: T.frameGuard ? [...T.frameGuard.errors].slice(0, 3) : null, cam: [T.camera.position.x, T.camera.position.y, T.camera.position.z].map(Math.round) }; })()`;
  const fails: string[] = [];
  const steps = (process.env.STEPS ?? 'preset,resolution 60%,preset,resolution 60%,preset').split(',');
  for (const [i, s] of steps.entries()) {
    // apply() is AutoQuality's own level switch (the same call its ladder makes); in play the ladder may also step itself
    if (s !== 'none') await page.evaluate(`(() => { const a = window.__T74.autoq; const k = a.levels.findIndex((l) => l.name === ${JSON.stringify(s)}); if (k < 0) throw new Error('no rung ' + ${JSON.stringify(s)}); a['apply'](k, 'resolutionSteps'); })()`);
    await page.waitForTimeout(Number(process.env.SETTLE ?? 6000));
    const f = `${OUT}/blk_${i}.png`; await page.screenshot({ path: f });
    const m = Number(mean(f)); if (!(m >= MIN)) fails.push(`${i} ${s}: mean ${m}`);
    console.log(i, s, 'mean', m, JSON.stringify(await page.evaluate(diag)));
  }
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  console.log(fails.length ? `FAIL: ${fails.join('; ')} (shots in ${OUT})` : `PASS: every frame lit (>= ${MIN}); shots in ${OUT}`);
  process.exitCode = fails.length ? 1 : 0;
} finally { await browser.close(); try { process.kill(-server.pid!); } catch { /* */ } }
