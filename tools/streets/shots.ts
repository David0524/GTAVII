/** Street boards in the running game (High by default). Waits run on a tiny picture; each shot is then taken at full size.
 *    npx tsx tools/streets/shots.ts <dist> <out> view@HH:MM@weather,... [--gpu] [--tier=high] [--size=1280x720] [--q=extra&params]
 *  A start at the opening's own hour (20:28) used to let the opening scene take the camera; scenes are switched off here now.
 *  --look='look=hdr&gi=1' takes the light the build itself sets (integration's builds since 24 Dec).
 *  --gpu = WebGPU, each frame waiting for earlier GPU work (wgpuProbe.js); default WebGL2. Weather `wet`: after the rain, the street still wet.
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
  await p.goto(`${srv.base}/?${gpu ? '' : 'webgl=1&'}quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${t0 ?? '12:30'}&timescale=0&weather=${w0 === 'wet' ? 'clear' : w0 ?? 'clear'}&seed=1974&autoq=0&adaptive=0&warm=0&${opt.look ?? 'look=hdr&sun=1.5&daylook=1&adapt=2&gi=1'}&sound=0&cam=${poseOf(v0)}${opt.q ? '&' + opt.q : ''}`);
  await p.waitForFunction('window.__T74');
  // no story scenes: the opening one starts by itself about 20:15 to 21:30 and takes the camera (the look critic's way). Asked again before every picture, which then gets its own camera back
  const mine = (v: string) => p.evaluate(`{ const T = window.__T74; if (T.ui && !window.__noScenes) { window.__noScenes = true; T.ui.playCutscene = async (_id, o = {}) => { o.onEnd?.(true); return true; }; } if (T.screen === 'cutscene') T.ui.cinema.stop(true); T.setCamera(${poseOf(v)}); }`);
  await mine(v0);
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
  const frames = async (n: number) => { const n0 = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames >= ${n0 + n}`); };
  // WebGPU: every pipeline the game asked for has come back from the GPU. The game's own count forgets one after 15 s, and the ground's
  // takes minutes on a software GPU: a picture taken before then has no street in it
  const compiled = async () => { if (!gpu) return; const t0 = Date.now(); let quiet = 0; while (Date.now() - t0 < 1_500_000 && quiet < 3) { const w = await p.evaluate('__wgpu.async.filter((a) => a[2] === -1).map((a) => a[3])') as string[], put = await p.evaluate('window.__T74.builds?.skipped ?? 0') as number; quiet = w.length || put ? 0 : quiet + 1; if (opt.v) console.log(at(), 'compiling', w.length, w.slice(0, 4).join(' | ').slice(0, 160), 'put off', put); await p.waitForTimeout(quiet ? 3000 : 15000); } console.log(at(), quiet < 3 ? 'STILL COMPILING after 25 minutes' : 'all shaders in'); };
  const settle = async () => { await p.evaluate('Promise.race([window.__T74.whenIdle(), new Promise((r) => setTimeout(r, 200000))])'); await p.waitForFunction(`!(window.__T74.links?.pending?.() ?? window.__T74.links?.stats?.pending)`, undefined, { timeout: 120_000 }).catch(() => console.log('links still pending')); };
  await settle(); await p.waitForTimeout(6000); console.log(at(), 'city in'); await compiled();
  for (const [i, st] of states.entries()) {
    const [view, time = '12:30', weather = 'clear'] = st.split('@'), name = `${view}_${time.replace(':', '')}_${weather}`;
    if (i) { await p.evaluate(`{ const T = window.__T74; T.setTime('${time}'); T.worldClock.weather = '${weather === 'wet' ? 'clear' : weather}'; T.setCamera(${poseOf(view)}) }`); await settle(); }
    await p.evaluate(`{ const w = window.__T74.weather; if (w) { w.pinRain = ${weather === 'rain' ? 0.6 : 0}; w.pinWet = ${weather === 'rain' ? 1 : weather === 'wet' ? 0.8 : 0}; } }`);
    await frames(!i ? 6 : states[i - 1].split('@').slice(1).join() === st.split('@').slice(1).join() ? 12 : 40); await settle();
    await mine(view); await frames(2); await mine(view); await p.setViewportSize({ width: W, height: H }); await p.waitForFunction('window.__T74.renderer.domElement.width > 192'); await frames(3); await settle(); await compiled(); await frames(2);
    const off = await p.evaluate(`(() => { const T = window.__T74, c = T.camera?.position, [x, y, z] = [${poseOf(view)}]; return { screen: T.screen, d: c ? Math.hypot(c.x - x, c.y - y, c.z - z) : -1 }; })()`) as { screen: string; d: number }; if (off.d > 0.5) console.log(name, 'CAMERA ELSEWHERE', JSON.stringify(off));
    const info = await p.evaluate(async () => {
      const T = (window as any).__T74, R = T.renderer, B = R.backend, names: Record<string, number> = {}, tris: Record<string, number> = {}, d = B.draw;
      const until = (n: number) => new Promise<void>((r) => { const t = () => (T.drawnFrames >= n ? r() : requestAnimationFrame(t)); t(); });
      B.draw = function (ro: any, i: any) { const k = ro.object.name || ro.object.parent?.name || ro.object.type; names[k] = (names[k] ?? 0) + 1; const g = ro.object.geometry; tris[k] = (tris[k] ?? 0) + (g?.index ? g.index.count : g?.attributes?.position?.count ?? 0) / 3 * (ro.object.isInstancedMesh ? ro.object.count : 1); return d.call(this, ro, i); };
      const n = T.drawnFrames; await until(n + 1); for (const k of Object.keys(names)) { delete names[k]; delete tris[k]; } await until(n + 5); B.draw = d;
      for (const k of Object.keys(names)) { names[k] /= 4; tris[k] = Math.round(tris[k] / 4); }
      const m = R.info.memory; return { drawsPerFrame: Object.values(names).reduce((a, b) => a + b, 0), triangles: R.info.render.triangles, memory: { ...m }, names, trisByName: tris };
    });
    if (gpu) fs.writeFileSync(`${out}/${name}.png`, Buffer.from(await p.evaluate('window.__wgpu.readCanvas()') as string, 'base64'));
    else await p.screenshot({ path: `${out}/${name}.png` });
    const wg = gpu ? await p.evaluate('({ errors: __wgpu.errorCount, first: __wgpu.errors.slice(0, 3), failed: __wgpu.failed.map((f) => f.label + ": " + f.message).slice(0, 3), lost: __wgpu.lost })') : null;
    const slots = gpu ? null : await p.evaluate('window.__slots'); if (!i && slots) console.log('texture slots, most in one fragment shader:', JSON.stringify(slots));
    fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ st, slots, tier, backend: gpu ? 'webgpu' : 'webgl2', pose: poseOf(view), size: [W, H], ...info, wgpu: wg, log: log.splice(0).slice(0, 20) }, null, 1));
    await p.setViewportSize({ width: 192, height: 108 });
    console.log(at(), name, `draws ${info.drawsPerFrame} tris ${info.triangles}`, wg ? JSON.stringify(wg).slice(0, 300) : '');
  }
} catch (e) { console.log('FAILED', (e as Error).message.slice(0, 800)); process.exitCode = 1; } finally { await Promise.race([b.close(), new Promise((r) => setTimeout(r, 8000))]); srv.close(); }
process.exit();
