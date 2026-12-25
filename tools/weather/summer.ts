/** The game's own weather, on its own dates (world/climate.ts):  npx tsx tools/weather/summer.ts <dist> <out> 1974-06-21@14:40,1974-07-04@14:00,… [tier] [cam] [extra&params]
 *  A moment written +N runs on from the one before it, N frames with the clock going: the fades between two skies. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve';
const [dist, out, list, tier = 'high', cam = '-20,3.5,-70,-2.1,3', extra = ''] = process.argv.slice(2), { base, close } = await serve(dist); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(600_000);
await p.addInitScript('globalThis.__name = (f) => f;'); p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&seed=1974&autoq=0&warm=0&look=hdr&gi=1&timescale=0&time=12:00&cam=${cam}&${extra}`);
await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await p.evaluate('window.__T74.whenIdle()');
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
const frames = async (n: number) => { const k = await p.evaluate('__T74.drawnFrames') as number; await p.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
let i = 0;
for (const at of list.split(',')) {
  const n = String(++i).padStart(2, '0');
  if (at[0] === '+') { await p.evaluate('__T74.worldClock.scale = 0.5'); await frames(+at.slice(1)); await p.evaluate('__T74.worldClock.scale = 1e-6'); }
  else {
    const [date, time] = at.split('@'); await p.evaluate(([d, t]) => { const T = (window as any).__T74; T.worldClock.scale = 0; T.worldClock.date = d; T.setTime(t); }, [date, time]);
    // the streets as wet as the hours before made them: weather.ts does that for a jump of the clock
    await frames(30); await p.waitForFunction('!__T74.atmosphere.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01', undefined, { polling: 200 }); await frames(30);
  }
  await p.waitForFunction('!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? __T74.gi.mix === 1))', undefined, { polling: 200 });
  await p.setViewportSize({ width: 960, height: 540 }); await frames(5); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 90 }); await p.setViewportSize({ width: 192, height: 108 });
  console.log(n, at, await p.evaluate(`JSON.stringify({ date: __T74.worldClock.date, min: Math.round(__T74.worldClock.minutes), weather: __T74.worldClock.weather, now: __T74.climate.now, rain: +__T74.weather.rain.toFixed(2), wet: +__T74.weather.wet.toFixed(2), overcast: +__T74.atmosphere.overcast.toFixed(2), sky: __T74.atmosphere.hdri && __T74.atmosphere.hdri.info })`));
}
await b.close(); close();
