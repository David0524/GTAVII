/**
 * Settings → Graphics in the real game (oversight 9.3), 1080p and iPhone landscape: the page in play (what's running,
 * Auto's pick, the tier plates), a tier picked by hand, then Run benchmark through engine's host.benchmark (9bc69f4a):
 * the panel while it runs and the table when it's done.
 *   npx tsx tools/ui/gfxReal.ts --out shots/gfxreal [--only hd|phone]   (T74_PREVIEW=1 for a built dist)
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/gfxreal')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = arg('--only', ''), NOBENCH = process.argv.includes('--no-bench'); // --no-bench: the page frames only
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, wait = 1200, note: unknown = '') => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(OUT, `${name}_${n}.png`), timeout: 90_000 }).catch(() => log.push(`${n} HUNG`)); log.push(`${n}: ${JSON.stringify(note)}`); console.log(name, n, JSON.stringify(note).slice(0, 300)); };
    await page.goto(`${base}/?quality=low&webgl=1`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 900_000, polling: 1000 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(6000);
    const gfx = () => ev(page, `const g = window.__T74.host.graphics && window.__T74.host.graphics(); return g ? { tier: g.tier, auto: g.auto, step: g.autoStep, size: [g.width, g.height, g.scale], backend: g.backend, restart: g.restartToApply, applies: g.applies } : 'no graphics()';`);
    // 1 the page in play
    await ev(page, `window.__T74.ui.show('settings');`); await page.waitForTimeout(900);
    await ev(page, `document.querySelector('.st-groups button[data-g="Graphics"]')?.click();`);
    await shot('1_graphics', 1500, await gfx());
    // 2 a tier picked by hand (Medium), the restart note if the engine wants one
    await ev(page, `const i = document.querySelectorAll('.st-tiers i')[2]; i && i.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));`);
    await shot('2_picked', 1200, await gfx());
    // put Auto back before benchmarking
    await ev(page, `const i = document.querySelectorAll('.st-tiers i')[0]; i && i.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));`);
    // 3-4 Run benchmark: the panel while it runs, then the table
    if (!NOBENCH) {
    await ev(page, `document.querySelector('.st-bench')?.click();`);
    await shot('3_bench_running', 6000, await ev(page, `const s = window.__T74.host.benchmark && window.__T74.host.benchmark.state(); return s ? { running: s.running, i: s.i, n: s.n, step: s.step } : 'no benchmark';`));
    await page.waitForFunction(() => !!(window as any).__T74?.host?.benchmark?.state()?.done, null, { timeout: 900_000, polling: 2000 }).catch(() => log.push('bench did not finish in 15 min'));
    const done = await ev(page, `const s = window.__T74.host.benchmark.state(); return { n: s.n, rows: (s.rows || []).length, report: (s.report || '').slice(0, 1200) };`);
    await shot('4_bench_done', 1500, done);
    }
    fs.writeFileSync(path.join(OUT, `${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
