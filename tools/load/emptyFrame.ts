/**
 * Is there a picture in every frame of play? (B31: the HUD over an empty canvas, 2.6 s after control.)
 *   npx tsx tools/load/emptyFrame.ts --dist=dist [--quality=high] [--backend=webgl|webgpu] [--starts=1] [--seconds=20] [--force]
 * Counts the draws that go to the canvas in each animation frame, from first control on. No draw reaches the software renderer: what is asked for
 * is counted, not what it looks like. --force: half way the post chain is rebuilt and the glow switched, as settings and auto-quality do.
 */
import path from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const GPU = arg('backend', 'webgl') === 'webgpu', FORCE = process.argv.includes('--force');
const PROBE = () => {
  const W = window as any, F = (W.__frames = [] as { t: number; screen: number; other: number; note?: string }[]); let cur = { t: 0, screen: 0, other: 0 } as (typeof F)[0];
  const raf = window.requestAnimationFrame.bind(window), tick = () => { if (cur.screen || cur.other) F.push(cur); cur = { t: performance.now(), screen: 0, other: 0 }; raf(tick); }; raf(tick); W.__note = (s: string) => { cur.note = s; };
  const G = WebGL2RenderingContext.prototype as any, bound = new WeakMap<object, unknown>(), bind = G.bindFramebuffer;
  G.bindFramebuffer = function (t: number, f: unknown) { if (t !== this.READ_FRAMEBUFFER) bound.set(this, f); return bind.call(this, t, f); };
  for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) G[m] = function () { if (bound.get(this)) cur.other++; else cur.screen++; };
  if (W.GPURenderPassEncoder) {
    const E = W.GPUCommandEncoder.prototype, begin = E.beginRenderPass, view = W.GPUTexture.prototype.createView, of = new WeakMap(), on = new WeakSet();
    W.GPUTexture.prototype.createView = function (d: unknown) { const v = view.call(this, d); of.set(v, this); return v; };
    E.beginRenderPass = function (d: any) { const p = begin.call(this, d); if ([...d.colorAttachments].some((a: any) => a && [a.view, a.resolveTarget].some((v) => v && of.get(v) === W.__wgpu?.canvasTex))) on.add(p); return p; };
    for (const m of ['draw', 'drawIndexed']) W.GPURenderPassEncoder.prototype[m] = function () { if (on.has(this)) cur.screen++; else cur.other++; };
  }
};
async function start(n: number) {
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 100, rttMs: 20 });
  const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
  if (GPU) await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); await p.addInitScript(PROBE);
  await p.goto(`${srv.url}?quality=${arg('quality', 'high')}&seed=1974${GPU ? '' : '&webgl=1'}`, { waitUntil: 'commit' });
  const has = (k: string) => p.evaluate((n) => !!(window as any).__T74?.load?.marks?.some(([m]: [string]) => m === n), k);
  while (!(await has('title-ready'))) await p.waitForTimeout(250);
  await p.getByRole('button', { name: /^New game/ }).first().click();
  while (!(await has('playable'))) { if (await has('cutscene')) { await p.keyboard.down('Enter'); await p.waitForTimeout(3000); await p.keyboard.up('Enter'); } await p.waitForTimeout(300); }
  const half = +arg('seconds', '20') * 500; await p.waitForTimeout(half);
  if (FORCE) { await p.evaluate(() => { const T = (window as any).__T74; (window as any).__note('rebuild'); T.postfx.build(true, true); }); await p.waitForTimeout(half / 2); await p.evaluate(() => { const T = (window as any).__T74; (window as any).__note('glow off'); T.postfx.setGlow(false); }); await p.waitForTimeout(half / 2); await p.evaluate(() => { const T = (window as any).__T74; (window as any).__note('glow on'); T.postfx.setGlow(true); }); }
  await p.waitForTimeout(half);
  const r = await p.evaluate(() => { const T = (window as any).__T74; return { f: (window as any).__frames, c: T.load.marks.find(([k]: [string]) => k === 'playable')[1], drew: String(T.backend), auto: T.autoq?.log ?? T.autoq?.levels?.[T.autoq.level]?.name, screen: T.links?.stats?.screen }; }); await b.close(); srv.stop();
  if (GPU !== /webgpu/i.test(r.drew)) { console.log(`FAIL drawn with ${r.drew}`); process.exit(2); }
  const play = (r.f as { t: number; screen: number; other: number; note?: string }[]).filter((f) => f.t >= r.c), empty = play.filter((f) => !f.screen);
  console.log(`start ${n}, ${r.drew}: ${play.length} frames of play, ${empty.length} empty${empty.map((f) => ` at ${((f.t - r.c) / 1000).toFixed(1)} s${f.note ? ` (${f.note})` : ''}`).join(',')}; auto-quality ${JSON.stringify(r.auto)}; passes linked on the spot ${r.screen ?? '-'}`);
  return empty.length;
}
let bad = 0; for (let i = 1; i <= +arg('starts', '1'); i++) bad += await start(i);
console.log(`${bad ? 'FAIL' : 'PASS'} every frame of play has a picture`); process.exit(bad ? 1 : 0);
