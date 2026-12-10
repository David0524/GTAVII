/** The device-loss card in the lab, iPhone and 1080p: npx tsx tools/ui/picOutLab.ts */
import { chromium, devices } from 'playwright';
import path from 'node:path'; import fs from 'node:fs';
import { withServer } from './shots';
const OUT = path.join(process.cwd(), 'shots/picout'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, opt] of [['phone', { ...devices['iPhone 13'], viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 } }], ['hd', { viewport: { width: 1920, height: 1080 } }]] as const) {
    const ctx = await b.newContext(opt as object); const page = await ctx.newPage();
    await page.goto(`${base}/uilab.html?screen=hud&bg=frame${name === 'phone' ? '&touch=1' : ''}`);
    await page.waitForFunction('!!window.__UI', null, { timeout: 120_000 }); await page.waitForTimeout(1500);
    await page.evaluate('window.__UI.host.loseGraphics("lab")'); await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${name}_0_saving.png`) }); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, `${name}_1_ready.png`) });
    const nav = page.waitForEvent('framenavigated', { timeout: 10_000 }).then(() => 'reloaded').catch(() => 'no reload');
    await page.mouse.click(100, 100); console.log(name, await nav, await page.evaluate('sessionStorage.getItem("t74.resumeAfterGraphicsLost")'));
    await ctx.close();
  }
  await b.close();
});
