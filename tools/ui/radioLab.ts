/** The police on the HUD: the dispatch line (radio feed), the five-step meter with its tier word, pursuit and searching,
 *  plus a dispatch caption in the subtitle slot; 1080p and iPhone, for the period pass.  npx tsx tools/ui/radioLab.ts --tag before|after */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TAG = arg('--tag', 'before'), OUT = path.join(ROOT, 'shots/radio'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch();
  for (const [n, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    for (const ph of ['pursuit', 'searching'] as const) {
      const page = await b.newPage({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 3 : 1 });
      await page.goto(`${base}/uilab.html?screen=hud&bg=frame&heat=${ph}${touch ? '&touch=1' : ''}`); await page.waitForTimeout(2200);
      await page.evaluate(`(() => { const U = window.__UI; U.host.emit('heat', { radio: ${JSON.stringify(ph === 'pursuit' ? 'Man running west on 23rd, white shirt, dark slacks. All cars.' : 'Lost him near Madison Square. Cars hold the corners.')} });
        U.ui.hud.subtitle('Car 14', ${JSON.stringify(ph === 'pursuit' ? 'Car one-four to Central, we\'ll swing by Broadway. Ten-four.' : 'Nothing on Twenty-fourth. Holding at the park.')}, 'ambient', 20); })()`);
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(OUT, `${TAG}_${n}_${ph}.png`) }); await page.close();
    }
  }
  await b.close();
});
process.exit(0);
