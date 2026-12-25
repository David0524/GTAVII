/** WebGPU: the first frames of play as pictures, with the pipelines still being made at each:  npx tsx tools/streets/earlyFrames.ts <dist> <out> <view>@HH:MM --gpu [--tier=high] [--size=WxH] */
/** Street boards in the running game (High by default). Waits run on a tiny picture; each shot is then taken at full size.
 *    npx tsx tools/streets/shots.ts <dist> <out> view@HH:MM@weather,... [--gpu] [--tier=high] [--size=1280x720] [--q=extra&params]
 *  --look='look=hdr&gi=1' takes the light the build itself sets (integration's builds since 24 Dec).
 *  --gpu = WebGPU, each frame waiting for earlier GPU work (wgpuProbe.js); default WebGL2.
 *  <out>/<name>.json holds draws, triangles, buffer and texture counts and draws by object name for that picture. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import { VIEWS } from './views';
const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const [dist, out, list] = args, gpu = !!opt.gpu, tier = opt.tier ?? 'high', [W, H] = (opt.size ?? '1280x720').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const srv = await serve(dist), T0 = Date.now(), at = () => `${((Date.now() - T0) / 1000).toFixed(0)} s`;
await loadTerrain(`${srv.base}/data/terrain.bin`);
const poseOf = (n: string) => { const v = VIEWS[n]; if (!v) throw new Error(`no view ${n}`); const [x, h, z] = v.at, y = h + heightAt(x, z), dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) - y;
  return [x, y.toFixed(3), z, (-Math.atan2(dx, -dz) * 180 / Math.PI).toFixed(2), (Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI).toFixed(2)].join(','); };
const b = await chromium.launch({ args: gpu ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 192, height: 108 }, deviceScaleFactor: 1 }); p.setDefaultTimeout(400_000);
  const log: string[] = []; p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/404|deprecat|GPU stall/i.test(m.text())) log.push(m.text().slice(0, 500)); }); p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message.slice(0, 400)));
  await p.addInitScript('globalThis.__name = (f) => f;');
  // texture slots a fragment shader asks for, by a mark in its text: the ground's 1.524 m flags, the decals' plate frame
  if (!gpu) await p.addInitScript(() => { const seen: Record<string, number> = ((globalThis as never as { __slots: Record<string, number> }).__slots = {}), o = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER) { const n = (src.match(/uniform\s+(highp|mediump|lowp)?\s*[iu]?sampler\w+/g) ?? []).length, k = src.includes('1.524') ? 'ground' : 'any other'; seen[k] = Math.max(seen[k] ?? 0, n); } return o.call(this, sh, src); }; });
  if (gpu) await p.addInitScript({ path: 'tools/streets/wgpuProbe.js' });
  const states = list.split(',');
  const [v0, t0, w0] = states[0].split('@');
  await p.goto(`${srv.base}/?${gpu ? '' : 'webgl=1&'}quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${t0 ?? '12:30'}&timescale=0&weather=${w0 ?? 'clear'}&seed=1974&autoq=0&adaptive=0&warm=0&${opt.look ?? 'look=hdr&sun=1.5&daylook=1&adapt=2&gi=1'}&sound=0&cam=${poseOf(v0)}${opt.q ? '&' + opt.q : ''}`);
  await p.waitForFunction('window.__T74');
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
  const frames = async (n: number) => { const n0 = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames >= ${n0 + n}`); };
  // from the first frame of play: what the canvas shows and which pipelines are still being made
  const out1 = async (tag: string) => { const q = await p.evaluate(`({ f: window.__T74.drawnFrames, wait: __wgpu.async.filter((a) => a[2] === -1).map((a) => a[3]), links: window.__T74.links?.pending?.(), stale: window.__T74.links?.stats?.stale, put: window.__T74.builds?.skipped, err: __wgpu.errorCount, ms: Math.round(performance.now()) })`) as any; fs.writeFileSync(`${out}/early_${tag}.png`, Buffer.from(await p.evaluate('window.__wgpu.readCanvas()') as string, 'base64')); console.log(at(), tag, JSON.stringify({ ...q, wait: q.wait.length, ground: q.wait.filter((w: string) => /ground|chunk|street|road|curb/i.test(w)).slice(0, 6), first: q.wait.slice(0, 6) })); return q; };
  await p.setViewportSize({ width: W, height: H });
  let last = -1; for (const n of [2, 8, 32, 64, 120, 240]) { await p.waitForFunction(`window.__T74.drawnFrames >= ${n}`, undefined, { timeout: 900_000 }); await out1(`f${n}`); }
  for (let k = 0; k < 40; k++) { await p.waitForTimeout(20000); const w = (await p.evaluate('__wgpu.async.filter((a) => a[2] === -1).length')) as number; if (w !== last) { last = w; console.log(at(), 'still being made', w); } if (!w && k > 2) break; }
  await frames(4); await out1('end');
  console.log(await p.evaluate(`JSON.stringify(__wgpu.async.map((a) => [a[2] - a[1], a[3]]).sort((a, b) => b[0] - a[0]).slice(0, 8))`));
} catch (e) { console.log('FAILED', (e as Error).message.slice(0, 800)); process.exitCode = 1; } finally { await Promise.race([b.close(), new Promise((r) => setTimeout(r, 8000))]); srv.close(); }
process.exit();
