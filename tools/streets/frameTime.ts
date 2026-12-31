import { chromium } from 'playwright'; import { serve } from './serve';
/** Milliseconds a frame on Low (or --tier=high), software GPU, still view without people and cars, builds one after another (name one twice to see the noise):
 *    npx tsx tools/streets/frameTime.ts <x,y,z,yaw,pitch> <dist> <dist> ...     Compares builds; it says nothing about a real GPU. Run it on an idle machine. */
const [, , view, ...rest] = process.argv, pose = view, dists = rest.filter((a) => !a.startsWith('--')), TIER = rest.find((a) => a.startsWith('--tier='))?.slice(7) ?? 'low';
for (const d of dists) { const srv = await serve(d), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 }); await p.addInitScript('globalThis.__name = (f) => f;');
  await p.goto(`${srv.base}/?webgl=1&quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&time=12:30&timescale=0&weather=clear&seed=1974&autoq=0&adaptive=0&warm=0&look=hdr&gi=1&sound=0&sim=0&cam=${pose}`);
  await p.waitForFunction('window.__T74', undefined, { timeout: 300000 }); await p.evaluate('Promise.race([window.__T74.whenIdle(), new Promise((r) => setTimeout(r, 120000))])'); await p.waitForTimeout(4000);
  const t: number[] = []; for (let i = 0; i < 6; i++) t.push(await p.evaluate(`(async () => { const T = window.__T74, n0 = T.drawnFrames, t0 = performance.now(); while (T.drawnFrames < n0 + 12) await new Promise((r) => requestAnimationFrame(r)); T.renderer.getContext().finish(); return (performance.now() - t0) / (T.drawnFrames - n0); })()`) as number);
  t.sort((a, b) => a - b); console.log(d.split('/').pop(), 'ms a frame: best', t[0].toFixed(0), 'middle', t[3].toFixed(0)); await b.close(); srv.close(); }
process.exit();
