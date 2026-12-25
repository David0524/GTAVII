/** Waits for lightning and takes the street at its brightest and just before: npx tsx tools/weather/strike.ts <dist> <outdir> [time=21:50] [tier=high] [cam] [extra query] */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve';
const [dist, out, time = '21:50', tier = 'high', cam = '-26,1.9,-29,90,8', q = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const { base, close } = await serve(dist);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(400_000);
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log(m.text().slice(0, 600)); });
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&sim=0&time=${time}&timescale=0&weather=rain&wetness=1&rain=1&storm=1&seed=1974&autoq=0&warm=0&look=hdr&cam=${cam}${q}`);
await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForFunction('!window.__T74.gi || ((window.__T74.gi.slices = 9999), window.__T74.gi.settled ?? window.__T74.gi.mix === 1)'); await p.waitForTimeout(3000);
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
const shot = async (n: string) => { await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForFunction('window.__T74.renderer.domElement.width > 192'); await p.evaluate('window.__T74.n0 = window.__T74.drawnFrames'); await p.waitForFunction('window.__T74.drawnFrames > window.__T74.n0 + 3'); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 92 }); await p.setViewportSize({ width: 192, height: 108 }); };
await shot('before');
// a strike of the game's own kind, held at its first instant: a software renderer would never catch one
for (const [name, want] of [['near', '(s) => s.ground && s.distance < 1600'], ['far', '(s) => s.ground && s.distance > 2500 && s.distance < 5000']] as const) {
  console.log(name, await p.evaluate(`(() => { const T = window.__T74, S = T.storm, f = T.camera.getWorldDirection(T.camera.position.clone()), at = Math.atan2(f.z, f.x), ok = ${want}; for (let i = 1; i < 90000; i++) { const s = S.make(i), d = Math.atan2(Math.sin(s.bearing - at), Math.cos(s.bearing - at)); if (ok(s) && Math.abs(d) < 0.12) { S.hold = s; return JSON.stringify(s); } } return 'none'; })()`));
  await shot(name);
}
await b.close(); close();
