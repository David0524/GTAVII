/** A cloud passing the sun, in steps of drift: the street, and the sky towards the sun from the same block.
 *  npx tsx tools/weather/cloudpass.ts <dist> <outdir> [time=17:00] [tier=high] [slides=200,240,280,320] [extra query] */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve';
const [dist, out, time = '17:00', tier = 'high', slides = '200,240,280,320', q = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const { base, close } = await serve(dist);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(400_000);
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 500)); });
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&sim=0&time=${time}&timescale=0&weather=clear&seed=1974&autoq=0&warm=0&look=hdr&clouds=broken&cam=-20,1.7,-70,0,4${q}`);
await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(4000);
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
const frames = async (n: number) => { await p.evaluate('window.__T74.n0 = window.__T74.drawnFrames'); await p.waitForFunction(`window.__T74.drawnFrames > window.__T74.n0 + ${n}`); };
const yaw = await p.evaluate(`(() => { const d = __T74.atmosphere.sunDir; return Math.atan2(-d.x, -d.z) * 180 / Math.PI; })()`) as number;
for (const s of slides.split(',').map(Number)) for (const [view, cam] of [['street', '-20,16.7,-70,0,4'], ['sun', `30,75,-120,${yaw.toFixed(1)},26`]] as const) {
  await p.setViewportSize({ width: 192, height: 108 }); await p.evaluate(`window.__T74.setCamera(${cam})`); await p.evaluate(`window.__T74.cloudSlide.set(${s}, 0)`); await frames(25);
  await p.evaluate(`window.__T74.cloudSlide.set(${s}, 0)`); await p.setViewportSize({ width: 960, height: 540 }); await p.waitForFunction('window.__T74.renderer.domElement.width > 192'); await frames(2);
  await p.screenshot({ path: `${out}/${view}_${String(s).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); console.log(view, s);
}
await b.close(); close();
