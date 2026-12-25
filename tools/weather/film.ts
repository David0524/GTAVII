/** Films a few seconds at true speed however slow the machine: each frame is one exact step of game time.
 *  npx tsx tools/weather/film.ts <dist> <out.mp4> <what> [seconds=3] [tier=medium] [size=960x540] [extra query]
 *  what: heat | flag | paper | rain | steam | fog, or a camera "x,y,z,yaw,pitch" */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright'; import { serve } from './serve';
const [dist, out, what, secs = '3', tier = 'medium', size = '960x540', extra = ''] = process.argv.slice(2), [W, H] = size.split('x').map(Number), FPS = 24;
const Q: Record<string, [cam: string, q: string]> = {
  heat: ['-26,1.7,-29,90,-1', 'time=15:00&weather=clear&hot=1&wind=0.4'], rain: ['-26,1.9,-29,90,4', 'time=21:50&weather=rain&wetness=1&rain=1'], steam: ['-26,1.7,-29,90,3', 'time=19:20&weather=clear'], fog: ['-20,1.7,-70,-15,2', 'time=05:40&weather=clear&fog=1'],
  flag: ['-20,6,-100,0,0', 'time=13:00&weather=clear&hot=0&wind=0.6'], paper: ['-26,1.9,-29,90,-6', 'time=13:00&weather=clear&hot=0&wind=0.85'] };
const [cam, q] = Q[what] ?? [what, 'time=13:00&weather=clear'];
const { base, close } = await serve(dist), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(400_000);
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
await p.addInitScript('globalThis.__name = (f) => f;');
await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window), F = { on: false, t: 0, go: 0, step: 0 }; (window as never as { __film: typeof F }).__film = F;
  window.requestAnimationFrame = (cb) => raf(function wait(t) { if (!F.on) { F.t = t; cb(t); } else if (F.go > 0) { F.go--; cb((F.t += F.step)); } else raf(wait); }); });
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&sim=0&timescale=0&seed=1974&autoq=0&warm=0&look=hdr&gi=1&clouds=broken&fog=0&sun=1.5&daylook=1&adapt=2&cam=${cam}&${q}${extra}`);
await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); if (!(await p.evaluate('!!window.__T74.gi'))) { console.error('NO BAKED LIGHT'); process.exit(1); } await p.waitForFunction('!window.__T74.gi || ((window.__T74.gi.slices = 9999), window.__T74.gi.settled ?? window.__T74.gi.mix === 1)'); await p.waitForTimeout(5000);
await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
if (what === 'flag') await p.evaluate(`(() => { const T = window.__T74, f = T.windblown.object.children[2], m = f.matrixWorld.clone(), e = T.camera.position; let best = 1e9, c; for (let i = 0; i < f.count; i++) { f.getMatrixAt(i, m); const q = m.elements, d = Math.hypot(q[12] - e.x, q[14] - e.z); if (d < best) { best = d; c = [...q]; } } const at = [c[12] + c[0] * 1.5, c[13] + 1, c[14] + c[2] * 1.5], fr = [c[12] + c[0] * 7 + 2 * c[2], c[13] - 1.2, c[14] + c[2] * 7 - 2 * c[0]], dx = at[0] - fr[0], dy = at[1] - fr[1], dz = at[2] - fr[2]; T.setCamera(...fr, -Math.atan2(dx, -dz) * 180 / Math.PI, Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI); })()`);
if (what === 'paper') { // the nearest sheet that is lying still; the film starts when a gust takes it
  await p.evaluate(`(() => { const T = window.__T74, e = T.camera.position, P = T.windblown.papers.filter((q) => q.x < 9e5 && Math.abs(q.v) < 0.2).sort((a, c) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(c.x - e.x, c.z - e.z))[0]; T.sheet = P; const s = P.dx * 0.9 >= 0 ? 1 : -1; T.setCamera(P.x - P.dz * 3.4 - P.dx * s, P.y + 1.15, P.z + P.dx * 3.4 - P.dz * s, -Math.atan2(P.dz * 3.4 + P.dx * s * 2.2, P.dx * 3.4 - P.dz * s * 2.2) * 180 / Math.PI, -13); })()`);
  await p.waitForFunction('Math.abs(window.__T74.sheet.v) > 0.25', undefined, { timeout: 240_000, polling: 10 }).catch(() => console.log('no gust took it'));
  await p.evaluate(`(() => { const F = window.__film; F.step = 1; F.on = true; F.go = 0; })()`);
}
if (what !== 'paper') await p.waitForTimeout(2000); await p.setViewportSize({ width: W, height: H }); if (what !== 'paper') { await p.waitForFunction('window.__T74.renderer.domElement.width > 192'); await p.waitForTimeout(1500); }
await p.evaluate(`(() => { const F = window.__film; F.step = ${1000 / FPS}; F.on = true; })()`);
const n = Math.round(+secs * FPS); for (let i = what === 'paper' ? -2 : -8; i < n; i++) { await p.evaluate('(() => { const T = window.__T74; T.n0 = T.drawnFrames; window.__film.go = 1; })()'); await p.waitForFunction('window.__T74.drawnFrames > window.__T74.n0', undefined, { polling: 15 }); /* (its own way of waiting would eat the gated frames) */ if (i >= 0) await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png` }); }
await b.close(); close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.png`, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]); console.log(out, n, 'frames');
if (process.env.KEEP) console.log(dir); else fs.rmSync(dir, { recursive: true });
