/**
 * The period card under a busy main thread (P0 live 3a883d02): New game, the card up, then a 6 s busy loop on the main
 * thread; screenshots before, during and after. The creep under the rule must keep moving during the loop (compositor).
 *   npx tsx tools/ui/cardBusy.ts --out shots/cardbusy
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'shots/cardbusy'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined });');
  const page = await ctx.newPage();
  await page.goto(`${base}/?quality=low&webgl=1`);
  await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
  await page.evaluate(`[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click()`);
  await page.waitForFunction(() => document.querySelector('.t74-veil')?.classList.contains('card'), null, { timeout: 120_000 });
  await page.waitForTimeout(4000);
  const creep = () => page.evaluate(`(() => { const b = document.querySelector('.t74-veil .vl-rule b'); return b ? +getComputedStyle(b).transform.split('(')[1]?.split(',')[0] : null; })()`).catch(() => 'busy');
  const w = async (n: string) => { await page.screenshot({ path: path.join(OUT, `${n}.png`), clip: { x: 440, y: 260, width: 400, height: 200 }, timeout: 30_000 }).catch((e) => console.log(n, 'shot failed', String(e).slice(0, 80))); };
  console.log('before', await creep()); await w('0_before');
  void page.evaluate(`setTimeout(() => { const t = performance.now() + 6000; while (performance.now() < t) {} }, 0)`); // the main thread held 6 s
  await page.waitForTimeout(1500); await w('1_busy_1s'); await page.waitForTimeout(3000); await w('2_busy_4s');
  await page.waitForTimeout(3000); console.log('after', await creep()); await w('3_after');
  await b.close();
});
process.exit(0);
