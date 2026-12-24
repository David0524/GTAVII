/** A film of what moves on the fronts, from the running game at true speed however slowly this machine draws: the page's clock is stopped after
 *  loading and steps on by one frame of the film for each picture taken.
 *    npx tsx tools/exteriors/north_film.ts <out.mp4> <port> [time] [fps] [size e.g. 960x540]   (needs a preview server on the port, and ffmpeg) */
import { chromium } from 'playwright'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { heightAt, loadTerrain } from '../../src/shared/terrain';
const [out, port, time = '21:50', fpsA = '24', size = '960x540'] = process.argv.slice(2), FPS = +fpsA, [W, H] = size.split('x').map(Number);
/** eye, target at start and end, field of view, seconds; `sign` waits until the Confused Edison sign is about to go dark (it does at 35 s of every 40) */
const CUTS: { at: number[]; to: number[]; to2: number[]; fov: number; s: number; sign?: boolean }[] = [
  { at: [-604, 1.7, -1634], to: [-627, 17, -1613], to2: [-627, 18, -1611], fov: 42, s: 3.6 },
  { at: [-592, 1.7, -1613], to: [-553, 27, -1602], to2: [-553, 29, -1601], fov: 34, s: 3 },
  { at: [-608, 1.7, -1535], to: [-585, 8.5, -1563], to2: [-585, 9, -1563], fov: 34, s: 3.6, sign: true }];
const real = globalThis.fetch; globalThis.fetch = (async (u: string) => (String(u).startsWith('file:') ? new Response(fs.readFileSync(new URL(u))) : real(u))) as typeof fetch; await loadTerrain(new URL('../../public/data/terrain.bin', import.meta.url).href);
const pose = (at: number[], to: number[]) => { const y = at[1] + heightAt(at[0], at[2]) + 0.15, dx = to[0] - at[0], dz = to[2] - at[2], dy = to[1] + heightAt(to[0], to[2]) + 0.15 - y; return [at[0], +y.toFixed(3), at[2], +((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(3), +((Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI).toFixed(3)]; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(600_000); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.addInitScript(`(() => { const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), F = window.__film = { on: false, t: 0 }; performance.now = () => (F.on ? F.t : now()); window.requestAnimationFrame = (f) => raf((t) => f(F.on ? F.t : t)); F.stop = () => { F.t = now(); F.on = true; }; })()`);
  await p.goto(`http://localhost:${port}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=clear&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&cam=${pose(CUTS[0].at, CUTS[0].to).join(',')}`);
  await p.waitForFunction('window.__T74'); await p.evaluate(`window.__T74.renderer.domElement.id = 'filmcv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#filmcv{visibility:visible!important}' });
  let n = 0; const draw = async () => { const f = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${f + 1}`, undefined, { polling: 20 }); };
  for (const [ci, c] of CUTS.entries()) {
    await p.evaluate('window.__film.on = false'); await p.evaluate(`window.__T74.setCamera(${pose(c.at, c.to).join(',')})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(3000);
    await p.waitForFunction(`(() => { const w = window.__T74.world; for (const c of w.chunks.values()) if (c.heroCut && c.heroCut.some((i) => !w.heroes.heroIds.has(i))) return false; return true; })()`, undefined, { timeout: 240_000 }).catch(() => console.log('NOT ALL FRONTS IN'));
    await p.evaluate(`(() => { const c = window.__T74.camera; if (c?.isPerspectiveCamera) { c.fov = ${c.fov}; c.updateProjectionMatrix(); } window.__film.stop(); })()`); await draw();
    if (c.sign) { const t = (await p.evaluate(`(() => { const r = window.__T74.renderer, f = r._nodes?.nodeFrame; return f ? f.time : -1; })()`)) as number; if (t < 0) console.log('no shader clock: the blackout may be missed'); else await p.evaluate(`window.__film.t += ${(((34.2 - (t % 40)) + 40) % 40) * 1000}`); await draw(); console.log('shader clock was', t.toFixed(1)); }
    const frames = Math.round(c.s * FPS); for (let i = 0; i < frames; i++) { const u = i / (frames - 1), e = u * u * (3 - 2 * u), to = c.to.map((v, j) => v + (c.to2[j] - v) * e);
      await p.evaluate(`window.__film.t += ${1000 / FPS}; window.__T74.setCamera(${pose(c.at, to).join(',')})`); await draw(); await p.screenshot({ path: path.join(dir, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92, timeout: 300_000 }); }
    console.log('cut', ci, frames, 'frames');
  }
} finally { await b.close(); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', out]);
fs.rmSync(dir, { recursive: true }); console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
