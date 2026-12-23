/**
 * Settings → Graphics in the lab (oversight 9.3), iPhone landscape and 1080p: the page on Auto, Auto stepped down,
 * a tier you picked, the benchmark running and done. The mock host stands in for engine's host.graphics / benchmark.
 *   npx tsx tools/ui/gfxLab.ts [--port 5234]   → shots/gfx/{phone,hd}_N_*.png
 */
import { chromium, devices } from 'playwright';
import path from 'node:path'; import fs from 'node:fs';
import { withServer } from './shots';
const OUT = path.join(process.cwd(), 'shots/gfx'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [['phone', { ...devices['iPhone 13'], viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 } }, '&touch=1'], ['hd', { viewport: { width: 1920, height: 1080 } }, '']] as const;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, opt, extra] of SIZES) {
    const shot = async (page: import('playwright').Page, n: string) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${name}_${n}.png`) }); console.log(name, n); };
    const open = async (q: string) => {
      const ctx = await b.newContext(opt as object); const page = await ctx.newPage();
      await page.goto(`${base}/uilab.html?screen=settings&bg=frame${extra}${q}`);
      await page.waitForFunction('!!document.querySelector(".st-groups")', null, { timeout: 120_000 }); await page.waitForTimeout(800);
      await page.evaluate(`document.querySelector('.st-groups button[data-g="Graphics"]')?.click()`); await page.waitForTimeout(500);
      return { ctx, page };
    };
    // 1 Auto holding the full level
    let { ctx, page } = await open('&tier=high&autolevel=0'); await shot(page, '1_auto'); await ctx.close();
    // 2 Auto stepped down on a slow street, the tier row focused
    ({ ctx, page } = await open('&tier=medium&autolevel=2&scale=0.7'));
    await page.evaluate(`document.querySelector('.st-rows .t74-row')?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))`); await shot(page, '2_stepped'); await ctx.close();
    // 3 a tier picked by hand (tap the Medium plate), restart note
    ({ ctx, page } = await open('&tier=high&auto=0'));
    await page.evaluate(`(() => { const i = document.querySelectorAll('.st-tiers i')[2]; i?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); })()`); await shot(page, '3_picked'); await ctx.close();
    // 4-5 the benchmark: running, then done
    ({ ctx, page } = await open('&tier=high'));
    await page.evaluate(`document.querySelector('.st-bench')?.click()`); await page.waitForTimeout(1800); await shot(page, '4_bench_running');
    await page.waitForTimeout(5200); await shot(page, '5_bench_done'); await ctx.close();
  }
  await b.close();
});
process.exit(0);
