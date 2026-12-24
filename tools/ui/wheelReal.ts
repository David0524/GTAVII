/**
 * The weapon wheel in the real game on WebGL2 (oversight: prove the slots show the engine's itemThumb renders; headless
 * WebGPU can't read them back). Hides navigator.gpu so three's WebGPURenderer falls back to WebGL2, starts a game, gives
 * the lead a few guns and opens the wheel.
 *   npx tsx tools/ui/wheelReal.ts --port 5234 --out shots/hud2/real
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const outArg = process.argv.indexOf('--out'); const OUT = path.join(ROOT, outArg > 0 ? process.argv[outArg + 1] : 'shots/hud2/real');
fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of [['real_wheel_hd', { width: 1920, height: 1080 }, false], ['real_wheel_phone', { width: 844, height: 390 }, true]] as const) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined })');
    const page = await ctx.newPage();
    page.on('console', (m) => { if (/itemThumb|error/i.test(m.text())) console.log('  [page]', m.text().slice(0, 200)); });
    await page.goto(`${base}/?title=0&quality=low`);
    await page.waitForFunction(() => (window as any).__T74?.gameplay?.g && (window as any).__T74.ui?.state === 'play', null, { timeout: 600_000, polling: 2000 });
    const r = await page.evaluate(`(async () => {
      const T = window.__T74, g = T.gameplay.g, H = T.ui.cinema.host, lead = H.player().lead;
      // the build's own catalogue (gameplay feddd9a9): give by item id; four of different classes
      const cat = g.weaponCatalog ? g.weaponCatalog() : [];
      const pick = []; for (const cls of ['handgun', 'shotgun', 'rifle', 'melee']) { const w = cat.find((c) => c.class === cls && !pick.includes(c)); if (w) pick.push(w); }
      for (const w of pick) g.giveItem(lead, w.item, 1);
      const tried = pick.map((w) => w.item);
      const guns = H.inventory().items.filter((i) => i.kind === 'weapon').map((i) => i.id);
      const th = H.itemThumb ? await H.itemThumb('weapon.snub').then((b) => 'blob ' + b.size + ' ' + b.type, (e) => 'rejected ' + e) : 'no itemThumb';
      T.ui.show('weapons');
      return { tried, guns, renderer: T.renderer?.backend?.isWebGLBackend ? 'webgl2' : (T.renderer?.backend?.constructor?.name ?? '?'), th };
    })()`);
    console.log(name, JSON.stringify(r));
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
