/** Drives the camera down Fifth Ave into the block at 50 km/h (real time) and times what the hero loader costs the main thread.
 *    npx tsx tools/exteriors/drivein.ts <tier> [webgpu] [query]     (run from a built tree; --webgpu needs PERF's wgpuProbe.js beside this file)
 *  SwiftShader: frame times say nothing about a real card. The loader's own times are CPU work and do compare. */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [tier = 'high', backend = 'webgl', extra = ''] = process.argv.slice(2), gpu = backend === 'webgpu', PORT = 8795, HERE = import.meta.dirname, [W, H] = gpu ? [320, 180] : [640, 360];
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ args: [...(gpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(1_500_000); await p.addInitScript('globalThis.__name = (f) => f;');
  if (gpu) await p.addInitScript({ path: path.join(HERE, 'wgpuProbe.js') });
  const errs: string[] = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' || /exteriors|wgpu/i.test(m.text())) errs.push(m.text().slice(0, 300)); });
  const from = -1250, to = 60, x = (z: number) => -20 + (z < -200 ? (z + 200) * -0.0 : 0), t0 = Date.now(); // along the avenue; the fronts begin near z -340
  await p.goto(`http://localhost:${PORT}/?${gpu ? '' : 'webgl=1&'}quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=12:00&weather=clear&seed=1974&autoq=0&look=hdr&cam=${x(from)},12,${from},180,0&${extra}`);
  await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 3'); await p.evaluate('window.__T74.whenIdle()'); console.log('loaded', ((Date.now() - t0) / 1000).toFixed(0), 's', 'backend', await p.evaluate('window.__T74.renderer.backend?.isWebGPUBackend ? "webgpu" : "webgl2"'));
  const r = await p.evaluate(`(async () => {
    const T = window.__T74, h = T.world.heroes, C = {}, frames = [];
    const time = (o, k) => { const f = o[k]; if (typeof f !== 'function') return; const s = C[k] = { n: 0, max: 0, sum: 0 }; o[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; s.n++; s.sum += d; if (d > s.max) s.max = d; return r; }; };
    for (const k of ['update', 'showMerged', 'updateNear', 'buildMerged', 'meshes', 'onResult']) time(h, k);
    const P = performance, n0 = h.heroIds.size, long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask' }); } catch {}
    const V = 50 / 3.6, z0 = ${from}, z1 = ${to}, t0 = P.now(); let last = t0, at = [];
    await new Promise((res) => { const step = () => { const t = P.now(), z = Math.min(z1, z0 + V * (t - t0) / 1000); frames.push([+(t - last).toFixed(1), Math.round(z), h.heroIds.size]); last = t; T.setCamera(-20, 12, z, 180, 0); if (z >= z1) res(); else requestAnimationFrame(step); }; requestAnimationFrame(step); });
    const f = frames.map((q) => q[0]).sort((a, b) => a - b), worst = frames.slice(1).sort((a, b) => b[0] - a[0]).slice(0, 5);
    return { heroes: [n0, h.heroIds.size], frames: frames.length, median: f[f.length >> 1], worst, loader: Object.fromEntries(Object.entries(C).map(([k, s]) => [k, s.n + ' calls, max ' + s.max.toFixed(1) + ' ms, total ' + s.sum.toFixed(0)])), tris: T.renderer.info.render.triangles, wgpu: window.__wgpu ? { lost: __wgpu.lost, errors: __wgpu.errors.slice(0, 5), errorCount: __wgpu.errorCount, failed: (__wgpu.failed || []).map((q) => q.label + ' ' + q.message.slice(0, 160)), async: __wgpu.async.length } : null };
  })()`);
  await p.waitForTimeout(5000); console.log(JSON.stringify(r, null, 1)); console.log('messages', errs.length, [...new Set(errs)].slice(0, 12).join('\n'));
} finally { await b.close(); process.kill(-srv.pid!); void fs; }
