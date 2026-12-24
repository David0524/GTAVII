/**
 * The pause hub in the real game on WebGL2, locally (board 14): every tab as a player meets it a few minutes into M1
 * (New game, the opening skipped to its end), at 1080p and iPhone landscape. Map: the sheet, the legend drawer (phone), a
 * place card. Then Pockets, Pocketbook, Paper, Business, Cars, Record, System (settings, saves).
 *   npx tsx tools/ui/pauseReal.ts --port 5242 --out shots/pause --tag before   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/pause')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'before'), ONLY = arg('--only', '');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, note: unknown = '') => { await page.waitForTimeout(1800); await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    await page.goto(`${base}/?quality=low`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 180_000, polling: 500 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(6000);
    const tab = (id: string) => ev(page, `window.__T74.ui.show('${id}');`);
    const sub = (re: string) => ev(page, `[...document.querySelectorAll('.t74-subtabs button')].find((b) => /${re}/i.test(b.textContent ?? ''))?.click();`);
    await tab('map'); await shot('1_map');
    if (touch) { await ev(page, `document.querySelector('.ms-pull')?.click();`); await shot('2_map_drawer'); await ev(page, `document.querySelector('.ms-pull')?.click();`); }
    await ev(page, `const s = window.__T74.ui.mapScreen, k = window.__T74.ui.model.discovery.known(); const pl = k.find((q) => /flatiron/i.test(q.name)) ?? k[0]; if (pl) s.map.onSelect({ place: pl });`); await shot('3_map_place');
    await tab('pockets'); await shot('4_pockets');
    await sub('pocketbook'); await page.waitForTimeout(1500); await shot('5_pocketbook');
    await tab('paper'); await shot('6_paper');
    await tab('business'); await shot('7_business');
    await tab('cars'); await shot('8_cars');
    await tab('record'); await shot('9_record');
    await tab('settings'); await shot('10_settings');
    await tab('saves'); await shot('11_saves');
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
