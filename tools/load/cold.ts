/**
 * The number for the owner: a cold start (empty browser, New game clicked as soon as the menu is there), in seconds from the click to the first moving picture and to the
 * player in control (the film skipped as soon as it can be).
 *   npx tsx tools/load/cold.ts --dist=<build> [--name=] [--quality=high|low] [--backend=webgpu|webgl] [--starts=3] [--out=times.jsonl]
 * Draw calls are switched off (a software card would need minutes for them; a real one does them beside the rest), so versions compare, the seconds are not a player's.
 * 100 Mbit, 20 ms. A start without rooms loaded less (9.4: about 2 in 7 where the title is skipped, TIMING) and is marked VOID.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const GPU = arg('backend', 'webgpu') === 'webgpu', Q = arg('quality', 'high'), dist = path.resolve(arg('dist', 'dist')), name = arg('name', path.basename(dist)), LIMIT = 600_000;
async function start() {
  const srv = await startServer(dist, { mbit: 100, rttMs: 20 }), b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(LIMIT); await p.addInitScript('globalThis.__name = (f) => f;');
    if (GPU) await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); // (no WebGPU canvas in a container)
    await p.addInitScript(() => { const g = globalThis as any, off = (P: any, l: string[]) => { if (P) for (const m of l) P[m] = () => {}; }; off(g.GPURenderPassEncoder?.prototype, ['draw', 'drawIndexed']); off(g.WebGL2RenderingContext?.prototype, ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']); });
    const t0 = Date.now(); await p.goto(`${srv.url}?quality=${Q}&seed=1974&autoq=0&adaptive=0${GPU ? '' : '&webgl=1'}`, { waitUntil: 'commit' });
    const button = p.getByRole('button', { name: /^New game/i }).first(); await button.waitFor(); await p.waitForFunction(() => (window as any).__T74?.load?.marks?.some(([k]: [string]) => k === 'title-ready'), null, { polling: 100 }); const menu = (Date.now() - t0) / 1000;
    // seen from outside, so that it asks every version the same: nothing over the picture any more, and two new pictures drawn since
    await p.evaluate(() => { const W = window as any; W.__cold = {}; let n0 = -1; const look = () => { const v = document.querySelector('.t74-veil'), T = W.__T74, c = W.__cold, covered = !!v && (v.classList.contains('on') || +getComputedStyle(v).opacity > 0.5), playing = T.screen !== 'title' && !T.ui?.cinema?.warming, n = T.drawnFrames;
      if (W.__clicked && !c.moving) { if (covered || !playing) n0 = -1; else if (n0 < 0) n0 = n; else if (n >= n0 + 2) c.moving = performance.now() - W.__clicked; } const m = T.load.marks.find(([k]: [string]) => k === 'playable'); if (m && W.__clicked) c.control ??= m[1] - W.__clicked; }; setInterval(look, 50); });
    await p.evaluate(() => { (window as any).__clicked = performance.now(); }); await button.click();
    await p.waitForFunction(() => (window as any).__cold.moving !== undefined || (window as any).__cold.control !== undefined, null, { polling: 100 });
    const end = Date.now() + LIMIT; while (!(await p.evaluate(() => (window as any).__cold.control !== undefined)) && Date.now() < end) { await p.keyboard.down('Enter'); await p.waitForTimeout(1500); await p.keyboard.up('Enter'); await p.waitForTimeout(200); }
    return { name, quality: Q, menu, ...(await p.evaluate(() => { const W = window as any, T = W.__T74; return { moving: W.__cold.moving / 1000, control: W.__cold.control / 1000, backend: String(T.backend), rooms: !!T.interiors, lost: !!T.contextLost }; })) };
  } finally { await b.close(); srv.stop(); }
}
async function main() {
  for (let i = 1; i <= +arg('starts', '3'); i++) {
    const r = await start().catch((e) => ({ name, quality: Q, error: String(e).slice(0, 200) })), v = 'error' in r ? `VOID ${r.error}` : !r.rooms || r.lost || /webgpu/i.test(r.backend) !== GPU ? `VOID rooms ${r.rooms}, lost ${r.lost}, ran on ${r.backend}` : '';
    console.log(`${name} ${Q} ${GPU ? 'webgpu' : 'webgl2'} ${i}: ${'error' in r ? '' : `menu ${r.menu.toFixed(1)} s, first moving picture ${r.moving?.toFixed(1)} s after the click, in control ${r.control?.toFixed(1)} s`} ${v}`); if (arg('out', '')) fs.appendFileSync(arg('out', ''), `${JSON.stringify({ ...r, void: v || undefined })}\n`);
  }
  process.exit(0);
}
void main();
