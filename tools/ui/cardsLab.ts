/** The outcome cards (passed, failed, the hospital, custody, out of the precinct), 1080p and iPhone, for the period pass.
 *   npx tsx tools/ui/cardsLab.ts --tag before|after */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TAG = arg('--tag', 'before'), OUT = path.join(ROOT, 'shots/cards'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch();
  for (const [n, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    for (const [c, q, wait] of [['pass', 'mission=pass', 2200], ['fail', 'mission=fail', 1600], ['hospital', 'outcome=hospital', 2400], ['custody', 'outcome=custody', 1600], ['released', 'outcome=released', 2400]] as const) {
      const page = await b.newPage({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 3 : 1 });
      await page.goto(`${base}/uilab.html?screen=hud&bg=frame&${q}${touch ? '&touch=1' : ''}`); await page.waitForTimeout(1500 + wait);
      await page.screenshot({ path: path.join(OUT, `${TAG}_${n}_${c}.png`) }); await page.close();
    }
  }
  await b.close();
});
process.exit(0);
