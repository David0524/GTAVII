/** The weapon readout (HUD, armed) and the radial wheel, 1080p and iPhone, for the period pass.
 *   npx tsx tools/ui/weaponLab.ts --tag before|after */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TAG = arg('--tag', 'before'), OUT = path.join(ROOT, 'shots/weapon'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch();
  for (const [n, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    const page = await b.newPage({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 3 : 1 });
    await page.goto(`${base}/uilab.html?screen=hud&bg=frame&thumbs=${process.argv.includes("--thumbs") ? 1 : 0}${touch ? '&touch=1' : ''}`); await page.waitForTimeout(2200);
    await page.evaluate(`window.__UI.ui.hud.ping('weapon', 30)`); await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${TAG}_${n}_readout.png`) });
    await page.evaluate(`window.__UI.ui.show('weapons')`); await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, `${TAG}_${n}_wheel.png`) });
    await page.close();
  }
  await b.close();
});
process.exit(0);
