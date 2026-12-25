/** Lab frames of the subway and cab screen (Travel): 1080p and a phone.   npx tsx tools/ui/travelLab.ts --port 5244 --out shots/travel */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..'), arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, OUT = path.resolve(ROOT, arg('--out', 'shots/travel')); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch();
  for (const [name, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) for (const st of ['subway', 'cab', 'broke']) {
    const page = await (await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch })).newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.goto(`${base}/uilab.html?screen=hud&travel=${st}${touch ? '&touch=1' : ''}`); await page.waitForSelector('.tv-row'); await page.waitForTimeout(3500);
    const row = page.locator('.tv-row').nth(st === 'subway' ? 3 : 0); if (!touch) await row.hover(); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, `${st}_${name}.png`) });
    if (touch) await row.tap(); else await row.click(); await page.waitForTimeout(1100); await page.screenshot({ path: path.join(OUT, `${st}_go_${name}.png`) });
    await page.waitForTimeout(2200); console.log(st, name, 'screen open:', await page.evaluate("getComputedStyle(document.querySelector('.u-travel')).display !== 'none'"), 'black:', await page.evaluate("getComputedStyle(document.querySelector('.tv-veil')).opacity")); await page.context().close();
  }
  await browser.close();
});
process.exit(0);
