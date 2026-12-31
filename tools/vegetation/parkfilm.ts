/** Films the park at true speed however slow the machine: each frame is one exact step of the page's clock (the method of tools/weather/film.ts).
 *  npx tsx tools/vegetation/parkfilm.ts <out.mp4> <port> <x,y,z,yaw,pitch> [seconds=10] [WxH=960x540] [query] */
import { chromium } from 'playwright';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [out, port, cam, secs = '10', size = '960x540', q = 'quality=high&look=hdr&gi=1&time=14:00&weather=clear'] = process.argv.slice(2), [W, H] = size.split('x').map(Number), FPS = 24, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'park-'));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(() => { const raf = window.requestAnimationFrame.bind(window), F = window.__film = { on: false, t: 0, go: 0, step: 0 }; window.requestAnimationFrame = (cb) => raf(function wait(t) { if (!F.on) { F.t = t; cb(t); } else if (F.go > 0) { F.go--; cb((F.t += F.step)); } else raf(wait); }); })()`);
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&timescale=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&sim=0&cam=${cam}&${q}`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 }); await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(240_000)]);
await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' }); await p.evaluate('(() => { const g = window.__T74.gi; if (g) g.slices = 999; })()'); await p.waitForTimeout(25_000);
await p.evaluate(`(() => { const g = window.__T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; const F = window.__film; F.step = ${1000 / FPS}; F.on = true; })()`);
const n = Math.round(+secs * FPS), t0 = Date.now();
for (let i = -4; i < n; i++) { // (a few frames first: the step changes from the machine's to ours)
  await p.evaluate('window.__film.go = 1'); await p.waitForFunction('window.__film.go === 0', null, { polling: 20 }); await p.evaluate('new Promise((r) => setTimeout(r, 30))');
  if (i >= 0) await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300_000 }); if (i === 10) console.log(`${((Date.now() - t0) / 14000).toFixed(1)} s a frame`);
}
await b.close(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.png`, '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]); console.log(out, n, 'frames', dir);
