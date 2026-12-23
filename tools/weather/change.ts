/** One whole change of weather in the running game, nothing pinned: dry, the rain starts and soaks the street, stops, and hours
 *  pass until it is dry. Pictures at each stage and a log of rain and wetness.
 *    npx tsx tools/weather/change.ts <dist> <out> [soaked]   soaked: only the second half, starting on a street already soaked by rain   (WebGL2, High, sim=0: ~2 minutes of game time in software frames) */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [dist, out, half] = process.argv.slice(2), PORT = 8811; fs.mkdirSync(out, { recursive: true });
const srv = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 3000));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(400_000);
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&time=18:00&weather=clear&seed=1974&autoq=0&warm=0&look=hdr&clearhold=0&sim=0&cam=-22,1.62,-33,94.5,4.7`);
  await p.waitForFunction('window.__T74'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`); await p.evaluate('window.__T74.whenIdle()');
  const T0 = Date.now(), log: string[] = [], read = () => p.evaluate('({ rain: __T74.weather.rain, wet: __T74.weather.wet, m: __T74.worldClock.minutes, k: __T74.worldClock.weather })') as Promise<{ rain: number; wet: number; m: number; k: string }>;
  const note = async (n: string) => { const w = await read(), l = `${n}: ${w.k}, clock ${Math.floor(w.m / 60)}:${String(Math.floor(w.m % 60)).padStart(2, '0')}, rain ${w.rain.toFixed(3)}, wet ${w.wet.toFixed(3)}`; log.push(l); console.log(`${((Date.now() - T0) / 1000).toFixed(0)} s`, l); fs.writeFileSync(`${out}/log.txt`, log.join('\n')); };
  const shot = async (n: string) => { await note(n); await p.setViewportSize({ width: 960, height: 540 }); const f = await p.evaluate('__T74.drawnFrames') as number; await p.waitForFunction(`__T74.drawnFrames > ${f + 3} && __T74.renderer.domElement.width > 192`); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 90 }); await p.setViewportSize({ width: 192, height: 108 }); };
  const until = (e: string) => p.waitForFunction(`(() => { const w = __T74.weather; return ${e}; })()`, undefined, { polling: 500 });
  if (half !== 'soaked') await shot('1_dry');
  await p.evaluate(`__T74.worldClock.weather = 'rain'`); if (half === 'soaked') await p.evaluate('Object.assign(__T74.weather, { rain: 0.7, wet: 0.96 })'); else { await until('w.wet > 0.2'); await shot('2_rain_starting'); await until('w.wet > 0.5'); await shot('3_soaking'); }
  await until('w.wet > 0.97'); await shot('4_soaked');
  await p.evaluate(`__T74.worldClock.weather = 'overcast'`); await until('w.rain === 0'); await shot('5_rain_over');
  // drying takes ~15 minutes of play: the clock moves on as it does when the player sleeps or waits
  for (const [n, t] of [['6_two_hours_later', '20:15'], ['7_four_hours_later', '22:15']] as const) { await p.evaluate(`__T74.setTime('${t}')`); await p.waitForTimeout(3000); await shot(n); }
  await p.evaluate(`__T74.worldClock.weather = 'clear'; __T74.setTime('23:59')`); await p.waitForTimeout(4000); await p.evaluate(`__T74.setTime('12:00')`); await p.waitForTimeout(4000); await shot('8_next_noon');
} finally { await b.close(); process.kill(-srv.pid!); }
