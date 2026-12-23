/** MiniMap cost under zoom changes (PERF: 61 ms redraws). On foot, then in a car with the speed sweeping the zoom, then
 *  a chase: the worst single draw and the mean, from the minimap's own clock. Plus a styled frame per size.
 *   npx tsx tools/ui/mmPerf.ts */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'shots/minimap'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch();
  for (const [n, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) {
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: touch ? 3 : 1, hasTouch: touch, isMobile: touch });
    await page.goto(`${base}/uilab.html?screen=hud&bg=frame&walk=1${touch ? '&touch=1' : ''}`); await page.waitForTimeout(2500);
    // plain JS (tsx would inject __name helpers into a function passed to the page)
    const r = await page.evaluate(`(async () => {
      const U = window.__UI, mm = U.ui.hud.minimap, H = U.host, p0 = H.player.bind(H);
      const orig = mm.draw.bind(mm); const ms = [];
      mm.draw = (f, dt) => { const t = performance.now(); orig(f, dt); ms.push(performance.now() - t); };
      let car = false, speed = 0, chase = false;
      H.player = () => Object.assign({}, p0(), { inVehicle: car, speed });
      const heat0 = H.heat.bind(H); H.heat = () => (chase ? Object.assign({}, heat0(), { phase: 'pursuit' }) : heat0());
      const wait = (t) => new Promise((res) => setTimeout(res, t));
      await wait(1500); car = true;
      for (let i = 0; i < 40; i++) { speed = (i % 10) * 3; await wait(100); }
      car = false; chase = true; await wait(1500); chase = false; await wait(1000);
      ms.sort((a, b) => b - a);
      return { frames: ms.length, worst: +ms[0].toFixed(2), p99: +ms[Math.floor(ms.length * 0.01)].toFixed(2), mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(3) };
    })()`);
    console.log(n, JSON.stringify(r));
    const box = await page.locator('.t74-minimap').boundingBox();
    if (box) await page.screenshot({ path: path.join(OUT, `minimap_${n}.png`), clip: { x: Math.max(0, box.x - 20), y: Math.max(0, box.y - 30), width: box.width + 40, height: box.height + 50 } });
    await page.close();
  }
  await browser.close();
});
process.exit(0);
