/** One whole change of weather in the running game, nothing pinned: dry, the rain starts and soaks the street, stops, and hours
 *  pass until it is dry. Pictures at each stage and a log of rain and wetness.
 *    npx tsx tools/weather/change.ts <dist> <out> [soaked | first | drive | save]   soaked: only the second half, from a soaked street · first: the
 *    first minute of rain, closely · drive: 600 m up Fifth at 20 m/s in the rain, how the height tiles are spread   (WebGL2, High, sim=0: ~2 minutes of game time in software frames) */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [dist, out, half] = process.argv.slice(2), PORT = 8811 + (process.pid % 500); fs.mkdirSync(out, { recursive: true });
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
  if (half === 'drive') {
    await p.evaluate(`__T74.worldClock.weather = 'rain'; Object.assign(__T74.weather, { pinRain: 0.7, pinWet: 1 })`);
    const res = await p.evaluate(`(async () => { const T = __T74, st = T.shelter.stats, rows = []; let n = T.drawnFrames, prev = st.tiles;
      const next = async () => { while (T.drawnFrames <= n) await new Promise((r) => requestAnimationFrame(r)); n = T.drawnFrames; };
      for (let i = 0; i < 80; i++) { await next(); } const t0 = st.tiles; prev = t0;
      for (let i = 0; i < 300; i++) { T.setCamera(-25, 1.7, -100 - i * 2, 0, 0); await next(); rows.push([st.tiles - prev, st.lastDraws]); prev = st.tiles; } // 2 m a frame: 40 m/s at 20 fps
      return { settledTiles: t0, drawnDuringDrive: st.tiles - t0, mostInOneFrame: Math.max(...rows.map((r) => r[0])), mostDraws: Math.max(...rows.filter((r) => r[0]).map((r) => r[1])), meanDraws: rows.filter((r) => r[0]).reduce((a, r) => a + r[1], 0) / Math.max(1, rows.filter((r) => r[0]).length) }; })()`);
    console.log(JSON.stringify(res)); fs.writeFileSync(`${out}/drive.json`, JSON.stringify(res)); await b.close(); process.kill(-srv.pid!); process.exit(0);
  }
  if (half === 'save') {
    // a real save written to the browser's store, the page closed and opened again on a dry clear day, and the save loaded
    await p.evaluate(`(async () => { __T74.worldClock.weather = 'overcast'; Object.assign(__T74.weather, { rain: 0, wet: 0.7 }); await __T74.saves.save('manual-3'); })()`); await note('saved');
    await p.reload(); await p.waitForFunction('window.__T74'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
    await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`); await p.evaluate('window.__T74.whenIdle()'); await shot('s1_reopened_dry');
    const d = await p.evaluate(`(async () => { const d = await __T74.saves.load('manual-3'); return JSON.stringify({ section: d && d.sections.weather, world: d && d.world }); })()`); console.log('save holds', d); log.push(`save holds ${d}`);
    await p.waitForTimeout(3000); await p.evaluate(`__T74.setCamera(-22, 1.62, -33, 94.5, 4.7)`); await shot('s2_loaded_wet'); await b.close(); process.kill(-srv.pid!); process.exit(0);
  }
  if (half === 'first') {
    await shot('f0_dry'); await p.evaluate(`__T74.worldClock.weather = 'rain'`);
    for (const [n, w] of [['f1', 0.03], ['f2', 0.08], ['f3', 0.2], ['f4', 0.45]] as const) { await until(`w.wet > ${w}`); await shot(n); }
    await b.close(); process.kill(-srv.pid!); process.exit(0);
  }
  if (half !== 'soaked') await shot('1_dry');
  await p.evaluate(`__T74.worldClock.weather = 'rain'`); if (half === 'soaked') await p.evaluate('Object.assign(__T74.weather, { rain: 0.7, wet: 0.96 })'); else { await until('w.wet > 0.2'); await shot('2_rain_starting'); await until('w.wet > 0.5'); await shot('3_soaking'); }
  await until('w.wet > 0.97'); await shot('4_soaked');
  await p.evaluate(`__T74.worldClock.weather = 'overcast'`); await until('w.rain === 0'); await shot('5_rain_over');
  // drying takes ~15 minutes of play: the clock moves on as it does when the player sleeps or waits
  for (const [n, t] of [['6_two_hours_later', '20:15'], ['7_four_hours_later', '22:15']] as const) { await p.evaluate(`__T74.setTime('${t}')`); await p.waitForTimeout(3000); await shot(n); }
  await p.evaluate(`__T74.worldClock.weather = 'clear'; __T74.setTime('23:59')`); await p.waitForTimeout(4000); await p.evaluate(`__T74.setTime('12:00')`); await p.waitForTimeout(4000); await shot('8_next_noon');
} finally { await b.close(); process.kill(-srv.pid!); }
