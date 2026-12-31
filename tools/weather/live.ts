/** One page, one view, several settings: (&at=x,z in the extra parameters puts the player there: near Madison Square the opening scene takes the camera) npx tsx tools/weather/live.ts <dist> <out> <date@time> "<cam>" <tier> "<extra params>" name="js" name="js" …   each js runs on top of those before it */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve';
const [dist, out, at, cam, tier, extra, ...sets] = process.argv.slice(2), { base, close } = await serve(dist); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(600_000);
await p.addInitScript('globalThis.__name = (f) => f;');
await p.addInitScript(`setInterval(() => { const u = window.__T74 && window.__T74.ui; if (u && !u.quiet) { u.quiet = true; u.playCutscene = async () => true; } const m = window.__T74 && window.__T74.missions; if (m && !m.quiet) { m.quiet = true; m.begin = () => {}; m.beginTriggered = () => {}; } }, 10)`); // no story scene takes the camera away
 p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 200), (e.stack ?? '').slice(0, 600)));
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&seed=1974&autoq=0&warm=0&look=hdr&timescale=0&clearhold=0&time=${at.split('@')[1]}&cam=${cam}&${extra}`);
await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await p.evaluate('window.__T74.whenIdle()');
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
const frames = async (n: number) => { const k = await p.evaluate('__T74.drawnFrames') as number; await p.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
const [date, time] = at.split('@'); await p.evaluate(([d, t]) => { const T = (window as any).__T74; T.worldClock.scale = 0; T.worldClock.date = d; T.setTime(t); }, [date, time]);
await frames(30); await p.waitForFunction('!__T74.atmosphere.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01', undefined, { polling: 200 }); await frames(30);
await p.waitForFunction('!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? __T74.gi.mix === 1))', undefined, { polling: 200 });
for (const s of sets) { const i = s.indexOf('='), n = s.slice(0, i), r = await p.evaluate(`(() => { const T = __T74; return JSON.stringify((() => { ${s.slice(i + 1)} })()); })()`); await frames(4);
  { const px = /(?:^|&)px=(\d+)x(\d+)/.exec(extra); await p.setViewportSize(px ? { width: +px[1], height: +px[2] } : /full=1/.test(extra) ? { width: 1920, height: 1080 } : { width: 960, height: 540 }); } await frames(5); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 92 }); await p.setViewportSize({ width: 192, height: 108 }); console.log(n, r); }
await b.close(); close();
