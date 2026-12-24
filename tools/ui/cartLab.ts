/** Board 16 lab frames: the street vendor's cart menu (VendorCart) over the lab's frame background, 1080p and iPhone.
 *   npx tsx tools/ui/cartLab.ts --port 5243 --out shots/shop/lab */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/shop/lab')); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch();
  for (const [name, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    for (const st of ['1', 'regular', 'closed']) {
      const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${base}/uilab.html?screen=hud&bg=frame&cart=${st}${touch ? '&touch=1' : ''}`);
      await page.waitForTimeout(2000);
      // a line of dialogue running under the menu: it must stay readable (oversight, board 16)
      await page.evaluate(() => (window as any).__UI.host.emit('subtitle', { speaker: 'Mayhew', text: 'Look at you. Same corner. You stood there so long the dogs knew you by name.', seconds: 8 }));
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT, `cart_${st}_${name}.png`) });
      if (st === '1') { // buy the frank (a tap on a phone), then the 'short' row
        const b = page.locator('.vc-row').first();
        if (touch) await b.tap(); else await b.click();
        await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `cart_bought_${name}.png`) });
      }
      await ctx.close();
    }
  }
  await browser.close();
});
process.exit(0);
