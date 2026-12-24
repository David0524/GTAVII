/** Waits for live traffic to drive through a steam plume and takes the picture: npx tsx tools/weather/wake.ts <dist> <out.jpg> */
import { chromium } from 'playwright';
import { serve } from './serve';
const { base, close } = await serve(process.argv[2]), out = process.argv[3];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.setDefaultTimeout(400_000);
await p.goto(`${base}/?webgl=1&quality=low&fresh=1&title=0&hud=0&minimap=0&hud=0&time=21:50&weather=clear&wetness=0.9&seed=1974&autoq=0&warm=0&look=hdr&clouds=broken&cam=${process.argv[4] ?? '-30,1.9,-29,80,2'}`);
await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(6000);
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
await p.evaluate(`(() => { const T = window.__T74; T.best = []; const s = T.steam, u = s.update.bind(s); s.update = (dt, ...a) => { u(T.held ? 0 : dt, ...a); if (s.wakes.some((w) => w.z > 0.6)) T.held = true; s.wakes.forEach((w, i) => { if (w.z > (T.best[i]?.z ?? 0)) T.best[i] = { x: +w.x.toFixed(2), y: +w.y.toFixed(2), z: +w.z.toFixed(2) }; }); }; })()`);
let hit = false;
try { await p.waitForFunction('window.__T74.held', undefined, { timeout: 240_000, polling: 'raf' }); hit = true; await p.evaluate('window.__T74.freeze(true)'); await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(2500); await p.screenshot({ path: out, type: 'jpeg', quality: 92 }); } catch { /* none came */ }
console.log(hit ? 'a car went through' : 'no car came', await p.evaluate('JSON.stringify(window.__T74.best)'));
await b.close(); close();
