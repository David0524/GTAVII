/** Phone lab frames (Phone.ts): the booth's dial (open, a contact's calls, ringing, answered, wanted, late) and the four
 *  slips (desk pad, service slip, office memo, under the door), 1080p and iPhone.  npx tsx tools/ui/phoneLab.ts */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'shots/phone/lab'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch();
  for (const [name, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    const run = async (n: string, q: string, steps: (p: import('playwright').Page) => Promise<void> = async () => {}) => {
      const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${base}/uilab.html?screen=hud&bg=frame${touch ? '&touch=1' : ''}&${q}`);
      await page.waitForTimeout(2200);
      await page.evaluate(() => (window as any).__UI.host.emit('subtitle', { speaker: 'Teddy', text: 'Come on, pick up.', seconds: 20 }));
      await steps(page); await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `${n}_${name}.png`) }); await ctx.close();
    };
    const tap = async (p: import('playwright').Page, sel: string) => { const l = sel.includes('nth=') ? p.locator(sel) : p.locator(sel).first(); if (touch) await l.tap(); else await l.click(); };
    await run('1_booth', 'booth=1');
    await run('2_contact', 'booth=1', async (p) => tap(p, '.bd-row[data-k="c"]'));
    await run('3_ringing', 'booth=1', async (p) => { await tap(p, '.bd-row[data-k="c"]'); await tap(p, '.bd-call'); await p.waitForTimeout(300); });
    await run('4_answered', 'booth=1', async (p) => { await tap(p, '.bd-row[data-k="c"]'); await tap(p, '.bd-call'); await p.waitForTimeout(2200); });
    await run('4b_rangout', 'booth=1', async (p) => { await tap(p, '.bd-row[data-k="c"] >> nth=1'); await p.locator('.bd-call').first().click(); await p.waitForTimeout(2200); });
    await run('5_callin', 'booth=1', async (p) => { await tap(p, '.bd-ch'); await p.waitForTimeout(2200); });
    await run('6_wanted', 'booth=wanted');
    for (const s of ['desk', 'service', 'office', 'underDoor']) await run(`7_slip_${s}`, `slip=${s}`);
  }
  await browser.close();
});
process.exit(0);
