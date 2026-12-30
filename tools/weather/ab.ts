/** Two builds, the same standing views, in turns: the median time of a software frame, and a picture of each to lay side by side.
 *    npx tsx tools/weather/ab.ts <distA> <distB> <out> <tier> [rounds]     a dist may carry parameters: dist?hazepx=1 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve';
const [da, db, out, tier, rounds = '2'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const res: Record<string, number[]> = {};
for (let r = 0; r < +rounds; r++) for (const [n, d] of [['A', da], ['B', db]]) {
  const [dir, extra = ''] = d.split('?'), s = await serve(dir), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(400_000);
  await p.addInitScript('globalThis.__name = (f) => f;'); await p.goto(`${s.base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&seed=1974&autoq=0&warm=0&look=hdr&gi=${tier === 'low' ? 0 : 1}&timescale=0&time=13:00&sim=0&clouds=clear&hot=0&storm=0&steam=0&wind=0&weather=clear&cam=-20,1.7,-70,0,0&${extra}`);
  await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await p.evaluate('window.__T74.whenIdle()'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}' });
  for (const [v, js] of [['dry', '__T74.setCamera(-20,1.7,-70,0,-12)'], ['wall', '__T74.setCamera(-22,1.7,-33,85,3)'], ['wet', `__T74.setCamera(-20,1.7,-70,0,-12); __T74.worldClock.weather = 'overcast'; Object.assign(__T74.weather, { pinRain: 0, pinWet: 0.6 })`]] as const) {
    await p.evaluate(js); await p.waitForTimeout(9000);
    const ms = await p.evaluate(`(async () => { const T = __T74, o = []; let f = T.drawnFrames, t = performance.now(); while (o.length < 24) { await new Promise((r) => requestAnimationFrame(r)); if (T.drawnFrames !== f) { const n = performance.now(); o.push((n - t) / (T.drawnFrames - f)); t = n; f = T.drawnFrames; } } o.sort((a, b) => a - b); return o[12]; })()`) as number;
    (res[`${v} ${n}`] ??= []).push(Math.round(ms)); if (!r) await p.screenshot({ path: `${out}/${v}_${n}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close(); s.close();
}
console.log(tier, JSON.stringify(res));
