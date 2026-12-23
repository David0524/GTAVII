/**
 * Title to play in the real game on WebGL2 (HUD pass 3 item 7): the title over the live city, New game, and a strip of
 * frames through the hand-off (title fade, M1's opening or the first gameplay frame), at 1080p and iPhone landscape.
 * Local only (no Vercel build).
 *   npx tsx tools/ui/titleReal.ts --port 5236 --out shots/hud3/title   [--only hd|phone] [--frames 24] [--every 400] [--end]
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/hud3/title')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = arg('--only', ''), FRAMES = +arg('--frames', '24'), EVERY = +arg('--every', '400');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined })');
    const page = await ctx.newPage();
    page.on('console', (m) => { if (/error/i.test(m.type()) || /error/i.test(m.text())) console.log('  [page]', m.text().slice(0, 200)); });
    const t0 = Date.now(); const log: string[] = [];
    const state = () => page.evaluate(() => { const T = (window as any).__T74; const t = document.querySelector('.t74-screen') as HTMLElement | null;
      return `${T?.ui?.state ?? '-'} title:${t ? getComputedStyle(t).opacity + '/' + t.style.display : 'none'} veil:${(() => { const v = document.querySelector('.t74-veil'); return v ? getComputedStyle(v).opacity.slice(0, 4) : '-'; })()} cine:${!!(window as any).__T74?.ui?.cinema?.playing}`; }).catch(() => '?');
    await page.goto(`${base}/?quality=low`);
    await page.waitForTimeout(2500); await page.screenshot({ path: path.join(OUT, `${name}_00_loading.png`) }); log.push(`loading ${await state()}`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `${name}_01_title.png`) }); log.push(`title ready +${((Date.now() - t0) / 1000) | 0}s ${await state()}`);
    const clicked = await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? '')); b?.click(); return b?.textContent?.trim() ?? 'none'; });
    log.push(`clicked ${clicked}`);
    // --end: jump the opening to its last seconds to film its hand-off into play
    if (process.argv.includes('--end')) {
      await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 120_000, polling: 500 });
      await page.waitForTimeout(1500);
      log.push('seek ' + await page.evaluate(() => { const c = (window as any).__T74.ui.cinema; const d = c.tl.duration; c.seek(d - 4); return `${d.toFixed(1)}s -> ${(d - 4).toFixed(1)}s`; }));
    }
    const s0 = Date.now();
    for (let f = 0; f < FRAMES; f++) {
      const at = Date.now() - s0;
      await page.screenshot({ path: path.join(OUT, `${name}_f${String(f).padStart(2, '0')}.png`) });
      log.push(`f${f} +${at}ms ${await state()}`);
      await page.waitForTimeout(Math.max(0, EVERY - (Date.now() - s0 - at)));
    }
    fs.writeFileSync(path.join(OUT, `${name}.log`), log.join('\n') + '\n'); console.log(name, '\n' + log.join('\n'));
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
